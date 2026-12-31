import "server-only";
import { cachedHour } from "./cache";
import { SERVICE_ACCOUNT_ENV, serviceAccountToken } from "./google-service-account";
import { SourceError, request } from "./http";
import type { Product } from "./products";
import { load, type Source } from "./source";
import { weekTrend, type DayCount, type Trend } from "./trend";

export const PLAY_BUCKET_ENV = "PLAY_REPORTS_BUCKET";

/** 국가별 설치 보고서를 날짜별로 더한다. 열은 이름으로 찾는다. */
export function parseInstalls(csv: string): DayCount[] {
  const [header = "", ...lines] = csv.replace(/^\uFEFF/, "").split(/\r?\n/);
  const cells = (line: string) => line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
  const names = cells(header.toLowerCase());
  const date = names.indexOf("date");
  const count = names.indexOf("daily user installs");
  if (date < 0 || count < 0)
    throw new SourceError("Google Play 설치 보고서의 열 이름이 예상과 다릅니다.");
  const totals = new Map<string, number>();
  for (const line of lines.filter(Boolean)) {
    const row = cells(line);
    totals.set(row[date], (totals.get(row[date]) ?? 0) + (Number(row[count]) || 0));
  }
  return [...totals].map(([day, total]) => ({ date: day, count: total }));
}

/** Google 문서는 보고서를 UTF-16으로 안내한다. 표식이 없으면 UTF-8로 읽는다. */
export function decodeReport(bytes: Uint8Array): string {
  const encoding =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? "utf-16le"
      : bytes[0] === 0xfe && bytes[1] === 0xff
        ? "utf-16be"
        : "utf-8";
  return new TextDecoder(encoding).decode(bytes);
}

/** 보고서는 3~7일 늦게 올라온다(Google 문서). 아직 없으면 data가 null이다. */
export function getPlayInstalls(product: Product): Promise<Source<Trend | null>> {
  return cachedHour(`play-installs:${product.id}`, () =>
    load([...SERVICE_ACCOUNT_ENV, PLAY_BUCKET_ENV], async ([email, key, bucket]) => {
      if (!/^pubsite_prod_\w+$/.test(bucket))
        throw new SourceError("버킷 이름은 'pubsite_prod_'로 시작하는 부분만 넣어야 합니다.");
      const token = await serviceAccountToken(
        email,
        key,
        "https://www.googleapis.com/auth/devstorage.read_only",
      );
      const now = new Date();
      const months = [1, 0].map((back) =>
        new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1))
          .toISOString()
          .slice(0, 7)
          .replace("-", ""),
      );
      const files = await Promise.all(
        months.map(async (month) => {
          const path = `stats/installs/installs_${product.playPackage}_${month}_country.csv`;
          try {
            const file = await request(
              "Google Play 설치 보고서",
              `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(path)}?alt=media`,
              { headers: { Authorization: `Bearer ${token}` } },
            );
            return parseInstalls(decodeReport(new Uint8Array(await file.arrayBuffer())));
          } catch (error) {
            // 이번 달 파일은 월초에 아직 없다.
            if (error instanceof SourceError && error.status === 404) return [];
            throw error;
          }
        }),
      );
      const days = files.flat().sort((a, b) => a.date.localeCompare(b.date));
      return days.length ? weekTrend(days, days[days.length - 1].date, days[0].date) : null;
    }),
  );
}
