import { z } from "zod";

export const CUSTOM_PRODUCTS = ["Boxes & Packaging", "Cards & Prints", "Journals", "Digital Design", "Illustrations", "Something else"] as const;
export const DESIGN_OPTIONS = ["Yes, ready to print", "Yes, but needs refining", "No, I need a design"] as const;
export const QUANTITY_OPTIONS = ["1 – 10", "11 – 50", "51 – 100", "101 – 500", "500+"] as const;
export const VARIES = "Varies by product";

export const isWebLink = (value: string) => /^https?:\/\/[^\s/$.?#][^\s]*$/i.test(value.trim());

const optionalText = (max: number) => z.string().trim().max(max).optional().transform((value) => value || undefined);

export const briefItemSchema = z
  .object({
    product: z.enum(CUSTOM_PRODUCTS),
    hasDesign: z.enum(DESIGN_OPTIONS),
    quantityRange: z.enum(QUANTITY_OPTIONS),
    referenceFile: z.string().regex(/^upload:[a-z0-9]+\|/).max(400).optional(),
    referenceLink: optionalText(500).refine((value) => !value || isWebLink(value), "Links start with http:// or https://."),
    notes: optionalText(2000),
  })
  .refine((item) => !(item.referenceFile && item.referenceLink), "Add a file or a link, not both.");

export const briefItemsSchema = z
  .array(briefItemSchema)
  .min(1)
  .max(CUSTOM_PRODUCTS.length)
  .refine((items) => new Set(items.map(({ product }) => product)).size === items.length, "Each product can only appear once.");

export type BriefItem = z.infer<typeof briefItemSchema>;

// The list of requests shows one design and one quantity, so several different answers read as one phrase.
export function summarizeBrief(items: { hasDesign: string; quantityRange: string }[]) {
  const same = (values: string[]) => (new Set(values).size === 1 ? values[0] : VARIES);
  return { hasDesign: same(items.map(({ hasDesign }) => hasDesign)), quantityRange: same(items.map(({ quantityRange }) => quantityRange)) };
}

// Stored briefs come back as plain JSON, so anything that no longer fits the shape is skipped.
export function readBrief(value: unknown): BriefItem[] {
  const parsed = briefItemsSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}
