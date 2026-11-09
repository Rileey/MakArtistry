import assert from "node:assert/strict";
import test from "node:test";
import { categoryGroups, listedSections, matchesCategoryTab, mergePublishedCategories, pageNumbers, paginate, selectFeaturedProducts, tagGroup, tagGroups, tagHref } from "../src/lib/catalog";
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

test("listedSections drops categories with nothing listed and keeps listed order", () => {
  const sections = listedSections(
    [
      { slug: "journals", name: "Journals", tabs: ["All"], variant: "editorial", products: ["b", "a", "unknown"] },
      { slug: "digital-design", name: "Digital Design", tabs: ["All"], variant: "editorial", products: [] },
    ],
    [product("a", "journals"), product("b", "journals")],
  );
  assert.deepEqual(sections.map(({ category }) => category.slug), ["journals"]);
  assert.deepEqual(sections[0].products.map(({ slug }) => slug), ["b", "a"]);
});

test("mergePublishedCategories uses the source description until the database has one", () => {
  const source: ShopCategory = { slug: "journals", name: "Journals", description: "From source", tabs: ["All"], variant: "editorial", products: [] };
  assert.equal(mergePublishedCategories([{ ...source, description: "" }], [source], new Set())[0].description, "From source");
  assert.equal(mergePublishedCategories([{ ...source, description: "From admin" }], [source], new Set())[0].description, "From admin");
});

test("matchesCategoryTab matches singular and plural names and All matches everything", () => {
  const sketchbook = { ...product("a", "journals"), subtitle: "Sketchbook" };
  assert.equal(matchesCategoryTab(sketchbook, "All"), true);
  assert.equal(matchesCategoryTab(sketchbook, "Sketchbook"), true);
  assert.equal(matchesCategoryTab({ ...sketchbook, subtitle: "Flip Box" }, "Flip Boxes"), true);
  assert.equal(matchesCategoryTab({ ...sketchbook, subtitle: "Flip Boxes" }, "Flip Boxes"), true);
  assert.equal(matchesCategoryTab(sketchbook, "Mak Collection"), false);
});

test("paginate reports the range shown and never leaves the list", () => {
  const items = Array.from({ length: 30 }, (_, index) => index);
  assert.deepEqual({ ...paginate(items, 2), items: undefined }, { items: undefined, page: 2, pageCount: 3, first: 13, last: 24 });
  assert.deepEqual(paginate(items, 3).items, [24, 25, 26, 27, 28, 29]);
  for (const [requested, expected] of [[0, 1], [-4, 1], [99, 3], [Number.NaN, 1], [1.5, 1]]) assert.equal(paginate(items, requested).page, expected);
  assert.deepEqual({ ...paginate([], 1), items: undefined }, { items: undefined, page: 1, pageCount: 1, first: 1, last: 0 });
});

test("pageNumbers keeps both ends of a long list", () => {
  assert.deepEqual(pageNumbers(1, 3), [1, 2, 3]);
  assert.deepEqual(pageNumbers(1, 29), [1, 2, 3, 4, 5, 6, "gap", 28, 29]);
  assert.deepEqual(pageNumbers(14, 29), [1, "gap", 13, 14, 15, "gap", 29]);
  assert.deepEqual(pageNumbers(29, 29), [1, 2, "gap", 24, 25, 26, 27, 28, 29]);
});

const shelf: ShopCategory[] = [
  { slug: "boxes", name: "Boxes", tabs: ["All", "Lid Boxes", "Drawer Boxes"], variant: "editorial", products: ["box"] },
  { slug: "cards", name: "Cards", tabs: ["All"], variant: "commerce", products: ["card"] },
];
const stock = [{ ...product("box", "boxes"), subtitle: "Lid Boxes" }, product("card", "cards"), product("hidden-card", "cards")];

test("categoryGroups keeps every admin tab, even an empty one, and links to the category page", () => {
  const [boxes, cards] = categoryGroups(shelf, stock);
  assert.equal(boxes.href, "/shop/category/boxes");
  assert.deepEqual(boxes.filters, [{ label: "Lid Boxes", products: ["box"] }, { label: "Drawer Boxes", products: [] }]);
  assert.equal(cards.variant, "commerce");
});

test("a tag shows every tagged published product, filtered by the categories it spans", () => {
  const weddings = tagGroup({ kind: "event", slug: "weddings", name: "Weddings", products: ["card", "box", "hidden-card", "gone"] }, stock, shelf);
  assert.equal(weddings.href, "/shop/events/weddings");
  assert.deepEqual(weddings.products.map(({ slug }) => slug), ["card", "box", "hidden-card"]);
  assert.deepEqual(weddings.filters, [{ label: "Boxes", products: ["box"] }, { label: "Cards", products: ["card", "hidden-card"] }]);
});

test("a tag inside one category offers no filter, since it would show the same list", () => {
  assert.deepEqual(tagGroup({ kind: "collection", slug: "keepsakes", name: "Keepsakes", products: ["card"] }, stock, shelf).filters, []);
});

test("tagGroups keeps one kind and drops empty tags", () => {
  const tags = [
    { kind: "event" as const, slug: "weddings", name: "Weddings", products: ["card"] },
    { kind: "event" as const, slug: "corporate", name: "Corporate", products: [] },
    { kind: "collection" as const, slug: "keepsakes", name: "Keepsakes", products: ["box"] },
  ];
  assert.deepEqual(tagGroups(tags, "event", stock, shelf).map(({ slug }) => slug), ["weddings"]);
  assert.equal(tagHref(tags[2]), "/shop/collections/keepsakes");
});
