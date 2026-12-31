import type { Metadata } from "next";
import "./admin.css";

export const metadata: Metadata = {
  title: { default: "관리자 — AristarLab", template: "%s — AristarLab 관리자" },
  description: "AristarLab 내부 관리자 페이지",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: null,
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="adm">{children}</div>;
}
