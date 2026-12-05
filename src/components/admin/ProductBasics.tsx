"use client";

import { adminCheckRowClass, adminHintClass, adminInputClass, adminLabelClass, adminPanelClass, adminPanelTitleClass } from "@/components/admin/AdminUI";
import { keyedOption, type KeyedOption } from "@/components/admin/OptionCard";
import type { ProductDraft } from "@/lib/product-variants";
import { slugify } from "@/lib/slug";

export type Category = { id: string; name: string };
export type TagOption = { id: string; name: string; kind: "EVENT" | "COLLECTION"; status: string };

/** The product as the form edits it: one set of basic information plus its keyed variant cards. */
export type KeyedProduct = Omit<ProductDraft, "options"> & { options: KeyedOption[]; slugEdited: boolean };

export const keyedProduct = (product: ProductDraft): KeyedProduct => ({
  ...product,
  options: product.options.map(keyedOption),
  slugEdited: Boolean(product.slug),
});

/**
 * Everything that belongs to the product rather than to one variant. There is exactly one of
 * these on the page: the variants underneath it are what a buyer picks between.
 */
export function ProductBasics({
  product,
  categories,
  tags,
  canManageCategories,
  onChange,
}: {
  product: KeyedProduct;
  categories: Category[];
  tags: TagOption[];
  canManageCategories: boolean;
  onChange: (product: KeyedProduct) => void;
}) {
  const patch = (next: Partial<KeyedProduct>) => onChange({ ...product, ...next });

  return (
    <section className={`${adminPanelClass} p-4 sm:p-5`}>
      <h2 className={adminPanelTitleClass}>Basic product information</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className={adminLabelClass}>
          Title
          <input
            value={product.title}
            onChange={(event) => patch({ title: event.target.value, slug: product.slugEdited ? product.slug : slugify(event.target.value) })}
            className={`mt-1.5 ${adminInputClass}`}
          />
        </label>
        <label className={adminLabelClass}>
          Slug
          <input
            value={product.slug}
            placeholder={slugify(product.title)}
            onChange={(event) => patch({ slug: event.target.value, slugEdited: true })}
            className={`mt-1.5 ${adminInputClass}`}
          />
          <span className={adminHintClass}>This product sells at /shop/{product.slug || slugify(product.title) || "slug"}.</span>
        </label>
        <label className={adminLabelClass}>
          Subtitle
          <input value={product.subtitle} onChange={(event) => patch({ subtitle: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
        </label>
        <label className={adminLabelClass}>
          Category
          <select value={product.categoryId} onChange={(event) => patch({ categoryId: event.target.value })} className={`mt-1.5 ${adminInputClass}`}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
            {canManageCategories && <option value="__new__">+ Add a new category</option>}
          </select>
        </label>
        <label className={adminLabelClass}>
          Base price (₦)
          <input
            type="number"
            min="0"
            step="1"
            value={product.basePriceNaira}
            onChange={(event) => patch({ basePriceNaira: event.target.value })}
            className={`mt-1.5 ${adminInputClass}`}
          />
          <span className={adminHintClass}>Every variant’s price is added to this.</span>
          <span className="mt-2 flex items-center gap-2 text-xs font-normal text-ink">
            <input type="checkbox" checked={product.quoteOnly} onChange={(event) => patch({ quoteOnly: event.target.checked })} />
            No fixed price, buyers ask for a quote
          </span>
        </label>
        <label className={adminLabelClass}>
          Layout
          <select value={product.layout} onChange={(event) => patch({ layout: event.target.value })} className={`mt-1.5 ${adminInputClass}`}>
            <option value="simple">General</option>
            <option value="options-panel">Game Set</option>
            <option value="wizard">Digital Product</option>
            <option value="illustration">Digital Illustration</option>
          </select>
        </label>
      </div>
      <label className={`mt-4 ${adminLabelClass}`}>
        Description
        <textarea value={product.description} rows={4} onChange={(event) => patch({ description: event.target.value })} className={`mt-1.5 ${adminInputClass}`} />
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
                  <input
                    type="checkbox"
                    checked={product.tagIds.includes(tag.id)}
                    onChange={(event) => patch({ tagIds: event.target.checked ? [...product.tagIds, tag.id] : product.tagIds.filter((id) => id !== tag.id) })}
                  />
                  {tag.name}
                  {tag.status === "ARCHIVED" && <span className="text-xs text-ink-soft">(archived)</span>}
                </label>
              ))}
            </div>
            <span className={adminHintClass}>{kind === "EVENT" ? "Shows the product on these event pages." : "Shows the product in these collections."}</span>
          </fieldset>
        );
      })}

      <label className="mt-4 flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={product.isAvailable} onChange={(event) => patch({ isAvailable: event.target.checked })} />
        Available for sale
      </label>
    </section>
  );
}
