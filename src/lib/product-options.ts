import { slugify } from "./slug";

// The admin product page edits sizes, colours and customisation as simple rows. These helpers turn the
// rows into the product's stored fields and price rules, and back. Amounts are in kobo, as stored.
// Each helper changes only its own part of the list, so saving an untouched product changes nothing.

export type OptionCondition = { fieldId: string; operator: string; value?: string | number | boolean };
export type AdminOption = { value: string; label: string; priceDelta?: number; color?: string; image?: string; gallery?: string[] };
export type AdminField = {
  id: string;
  type: string;
  label: string;
  placeholder?: string;
  helpText?: string;
  required?: boolean;
  min?: number;
  max?: number;
  options?: AdminOption[];
  visibleWhen?: OptionCondition[];
  [key: string]: unknown;
};
export type AdminRule = { id: string; label: string; adjustmentType: string; amount: number; when: OptionCondition[] };

export type SizeRow = { value?: string; label: string; priceDelta?: number };
export type ColourRow = { value?: string; label: string; color: string; gallery: string[]; priceDelta?: number };
// `fieldId` is the id this row compiles to in the saved product. It is assigned once and then kept,
// so renaming or reordering never changes the id a cart, an order or another field already refers to.
export type CustomRow = { id: string; label: string; type: string; description: string; required: boolean; fee?: number; fieldId?: string; options: ColourRow[] };
export type Customise = { on: boolean; fee?: number; rows: CustomRow[] };

export const SIZE_ID = "size";
export const COLOUR_ID = "colour";
export const CUSTOMIZE_ID = "customize";
export const CUSTOM_FIELD_TYPES = [
  { type: "text", label: "Short text" },
  { type: "textarea", label: "Long text" },
  { type: "swatches", label: "Colour choice" },
  { type: "colourWheel", label: "Colour wheel (any colour)" },
  { type: "upload", label: "File upload" },
  { type: "toggle", label: "Yes or no switch" },
];
const usesPlaceholder = (type: string) => type === "text" || type === "textarea";

const opensFrom = (field: AdminField, id: string) => field.visibleWhen?.some(({ fieldId, operator }) => fieldId === id && operator === "truthy") ?? false;
const dependsOn = (field: AdminField, ids: Set<string>) => field.visibleWhen?.some(({ fieldId }) => ids.has(fieldId)) ?? false;

// A rule that charges when one field is on or filled in, and nothing else, belongs to that field.
export const feeRuleFor = (rules: AdminRule[], fieldId: string) =>
  rules.find(({ when }) => when.length === 1 && when[0].fieldId === fieldId && when[0].operator === "truthy");

// Fields shown only after the given ones are switched on, at any depth.
function descendants(fields: AdminField[], roots: string[]) {
  const ids = new Set(roots);
  let grew = true;
  while (grew) {
    grew = false;
    for (const field of fields) if (!ids.has(field.id) && dependsOn(field, ids)) { ids.add(field.id); grew = true; }
  }
  for (const root of roots) ids.delete(root);
  return ids;
}

function withoutIds(fields: AdminField[], rules: AdminRule[], ids: Set<string>) {
  return {
    fields: fields.filter(({ id }) => !ids.has(id)),
    rules: rules.filter(({ when }) => !when.some(({ fieldId }) => ids.has(fieldId))),
  };
}

// Keeps the values a saved option already has, because carts and orders refer to them.
function optionValues<T extends { value?: string; label: string }>(rows: T[]) {
  const used = new Set<string>();
  return rows
    .filter(({ label }) => label.trim() !== "")
    .map((row) => {
      const base = row.value || slugify(row.label) || "option";
      let value = base;
      for (let n = 2; used.has(value); n += 1) value = `${base}-${n}`;
      used.add(value);
      return { ...row, label: row.label.trim(), value };
    });
}

function place(fields: AdminField[], field: AdminField | null, id: string, at: () => number) {
  const index = fields.findIndex((item) => item.id === id);
  if (!field) return index < 0 ? fields : fields.filter((item) => item.id !== id);
  if (index >= 0) return fields.map((item) => (item.id === id ? field : item));
  const next = [...fields];
  next.splice(at(), 0, field);
  return next;
}

export function readSizes(fields: AdminField[]): SizeRow[] {
  return (fields.find(({ id }) => id === SIZE_ID)?.options ?? []).map(({ value, label, priceDelta }) => ({ value, label, priceDelta }));
}

export function withSizes(fields: AdminField[], rows: SizeRow[]): AdminField[] {
  const current = fields.find(({ id }) => id === SIZE_ID);
  const options = optionValues(rows).map(({ value, label, priceDelta }) => {
    const saved = current?.options?.find((option) => option.value === value);
    return { ...saved, value, label, priceDelta: priceDelta || undefined };
  });
  const field = options.length ? { ...(current ?? { id: SIZE_ID, type: "select", label: "Size", required: true }), options } : null;
  return place(fields, field, SIZE_ID, () => fields.findIndex(({ id }) => id === COLOUR_ID) + 1);
}

export function readColours(fields: AdminField[], id = COLOUR_ID): ColourRow[] {
  return (fields.find((field) => field.id === id)?.options ?? []).map(({ value, label, color, gallery, priceDelta }) => ({ value, label, color: color ?? "#000000", gallery: gallery ?? [], priceDelta }));
}

