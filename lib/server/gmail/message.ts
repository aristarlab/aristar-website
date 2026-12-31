import { company } from "@/lib/company";

export type Part = {
  mimeType?: string;
  filename?: string;
  headers?: { name: string; value: string }[];
  body?: { data?: string };
  parts?: Part[];
};

const BODY_LIMIT = 100_000;

export const headerOf = (part: Part, name: string) =>
  part.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";

export function parseAddress(value: string): { name: string; email: string } {
  const match = /^(.*)<([^<>]+)>\s*$/.exec(value);
  const email = (match?.[2] ?? value).trim().toLowerCase();
  const name = (match?.[1] ?? "").trim().replace(/^"|"$/g, "");
  return { name: name || email, email };
}

/** 받는 사람이 support@(또는 support+별칭@)인지 헤더로 다시 확인한다. */
export function isSupportMail(payload: Part): boolean {
  const [user, domain] = company.email.split("@");
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const address = new RegExp(
    `(^|[\\s<,;:"])${escape(user)}(\\+[\\w.-]+)?@${escape(domain)}($|[\\s>,;"])`,
    "i",
  );
  return (payload.headers ?? []).some(
    ({ name, value }) =>
      ["to", "cc", "delivered-to", "x-forwarded-to"].includes(name.toLowerCase()) &&
      address.test(value),
  );
}

const decode = (data: string) => Buffer.from(data, "base64url").toString("utf8");

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** HTML 메일은 글자만 남긴다. 결과는 React가 글자로 그리므로 태그로 해석되지 않는다. */
function htmlToText(html: string): string {
  return html
    .replace(/<(script|style|head|title)\b[\s\S]*?(<\/\1\s*>|$)/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])\s*>/gi, "\n")
    // [^<>]라야 "<<<<…" 같은 메일에서 처리 시간이 길이의 제곱으로 늘지 않는다.
    .replace(/<[^<>]*>/g, "")
    .replace(/&#(\d{1,6});/g, (_, code) => {
      const point = Number(code);
      return point <= 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n[ \n]*\n/g, "\n\n")
    .trim();
}

export function readBody(payload: Part): { text: string; attachments: string[] } {
  const attachments: string[] = [];
  let plain = "";
  let html = "";
  const walk = (part: Part) => {
    if (part.filename) attachments.push(part.filename);
    else if (part.body?.data && part.mimeType === "text/plain") plain += decode(part.body.data);
    else if (part.body?.data && part.mimeType === "text/html") html += decode(part.body.data);
    part.parts?.forEach(walk);
  };
  walk(payload);
  const text = plain.trim() ? plain.trim() : htmlToText(html.slice(0, BODY_LIMIT * 5));
  return {
    text: text.length > BODY_LIMIT ? `${text.slice(0, BODY_LIMIT)}\n\n(이후 생략)` : text,
    attachments,
  };
}
