import "server-only";
import { getAppStoreReviews } from "./appstore";
import { getPlayReviews } from "./play";
import { products, type Product } from "./products";
import type { Source } from "./source";

export const STORES = ["Google Play", "App Store"] as const;
export type Review = {
  id: string;
  productId: string;
  store: (typeof STORES)[number];
  author: string;
  rating: number;
  title: string;
  text: string;
  date: string;
  /** App Store는 국가, Google Play는 언어 */
  region: string;
  version: string;
  reply: string;
};

export type ReviewFeed = {
  product: Product;
  store: Review["store"];
  source: Source<Review[]>;
};

export async function getReviewFeeds(targets: Product[] = products): Promise<ReviewFeed[]> {
  return Promise.all(
    targets.flatMap((product) => [
      getPlayReviews(product).then((source) => ({
        product,
        store: "Google Play" as const,
        source,
      })),
      getAppStoreReviews(product).then((source) => ({
        product,
        store: "App Store" as const,
        source,
      })),
    ]),
  );
}

export const mergeReviews = (feeds: ReviewFeed[]): Review[] =>
  feeds
    .flatMap(({ source }) => (source.state === "ok" ? source.data : []))
    .sort((a, b) => b.date.localeCompare(a.date));
