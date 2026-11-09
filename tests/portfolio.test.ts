import assert from "node:assert/strict";
import test from "node:test";
import { MASONRY_ROW, masonrySpan, projectImages, shopHrefFor, stepSlide } from "../src/lib/portfolio";
import type { PortfolioEntry } from "../src/lib/data/content-defaults";

const project = (id: string, extra: Partial<PortfolioEntry> = {}): PortfolioEntry => ({ id, title: id, image: `https://x/${id}.webp`, width: 1, height: 1, categories: ["Journals"], ...extra });

test("masonrySpan gives each tile enough rows for its photo and no more than one extra row", () => {
  for (const [width, height] of [[3024, 4032], [2672, 2791], [1170, 1276], [2268, 4032], [100, 1]]) {
    for (const [column, gap] of [[328, 12], [175, 8]]) {
      const span = masonrySpan(width, height, column, gap);
      const room = span * MASONRY_ROW + (span - 1) * gap;
      const photo = column * (height / width);
      assert.ok(room >= photo, `${width}x${height} fits in ${span} rows`);
      assert.ok(room - photo < MASONRY_ROW + gap, `${width}x${height} wastes under one row`);
    }
  }
});

test("projectImages puts the main image first and drops a repeat of it", () => {
  assert.deepEqual(projectImages(project("a", { gallery: ["https://x/a.webp", "https://x/b.webp"] })), ["https://x/a.webp", "https://x/b.webp"]);
  assert.deepEqual(projectImages(project("a")), ["https://x/a.webp"]);
});

test("shopHrefFor prefers the item link, then the first category's page", () => {
  assert.equal(shopHrefFor(project("a", { shopHref: "/shop/gift-box" })), "/shop/gift-box");
  assert.equal(shopHrefFor(project("a", { categories: ["Boxes & Packaging"] })), "/shop/category/boxes-and-packaging");
  assert.equal(shopHrefFor(project("a", { categories: ["Digital Design"] })), "/shop#digital-design");
  assert.equal(shopHrefFor(project("a", { categories: [] })), "/shop");
});

test("stepSlide walks every photo, then the next project, and wraps both ways", () => {
  const items = [project("a", { gallery: ["https://x/a2.webp"] }), project("b")];
  assert.deepEqual(stepSlide(items, { project: 0, image: 0 }, 1), { project: 0, image: 1 });
  assert.deepEqual(stepSlide(items, { project: 0, image: 1 }, 1), { project: 1, image: 0 });
  assert.deepEqual(stepSlide(items, { project: 1, image: 0 }, 1), { project: 0, image: 0 });
  assert.deepEqual(stepSlide(items, { project: 0, image: 0 }, -1), { project: 1, image: 0 });
  assert.deepEqual(stepSlide(items, { project: 1, image: 0 }, -1), { project: 0, image: 1 });
});
