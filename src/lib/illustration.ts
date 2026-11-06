import type { Product } from "@/lib/types";

export const illustrationChoice = (product: Product) => product.fields.find(({ type }) => type === "imageChoice");

// The cheapest and dearest option, shown as a range on the picker.
export function illustrationPriceRange(product: Product) {
  const prices = (illustrationChoice(product)?.options ?? []).map(({ priceDelta }) => (product.price ?? 0) + (priceDelta ?? 0));
  return prices.length ? { from: Math.min(...prices), to: Math.max(...prices) } : { from: product.price ?? 0, to: product.price ?? 0 };
}
