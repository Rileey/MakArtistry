"use client";

import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import type { FormResult } from "@/lib/admin/form-action";
import { FormActionBar, adminButtonClass, adminCheckRowClass, adminDangerButtonClass, adminHintClass, adminInputClass, adminLabelClass, adminPanelClass, adminPanelTitleClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { ImagePicker, type PickerMedia } from "@/components/admin/ImagePicker";
import { ColoursEditor, CustomiseEditor, SizesEditor, keyed, keyedCustomise, plainCustomise, type KeyedCustomise } from "@/components/admin/ProductOptionsEditor";
import { CUSTOMIZE_ID, type AdminField, type AdminRule, isSimpleField, isSimpleRule, readColours, readCustomise, readSizes, withColours, withCustomise, withSizes } from "@/lib/product-options";
import { slugify } from "@/lib/slug";

type BuilderField = AdminField;
type BuilderRule = AdminRule;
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

export type TagOption = { id: string; name: string; kind: "EVENT" | "COLLECTION"; status: string };

const DESCRIPTION_DETAILS = [
  { label: "Material", placeholder: "Rigid art board, 600 gsm" },
  { label: "Finish", placeholder: "Soft-touch matte lamination" },
  { label: "Production Time", placeholder: "3 – 5 working days" },
  { label: "Care", placeholder: "Keep away from moisture" },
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

function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3">
      <h3 className="font-medium">{title}</h3>
      {hint && <p className="text-xs text-ink-soft">{hint}</p>}
    </div>
  );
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
  const initialRules = Array.isArray(product?.pricingRules) ? (product.pricingRules as BuilderRule[]) : [];
  const [fields, setFields] = useState<BuilderField[]>(initialFields);
  const [rules, setRules] = useState<BuilderRule[]>(initialRules);
  const [sizes, setSizes] = useState(() => keyed(readSizes(initialFields)));
  const [colours, setColours] = useState(() => keyed(readColours(initialFields)));
  const [customise, setCustomise] = useState(() => keyedCustomise(readCustomise(initialFields, initialRules)));
  const [details, setDetails] = useState<DescriptionDetail[]>(initialDetails(product?.details));
  const [title, setTitle] = useState(product?.title ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(product?.slug));
  const [categoryId, setCategoryId] = useState(
    product?.categoryId ?? categories[0]?.id ?? (canManageCategories ? "__new__" : ""),
  );
  const [newCategoryName, setNewCategoryName] = useState("");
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

  function changeCustomise(next: KeyedCustomise) {
    setCustomise(next);
    const saved = withCustomise(fields, rules, plainCustomise(next));
    setFields(saved.fields);
    setRules(saved.rules);
  }

  return (
    <AdminForm action={action} className="space-y-6">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="fieldsJson" value={JSON.stringify(fields)} />
      <input type="hidden" name="pricingRulesJson" value={JSON.stringify(rules)} />
      <input type="hidden" name="detailsJson" value={JSON.stringify(details)} />
      {/* Products left out of the shop rows on purpose, like the illustrations, stay that way. */}
      {(product?.isListed ?? true) && <input type="hidden" name="isListed" value="on" />}

      <section className={`${adminPanelClass} p-5`}>
        <h2 className={adminPanelTitleClass}>Basic product information</h2>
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
            <label className="mt-2 flex items-center gap-2 text-xs font-normal text-ink">
              <input name="quoteOnly" type="checkbox" defaultChecked={product?.quoteOnly} />
              No fixed price, buyers ask for a quote
            </label>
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
        </div>
        <label className={`mt-4 ${adminLabelClass}`}>
          Description
          <textarea
            name="description"
            defaultValue={product?.description}
            rows={4}
            required
            className={`mt-1.5 ${adminInputClass}`}
          />
        </label>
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
              <span className={adminHintClass}>{kind === "EVENT" ? "Shows the product on these event pages." : "Shows the product in these collections."}</span>
            </fieldset>
          );
        })}
      </section>

      <section className={`${adminPanelClass} divide-y divide-line`}>
        <div className="p-5">
          <h2 className={adminPanelTitleClass}>Product upload</h2>
          <p className="mb-4 mt-0.5 text-xs text-ink-soft">
            Choose images from the media library. The first one is the main photo.
          </p>
          <ImagePicker name="imageIds" label="Product images" media={galleryMedia} selected={selectedImages} multiple />
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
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
            Quantity in stock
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
        </div>
        <div className="p-5">
          <SizesEditor rows={sizes} onChange={(rows) => { setSizes(rows); setFields((current) => withSizes(current, rows)); }} />
        </div>
        <div className="p-5">
          <SectionHeading title="Colours" hint="Add each colour this product comes in, with its own photos. Buyers pick one in the shop." />
          <ColoursEditor kind="product" rows={colours} media={media} onChange={(rows) => { setColours(rows); setFields((current) => withColours(current, rows)); }} />
        </div>
      </section>

      <section className={`${adminPanelClass} p-5`}>
        <CustomiseEditor value={customise} media={media} onChange={changeCustomise} />
      </section>

      <details className={`admin-disclosure ${adminPanelClass}`} open>
        <summary className="flex items-center justify-between gap-3 px-5 py-4">
          <span>
            <span className={`block ${adminPanelTitleClass}`}>Product details</span>
            <span className="text-xs text-ink-soft">Details under the description, shipping, search engines and related products.</span>
          </span>
          <ChevronDown className="admin-chevron size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        </summary>
        <div className="border-t border-line p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <SectionHeading title="Description details" hint="Shown beneath the description. Leave a value empty to hide it." />
            <button
              type="button"
              onClick={() => setDetails((current) => [...current, { label: "", value: "" }])}
              className={adminSecondaryButtonClass}
            >
              Add detail
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {details.map((detail, index) => {
              const preset = DESCRIPTION_DETAILS.find(({ label }) => label === detail.label);
              return (
                <div key={`${detail.label}-${index}`} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-end gap-2">
                  <label className={adminLabelClass}>
                    <span className={index > 1 ? "sm:sr-only" : undefined}>Detail name</span>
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
                  <label className={adminLabelClass}>
                    <span className={index > 1 ? "sm:sr-only" : undefined}>Value</span>
                    <span className="mt-1.5 flex gap-1">
                      <input
                        value={detail.value}
                        placeholder={preset?.placeholder}
                        aria-label={`${detail.label || "Detail"} value`}
                        onChange={(event) =>
                          setDetails((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, value: event.target.value } : item,
                            ),
                          )
                        }
                        className={adminInputClass}
                      />
                      {!preset && (
                        <button
                          type="button"
                          aria-label={`Remove ${detail.label || "detail"}`}
                          onClick={() =>
                            setDetails((current) =>
                              current.filter((_, itemIndex) => itemIndex !== index),
                            )
                          }
                          className="shrink-0 rounded-lg px-2 text-xs text-red-700 hover:bg-red-50"
                        >
                          Remove
                        </button>
                      )}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>

          <label className={`mt-5 ${adminLabelClass}`}>
            Shipping note
            <textarea
              name="shippingNote"
              defaultValue={product?.shippingNote}
              rows={2}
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
            <label className={adminLabelClass}>
              Related product slugs <span className="font-normal text-ink-soft">(comma separated)</span>
              <input
                name="relatedSlugs"
                defaultValue={
                  Array.isArray(product?.relatedSlugs) ? product.relatedSlugs.join(", ") : ""
                }
                className={`mt-1.5 ${adminInputClass}`}
              />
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
          </div>
        </div>
      </details>

      <details className={`admin-disclosure ${adminPanelClass}`}>
        <summary className="flex items-center justify-between gap-3 px-5 py-4">
          <span>
            <span className={`block ${adminPanelTitleClass}`}>Advanced settings</span>
            <span className="text-xs text-ink-soft">Special buyer fields and price rules, used by products like Party Games Set. Most products don’t need these.</span>
          </span>
          <ChevronDown className="admin-chevron size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        </summary>
        <div className="border-t border-line p-5">
          <h3 className="font-medium">Other buyer fields</h3>
          <button type="button" onClick={() => setFields((current) => [...current, emptyField()])} className={`mt-3 ${adminSecondaryButtonClass}`}>
            Add field
          </button>
        <div className="mt-4 space-y-4">
          {fields.map((field, index) => {
            if (isSimpleField(fields, field)) return null;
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
                        .filter((candidate, fieldIndex) => fieldIndex !== index && candidate.id !== CUSTOMIZE_ID)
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
                      value={String(condition?.value ?? "")}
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
          {fields.every((field) => isSimpleField(fields, field)) && (
            <p className="text-sm text-ink-soft">No other buyer fields.</p>
          )}
        </div>
          <h3 className="mt-6 border-t border-line pt-5 font-medium">Price rules</h3>
          <button type="button" onClick={() => setRules((current) => [...current, emptyRule()])} className={`mt-3 ${adminSecondaryButtonClass}`}>
            Add rule
          </button>
        <div className="mt-4 space-y-4">
          {rules.map((rule, index) => {
            if (isSimpleRule(fields, rule)) return null;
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
                    value={String(condition?.value ?? "")}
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
