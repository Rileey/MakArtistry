import { slugify } from "./slug";
import {
  COLOUR_ID,
  feeRuleFor,
  CUSTOMIZE_ID,
  SIZE_ID,
  type AdminField,
  type AdminOption,
  type AdminRule,
  type ColourRow,
  type Customise,
  readColours,
  readCustomise,
  readSizes,
} from "./product-options";

// The admin product page is one product: its Basic product information, then a Product upload
// section holding the variants a buyer picks between. A variant is one size/price/photos/stock
// card, and those cards are the source of truth. The storefront never reads them: saving compiles
// them into the flat `fields` / `pricingRules` the configurator already understands, so the product
// selector, its per-variant extras and its customisation all keep working unchanged.
//
// The stored shape is still named `options` — that is the Product row's JSON column and the key
// carts and orders were written against. In the admin these are called variants, because that is
// what they are to a buyer: one of several things this product can be.

export const OPTION_ID = SIZE_ID;
export const MAX_OPTIONS = 30;
export const MAX_OPTION_FIELDS = 20;
/** The shop can swap in up to 8 photos per choice, so the rest only widen the main gallery. */
export const MAX_OPTION_IMAGES = 12;

/** A buyer-facing field an admin added with "Add field", inside a variant or its Customize? block. */
export type OptionField = {
  id: string;
  /** The id this field compiles to. Assigned on the first save and never changed after. */
  fieldId?: string;
  label: string;
  type: string;
  description: string;
  required: boolean;
  /** Extra cost in kobo. */
  fee?: number;
  /** Colours to choose from, each with its own photos, when the type is "swatches". */
  colours: ColourRow[];
};

/** The "<variant>: Product details" block at the foot of a variant card. */
export type OptionDetails = {
  rows: { label: string; value: string }[];
  shippingNote: string;
  seoTitle: string;
  seoDescription: string;
  relatedSlugs: string;
};

/** One variant card in the Product upload section: one thing a buyer can pick. */
export type VariantOption = {
  /** Stable, id-safe prefix for every field this variant compiles to. Never reused. */
  id: string;
  /** The stored choice value. Carts and orders refer to it, so it survives renames. */
  value?: string;
  name: string;
  size: string;
  /** Added to the product's base price, in kobo. */
  priceDelta?: number;
  /** Media library secure URLs. The first is the variant's lead photo. */
  images: string[];
  quantity: number;
  fields: OptionField[];
  /** Picked for the buyer when the product page opens. At most one variant has it. */
  isDefault?: boolean;
  customiseOn: boolean;
  /** The id this variant's Customize? switch compiles to, kept stable the same way. */
  customizeFieldId?: string;
  customise: Customise;
  details: OptionDetails;
};

/** Everything the product form holds: its Basic product information plus its variant cards. */
export type ProductDraft = {
  /** The Product row id, or "" for a product that has not been saved yet. */
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  categoryId: string;
  basePriceNaira: string;
  quoteOnly: boolean;
  layout: string;
  badge: string;
  isAvailable: boolean;
  tagIds: string[];
  options: VariantOption[];
};

const idPart = (seed: string) => `${seed}${Math.random().toString(36).slice(2, 8)}`;
export const newOptionId = () => idPart("opt");
export const newOptionFieldId = () => idPart("f");

export const emptyOptionDetails = (): OptionDetails => ({ rows: [], shippingNote: "", seoTitle: "", seoDescription: "", relatedSlugs: "" });

export const newOption = (index: number): VariantOption => ({
  id: newOptionId(),
  name: `Variant ${index + 1}`,
  size: "",
  images: [],
  quantity: 0,
  fields: [],
  customiseOn: false,
  customise: { on: false, rows: [] },
  details: emptyOptionDetails(),
});

export const newOptionField = (): OptionField => ({ id: newOptionFieldId(), label: "", type: "text", description: "", required: false, colours: [] });

// ---------------------------------------------------------------------------
// Compiling variants into storefront fields
// ---------------------------------------------------------------------------

const usesPlaceholder = (type: string) => type === "text" || type === "textarea";
/** Field ids must match /^[a-zA-Z][a-zA-Z0-9_-]*$/, so anything else is dropped. */
const safeId = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "").replace(/^[^a-zA-Z]+/, "") || "f";
const childId = (option: VariantOption, suffix: string) => `${safeId(option.id)}_${safeId(suffix)}`.slice(0, 80);

/**
 * The id a row compiles to. A row that already has one keeps it, so a field another field or a
 * saved cart points at never moves. Anything else is named after its variant and made unique.
 */
