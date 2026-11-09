import "server-only";
import { reportFallback } from "@/lib/database-fallback";
import { cache } from "react";
import { databaseConfigured, prisma } from "@/lib/db";
import { noReviews, summarizeReviews, type ProductReviews } from "@/lib/reviews";

const VISIBLE_REVIEWS = 20;

export const getProductReviews = cache(async (slug: string): Promise<ProductReviews> => {
  if (!databaseConfigured()) return noReviews;
  try {
    const where = { status: "APPROVED" as const, product: { slug } };
    const [ratings, items] = await Promise.all([
      prisma.productReview.groupBy({ by: ["rating"], where, _count: true }),
      prisma.productReview.findMany({ where, orderBy: { createdAt: "desc" }, take: VISIBLE_REVIEWS, select: { id: true, rating: true, title: true, body: true, authorName: true, verifiedPurchase: true, createdAt: true } }),
    ]);
    return { summary: summarizeReviews(ratings.map(({ rating, _count }) => ({ rating, count: _count }))), items: items.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })) };
  } catch (error) {
    reportFallback("the reviews", error);
    return noReviews;
  }
});
