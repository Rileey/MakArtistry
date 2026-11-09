"use client";

import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import type { FormResult } from "@/lib/admin/form-action";
import { FormActionBar, adminButtonClass, adminCheckRowClass, adminDangerButtonClass, adminHintClass, adminInputClass, adminLabelClass, adminPanelClass, adminPanelTitleClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { ImagePicker, type PickerMedia } from "@/components/admin/ImagePicker";
import { slugify } from "@/lib/slug";

type BuilderOption = {
  value: string;
  label: string;
  priceDelta?: number;
  color?: string;
  gallery?: string[];
};
type BuilderField = {
  id: string;
  type: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  min?: number;
  max?: number;
  options?: BuilderOption[];
  visibleWhen?: { fieldId: string; operator: string; value?: string }[];
};
type BuilderRule = {
  id: string;
  label: string;
  adjustmentType: string;
  amount: number;
  when: { fieldId: string; operator: string; value?: string }[];
};
type DescriptionDetail = { label: string; value: string };
type Category = { id: string; name: string };
type InitialProduct = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  basePriceKobo: number | null;
  quoteOnly: boolean;
  layout: string;
  badge: string | null;
  isAvailable: boolean;
  availableQuantity: number;
  isListed?: boolean;
  shippingNote: string;
  seoTitle: string | null;
  seoDescription: string | null;
  categoryId: string;
  status: string;
  fields: unknown;
  pricingRules: unknown;
  details: unknown;
  relatedSlugs: unknown;
  images: { mediaId: string }[];
  tags?: { id: string }[];
}

export type TagOption = { id: string; name: string; kind: "EVENT" | "COLLECTION"; status: string };;

const PRESET_FIELD_IDS = new Set(["size", "customize", "buyerName", "ribbonColor"]);
const DESCRIPTION_DETAILS = [
  { label: "Material", placeholder: "Rigid art board, 600 gsm" },
  { label: "Finish", placeholder: "Soft-touch matte lamination" },
  { label: "Production Time", placeholder: "3 – 5 working days" },
  { label: "Care", placeholder: "Keep away from moisture" },
];
const RIBBON_OPTIONS: BuilderOption[] = [
  { value: "black", label: "Black", color: "rgb(34, 33, 33)" },
  { value: "pink", label: "Pink", color: "rgb(165, 102, 139)" },
  { value: "gold", label: "Gold", color: "rgb(201, 162, 39)" },
  { value: "peach", label: "Peach", color: "rgb(243, 217, 209)" },
];

const emptyField = (): BuilderField => ({
  id: `field-${crypto.randomUUID().slice(0, 8)}`,
  type: "text",
  label: "",
  required: false,
});
const emptyRule = (): BuilderRule => ({
  id: `rule-${crypto.randomUUID().slice(0, 8)}`,
  label: "",
  adjustmentType: "fixed",
  amount: 0,
  when: [{ fieldId: "", operator: "equals", value: "" }],
});

function initialDetails(input: unknown): DescriptionDetail[] {
  const saved = Array.isArray(input)
    ? input.filter(
        (detail): detail is DescriptionDetail =>
          Boolean(detail) &&
          typeof detail === "object" &&
          typeof detail.label === "string" &&
          typeof detail.value === "string",
      )
    : [];
  // Saved rows keep their order. Presets not filled in yet are offered after them.
  const savedLabels = new Set(saved.map(({ label }) => label.toLowerCase()));
  const missingPresets = DESCRIPTION_DETAILS.filter(({ label }) => !savedLabels.has(label.toLowerCase())).map(({ label }) => ({ label, value: "" }));
  return [...saved, ...missingPresets];
}

function parseSizeOptions(value: string): BuilderOption[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, price] = line.split("|").map((part) => part.trim());
      return {
        value: slugify(label),
        label,
        priceDelta: price ? Math.round(Number(price) * 100) : undefined,
      };
    });
}

