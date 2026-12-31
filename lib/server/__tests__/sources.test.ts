import assert from "node:assert/strict";
import { test } from "node:test";
import { getAnalytics, parseAnalytics } from "@/lib/server/admin/analytics";
import { mergeInstances, parseAppStoreReviews, parseReport, summarize } from "@/lib/server/admin/appstore";
import { groupCustomers } from "@/lib/server/admin/customers";
import { advise } from "@/lib/server/admin/insights";
import { parsePlayReviews } from "@/lib/server/admin/play";
import { decodeReport, parseInstalls } from "@/lib/server/admin/play-installs";
import { products } from "@/lib/server/admin/products";
import { addDays, weekTrend } from "@/lib/server/admin/trend";
import { UNCLASSIFIED, classify, isNotice } from "@/lib/server/admin/taxonomy";
import { getMail, listMail, setMailStatus } from "@/lib/server/gmail";
import { isSupportMail, parseAddress, readBody } from "@/lib/server/gmail/message";

const mail = (over: Partial<Parameters<typeof classify>[0]> = {}) =>
  classify({ subject: "", text: "", from: "a@example.test", to: "support@aristar.io", ...over });

test("분류는 제목 태그, 별칭, 키워드 순서다", () => {
  assert.equal(mail({ subject: "[algo-trading] 단어장 문의" }).business, "algo-trading");
  assert.equal(mail({ to: "support+content@aristar.io", text: "단어장" }).business, "content-automation");
  assert.equal(mail({ text: "단어장이 사라졌어요" }).business, "esay-memory-eng");
  assert.equal(mail({ subject: "[starlane-tetherwing] hi" }).business, "starlane-tetherwing");
});

test("여러 사업에 걸치거나 맞는 규칙이 없으면 미분류다", () => {
  assert.equal(mail({ text: "단어장 앱과 게임 보스" }).business, UNCLASSIFIED);
  assert.equal(mail({ text: "안녕하세요" }).business, UNCLASSIFIED);
  assert.equal(mail({ text: "Please read this" }).business, UNCLASSIFIED);
  assert.equal(mail({ text: "EA를 MT5에 넣는 법" }).business, "algo-trading");
  assert.equal(mail({ subject: "[없는-태그] 안녕" }).business, UNCLASSIFIED);
});

test("법무 문구와 google.com 발신은 법무 유형이 붙는다", () => {
  assert.ok(mail({ text: "제 개인정보 삭제 요청합니다" }).types.includes("법무"));
  assert.ok(mail({ from: "x@accounts.google.com" }).types.includes("법무"));
  assert.ok(!mail({ from: "x@notgoogle.com" }).types.includes("법무"));
});

test("자동 메일은 알림으로 모으고 법무 통지는 빼지 않는다", () => {
  const apple = mail({ from: "no_reply@email.apple.com", text: "개인정보 처리방침, 결제, 지원" });
  assert.deepEqual(apple.types, ["알림"]);
  assert.ok(isNotice(apple));
  assert.ok(!isNotice(mail({ from: "no_reply@email.apple.com", subject: "저작권 분쟁 안내" })));
  const review = { from: "no_reply@email.apple.com", subject: "There's an issue with your App (iOS) submission." };
  assert.deepEqual(mail(review).types, ["알림", "심사"]);
  assert.ok(!isNotice(mail(review)));
  assert.ok(!isNotice(mail({ from: "googleplay-noreply@google.com" })));
  assert.deepEqual(mail({ from: "noreply@google.com" }).types, ["알림"]);
  assert.deepEqual(mail({ from: "x@notapple.com", text: "환불해 주세요" }).types, ["환불"]);
});

test("support@로 온 메일만 통과한다", () => {
  const to = (value: string, name = "To") => isSupportMail({ headers: [{ name, value }] });
  assert.ok(to("support@aristar.io"));
  assert.ok(to('"Team" <Support+esay@aristar.io>, b@example.test'));
  assert.ok(to("support@aristar.io", "Delivered-To"));
  assert.ok(!to("me@example.test"));
  assert.ok(!to("notsupport@aristar.io"));
  assert.ok(!to("support@aristar.io.example.test"));
  assert.ok(!to("support@aristar.io", "Subject"));
});

