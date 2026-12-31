import { formatNumber } from "./format";

export default function Stats({ items }: { items: { label: string; value: number }[] }) {
  return (
    <dl className="adm-stats">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{formatNumber(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
