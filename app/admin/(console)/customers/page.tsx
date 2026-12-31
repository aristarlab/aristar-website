import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/admin/auth";
import { groupCustomers } from "@/lib/server/admin/customers";
import { isNotice } from "@/lib/server/admin/taxonomy";
import { MAIL_LIMIT, listMail } from "@/lib/server/gmail";
import MailList from "../../_components/MailList";
import SourceNotice from "../../_components/SourceNotice";
import { formatDay } from "../../_components/format";

export const metadata: Metadata = { title: "문의·고객" };

export default async function CustomersPage() {
  await requireAdmin();
  const source = await listMail();
  const customers = source.state === "ok" ? groupCustomers(source.data.filter((m) => !isNotice(m))) : [];

  return (
    <>
      <h1>문의·고객</h1>
      <p className="adm-meta">
        support@로 온 최근 {MAIL_LIMIT}건을 보낸 사람별로 묶었습니다. 서비스의 자동 알림은
        뺐습니다. 고객 정보는 저장하지 않습니다.
      </p>
      {source.state !== "ok" ? (
        <SourceNotice name="메일" source={source} />
      ) : customers.length === 0 ? (
        <p className="adm-empty">보낸 사람이 없습니다.</p>
      ) : (
        <div className="adm-people">
          {customers.map((c) => (
            <details key={c.email}>
              <summary>
                <span className="adm-row-main">
                  <span className="adm-strong">{c.name}</span>
                  {c.name !== c.email && <span className="adm-meta">{c.email}</span>}
                </span>
                <span>
                  문의 {c.mails.length}건, 미완료 {c.open}건
                </span>
                <time dateTime={c.mails[0].date}>{formatDay(c.mails[0].date)}</time>
              </summary>
              <MailList mails={c.mails} />
            </details>
          ))}
        </div>
      )}
    </>
  );
}
