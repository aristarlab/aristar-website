import Bars from "./Bars";
import { formatNumber, formatShortDay } from "./format";

/** 하루 활성 이용자 막대. 마우스를 올리면 값이 나오고, 같은 값을 표로도 볼 수 있다. */
export default function DailyChart({ days }: { days: { date: string; users: number }[] }) {
  if (days.length === 0) return <p className="adm-empty">표시할 날짜가 없습니다.</p>;
  const peak = days.reduce((a, b) => (b.users > a.users ? b : a));

  return (
    <figure className="adm-chart">
      <figcaption>
        <b>하루 활성 이용자</b>
        {peak.users > 0 && (
          <span>
            가장 많은 날 {formatShortDay(peak.date)}, {formatNumber(peak.users)}명
          </span>
        )}
      </figcaption>
      <Bars days={days} />
      <p className="adm-ends">
        <span>{formatShortDay(days[0].date)}</span>
        <span>{formatShortDay(days[days.length - 1].date)}</span>
      </p>
      <details>
        <summary>표로 보기</summary>
        <table className="adm-table">
          <thead>
            <tr>
              <th scope="col">날짜</th>
              <th scope="col">활성 이용자</th>
            </tr>
          </thead>
          <tbody>
            {days.map(({ date, users }) => (
              <tr key={date}>
                <td>{date}</td>
                <td>{formatNumber(users)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