function takeId(preferred: string | undefined, fallback: string, used: Set<string>) {
  const wanted = preferred && safeId(preferred) === preferred ? preferred : fallback;
  let id = wanted.slice(0, 80);
  for (let n = 2; used.has(id); n += 1) id = `${wanted.slice(0, 76)}-${n}`;
  used.add(id);
  return id;
}

/** Every id a set of variants compiles to, used to tell compiled fields from hand-written ones. */
export function emittedIds(options: VariantOption[]) {
  const ids = new Set<string>([OPTION_ID]);
  for (const option of options) {
    for (const field of option.fields) if (field.fieldId) ids.add(field.fieldId);
    if (option.customizeFieldId) ids.add(option.customizeFieldId);
    for (const row of option.customise.rows) if (row.fieldId) ids.add(row.fieldId);
  }
  return ids;
}

/** Keeps the value a saved variant already has, because carts and orders refer to it. */
function optionValues(options: VariantOption[]) {
  const used = new Set<string>();
  return options.map((option, index) => {
    const base = option.value || slugify(option.size) || slugify(option.name) || `option-${index + 1}`;
    let value = base;
    for (let n = 2; used.has(value); n += 1) value = `${base}-${n}`;
    used.add(value);
    return { option, value };
  });
}

function colourOptions(rows: ColourRow[], saved: AdminOption[] = []): AdminOption[] {
  const used = new Set<string>();
  return rows
    .filter(({ label }) => label.trim() !== "")
    .map((row) => {
      const base = row.value || slugify(row.label) || "colour";
      let value = base;
      for (let n = 2; used.has(value); n += 1) value = `${base}-${n}`;
      used.add(value);
      const before = saved.find((option) => option.value === value);
      return { ...before, value, label: row.label.trim(), color: row.color, gallery: row.gallery.length ? row.gallery : undefined, priceDelta: row.priceDelta || undefined };
    });
}

function compileField(id: string, source: { label: string; type: string; description: string; required: boolean; colours: ColourRow[] }, visibleWhen: AdminField["visibleWhen"], saved?: AdminField): AdminField | null {
  if (source.label.trim() === "") return null;
  const description = source.description.trim() || undefined;
  const field: AdminField = {
    id,
    type: source.type,
    label: source.label.trim(),
    ...(usesPlaceholder(source.type) ? { placeholder: description } : { helpText: description }),
    ...(source.type === "swatches" ? { options: colourOptions(source.colours, saved?.options) } : {}),
    required: source.required || undefined,
    visibleWhen,
  };
  for (const key of Object.keys(field)) if (field[key] === undefined) delete field[key];
  return field;
}

/**
 * Turns a variant's Option cards into the flat fields and price rules the storefront reads.
 * Fields the options do not own — anything written in Advanced settings, including a field that
 * opens from a customisation field — are kept exactly as they were.
 *
 * The returned options carry the ids they compiled to, and the caller saves them, so a later
 * compile reuses the same ids rather than renaming anything.
 */
