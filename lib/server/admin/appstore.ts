import "server-only";
import { gunzipSync } from "node:zlib";
import { SignJWT, importPKCS8 } from "jose";
import { z } from "zod";
import { cachedHour } from "./cache";
import { SourceError, fetchJson, request } from "./http";
import type { Product } from "./products";
import type { Review } from "./reviews";
import { load, pem, type Source } from "./source";
import { addDays, weekTrend, type Trend } from "./trend";

const API = "https://api.appstoreconnect.apple.com/v1";
export const ASC_ENV = ["ASC_ISSUER_ID", "ASC_KEY_ID", "ASC_PRIVATE_KEY"];

async function authHeader([issuer, keyId, key]: string[]) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: keyId, typ: "JWT" })
    .setIssuer(issuer)
    .setAudience("appstoreconnect-v1")
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(await importPKCS8(pem(key), "ES256"));
  return { Authorization: `Bearer ${token}` };
}

const reviewSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      attributes: z.object({
        rating: z.number(),
        title: z.string().nullish(),
        body: z.string().nullish(),
        reviewerNickname: z.string().nullish(),
        createdDate: z.string(),
        territory: z.string().nullish(),
      }),
      relationships: z
        .object({
          response: z.object({ data: z.object({ id: z.string() }).nullish() }).optional(),
        })
        .optional(),
    }),
  ),
  included: z
    .array(
      z.object({
        id: z.string(),
        attributes: z.object({ responseBody: z.string().nullish() }).optional(),
      }),
    )
    .default([]),
});

export function parseAppStoreReviews(
  productId: string,
  body: z.input<typeof reviewSchema>,
): Review[] {
  const { data, included } = reviewSchema.parse(body);
  const replies = new Map(included.map((r) => [r.id, r.attributes?.responseBody ?? ""]));
  return data.map(({ id, attributes: a, relationships }) => ({
    id: `appstore-${id}`,
    productId,
    store: "App Store" as const,
    author: a.reviewerNickname || "이름 없음",
    rating: a.rating,
    title: a.title ?? "",
    text: a.body ?? "",
    date: new Date(a.createdDate).toISOString(),
    region: a.territory ?? "",
    version: "",
    reply: replies.get(relationships?.response?.data?.id ?? "") ?? "",
  }));
}

export function getAppStoreReviews(product: Product): Promise<Source<Review[]>> {
  return load(ASC_ENV, async (credentials) =>
    parseAppStoreReviews(
      product.id,
      await fetchJson(
        "App Store 리뷰",
        `${API}/apps/${product.appStoreId}/customerReviews?sort=-createdDate&limit=100&include=response`,
        reviewSchema,
        { headers: await authHeader(credentials) },
      ),
    ),
  );
}

// ── 분석 보고서 ──

export type AppleAnalytics = {
  /** 집계된 날짜 범위. 아직 보고서가 없으면 null */
  period: { from: string; to: string } | null;
  downloads: { type: string; count: number }[];
  engagement: { type: string; count: number }[];
  /** 최근 7일과 직전 7일. 보고서가 7일을 덮지 못하면 null */
  trends: { impressions: Trend; pageViews: Trend; downloads: Trend } | null;
};

const DAYS = 14;
// 집계가 끝나지 않은 마지막 날들을 빼고도 14일을 덮도록 조금 더 읽는다.
const INSTANCES = 17;
const REPORTS = {
  downloads: { name: "App Downloads Standard", column: "download type" },
  engagement: { name: "App Store Discovery and Engagement Standard", column: "event" },
} as const;

const listOf = <T extends z.ZodType>(attributes: T) =>
  z.object({ data: z.array(z.object({ id: z.string(), attributes })) });

type Row = { date: string; type: string; count: number };

/** 열 순서는 바뀔 수 있어 이름으로 찾는다(Apple 문서). */
export function parseReport(tsv: string, column: string): Row[] {
  const [header = "", ...lines] = tsv.split(/\r?\n/);
  const names = header.toLowerCase().split("\t");
  const date = names.indexOf("date");
  const type = names.indexOf(column);
  const count = names.indexOf("counts");
  if (date < 0 || type < 0 || count < 0)
    throw new SourceError("Apple 보고서의 열 이름이 예상과 다릅니다.");
  return lines.filter(Boolean).map((line) => {
    const cells = line.split("\t");
    return { date: cells[date], type: cells[type], count: Number(cells[count]) || 0 };
  });
}

/** 같은 날짜가 여러 보고서에 있으면 가장 최근 것만 쓴다. 합치면 두 번 세게 된다(Apple 문서). */
export function mergeInstances(newestFirst: Row[][]): Row[] {
  const seen = new Set<string>();
  return newestFirst.flatMap((rows) => {
    const fresh = rows.filter((row) => !seen.has(row.date));
    fresh.forEach((row) => seen.add(row.date));
    return fresh;
  });
}

