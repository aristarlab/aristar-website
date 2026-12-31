import "server-only";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { z } from "zod";
import { fetchJson } from "./http";
import { baseUrl, type LoginAttempt } from "./session";

const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);

export function loginConfig() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const base = baseUrl();
  if (!clientId || !clientSecret || !base) return null;
  return {
    clientId,
    clientSecret,
    redirectUri: `${base}/api/admin/auth/callback`,
  };
}

/** 로그인에 필요한 환경변수 중 빠진 이름. 값은 다루지 않는다. */
export function missingLoginEnv(): string[] {
  const missing = [
    "GOOGLE_OAUTH_CLIENT_ID",
    "GOOGLE_OAUTH_CLIENT_SECRET",
    "ADMIN_ALLOWED_EMAILS",
  ].filter((name) => !process.env[name]?.trim());
  if ((process.env.ADMIN_SESSION_SECRET ?? "").length < 32)
    missing.push("ADMIN_SESSION_SECRET (32자 이상)");
  if (!baseUrl()) missing.push("ADMIN_BASE_URL");
  return missing;
}

function randomToken(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
    "base64url",
  );
}

export function newLoginAttempt(): LoginAttempt {
  return { state: randomToken(), nonce: randomToken(), verifier: randomToken() };
}

export async function buildLoginUrl(
  config: NonNullable<ReturnType<typeof loginConfig>>,
  attempt: LoginAttempt,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(attempt.verifier),
  );
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    scope: "openid email",
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: Buffer.from(digest).toString("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

/** Google이 서명한 ID 토큰에서 확인된 이메일만 돌려준다. */
export async function verifyIdToken(
  idToken: string,
  clientId: string,
  nonce: string,
  keys: JWTVerifyGetKey = JWKS,
): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(idToken, keys, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: clientId,
      algorithms: ["RS256"],
    });
    if (payload.nonce !== nonce || payload.email_verified !== true) return null;
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}

export async function exchangeCode(
  config: NonNullable<ReturnType<typeof loginConfig>>,
  code: string,
  attempt: LoginAttempt,
): Promise<string | null> {
  const { id_token } = await fetchJson(
    "Google 로그인",
    "https://oauth2.googleapis.com/token",
    z.object({ id_token: z.string() }),
    {
      method: "POST",
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: "authorization_code",
        code,
        code_verifier: attempt.verifier,
      }),
    },
  );
  return verifyIdToken(id_token, config.clientId, attempt.nonce);
}