export function compileOptions(
  options: VariantOption[],
  previous: {
    /** Everything the product has saved today, read for the labels and values worth preserving. */
    fields: AdminField[];
    rules: AdminRule[];
    /** The options the last save compiled, which say which saved fields belong to the options. */
    options?: VariantOption[];
    /** The hand-written fields and rules to carry forward, when a form edits them directly. */
    keep?: { fields: AdminField[]; rules: AdminRule[] };
  } = { fields: [], rules: [] },
): { fields: AdminField[]; pricingRules: AdminRule[]; options: VariantOption[] } {
  const named = optionValues(options);
  const savedById = new Map(previous.fields.map((field) => [field.id, field]));
  const used = new Set<string>([OPTION_ID]);
  const fields: AdminField[] = [];
  const pricingRules: AdminRule[] = [];
  const authored: VariantOption[] = [];

  // Size is what makes an option a choice. With none, the variant sells as one configuration and no
  // chooser is shown; the admin's "Option 1" card name is only a label on the page.
  /**
   * The rule that charges for one field. A rule already charging for it keeps its id, its label and
   * whether it is charged once or per unit; only the amount the admin typed is written over. That
   * way editing an option never quietly re-prices or relabels what a saved product already does.
   */
  const feeRule = (fieldId: string, label: string, amount: number): AdminRule => {
    const saved = feeRuleFor(previous.rules, fieldId);
    return saved
      ? { ...saved, amount }
      : { id: `${fieldId}-fee`, label, adjustmentType: "perUnit", amount, when: [{ fieldId, operator: "truthy" }] };
  };

  const chooser = named.filter(({ option }) => option.size.trim() !== "");
  if (chooser.length > 0) {
    const saved = savedById.get(OPTION_ID);
    fields.push({
      ...(saved ?? { type: "select", label: "Option", required: true }),
      id: OPTION_ID,
      type: saved?.type === "segmented" ? "segmented" : "select",
      label: saved?.label || "Option",
      required: true,
      options: chooser.map(({ option, value }) => ({
        value,
        label: option.size.trim(),
        priceDelta: option.priceDelta || undefined,
        gallery: option.images.length === 0 ? undefined : option.images.slice(0, 8),
      })),
      // The variant the admin marked, so the page opens on it instead of "Select Option".
      defaultValue: chooser.find(({ option }) => option.isDefault)?.value,
    });
  }

  // Only gate an option's extras on the chooser when there is more than one option to choose from.
  const gated = chooser.length > 1;
  for (const { option, value } of named) {
    const whenChosen: AdminField["visibleWhen"] = gated && option.size.trim() !== "" ? [{ fieldId: OPTION_ID, operator: "equals", value }] : undefined;
    const next: VariantOption = { ...option, value, fields: [], customise: { ...option.customise, rows: [] } };

    for (const source of option.fields) {
      if (source.label.trim() === "") { next.fields.push(source); continue; }
      const id = takeId(source.fieldId, childId(option, source.id), used);
      next.fields.push({ ...source, fieldId: id });
      fields.push(compileField(id, source, whenChosen, savedById.get(id))!);
      if (source.fee) pricingRules.push(feeRule(id, source.label.trim(), source.fee));
    }

    if (!option.customiseOn || !option.customise.on) {
      authored.push({ ...next, customise: { ...option.customise } });
      continue;
    }

    const toggleId = takeId(option.customizeFieldId, childId(option, CUSTOMIZE_ID), used);
    next.customizeFieldId = toggleId;
    const savedToggle = savedById.get(toggleId);
    fields.push({ ...(savedToggle ?? {}), id: toggleId, type: "toggle", label: savedToggle?.label || "Customize?", ...(whenChosen ? { visibleWhen: whenChosen } : {}) });
    if (option.customise.fee) pricingRules.push(feeRule(toggleId, "Customisation", option.customise.fee));

    for (const row of option.customise.rows) {
      if (row.label.trim() === "") { next.customise.rows.push(row); continue; }
      const id = takeId(row.fieldId, childId(option, row.id), used);
      next.customise.rows.push({ ...row, fieldId: id });
      fields.push(compileField(id, { ...row, colours: row.options }, [{ fieldId: toggleId, operator: "truthy" }], savedById.get(id))!);
      if (row.fee) pricingRules.push(feeRule(id, row.label.trim(), row.fee));
    }
    authored.push(next);
  }

  // A field counts as the options' own if this compile emitted it, or an earlier one did. Everything
  // else is hand-written and survives untouched, including a field that opens from a compiled one.
  const compiledIds = new Set(fields.map(({ id }) => id));
  const ownedIds = new Set([...compiledIds, ...emittedIds(previous.options ?? []), COLOUR_ID, CUSTOMIZE_ID]);
  // A hand-written field that only opened from something now gone goes with it, rather than being
  // left pointing at an id that no longer exists — which the product schema rejects outright.
  let kept = (previous.keep?.fields ?? previous.fields).filter((field) => !ownedIds.has(field.id));
  for (let settled = false; !settled; ) {
    const alive = new Set([...compiledIds, ...kept.map(({ id }) => id)]);
    const next = kept.filter((field) => (field.visibleWhen ?? []).every(({ fieldId }) => alive.has(fieldId)));
    settled = next.length === kept.length;
    kept = next;
  }
  const knownIds = new Set([...compiledIds, ...kept.map(({ id }) => id)]);
  // A rule whose field is compiled is re-emitted above from that row's Extra cost, so an old copy
  // would double-charge. A rule pointing at a field that has gone is dropped.
  const keptRules = (previous.keep?.rules ?? previous.rules).filter((rule) => !pricingRules.some(({ id }) => id === rule.id) && rule.when.every(({ fieldId }) => knownIds.has(fieldId) && !compiledIds.has(fieldId)));

  return { fields: [...fields, ...kept], pricingRules: [...pricingRules, ...keptRules], options: authored };
}

