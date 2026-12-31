/** 7일 합계와 바로 앞 7일 합계. 앞 7일을 다 덮지 못하면 previous는 null이다. */
export type Trend = { from: string; to: string; current: number; previous: number | null };
export type DayCount = { date: string; count: number };

const DAY_MS = 86_400_000;
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

export function sumBetween(days: DayCount[], from: string, to: string): number {
  return days.reduce((sum, d) => (d.date >= from && d.date <= to ? sum + d.count : sum), 0);
}

export function weekTrend(days: DayCount[], end: string, coveredFrom: string): Trend | null {
  const from = addDays(end, -6);
  if (coveredFrom > from) return null;
  const before = addDays(end, -13);
  return {
    from,
    to: end,
    current: sumBetween(days, from, end),
    previous: coveredFrom <= before ? sumBetween(days, before, addDays(end, -7)) : null,
  };
}
