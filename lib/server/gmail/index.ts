import "server-only";
import { z } from "zod";
import { company } from "@/lib/company";
import { fetchJson } from "../admin/http";
import { load, type Source } from "../admin/source";
import { classify, taxonomy } from "../admin/taxonomy";
import { headerOf, isSupportMail, parseAddress, readBody, type Part } from "./message";

/**
 * Gmail 연동. 할 수 있는 일은 support@ 메일 조회와 상태 라벨 변경뿐이다.
 * 메일 내용은 파일·DB·로그에 남기지 않는다. 목록(보낸 사람·제목·미리보기)만 서버 메모리에
 * 1분 두고 지운다. 본문은 두지 않는다.
 */
export const GMAIL_ENV = ["GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN"];
export const MAIL_LIMIT = 100;
const API = "https://gmail.googleapis.com/gmail/v1/users/me";
const SOURCE = "Gmail";

export type Mail = {
  id: string;
  threadId: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  date: string;
  unread: boolean;
  status: string;
  business: string;
  types: string[];
};
export type MailDetail = Mail & { body: string; attachments: string[] };

const partSchema: z.ZodType<Part> = z.lazy(() =>
  z.object({
    mimeType: z.string().optional(),
    filename: z.string().optional(),
    headers: z.array(z.object({ name: z.string(), value: z.string() })).optional(),
    body: z.object({ data: z.string().optional() }).optional(),
    parts: z.array(partSchema).optional(),
  }),
);
const messageSchema = z.object({
  id: z.string(),
  threadId: z.string(),
  labelIds: z.array(z.string()).default([]),
  snippet: z.string().default(""),
  internalDate: z.string(),
  payload: partSchema,
});
const labelsSchema = z.object({
  labels: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
});

async function connect([clientId, clientSecret, refreshToken]: string[]) {
  const { access_token } = await fetchJson(
    SOURCE,
    "https://oauth2.googleapis.com/token",
    z.object({ access_token: z.string() }),
    {
      method: "POST",
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    },
  );
  const headers = {
    Authorization: `Bearer ${access_token}`,
    "Content-Type": "application/json",
  };
  return {
    get: <T extends z.ZodType>(path: string, schema: T) =>
      fetchJson(SOURCE, `${API}${path}`, schema, { headers }),
    post: <T extends z.ZodType>(path: string, schema: T, body: unknown) =>
      fetchJson(SOURCE, `${API}${path}`, schema, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      }),
  };
}
type Client = Awaited<ReturnType<typeof connect>>;

async function statusLabels(client: Client) {
  const { labels } = await client.get("/labels", labelsSchema);
  const statuses = taxonomy().statuses;
  return new Map(labels.filter((l) => statuses.includes(l.name)).map((l) => [l.id, l.name]));
}

function toMail(
  message: z.infer<typeof messageSchema>,
  labels: Map<string, string>,
  text = message.snippet,
): Mail {
  const from = parseAddress(headerOf(message.payload, "From"));
  const subject = headerOf(message.payload, "Subject");
  return {
    id: message.id,
    threadId: message.threadId,
    fromName: from.name,
    fromEmail: from.email,
    subject: subject || "(제목 없음)",
    snippet: message.snippet,
    date: new Date(Number(message.internalDate)).toISOString(),
    unread: message.labelIds.includes("UNREAD"),
    // 상태 라벨이 아직 없으면 첫 상태(신규)로 본다.
    status:
      message.labelIds.map((id) => labels.get(id)).find((name) => name !== undefined) ??
      taxonomy().statuses[0],
    ...classify({
      subject,
      text,
      from: from.email,
      to: headerOf(message.payload, "To"),
    }),
  };
}

/**
 * Gmail은 계정당 1분 6,000단위까지만 받고 메일 한 통을 읽는 데 20단위가 든다(Google 문서).
 * 100통이면 화면을 세 번만 열어도 막히므로 성공한 목록을 1분 동안 다시 쓴다.
 */
const RECENT_MS = 60_000;
let recent: Promise<Source<Mail[]>> | null = null;
let recentUntil = 0;