/** The details the storefront shows for a variant: the first option's, with the rest keyed by value. */
export function compileDetails(options: VariantOption[]) {
  const named = optionValues(options);
  const first = named[0]?.option.details ?? emptyOptionDetails();
  const byOption: Record<string, { details: { label: string; value: string }[]; shippingNote: string; related: string[] }> = {};
  for (const { option, value } of named) {
    byOption[value] = {
      details: option.details.rows.filter(({ label, value: text }) => label.trim() && text.trim()).map(({ label, value: text }) => ({ label: label.trim(), value: text.trim() })),
      shippingNote: option.details.shippingNote.trim(),
      related: option.details.relatedSlugs.split(",").map((slug) => slug.trim()).filter(Boolean),
    };
  }
  return {
    details: byOption[named[0]?.value ?? ""]?.details ?? [],
    shippingNote: first.shippingNote.trim(),
    seoTitle: first.seoTitle.trim(),
    seoDescription: first.seoDescription.trim(),
    relatedSlugs: byOption[named[0]?.value ?? ""]?.related ?? [],
    byOption,
  };
}

/** Every media URL an option points at, so the server can check they are all still in the library. */
export const optionPhotos = (options: VariantOption[]) => [
  ...new Set(options.flatMap((option) => [...option.images, ...option.fields.flatMap(({ colours }) => colours.flatMap(({ gallery }) => gallery)), ...option.customise.rows.flatMap(({ options: colours }) => colours.flatMap(({ gallery }) => gallery))])),
];

// ---------------------------------------------------------------------------
// Reading products saved before variants existed
// ---------------------------------------------------------------------------

/**
 * Builds Option cards for a product that has no stored options, so its sizes, colours and
 * customisation show up in the new editor instead of looking empty. Nothing is written until save.
 */
export function optionsFromLegacy(fields: AdminField[], rules: AdminRule[], gallery: string[], inStock = 0): VariantOption[] {
  const sizes = readSizes(fields);
  const colours = readColours(fields);
  const customise = readCustomise(fields, rules);
  // Each row keeps the id it already had, so the fields it compiles to stay exactly where they
  // were. Anything else in the product that opens from one of them keeps working.
  const custom: Customise = {
    on: customise.on,
    fee: customise.fee,
    rows: customise.rows.map((row) => ({ ...row, id: safeId(row.id), fieldId: safeId(row.id) })),
  };

  // Each saved size becomes an option; a product with no sizes gets one option holding everything.
  const rows = sizes.length ? sizes : [{ value: undefined, label: "", priceDelta: undefined }];
  return rows.map((size, index) => {
    const option: VariantOption = {
      ...newOption(index),
      value: size.value,
      name: size.label,
      size: size.label,
      priceDelta: size.priceDelta,
      images: index === 0 ? gallery.slice(0, MAX_OPTION_IMAGES) : [],
      // Stock used to belong to the product, not to a size. Putting it all on the first option
      // keeps the figure the shop was already selling against: dropping it to zero would refuse
      // the next save of any available product that was written before options existed.
      quantity: index === 0 ? inStock : 0,
      // Colours and customisation used to be one product-wide choice shown for every size, so
      // every card gets its own copy and the buyer still sees them whichever variant they pick.
      // Only the first keeps the compiled ids; the copies are named after their own card.
      fields: colours.length ? [{ id: COLOUR_ID, fieldId: index === 0 ? COLOUR_ID : undefined, label: "Colour", type: "swatches", description: "", required: true, colours }] : [],
      customiseOn: custom.on,
      customizeFieldId: index === 0 && custom.on ? CUSTOMIZE_ID : undefined,
      customise: index === 0 ? custom : { ...custom, rows: custom.rows.map((row) => ({ ...row, fieldId: undefined })) },
      details: emptyOptionDetails(),
    };
    return option;
  });
}

/** Carries a saved product's description details and shipping copy into its first option card. */
export function withLegacyDetails(options: VariantOption[], source: { details: { label: string; value: string }[]; shippingNote: string; seoTitle: string; seoDescription: string; relatedSlugs: string[] }): VariantOption[] {
  if (options.length === 0) return options;
  const [first, ...rest] = options;
  return [
    {
      ...first,
      details: {
        rows: source.details,
        shippingNote: source.shippingNote,
        seoTitle: source.seoTitle,
        seoDescription: source.seoDescription,
        relatedSlugs: source.relatedSlugs.join(", "),
      },
    },
    ...rest,
  ];
}
