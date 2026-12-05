import { z } from "zod";
import { tagIdSchema } from "@/lib/tag-id";
import { MAX_OPTIONS, MAX_OPTION_FIELDS, MAX_OPTION_IMAGES, type ProductDraft } from "@/lib/product-variants";

// What the admin product form posts: one product, and the variant cards a buyer picks between.
// The authored cards are the source of truth; the server compiles them into storefront fields, so
// nothing here is trusted as a field definition.

const colourRowSchema = z.object({
  value: z.string().trim().max(100).optional(),
  label: z.string().trim().max(150),
  color: z.string().trim().max(30),
  gallery: z.array(z.string().trim().min(1).max(500)).max(8),
  priceDelta: z.number().int().min(0).max(100_000_000).optional(),
});

const fieldRowSchema = z.object({
  id: z.string().trim().min(1).max(60),
  fieldId: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/).max(80).optional(),
  label: z.string().trim().max(150),
  type: z.string().trim().min(1).max(40),
  description: z.string().trim().max(300),
  required: z.boolean(),
  fee: z.number().int().min(0).max(100_000_000).optional(),
  colours: z.array(colourRowSchema).max(40).default([]),
});

// Customise rows keep the older `options` key for their colours, which is what the editor stores.
const customRowSchema = fieldRowSchema.omit({ colours: true }).extend({
  options: z.array(colourRowSchema).max(40).default([]),
});

const optionDetailsSchema = z.object({
  rows: z.array(z.object({ label: z.string().trim().max(100), value: z.string().trim().max(500) })).max(30),
  shippingNote: z.string().trim().max(2000),
  seoTitle: z.string().trim().max(160),
  seoDescription: z.string().trim().max(320),
  relatedSlugs: z.string().max(3000),
});

const optionSchema = z.object({
  id: z.string().trim().min(1).max(60),
  value: z.string().trim().max(100).optional(),
  customizeFieldId: z.string().trim().regex(/^[a-zA-Z][a-zA-Z0-9_-]*$/).max(80).optional(),
  name: z.string().trim().max(150),
  size: z.string().trim().max(150),
  priceDelta: z.number().int().min(0).max(100_000_000).optional(),
  images: z.array(z.string().trim().min(1).max(500)).max(MAX_OPTION_IMAGES),
  quantity: z.number().int().min(0).max(1_000_000),
  fields: z.array(fieldRowSchema).max(MAX_OPTION_FIELDS),
  isDefault: z.boolean().optional(),
  customiseOn: z.boolean(),
  customise: z.object({
    on: z.boolean(),
    fee: z.number().int().min(0).max(100_000_000).optional(),
    rows: z.array(customRowSchema).max(MAX_OPTION_FIELDS),
  }),
  details: optionDetailsSchema,
});

export const productDraftSchema = z.object({
  id: z.string().cuid().optional().or(z.literal("")),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160),
  subtitle: z.string().trim().max(200),
  description: z.string().trim().max(10000),
  categoryId: z.union([z.string().cuid(), z.literal("__new__")]),
  basePriceNaira: z.string().trim().max(12),
  quoteOnly: z.boolean(),
  layout: z.enum(["simple", "options-panel", "wizard", "illustration"]),
  badge: z.enum(["custom"]).optional().or(z.literal("")),
  isAvailable: z.boolean(),
  tagIds: z.array(tagIdSchema).max(50),
  options: z.array(optionSchema).min(1).max(MAX_OPTIONS),
});

export type ParsedProduct = z.infer<typeof productDraftSchema>;

/** The parsed payload in the shape the compiler expects. */
export const asDraft = (variant: ParsedProduct): ProductDraft => ({
  ...variant,
  id: variant.id ?? "",
  badge: variant.badge ?? "",
  options: variant.options.map((option) => ({
    ...option,
    customise: { ...option.customise, rows: option.customise.rows.map((row) => ({ ...row, options: row.options })) },
  })),
});
