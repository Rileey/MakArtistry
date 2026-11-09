import type { ShopTag } from "@/lib/types";

// The events and collections the shop menu shipped with. Shown only when the database cannot be reached.
export const defaultShopTags: ShopTag[] = [
  { kind: "event", slug: "weddings", name: "Weddings", products: [] },
  { kind: "event", slug: "birthdays", name: "Birthdays", products: [] },
  { kind: "event", slug: "corporate", name: "Corporate", products: [] },
  { kind: "event", slug: "celebrations", name: "Celebrations", products: [] },
  { kind: "collection", slug: "illustrations", name: "Illustrations", products: [] },
  { kind: "collection", slug: "keepsakes", name: "Keepsakes", products: [] },
  { kind: "collection", slug: "event-suites", name: "Event Suites", products: [] },
];
