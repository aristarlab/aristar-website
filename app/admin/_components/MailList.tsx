import { businessName, taxonomy } from "@/lib/server/admin/taxonomy";
import type { Mail } from "@/lib/server/gmail";
import MailRow from "./MailRow";
import { formatTime } from "./format";

export const shortStatus = (status: string) => status.replace("상태/", "");

export default function MailList({ mails }: { mails: Mail[] }) {
  const statuses = taxonomy().statuses.map((s) => ({ value: s, label: shortStatus(s) }));
  return (
    <ul className="adm-mails">
      {mails.map((m) => (
        <MailRow
          key={m.id}
          id={m.id}
          subject={m.subject}
          meta={[m.fromName, businessName(m.business), ...m.types].join(" · ")}
          date={m.date}
          time={formatTime(m.date)}
          status={m.status}
          statuses={statuses}
        />
      ))}
    </ul>
  );
}
