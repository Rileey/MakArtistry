"use client";

import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { adminHintClass, adminInputClass, adminLabelClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { CardMenu, CollapsibleCard } from "@/components/admin/CardShell";
import type { PickerMedia } from "@/components/admin/ImagePicker";
import { CustomFieldRows, CustomiseEditor, type FieldRow, PhotoPicker, keyed, keyedCustomise, plainCustomise, type KeyedCustomise } from "@/components/admin/ProductOptionsEditor";
import { MAX_OPTION_FIELDS, MAX_OPTION_IMAGES, newOptionFieldId, newOptionId, type OptionDetails, type VariantOption } from "@/lib/product-variants";

/** A variant's rows carry editor keys for their colours, the same way the Customize? rows do. */
export type KeyedOption = Omit<VariantOption, "fields" | "customise"> & { key: string; fields: FieldRow[]; customise: KeyedCustomise };

// `fieldId` rides along untouched: it is the id the row already compiled to, and losing it here
// would rename the buyer's field on the next save.
export const keyedOption = (option: VariantOption): KeyedOption => ({
  ...option,
  key: crypto.randomUUID(),
  fields: option.fields.map((field) => ({ id: field.id, fieldId: field.fieldId, label: field.label, type: field.type, description: field.description, required: field.required, fee: field.fee, options: field.colours, colours: keyed(field.colours) })),
  customise: keyedCustomise(option.customise),
});

export const plainOption = (option: KeyedOption): VariantOption => ({
  ...option,
  fields: option.fields.map((field) => ({ id: field.id, fieldId: field.fieldId, label: field.label, type: field.type, description: field.description, required: field.required, fee: field.fee, colours: field.colours })),
  customise: plainCustomise(option.customise),
});

/** Naira in the box, kobo in the data — the same deal the other editors make. */
function NairaField({ label, hint, value, onChange }: { label: string; hint?: string; value?: number; onChange: (kobo: number | undefined) => void }) {
  return (
    <label className={adminLabelClass}>
      {label}
      <span className="relative mt-1.5 block">
        <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-soft">₦</span>
        <input
          type="number"
          min="0"
          step="1"
          inputMode="numeric"
          value={value ? value / 100 : ""}
          placeholder="0"
          onChange={(event) => onChange(event.target.value === "" ? undefined : Math.max(0, Math.round(Number(event.target.value) * 100)))}
          className={`${adminInputClass} pl-7`}
        />
      </span>
      {hint && <span className={adminHintClass}>{hint}</span>}
    </label>
  );
}

/** The "<variant>: Product details" block: free-form detail rows, shipping, SEO and related slugs. */
function ProductDetails({ name, value, onChange, isFirst }: { name: string; value: OptionDetails; onChange: (details: OptionDetails) => void; isFirst: boolean }) {
  return (
    <details className="admin-disclosure mt-5 rounded-lg border border-line">
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-3">
        <span className="text-sm font-semibold text-ink">{name}: Product details</span>
        <ChevronDown className="admin-chevron size-4 shrink-0 text-ink-soft" aria-hidden="true" />
      </summary>
      <div className="border-t border-line p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={adminLabelClass}>Description details</p>
            <span className={adminHintClass}>Shown beneath the description when a buyer picks this variant.</span>
          </div>
          <button type="button" onClick={() => onChange({ ...value, rows: [...value.rows, { label: "", value: "" }] })} className={adminSecondaryButtonClass}>
            <Plus className="size-4" aria-hidden="true" /> Add field
          </button>
        </div>
        {value.rows.length > 0 && (
          <div className="mt-3 space-y-2">
            {value.rows.map((row, index) => (
              <div key={index} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2.25rem] items-center gap-2">
                <input
                  aria-label={`Detail ${index + 1} name`}
                  value={row.label}
                  placeholder="Field name"
                  onChange={(event) => onChange({ ...value, rows: value.rows.map((item, at) => (at === index ? { ...item, label: event.target.value } : item)) })}
                  className={adminInputClass}
                />
                <input
                  aria-label={`Detail ${index + 1} value`}
                  value={row.value}
                  placeholder="Rigid art board, 600 gsm"
                  onChange={(event) => onChange({ ...value, rows: value.rows.map((item, at) => (at === index ? { ...item, value: event.target.value } : item)) })}
                  className={adminInputClass}
                />
                <button
                  type="button"
                  aria-label={`Remove detail ${index + 1}`}
                  onClick={() => onChange({ ...value, rows: value.rows.filter((_, at) => at !== index) })}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-soft transition-colors duration-150 hover:bg-red-50 hover:text-red-700 active:scale-95"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        <label className={`mt-4 ${adminLabelClass}`}>
          Shipping note
          <textarea value={value.shippingNote} rows={2} onChange={(event) => onChange({ ...value, shippingNote: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
        </label>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={adminLabelClass}>
            SEO title
            <input value={value.seoTitle} onChange={(event) => onChange({ ...value, seoTitle: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
            {!isFirst && <span className={adminHintClass}>A page has one title, so the first variant’s SEO is the one used.</span>}
          </label>
          <label className={adminLabelClass}>
            SEO description
            <input value={value.seoDescription} onChange={(event) => onChange({ ...value, seoDescription: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
          </label>
        </div>

        <label className={`mt-4 ${adminLabelClass}`}>
          Related product slug <span className="font-normal text-ink-soft">(comma separated)</span>
          <input value={value.relatedSlugs} onChange={(event) => onChange({ ...value, relatedSlugs: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
        </label>
      </div>
    </details>
  );
}

export function OptionCard({
  option,
  index,
  media,
  onChange,
  onDuplicate,
  onDelete,
  onMakeDefault,
}: {
  option: KeyedOption;
  index: number;
  media: PickerMedia[];
  onChange: (option: KeyedOption) => void;
  onDuplicate: () => void;
  onDelete?: () => void;
  /** Ticking one variant as the default unticks the rest, so the form owns the exclusivity. */
  onMakeDefault?: (isDefault: boolean) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const name = option.name.trim() || `Variant ${index + 1}`;
  const summary = [option.size.trim(), option.priceDelta ? `+₦${(option.priceDelta / 100).toLocaleString()}` : "", option.isDefault ? "Shown first" : ""].filter(Boolean).join(" · ");

  return (
    <CollapsibleCard
      tone="variant"
      name={name}
      summary={summary}
      onRename={(value) => onChange({ ...option, name: value })}
      renaming={renaming}
      onRenamingChange={setRenaming}
      menu={<CardMenu label={name} onRename={() => setRenaming(true)} onDuplicate={onDuplicate} onDelete={onDelete} />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={adminLabelClass}>
          Size
          <input value={option.size} placeholder="Medium (25 × 25 cm)" onChange={(event) => onChange({ ...option, size: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
        </label>
        <NairaField label="Price" hint="Added to the product’s base price." value={option.priceDelta} onChange={(priceDelta) => onChange({ ...option, priceDelta })} />
      </div>

      {onMakeDefault && (
        <label className="mt-3 flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={Boolean(option.isDefault)} onChange={(event) => onMakeDefault(event.target.checked)} />
          Show this variant first on the product page
        </label>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className={adminLabelClass}>Add images <span className="font-normal text-ink-soft">(up to {MAX_OPTION_IMAGES})</span></p>
          <span className={`${adminHintClass} mb-2`}>
            Shown in the gallery when a buyer picks this variant. The first is its lead photo.
          </span>
          <PhotoPicker name={name} chosen={option.images} media={media} max={MAX_OPTION_IMAGES} onChange={(images) => onChange({ ...option, images })} />
        </div>
        <label className={adminLabelClass}>
          Quantity
          <input
            type="number"
            min="0"
            step="1"
            value={option.quantity}
            onChange={(event) => onChange({ ...option, quantity: Math.max(0, Math.round(Number(event.target.value) || 0)) })}
            className={`mt-1.5 ${adminInputClass}`}
          />
          <span className={adminHintClass}>Stock for this variant. The product sells the total across its variants.</span>
        </label>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={adminLabelClass}>Buyer fields for this variant</p>
            <span className={adminHintClass}>
              Shown as soon as a buyer picks {name}. Every colour field can carry photos of its colours.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={option.customiseOn}
                onChange={(event) => onChange({ ...option, customiseOn: event.target.checked, customise: { ...option.customise, on: event.target.checked } })}
              />
              Let buyers customise this variant
            </label>
          </div>
        </div>
        <div className="mt-3">
          <CustomFieldRows
            rows={option.fields}
            media={media}
            onChange={(fields) => onChange({ ...option, fields: fields.slice(0, MAX_OPTION_FIELDS) })}
            requiredLabel="Buyers must fill this in"
            legend={`${name} field`}
          />
        </div>
      </div>

      {option.customiseOn && (
        <div className="mt-5 border-t border-line pt-4">
          <CustomiseEditor
            value={option.customise}
            media={media}
            onChange={(customise) => onChange({ ...option, customise })}
            hint={option.customise.on ? `Buyers who pick ${name} see a Customize? switch that opens the fields below.` : "Off. Buyers can’t personalise this variant."}
          />
        </div>
      )}

      <ProductDetails name={name} value={option.details} isFirst={index === 0} onChange={(details) => onChange({ ...option, details })} />
    </CollapsibleCard>
  );
}

/** A copy gets fresh ids throughout, so it compiles to its own storefront fields and choice value. */
export function duplicateOption(option: KeyedOption, index: number): KeyedOption {
  const source = plainOption(option);
  return keyedOption({
    ...source,
    id: newOptionId(),
    value: undefined,
    name: `${option.name.trim() || `Variant ${index + 1}`} copy`,
    isDefault: undefined,
    customizeFieldId: undefined,
    fields: source.fields.map((field) => ({ ...field, id: newOptionFieldId(), fieldId: undefined, colours: field.colours.map((colour) => ({ ...colour, value: undefined })) })),
    customise: { ...source.customise, rows: source.customise.rows.map((row) => ({ ...row, id: newOptionFieldId(), fieldId: undefined, options: row.options.map((colour) => ({ ...colour, value: undefined })) })) },
  });
}
