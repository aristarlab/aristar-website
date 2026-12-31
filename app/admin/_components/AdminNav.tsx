"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LinkPending from "./LinkPending";

type Item = { href: string; label: string };

export default function AdminNav({ items }: { items: Item[] }) {
  const path = usePathname();
  return (
    <nav className="adm-nav" aria-label="관리자 메뉴">
      {items.map(({ href, label }) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        return (
          // 메뉴에 올리기만 해도 외부 API를 부르지 않도록 미리 읽기를 끈다.
          <Link
            key={href}
            href={href}
            prefetch={false}
            aria-current={active ? "page" : undefined}
          >
            {label}
            <LinkPending />
          </Link>
        );
      })}
    </nav>
  );
}
