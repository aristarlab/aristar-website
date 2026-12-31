import type { Metadata } from "next";
import { getAnalytics } from "@/lib/server/admin/analytics";
import { getAppStoreReviews, getAppleAnalytics } from "@/lib/server/admin/appstore";
import { requireAdmin } from "@/lib/server/admin/auth";
import { getPlayReviews } from "@/lib/server/admin/play";
import { getPlayInstalls } from "@/lib/server/admin/play-installs";
import { products } from "@/lib/server/admin/products";
import type { Source } from "@/lib/server/admin/source";
import { listMail } from "@/lib/server/gmail";

export const metadata: Metadata = { title: "연결 상태" };

const LABEL = { ok: "연결됨", disconnected: "연결 전", error: "오류" } as const;

export default async function ConnectionsPage() {
  await requireAdmin();
  // 화면을 열 때마다 불러 확인한다. 성공한 스토어 집계는 최대 한 시간 전, 메일은 1분 전 결과다.
  const checks: Promise<{ name: string; source: Source<unknown> }>[] = [
    ...products.flatMap((p) =>
      (
        [
          ["Google Analytics", getAnalytics],
          ["Google Play 리뷰", getPlayReviews],
          ["Google Play 설치", getPlayInstalls],
          ["App Store 리뷰", getAppStoreReviews],
          ["Apple 분석", getAppleAnalytics],
        ] as const
      ).map(async ([name, run]) => ({ name: `${p.name} · ${name}`, source: await run(p) })),
    ),
    listMail().then((source) => ({ name: "support@ 메일 (Gmail)", source })),
  ];
  const rows = await Promise.all(checks);

  return (
    <>
      <h1>연결 상태</h1>
      <p className="adm-meta">
        필요한 값은 환경변수에 넣습니다. 준비 방법은 저장소의 docs/plans/2026-12-31-admin-setup.md에
        있습니다.
      </p>
      <ul className="adm-conn">
        {rows.map(({ name, source }) => (
          <li key={name}>
            <span className={`adm-badge adm-${source.state}`}>{LABEL[source.state]}</span>
            <div>
              <p className="adm-strong">{name}</p>
              {source.state === "disconnected" && (
                <p className="adm-meta">
                  필요한 값:{" "}
                  {source.missing.map((env, i) => (
                    <span key={env}>
                      {i > 0 && ", "}
                      <code>{env}</code>
                    </span>
                  ))}
                </p>
              )}
              {source.state === "error" && <p className="adm-meta">{source.message}</p>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
