import { gameApp, wordApp } from "@/lib/apps";

/** 휴대폰에서 머리글 메뉴를 대신하는 하단 탭. */
export default function SiteTabs({ basePath = "" }: { basePath?: string }) {
  return (
    <nav className="tabs" aria-label="바로가기">
      <a href={`${basePath}#${wordApp.id}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2z" />
        </svg>
        {wordApp.tabName}
      </a>
      <a href={`${basePath}#${gameApp.id}`}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21 3L3 10l7 3 3 8z" />
        </svg>
        {gameApp.tabName}
      </a>
      <a href="#contact">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="3" />
          <path d="M4 7l8 6 8-6" />
        </svg>
        회사·문의
      </a>
    </nav>
  );
}
