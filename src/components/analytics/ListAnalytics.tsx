"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics/track";
import type { Product } from "@/lib/types";

// Records that a row of products was put in front of someone. Paired with the click on a card, it
// is what separates a product nobody wants from a product nobody is ever shown.

export function ListAnalytics({ list, products }: { list: string; products: Product[] }) {
  const slugs = products.map(({ slug }) => slug).join(",");

  useEffect(() => {
    if (!slugs) return;
    track("view_item_list", {
      item_list_name: list,
      items: products.slice(0, 20).map(({ slug, title, category, price }) => ({
        item_id: slug,
        item_name: title,
        item_category: category,
        price: price ?? undefined,
      })),
    });
    // Only a different list, or a different page of one, is a new showing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, slugs]);

  return null;
}
