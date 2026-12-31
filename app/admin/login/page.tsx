import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/server/admin/auth";
import { missingLoginEnv } from "@/lib/server/admin/google-login";

export const metadata: Metadata = { title: "로그인" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ failed?: string }>;
}) {
  if (await currentAdmin()) redirect("/admin");
  const { failed } = await searchParams;
  const missing = missingLoginEnv();

  return (
    <main className="adm-login">
      <h1>AristarLab 관리자</h1>
      {failed && (
        <p className="adm-alert" role="alert">
          로그인하지 못했습니다. 허용된 Google 계정인지 확인하고 다시 시도하세요.
        </p>
      )}
      {missing.length > 0 ? (
        <div className="adm-off">
          <p>
            <b>로그인 설정 전</b>
          </p>
          <p>설정이 끝날 때까지 아무도 들어올 수 없습니다.</p>
          {/* 운영에서는 설정 이름을 외부에 보여주지 않는다. */}
          {process.env.NODE_ENV === "development" && (
            <ul className="adm-env">
              {missing.map((name) => (
                <li key={name}>
                  <code>{name}</code>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <>
          <p>허용된 Google 계정으로만 들어올 수 있습니다.</p>
          <a className="btn" href="/api/admin/auth/login">
            Google 계정으로 로그인
          </a>
        </>
      )}
    </main>
  );
}
