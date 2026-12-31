import "server-only";
import { z } from "zod";
import { SourceError, fetchJson } from "./http";
import { SERVICE_ACCOUNT_ENV, serviceAccountToken } from "./google-service-account";
import type { Product } from "./products";
import { load, type Source } from "./source";
import { addDays } from "./trend";

const METRICS = ["activeUsers", "newUsers", "sessions", "screenPageViews"] as const;
export type Totals = Record<(typeof METRICS)[number], number>;
export type Range = "last7" | "last28";
export type Analytics = {
  last7: Totals;
  prev7: Totals;
  last28: Totals;
  daily: { date: string; users: number }[];
  platforms: Record<Range, { name: string; users: number }[]>;
};

const cell = z.object({ value: z.string().default("") });
const reportSchema = z.object({
  reports: z.array(
    z.object({
      metadata: z.object({ timeZone: z.string().optional() }).optional(),
      rows: z
        .array(
          z.object({
            dimensionValues: z.array(cell).default([]),
            metricValues: z.array(cell).default([]),
          }),
        )
        .default([]),
    }),
  ),
});

const emptyTotals = (): Totals => ({
  activeUsers: 0,
  newUsers: 0,
  sessions: 0,
  screenPageViews: 0,
});

/** 이용자가 없던 날은 응답에서 빠진다. 어제까지 28일을 모두 채워 막대와 날짜를 맞춘다. */
function fillDays(users: Map<string, number>, timeZone: string, now: Date) {
  // 'daysAgo'는 속성의 시간대로 계산되므로 같은 시간대의 오늘을 기준으로 한다. sv-SE는 YYYY-MM-DD다.
  const today = now.toLocaleDateString("sv-SE", { timeZone });
  return Array.from({ length: 28 }, (_, i) => {
    const date = addDays(today, i - 28);
    return { date, users: users.get(date) ?? 0 };
  });
}

export function parseAnalytics(body: z.input<typeof reportSchema>, now = new Date()): Analytics {
  const [totals, daily, platforms] = reportSchema.parse(body).reports;
  const pick = (range: string) => {
    const row = totals?.rows.find((r) => r.dimensionValues[0]?.value === range);
    const result = emptyTotals();
    METRICS.forEach((m, i) => (result[m] = Number(row?.metricValues[i]?.value ?? 0)));
    return result;
  };
  const users = new Map(
    (daily?.rows ?? []).map((r) => {
      const key = r.dimensionValues[0]?.value ?? "";
      return [
        `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}`,
        Number(r.metricValues[0]?.value ?? 0),
      ];
    }),
  );
  const platformsIn = (range: Range) =>
    (platforms?.rows ?? [])
      .filter((r) => r.dimensionValues[1]?.value === range)
      .map((r) => ({
        name: r.dimensionValues[0]?.value ?? "",
        users: Number(r.metricValues[0]?.value ?? 0),
      }))
      .sort((a, b) => b.users - a.users);
  return {
    last7: pick("last7"),
    prev7: pick("prev7"),
    last28: pick("last28"),
    daily: fillDays(users, daily?.metadata?.timeZone ?? "Asia/Seoul", now),
    platforms: { last7: platformsIn("last7"), last28: platformsIn("last28") },
  };
}

export function getAnalytics(product: Product): Promise<Source<Analytics>> {
  return load([...SERVICE_ACCOUNT_ENV, product.ga4Env], async ([email, key, property]) => {
    if (!/^\d+$/.test(property))
      throw new SourceError("속성 ID는 숫자여야 합니다. 'G-'로 시작하는 값이 아닙니다.");
    const token = await serviceAccountToken(
      email,
      key,
      "https://www.googleapis.com/auth/analytics.readonly",
    );
    // 오늘은 집계가 끝나지 않아 어제까지만 본다.
    const range = (days: number, name?: string) => ({
      startDate: `${days}daysAgo`,
      endDate: "yesterday",
      ...(name ? { name } : {}),
    });
    const users = [{ name: "activeUsers" }];
    const body = await fetchJson(
      "Google Analytics",
      `https://analyticsdata.googleapis.com/v1beta/properties/${property}:batchRunReports`,
      reportSchema,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requests: [
            {
              dateRanges: [
                range(7, "last7"),
                range(28, "last28"),
                { startDate: "14daysAgo", endDate: "8daysAgo", name: "prev7" },
              ],
              metrics: METRICS.map((name) => ({ name })),
            },
            {
              dateRanges: [range(28)],
              dimensions: [{ name: "date" }],
              metrics: users,
              orderBys: [{ dimension: { dimensionName: "date" } }],
              keepEmptyRows: true,
            },
            {
              dateRanges: [range(7, "last7"), range(28, "last28")],
              dimensions: [{ name: "platform" }],
              metrics: users,
            },
          ],
        }),
      },
    );
    return parseAnalytics(body);
  });
}
