import assert from "node:assert/strict";
import test from "node:test";
import { briefItemsSchema, isWebLink, readBrief, summarizeBrief, VARIES } from "../src/lib/custom-order";

const item = { product: "Journals", hasDesign: "Yes, ready to print", quantityRange: "11 – 50" };

test("a brief needs only design and quantity; reference and notes are optional", () => {
  assert.equal(briefItemsSchema.safeParse([item]).success, true);
  assert.equal(briefItemsSchema.safeParse([{ ...item, referenceLink: "", notes: "  " }]).data?.[0].referenceLink, undefined);
  assert.equal(briefItemsSchema.safeParse([{ ...item, hasDesign: "" }]).success, false);
  assert.equal(briefItemsSchema.safeParse([{ ...item, product: "Invented" }]).success, false);
  assert.equal(briefItemsSchema.safeParse([]).success, false);
});

test("a reference is a file or a web link, never both and never a script", () => {
  assert.equal(briefItemsSchema.safeParse([{ ...item, referenceLink: "https://drive.google.com/x" }]).success, true);
  assert.equal(briefItemsSchema.safeParse([{ ...item, referenceFile: "upload:abc123|logo.png" }]).success, true);
  assert.equal(briefItemsSchema.safeParse([{ ...item, referenceFile: "upload:abc123|logo.png", referenceLink: "https://x.com/a" }]).success, false);
  for (const link of ["javascript:alert(1)", "drive.google.com/x", "ftp://x.com/a", "https://"]) assert.equal(isWebLink(link), false, link);
  assert.equal(briefItemsSchema.safeParse([{ ...item, referenceFile: "C:/secret.png" }]).success, false);
});

test("each product appears once", () => {
  assert.equal(briefItemsSchema.safeParse([item, item]).success, false);
});

test("the summary shows the shared answer, or says it varies", () => {
  assert.deepEqual(summarizeBrief([item, { ...item, product: "Cards & Prints" }]), { hasDesign: item.hasDesign, quantityRange: item.quantityRange });
  assert.deepEqual(summarizeBrief([item, { ...item, quantityRange: "500+" }]), { hasDesign: item.hasDesign, quantityRange: VARIES });
  assert.ok(VARIES.length <= 40);
});

test("a stored brief that no longer fits is skipped rather than shown wrongly", () => {
  assert.deepEqual(readBrief(null), []);
  assert.deepEqual(readBrief([{ product: "Journals" }]), []);
  assert.equal(readBrief([item]).length, 1);
});
