const KST = "Asia/Seoul";
const day = new Intl.DateTimeFormat("ko-KR", { timeZone: KST, dateStyle: "medium" });
const time = new Intl.DateTimeFormat("ko-KR", {
  timeZone: KST,
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const number = new Intl.NumberFormat("ko-KR");

export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatTime = (iso: string) => time.format(new Date(iso));
export const formatNumber = (value: number) => number.format(value);
/** "2026-12-30" → "12월 30일". 시간대가 없는 날짜라 글자만 바꾼다. */
export const formatShortDay = (date: string) =>
  `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;
