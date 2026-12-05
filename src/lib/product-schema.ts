import { FormError } from "@/lib/form-error";
import { z } from "zod";

const visibilityRuleSchema = z.object({
  fieldId: z.string().trim().min(1).max(80),
  operator: z.enum(["equals", "notEquals", "includes", "greaterThan", "truthy"]),
  value: z.union([z.string(), z.number(), z.boolean()]).optional(),
});

const optionSchema = z.object({
  value: z.string().trim().min(1).max(100),
  label: z.string().trim().min(1).max(150),
  priceDelta: z.number().int().min(0).optional(),
  color: z.string().trim().max(30).optional(),
  image: z.string().trim().max(500).optional(),
  gallery: z.array(z.string().trim().min(1).max(500)).max(8).optional(),
});

const productFieldSchema = z.object({
  id: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/).max(80),
  type: z.enum(["select", "segmented", "swatches", "quantity", "toggle", "text", "textarea", "upload", "multiSelectImages", "colourWheel", "imageChoice", "modalFlow"]),
  label: z.string().trim().min(1).max(150),
  placeholder: z.string().trim().max(250).optional(),
  options: z.array(optionSchema).optional(),
  min: z.number().int().min(0).optional(),
  max: z.number().int().positive().optional(),
  minSelections: z.number().int().min(0).optional(),
  maxSelections: z.number().int().positive().optional(),
  required: z.boolean().optional(),
  visibleWhen: z.array(visibilityRuleSchema).optional(),
  helpText: z.string().trim().max(300).optional(),
  /** What the page opens on, so a buyer sees a real choice instead of "Select Option". */
  defaultValue: z.string().trim().max(100).optional(),
});

const pricingRuleSchema = z.object({
  id: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/).max(80),
  when: z.array(visibilityRuleSchema).min(1),
  adjustmentType: z.enum(["fixed", "perUnit"]),
  amount: z.number().int().min(0),
  label: z.string().trim().min(1).max(150),
});

export function validateProductConfiguration(fieldsInput: unknown, rulesInput: unknown) {
  const fields = z.array(productFieldSchema).max(80).parse(fieldsInput);
  const pricingRules = z.array(pricingRuleSchema).max(100).parse(rulesInput);
  const ids = fields.map(({ id }) => id);
  if (new Set(ids).size !== ids.length) throw new FormError("Every product field ID must be unique.");
  const knownIds = new Set(ids);
  for (const field of fields) {
    if (field.min !== undefined && field.max !== undefined && field.min > field.max) throw new FormError(`${field.label} has an impossible minimum/maximum.`);
    for (const condition of field.visibleWhen ?? []) if (!knownIds.has(condition.fieldId)) throw new FormError(`${field.label} references an unknown field.`);
    if (field.options && new Set(field.options.map(({ value }) => value)).size !== field.options.length) throw new FormError(`${field.label} contains duplicate option values.`);
    // A default nothing can be chosen from would leave the page showing a value with no option.
    if (field.defaultValue !== undefined && !field.options?.some(({ value }) => value === field.defaultValue)) throw new FormError(`${field.label} has a default that is not one of its choices.`);
  }
  for (const rule of pricingRules) for (const condition of rule.when) if (!knownIds.has(condition.fieldId)) throw new FormError(`${rule.label} references an unknown field.`);

  const graph = new Map(fields.map((field) => [field.id, (field.visibleWhen ?? []).map(({ fieldId }) => fieldId)]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(id: string) {
    if (visiting.has(id)) throw new FormError("Product visibility rules contain a cycle.");
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of graph.get(id) ?? []) visit(dependency);
    visiting.delete(id);
    visited.add(id);
  }
  for (const id of ids) visit(id);
  return { fields, pricingRules };
}