export function ProductForm({
  action,
  categories,
  tags = [],
  media,
  product,
  canPublish,
  canArchive,
  canManageCategories,
}: {
  action: (formData: FormData) => Promise<FormResult>;
  categories: Category[];
  tags?: TagOption[];
  media: PickerMedia[];
  product?: InitialProduct;
  canPublish: boolean;
  canArchive: boolean;
  canManageCategories: boolean;
}) {
  const initialFields = Array.isArray(product?.fields) ? (product.fields as BuilderField[]) : [];
  const [fields, setFields] = useState<BuilderField[]>(initialFields);
  const [rules, setRules] = useState<BuilderRule[]>(
    Array.isArray(product?.pricingRules) ? (product.pricingRules as BuilderRule[]) : [],
  );
  const [details, setDetails] = useState<DescriptionDetail[]>(initialDetails(product?.details));
  const [title, setTitle] = useState(product?.title ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(product?.slug));
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? (canManageCategories ? "__new__" : ""),
  );
  const [newCategoryName, setNewCategoryName] = useState("");
  const initialSize = initialFields.find(({ id }) => id === "size");
  const [sizeText, setSizeText] = useState(
    (initialSize?.options ?? [])
      .map((option) =>
        `${option.label}${option.priceDelta ? ` | ${option.priceDelta / 100}` : ""}`,
      )
      .join("\n"),
  );
  const suggestedSlug = useMemo(() => slugify(title), [title]);
  // The picker submits in display order, so chosen images lead in their gallery order.
  const selectedImages = product?.images.map(({ mediaId }) => mediaId) ?? [];
  const galleryMedia = [
    ...selectedImages.flatMap((id) => media.filter((asset) => asset.id === id)),
    ...media.filter((asset) => !selectedImages.includes(asset.id)),
  ];

  const updateField = (index: number, patch: Partial<BuilderField>) =>
    setFields((current) =>
      current.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, ...patch } : field,
      ),
    );
  const updateRule = (index: number, patch: Partial<BuilderRule>) =>
    setRules((current) =>
      current.map((rule, ruleIndex) =>
        ruleIndex === index ? { ...rule, ...patch } : rule,
      ),
    );

  function updateSizes(value: string) {
    setSizeText(value);
    const options = parseSizeOptions(value);
    setFields((current) => {
      const withoutSize = current.filter(({ id }) => id !== "size");
      return options.length
        ? [
            {
              id: "size",
              type: "select",
              label: "Size",
              required: true,
              options,
            },
            ...withoutSize,
          ]
        : withoutSize;
    });
  }

  function toggleCustomization(kind: "buyerName" | "ribbonColor", enabled: boolean) {
    setFields((current) => {
      let next = current.filter(({ id }) => id !== kind);
      if (enabled) {
        next.push(
          kind === "buyerName"
            ? {
                id: "buyerName",
                type: "text",
                label: "Buyer’s name",
                placeholder: "Enter the name to personalise this item",
                visibleWhen: [{ fieldId: "customize", operator: "truthy" }],
              }
            : {
                id: "ribbonColor",
                type: "swatches",
                label: "Ribbon colour",
                required: true,
                options: RIBBON_OPTIONS,
                visibleWhen: [{ fieldId: "customize", operator: "truthy" }],
              },
        );
      }
      const hasCustomization = next.some(
        ({ id }) => id === "buyerName" || id === "ribbonColor",
      );
      next = next.filter(({ id }) => id !== "customize");
      return hasCustomization
        ? [{ id: "customize", type: "toggle", label: "Customize?" }, ...next]
        : next;
    });
  }

  return (
    <AdminForm action={action} className="space-y-6">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="fieldsJson" value={JSON.stringify(fields)} />
      <input type="hidden" name="pricingRulesJson" value={JSON.stringify(rules)} />
      <input type="hidden" name="detailsJson" value={JSON.stringify(details)} />

      <section className={`${adminPanelClass} p-5`}>
        <h2 className={adminPanelTitleClass}>Product information</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={adminLabelClass}>
            Title
            <input
              name="title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (!slugEdited) setSlug(slugify(event.target.value));
              }}
              required
              className={`mt-1.5 ${adminInputClass}`}
            />
          </label>
          <label className={adminLabelClass}>
            Slug
            <input
              name="slug"
              value={slug}
              onChange={(event) => {
                setSlug(event.target.value);
                setSlugEdited(true);
              }}
              placeholder={suggestedSlug}
              required
              className={`mt-1.5 ${adminInputClass}`}
            />
          </label>
          <label className={adminLabelClass}>
            Subtitle
            <input
              name="subtitle"
              defaultValue={product?.subtitle}
              required
              className={`mt-1.5 ${adminInputClass}`}
            />
          </label>
          <label className={adminLabelClass}>
            Category
            <select
              name="categoryId"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              required
              className={`mt-1.5 ${adminInputClass}`}
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
              {canManageCategories && <option value="__new__">+ Add a new category</option>}
            </select>
          </label>
          {categoryId === "__new__" && (
            <div className="grid gap-4 rounded-lg border border-mauve/30 bg-mauve-pale/30 p-4 sm:col-span-2 sm:grid-cols-3">
              <label className={adminLabelClass}>
                New category name
                <input
                  name="newCategoryName"
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  required
                  className={`mt-1.5 ${adminInputClass}`}
                />
              </label>
              <label className={adminLabelClass}>
                Category slug
                <input
                  name="newCategorySlug"
                  placeholder={slugify(newCategoryName)}
                  className={`mt-1.5 ${adminInputClass}`}
                />
              </label>
              <label className={adminLabelClass}>
                Card style
                <select name="newCategoryVariant" className={`mt-1.5 ${adminInputClass}`}>
                  <option value="editorial">Editorial</option>
                  <option value="commerce">Commerce</option>
                </select>
              </label>
            </div>
          )}
          <label className={adminLabelClass}>
            Base price (₦)
            <input
              name="basePriceNaira"
              type="number"
              min="0"
              step="1"
              defaultValue={
                product?.basePriceKobo == null ? "" : product.basePriceKobo / 100
              }
              className={`mt-1.5 ${adminInputClass}`}
            />
          </label>
          <label className={adminLabelClass}>
            Layout
            <select
              name="layout"
              defaultValue={product?.layout ?? "simple"}
              className={`mt-1.5 ${adminInputClass}`}
            >
              <option value="simple">General</option>
              <option value="options-panel">Game Set</option>
              <option value="wizard">Digital Product</option>
              <option value="illustration">Digital Illustration</option>
            </select>
          </label>
          <label className={adminLabelClass}>
            Badge
            <select
              name="badge"
              defaultValue={product?.badge === "custom" ? "custom" : ""}
              className={`mt-1.5 ${adminInputClass}`}
            >
              <option value="">None</option>
              <option value="custom">Custom</option>
            </select>
          </label>
          <label className={`${adminCheckRowClass} items-center self-end`}>
            <input name="quoteOnly" type="checkbox" defaultChecked={product?.quoteOnly} />
            Quote-only product
          </label>
        </div>
        <label className={`mt-4 ${adminLabelClass}`}>
          Description
          <textarea
            name="description"
            defaultValue={product?.description}
            rows={5}
            required
            className={`mt-1.5 ${adminInputClass}`}
          />
        </label>

        <div className="mt-5 rounded-lg border border-line p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-medium">Description details</h3>
              <p className="text-xs text-ink-soft">
                Optional structured details displayed beneath the description.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDetails((current) => [...current, { label: "", value: "" }])}
              className={adminSecondaryButtonClass}
            >
              Add detail
            </button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {details.map((detail, index) => {
              const preset = DESCRIPTION_DETAILS.find(({ label }) => label === detail.label);
              return (
                <div key={`${detail.label}-${index}`} className="rounded-lg border border-line p-3">
                  <label className={adminLabelClass}>
                    Detail name
                    <input
                      value={detail.label}
                      onChange={(event) =>
                        setDetails((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, label: event.target.value } : item,
                          ),
                        )
                      }
                      className={`mt-1.5 ${adminInputClass}`}
                    />
                  </label>
                  <label className={`mt-2 ${adminLabelClass}`}>
                    Detail value <span className="font-normal text-ink-soft">(optional)</span>
                    <input
                      value={detail.value}
                      placeholder={preset?.placeholder}
                      onChange={(event) =>
                        setDetails((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, value: event.target.value } : item,
                          ),
                        )
                      }
                      className={`mt-1.5 ${adminInputClass}`}
                    />
                  </label>
                  {!preset && (
                    <button
                      type="button"
                      onClick={() =>
                        setDetails((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      className="mt-2 text-xs text-red-700 underline"
                    >
                      Remove detail
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <label className={`mt-4 ${adminLabelClass}`}>
          Shipping note
          <textarea
            name="shippingNote"
            defaultValue={product?.shippingNote}
            rows={3}
            required
            className={`mt-1.5 ${adminInputClass}`}
          />
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={adminLabelClass}>
            SEO title
            <input
              name="seoTitle"
              defaultValue={product?.seoTitle ?? ""}
              className={`mt-1.5 ${adminInputClass}`}
            />
          </label>
          <label className={adminLabelClass}>
            SEO description
            <input
              name="seoDescription"
              defaultValue={product?.seoDescription ?? ""}
              className={`mt-1.5 ${adminInputClass}`}
            />
          </label>
        </div>
        <label className={`mt-4 ${adminLabelClass}`}>
          Related product slugs <span className="font-normal text-ink-soft">(comma separated)</span>
          <input
            name="relatedSlugs"
            defaultValue={
              Array.isArray(product?.relatedSlugs) ? product.relatedSlugs.join(", ") : ""
            }
            className={`mt-1.5 ${adminInputClass}`}
          />
        </label>
      </section>

      <section className={`${adminPanelClass} p-5`}>
        <h2 className={adminPanelTitleClass}>Gallery</h2>
        <p className="mb-4 mt-0.5 text-xs text-ink-soft">
          Choose product images from the media library. Chosen images stay in their current order.
        </p>
        <ImagePicker name="imageIds" label="Gallery images" media={galleryMedia} selected={selectedImages} multiple />
      </section>

      <section className={`${adminPanelClass} p-5`}>
        <h2 className={adminPanelTitleClass}>Options, customization and stock</h2>
        <p className="mt-1 text-xs text-ink-soft">
          These controls create the buyer-facing size and personalization fields automatically.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={adminLabelClass}>
            Availability
            <select
              name="availability"
              defaultValue={product?.isAvailable === false ? "UNAVAILABLE" : "AVAILABLE"}
              className={`mt-1.5 ${adminInputClass}`}
            >
              <option value="AVAILABLE">Available for sale</option>
              <option value="UNAVAILABLE">Unavailable</option>
            </select>
          </label>
          <label className={adminLabelClass}>
            Available quantity
            <input
              name="availableQuantity"
              type="number"
              min="0"
              step="1"
              defaultValue={product?.availableQuantity ?? 0}
              required
              className={`mt-1.5 ${adminInputClass}`}
            />
            <span className={adminHintClass}>Enter 1000000 to sell without counting stock.</span>
          </label>
          <label className={`${adminCheckRowClass} items-center sm:col-span-2`}>
            <input name="isListed" type="checkbox" defaultChecked={product?.isListed ?? true} />
            Show in the shop listing. Unticked products stay reachable by direct link.
          </label>
        </div>
        {(["EVENT", "COLLECTION"] as const).map((kind) => {
          const options = tags.filter((tag) => tag.kind === kind);
          if (options.length === 0) return null;
          return (
            <fieldset key={kind} className="mt-4">
              <legend className={adminLabelClass}>{kind === "EVENT" ? "Events" : "Collections"} <span className="font-normal text-ink-soft">(optional)</span></legend>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                {options.map((tag) => (
                  <label key={tag.id} className={`${adminCheckRowClass} items-center`}>
                    <input type="checkbox" name="tagIds" value={tag.id} defaultChecked={product?.tags?.some(({ id }) => id === tag.id)} />
                    {tag.name}{tag.status === "ARCHIVED" && <span className="text-xs text-ink-soft">(archived)</span>}
                  </label>
                ))}
              </div>
              <span className={adminHintClass}>{kind === "EVENT" ? "Shows the product on these event pages, even when it is left out of the shop listing." : "Shows the product in these collections, even when it is left out of the shop listing."}</span>
            </fieldset>
          );
        })}
        <label className={`mt-4 ${adminLabelClass}`}>
          Available sizes <span className="font-normal text-ink-soft">(optional, one per line)</span>
          <textarea
            value={sizeText}
            onChange={(event) => updateSizes(event.target.value)}
            placeholder={"Small (15 × 15 cm)\nMedium (25 × 25 cm) | 1500\nLarge (35 × 35 cm) | 3000"}
            rows={4}
            className={`mt-1.5 ${adminInputClass}`}
          />
          <span className={adminHintClass}>
            Add an optional price adjustment after “|”. Buyers will receive a Size selector.
          </span>
        </label>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className={adminCheckRowClass}>
            <input
              type="checkbox"
              checked={fields.some(({ id }) => id === "buyerName")}
              onChange={(event) => toggleCustomization("buyerName", event.target.checked)}
            />
            <span>
              <span className="block font-medium">Offer buyer-name personalization</span>
              <span className="mt-1 block text-xs text-ink-soft">
                Shows an optional name field after the buyer enables customization.
              </span>
            </span>
          </label>
          <label className={adminCheckRowClass}>
            <input
              type="checkbox"
              checked={fields.some(({ id }) => id === "ribbonColor")}
              onChange={(event) => toggleCustomization("ribbonColor", event.target.checked)}
            />
            <span>
              <span className="block font-medium">Offer ribbon colour choices</span>
              <span className="mt-2 flex gap-2" aria-label="Black, pink, gold and peach">
                {RIBBON_OPTIONS.map((option) => (
                  <span
                    key={option.value}
                    title={option.label}
                    className="size-5 rounded-full border border-line-strong"
                    style={{ backgroundColor: option.color }}
                  />
                ))}
              </span>
            </span>
          </label>
        </div>
      </section>

      <details className={`admin-disclosure ${adminPanelClass}`} open={initialFields.some(({ id }) => !PRESET_FIELD_IDS.has(id))}>
        <summary className="flex items-center justify-between gap-3 px-5 py-4">
          <span>
            <span className={`block ${adminPanelTitleClass}`}>Advanced configurator fields</span>
            <span className="text-xs text-ink-soft">Other buyer-facing fields and conditional visibility.</span>
          </span>
          <ChevronDown className="admin-chevron size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        </summary>
        <div className="border-t border-line p-5">
          <button type="button" onClick={() => setFields((current) => [...current, emptyField()])} className={adminSecondaryButtonClass}>
            Add field
          </button>
        <div className="mt-4 space-y-4">
          {fields.map((field, index) => {
            if (PRESET_FIELD_IDS.has(field.id)) return null;
            const condition = field.visibleWhen?.[0];
            const optionText = (field.options ?? [])
              .map(
                (option) =>
                  `${option.value} | ${option.label} | ${(option.priceDelta ?? 0) / 100} | ${option.color ?? ""} | ${(option.gallery ?? []).join(" ")}`,
              )
              .join("\n");
            return (
              <div key={`${field.id}-${index}`} className="rounded-lg border border-line p-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className={adminLabelClass}>
                    Field ID
                    <input
                      value={field.id}
                      onChange={(event) => updateField(index, { id: event.target.value })}
                      className={`mt-1.5 ${adminInputClass}`}
                    />
                  </label>
                  <label className={adminLabelClass}>
                    Label
                    <input
                      value={field.label}
                      onChange={(event) => updateField(index, { label: event.target.value })}
                      className={`mt-1.5 ${adminInputClass}`}
                    />
                  </label>
                  <label className={adminLabelClass}>
                    Type
                    <select
                      value={field.type}
                      onChange={(event) => updateField(index, { type: event.target.value })}
                      className={`mt-1.5 ${adminInputClass}`}
                    >
                      {["select", "segmented", "swatches", "quantity", "toggle", "text", "textarea", "upload", "multiSelectImages", "imageChoice", "modalFlow"].map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      onChange={(event) => updateField(index, { required: event.target.checked })}
                    />
                    Required
                  </label>
                  <label className={adminLabelClass}>
                    Minimum
                    <input
                      type="number"
                      value={field.min ?? ""}
                      onChange={(event) =>
                        updateField(index, {
                          min: event.target.value ? Number(event.target.value) : undefined,
                        })
                      }
                      className={`mt-1.5 ${adminInputClass}`}
                    />
                  </label>
                  <label className={adminLabelClass}>
                    Maximum
                    <input
                      type="number"
                      value={field.max ?? ""}
                      onChange={(event) =>
                        updateField(index, {
                          max: event.target.value ? Number(event.target.value) : undefined,
                        })
                      }
                      className={`mt-1.5 ${adminInputClass}`}
                    />
                  </label>
                </div>
                <label className={`mt-3 ${adminLabelClass}`}>
                  Options
                  <span className="font-normal text-ink-soft">
                    {" "}(one “value | label | price ₦ | CSS colour | image links separated by spaces” per line)
                  </span>
                  <textarea
                    defaultValue={optionText}
                    onBlur={(event) =>
                      updateField(index, {
                        options: event.target.value
                          .split("\n")
                          .map((line) => line.trim())
                          .filter(Boolean)
                          .map((line) => {
                            const [value, label, price, color, gallery] = line
                              .split("|")
                              .map((part) => part.trim());
                            return {
                              value,
                              label,
                              priceDelta: price ? Math.round(Number(price) * 100) : undefined,
                              color: color || undefined,
                              gallery: gallery ? gallery.split(/\s+/) : undefined,
                            };
                          }),
                      })
                    }
                    rows={3}
                    className={`mt-1.5 ${adminInputClass}`}
                  />
                </label>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <label className={adminLabelClass}>
                    Visible when field
                    <select
                      value={condition?.fieldId ?? ""}
                      onChange={(event) =>
                        updateField(index, {
                          visibleWhen: event.target.value
                            ? [
                                {
                                  fieldId: event.target.value,
                                  operator: condition?.operator ?? "equals",
                                  value: condition?.value ?? "",
                                },
                              ]
                            : undefined,
                        })
                      }
                      className={`mt-1.5 ${adminInputClass}`}
                    >
                      <option value="">Always visible</option>
                      {fields
                        .filter((_, fieldIndex) => fieldIndex !== index)
                        .map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>
                            {candidate.id}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className={adminLabelClass}>
                    Condition
                    <select
                      value={condition?.operator ?? "equals"}
                      onChange={(event) =>
                        updateField(index, {
                          visibleWhen: condition
                            ? [{ ...condition, operator: event.target.value }]
                            : undefined,
                        })
                      }
                      className={`mt-1.5 ${adminInputClass}`}
                    >
                      {["equals", "notEquals", "includes", "greaterThan", "truthy"].map(
                        (operator) => (
                          <option key={operator}>{operator}</option>
                        ),
                      )}
                    </select>
                  </label>
                  <label className={adminLabelClass}>
                    Value
                    <input
                      value={condition?.value ?? ""}
                      onChange={(event) =>
                        updateField(index, {
                          visibleWhen: condition
                            ? [{ ...condition, value: event.target.value }]
                            : undefined,
                        })
                      }
                      disabled={!condition || condition.operator === "truthy"}
                      className={`mt-1.5 ${adminInputClass}`}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFields((current) =>
                      current.filter((_, fieldIndex) => fieldIndex !== index),
                    )
                  }
                  className="mt-3 text-xs text-red-700 underline"
                >
                  Remove field
                </button>
              </div>
            );
          })}
          {!fields.some(({ id }) => !PRESET_FIELD_IDS.has(id)) && (
            <p className="text-sm text-ink-soft">No additional configurator fields.</p>
          )}
        </div>
        </div>
      </details>

      <details className={`admin-disclosure ${adminPanelClass}`} open={rules.length > 0}>
        <summary className="flex items-center justify-between gap-3 px-5 py-4">
          <span>
            <span className={`block ${adminPanelTitleClass}`}>Pricing rules</span>
            <span className="text-xs text-ink-soft">The server validates and computes every adjustment.</span>
          </span>
          <ChevronDown className="admin-chevron size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        </summary>
        <div className="border-t border-line p-5">
          <button type="button" onClick={() => setRules((current) => [...current, emptyRule()])} className={adminSecondaryButtonClass}>
            Add rule
          </button>
        <div className="mt-4 space-y-4">
          {rules.map((rule, index) => {
            const condition = rule.when[0];
            return (
              <div
                key={`${rule.id}-${index}`}
                className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-3"
              >
                <label className={adminLabelClass}>
                  Rule ID
                  <input
                    value={rule.id}
                    onChange={(event) => updateRule(index, { id: event.target.value })}
                    className={`mt-1.5 ${adminInputClass}`}
                  />
                </label>
                <label className={adminLabelClass}>
                  Label
                  <input
                    value={rule.label}
                    onChange={(event) => updateRule(index, { label: event.target.value })}
                    className={`mt-1.5 ${adminInputClass}`}
                  />
                </label>
                <label className={adminLabelClass}>
                  Adjustment
                  <select
                    value={rule.adjustmentType}
                    onChange={(event) =>
                      updateRule(index, { adjustmentType: event.target.value })
                    }
                    className={`mt-1.5 ${adminInputClass}`}
                  >
                    <option value="fixed">Fixed once</option>
                    <option value="perUnit">Per unit</option>
                  </select>
                </label>
                <label className={adminLabelClass}>
                  When field
                  <select
                    value={condition?.fieldId ?? ""}
                    onChange={(event) =>
                      updateRule(index, {
                        when: [
                          {
                            ...condition,
                            fieldId: event.target.value,
                            operator: condition?.operator ?? "equals",
                          },
                        ],
                      })
                    }
                    className={`mt-1.5 ${adminInputClass}`}
                  >
                    <option value="">Choose field</option>
                    {fields.map((field) => (
                      <option key={field.id}>{field.id}</option>
                    ))}
                  </select>
                </label>
                <label className={adminLabelClass}>
                  Condition
                  <select
                    value={condition?.operator ?? "equals"}
                    onChange={(event) =>
                      updateRule(index, {
                        when: [{ ...condition, operator: event.target.value }],
                      })
                    }
                    className={`mt-1.5 ${adminInputClass}`}
                  >
                    {["equals", "notEquals", "includes", "greaterThan", "truthy"].map(
                      (operator) => (
                        <option key={operator}>{operator}</option>
                      ),
                    )}
                  </select>
                </label>
                <label className={adminLabelClass}>
                  Condition value
                  <input
                    value={condition?.value ?? ""}
                    onChange={(event) =>
                      updateRule(index, {
                        when: [{ ...condition, value: event.target.value }],
                      })
                    }
                    disabled={condition?.operator === "truthy"}
                    className={`mt-1.5 ${adminInputClass}`}
                  />
                </label>
                <label className={adminLabelClass}>
                  Amount (₦)
                  <input
                    type="number"
                    min="0"
                    value={rule.amount / 100}
                    onChange={(event) =>
                      updateRule(index, {
                        amount: Math.round(Number(event.target.value) * 100),
                      })
                    }
                    className={`mt-1.5 ${adminInputClass}`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setRules((current) =>
                      current.filter((_, ruleIndex) => ruleIndex !== index),
                    )
                  }
                  className="self-end justify-self-start text-xs text-red-700 underline"
                >
                  Remove rule
                </button>
              </div>
            );
          })}
        </div>
        </div>
      </details>

      <FormActionBar>
        {canPublish && (
          <SubmitButton name="intent" value="publish" pendingLabel="Publishing…" className={adminButtonClass}>
            Save and publish
          </SubmitButton>
        )}
        {(!product || product.status !== "PUBLISHED" || canPublish) && (
          <SubmitButton name="intent" value="draft" className={canPublish ? adminSecondaryButtonClass : adminButtonClass}>
            Save draft
          </SubmitButton>
        )}
        {product && canArchive && (
          <SubmitButton name="intent" value="archive" pendingLabel="Archiving…" className={`ml-auto ${adminDangerButtonClass}`}>
            Archive
          </SubmitButton>
        )}
      </FormActionBar>
    </AdminForm>
  );
}
