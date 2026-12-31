import type { Analytics } from "./analytics";
import type { AppleAnalytics } from "./appstore";
import type { Source } from "./source";

/** 정해 둔 기준으로 숫자를 비교해 만든 제안. 원인을 단정하지 않고 확인할 일을 말한다. */
export type Insight = { title: string; evidence: string; action: string; from: string };
export type Advice = {
  insights: Insight[];
  /** 연결된 곳이 하나도 없으면 disconnected, 숫자가 적어 비교하지 못했으면 few */
  state: "disconnected" | "few" | "ready";
};

/** 업계 기준이 아니라 우리가 정한 출발값이다. 쌓인 숫자를 보고 고친다. */
export const LIMITS = {
  change: 0.2,
  minUsers: 20,
  minDownloads: 10,
  minImpressions: 300,
  minPageViews: 50,
  downloadsPerPageView: 0.2,
  pageViewsPerImpression: 0.05,
  minMonthlyUsers: 30,
  newUserShare: 0.8,
};

const GA = "Google Analytics";
const APPLE = "Apple 분석";
const n = (value: number) => value.toLocaleString("ko-KR");
const percent = (value: number) => `${Math.round(value * 100)}%`;
const compare = (label: string, before: number, now: number) =>
  `${label} ${n(before)} → ${n(now)} (직전 7일 대비 ${now >= before ? "+" : "-"}${percent(Math.abs(now - before) / before)})`;

export function advise(ga: Source<Analytics>, apple: Source<AppleAnalytics>): Advice {
  const insights: Insight[] = [];
  let checked = false;
  /** 앞 기간의 값이 너무 작으면 비교하지 않는다. 3명이 2명이 된 것을 문제로 보지 않기 위해서다. */
  const change = (now: number, before: number | null, min: number) => {
    if (before === null || before < min) return null;
    checked = true;
    const rate = (now - before) / before;
    return rate <= -LIMITS.change ? "down" : rate >= LIMITS.change ? "up" : "same";
  };

  if (apple.state === "ok" && apple.data.trends) {
    const { impressions, pageViews, downloads } = apple.data.trends;
    const seen = change(impressions.current, impressions.previous, LIMITS.minImpressions);
    const got = change(downloads.current, downloads.previous, LIMITS.minDownloads);
    if (got === "down")
      insights.push({
        title: "App Store 첫 다운로드가 줄었습니다",
        evidence: compare("첫 다운로드", downloads.previous!, downloads.current),
        action:
          seen === "down"
            ? "스토어 노출도 함께 줄었습니다. 검색 키워드와 앱 이름, 부제를 점검하고 홍보를 멈춘 곳이 있는지 확인하세요."
            : `${seen ? "노출은 크게 줄지 않았습니다. " : ""}최근 바꾼 스토어 캡처나 설명, 새로 올라온 낮은 평점을 확인하세요.`,
        from: APPLE,
      });
    else if (seen === "down")
      insights.push({
        title: "App Store 노출이 줄었습니다",
        evidence: compare("노출", impressions.previous!, impressions.current),
        action: "검색 키워드와 앱 이름, 부제를 점검하세요.",
        from: APPLE,
      });
    if (got === "up")
      insights.push({
        title: "App Store 첫 다운로드가 늘었습니다",
        evidence: compare("첫 다운로드", downloads.previous!, downloads.current),
        action: "이 기간에 한 홍보나 업데이트를 적어 두고, 효과가 있던 일을 이어가세요.",
        from: APPLE,
      });

    if (pageViews.current >= LIMITS.minPageViews) {
      checked = true;
      const rate = downloads.current / pageViews.current;
      if (rate < LIMITS.downloadsPerPageView)
        insights.push({
          title: "제품 페이지를 보고도 받지 않는 사람이 많습니다",
          evidence: `제품 페이지 조회 ${n(pageViews.current)}, 첫 다운로드 ${n(downloads.current)} (${percent(rate)})`,
          action: "첫 번째 캡처와 설명 첫 줄에서 무엇을 하는 앱인지 바로 보이게 고치세요.",
          from: APPLE,
        });
    }
    if (impressions.current >= LIMITS.minImpressions) {
      checked = true;
      const rate = pageViews.current / impressions.current;
      if (rate < LIMITS.pageViewsPerImpression)
        insights.push({
          title: "노출은 되지만 눌러 보는 사람이 적습니다",
          evidence: `노출 ${n(impressions.current)}, 제품 페이지 조회 ${n(pageViews.current)} (${percent(rate)})`,
          action: "검색 결과에 보이는 아이콘, 앱 이름, 부제를 바꿔 보세요.",
          from: APPLE,
        });
    }
  }

  if (ga.state === "ok") {
    const { last7, prev7, last28 } = ga.data;
    const active = change(last7.activeUsers, prev7.activeUsers, LIMITS.minUsers);
    const fresh = change(last7.newUsers, prev7.newUsers, LIMITS.minUsers);
    if (active === "down")
      insights.push({
        title: "활성 이용자가 줄었습니다",
        evidence: compare("활성 이용자", prev7.activeUsers, last7.activeUsers),
        action:
          fresh === "down"
            ? "신규 이용자도 함께 줄었습니다. 스토어 노출과 홍보부터 확인하세요."
            : `${fresh ? "신규 이용자는 크게 줄지 않았습니다. " : ""}기존 이용자가 떠났을 수 있으니 최근 업데이트 뒤의 오류 신고와 리뷰를 확인하세요.`,
        from: GA,
      });
    if (active === "up")
      insights.push({
        title: "활성 이용자가 늘었습니다",
        evidence: compare("활성 이용자", prev7.activeUsers, last7.activeUsers),
        action: "이 기간에 한 홍보나 업데이트를 적어 두고, 효과가 있던 일을 이어가세요.",
        from: GA,
      });
    if (last28.activeUsers >= LIMITS.minMonthlyUsers) {
      checked = true;
      const share = last28.newUsers / last28.activeUsers;
      if (share >= LIMITS.newUserShare)
        insights.push({
          title: "이용자 대부분이 신규입니다",
          evidence: `최근 28일 활성 이용자 ${n(last28.activeUsers)}, 그중 신규 ${n(last28.newUsers)}`,
          action:
            "막 출시했거나 홍보 중이면 자연스러운 일입니다. 아니라면 첫 사용 과정에서 막히는 곳이 있는지 직접 따라가 보세요.",
          from: GA,
        });
    }
  }

  const connected = ga.state === "ok" || apple.state === "ok";
  return { insights, state: !connected ? "disconnected" : checked ? "ready" : "few" };
}
