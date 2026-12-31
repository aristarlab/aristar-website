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

// 검색에 나와도 되는 주소. 같은 코드가 admin.aristar.io와 Amplify 기본 주소에서도 홈페이지를
// 보여 주므로 나머지 주소는 모두 색인을 막는다. 주소를 알 수 없을 때도 막는다.
const indexableHosts = new Set(["aristar.io", "www.aristar.io"]);

function blockIndexing<T extends NextResponse>(request: NextRequest, response: T): T {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  if (!indexableHosts.has(host.toLowerCase()))
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

// next.config.ts가 CSP를 맡는 정적 문서. 여기서는 색인 차단만 하고 CSP는 붙이지 않는다.
const staticPages =
  /^\/(privacy\.html$|terms\.html$|starlane-tetherwing-privacy|starlane-tetherwing-support)/;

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
  if (staticPages.test(path)) return blockIndexing(request, NextResponse.next());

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
  return isAdmin ? privateResponse(response) : blockIndexing(request, response);
}

// 제외한 경로와 staticPages의 CSP는 next.config.ts가 맡는다. 한 응답에 CSP가 두 번 붙지 않게
// 여기와 next.config.ts의 경로를 함께 바꾼다.
export const config = {
  matcher: [
    "/((?!_next/static/|_next/image|img/).*)",
  ],
};
