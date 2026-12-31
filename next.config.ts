import type { NextConfig } from "next";
import { buildCsp } from "./lib/csp";

// CSP는 여기 없다. 페이지는 middleware.ts가 요청마다 만들고, 아래 경로만 이 파일이 맡는다.
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

// middleware.ts의 matcher에서 뺀 정적 파일 경로
const staticAssets = ["/_next/static/:path*", "/_next/image", "/img/:path*"];

// Starlane Tetherwing 개인정보처리방침·지원 페이지 (public/*.html, 게임 프로젝트가 생성한 정적 사본).
// 앱 안 링크·스토어에 확장자 없는 주소가 들어가므로 Amplify 전환 뒤에도 같은 주소로 응답해야 한다.
const gamePages = [
  "/starlane-tetherwing-privacy",
  "/starlane-tetherwing-support",
];

// 이 두 페이지는 인라인 <style>만 쓰고 스크립트·폰트·이미지가 없다. 사이트 공통 CSP는
// 인라인 스타일을 막으므로 middleware.ts는 이 경로에 CSP를 붙이지 않고 여기서 더 좁은 CSP를 쓴다.
const gamePageCsp = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

// 약관·개인정보 페이지 (public/*.html). 인라인 스타일과 Google Fonts만 쓰고 스크립트가 없다.
// 인라인 스타일 허용은 이 두 경로에만 둔다(CEO 승인 2026-12-24).
const legalPages = ["/privacy.html", "/terms.html"];
const legalPageCsp = [
  "default-src 'none'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // 관리자 페이지가 실행 중에 읽는 메일 분류 규칙을 서버 묶음에 넣는다.
  outputFileTracingIncludes: {
    "/admin/**": ["./ops/voc/taxonomy.yml"],
    "/api/admin/**": ["./ops/voc/taxonomy.yml"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      ...staticAssets.map((source) => ({
        source,
        headers: [{ key: "Content-Security-Policy", value: buildCsp() }],
      })),
      ...legalPages.map((source) => ({
        source,
        headers: [{ key: "Content-Security-Policy", value: legalPageCsp }],
      })),
      ...gamePages.flatMap((p) =>
        [p, `${p}.html`].map((source) => ({
          source,
          headers: [{ key: "Content-Security-Policy", value: gamePageCsp }],
        })),
      ),
    ];
  },
  async rewrites() {
    return gamePages.map((p) => ({ source: p, destination: `${p}.html` }));
  },
};

export default nextConfig;
