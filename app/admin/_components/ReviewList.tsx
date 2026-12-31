import { getProduct } from "@/lib/server/admin/products";
import type { Review } from "@/lib/server/admin/reviews";
import { formatDay } from "./format";

export default function ReviewList({ reviews }: { reviews: Review[] }) {
  return (
    <ul className="adm-reviews">
      {reviews.map((r) => (
        <li key={r.id}>
          <p className="adm-stars">
            <span aria-hidden="true">{"★".repeat(r.rating) + "☆".repeat(5 - r.rating)}</span>
            <span className="adm-sr">별점 5점 중 {r.rating}점</span>
          </p>
          <div>
            {r.title && <p className="adm-strong">{r.title}</p>}
            <p className="adm-pre">{r.text}</p>
            <p className="adm-meta">
              {[
                getProduct(r.productId)?.name,
                r.store,
                r.author,
                r.region,
                r.version,
                formatDay(r.date),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {r.reply && <p className="adm-reply adm-pre">답글: {r.reply}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
