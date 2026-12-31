import type { Advice } from "@/lib/server/admin/insights";

const EMPTY = {
  disconnected: "Google Analytics나 Apple 분석을 연결하면 숫자를 비교해 할 일을 제안합니다.",
  few: "비교할 만큼 숫자가 쌓이지 않았습니다.",
  ready: "따로 대응할 변화가 보이지 않습니다.",
};

export default function AdviceList({ items }: { items: { name?: string; advice: Advice }[] }) {
  return (
    <ul className="adm-advice">
      {items.flatMap(({ name, advice }) =>
        advice.insights.length > 0
          ? advice.insights.map((i) => (
              <li key={`${name}${i.title}`}>
                <h3>{i.title}</h3>
                <p>{i.action}</p>
                <p className="adm-meta">
                  {[name, i.evidence, i.from].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))
          : [
              <li key={`${name}empty`} className="adm-meta">
                {name && `${name} · `}
                {EMPTY[advice.state]}
              </li>,
            ],
      )}
    </ul>
  );
}
