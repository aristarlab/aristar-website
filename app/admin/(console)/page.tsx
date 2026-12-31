import { getAnalytics } from "@/lib/server/admin/analytics";
import { getAppleAnalytics } from "@/lib/server/admin/appstore";
import { requireAdmin } from "@/lib/server/admin/auth";
import { advise } from "@/lib/server/admin/insights";
import { getPlayInstalls } from "@/lib/server/admin/play-installs";
import { products } from "@/lib/server/admin/products";
import { getReviewFeeds, mergeReviews } from "@/lib/server/admin/reviews";
import { isNotice, taxonomy } from "@/lib/server/admin/taxonomy";
import { MAIL_LIMIT, listMail } from "@/lib/server/gmail";
import AdviceList from "../_components/Advice";
import MailList, { shortStatus } from "../_components/MailList";
import ProductCard from "../_components/ProductCard";
import ReviewList from "../_components/ReviewList";
import SourceNotice from "../_components/SourceNotice";
import Stats from "../_components/Stats";

export default async function OverviewPage() {
  await requireAdmin();
  const [analytics, apple, installs, feeds, mail] = await Promise.all([
    Promise.all(products.map(getAnalytics)),
    Promise.all(products.map(getAppleAnalytics)),
    Promise.all(products.map(getPlayInstalls)),
    getReviewFeeds(),
    listMail(),
  ]);
  const reviews = mergeReviews(feeds);
  const inquiries = mail.state === "ok" ? mail.data.filter((m) => !isNotice(m)) : [];
  const open = inquiries.filter((m) => !m.status.endsWith("완료"));

  return (
    <>
      <h1>한눈에 보기</h1>
      <div className="adm-cards">
        {products.map((product, i) => (
          <ProductCard
            key={product.id}
            product={product}
            ga={analytics[i]}
            apple={apple[i]}
            play={installs[i]}
          />
        ))}
      </div>
      <p className="adm-meta">
        모두 7일 합계입니다. iOS는 App Store 첫 다운로드만 셉니다. 스토어 숫자는 며칠 늦게 집계돼 이용자
        수와 날짜가 다릅니다.
      </p>

      <section>
        <h2>대응 제안</h2>
        <AdviceList
          items={products.map((p, i) => ({
            name: p.name,
            advice: advise(analytics[i], apple[i]),
          }))}
        />
      </section>

      <section>
        <h2>답할 메일</h2>
        {mail.state !== "ok" ? (
          <SourceNotice name="메일" source={mail} />
        ) : (
          <>
            <Stats
              items={taxonomy().statuses.map((status) => ({
                label: shortStatus(status),
                value: inquiries.filter((m) => m.status === status).length,
              }))}
            />
            <p className="adm-meta">최근 {MAIL_LIMIT}건에서 자동 알림을 뺀 수</p>
            {open.length > 0 ? (
              <MailList mails={open.slice(0, 3)} />
            ) : (
              <p className="adm-empty">답할 메일이 없습니다.</p>
            )}
          </>
        )}
      </section>

      <section>
        <h2>최근 리뷰</h2>
        {reviews.length > 0 && <ReviewList reviews={reviews.slice(0, 3)} />}
        {feeds.every((f) => f.source.state === "disconnected") ? (
          <SourceNotice name="스토어 리뷰" source={{ state: "disconnected", missing: [] }} />
        ) : (
          <>
            {feeds.map(
              ({ product, store, source }) =>
                source.state !== "ok" && (
                  <SourceNotice
                    key={product.id + store}
                    name={`${product.name} ${store}`}
                    source={source}
                  />
                ),
            )}
            {reviews.length === 0 && feeds.some((f) => f.source.state === "ok") && (
              <p className="adm-empty">연결된 스토어에 표시할 리뷰가 없습니다.</p>
            )}
          </>
        )}
      </section>
    </>
  );
}
