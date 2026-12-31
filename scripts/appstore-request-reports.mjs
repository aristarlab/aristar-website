// Apple 분석 보고서 생성을 앱마다 한 번 요청한다. Admin 역할 키가 필요하다.
// CEO가 직접 실행하고, 끝나면 Admin 키는 App Store Connect에서 폐기한다.
// 실행: node scripts/appstore-request-reports.mjs <발급자ID> <키ID> <.p8 파일 경로>
import { readFileSync } from "node:fs";
import { SignJWT, importPKCS8 } from "jose";

const APPS = { 쉬운암기: "6786281385", "Starlane Tetherwing": "6846690867" };
const [issuer, keyId, path] = process.argv.slice(2);
if (!issuer || !keyId || !path) {
  console.error("사용법: node scripts/appstore-request-reports.mjs <발급자ID> <키ID> <.p8 경로>");
  process.exit(1);
}

const token = await new SignJWT({})
  .setProtectedHeader({ alg: "ES256", kid: keyId, typ: "JWT" })
  .setIssuer(issuer)
  .setAudience("appstoreconnect-v1")
  .setIssuedAt()
  .setExpirationTime("10m")
  .sign(await importPKCS8(readFileSync(path, "utf8"), "ES256"));

for (const [name, id] of Object.entries(APPS)) {
  const response = await fetch("https://api.appstoreconnect.apple.com/v1/analyticsReportRequests", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      data: {
        type: "analyticsReportRequests",
        attributes: { accessType: "ONGOING" },
        relationships: { app: { data: { type: "apps", id } } },
      },
    }),
  });
  const result =
    response.status === 201
      ? "요청 완료. 첫 보고서는 1~2일 뒤 나옵니다."
      : response.status === 409
        ? "이미 요청돼 있거나 충돌이 있습니다(409)."
        : `실패(${response.status}). 키 역할이 Admin인지 확인해 주세요.`;
  console.log(`${name}: ${result}`);
  if (response.status !== 201 && response.status !== 409) process.exitCode = 1;
}
