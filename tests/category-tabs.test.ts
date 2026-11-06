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

test("category tabs normalize internal whitespace", () => {
  assert.deepEqual(normalizeCategoryTabs(["Acrylic   Boxes"]), ["All", "Acrylic Boxes"]);
});
