import assert from "node:assert/strict";
import test from "node:test";
import { products } from "../src/lib/data/products";
import { computePrice } from "../src/lib/pricing";
import type { Product } from "../src/lib/types";

const giftBox = products.find(({ slug }) => slug === "gift-box")!;
const base = { size: "small", quantity: 2 };

test("turning on Customize? alone does not add the customisation fee", () => {
  assert.equal(computePrice(giftBox, base).subtotal, 9000);
  assert.equal(computePrice(giftBox, { ...base, customize: true }).subtotal, 9000);
  assert.equal(computePrice(giftBox, { ...base, customize: true, customText: "   " }).subtotal, 9000);
});

test("the fee is added once a customisation is chosen", () => {
  assert.equal(computePrice(giftBox, { ...base, customize: true, ribbonColor: "gold" }).subtotal, 11000);
  assert.equal(computePrice(giftBox, { ...base, customize: true, customText: "To Adaeze" }).subtotal, 11000);
  assert.ok(computePrice(giftBox, { ...base, customize: true, ribbonColor: "gold" }).breakdown.some(({ label }) => label === "Customization"));
});

test("details left over from before the switch was turned off are not charged", () => {
  assert.equal(computePrice(giftBox, { ...base, customize: false, ribbonColor: "gold" }).subtotal, 9000);
});

test("a switch that opens nothing still charges as soon as it is on", () => {
  const wrap: Product = { ...giftBox, fields: [{ id: "giftWrap", type: "toggle", label: "Gift wrap?" }], pricingRules: [{ id: "wrap", when: [{ fieldId: "giftWrap", operator: "truthy" }], adjustmentType: "perUnit", amount: 500, label: "Gift wrap" }] };
  assert.equal(computePrice(wrap, { quantity: 1, giftWrap: true }).subtotal, (giftBox.price ?? 0) + 500);
});
