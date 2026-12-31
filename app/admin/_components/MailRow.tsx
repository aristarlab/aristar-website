"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  id: string;
  subject: string;
  meta: string;
  date: string;
  time: string;
  status: string;
  statuses: { value: string; label: string }[];
};
type Detail = { body: string; attachments: string[]; fromEmail: string; threadId: string };

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  if (response.status === 401) window.location.assign("/admin/login");
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(data?.error?.message ?? "처리하지 못했습니다. 잠시 뒤 다시 시도하세요.");
  return data;
}

const messageOf = (error: unknown) =>
  error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : "연결하지 못했습니다. 인터넷 연결을 확인하세요.";

/** 제목을 누르면 본문을 읽어 와 그 자리에 펼친다. 본문은 글자로만 그린다. */
export default function MailRow({ id, subject, meta, date, time, status, statuses }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // 저장이 확인된 상태. 목록이 새 값을 받아 오면 버리고 목록 값을 따른다.
  const [saved, setSaved] = useState<{ from: string; to: string } | null>(null);
  if (saved && saved.from !== status) setSaved(null);
  const current = saved?.from === status ? saved.to : status;

  async function toggle() {
    setOpen(!open);
    if (open || detail) return;
    setError("");
    try {
      setDetail(await call<Detail>(`/api/admin/mail/${id}`));
    } catch (e) {
      setError(messageOf(e));
    }
  }

  async function changeStatus(value: string) {
    if (busy || value === current) return;
    setBusy(true);
    setError("");
    try {
      await call(`/api/admin/mail/${id}/status`, {
        method: "POST",
        body: new URLSearchParams({ status: value }),
      });
      setSaved({ from: status, to: value });
      router.refresh();
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  }

  return (
    <li>
      <button type="button" className="adm-row" aria-expanded={open} onClick={toggle}>
        <span className={current === statuses[0].value ? "adm-badge adm-new" : "adm-badge"}>
          {statuses.find((s) => s.value === current)?.label}
        </span>
        <span className="adm-row-main">
          <span className="adm-strong">{subject}</span>
          <span className="adm-meta">{meta}</span>
        </span>
        <time className="adm-meta" dateTime={date}>
          {time}
        </time>
      </button>
      {open && (
        <div className="adm-open">
          {detail ? (
            <>
              <p className="adm-meta">보낸 사람 {detail.fromEmail}</p>
              <p className="adm-body adm-pre">{detail.body || "본문에 글자가 없습니다."}</p>
              {detail.attachments.length > 0 && (
                <p className="adm-meta">
                  첨부 {detail.attachments.length}개는 Gmail에서 확인하세요:{" "}
                  {detail.attachments.join(", ")}
                </p>
              )}
              <div className="adm-status" role="group" aria-label="처리 상태" aria-busy={busy}>
                <b>처리 상태</b>
                {statuses.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    aria-pressed={s.value === current}
                    aria-disabled={busy}
                    onClick={() => changeStatus(s.value)}
                  >
                    {s.label}
                  </button>
                ))}
                {busy && <span role="status">바꾸는 중입니다.</span>}
              </div>
              <a
                className="adm-back"
                href={`https://mail.google.com/mail/#all/${detail.threadId}`}
                target="_blank"
                rel="noreferrer"
              >
                Gmail에서 열기
              </a>
            </>
          ) : (
            !error && <p role="status">불러오는 중입니다.</p>
          )}
          {error && (
            <p className="adm-alert" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
