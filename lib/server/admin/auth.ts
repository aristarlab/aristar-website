import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { baseUrl, readSession, sessionCookieName } from "./session";

export async function currentAdmin() {
  return readSession((await cookies()).get(sessionCookieName())?.value);
}

/** 데이터를 읽는 모든 관리자 페이지의 첫 줄에서 부른다. middleware만 믿지 않는다. */
export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** 상태를 바꾸는 요청은 우리 관리자 화면에서 온 것만 받는다. */
export function isSameOrigin(request: Request): boolean {
  const base = baseUrl();
  return base !== null && request.headers.get("origin") === base;
}

export function apiError(status: number, code: string, message: string) {
  return Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
