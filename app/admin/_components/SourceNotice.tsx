import Link from "next/link";
import type { Source } from "@/lib/server/admin/source";

/** 데이터가 없을 때 이유를 구분해 보여준다. '연결 전'과 '0건'이 섞이지 않게 한다. */
export default function SourceNotice({
  name,
  source,
}: {
  name: string;
  source: Exclude<Source<unknown>, { state: "ok" }>;
}) {
  return source.state === "disconnected" ? (
    <div className="adm-off">
      <p>
        <b>{name} · 연결 전</b>
      </p>
      <p>
        <Link href="/admin/connections" prefetch={false}>
          필요한 준비물 보기
        </Link>
      </p>
    </div>
  ) : (
    <div className="adm-alert" role="status">
      <p>
        <b>{name} · 불러오지 못함</b>
      </p>
      <p>{source.message}</p>
    </div>
  );
}
