import assert from "node:assert/strict";
import test from "node:test";
import { uploadIdsIn, uploadToken } from "../src/lib/customer-uploads";
import { illustrationProducts } from "../src/lib/data/products";
import { illustrationChoice, illustrationPriceRange } from "../src/lib/illustration";
import { computePrice, validateConfiguration } from "../src/lib/pricing";
import { validateProductConfiguration } from "../src/lib/product-schema";

const baki = illustrationProducts.find(({ slug }) => slug === "baki-sketch")!;
const complete = { quantity: 1, people: "single", purpose: "A portrait for my mother's birthday", terms: true };

test("each type offers a single and a couple option with samples", () => {
  for (const product of illustrationProducts) {
    const options = illustrationChoice(product)?.options ?? [];
    assert.deepEqual(options.map(({ value }) => value), ["single", "couple"]);
    assert.ok(options.every(({ gallery }) => gallery?.length));
  }
});

test("the picker shows the cheapest and dearest price", () => {
  assert.deepEqual(illustrationPriceRange(baki), { from: 20000, to: 38000 });
});

test("the price follows the option and the number of illustrations", () => {
  assert.equal(computePrice(baki, complete).subtotal, 20000);
  assert.equal(computePrice(baki, { ...complete, people: "couple" }).subtotal, 38000);
  assert.equal(computePrice(baki, { ...complete, people: "couple", quantity: 3 }).subtotal, 114000);
});

test("a complete brief passes", () => {
  assert.deepEqual(validateConfiguration(baki, complete), []);
});

test("the server refuses an incomplete or invented choice", () => {
  const issues = (config: object) => validateConfiguration(baki, { ...complete, ...config }).map(({ fieldId }) => fieldId);
  assert.deepEqual(issues({ people: "" }), ["people"]);
  assert.deepEqual(issues({ people: "group" }), ["people"]);
  assert.deepEqual(issues({ purpose: "" }), ["purpose"]);
  assert.deepEqual(issues({ terms: false }), ["terms"]);
  assert.deepEqual(issues({ quantity: 11 }), ["quantity"]);
});

test("the option galleries survive the product schema", () => {
  const { fields } = validateProductConfiguration(baki.fields, baki.pricingRules);
  assert.ok(fields.find(({ id }) => id === "people")?.options?.[1].gallery?.length);
});

test("files for every illustration are found on the order", () => {
  const customization = { ...complete, "references-1": [uploadToken("abc123", "one.png")], "references-2": [uploadToken("def456", "two.png")] };
  assert.deepEqual(uploadIdsIn([JSON.stringify(customization)]), ["abc123", "def456"]);
});
