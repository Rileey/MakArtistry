import assert from "node:assert/strict";
import test from "node:test";
import { digitalArtProduct, products } from "../src/lib/data/products";
import { computePrice, validateConfiguration } from "../src/lib/pricing";
import { validateProductConfiguration } from "../src/lib/product-schema";

const eventLogo = products.find(({ slug }) => slug === "event-logo")!;

test("Event Logo sells at a fixed price and Digital Art is by quote", () => {
  assert.equal(eventLogo.price, 30000);
  assert.equal(digitalArtProduct.price, null);
  assert.equal(computePrice(eventLogo, { purpose: "A monogram for our wedding", color: "#336699" }).subtotal, 30000);
});

test("a brief needs a purpose, and colour and notes are optional", () => {
  assert.deepEqual(validateConfiguration(eventLogo, { purpose: "A monogram for our wedding" }), []);
  assert.deepEqual(validateConfiguration(eventLogo, { purpose: "A monogram", color: "#336699", notes: "Gold please" }), []);
  assert.deepEqual(validateConfiguration(eventLogo, { purpose: "" }).map(({ fieldId }) => fieldId), ["purpose"]);
});

test("both products pass the product schema", () => {
  for (const product of [eventLogo, digitalArtProduct]) assert.ok(validateProductConfiguration(product.fields, product.pricingRules).fields.length === 4);
});