test("본문은 글자만 남기고 첨부는 이름만 읽는다", () => {
  const b64 = (s: string) => Buffer.from(s).toString("base64url");
  const html = "<style>x{}</style><p>안녕 &lt;b&gt;</p><script>alert(1)</script><img src=x>끝";
  assert.deepEqual(
    readBody({
      parts: [
        { mimeType: "text/html", body: { data: b64(html) } },
        { mimeType: "text/plain", filename: "a.txt", body: { data: b64("첨부 내용") } },
      ],
    }),
    { text: "안녕 <b>\n끝", attachments: ["a.txt"] },
  );
  assert.deepEqual(parseAddress('"홍 길동" <A@Example.test>'), {
    name: "홍 길동",
    email: "a@example.test",
  });
});

test("키가 없으면 외부를 부르지 않고 '연결 전'이다", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response("{}"));
  assert.equal((await listMail()).state, "disconnected");
  const source = await getAnalytics(products[0]);
  assert.ok(source.state === "disconnected" && source.missing.includes("GA4_PROPERTY_ESAY_MEMORY_ENG"));
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("Gmail: 개인 메일은 열거나 바꿀 수 없고 상태는 하나만 남는다", async (t) => {
  for (const name of ["GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN"]) {
    process.env[name] = "test";
    t.after(() => delete process.env[name]);
  }
  const message = (id: string, to: string) => ({
    id,
    threadId: id,
    labelIds: ["INBOX", "L_NEW"],
    internalDate: "1767139200000",
    payload: { headers: [{ name: "To", value: to }, { name: "From", value: "a@example.test" }] },
  });
  const posts: { url: string; body: string }[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url.includes("/token")) return Response.json({ access_token: "t" });
    if (init?.method === "POST") {
      posts.push({ url, body: String(init.body) });
      return Response.json({ id: "L_DONE" });
    }
    if (url.endsWith("/labels"))
      return Response.json({ labels: [{ id: "L_NEW", name: "상태/신규" }, { id: "X", name: "영수증" }] });
    return Response.json(
      url.includes("aaaaaaaaaaaaaaaa")
        ? message("aaaaaaaaaaaaaaaa", "me@example.test")
        : message("bbbbbbbbbbbbbbbb", "support@aristar.io"),
    );
  });

  assert.deepEqual(await getMail("aaaaaaaaaaaaaaaa"), { state: "ok", data: null });
  assert.deepEqual(await setMailStatus("aaaaaaaaaaaaaaaa", "상태/완료"), { state: "ok", data: false });
  assert.deepEqual(await setMailStatus("../labels", "상태/완료"), { state: "ok", data: false });
  assert.deepEqual(await setMailStatus("bbbbbbbbbbbbbbbb", "영수증"), { state: "ok", data: false });
  assert.equal(posts.length, 0);

  assert.deepEqual(await setMailStatus("bbbbbbbbbbbbbbbb", "상태/완료"), { state: "ok", data: true });
  assert.deepEqual(JSON.parse(posts[1].body), { addLabelIds: ["L_DONE"], removeLabelIds: ["L_NEW"] });
});

test("외부 오류의 내용은 화면 문구에 넣지 않는다", async (t) => {
  process.env.GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_SECRET = process.env.GMAIL_REFRESH_TOKEN = "test";
  t.after(() => {
    delete process.env.GMAIL_CLIENT_ID;
    delete process.env.GMAIL_CLIENT_SECRET;
    delete process.env.GMAIL_REFRESH_TOKEN;
  });
  const log = t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => new Response("secret-detail", { status: 401 }));
  const source = await listMail();
  assert.ok(source.state === "error" && !source.message.includes("secret-detail"));
  assert.ok(!JSON.stringify(log.mock.calls.map((c) => c.arguments)).includes("secret-detail"));
});

test("Apple 보고서: 열은 이름으로 찾고 같은 날짜는 최근 것만 센다", () => {
  const newer = parseReport("Counts\tDate\tDownload Type\n5\t2026-12-29\tFirst-time download\n", "download type");
  const older = parseReport(
    "Date\tDownload Type\tCounts\n2026-12-29\tFirst-time download\t3\n2026-12-28\tRedownload\t2\n",
    "download type",
  );
  assert.deepEqual(mergeInstances([newer, older]), [
    { date: "2026-12-29", type: "First-time download", count: 5 },
    { date: "2026-12-28", type: "Redownload", count: 2 },
  ]);
  assert.throws(() => parseReport("A\tB\n", "event"));
});

