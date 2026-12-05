import assert from "node:assert/strict";
import test from "node:test";
import type { AdminField, AdminRule } from "../src/lib/product-options";
import { compileDetails, compileOptions, emittedIds, emptyOptionDetails, newOption, optionPhotos, optionsFromLegacy, type VariantOption } from "../src/lib/product-variants";
import { validateProductConfiguration } from "../src/lib/product-schema";
import { productDraftSchema } from "../src/lib/product-variant-schema";
import { computePrice, rulesMatch, validateConfiguration } from "../src/lib/pricing";
import type { Product, VisibilityRule } from "../src/lib/types";

const json = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const ids = (fields: AdminField[]) => fields.map(({ id }) => id);

function option(patch: Partial<VariantOption> & { id: string }): VariantOption {
  return { ...newOption(0), ...patch, details: patch.details ?? emptyOptionDetails() };
}

/** A compiled variant seen the way the storefront sees it, with naira instead of kobo. */
function storefront(options: VariantOption[], price: number): Product {
  const built = compileOptions(options);
  const { fields, pricingRules } = validateProductConfiguration(built.fields, built.pricingRules);
  return {
    slug: "p", title: "P", category: "C", categorySlug: "c", subtitle: "s", description: "d",
    price, images: [], layout: "simple",
    fields: fields.map((field) => ({ ...field, options: field.options?.map((item) => ({ ...item, priceDelta: item.priceDelta == null ? undefined : item.priceDelta / 100 })) })) as Product["fields"],
    pricingRules: pricingRules.map((rule) => ({ ...rule, amount: rule.amount / 100 })) as Product["pricingRules"],
    details: [], shippingNote: "", related: [], isAvailable: true, availableQuantity: 10,
  };
}

test("every option becomes one choice, priced on top of the base price", () => {
  const built = compileOptions([
    option({ id: "opta", name: "Option 1", size: "Small" }),
    option({ id: "optb", name: "Option 2", size: "Large", priceDelta: 300000 }),
  ]);
  const chooser = built.fields.find(({ id }) => id === "size");
  assert.ok(chooser);
  assert.deepEqual(chooser.options?.map(({ value, label, priceDelta }) => ({ value, label, priceDelta })), [
    { value: "small", label: "Small", priceDelta: undefined },
    { value: "large", label: "Large", priceDelta: 300000 },
  ]);
  validateProductConfiguration(built.fields, built.pricingRules);
});

test("an option's own fields only show once that option is chosen", () => {
  const built = compileOptions([
    option({ id: "opta", size: "Small", fields: [{ id: "f1", label: "Engraving", type: "text", description: "", required: true, colours: [] }] }),
    option({ id: "optb", size: "Large" }),
  ]);
  const engraving = built.fields.find(({ label }) => label === "Engraving");
  assert.ok(engraving);
  assert.deepEqual(engraving.visibleWhen, [{ fieldId: "size", operator: "equals", value: "small" }]);
  const when = engraving.visibleWhen as VisibilityRule[];
  assert.ok(rulesMatch(when, { size: "small" }));
  assert.ok(!rulesMatch(when, { size: "large" }));
});

test("a single option leaves its fields always visible", () => {
  const built = compileOptions([option({ id: "opta", size: "One size", fields: [{ id: "f1", label: "Note", type: "text", description: "", required: false, colours: [] }] })]);
  assert.equal(built.fields.find(({ label }) => label === "Note")?.visibleWhen, undefined);
});

test("each option gets its own Customize? switch, with its own fields under it", () => {
  const rows = [{ id: "r1", label: "Name on the lid", type: "text", description: "", required: false, options: [] }];
  const built = compileOptions([
    option({ id: "opta", size: "Small", customiseOn: true, customise: { on: true, fee: 100000, rows } }),
    option({ id: "optb", size: "Large", customiseOn: true, customise: { on: true, rows: [{ ...rows[0], id: "r2", label: "Message" }] } }),
  ]);
  assert.deepEqual(ids(built.fields), ["size", "opta_customize", "opta_r1", "optb_customize", "optb_r2"]);
  // The small option's field opens from the small option's switch, not the large one's.
  assert.deepEqual(built.fields.find(({ id }) => id === "opta_r1")?.visibleWhen, [{ fieldId: "opta_customize", operator: "truthy" }]);
  assert.deepEqual(built.pricingRules.map(({ id, amount }) => ({ id, amount })), [{ id: "opta_customize-fee", amount: 100000 }]);
  validateProductConfiguration(built.fields, built.pricingRules);
});

