import assert from "node:assert/strict";
import test from "node:test";
import { illustrationProducts, products } from "../src/lib/data/products";
import { type AdminField, type AdminRule, isSimpleField, isSimpleRule, newCustomRow, readColours, readCustomise, readSizes, withColours, withCustomise, withSizes } from "../src/lib/product-options";
import { validateProductConfiguration } from "../src/lib/product-schema";

const json = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const ids = (fields: AdminField[]) => fields.map(({ id }) => id);

function untouched(fields: AdminField[], rules: AdminRule[]) {
  let next = { fields: withColours(withSizes(fields, readSizes(fields)), readColours(fields)), rules };
  next = withCustomise(next.fields, next.rules, readCustomise(next.fields, next.rules));
  return json(next);
}

// The live Gift Box, in kobo, after its fields were reordered on 2026-11-15.
const giftBox = json({
  fields: [
    { id: "size", type: "select", label: "Size", required: true, options: [{ value: "small", label: "Small (15 × 15 cm)" }, { value: "medium", label: "Medium (25 × 25 cm)", priceDelta: 150000 }, { value: "large", label: "Large (35 × 35 cm)", priceDelta: 300000 }] },
    { id: "quantity", type: "quantity", label: "Quantity", min: 1, max: 100 },
    { id: "customize", type: "toggle", label: "Customize?" },
    { id: "ribbonColor", type: "swatches", label: "Ribbon Colour", options: [{ value: "charcoal", label: "Charcoal", color: "#222121" }, { value: "gold", label: "Gold", color: "#c9a227" }], visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
    { id: "buyerName", type: "text", label: "Buyer’s name", placeholder: "Enter the name to personalise this item", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
  ] as AdminField[],
  rules: [{ id: "customize-fee", label: "Customization", adjustmentType: "perUnit", amount: 100000, when: [{ fieldId: "customize", operator: "truthy" }] }] as AdminRule[],
});

test("saving any catalogue product untouched keeps its fields and rules exactly", () => {
    for (const product of [...products, ...illustrationProducts]) {
      const before = json({ fields: product.fields as AdminField[], rules: product.pricingRules as AdminRule[] });
      assert.deepEqual(untouched(before.fields, before.rules), before, product.slug);
    }
    assert.deepEqual(untouched(giftBox.fields, giftBox.rules), giftBox);
  });

test("reads the Gift Box as sizes and customisation rows with the fee", () => {
    assert.deepEqual(readSizes(giftBox.fields).map(({ label, priceDelta }) => [label, priceDelta]), [["Small (15 × 15 cm)", undefined], ["Medium (25 × 25 cm)", 150000], ["Large (35 × 35 cm)", 300000]]);
    const customise = readCustomise(giftBox.fields, giftBox.rules);
    assert.equal(customise.on, true);
    assert.equal(customise.fee, 100000);
    assert.deepEqual(customise.rows.map(({ id, type, description }) => [id, type, description]), [["ribbonColor", "swatches", ""], ["buyerName", "text", "Enter the name to personalise this item"]]);
  });

test("each size row gets its own price, and saved sizes keep their values when renamed", () => {
    const fields = withSizes(giftBox.fields, [{ value: "small", label: "Petite" }, { label: "Extra large", priceDelta: 450000 }, { label: "  " }]);
    assert.deepEqual(json(fields[0].options), [{ value: "small", label: "Petite" }, { value: "extra-large", label: "Extra large", priceDelta: 450000 }]);
    assert.ok(!ids(withSizes(giftBox.fields, [])).includes("size"));
  });

test("adds colours first, with their own photos, and the size after them", () => {
    const withColour = withColours(withSizes([], [{ label: "Small" }]), [{ label: "Blush pink", color: "#F3D9D1", gallery: ["https://x.test/pink.webp"] }, { label: "Blush pink", color: "#000000", gallery: [] }]);
    assert.deepEqual(ids(withColour), ["colour", "size"]);
    assert.deepEqual([withColour[0].type, withColour[0].required, withColour[0].options?.map(({ value, gallery }) => [value, gallery])], ["swatches", true, [["blush-pink", ["https://x.test/pink.webp"]], ["blush-pink-2", undefined]]]);
    assert.doesNotThrow(() => validateProductConfiguration(withColour, []));
  });

test("turning customisation off removes the switch, everything under it and their charges", () => {
    const off = withCustomise(giftBox.fields, giftBox.rules, { ...readCustomise(giftBox.fields, giftBox.rules), on: false });
    assert.deepEqual(ids(off.fields), ["size", "quantity"]);
    assert.deepEqual(off.rules, []);
    const party = json(products.find(({ slug }) => slug === "party-games-set")!);
    const partyOff = withCustomise(party.fields as AdminField[], party.pricingRules as AdminRule[], { on: false, rows: [] });
    assert.ok(!ids(partyOff.fields).includes("menuUpload"));
    assert.deepEqual(partyOff.rules.map(({ id }) => id), ["illustration-fee"]);
  });

test("turning it on for a new product puts the switch after Quantity, with new rows and their costs after it", () => {
    const start: AdminField[] = [{ id: "quantity", type: "quantity", label: "Quantity" }, { id: "notes", type: "textarea", label: "Notes" }];
    const row = { ...newCustomRow(), label: "Name on lid", description: "e.g. Ada", fee: 50000 };
    const next = withCustomise(start, [], { on: true, fee: 100000, rows: [row] });
    assert.deepEqual(ids(next.fields), ["quantity", "customize", row.id, "notes"]);
    const { type, label, placeholder, visibleWhen } = next.fields[2];
  assert.deepEqual({ type, label, placeholder, visibleWhen }, { type: "text", label: "Name on lid", placeholder: "e.g. Ada", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] });
    assert.deepEqual(next.rules, [
      { id: "customize-fee", label: "Customisation", adjustmentType: "perUnit", amount: 100000, when: [{ fieldId: "customize", operator: "truthy" }] },
      { id: `${row.id}-fee`, label: "Name on lid", adjustmentType: "perUnit", amount: 50000, when: [{ fieldId: row.id, operator: "truthy" }] },
    ]);
    assert.doesNotThrow(() => validateProductConfiguration(next.fields, next.rules));
  });

test("a row without a name is left out until it has one, and removing a row takes its charge with it", () => {
    const customise = readCustomise(giftBox.fields, giftBox.rules);
    const blank = withCustomise(giftBox.fields, giftBox.rules, { ...customise, rows: [...customise.rows, newCustomRow()] });
    assert.deepEqual(json(blank.fields), giftBox.fields);
    const party = json(products.find(({ slug }) => slug === "party-games-set")!);
    const partyRows = readCustomise(party.fields as AdminField[], party.pricingRules as AdminRule[]);
    const noMenu = withCustomise(party.fields as AdminField[], party.pricingRules as AdminRule[], { ...partyRows, rows: partyRows.rows.filter(({ id }) => id !== "menuCard") });
    assert.ok(!ids(noMenu.fields).includes("menuUpload"));
    assert.deepEqual(noMenu.rules.map(({ id }) => id), ["illustration-fee", "digital-copy-fee"]);
  });

test("the Advanced section shows only what the simple editors do not cover", () => {
    const party = json(products.find(({ slug }) => slug === "party-games-set")!);
    const fields = party.fields as AdminField[];
    assert.deepEqual(fields.filter((field) => !isSimpleField(fields, field)).map(({ id }) => id), ["cardDesign", "illustration", "themeColor", "games", "quantity", "menuUpload"]);
    assert.deepEqual((party.pricingRules as AdminRule[]).filter((rule) => !isSimpleRule(fields, rule)).map(({ id }) => id), ["illustration-fee"]);
  });