test("리뷰와 분석 응답을 화면용 형태로 바꾼다", () => {
  const [play] = parsePlayReviews("p", {
    reviews: [
      {
        reviewId: "1",
        comments: [
          { userComment: { text: "\t좋아요", lastModified: { seconds: "1767139200" }, starRating: 5 } },
          { developerComment: { text: "감사합니다" } },
        ],
      },
    ],
  });
  assert.equal(play.text, "좋아요");
  assert.equal(play.reply, "감사합니다");

  const [apple] = parseAppStoreReviews("p", {
    data: [
      {
        id: "1",
        attributes: { rating: 4, body: "ok", createdDate: "2026-12-30T01:00:00-08:00" },
        relationships: { response: { data: { id: "r" } } },
      },
    ],
    included: [{ id: "r", attributes: { responseBody: "thanks" } }],
  });
  assert.equal(apple.date, "2026-12-30T09:00:00.000Z");
  assert.equal(apple.reply, "thanks");

  const value = (v: string) => ({ value: v });
  const analytics = parseAnalytics({
    reports: [
      { rows: [{ dimensionValues: [value("last28")], metricValues: ["9", "8", "7", "6"].map(value) }] },
      { metadata: { timeZone: "Asia/Seoul" }, rows: [{ dimensionValues: [value("20261227")], metricValues: [value("3")] }, { dimensionValues: [value("20261229")], metricValues: [value("4")] }] },
      {
        rows: [
          { dimensionValues: [value("iOS"), value("last28")], metricValues: [value("2")] },
          { dimensionValues: [value("Android"), value("last28")], metricValues: [value("7")] },
          { dimensionValues: [value("iOS"), value("last7")], metricValues: [value("1")] },
        ],
      },
    ],
    // 서울은 12월 31일, UTC는 12월 30일이다.
  }, new Date("2026-12-30T16:00:00Z"));
  assert.equal(analytics.last28.sessions, 7);
  assert.equal(analytics.last7.activeUsers, 0);
  assert.equal(analytics.daily.length, 28);
  assert.equal(analytics.daily[0].date, "2026-12-03");
  assert.deepEqual(analytics.daily.slice(-4), [
    { date: "2026-12-27", users: 3 },
    { date: "2026-12-28", users: 0 },
    { date: "2026-12-29", users: 4 },
    { date: "2026-12-30", users: 0 },
  ]);
  assert.deepEqual(analytics.platforms, {
    last7: [{ name: "iOS", users: 1 }],
    last28: [{ name: "Android", users: 7 }, { name: "iOS", users: 2 }],
  });
});

test("고객은 발신자별로 묶고 완료되지 않은 문의를 센다", () => {
  const base = {
    threadId: "", fromName: "A", subject: "", snippet: "", unread: false, business: "", types: [],
  };
  const [first] = groupCustomers([
    { ...base, id: "1", fromEmail: "a@example.test", date: "2026-12-01", status: "상태/완료" },
    { ...base, id: "2", fromEmail: "a@example.test", date: "2026-12-02", status: "상태/신규" },
  ]);
  assert.equal(first.mails.length, 2);
  assert.equal(first.open, 1);
  assert.equal(first.mails[0].id, "2");
});

test("여는 꺾쇠만 가득한 메일도 바로 처리한다", () => {
  const data = Buffer.from("<".repeat(500_000)).toString("base64url");
  const start = performance.now();
  readBody({ mimeType: "text/html", body: { data } });
  assert.ok(performance.now() - start < 1000);
});

const appleReport = (type: string, week: number, before: number) => ({
  newest: "2026-12-30",
  oldest: "2026-12-14",
  rows: [
    { date: "2026-12-30", type, count: 1000 }, // 아직 집계 중인 날은 빼야 한다
    { date: "2026-12-28", type, count: week },
    { date: "2026-12-21", type, count: before },
  ],
});

test("Apple 최근 7일은 집계가 끝난 날까지만 센다", () => {
  const { trends, period } = summarize(
    appleReport("First-time download", 8, 20),
    appleReport("Impression", 900, 1000),
  );
  assert.deepEqual(period, { from: "2026-12-15", to: "2026-12-28" });
  assert.deepEqual(trends?.downloads, { from: "2026-12-22", to: "2026-12-28", current: 8, previous: 20 });
  assert.equal(trends?.pageViews.current, 0);
  assert.equal(summarize(null, null).period, null);
});

