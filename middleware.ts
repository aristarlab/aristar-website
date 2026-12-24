import { NextResponse, type NextRequest } from "next/server";
import { buildCsp } from "@/lib/csp";

// Next.js는 HTML에 인라인 스크립트를 넣는다. script-src 'self'만 두면 이 스크립트가 막혀
// 화면이 비므로, 요청마다 새 nonce를 만들어 Next.js가 넣은 스크립트만 허용한다.
// Next.js는 요청 헤더의 CSP에서 nonce를 읽어 자기 스크립트에 붙인다.
export function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

// 제외한 경로의 CSP는 next.config.ts가 맡는다. 한 응답에 CSP가 두 번 붙지 않게
// 여기와 next.config.ts의 경로를 함께 바꾼다.
export const config = {
  matcher: [
    "/((?!_next/static/|_next/image|img/|privacy\\.html$|terms\\.html$|starlane-tetherwing-privacy|starlane-tetherwing-support).*)",
  ],
};
