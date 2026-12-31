import { NextResponse, type NextRequest } from "next/server";
import { buildCsp } from "@/lib/csp";
import { baseUrl, readSession, sessionCookieName } from "@/lib/server/admin/session";

// 로그인하지 않아도 열리는 관리자 경로. 나머지 /admin, /api/admin은 모두 막는다.
const openAdminPaths = new Set([
  "/admin/login",
  "/api/admin/auth/login",
  "/api/admin/auth/callback",
]);

const isAdminPath = (path: string) =>
  /^\/(api\/)?admin(\/|$)/i.test(path);

function privateResponse<T extends NextResponse>(response: T): T {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

// Next.js는 HTML에 인라인 스크립트를 넣는다. script-src 'self'만 두면 이 스크립트가 막혀
// 화면이 비므로, 요청마다 새 nonce를 만들어 Next.js가 넣은 스크립트만 허용한다.
// Next.js는 요청 헤더의 CSP에서 nonce를 읽어 자기 스크립트에 붙인다.
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/+$/, "") || "/";
  const isAdmin = isAdminPath(path);
  if (isAdmin && !openAdminPaths.has(path)) {
    const session = await readSession(request.cookies.get(sessionCookieName())?.value);
    if (!session) {
      return privateResponse(
        /^\/api\//i.test(path)
          ? NextResponse.json(
              { error: { code: "unauthorized", message: "로그인이 필요합니다." } },
              { status: 401 },
            )
          : NextResponse.redirect(new URL("/admin/login", baseUrl() ?? request.nextUrl)),
      );
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);

  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return isAdmin ? privateResponse(response) : response;
}

// 제외한 경로의 CSP는 next.config.ts가 맡는다. 한 응답에 CSP가 두 번 붙지 않게
// 여기와 next.config.ts의 경로를 함께 바꾼다.
export const config = {
  matcher: [
    "/((?!_next/static/|_next/image|img/|privacy\\.html$|terms\\.html$|starlane-tetherwing-privacy|starlane-tetherwing-support).*)",
  ],
};
