import type { Product } from "@/lib/types";

// This quantity means stock is not counted: no number shows and orders do not reduce it.
export const UNTRACKED_STOCK = 1_000_000;

export function isProductAvailable(product: Product) {
  if (product.badge === "out-of-stock") return false;
  if (!product.inventoryManaged) return true;
  return product.isAvailable === true && (product.availableQuantity ?? 0) > 0;
}

export function productAvailableQuantity(product: Product) {
  return product.inventoryManaged ? Math.max(0, product.availableQuantity ?? 0) : null;
}
