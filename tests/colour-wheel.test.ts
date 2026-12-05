import assert from "node:assert/strict";
import test from "node:test";
import { computePrice, validateConfiguration } from "../src/lib/pricing";
import { compileOptions, newOption, newOptionField } from "../src/lib/product-variants";
import { CUSTOM_FIELD_TYPES, newCustomRow } from "../src/lib/product-options";
import { validateProductConfiguration } from "../src/lib/product-schema";
import type { Product } from "../src/lib/types";

// A colour wheel takes any colour the buyer likes, so there is no list of options to check it
// against. What has to hold instead is that only a real colour can reach the cart: the value ends
// up in an order and is shown back as a swatch, so anything else would be either a blank square or
// a string the shop never asked for.

const product = (required?: boolean): Product =>
  ({
    slug: "ribbon-box",
    title: "Ribbon Box",
    price: 5000,
    fields: [
      { id: "quantity", type: "quantity", label: "Quantity", min: 1 },
      { id: "ribbonColour", type: "colourWheel", label: "Ribbon colour", required },
    ],
    pricingRules: [],
    images: [],
  }) as unknown as Product;

test("the wheel is offered wherever a fixed colour choice is", () => {
  const types = CUSTOM_FIELD_TYPES.map(({ type }) => type);
  assert.ok(types.includes("swatches"), "the fixed colour choice is still there");
  assert.ok(types.includes("colourWheel"), "the wheel is offered beside it");
});

test("any real colour is accepted, whatever it is", () => {
  for (const colour of ["#a5668b", "#FFFFFF", "#000000", "#1b2a3c"]) {
    assert.deepEqual(validateConfiguration(product(), { quantity: 1, ribbonColour: colour }), [], colour);
  }
});

test("anything that is not a colour is refused", () => {
  const refused = ["red", "a5668b", "#fff", "#gggggg", "rgb(1,2,3)", "<script>", "#a5668b;"];
  for (const value of refused) {
    const issues = validateConfiguration(product(), { quantity: 1, ribbonColour: value });
    assert.deepEqual(issues.map(({ fieldId }) => fieldId), ["ribbonColour"], `${value} should be refused`);
  }
  // Nor can a list be posted where one colour belongs.
  assert.equal(validateConfiguration(product(), { quantity: 1, ribbonColour: ["#a5668b"] }).length, 1);
});

test("leaving it alone is fine, unless the field is required", () => {
  assert.deepEqual(validateConfiguration(product(), { quantity: 1 }), []);
  assert.deepEqual(validateConfiguration(product(), { quantity: 1, ribbonColour: "" }), []);
  assert.deepEqual(validateConfiguration(product(true), { quantity: 1 }).map(({ fieldId }) => fieldId), ["ribbonColour"]);
});

test("the server's own schema accepts a product carrying one", () => {
  const fields = [{ id: "ribbonColour", type: "colourWheel", label: "Ribbon colour" }];
  assert.doesNotThrow(() => validateProductConfiguration(fields, []));
  // And still refuses a type nobody implemented, so the list is a real gate.
  assert.throws(() => validateProductConfiguration([{ ...fields[0], type: "colourSpinner" }], []));
});

test("a wheel added to an option compiles to a field with no fixed options", () => {
  const option = newOption(0);
  option.size = "Small";
  option.fields = [{ ...newOptionField(), label: "Ribbon colour", type: "colourWheel" }];
  const { fields } = compileOptions([option]);

  const wheel = fields.find(({ label }) => label === "Ribbon colour");
  assert.ok(wheel, "the field was compiled");
  assert.equal(wheel.type, "colourWheel");
  assert.equal(wheel.options, undefined, "a wheel has no list to pick from");
});

test("a wheel authored under Customize compiles and opens from the switch", () => {
  const option = newOption(0);
  option.size = "Small";
  option.customiseOn = true;
  option.customise.on = true;
  option.customise.rows = [{ ...newCustomRow(), label: "Ribbon colour", type: "colourWheel" }];
  const { fields } = compileOptions([option]);

  const wheel = fields.find(({ label }) => label === "Ribbon colour");
  const toggle = fields.find(({ type }) => type === "toggle");
  assert.ok(wheel && toggle, "both the switch and the wheel were compiled");
  assert.equal(wheel.type, "colourWheel");
  assert.ok(wheel.visibleWhen?.some(({ fieldId }) => fieldId === toggle.id), "the wheel waits for the switch");
});

test("a fee on the wheel is charged once a colour is chosen, not before", () => {
  const option = newOption(0);
  option.size = "Small";
  option.customiseOn = true;
  option.customise.on = true;
  option.customise.fee = 150_000;
  option.customise.rows = [{ ...newCustomRow(), label: "Ribbon colour", type: "colourWheel" }];
  const { fields, pricingRules } = compileOptions([option]);

  const wheel = fields.find(({ label }) => label === "Ribbon colour")!;
  const toggle = fields.find(({ type }) => type === "toggle")!;
  // Authored prices are kobo; the storefront is handed naira, converted when the product is read
  // back out of the database. The same step is done here so the sums mean what they say.
  const inNaira = pricingRules.map((rule) => ({ ...rule, amount: rule.amount / 100 }));
  const priced = { slug: "x", title: "X", price: 5000, fields, pricingRules: inNaira, images: [] } as unknown as Product;

  // The switch alone changes nothing; the fee lands when a colour is actually picked.
  assert.equal(computePrice(priced, { quantity: 1, [toggle.id]: true }).subtotal, 5000);
  assert.equal(computePrice(priced, { quantity: 1, [toggle.id]: true, [wheel.id]: "#a5668b" }).subtotal, 6500);
});
