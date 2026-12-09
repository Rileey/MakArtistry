import { ChevronDown } from "lucide-react";
import { AdminPageHeader, Panel, StatusPill, adminButtonClass, adminInputClass, adminLabelClass, adminPanelClass } from "@/components/admin/AdminUI";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import { CategoryTabsInput } from "@/components/admin/CategoryTabsInput";
import { requirePermission } from "@/lib/auth/dal";
import { shopCategories } from "@/lib/data/products";
import { prisma } from "@/lib/db";
import { saveCategory } from "./actions";
import { TagManager } from "./TagManager";
import { SHOP_ALL } from "@/lib/category-tabs";

const field = `mt-1.5 ${adminInputClass}`;

export default async function CategoriesPage() {
  await requirePermission("categories.manage");
  const [categories, tags] = await Promise.all([
    prisma.productCategory.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } }),
    prisma.productTag.findMany({ orderBy: [{ kind: "asc" }, { sortOrder: "asc" }], include: { _count: { select: { products: true } } } }),
  ]);
  return (
    <div>
      <AdminPageHeader title="Categories" description="Three ways to browse the shop: by category, by event and by collection." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="space-y-3">
          {categories.map((category) => (
            <details key={category.id} className={`admin-disclosure ${adminPanelClass}`}>
              <summary className="flex items-center justify-between gap-3 px-5 py-3.5">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{category.name}</span>
                  <span className="block text-[13px] text-ink-soft">{category._count.products} {category._count.products === 1 ? "product" : "products"}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <StatusPill status={category.status} />
                  <ChevronDown className="admin-chevron size-4 text-ink-soft" aria-hidden="true" />
                </span>
              </summary>
              <AdminForm action={saveCategory} className="border-t border-line p-5">
                <input type="hidden" name="id" value={category.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={adminLabelClass}>Name<input name="name" defaultValue={category.name} required className={field} /></label>
                  <label className={adminLabelClass}>Slug<input name="slug" defaultValue={category.slug} required className={field} /></label>
                  <label className={`${adminLabelClass} sm:col-span-2`}>Description<textarea name="description" rows={2} maxLength={300} defaultValue={category.description || shopCategories.find(({ slug }) => slug === category.slug)?.description} className={field} /></label>
                  <div className="sm:col-span-2">
                    <CategoryTabsInput labelClassName={adminLabelClass} initialTabs={Array.isArray(category.tabs) ? category.tabs.filter((tab): tab is string => typeof tab === "string") : [SHOP_ALL]} />
                  </div>
                  <label className={adminLabelClass}>Card layout
                    <select name="variant" defaultValue={category.variant} className={field}>
                      <option value="editorial">Editorial</option>
                      <option value="commerce">Commerce</option>
                    </select>
                  </label>
                  <label className={adminLabelClass}>Status
                    <select name="status" defaultValue={category.status} className={field}>
                      <option value="ACTIVE">Active</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </label>
                </div>
                <SubmitButton className={`mt-4 ${adminButtonClass}`}>Save category</SubmitButton>
              </AdminForm>
            </details>
          ))}
        </section>
        <aside className="lg:sticky lg:top-6 lg:h-fit">
          <Panel title="New category">
            <AdminForm action={saveCategory} className="space-y-4">
              <input type="hidden" name="status" value="ACTIVE" />
              <label className={adminLabelClass}>Name<input name="name" required className={field} /></label>
              <label className={adminLabelClass}>Slug<input name="slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={field} /></label>
              <label className={adminLabelClass}>Description<textarea name="description" rows={2} maxLength={300} className={field} /></label>
              <CategoryTabsInput labelClassName={adminLabelClass} />
              <label className={adminLabelClass}>Card layout
                <select name="variant" className={field}>
                  <option value="editorial">Editorial</option>
                  <option value="commerce">Commerce</option>
                </select>
              </label>
              <SubmitButton className={adminButtonClass} pendingLabel="Creating…">Create category</SubmitButton>
            </AdminForm>
          </Panel>
        </aside>
      </div>
      <div className="mt-12 space-y-12 border-t border-line pt-10">
        <TagManager kind="EVENT" tags={tags.filter(({ kind }) => kind === "EVENT")} />
        <TagManager kind="COLLECTION" tags={tags.filter(({ kind }) => kind === "COLLECTION")} />
      </div>
    </div>
  );
}
