import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/admin/auth";
import { isNotice, taxonomy } from "@/lib/server/admin/taxonomy";
import { MAIL_LIMIT, listMail } from "@/lib/server/gmail";
import MailList, { shortStatus } from "../../_components/MailList";
import Pills from "../../_components/Pills";
import SourceNotice from "../../_components/SourceNotice";

export const metadata: Metadata = { title: "메일" };

export default async function MailPage({ searchParams }: { searchParams: Promise<{ status?: string; kind?: string }> }) {
  await requireAdmin();
  const { status = "", kind = "" } = await searchParams;
  const source = await listMail();
  const { statuses } = taxonomy();

  if (source.state !== "ok")
    return (
      <>
        <h1>메일</h1>
        <SourceNotice name="메일" source={source} />
      </>
    );

  const mails = source.data.filter(
    (m) =>
      (!status || m.status === status) && (kind === "all" || isNotice(m) === (kind === "notice")),
  );

  return (
    <>
      <h1>메일</h1>
      <p className="adm-meta">
        support@aristar.io로 온 최근 {MAIL_LIMIT}건입니다. 제목을 누르면 본문이 열리고 처리 상태를
        바꿀 수 있습니다. 새 메일은 1분 안에 나타납니다.
      </p>
      <p className="adm-meta">
        스팸함에 있는 메일은 나오지 않습니다. 개인정보 삭제 요청은 Gmail에서도 확인하세요.
      </p>
      <p className="adm-meta">
        Apple, 국세청 같은 서비스의 자동 메일은 &lsquo;알림&rsquo;에 따로 모읍니다. 앱 심사
        결과와 정책 통지처럼 확인이 필요한 메일은 받은 문의에 함께 나옵니다.
      </p>
      <Pills
        label="메일 구분"
        path="/admin/mail"
        params={{ status, kind }}
        name="kind"
        options={[
          { value: "", label: "받은 문의" },
          { value: "notice", label: "알림" },
          { value: "all", label: "모두" },
        ]}
      />
      <Pills
        label="처리 상태"
        path="/admin/mail"
        params={{ status, kind }}
        name="status"
        options={[
          { value: "", label: "전체" },
          ...statuses.map((s) => ({ value: s, label: shortStatus(s) })),
        ]}
      />
      {mails.length > 0 ? (
        <MailList mails={mails} />
      ) : (
        <p className="adm-empty">조건에 맞는 메일이 없습니다.</p>
      )}
    </>
  );
}