function sumByType(rows: Row[]) {
  const totals = new Map<string, number>();
  for (const { type, count } of rows) totals.set(type, (totals.get(type) ?? 0) + count);
  return [...totals]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);
}

type Report = { rows: Row[]; newest: string; oldest: string };

/** 두 보고서가 모두 집계를 마친 날까지만 쓴다. 덜 집계된 날을 감소로 읽지 않기 위해서다. */
export function summarize(downloads: Report | null, engagement: Report | null): AppleAnalytics {
  const reports = [downloads, engagement].filter((r) => r !== null);
  if (reports.length === 0)
    return { period: null, downloads: [], engagement: [], trends: null };
  const end = addDays(reports.map((r) => r.newest).sort()[0], -2);
  const coveredFrom = addDays(reports.map((r) => r.oldest).sort()[reports.length - 1], -1);
  if (coveredFrom > end) return { period: null, downloads: [], engagement: [], trends: null };
  const limit = addDays(end, 1 - DAYS);
  const from = coveredFrom > limit ? coveredFrom : limit;
  const within = (report: Report | null) =>
    (report?.rows ?? []).filter((r) => r.date >= from && r.date <= end);
  const trend = (report: Report, type: string) =>
    weekTrend(
      report.rows.filter((r) => r.type.toLowerCase() === type),
      end,
      coveredFrom,
    );
  const impressions = engagement && trend(engagement, "impression");
  const pageViews = engagement && trend(engagement, "page view");
  const first = downloads && trend(downloads, "first-time download");
  return {
    period: { from, to: end },
    downloads: sumByType(within(downloads)),
    engagement: sumByType(within(engagement)),
    trends:
      impressions && pageViews && first ? { impressions, pageViews, downloads: first } : null,
  };
}

export function getAppleAnalytics(product: Product): Promise<Source<AppleAnalytics>> {
  return cachedHour(`apple:${product.id}`, () => loadAppleAnalytics(product));
}

function loadAppleAnalytics(product: Product): Promise<Source<AppleAnalytics>> {
  return load(ASC_ENV, async (credentials) => {
    const headers = await authHeader(credentials);
    const get = <T extends z.ZodType>(path: string, schema: T) =>
      fetchJson("Apple 분석 보고서", `${API}${path}`, schema, { headers });

    const requests = await get(
      `/apps/${product.appStoreId}/analyticsReportRequests?filter[accessType]=ONGOING`,
      listOf(z.object({ stoppedDueToInactivity: z.boolean().nullish() })),
    );
    const active = requests.data.find((r) => !r.attributes.stoppedDueToInactivity);
    if (!active)
      throw new SourceError(
        "Apple에 보고서 생성 요청이 없습니다. Admin 키로 한 번 요청해야 합니다.",
      );

    const read = async ({ name, column }: (typeof REPORTS)[keyof typeof REPORTS]) => {
      const reports = await get(
        `/analyticsReportRequests/${active.id}/reports?filter[name]=${encodeURIComponent(name)}`,
        listOf(z.object({ name: z.string() })),
      );
      const report = reports.data.find((r) => r.attributes.name === name);
      if (!report) return null;
      const instances = await get(
        `/analyticsReports/${report.id}/instances?filter[granularity]=DAILY&limit=200`,
        listOf(z.object({ processingDate: z.string() })),
      );
      const latest = instances.data
        .sort((a, b) =>
          b.attributes.processingDate.localeCompare(a.attributes.processingDate),
        )
        .slice(0, INSTANCES);
      if (latest.length === 0) return null;
      const rows = await Promise.all(
        latest.map(async ({ id }) => {
          const segments = await get(
            `/analyticsReportInstances/${id}/segments`,
            listOf(z.object({ url: z.url({ protocol: /^https$/ }) })),
          );
          const files = await Promise.all(
            segments.data.map(async ({ attributes }) => {
              // 서명된 주소라 인증 헤더를 보내지 않는다.
              const file = await request("Apple 분석 파일", attributes.url);
              const text = gunzipSync(Buffer.from(await file.arrayBuffer()), {
                maxOutputLength: 50_000_000,
              }).toString("utf8");
              return parseReport(text, column);
            }),
          );
          return files.flat();
        }),
      );
      return {
        rows: mergeInstances(rows),
        newest: latest[0].attributes.processingDate,
        oldest: latest[latest.length - 1].attributes.processingDate,
      };
    };

    const [downloads, engagement] = await Promise.all([
      read(REPORTS.downloads),
      read(REPORTS.engagement),
    ]);
    return summarize(downloads, engagement);
  });
}
