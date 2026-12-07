import type { NextConfig } from "next";

const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

// Starlane Tetherwing 개인정보처리방침·지원 페이지 (public/*.html, 게임 프로젝트가 생성한 정적 사본).
// 앱 안 링크·스토어에 확장자 없는 주소가 들어가므로 Amplify 전환 뒤에도 같은 주소로 응답해야 한다.
const gamePages = [
  "/starlane-tetherwing-privacy",
  "/starlane-tetherwing-support",
];

// 이 두 페이지는 인라인 <style>만 쓰고 스크립트·폰트·이미지가 없다. 사이트 공통 CSP는
// 인라인 스타일을 막으므로 이 경로만 더 좁은 CSP로 덮어쓴다(나중 규칙이 같은 헤더 키를 덮어씀).
const gamePageCsp = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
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