test("an option left out of Add Custom option compiles no customisation at all", () => {
  const built = compileOptions([option({ id: "opta", size: "Small", customiseOn: false, customise: { on: true, fee: 100000, rows: [{ id: "r1", label: "Name", type: "text", description: "", required: false, options: [] }] } })]);
  assert.deepEqual(ids(built.fields), ["size"]);
  assert.deepEqual(built.pricingRules, []);
});

test("an option's photos become the gallery shown when a buyer picks it", () => {
  const built = compileOptions([option({ id: "opta", size: "Small", images: ["https://cdn/a.jpg", "https://cdn/b.jpg"] })]);
  assert.deepEqual(built.fields[0].options?.[0].gallery, ["https://cdn/a.jpg", "https://cdn/b.jpg"]);
});

test("a colour field inside an option keeps each colour's own photos", () => {
  const colours = [{ label: "Gold", color: "#c9a227", gallery: ["https://cdn/gold.jpg"] }];
  const built = compileOptions([option({ id: "opta", size: "Small", fields: [{ id: "f1", label: "Ribbon", type: "swatches", description: "", required: false, colours }] })]);
  assert.deepEqual(built.fields.find(({ id }) => id === "opta_f1")?.options, [{ value: "gold", label: "Gold", color: "#c9a227", gallery: ["https://cdn/gold.jpg"], priceDelta: undefined }]);
  assert.deepEqual(optionPhotos(built.options), ["https://cdn/gold.jpg"]);
});

test("an option keeps the value carts already refer to when it is renamed", () => {
  const first = compileOptions([option({ id: "opta", size: "Small" })]);
  const renamed = compileOptions([{ ...first.options[0], size: "Small (15 cm)" }], { fields: first.fields, rules: first.pricingRules });
  assert.equal(renamed.fields[0].options?.[0].value, "small");
  assert.equal(renamed.fields[0].options?.[0].label, "Small (15 cm)");
});

test("two options with the same size still get separate values", () => {
  const built = compileOptions([option({ id: "opta", size: "Small" }), option({ id: "optb", size: "Small" })]);
  assert.deepEqual(built.fields[0].options?.map(({ value }) => value), ["small", "small-2"]);
});

test("hand-written Advanced fields survive a compile, and their rules with them", () => {
  const advanced: AdminField = { id: "giftNote", type: "textarea", label: "Gift note" };
  const rule: AdminRule = { id: "giftNote-fee", label: "Gift note", adjustmentType: "fixed", amount: 50000, when: [{ fieldId: "giftNote", operator: "truthy" }] };
  const built = compileOptions([option({ id: "opta", size: "Small" })], { fields: [advanced], rules: [rule] });
  assert.deepEqual(ids(built.fields), ["size", "giftNote"]);
  assert.deepEqual(built.pricingRules, [rule]);
});

test("a rule left pointing at a field that no longer exists is dropped", () => {
  const stale: AdminRule = { id: "gone", label: "Gone", adjustmentType: "fixed", amount: 1, when: [{ fieldId: "removedField", operator: "truthy" }] };
  const built = compileOptions([option({ id: "opta", size: "Small" })], { fields: [], rules: [stale] });
  assert.deepEqual(built.pricingRules, []);
  validateProductConfiguration(built.fields, built.pricingRules);
});

