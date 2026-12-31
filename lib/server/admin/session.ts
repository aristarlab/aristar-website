import { SignJWT, jwtVerify } from "jose";

/**
 * 관리자 세션. middleware(Edge)와 서버 코드가 같이 쓴다.
 * 설정이 빠졌거나 잘못되면 항상 "로그인 안 됨"으로 처리한다.
 */
const ISSUER = "aristar-admin";
export const SESSION_HOURS = 8;
const LOGIN_MINUTES = 10;

export type LoginAttempt = { state: string; nonce: string; verifier: string };

function secret(): Uint8Array | null {
  const value = process.env.ADMIN_SESSION_SECRET ?? "";
  return value.length >= 32 ? new TextEncoder().encode(value) : null;
}

export function allowedEmails(): string[] {
  return (process.env.ADMIN_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedEmail(email: string): boolean {
  return allowedEmails().includes(email.trim().toLowerCase());
}

/** 로그인 주소와 쿠키의 기준. 요청의 Host 헤더는 믿지 않는다. */
export function baseUrl(): string | null {
  const value =
    process.env.ADMIN_BASE_URL ??
    (process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
  try {
    const url = new URL(value);
    const local = url.hostname === "localhost";
    return url.protocol === "https:" || local ? url.origin : null;
  } catch {
    return null;
  }
}

const isSecure = () => baseUrl()?.startsWith("https:") ?? true;
export const sessionCookieName = () =>
  isSecure() ? "__Host-admin_session" : "admin_session";
export const loginCookieName = () =>
  isSecure() ? "__Host-admin_login" : "admin_login";

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: isSecure(),
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

async function sign(
  audience: string,
  claims: Record<string, string>,
  expires: string,
): Promise<string> {
  const key = secret();
  if (!key) throw new Error("ADMIN_SESSION_SECRET 없음");
  return new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(key);
}

async function verify(audience: string, token: string | undefined) {
  const key = secret();
  if (!key || !token) return null;
  try {
    const { payload } = await jwtVerify(token, key, {
      issuer: ISSUER,
      audience,
      algorithms: ["HS256"],
      requiredClaims: ["exp"],
    });
    return payload;
  } catch {
    return null;
  }
}

export const createSession = (email: string) =>
  sign("session", { email }, `${SESSION_HOURS}h`);

/** 허용 목록을 매번 다시 본다. 목록에서 빼면 기존 세션도 바로 막힌다. */
export async function readSession(
  token: string | undefined,
): Promise<{ email: string } | null> {
  const payload = await verify("session", token);
  const email = payload?.email;
  return typeof email === "string" && isAllowedEmail(email) ? { email } : null;
}

export const createLoginAttempt = (attempt: LoginAttempt) =>
  sign("login", attempt, `${LOGIN_MINUTES}m`);
export const LOGIN_MAX_AGE = LOGIN_MINUTES * 60;

export async function readLoginAttempt(
  token: string | undefined,
): Promise<LoginAttempt | null> {
  const p = await verify("login", token);
  return typeof p?.state === "string" &&
    typeof p.nonce === "string" &&
    typeof p.verifier === "string"
    ? { state: p.state, nonce: p.nonce, verifier: p.verifier }
    : null;
}