test("직전 7일을 다 덮지 못하면 비교하지 않는다", () => {
  const days = [{ date: "2026-12-28", count: 3 }];
  assert.equal(weekTrend(days, "2026-12-28", "2026-12-20")?.previous, null);
  assert.equal(weekTrend(days, "2026-12-28", "2026-12-25"), null);
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("Google Play 설치 보고서는 UTF-16이어도 읽고 국가를 합친다", () => {
  const csv =
    "\uFEFFDate,Package Name,Country,Daily Device Installs,Daily User Installs\r\n" +
    "2026-12-24,p,KR,9,3\r\n2026-12-24,p,US,9,2\r\n";
  const text = decodeReport(new Uint8Array(Buffer.from(csv, "utf16le")));
  assert.deepEqual(parseInstalls(text), [{ date: "2026-12-24", count: 5 }]);
  assert.throws(() => parseInstalls("a,b\n"));
});

test("대응 제안은 근거 숫자가 충분할 때만 나온다", () => {
  const off = { state: "disconnected" as const, missing: [] };
  const totals = (activeUsers: number, newUsers: number) => ({
    activeUsers, newUsers, sessions: 0, screenPageViews: 0,
  });
  const ga = (now: number, before: number, fresh = 0) => ({
    state: "ok" as const,
    data: {
      last7: totals(now, 30), prev7: totals(before, 30), last28: totals(100, fresh),
      daily: [], platforms: { last7: [], last28: [] },
    },
  });
  assert.equal(advise(off, off).state, "disconnected");
  assert.deepEqual(advise(ga(99, 100), off), { insights: [], state: "ready" });
  assert.match(advise(ga(70, 100), off).insights[0].evidence, /100 → 70 .*-30%/);
  assert.match(advise(ga(70, 100), off).insights[0].action, /기존 이용자/);

  const fewNew = ga(70, 100);
  fewNew.data.prev7.newUsers = 2;
  assert.doesNotMatch(advise(fewNew, off).insights[0].action, /신규 이용자는/);

  const small = ga(1, 5);
  small.data.prev7.newUsers = 2;
  small.data.last28 = totals(6, 6);
  assert.deepEqual(advise(small, off), { insights: [], state: "few" });

  const apple = {
    state: "ok" as const,
    data: summarize(appleReport("First-time download", 8, 20), appleReport("Impression", 900, 1000)),
  };
  const titles = advise(off, apple).insights.map((i) => i.title);
  assert.ok(titles.some((t) => t.includes("첫 다운로드가 줄었습니다")));
  assert.ok(titles.some((t) => t.includes("눌러 보는 사람이 적습니다")));
});

test("메일 목록은 1분 동안 다시 쓰고, 한도 초과는 권한 오류로 보이지 않는다", async (t) => {
  process.env.GMAIL_CLIENT_ID = process.env.GMAIL_CLIENT_SECRET = process.env.GMAIL_REFRESH_TOKEN = "test";
  t.after(() => {
    delete process.env.GMAIL_CLIENT_ID;
    delete process.env.GMAIL_CLIENT_SECRET;
    delete process.env.GMAIL_REFRESH_TOKEN;
  });
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  t.mock.method(console, "error", () => {});
  const id = "bbbbbbbbbbbbbbbb";
  let lists = 0;
  let limited = false;
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (limited)
      return Response.json({ error: { errors: [{ reason: "rateLimitExceeded" }] } }, { status: 403 });
    if (url.includes("/token")) return Response.json({ access_token: "t" });
    if (init?.method === "POST") return Response.json({ id: "L_DONE" });
    if (url.endsWith("/labels")) return Response.json({ labels: [] });
    if (url.includes("/messages?")) {
      lists++;
      return Response.json({ messages: [{ id }] });
    }
    return Response.json({
      id,
      threadId: id,
      internalDate: "1767139200000",
      payload: { headers: [{ name: "To", value: "support@aristar.io" }] },
    });
  });
  const statusOf = async () => {
    const source = await listMail();
    return source.state === "ok" ? source.data[0].status : JSON.stringify(source);
  };

  assert.equal(await statusOf(), "상태/신규");
  await setMailStatus(id, "상태/완료");
  assert.equal(await statusOf(), "상태/완료");
  assert.equal(lists, 1);

  t.mock.timers.tick(60_000);
  limited = true;
  assert.match(await statusOf(), /한도/);
  limited = false;
  assert.equal(await statusOf(), "상태/신규");
  assert.equal(lists, 2);

  // 서버가 멈춰 타이머가 돌지 않아도 1분이 지나면 새로 읽는다.
  t.mock.timers.setTime(Date.now() + 60_000);
  await statusOf();
  assert.equal(lists, 3);
  t.mock.timers.tick(60_000);
});
