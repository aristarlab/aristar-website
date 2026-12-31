import Link from "next/link";
import { requireAdmin } from "@/lib/server/admin/auth";
import AdminNav from "../_components/AdminNav";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const { email } = await requireAdmin();
  return (
    <div className="adm-shell">
      <header className="adm-side">
        <p className="adm-brand">AristarLab 관리자</p>
        <AdminNav
          items={[
            { href: "/admin", label: "한눈에 보기" },
            { href: "/admin/analytics", label: "앱 분석" },
            { href: "/admin/reviews", label: "스토어 리뷰" },
            { href: "/admin/mail", label: "메일" },
            { href: "/admin/customers", label: "문의·고객" },
          ]}
        />
        <form className="adm-out" method="post" action="/api/admin/auth/logout">
          <Link href="/admin/connections" prefetch={false}>
            연결 상태
          </Link>
          <span>{email}</span>
          <button type="submit">로그아웃</button>
        </form>
      </header>
      <main className="adm-main">{children}</main>
    </div>
  );
}