const colourOptions = (rows: ColourRow[], saved: AdminOption[] = []) =>
  optionValues(rows).map(({ value, label, color, gallery, priceDelta }) => {
    const before = saved.find((option) => option.value === value);
    return { ...before, value, label, color, gallery: gallery.length ? gallery : undefined, priceDelta: priceDelta || undefined };
  });

export function withColours(fields: AdminField[], rows: ColourRow[]): AdminField[] {
  const current = fields.find(({ id }) => id === COLOUR_ID);
  const options = colourOptions(rows, current?.options);
  const field = options.length ? { ...(current ?? { id: COLOUR_ID, type: "swatches", label: "Colour", required: true }), options } : null;
  return place(fields, field, COLOUR_ID, () => 0);
}

export function readCustomise(fields: AdminField[], rules: AdminRule[]): Customise {
  const on = fields.some(({ id }) => id === CUSTOMIZE_ID);
  const rows = fields
    .filter((field) => opensFrom(field, CUSTOMIZE_ID))
    .map((field) => ({
      id: field.id,
      label: field.label,
      type: field.type,
      description: (usesPlaceholder(field.type) ? field.placeholder : field.helpText) ?? "",
      required: Boolean(field.required),
      fee: feeRuleFor(rules, field.id)?.amount,
      options: field.type === "swatches" ? readColours(fields, field.id) : [],
    }));
  return { on, fee: feeRuleFor(rules, CUSTOMIZE_ID)?.amount, rows };
}

function withFee(rules: AdminRule[], fieldId: string, label: string, amount: number | undefined): AdminRule[] {
  const saved = feeRuleFor(rules, fieldId);
  if (!amount) return saved ? rules.filter((rule) => rule !== saved) : rules;
  if (saved) return rules.map((rule) => (rule === saved ? { ...rule, amount } : rule));
  return [...rules, { id: `${fieldId}-fee`, label, adjustmentType: "perUnit", amount, when: [{ fieldId, operator: "truthy" }] }];
}

export function withCustomise(fields: AdminField[], rules: AdminRule[], customise: Customise): { fields: AdminField[]; rules: AdminRule[] } {
  const children = fields.filter((field) => opensFrom(field, CUSTOMIZE_ID)).map(({ id }) => id);
  if (!customise.on) {
    return withoutIds(fields, rules, new Set([CUSTOMIZE_ID, ...children, ...descendants(fields, [CUSTOMIZE_ID])]));
  }

  // Rows removed in the editor, or left without a name, go with anything shown only under them.
  const kept = customise.rows.filter(({ label }) => label.trim() !== "");
  const dropped = children.filter((id) => !kept.some((row) => row.id === id));
  const next = withoutIds(fields, rules, new Set([...dropped, ...descendants(fields, dropped)]));

  const quantity = next.fields.findIndex(({ type }) => type === "quantity");
  next.fields = place(next.fields, next.fields.find(({ id }) => id === CUSTOMIZE_ID) ?? { id: CUSTOMIZE_ID, type: "toggle", label: "Customize?" }, CUSTOMIZE_ID, () => (quantity >= 0 ? quantity + 1 : next.fields.length));
  next.rules = withFee(next.rules, CUSTOMIZE_ID, "Customisation", customise.fee);

  for (const row of kept) {
    const saved = next.fields.find(({ id }) => id === row.id);
    const rest: Partial<AdminField> = { ...saved };
    delete rest.placeholder; delete rest.helpText; delete rest.options;
    const description = row.description.trim() || undefined;
    const field: AdminField = {
      ...rest,
      id: row.id,
      type: row.type,
      label: row.label.trim(),
      ...(usesPlaceholder(row.type) ? { placeholder: description } : { helpText: description }),
      ...(row.type === "swatches" ? { options: colourOptions(row.options, saved?.options) } : saved?.options && row.type === saved.type ? { options: saved.options } : {}),
      required: row.required || undefined,
      visibleWhen: saved?.visibleWhen ?? [{ fieldId: CUSTOMIZE_ID, operator: "truthy" }],
    };
    for (const key of Object.keys(field)) if (field[key] === undefined) delete field[key];
    // New rows go after the last field that belongs to customisation.
    const block = new Set([CUSTOMIZE_ID, ...descendants(next.fields, [CUSTOMIZE_ID])]);
    const last = next.fields.reduce((at, item, index) => (block.has(item.id) ? index : at), -1);
    next.fields = place(next.fields, field, row.id, () => last + 1);
    next.rules = withFee(next.rules, row.id, row.label.trim(), row.fee);
  }
  return next;
}

// Everything the simple editors do not cover, for the Advanced section.
export function isSimpleField(fields: AdminField[], field: AdminField) {
  return field.id === SIZE_ID || field.id === COLOUR_ID || field.id === CUSTOMIZE_ID || opensFrom(field, CUSTOMIZE_ID);
}

export function isSimpleRule(fields: AdminField[], rule: AdminRule) {
  const field = fields.find(({ id }) => id === rule.when[0]?.fieldId);
  return rule === feeRuleFor([rule], rule.when[0]?.fieldId) && Boolean(field) && (field!.id === CUSTOMIZE_ID || opensFrom(field!, CUSTOMIZE_ID));
}

export const newCustomRow = (): CustomRow => ({ id: `custom-${Math.random().toString(36).slice(2, 8)}`, label: "", type: "text", description: "", required: false, options: [] });
