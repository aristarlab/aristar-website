import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/admin/auth";
import { products } from "@/lib/server/admin/products";
import { STORES, getReviewFeeds, mergeReviews } from "@/lib/server/admin/reviews";
import Pills from "../../_components/Pills";
import ReviewList from "../../_components/ReviewList";
import SourceNotice from "../../_components/SourceNotice";

export const metadata: Metadata = { title: "스토어 리뷰" };

type Params = { app?: string; store?: string };

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  await requireAdmin();
  const { app = "", store = "" } = await searchParams;
  const feeds = (await getReviewFeeds()).filter(
    (f) => (!app || f.product.id === app) && (!store || f.store === store),
  );
  const reviews = mergeReviews(feeds);

  return (
    <>
      <h1>스토어 리뷰</h1>
      <p className="adm-meta">
        Google Play는 최근 1주일 안에 쓰거나 고친 글만, App Store는 최신 100건까지 나옵니다. 글 없이
        별점만 준 평가는 나오지 않습니다.
      </p>
      <div className="adm-choices adm-stack">
        <Pills
          label="앱 선택"
          path="/admin/reviews"
          params={{ app, store }}
          name="app"
          options={[
            { value: "", label: "모든 앱" },
            ...products.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <Pills
          label="스토어 선택"
          path="/admin/reviews"
          params={{ app, store }}
          name="store"
          options={[
            { value: "", label: "모든 스토어" },
            ...STORES.map((s) => ({ value: s, label: s })),
          ]}
        />
      </div>
      {feeds.map(
        ({ product, store: name, source }) =>
          source.state !== "ok" && (
            <SourceNotice
              key={product.id + name}
              name={`${product.name} ${name}`}
              source={source}
            />
          ),
      )}
      {reviews.length > 0 ? (
        <ReviewList reviews={reviews} />
      ) : (
        feeds.some((f) => f.source.state === "ok") && (
          <p className="adm-empty">조건에 맞는 리뷰가 없습니다.</p>
        )
      )}
    </>
  );
}
