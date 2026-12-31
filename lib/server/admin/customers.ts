import type { Mail } from "../gmail";

export type Customer = { email: string; name: string; open: number; mails: Mail[] };

/** 발신자별 묶음. 화면을 그릴 때마다 새로 만들고 저장하지 않는다. */
export function groupCustomers(mails: Mail[]): Customer[] {
  const groups = new Map<string, Mail[]>();
  for (const mail of mails)
    groups.set(mail.fromEmail, [...(groups.get(mail.fromEmail) ?? []), mail]);
  return [...groups]
    .map(([email, list]) => {
      const sorted = list.sort((a, b) => b.date.localeCompare(a.date));
      return {
        email,
        name: sorted[0].fromName,
        open: sorted.filter((m) => !m.status.endsWith("완료")).length,
        mails: sorted,
      };
    })
    .sort((a, b) => b.mails[0].date.localeCompare(a.mails[0].date));
}
