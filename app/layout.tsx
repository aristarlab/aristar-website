import type { Metadata } from "next";
import { connection } from "next/server";
import { company } from "@/lib/company";
import "./globals.css";

export const metadata: Metadata = {
  title: "AristarLab — 해 보고 싶은 것을 만드는 회사",
  description:
    "AristarLab은 게임, 앱, 다양한 콘텐츠를 만들고 실험하는 회사입니다. 영어 단어 앱 쉬운암기와 모바일 게임 Starlane Tetherwing을 만듭니다.",
  metadataBase: new URL(`https://${company.domain}`),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: `https://${company.domain}/`,
    title: "AristarLab — 해 보고 싶은 것을 만드는 회사",
    description:
      "AristarLab은 게임, 앱, 다양한 콘텐츠를 만들고 실험하는 회사입니다.",
    locale: "ko_KR",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // CSP nonce는 요청마다 달라야 하므로 모든 페이지를 요청 시점에 렌더링한다(middleware.ts).
  // 지우면 페이지가 빌드 때 고정돼 nonce가 빠지고 화면이 빈다.
  await connection();

  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@400;500;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