test("the price adds the chosen option, then its customisation fee", () => {
  const product = storefront([
    option({ id: "opta", size: "Small" }),
    option({ id: "optb", size: "Large", priceDelta: 300000, customiseOn: true, customise: { on: true, fee: 100000, rows: [{ id: "r1", label: "Name", type: "text", description: "", required: false, options: [] }] } }),
  ], 5000);

  assert.equal(computePrice(product, { size: "small", quantity: 1 }).subtotal, 5000);
  assert.equal(computePrice(product, { size: "large", quantity: 1 }).subtotal, 8000);
  // Turning the switch on alone changes nothing until a field under it is filled in.
  assert.equal(computePrice(product, { size: "large", optb_customize: true, quantity: 1 }).subtotal, 8000);
  assert.equal(computePrice(product, { size: "large", optb_customize: true, optb_r1: "Ada", quantity: 2 }).subtotal, 18000);
});

test("a required field under an unchosen option does not block the order", () => {
  const product = storefront([
    option({ id: "opta", size: "Small" }),
    option({ id: "optb", size: "Large", fields: [{ id: "f1", label: "Engraving", type: "text", description: "", required: true, colours: [] }] }),
  ], 5000);
  assert.deepEqual(validateConfiguration(product, { size: "small", quantity: 1 }), []);
  assert.deepEqual(validateConfiguration(product, { size: "large", quantity: 1 }).map(({ fieldId }) => fieldId), ["optb_f1"]);
});

test("each option's product details are read back under its own value", () => {
  const text = compileDetails([
    option({ id: "opta", size: "Small", details: { ...emptyOptionDetails(), rows: [{ label: "Material", value: "Board" }], shippingNote: "Ships in 3 days", seoTitle: "Small box", relatedSlugs: "gift-box, card" } }),
    option({ id: "optb", size: "Large", details: { ...emptyOptionDetails(), rows: [{ label: "Material", value: "Wood" }], shippingNote: "Ships in 5 days" } }),
  ]);
  assert.equal(text.seoTitle, "Small box");
  assert.equal(text.shippingNote, "Ships in 3 days");
  assert.deepEqual(text.relatedSlugs, ["gift-box", "card"]);
  assert.deepEqual(text.byOption.large, { details: [{ label: "Material", value: "Wood" }], shippingNote: "Ships in 5 days", related: [] });
  // A detail row with no value is left out, so it never shows as an empty line.
  assert.deepEqual(compileDetails([option({ id: "opta", size: "S", details: { ...emptyOptionDetails(), rows: [{ label: "Care", value: "" }] } })]).details, []);
});

