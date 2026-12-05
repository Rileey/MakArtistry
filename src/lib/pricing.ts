import type {
  CartCustomization,
  Product,
  VisibilityRule,
} from "./types";
import { isProductAvailable, productAvailableQuantity } from "./inventory";
import { HEX_COLOUR, colourConfigProblem } from "./colours";
import { referenceConfigProblem } from "./reference";

function ruleMatches(rule: VisibilityRule, config: CartCustomization): boolean {
  const v = config[rule.fieldId];
  switch (rule.operator) {
    case "equals":
      return v === rule.value;
    case "notEquals":
      return v !== rule.value;
    case "includes":
      return Array.isArray(v) && v.includes(rule.value as string);
    case "greaterThan":
      return typeof v === "number" && v > (rule.value as number);
    case "truthy":
      return Boolean(v);
  }
}

export function rulesMatch(rules: VisibilityRule[] | undefined, config: CartCustomization): boolean {
  if (!rules || rules.length === 0) return true;
  return rules.every((r) => ruleMatches(r, config));
}

export interface PriceResult {
  unitPrice: number;
  quantity: number;
  subtotal: number;
  breakdown: { label: string; amount: number }[];
}

const isFilled = (value: unknown) => (typeof value === "string" ? value.trim() !== "" : Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== false);

// A switch that opens more options, like Gift Box's Customize?, only counts for price rules once one
// of those options is filled in, so turning it on alone does not change the price. A switch that opens
// nothing counts as soon as it is on.
function pricingConfig(product: Product, config: CartCustomization): CartCustomization {
  const priced = { ...config };
  for (const field of product.fields) {
    if (field.type !== "toggle" || !config[field.id]) continue;
    const opened = product.fields.filter(({ visibleWhen }) => visibleWhen?.some(({ fieldId, operator }) => fieldId === field.id && operator === "truthy"));
    if (opened.length > 0 && !opened.some(({ id }) => isFilled(config[id]))) priced[field.id] = false;
  }
  return priced;
}

export function computePrice(product: Product, config: CartCustomization): PriceResult {
  const quantity = Math.max(1, Number(config.quantity) || 1);
  const breakdown: { label: string; amount: number }[] = [];
  let unit = product.price ?? 0;
  breakdown.push({ label: product.title, amount: unit });

  // Option-level price deltas (select / segmented)
  for (const field of product.fields) {
    if (!rulesMatch(field.visibleWhen, config)) continue;
    const selected = config[field.id];
    const opt = field.options?.find((o) => o.value === selected);
    if (opt?.priceDelta) {
      unit += opt.priceDelta;
      breakdown.push({ label: opt.label, amount: opt.priceDelta });
    }
  }

  let fixed = 0;
  const priced = pricingConfig(product, config);
  for (const rule of product.pricingRules) {
    if (!rulesMatch(rule.when, priced)) continue;
    if (rule.adjustmentType === "perUnit") {
      unit += rule.amount;
      breakdown.push({ label: rule.label, amount: rule.amount });
    } else {
      fixed += rule.amount;
      breakdown.push({ label: `${rule.label} (one-off)`, amount: rule.amount });
    }
  }

  const subtotal = unit * quantity + fixed;
  return { unitPrice: unit, quantity, subtotal, breakdown };
}

export interface ValidationIssue {
  fieldId: string;
  message: string;
}

export function validateConfiguration(
  product: Product,
  config: CartCustomization
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const requestedQuantity = Math.max(1, Number(config.quantity) || 1);
  const availableQuantity = productAvailableQuantity(product);
  if (!isProductAvailable(product)) {
    issues.push({ fieldId: "quantity", message: "This product is currently unavailable" });
  } else if (availableQuantity !== null && requestedQuantity > availableQuantity) {
    issues.push({ fieldId: "quantity", message: `Only ${availableQuantity} currently available` });
  }
  for (const field of product.fields) {
    if (!rulesMatch(field.visibleWhen, config)) continue;
    const value = config[field.id];

    if (field.required && (value === undefined || value === "" || value === null || (field.type === "toggle" && value !== true))) {
      issues.push({ fieldId: field.id, message: `Please select ${field.label.toLowerCase()}` });
      continue;
    }
    if (field.type === "multiSelectImages" && field.minSelections) {
      const count = Array.isArray(value) ? value.length : 0;
      if (count < field.minSelections) {
        issues.push({
          fieldId: field.id,
          message: `Select at least ${field.minSelections} games (${field.minSelections - count} left)`,
        });
      }
    }
    if (field.type === "quantity") {
      const q = Number(value) || 0;
      if (field.min && q < field.min)
        issues.push({ fieldId: field.id, message: `Minimum quantity is ${field.min}` });
      if (field.max && q > field.max)
        issues.push({ fieldId: field.id, message: `Maximum quantity is ${field.max}` });
    }
    if (
      (field.type === "select" || field.type === "segmented" || field.type === "swatches" || field.type === "imageChoice") &&
      value !== undefined &&
      value !== "" &&
      field.options &&
      !field.options.some((o) => o.value === value)
    ) {
      issues.push({ fieldId: field.id, message: `Invalid option for ${field.label}` });
    }
    // A colour wheel takes any colour, so the only thing to check is that what came back really is
    // one. This runs on the server as well as in the page, so nothing else can be posted in its place.
    if (field.type === "colourWheel" && value !== undefined && value !== "" && !(typeof value === "string" && HEX_COLOUR.test(value))) {
      issues.push({ fieldId: field.id, message: `Choose a colour for ${field.label.toLowerCase()}` });
    }
  }
  const referenceProblem = referenceConfigProblem(config);
  if (referenceProblem) issues.push({ fieldId: "references", message: referenceProblem });
  const colourProblem = colourConfigProblem(config.color);
  if (colourProblem) issues.push({ fieldId: "color", message: colourProblem });
  return issues;
}
