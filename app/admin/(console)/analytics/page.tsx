import type { Metadata } from "next";
import { getAnalytics } from "@/lib/server/admin/analytics";
import { getAppleAnalytics } from "@/lib/server/admin/appstore";
import { requireAdmin } from "@/lib/server/admin/auth";
import { advise } from "@/lib/server/admin/insights";
import { getPlayInstalls } from "@/lib/server/admin/play-installs";
import { getProduct, products } from "@/lib/server/admin/products";
import AdviceList from "../../_components/Advice";
import DailyChart from "../../_components/DailyChart";
import Pills from "../../_components/Pills";
import SourceNotice from "../../_components/SourceNotice";
import Stats from "../../_components/Stats";
import { formatNumber, formatShortDay } from "../../_components/format";

export const metadata: Metadata = { title: "앱 분석" };

// Apple 보고서가 쓰는 종류 이름. 목록에 없는 종류는 받은 이름 그대로 뒤에 보여준다.
const APPLE_LABELS: Record<string, string> = {
  impression: "스토어 노출",
  "page view": "제품 페이지 조회",
  "first-time download": "첫 다운로드",
  redownload: "다시 다운로드",
};
const appleOrder = Object.keys(APPLE_LABELS);
const rank = (type: string) => {
  const i = appleOrder.indexOf(type.toLowerCase());
  return i < 0 ? appleOrder.length : i;
};

function CountRows({ rows }: { rows: { name: string; count: number }[] }) {
  if (rows.length === 0) return <p className="adm-empty">집계된 값이 없습니다.</p>;
  return (
    <dl className="adm-rows">
      {rows.map((r) => (
        <div key={r.name}>
          <dt>{r.name}</dt>
          <dd>{formatNumber(r.count)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ app?: string; range?: string }>;
}) {
  await requireAdmin();
  const query = await searchParams;
  const product = getProduct(query.app ?? "") ?? products[0];
  const days = query.range === "7" ? 7 : 28;
  const range = days === 7 ? "last7" : "last28";
  const params = { app: product.id, range: String(days) };
  const [ga, apple, play] = await Promise.all([
    getAnalytics(product),
    getAppleAnalytics(product),
    getPlayInstalls(product),
  ]);

  return (
    <>
      <h1>앱 분석</h1>
      <div className="adm-choices">
        <Pills
          label="앱 선택"
          path="/admin/analytics"
          params={params}
          name="app"
          options={products.map((p) => ({ value: p.id, label: p.name }))}
        />
        <Pills
          label="기간 선택"
          path="/admin/analytics"
          params={params}
          name="range"
          options={[
            { value: "7", label: "최근 7일" },
            { value: "28", label: "최근 28일" },
          ]}
        />
      </div>

      <section>
        <div className="adm-title">
          <h2>대응 제안</h2>
          <p className="adm-meta">최근 7일과 직전 7일 비교</p>
        </div>
        <AdviceList items={[{ advice: advise(ga, apple) }]} />
      </section>

      <section>
        <div className="adm-title">
          <h2>이용 현황</h2>
          <p className="adm-meta">
            Google Analytics{product.theme === "game" && ", 동의한 이용자만 집계"}
          </p>
        </div>
        {ga.state !== "ok" ? (
          <SourceNotice name="Google Analytics" source={ga} />
        ) : (
          <>
            <Stats
              items={[
                { label: "활성 이용자", value: ga.data[range].activeUsers },
                { label: "신규 이용자", value: ga.data[range].newUsers },
                { label: "세션", value: ga.data[range].sessions },
                { label: "화면 조회", value: ga.data[range].screenPageViews },
              ]}
            />
            <DailyChart days={ga.data.daily.slice(-days)} />
          </>
        )}
      </section>

      <div className="adm-pair">
        {ga.state === "ok" && (
          <section>
            <div className="adm-title">
              <h2>플랫폼별 활성 이용자</h2>
              <p className="adm-meta">Google Analytics</p>
            </div>
            <CountRows
              rows={ga.data.platforms[range].map((p) => ({ name: p.name, count: p.users }))}
            />
          </section>
        )}
        <section>
          <div className="adm-title">
            <h2>App Store 노출과 다운로드</h2>
            {apple.state === "ok" && apple.data.period && (
              <p className="adm-meta">
                Apple, {formatShortDay(apple.data.period.from)}~
                {formatShortDay(apple.data.period.to)}
              </p>
            )}
          </div>
          {apple.state !== "ok" ? (
            <SourceNotice name="Apple 분석" source={apple} />
          ) : apple.data.period ? (
            <>
              <CountRows
                rows={[...apple.data.engagement, ...apple.data.downloads]
                  .sort((a, b) => rank(a.type) - rank(b.type))
                  .map((r) => ({
                    name: APPLE_LABELS[r.type.toLowerCase()] ?? r.type,
                    count: r.count,
                  }))}
              />
              <p className="adm-meta">위에서 고른 기간과 상관없이 최근 보고서를 보여줍니다.</p>
            </>
          ) : (
            <p className="adm-empty">
              Apple이 아직 보고서를 만들지 않았거나 집계된 값이 없습니다.
            </p>
          )}
        </section>
        <section>
          <div className="adm-title">
            <h2>Google Play 설치</h2>
            {play.state === "ok" && play.data && (
              <p className="adm-meta">Google Play, {formatShortDay(play.data.to)}까지</p>
            )}
          </div>
          {play.state !== "ok" ? (
            <SourceNotice name="Google Play 설치" source={play} />
          ) : play.data ? (
            <CountRows
              rows={[
                { name: "최근 7일", count: play.data.current },
                ...(play.data.previous === null
                  ? []
                  : [{ name: "직전 7일", count: play.data.previous }]),
              ]}
            />
          ) : (
            <p className="adm-empty">Google Play가 아직 설치 보고서를 만들지 않았습니다.</p>
          )}
        </section>
      </div>
    </>
  );
}
