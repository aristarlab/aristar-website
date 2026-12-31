import Link from "next/link";
import LinkPending from "./LinkPending";

/** 하나를 고르는 버튼 줄. 고른 값은 주소에 남는다. 고객 이름이나 메일 주소는 여기에 쓰지 않는다. */
export default function Pills({
  label,
  path,
  params,
  name,
  options,
}: {
  label: string;
  path: string;
  /** 지금 고른 값 전체. 다른 줄에서 고른 값을 유지한다. */
  params: Record<string, string>;
  name: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="adm-pills" role="group" aria-label={label}>
      {options.map((o) => {
        const query = Object.entries({ ...params, [name]: o.value }).filter(([, v]) => v);
        const search = new URLSearchParams(query).toString();
        return (
          <Link
            key={o.value}
            href={search ? `${path}?${search}` : path}
            prefetch={false}
            scroll={false}
            aria-current={params[name] === o.value ? "true" : undefined}
          >
            {o.label}
            <LinkPending />
          </Link>
        );
      })}
    </div>
  );
}
