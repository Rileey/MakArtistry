"use client";

import type { AnalyticsItem } from "@/lib/analytics/events";
import type { CartItem } from "@/lib/types";

/** The cart in the shape GA4's ecommerce reports expect. Prices are naira, as the shop shows them. */
export const cartItems = (items: CartItem[]): AnalyticsItem[] =>
  items.map(({ productSlug, title, unitPrice, quantity }) => ({
    item_id: productSlug,
    item_name: title,
    price: unitPrice,
    quantity,
  }));