test("a product saved before variants existed opens with its sizes, colours and customisation intact", () => {
  const fields = json([
    { id: "colour", type: "swatches", label: "Colour", required: true, options: [{ value: "blush", label: "Blush", color: "#f3d9d1", gallery: ["https://cdn/blush.jpg"] }] },
    { id: "size", type: "select", label: "Size", required: true, options: [{ value: "small", label: "Small" }, { value: "medium", label: "Medium", priceDelta: 150000 }] },
    { id: "customize", type: "toggle", label: "Customize?" },
    { id: "buyerName", type: "text", label: "Buyer’s name", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
  ]) as AdminField[];
  const rules = json([{ id: "customize-fee", label: "Customization", adjustmentType: "perUnit", amount: 100000, when: [{ fieldId: "customize", operator: "truthy" }] }]) as AdminRule[];

  const options = optionsFromLegacy(fields, rules, ["https://cdn/main.jpg"]);
  assert.deepEqual(options.map(({ size }) => size), ["Small", "Medium"]);
  assert.equal(options[1].priceDelta, 150000);
  assert.deepEqual(options[0].images, ["https://cdn/main.jpg"]);
  assert.deepEqual(options[0].fields.map(({ label, type }) => ({ label, type })), [{ label: "Colour", type: "swatches" }]);
  assert.deepEqual(options[0].fields[0].colours.map(({ label, gallery }) => ({ label, gallery })), [{ label: "Blush", gallery: ["https://cdn/blush.jpg"] }]);
  assert.ok(options[0].customiseOn);
  assert.deepEqual(options[0].customise.rows.map(({ label }) => label), ["Buyer’s name"]);
  assert.equal(options[0].customise.fee, 100000);

  // Re-compiling what was read back still produces a configuration the shop accepts.
  const built = compileOptions(options);
  validateProductConfiguration(built.fields, built.pricingRules);
  assert.deepEqual(built.fields[0].options?.map(({ value }) => value), ["small", "medium"]);
});

test("compiled field ids stay within what the product schema allows", () => {
  const built = compileOptions([
    option({ id: "opta", size: "Small", customiseOn: true, customise: { on: true, rows: [{ id: "r1", label: "Name", type: "text", description: "", required: false, options: [] }] }, fields: [{ id: "f1", label: "Note", type: "text", description: "", required: false, colours: [] }] }),
  ]);
  for (const { id } of built.fields) assert.match(id, /^[a-zA-Z][a-zA-Z0-9_-]*$/, `${id} is not a legal field id`);
  validateProductConfiguration(built.fields, built.pricingRules);
});

// Party Games Set has a field two levels deep: menuUpload opens from menuCard, which itself opens
// from Customize?. Renaming the middle field would orphan the one below it.
const partyGamesSet = {
  fields: json([
    { id: "cardDesign", type: "segmented", label: "Card Design", options: [{ value: "standard", label: "Standard" }, { value: "custom-illustration", label: "Custom Illustration" }] },
    { id: "illustration", type: "modalFlow", label: "Illustration", visibleWhen: [{ value: "custom-illustration", fieldId: "cardDesign", operator: "equals" }] },
    { id: "quantity", type: "quantity", label: "Quantity", min: 1 },
    { id: "customize", type: "toggle", label: "Customize?" },
    { id: "envelopeText", type: "text", label: "Text on Envelope", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
    { id: "menuCard", type: "toggle", label: "Menu Card", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
    { id: "menuUpload", type: "upload", label: "Menu Upload", visibleWhen: [{ fieldId: "menuCard", operator: "truthy" }] },
  ]) as AdminField[],
  rules: json([
    { id: "illustration-fee", label: "Custom Illustration", adjustmentType: "fixed", amount: 800000, when: [{ value: "custom-illustration", fieldId: "cardDesign", operator: "equals" }] },
    { id: "menu-card-fee", label: "Menu Card", adjustmentType: "perUnit", amount: 150000, when: [{ fieldId: "menuCard", operator: "truthy" }] },
  ]) as AdminRule[],
};

test("a field that opens from a customisation field survives the move to options", () => {
  const { fields, rules } = json(partyGamesSet);
  const options = optionsFromLegacy(fields, rules, []);
  const built = compileOptions(options, { fields, rules });
  // Compiling must not leave a field pointing at an id that no longer exists.
  validateProductConfiguration(built.fields, built.pricingRules);
  assert.ok(ids(built.fields).includes("menuCard"), "the customisation field keeps its id");
  assert.ok(ids(built.fields).includes("menuUpload"), "the field below it is kept");
  assert.deepEqual(built.fields.find(({ id }) => id === "menuUpload")?.visibleWhen, [{ fieldId: "menuCard", operator: "truthy" }]);
  // Its fee came across as the row's Extra cost, so the old rule must not also be kept.
  assert.deepEqual(built.pricingRules.filter(({ when }) => when[0]?.fieldId === "menuCard").map(({ amount }) => amount), [150000]);
  // The untouched Advanced field and its rule are both still there.
  assert.ok(ids(built.fields).includes("cardDesign"));
  assert.ok(built.pricingRules.some(({ id }) => id === "illustration-fee"));
});

test("saving twice keeps every compiled id exactly where it was", () => {
  const { fields, rules } = json(partyGamesSet);
  const first = compileOptions(optionsFromLegacy(fields, rules, []), { fields, rules });
  const second = compileOptions(first.options, { fields: first.fields, rules: first.pricingRules, options: first.options });
  assert.deepEqual(ids(second.fields), ids(first.fields));
  assert.deepEqual(second.pricingRules, first.pricingRules);
  // A third save after a rename still leaves the ids alone.
  const renamed = second.options.map((option) => ({ ...option, customise: { ...option.customise, rows: option.customise.rows.map((row) => ({ ...row, label: `${row.label} v2` })) } }));
  const third = compileOptions(renamed, { fields: second.fields, rules: second.pricingRules, options: second.options });
  assert.deepEqual(ids(third.fields), ids(first.fields));
});

test("a removed customisation row takes its field and its fee with it", () => {
  const { fields, rules } = json(partyGamesSet);
  const first = compileOptions(optionsFromLegacy(fields, rules, []), { fields, rules });
  const without = first.options.map((option) => ({ ...option, customise: { ...option.customise, rows: option.customise.rows.filter(({ fieldId }) => fieldId !== "menuCard") } }));
  const after = compileOptions(without, { fields: first.fields, rules: first.pricingRules, options: first.options });
  assert.ok(!ids(after.fields).includes("menuCard"), "the removed row's field is gone");
  assert.ok(!after.pricingRules.some(({ when }) => when[0]?.fieldId === "menuCard"), "its fee is gone too");
  // menuUpload pointed at it, so it cannot be left behind dangling.
  validateProductConfiguration(after.fields, after.pricingRules);
});

test("a lone option with no size sells as the product itself, with no dropdown", () => {
  const built = compileOptions([option({ id: "opta", name: "Option 1", size: "", fields: [{ id: "f1", label: "Note", type: "text", description: "", required: false, colours: [] }] })]);
  assert.ok(!ids(built.fields).includes("size"), "no chooser is invented for a single option");
  assert.equal(built.fields.length, 1);
  assert.equal(built.fields[0].visibleWhen, undefined);
});

test("a saved product with no sizes compiles to exactly what it already had", () => {
  // mailing-box and the illustration products are shaped like this: a quantity field and nothing else.
  const fields = json([{ id: "quantity", type: "quantity", label: "Quantity", min: 1, max: 100 }]) as AdminField[];
  const built = compileOptions(optionsFromLegacy(fields, [], ["https://cdn/a.jpg"]), { fields, rules: [] });
  assert.deepEqual(ids(built.fields), ["quantity"]);
  assert.deepEqual(built.pricingRules, []);
});

test("legacy customisation that covered every size keeps covering every size", () => {
  const fields = json([
    { id: "size", type: "select", label: "Size", required: true, options: [{ value: "small", label: "Small" }, { value: "large", label: "Large", priceDelta: 300000 }] },
    { id: "customize", type: "toggle", label: "Customize?" },
    { id: "buyerName", type: "text", label: "Buyer’s name", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
  ]) as AdminField[];
  const rules = json([{ id: "customize-fee", label: "Customization", adjustmentType: "perUnit", amount: 100000, when: [{ fieldId: "customize", operator: "truthy" }] }]) as AdminRule[];
  const built = compileOptions(optionsFromLegacy(fields, rules, []), { fields, rules });

  // The switch was never tied to one size, so every size must still offer it: each variant now
  // carries its own copy, gated on itself, rather than one shared switch tied to the first size.
  const toggles = built.fields.filter(({ type }) => type === "toggle");
  assert.equal(toggles.length, 2);
  assert.deepEqual(toggles.map(({ visibleWhen }) => visibleWhen?.[0]?.value), ["small", "large"]);
  // The first keeps the id the saved product already used, so nothing pointing at it moves.
  assert.equal(toggles[0].id, "customize");
  assert.deepEqual(built.fields.find(({ id }) => id === "buyerName")?.visibleWhen, [{ fieldId: "customize", operator: "truthy" }]);

  // Whichever size a buyer picks, turning customisation on still costs the same.
  const fees = built.pricingRules.filter(({ amount }) => amount === 100000);
  assert.equal(fees.length, 2);
  assert.deepEqual(fees.map(({ when }) => when[0].fieldId), toggles.map(({ id }) => id));
  assert.deepEqual(built.pricingRules[0], rules[0], "the original fee rule keeps its id, label and amount");
});

test("a new option's customisation is tied to that option alone", () => {
  const rows = [{ id: "r1", label: "Name", type: "text", description: "", required: false, options: [] }];
  const built = compileOptions([
    option({ id: "opta", size: "Small", customiseOn: true, customise: { on: true, rows } }),
    option({ id: "optb", size: "Large" }),
  ]);
  assert.deepEqual(built.fields.find(({ id }) => id === "opta_customize")?.visibleWhen, [{ fieldId: "size", operator: "equals", value: "small" }]);
});

test("an existing fee keeps its wording and whether it is charged once or per unit", () => {
  const fields = json([
    { id: "customize", type: "toggle", label: "Customize?" },
    { id: "digitalCopy", type: "toggle", label: "Receive Digital Copy", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
  ]) as AdminField[];
  // Charged once for the whole order, and worded for the buyer, not after the field.
  const rules = json([{ id: "digital-copy-fee", label: "Digital Copy", adjustmentType: "fixed", amount: 250000, when: [{ fieldId: "digitalCopy", operator: "truthy" }] }]) as AdminRule[];
  const first = compileOptions(optionsFromLegacy(fields, rules, []), { fields, rules });
  assert.deepEqual(first.pricingRules, rules);

  // Changing the amount in the editor changes the amount, and nothing else about the rule.
  const repriced = first.options.map((o) => ({ ...o, customise: { ...o.customise, rows: o.customise.rows.map((r) => ({ ...r, fee: r.fee ? 300000 : r.fee })) } }));
  const after = compileOptions(repriced, { fields: first.fields, rules: first.pricingRules, options: first.options });
  assert.deepEqual(after.pricingRules, [{ ...rules[0], amount: 300000 }]);
});

test("every variant's photos swap in when that variant is picked", () => {
  const small = option({ id: "opta", size: "Small", images: ["https://cdn/a.jpg"] });
  const large = option({ id: "optb", size: "Large", images: ["https://cdn/b.jpg"] });
  const built = compileOptions([small, large]);
  const choices = built.fields.find(({ id }) => id === "size")?.options ?? [];
  assert.deepEqual(choices[0].gallery, ["https://cdn/a.jpg"]);
  assert.deepEqual(choices[1].gallery, ["https://cdn/b.jpg"]);
  // Both variants' photos still reach the product's own gallery.
  assert.deepEqual(optionPhotos(built.options), ["https://cdn/a.jpg", "https://cdn/b.jpg"]);
});

test("the variant marked as the default is what the product page opens on", () => {
  const small = option({ id: "opta", size: "Small" });
  const large = option({ id: "optb", size: "Large", isDefault: true });
  const chooser = (options: VariantOption[]) => compileOptions(options).fields.find(({ id }) => id === "size");

  const picked = chooser([small, large]);
  assert.equal(picked?.defaultValue, "large");
  // The default has to be one of the choices, or the page would show a value nothing matches.
  assert.ok(picked?.options?.some(({ value }) => value === picked.defaultValue));

  // With nothing marked, the buyer is asked to choose, exactly as before.
  assert.equal(chooser([small, option({ id: "optb", size: "Large" })])?.defaultValue, undefined);
});

test("a legacy product's shared colours and customisation reach every variant", () => {
  const fields = json([
    { id: "size", type: "select", label: "Size", required: true, options: [{ value: "small", label: "Small" }, { value: "large", label: "Large" }] },
    { id: "colour", type: "swatches", label: "Colour", required: true, options: [{ value: "gold", label: "Gold", color: "#C9A227" }] },
    { id: "customize", type: "toggle", label: "Customize?" },
    { id: "note", type: "text", label: "Note", visibleWhen: [{ fieldId: "customize", operator: "truthy" }] },
  ]) as AdminField[];

  // Colours and customisation used to be product-wide, shown whichever size was picked. Each card
  // now owns a copy, so the buyer still sees them for every variant once the product is re-saved.
  const options = optionsFromLegacy(fields, [], []);
  assert.equal(options.length, 2);
  assert.deepEqual(options.map(({ fields: rows }) => rows.map(({ label }) => label)), [["Colour"], ["Colour"]]);
  assert.deepEqual(options.map(({ customiseOn }) => customiseOn), [true, true]);

  // Each copy compiles to its own field, gated on its own variant, so no two ids collide.
  const built = compileOptions(options);
  const colours = built.fields.filter(({ label }) => label === "Colour");
  assert.equal(colours.length, 2);
  assert.equal(new Set(colours.map(({ id }) => id)).size, 2);
  assert.deepEqual(colours.map(({ visibleWhen }) => visibleWhen?.[0]?.value), ["small", "large"]);
});

// What the admin page actually submits: the option cards, plus only the hand-written Advanced
// fields. The saved product is still read separately, for the labels and values worth keeping.
function savePath(saved: { fields: AdminField[]; rules: AdminRule[]; options?: never[] }, options: VariantOption[]) {
  const owned = new Set([...emittedIds(options), "colour", "customize"]);
  const keep = { fields: saved.fields.filter(({ id }) => !owned.has(id)), rules: saved.rules.filter(({ when }) => when.every(({ fieldId }) => !owned.has(fieldId))) };
  return compileOptions(options, { ...saved, keep });
}

test("saving through the real form path keeps the chooser's own label", () => {
  const fields = json([{ id: "size", type: "select", label: "Size", required: true, options: [{ value: "small", label: "Small" }, { value: "large", label: "Large", priceDelta: 300000 }] }]) as AdminField[];
  const built = savePath({ fields, rules: [] }, optionsFromLegacy(fields, [], []));
  // "Size" is what buyers already see, so compiling must not rename it to "Option".
  assert.equal(built.fields.find(({ id }) => id === "size")?.label, "Size");
  assert.deepEqual(built.fields[0].options?.map(({ value, priceDelta }) => ({ value, priceDelta })), [
    { value: "small", priceDelta: undefined },
    { value: "large", priceDelta: 300000 },
  ]);
});

test("saving through the real form path keeps Party Games Set exactly as it is", () => {
  const { fields, rules } = json(partyGamesSet);
  const built = savePath({ fields, rules }, optionsFromLegacy(fields, rules, []));
  validateProductConfiguration(built.fields, built.pricingRules);
  assert.deepEqual(ids(built.fields).sort(), ids(fields).sort());
  assert.deepEqual([...built.pricingRules].sort((a, b) => a.id.localeCompare(b.id)), [...rules].sort((a, b) => a.id.localeCompare(b.id)));
});

test("the seeded events and collections can be saved on a product", () => {
  const base = {
    id: "", title: "Gift Box", slug: "gift-box", subtitle: "Lid Boxes", description: "A box.",
    categoryId: "cmw1vlkgd00018zecc2jeqyje", basePriceNaira: "4500", quoteOnly: false, layout: "simple",
    badge: "", isAvailable: true, options: [newOption(0)],
  };
  const variant = (tagIds: string[]) => productDraftSchema.safeParse({ ...base, tagIds }).success;
  // These ids came from a migration, not from Prisma, so they are not cuids.
  assert.equal(variant(["tag_event_weddings", "tag_collection_keepsakes"]), true);
  assert.equal(variant(["cmw1vlkgd00018zecc2jeqyje"]), true);
  assert.equal(variant(["tag event weddings"]), false);
  assert.equal(variant(["../../etc"]), false);
});

test("a product saved before variants existed keeps the stock it was selling against", () => {
  const fields = json([
    { id: "size", type: "select", label: "Size", required: true, options: [{ value: "small", label: "Small" }, { value: "large", label: "Large" }] },
  ]) as AdminField[];

  // Stock belonged to the product, not to a size. Rebuilding it as zero would refuse the next save
  // of any available product written before variants existed: "available but has no quantity in stock".
  const options = optionsFromLegacy(fields, [], [], 12);
  assert.deepEqual(options.map(({ quantity }) => quantity), [12, 0]);
  assert.equal(options.reduce((total, { quantity }) => total + quantity, 0), 12);

  // A product with no sizes at all is one option, and it holds the lot.
  assert.deepEqual(optionsFromLegacy([], [], [], 5).map(({ quantity }) => quantity), [5]);
});
