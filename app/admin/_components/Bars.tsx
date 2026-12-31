const HEIGHT = 200;
const STEP = 24;

/** 막대만 그린다. 칸에 맞춰 늘어나므로 글자는 바깥 HTML에 둔다. */
export default function Bars({ days }: { days: { date: string; users: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.users));
  return (
    <svg
      viewBox={`0 0 ${days.length * STEP} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {days.map(({ date, users }, i) => {
        const height = (users / max) * HEIGHT;
        const r = Math.min(4, height);
        return (
          <g key={date}>
            <title>{`${date}: ${users}명`}</title>
            <rect className="adm-hit" x={i * STEP} y={0} width={STEP} height={HEIGHT} />
            {height > 0 && (
              <path
                d={`M${i * STEP + 1.5} ${HEIGHT}V${HEIGHT - height + r}q0 ${-r} ${r} ${-r}h${STEP - 3 - 2 * r}q${r} 0 ${r} ${r}V${HEIGHT}Z`}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
