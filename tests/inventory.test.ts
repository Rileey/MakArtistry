import assert from "node:assert/strict";
import test from "node:test";
import { isProductAvailable, productAvailableQuantity } from "../src/lib/inventory";
import { validateConfiguration } from "../src/lib/pricing";
import type { Product } from "../src/lib/types";

const inventoryProduct = (availableQuantity: number, isAvailable = true): Product => ({
  slug: "inventory-product",
  title: "Inventory product",
  category: "Boxes",
  categorySlug: "boxes",
  subtitle: "",
  description: "",
  price: 100,
  images: [],
  layout: "simple",
  fields: [{ id: "quantity", type: "quantity", label: "Quantity", min: 1, max: 100 }],
  pricingRules: [],
  details: [],
  shippingNote: "",
  related: [],
  inventoryManaged: true,
  isAvailable,
  availableQuantity,
});

test("managed products with no stock are unavailable", () => {
  const product = inventoryProduct(0);
  assert.equal(isProductAvailable(product), false);
  assert.equal(productAvailableQuantity(product), 0);
});

test("explicitly unavailable products cannot be configured for purchase", () => {
  const issues = validateConfiguration(inventoryProduct(10, false), { quantity: 1 });
  assert.match(issues[0].message, /unavailable/i);
});

test("requested quantity cannot exceed managed inventory", () => {
  const issues = validateConfiguration(inventoryProduct(3), { quantity: 4 });
  assert.match(issues[0].message, /Only 3/);
});

test("legacy hardcoded products remain available without managed inventory", () => {
  const product = { ...inventoryProduct(0), inventoryManaged: undefined };
  assert.equal(isProductAvailable(product), true);
  assert.equal(productAvailableQuantity(product), null);
});

test("the untracked quantity is the value the product form accepts", async () => {
  const { UNTRACKED_STOCK } = await import("../src/lib/inventory");
  assert.equal(UNTRACKED_STOCK, 1_000_000);
});
