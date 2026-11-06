import assert from "node:assert/strict";
import test from "node:test";
import { mergePublishedCategories, selectFeaturedProducts } from "../src/lib/catalog";
import type { Product, ShopCategory } from "../src/lib/types";

const product = (slug: string, categorySlug: string): Product => ({
  slug,
  title: slug,
  category: categorySlug,
  categorySlug,
  subtitle: "",
  description: "",
  price: 100,
  images: [],
  layout: "simple",
  fields: [],
  pricingRules: [],
  details: [],
  shippingNote: "",
  related: [],
});

const category = (slug: string, products: string[]): ShopCategory => ({
  slug,
  name: slug,
  tabs: ["All"],
  variant: "editorial",
  products,
});

test("seeded empty database categories retain hardcoded product membership", () => {
  const merged = mergePublishedCategories(
    [category("boxes", [])],
    [category("boxes", ["gift-box"])],
    new Set(),
  );

  assert.deepEqual(merged[0].products, ["gift-box"]);
});

test("database products replace matching hardcoded category membership", () => {
  const merged = mergePublishedCategories(
    [category("new-category", ["gift-box"]), category("boxes", [])],
    [category("boxes", ["gift-box", "mailing-box"])],
    new Set(["gift-box"]),
  );

  assert.deepEqual(merged[0].products, ["gift-box"]);
  assert.deepEqual(merged[1].products, ["mailing-box"]);
});

test("featured selection skips missing category products and fills valid slots", () => {
  const products = [product("gift-box", "boxes"), product("journal", "journals")];
  const featured = selectFeaturedProducts(
    [category("empty", []), category("broken", ["missing"]), category("boxes", ["gift-box"])],
    products,
  );

  assert.deepEqual(featured.map(({ slug }) => slug), ["gift-box", "journal"]);
  assert.ok(featured.every(Boolean));
});
