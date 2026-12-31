import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/server/admin/auth";
import { exchangeCode, loginConfig } from "@/lib/server/admin/google-login";
import {
  SESSION_HOURS,
  baseUrl,
  cookieOptions,
  createSession,
  isAllowedEmail,
  loginCookieName,
  readLoginAttempt,
  sessionCookieName,
} from "@/lib/server/admin/session";

const query = z.object({
  code: z.string().min(1).max(2048),
  state: z.string().min(1).max(256),
});

export async function GET(request: NextRequest) {
  const input = query.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  const config = loginConfig();
  const base = baseUrl();
  if (!config || !base)
    return apiError(503, "login_not_configured", "로그인이 아직 설정되지 않았습니다.");

  // 어떤 이유로 막혔는지 자세히 알려주지 않는다.
  const fail = () => {
    const response = NextResponse.redirect(`${base}/admin/login?failed=1`);
    response.cookies.set(loginCookieName(), "", cookieOptions(0));
    return response;
  };

  const attempt = await readLoginAttempt(request.cookies.get(loginCookieName())?.value);
  if (!input.success || !attempt || input.data.state !== attempt.state) return fail();

  const email = await exchangeCode(config, input.data.code, attempt).catch(() => null);
  if (!email || !isAllowedEmail(email)) return fail();

  const response = NextResponse.redirect(`${base}/admin`);
  response.cookies.set(loginCookieName(), "", cookieOptions(0));
  response.cookies.set(
    sessionCookieName(),
    await createSession(email),
    cookieOptions(SESSION_HOURS * 3600),
  );
  return response;
}
