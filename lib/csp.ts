// 사이트 공통 CSP. 페이지 응답은 middleware.ts가 요청마다 nonce를 넣어 쓰고,
// 페이지가 아닌 정적 파일은 next.config.ts가 nonce 없이 쓴다.
export function buildCsp(nonce?: string): string {
  const scriptSrc = ["script-src", "'self'"];
  if (nonce) scriptSrc.push(`'nonce-${nonce}'`, "'strict-dynamic'");
  // next dev의 React 디버깅에만 필요하다. 프로덕션 빌드에는 들어가지 않는다.
  if (process.env.NODE_ENV === "development") scriptSrc.push("'unsafe-eval'");

  return [
    "default-src 'self'",
    scriptSrc.join(" "),
    "style-src 'self' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
