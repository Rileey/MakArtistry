import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCategoryTabs } from "../src/lib/category-tabs";

test("category tabs always begin with All", () => {
  assert.deepEqual(normalizeCategoryTabs(["Lid Boxes", "Drawer Boxes"]), [
    "All",
    "Lid Boxes",
    "Drawer Boxes",
  ]);
});

test("category tabs discard blanks and case-insensitive duplicates", () => {
  assert.deepEqual(normalizeCategoryTabs([" all ", "Lid Boxes", "lid boxes", "  "]), [
    "All",
    "Lid Boxes",
  ]);
});

// The tab was briefly renamed, so a category saved in that window folds back instead of
// arriving as a second tab that does the same thing.
test("a category saved as Shop All comes back as the one All tab", () => {
  assert.deepEqual(normalizeCategoryTabs(["Shop All", "Lid Boxes"]), ["All", "Lid Boxes"]);
});

test("category tabs normalize internal whitespace", () => {
  assert.deepEqual(normalizeCategoryTabs(["Acrylic   Boxes"]), ["All", "Acrylic Boxes"]);
});
