"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Star } from "lucide-react";
import { CategoryTabs } from "@/components/shared/CategoryTabs";
import { ReviewForm } from "@/components/product/ReviewForm";
import type { ProductReviews } from "@/lib/reviews";
import type { Product } from "@/lib/types";

function Stars({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${n <= Math.round(value) ? "fill-star text-star" : "text-line-strong"}`}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}

const reviewDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

export function DetailsTabs({ product, reviews }: { product: Product; reviews: ProductReviews }) {
  const [tab, setTab] = useState<"details" | "reviews">("details");
  const { summary, items } = reviews;
  const tabLabels: [string, string] = ["Details", `Reviews (${summary.count})`];
  const maxCount = Math.max(...summary.distribution, 1);

  return (
    <section className="mt-16">
      {/* The same folder tabs the portfolio and FAQ use, so the shape, the scroll behaviour on a
          phone and the active state are one implementation rather than two that drift apart. */}
      <CategoryTabs
        categories={tabLabels}
        active={tab === "details" ? tabLabels[0] : tabLabels[1]}
        onChange={(label) => setTab(label === tabLabels[0] ? "details" : "reviews")}
        ariaLabel="Product information"
        align="start"
      />

      <AnimatePresence mode="wait" initial={false}>
        {tab === "details" ? (
          <motion.dl
            key="details"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 gap-x-12 gap-y-4 py-8 sm:grid-cols-2 lg:grid-cols-3"
          >
            {product.details.map((d) => (
              <div key={d.label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {d.label}
                </dt>
                <dd className="mt-1 text-sm">{d.value}</dd>
              </div>
            ))}
          </motion.dl>
        ) : (
          <motion.div
            key="reviews"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-10 py-8"
          >
            {summary.count > 0 ? (
              <div className="grid grid-cols-1 gap-10 md:grid-cols-[auto_1fr] md:gap-16">
                <div>
                  <p className="font-display text-5xl font-medium">
                    {summary.average.toFixed(1)}
                    <span className="text-xl text-ink-muted">/5.0</span>
                  </p>
                  <div className="mt-2">
                    <Stars value={summary.average} />
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{summary.count} {summary.count === 1 ? "review" : "reviews"}</p>
                </div>
                <div className="max-w-md space-y-2">
                  {summary.distribution.map((count, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs">
                      <span className="w-8 shrink-0 text-ink-soft">{5 - i} ★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-canvas-soft">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(count / maxCount) * 100}%` }}
                          transition={{ duration: 0.5, delay: i * 0.06 }}
                          className="h-full rounded-full bg-success"
                        />
                      </div>
                      <span className="w-6 text-right text-ink-muted">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-ink-soft">No reviews yet. Be the first to share what you think.</p>
            )}
            {items.length > 0 && (
              <ul className="max-w-3xl divide-y divide-line">
                {items.map((review) => (
                  <li key={review.id} className="py-5 first:pt-0">
                    <Stars value={review.rating} />
                    {review.title && <h3 className="mt-2 text-sm font-medium">{review.title}</h3>}
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{review.body}</p>
                    <p className="mt-2 text-xs text-ink-muted">
                      {review.authorName}
                      {review.verifiedPurchase && <span className="text-success"> · Verified purchase</span>}
                      {" · "}
                      {reviewDate.format(new Date(review.createdAt))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <ReviewForm productSlug={product.slug} />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
