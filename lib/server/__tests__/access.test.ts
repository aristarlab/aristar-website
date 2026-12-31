import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { verifyIdToken } from "@/lib/server/admin/google-login";
import { createSession, readSession } from "@/lib/server/admin/session";

const EMAIL = "ceo@example.test";
const SECRET = "test-only-secret-test-only-secret-1234";

beforeEach(() => {
  process.env.ADMIN_BASE_URL = "http://localhost:3000";
  process.env.ADMIN_SESSION_SECRET = SECRET;
  process.env.ADMIN_ALLOWED_EMAILS = EMAIL;
});

const visit = (path: string, cookie?: string) =>
  middleware(
    new NextRequest(`http://localhost:3000${path}`, {
      headers: cookie ? { cookie: `admin_session=${cookie}` } : {},
    }),
  );

test("비로그인 화면 요청은 로그인으로 보낸다", async () => {
  for (const path of [
    "/admin",
    "/admin/",
    "/admin/mail",
    "/admin/mail/18c0ffee18c0ffee",
    "/admin/customers",
    "/admin/connections",
    "/ADMIN/mail",
  ]) {
    const response = await visit(path);
    assert.equal(response.status, 307, path);
    assert.equal(response.headers.get("location"), "http://localhost:3000/admin/login");
  }
});

test("비로그인 API 요청은 401이다", async () => {
  for (const path of ["/api/admin/mail/18c0ffee18c0ffee/status", "/api/admin/auth/logout", "/api/admin"])
    assert.equal((await visit(path)).status, 401, path);
});

test("로그인 경로와 공개 페이지는 열린다", async () => {
  for (const path of ["/admin/login", "/api/admin/auth/login", "/", "/esay-memory-eng", "/administrator"])
    assert.equal((await visit(path)).headers.get("x-middleware-next"), "1", path);
});

test("관리자 응답은 캐시와 색인을 막고 공개 페이지는 그대로 둔다", async () => {
  const admin = await visit("/admin", await createSession(EMAIL));
  assert.equal(admin.headers.get("x-middleware-next"), "1");
  assert.match(admin.headers.get("cache-control") ?? "", /no-store/);
  assert.match(admin.headers.get("x-robots-tag") ?? "", /noindex/);
  assert.equal((await visit("/")).headers.get("cache-control"), null);
});

test("공개 페이지는 aristar.io에서만 검색에 나온다", async () => {
  const robots = async (path: string, headers: Record<string, string>) =>
    (await middleware(new NextRequest(`http://localhost:3000${path}`, { headers }))).headers.get(
      "x-robots-tag",
    );
  for (const path of ["/", "/privacy.html", "/starlane-tetherwing-privacy"]) {
    assert.equal(await robots(path, { host: "aristar.io" }), null, path);
    assert.equal(await robots(path, { host: "internal", "x-forwarded-host": "www.aristar.io" }), null, path);
    for (const host of ["admin.aristar.io", "main.example.test", "aristar.io.example.test"])
      assert.match((await robots(path, { host })) ?? "", /noindex/, `${host}${path}`);
    assert.match((await robots(path, {})) ?? "", /noindex/, path);
  }
  // 관리자 화면은 주소와 상관없이 막는다.
  assert.match((await robots("/admin/login", { host: "aristar.io" })) ?? "", /noindex/);
});

test("정적 문서에는 CSP를 붙이지 않는다", async () => {
  for (const path of ["/privacy.html", "/terms.html", "/starlane-tetherwing-support.html"])
    assert.equal((await visit(path)).headers.get("content-security-policy"), null, path);
  assert.match((await visit("/")).headers.get("content-security-policy") ?? "", /nonce-/);
});

test("위조·만료·다른 용도의 세션은 거부한다", async () => {
  const token = await createSession(EMAIL);
  assert.deepEqual(await readSession(token), { email: EMAIL });
  const [head, , signature] = token.split(".");
  const forged = Buffer.from(JSON.stringify({ email: EMAIL, exp: 9e9 })).toString("base64url");
  assert.equal(await readSession(`${head}.${forged}.${signature}`), null);
  const none = Buffer.from('{"alg":"none"}').toString("base64url");
  assert.equal(await readSession(`${none}.${forged}.`), null);

  const make = (audience: string, exp: number) =>
    new SignJWT({ email: EMAIL })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("aristar-admin")
      .setAudience(audience)
      .setExpirationTime(exp)
      .sign(new TextEncoder().encode(SECRET));
  const now = Math.floor(Date.now() / 1000);
  assert.equal(await readSession(await make("session", now - 60)), null);
  assert.equal(await readSession(await make("login", now + 60)), null);
});

test("허용 목록에서 빼면 기존 세션도 막히고, 설정이 없으면 아무도 못 들어온다", async () => {
  const token = await createSession(EMAIL);
  process.env.ADMIN_ALLOWED_EMAILS = "";
  assert.equal(await readSession(token), null);
  process.env.ADMIN_ALLOWED_EMAILS = EMAIL;
  process.env.ADMIN_SESSION_SECRET = "short";
  assert.equal(await readSession(token), null);
  assert.equal((await visit("/admin", token)).status, 307);
});

test("Google ID 토큰은 대상·nonce·이메일 확인 여부가 모두 맞아야 한다", async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: "RS256" }] });
  const make = (claims: Record<string, unknown>, audience = "client") =>
    new SignJWT({ email: EMAIL, email_verified: true, nonce: "n", ...claims })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer("https://accounts.google.com")
      .setAudience(audience)
      .setExpirationTime("5m")
      .sign(privateKey);
  assert.equal(await verifyIdToken(await make({}), "client", "n", keys), EMAIL);
  assert.equal(await verifyIdToken(await make({ nonce: "x" }), "client", "n", keys), null);
  assert.equal(await verifyIdToken(await make({ email_verified: false }), "client", "n", keys), null);
  assert.equal(await verifyIdToken(await make({}, "other"), "client", "n", keys), null);
});
