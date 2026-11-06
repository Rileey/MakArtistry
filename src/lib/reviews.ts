import { z } from "zod";

export const reviewSchema = z.object({
  productSlug: z.string().trim().min(1).max(160),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().min(10).max(2000),
  authorName: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  website: z.string().max(200).optional(),
});

export type ReviewSummary = { average: number; count: number; distribution: [number, number, number, number, number] };
export type PublicReview = { id: string; rating: number; title: string | null; body: string; authorName: string; verifiedPurchase: boolean; createdAt: string };
export type ProductReviews = { summary: ReviewSummary; items: PublicReview[] };

// distribution runs from 5 stars down to 1, the order the page shows them in.
export function summarizeReviews(ratings: { rating: number; count: number }[]): ReviewSummary {
  const count = ratings.reduce((sum, row) => sum + row.count, 0);
  const total = ratings.reduce((sum, row) => sum + row.rating * row.count, 0);
  const starCount = (stars: number) => ratings.find(({ rating }) => rating === stars)?.count ?? 0;
  return { average: count ? total / count : 0, count, distribution: [starCount(5), starCount(4), starCount(3), starCount(2), starCount(1)] };
}

export const noReviews: ProductReviews = { summary: summarizeReviews([]), items: [] };
