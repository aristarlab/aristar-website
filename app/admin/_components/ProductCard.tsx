import Link from "next/link";
import AppIcon from "@/components/AppIcon";
import type { Analytics } from "@/lib/server/admin/analytics";
import type { AppleAnalytics } from "@/lib/server/admin/appstore";
import type { Product } from "@/lib/server/admin/products";
import type { Source } from "@/lib/server/admin/source";
import type { Trend } from "@/lib/server/admin/trend";
import Bars from "./Bars";
import { formatNumber } from "./format";

type Count = { current: number; previous: number | null };

function Metric<T>({
  label,
  source,
  pick,
}: {
  label: string;
  source: Source<T>;
  pick: (data: T) => Count | null;
}) {
  const count = source.state === "ok" ? pick(source.data) : null;
  return (
    <span>
      {label}
      {count ? (
        <>
          <strong>{formatNumber(count.current)}</strong>
          {count.previous !== null && <span>직전 7일 {formatNumber(count.previous)}</span>}
        </>
      ) : (
        <b>
          {source.state === "disconnected"
            ? "연결 전"
            : source.state === "error"
              ? "불러오지 못함"
              : "집계 전"}
        </b>
      )}
    </span>
  );
}

/** 앱 하나의 최근 7일. 숫자가 없는 칸은 0으로 두지 않고 이유를 적는다. */
export default function ProductCard({
  product,
  ga,
  apple,
  play,
}: {
  product: Product;
  ga: Source<Analytics>;
  apple: Source<AppleAnalytics>;
  play: Source<Trend | null>;
}) {
  const users = (key: "activeUsers" | "newUsers") => (data: Analytics) => ({
    current: data.last7[key],
    previous: data.prev7[key],
  });
  return (
    <Link
      className={`adm-card ${product.theme}`}
      href={`/admin/analytics?app=${product.id}`}
      prefetch={false}
    >
      <span className="adm-card-head">
        <AppIcon src={product.icon} />
        <span>
          <b>{product.name}</b>
          <span>{product.note}</span>
        </span>
      </span>
      <span className="adm-card-main">
        <Metric label="활성 이용자" source={ga} pick={users("activeUsers")} />
        {ga.state === "ok" && <Bars days={ga.data.daily.slice(-7)} />}
      </span>
      <span className="adm-card-more">
        <Metric label="신규 이용자" source={ga} pick={users("newUsers")} />
        <Metric
          label="iOS 다운로드"
          source={apple}
          pick={(data) => data.trends?.downloads ?? null}
        />
        <Metric label="Android 설치" source={play} pick={(data) => data} />
      </span>
    </Link>
  );
}
