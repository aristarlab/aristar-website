// Gmail 읽기·라벨 권한을 한 번 승인받아 갱신 토큰을 .env.local에 추가한다.
// CEO가 직접 실행한다: node --env-file=.env.local scripts/gmail-authorize.mjs
// 토큰은 화면에 출력하지 않는다.
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";

const file = process.argv[2] ?? ".env.local";
const { GMAIL_CLIENT_ID: clientId, GMAIL_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error("GMAIL_CLIENT_ID와 GMAIL_CLIENT_SECRET을 먼저 .env.local에 넣어 주세요.");
  process.exit(1);
}
if (existsSync(file) && /^GMAIL_REFRESH_TOKEN=./m.test(readFileSync(file, "utf8"))) {
  console.error(`${file}에 GMAIL_REFRESH_TOKEN이 이미 있습니다. 다시 받으려면 그 줄을 지워 주세요.`);
  process.exit(1);
}

const state = randomBytes(24).toString("base64url");
const verifier = randomBytes(32).toString("base64url");

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.searchParams.get("state") !== state) {
    res.writeHead(404).end();
    return;
  }
  const done = (ok, message) => {
    res
      .writeHead(200, { "Content-Type": "text/plain; charset=utf-8" })
      .end(`${message} 이 창은 닫아도 됩니다.`);
    console.log(message);
    process.exitCode = ok ? 0 : 1;
    server.close();
    server.closeAllConnections();
  };
  const code = url.searchParams.get("code");
  if (!code) return done(false, "승인이 취소됐습니다.");
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
      }),
    });
    const { refresh_token: token } = await response.json();
    if (!token) return done(false, "토큰을 받지 못했습니다. 클라이언트 설정을 확인해 주세요.");
    appendFileSync(file, `\nGMAIL_REFRESH_TOKEN=${token}\n`, { mode: 0o600 });
    done(true, `${file}에 저장했습니다. 개발 서버를 다시 시작해 주세요.`);
  } catch {
    done(false, "Google에 연결하지 못했습니다.");
  }
});

let redirectUri;
server.listen(0, "127.0.0.1", () => {
  redirectUri = `http://127.0.0.1:${server.address().port}`;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/gmail.modify",
    access_type: "offline",
    prompt: "consent",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  console.log("support@ 메일을 받는 Google 계정으로 아래 주소를 열어 승인해 주세요.\n");
  console.log(url.toString());
});
