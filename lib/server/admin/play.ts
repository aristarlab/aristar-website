import "server-only";
import { z } from "zod";
import { fetchJson } from "./http";
import { SERVICE_ACCOUNT_ENV, serviceAccountToken } from "./google-service-account";
import type { Product } from "./products";
import type { Review } from "./reviews";
import { load, type Source } from "./source";

const time = z.object({ seconds: z.string() });
const playSchema = z.object({
  reviews: z
    .array(
      z.object({
        reviewId: z.string(),
        authorName: z.string().default(""),
        comments: z
          .array(
            z.object({
              userComment: z
                .object({
                  text: z.string().default(""),
                  lastModified: time,
                  starRating: z.number(),
                  reviewerLanguage: z.string().default(""),
                  appVersionName: z.string().default(""),
                })
                .optional(),
              developerComment: z.object({ text: z.string().default("") }).optional(),
            }),
          )
          .default([]),
      }),
    )
    .default([]),
});

export function parsePlayReviews(
  productId: string,
  body: z.input<typeof playSchema>,
): Review[] {
  return playSchema.parse(body).reviews.flatMap((review) => {
    const user = review.comments.find((c) => c.userComment)?.userComment;
    if (!user) return [];
    return {
      id: `play-${review.reviewId}`,
      productId,
      store: "Google Play" as const,
      author: review.authorName || "이름 없음",
      rating: user.starRating,
      title: "",
      text: user.text.trim(),
      date: new Date(Number(user.lastModified.seconds) * 1000).toISOString(),
      region: user.reviewerLanguage,
      version: user.appVersionName,
      reply: review.comments.find((c) => c.developerComment)?.developerComment?.text ?? "",
    };
  });
}

export function getPlayReviews(product: Product): Promise<Source<Review[]>> {
  return load([...SERVICE_ACCOUNT_ENV], async ([email, key]) => {
    const token = await serviceAccountToken(
      email,
      key,
      "https://www.googleapis.com/auth/androidpublisher",
    );
    const body = await fetchJson(
      "Google Play 리뷰",
      `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${product.playPackage}/reviews?maxResults=100`,
      playSchema,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return parsePlayReviews(product.id, body);
  });
}
