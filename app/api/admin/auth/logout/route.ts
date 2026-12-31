import { NextResponse } from "next/server";
import { apiError, currentAdmin, isSameOrigin } from "@/lib/server/admin/auth";
import { baseUrl, cookieOptions, sessionCookieName } from "@/lib/server/admin/session";

export async function POST(request: Request) {
  if (!(await currentAdmin())) return apiError(401, "unauthorized", "로그인이 필요합니다.");
  if (!isSameOrigin(request)) return apiError(403, "forbidden", "허용되지 않은 요청입니다.");
  const response = NextResponse.redirect(`${baseUrl()}/admin/login`, 303);
  response.cookies.set(sessionCookieName(), "", cookieOptions(0));
  return response;
}
