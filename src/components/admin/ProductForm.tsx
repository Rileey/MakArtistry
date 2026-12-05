"use client";

import { ChevronDown, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import type { FormResult } from "@/lib/admin/form-action";
import { FormActionBar, adminButtonClass, adminDangerButtonClass, adminHintClass, adminInputClass, adminLabelClass, adminPanelClass, adminPanelTitleClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import type { PickerMedia } from "@/components/admin/ImagePicker";
import { ProductBasics, type Category, type KeyedProduct, type TagOption, keyedProduct } from "@/components/admin/ProductBasics";
import { OptionCard, duplicateOption, keyedOption, plainOption, type KeyedOption } from "@/components/admin/OptionCard";
import { COLOUR_ID, CUSTOMIZE_ID, type AdminField, type AdminRule } from "@/lib/product-options";
import { MAX_OPTIONS, type ProductDraft, emittedIds, newOption, optionsFromLegacy, withLegacyDetails } from "@/lib/product-variants";
import { slugify } from "@/lib/slug";

export type { TagOption } from "@/components/admin/ProductBasics";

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
  options?: unknown;
  fields: unknown;
  pricingRules: unknown;
  details: unknown;
  relatedSlugs: unknown;
  images: { mediaId: string }[];
  tags?: { id: string }[];
};

const emptyField = (): AdminField => ({ id: `field-${crypto.randomUUID().slice(0, 8)}`, type: "text", label: "", required: false });
const emptyRule = (): AdminRule => ({ id: `rule-${crypto.randomUUID().slice(0, 8)}`, label: "", adjustmentType: "fixed", amount: 0, when: [{ fieldId: "", operator: "equals", value: "" }] });

const asArray = <T,>(input: unknown): T[] => (Array.isArray(input) ? (input as T[]) : []);

/**
 * The product as the form opens it. Its variant cards come from the saved `options`, or, for a
 * product saved before variants existed, are rebuilt from its sizes, colours and customisation so
 * nothing looks lost. Nothing is written until the admin saves.
 */
function openingDraft(product: InitialProduct | undefined, categories: Category[], media: PickerMedia[]): ProductDraft {
  const fields = asArray<AdminField>(product?.fields);
  const rules = asArray<AdminRule>(product?.pricingRules);
  const saved = asArray<ProductDraft["options"][number]>(product?.options);
  const gallery = (product?.images ?? []).flatMap(({ mediaId }) => media.filter((asset) => asset.id === mediaId).map(({ secureUrl }) => secureUrl));
  const options = saved.length
    ? saved
    : withLegacyDetails(optionsFromLegacy(fields, rules, gallery, product?.availableQuantity ?? 0), {
        details: asArray<{ label: string; value: string }>(product?.details),
        shippingNote: product?.shippingNote ?? "",
        seoTitle: product?.seoTitle ?? "",
        seoDescription: product?.seoDescription ?? "",
        relatedSlugs: asArray<string>(product?.relatedSlugs),
      });
  return {
    id: product?.id ?? "",
    title: product?.title ?? "",
    slug: product?.slug ?? "",
    subtitle: product?.subtitle ?? "",
    description: product?.description ?? "",
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    basePriceNaira: product?.basePriceKobo == null ? "" : String(product.basePriceKobo / 100),
    quoteOnly: product?.quoteOnly ?? false,
    layout: product?.layout ?? "simple",
    badge: product?.badge === "custom" ? "custom" : "",
    isAvailable: product?.isAvailable ?? true,
    tagIds: (product?.tags ?? []).map(({ id }) => id),
    options: options.length ? options : [newOption(0)],
  };
}

/** Ids the variant cards own, so Advanced settings only lists hand-written fields. */
const ownedIds = (draft: KeyedProduct) => new Set([...emittedIds(draft.options.map(plainOption)), COLOUR_ID, CUSTOMIZE_ID]);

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
  const [draft, setDraft] = useState<KeyedProduct>(() => keyedProduct(openingDraft(product, categories, media)));
  const [newCategoryName, setNewCategoryName] = useState("");
  const setVariantCards = (options: KeyedOption[]) => setDraft((current) => ({ ...current, options }));

  // Advanced settings still edit the product's hand-written fields. Compiled ones are hidden,
  // because the variant cards own them and a save rebuilds them.
  const owned = useMemo(() => ownedIds(draft), [draft]);
  const [fields, setFields] = useState<AdminField[]>(() => asArray<AdminField>(product?.fields));
  const [rules, setRules] = useState<AdminRule[]>(() => asArray<AdminRule>(product?.pricingRules));
  const advancedFields = fields.filter((field) => !owned.has(field.id));
  const advancedRules = rules.filter((rule) => rule.when.every(({ fieldId }) => advancedFields.some(({ id }) => id === fieldId)));

  const payload = useMemo(
    () => ({ ...draft, slugEdited: undefined, slug: draft.slug || slugify(draft.title), options: draft.options.map(plainOption) }),
    [draft],
  );

  const updateField = (index: number, patch: Partial<AdminField>) => setFields((current) => current.map((field) => (field === advancedFields[index] ? { ...field, ...patch } : field)));
  const updateRule = (index: number, patch: Partial<AdminRule>) => setRules((current) => current.map((rule) => (rule === advancedRules[index] ? { ...rule, ...patch } : rule)));
  const removeField = (index: number) => setFields((current) => current.filter((field) => field !== advancedFields[index]));
  const removeRule = (index: number) => setRules((current) => current.filter((rule) => rule !== advancedRules[index]));

  const needsNewCategory = draft.categoryId === "__new__";

  return (
    <AdminForm action={action} className="space-y-6">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="productJson" value={JSON.stringify(payload)} />
      <input type="hidden" name="advancedFieldsJson" value={JSON.stringify(advancedFields)} />
      <input type="hidden" name="advancedRulesJson" value={JSON.stringify(advancedRules)} />
      {/* Products left out of the shop rows on purpose, like the illustrations, stay that way. */}
      {(product?.isListed ?? true) && <input type="hidden" name="isListed" value="on" />}

      <ProductBasics
        product={draft}
        categories={categories}
        tags={tags}
        canManageCategories={canManageCategories}
        onChange={setDraft}
      />

      <section className={`${adminPanelClass} p-4 sm:p-5`}>
        <h2 className={adminPanelTitleClass}>Product upload</h2>
        <p className="mb-4 mt-0.5 text-xs text-ink-soft">Each variant is one thing a buyer can pick, with its own size, price, photos and stock.</p>
        <div className="space-y-4">
          {draft.options.map((option, index) => (
            <OptionCard
              key={option.key}
              option={option}
              index={index}
              media={media}
              onChange={(next) => setVariantCards(draft.options.map((item, at) => (at === index ? next : item)))}
              onDuplicate={() => setVariantCards([...draft.options.slice(0, index + 1), duplicateOption(option, index), ...draft.options.slice(index + 1)])}
              onDelete={draft.options.length > 1 ? () => setVariantCards(draft.options.filter((_, at) => at !== index)) : undefined}
              // Only one variant can be the one the page opens on, so ticking one unticks the rest.
              onMakeDefault={draft.options.length > 1 ? (isDefault) => setVariantCards(draft.options.map((item, at) => ({ ...item, isDefault: isDefault && at === index ? true : undefined }))) : undefined}
            />
          ))}
        </div>
        <button
          type="button"
          disabled={draft.options.length >= MAX_OPTIONS}
          onClick={() => setVariantCards([...draft.options, keyedOption(newOption(draft.options.length))])}
          className={`mt-4 ${adminSecondaryButtonClass}`}
        >
          <Plus className="size-4" aria-hidden="true" /> Add variant
        </button>
      </section>

      {needsNewCategory && (
        <div className={`${adminPanelClass} grid gap-4 p-5 sm:grid-cols-3`}>
          <label className={adminLabelClass}>
            New category name
            <input name="newCategoryName" value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} required className={`mt-1.5 ${adminInputClass}`} />
          </label>
          <label className={adminLabelClass}>
            Category slug
            <input name="newCategorySlug" placeholder={slugify(newCategoryName)} className={`mt-1.5 ${adminInputClass}`} />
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

      <details className={`admin-disclosure ${adminPanelClass}`}>
        <summary className="flex items-center justify-between gap-3 px-5 py-4">
          <span>
            <span className={`block ${adminPanelTitleClass}`}>Advanced settings</span>
            <span className="text-xs text-ink-soft">Hand-written buyer fields and price rules for this product. Most products don’t need these.</span>
          </span>
          <ChevronDown className="admin-chevron size-4 shrink-0 text-ink-soft" aria-hidden="true" />
        </summary>
        <div className="border-t border-line p-5">
          <h3 className="font-medium">Other buyer fields</h3>
          <button type="button" onClick={() => setFields((current) => [...current, emptyField()])} className={`mt-3 ${adminSecondaryButtonClass}`}>
            Add field
          </button>
          <div className="mt-4 space-y-4">
            {advancedFields.map((field, index) => {
              const condition = field.visibleWhen?.[0];
              const optionText = (field.options ?? []).map((option) => `${option.value} | ${option.label} | ${(option.priceDelta ?? 0) / 100} | ${option.color ?? ""} | ${(option.gallery ?? []).join(" ")}`).join("\n");
              return (
                <div key={field.id} className="rounded-lg border border-line p-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className={adminLabelClass}>
                      Field ID
                      <input value={field.id} onChange={(event) => updateField(index, { id: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
                    </label>
                    <label className={adminLabelClass}>
                      Label
                      <input value={field.label} onChange={(event) => updateField(index, { label: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
                    </label>
                    <label className={adminLabelClass}>
                      Type
                      <select value={field.type} onChange={(event) => updateField(index, { type: event.target.value })} className={`mt-1.5 ${adminInputClass}`}>
                        {["select", "segmented", "swatches", "quantity", "toggle", "text", "textarea", "upload", "multiSelectImages", "colourWheel", "imageChoice", "modalFlow"].map((type) => (
                          <option key={type}>{type}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={Boolean(field.required)} onChange={(event) => updateField(index, { required: event.target.checked })} />
                      Required
                    </label>
                    <label className={adminLabelClass}>
                      Minimum
                      <input type="number" value={field.min ?? ""} onChange={(event) => updateField(index, { min: event.target.value ? Number(event.target.value) : undefined })} className={`mt-1.5 ${adminInputClass}`} />
                    </label>
                    <label className={adminLabelClass}>
                      Maximum
                      <input type="number" value={field.max ?? ""} onChange={(event) => updateField(index, { max: event.target.value ? Number(event.target.value) : undefined })} className={`mt-1.5 ${adminInputClass}`} />
                    </label>
                  </div>
                  <label className={`mt-3 ${adminLabelClass}`}>
                    Options
                    <span className="font-normal text-ink-soft"> (one “value | label | price ₦ | CSS colour | image links separated by spaces” per line)</span>
                    <textarea
                      defaultValue={optionText}
                      onBlur={(event) =>
                        updateField(index, {
                          options: event.target.value
                            .split("\n")
                            .map((line) => line.trim())
                            .filter(Boolean)
                            .map((line) => {
                              const [value, label, price, color, gallery] = line.split("|").map((part) => part.trim());
                              return { value, label, priceDelta: price ? Math.round(Number(price) * 100) : undefined, color: color || undefined, gallery: gallery ? gallery.split(/\s+/) : undefined };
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
                        onChange={(event) => updateField(index, { visibleWhen: event.target.value ? [{ fieldId: event.target.value, operator: condition?.operator ?? "equals", value: condition?.value ?? "" }] : undefined })}
                        className={`mt-1.5 ${adminInputClass}`}
                      >
                        <option value="">Always visible</option>
                        {advancedFields.filter((_, at) => at !== index).map((candidate) => (
                          <option key={candidate.id} value={candidate.id}>{candidate.id}</option>
                        ))}
                      </select>
                    </label>
                    <label className={adminLabelClass}>
                      Condition
                      <select value={condition?.operator ?? "equals"} onChange={(event) => updateField(index, { visibleWhen: condition ? [{ ...condition, operator: event.target.value }] : undefined })} className={`mt-1.5 ${adminInputClass}`}>
                        {["equals", "notEquals", "includes", "greaterThan", "truthy"].map((operator) => (
                          <option key={operator}>{operator}</option>
                        ))}
                      </select>
                    </label>
                    <label className={adminLabelClass}>
                      Value
                      <input value={String(condition?.value ?? "")} onChange={(event) => updateField(index, { visibleWhen: condition ? [{ ...condition, value: event.target.value }] : undefined })} disabled={!condition || condition.operator === "truthy"} className={`mt-1.5 ${adminInputClass}`} />
                    </label>
                  </div>
                  <button type="button" onClick={() => removeField(index)} className="mt-3 text-xs text-red-700 underline">
                    Remove field
                  </button>
                </div>
              );
            })}
            {advancedFields.length === 0 && <p className="text-sm text-ink-soft">No other buyer fields.</p>}
          </div>

          <h3 className="mt-6 border-t border-line pt-5 font-medium">Price rules</h3>
          <button type="button" onClick={() => setRules((current) => [...current, emptyRule()])} className={`mt-3 ${adminSecondaryButtonClass}`}>
            Add rule
          </button>
          <span className={adminHintClass}>Extra costs set on an option or a Customize? field are handled there, not here.</span>
          <div className="mt-4 space-y-4">
            {advancedRules.map((rule, index) => {
              const condition = rule.when[0];
              return (
                <div key={rule.id} className="grid gap-3 rounded-lg border border-line p-4 sm:grid-cols-3">
                  <label className={adminLabelClass}>
                    Rule ID
                    <input value={rule.id} onChange={(event) => updateRule(index, { id: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
                  </label>
                  <label className={adminLabelClass}>
                    Label
                    <input value={rule.label} onChange={(event) => updateRule(index, { label: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
                  </label>
                  <label className={adminLabelClass}>
                    Adjustment
                    <select value={rule.adjustmentType} onChange={(event) => updateRule(index, { adjustmentType: event.target.value })} className={`mt-1.5 ${adminInputClass}`}>
                      <option value="fixed">Fixed once</option>
                      <option value="perUnit">Per unit</option>
                    </select>
                  </label>
                  <label className={adminLabelClass}>
                    When field
                    <select value={condition?.fieldId ?? ""} onChange={(event) => updateRule(index, { when: [{ ...condition, fieldId: event.target.value, operator: condition?.operator ?? "equals" }] })} className={`mt-1.5 ${adminInputClass}`}>
                      <option value="">Choose field</option>
                      {advancedFields.map((field) => (
                        <option key={field.id}>{field.id}</option>
                      ))}
                    </select>
                  </label>
                  <label className={adminLabelClass}>
                    Condition
                    <select value={condition?.operator ?? "equals"} onChange={(event) => updateRule(index, { when: [{ ...condition, operator: event.target.value }] })} className={`mt-1.5 ${adminInputClass}`}>
                      {["equals", "notEquals", "includes", "greaterThan", "truthy"].map((operator) => (
                        <option key={operator}>{operator}</option>
                      ))}
                    </select>
                  </label>
                  <label className={adminLabelClass}>
                    Condition value
                    <input value={String(condition?.value ?? "")} onChange={(event) => updateRule(index, { when: [{ ...condition, value: event.target.value }] })} disabled={condition?.operator === "truthy"} className={`mt-1.5 ${adminInputClass}`} />
                  </label>
                  <label className={adminLabelClass}>
                    Amount (₦)
                    <input type="number" min="0" value={rule.amount / 100} onChange={(event) => updateRule(index, { amount: Math.round(Number(event.target.value) * 100) })} className={`mt-1.5 ${adminInputClass}`} />
                  </label>
                  <button type="button" onClick={() => removeRule(index)} className="self-end justify-self-start text-xs text-red-700 underline">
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
