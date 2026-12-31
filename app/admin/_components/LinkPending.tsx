"use client";

import { useLinkStatus } from "next/link";

/**
 * 누른 링크 안에 넣는 대기 표시. loading.tsx를 두면 router.refresh() 결과가
 * 가끔 화면에 반영되지 않아(Next.js 15.5.29에서 확인) 이 방식을 쓴다.
 */
export default function LinkPending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="adm-pending" role="status">
      <span className="adm-sr">불러오는 중</span>
    </span>
  ) : null;
}
