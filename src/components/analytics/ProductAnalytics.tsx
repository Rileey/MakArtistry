"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/track";
import { endVisit, startVisit } from "@/lib/analytics/product-visit";

// Sits on the product page and records the two things only the page knows: that it was opened, and
// what it told the visitor before they left.

export function ProductAnalytics({
  slug,
  title,
  category,
  price,
  available,
}: {
  slug: string;
  title: string;
  category: string;
  price: number | null;
  available: boolean;
}) {
  useEffect(() => {
    const quoteOnly = price === null;
    startVisit({ slug, title, unavailable: !available, quoteOnly });
    track("view_item", {
      productSlug: slug,
      currency: "NGN",
      value: price ?? undefined,
      items: [{ item_id: slug, item_name: title, item_category: category, price: price ?? undefined }],
    });
    // Recorded separately so the funnel can set aside the products nobody could have bought.
    if (!available) track("product_unavailable_seen", { productSlug: slug });
    if (quoteOnly) track("product_quote_only_seen", { productSlug: slug });

    // A closed tab never unmounts, so hiding counts as leaving. Coming back starts a fresh visit;
    // the dashboard counts one session once per reason, so returning cannot inflate anything.
    const onVisibility = () => {
      if (document.visibilityState === "hidden") endVisit(true);
      else startVisit({ slug, title, unavailable: !available, quoteOnly });
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      endVisit();
    };
  }, [slug, title, category, price, available]);

  return null;
}