/** support@ 앞으로 온 최근 메일. 최대 1분 전 목록이다. */
export function listMail(): Promise<Source<Mail[]>> {
  // 서버가 요청 사이에 멈추면 타이머가 늦게 돈다. 만료는 시각으로 정하고,
  // 타이머는 서버가 도는 동안 메일 내용을 메모리에서 일찍 지우는 데만 쓴다.
  if (recent && Date.now() < recentUntil) return recent;
  const value = fetchMail();
  recent = value;
  recentUntil = Date.now() + RECENT_MS;
  // 상태를 바꾸면 recent가 새 값으로 바뀌므로, 비울 때는 무엇이 들어 있든 비운다.
  const drop = () => {
    recent = null;
  };
  value.then((source) => (source.state === "ok" ? setTimeout(drop, RECENT_MS).unref() : drop()), drop);
  return value;
}

/** 같은 메일함의 다른 메일은 가져오지 않는다. */
function fetchMail(): Promise<Source<Mail[]>> {
  return load(GMAIL_ENV, async (credentials) => {
    const client = await connect(credentials);
    const query = encodeURIComponent(`to:${company.email} -in:sent -in:drafts`);
    const [labels, { messages }] = await Promise.all([
      statusLabels(client),
      client.get(
        `/messages?maxResults=${MAIL_LIMIT}&q=${query}`,
        z.object({ messages: z.array(z.object({ id: z.string() })).default([]) }),
      ),
    ]);
    const fields = ["From", "To", "Cc", "Subject", "Delivered-To", "X-Forwarded-To"]
      .map((name) => `metadataHeaders=${name}`)
      .join("&");
    const result: Mail[] = [];
    // Gmail 동시 호출 제한을 넘지 않게 나눠서 읽는다.
    for (let i = 0; i < messages.length; i += 20) {
      const chunk = await Promise.all(
        messages
          .slice(i, i + 20)
          .map(({ id }) => client.get(`/messages/${id}?format=metadata&${fields}`, messageSchema)),
      );
      for (const message of chunk)
        if (isSupportMail(message.payload)) result.push(toMail(message, labels));
    }
    return result.sort((a, b) => b.date.localeCompare(a.date));
  });
}

export const isMessageId = (id: string) => /^[0-9a-f]{8,32}$/.test(id);

/** support@ 메일이 아니면 null. 주소를 바꿔 개인 메일을 여는 것을 막는다. */
export function getMail(id: string): Promise<Source<MailDetail | null>> {
  return load(GMAIL_ENV, async (credentials) => {
    if (!isMessageId(id)) return null;
    const client = await connect(credentials);
    const [labels, message] = await Promise.all([
      statusLabels(client),
      client.get(`/messages/${id}?format=full`, messageSchema),
    ]);
    if (!isSupportMail(message.payload)) return null;
    const { text, attachments } = readBody(message.payload);
    return { ...toMail(message, labels, text), body: text, attachments };
  });
}

export function setMailStatus(id: string, status: string): Promise<Source<boolean>> {
  return load(GMAIL_ENV, async (credentials) => {
    if (!isMessageId(id) || !taxonomy().statuses.includes(status)) return false;
    const client = await connect(credentials);
    const message = await client.get(
      `/messages/${id}?format=metadata&metadataHeaders=To&metadataHeaders=Cc&metadataHeaders=Delivered-To&metadataHeaders=X-Forwarded-To`,
      messageSchema,
    );
    if (!isSupportMail(message.payload)) return false;

    const labels = await statusLabels(client);
    let target = [...labels].find(([, name]) => name === status)?.[0];
    target ??= (
      await client.post("/labels", z.object({ id: z.string() }), {
        name: status,
        labelListVisibility: "labelShow",
        messageListVisibility: "show",
      })
    ).id;
    await client.post(`/messages/${id}/modify`, z.object({ id: z.string() }), {
      addLabelIds: [target],
      removeLabelIds: message.labelIds.filter((l) => labels.has(l) && l !== target),
    });
    recent =
      recent?.then((source) =>
        source.state === "ok"
          ? { ...source, data: source.data.map((m) => (m.id === id ? { ...m, status } : m)) }
          : source,
      ) ?? null;
    return true;
  });
}
