import assert from "node:assert/strict";
import test from "node:test";
import { products } from "../src/lib/data/products";
import { searchProducts } from "../src/lib/catalog";

const slugs = (query: string) => searchProducts(products, query).map(({ slug }) => slug);

test("search finds products by title, ignoring case and accents", () => {
  assert.ok(slugs("gift").includes("gift-box"));
  assert.ok(slugs("GIFT box").includes("gift-box"));
  assert.ok(slugs("gíft").includes("gift-box"));
});

test("every word has to match somewhere", () => {
  assert.deepEqual(slugs("zzzznothing"), []);
  assert.deepEqual(slugs("gift zzzznothing"), []);
  assert.deepEqual(slugs("   "), []);
});

test("category and tag names count, and title matches come first", () => {
  const giftBox = products.find(({ slug }) => slug === "gift-box")!;
  assert.ok(slugs(giftBox.category.split(" ")[0]).includes("gift-box"));
  const tagged = searchProducts(products, "weddings", [{ name: "Weddings", products: ["gift-box"] }]);
  assert.ok(tagged.some(({ slug }) => slug === "gift-box"));
  const results = searchProducts(products, "box");
  const firstNonTitle = results.findIndex(({ title }) => !/box/i.test(title));
  assert.ok(firstNonTitle === -1 || results.slice(firstNonTitle).every(({ title }) => !/box/i.test(title)));
});
