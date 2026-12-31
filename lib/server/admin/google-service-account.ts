import "server-only";
import { SignJWT, importPKCS8 } from "jose";
import { z } from "zod";
import { fetchJson } from "./http";
import { pem } from "./source";

export const SERVICE_ACCOUNT_ENV = [
  "GOOGLE_SA_CLIENT_EMAIL",
  "GOOGLE_SA_PRIVATE_KEY",
];

export async function serviceAccountToken(
  clientEmail: string,
  privateKey: string,
  scope: string,
): Promise<string> {
  const assertion = await new SignJWT({ scope })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(clientEmail)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(await importPKCS8(pem(privateKey), "RS256"));
  const { access_token } = await fetchJson(
    "Google 서비스 계정",
    "https://oauth2.googleapis.com/token",
    z.object({ access_token: z.string() }),
    {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }),
    },
  );
  return access_token;
}
