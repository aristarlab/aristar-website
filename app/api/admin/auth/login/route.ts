import { NextResponse } from "next/server";
import { apiError } from "@/lib/server/admin/auth";
import {
  buildLoginUrl,
  loginConfig,
  missingLoginEnv,
  newLoginAttempt,
} from "@/lib/server/admin/google-login";
import {
  LOGIN_MAX_AGE,
  cookieOptions,
  createLoginAttempt,
  loginCookieName,
} from "@/lib/server/admin/session";

export async function GET() {
  const config = loginConfig();
  if (!config || missingLoginEnv().length > 0)
    return apiError(503, "login_not_configured", "로그인이 아직 설정되지 않았습니다.");
  const attempt = newLoginAttempt();
  const response = NextResponse.redirect(await buildLoginUrl(config, attempt));
  response.cookies.set(
    loginCookieName(),
    await createLoginAttempt(attempt),
    cookieOptions(LOGIN_MAX_AGE),
  );
  return response;
}
