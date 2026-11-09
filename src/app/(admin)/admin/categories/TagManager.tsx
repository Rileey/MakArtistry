import { ChevronDown } from "lucide-react";
import type { ProductTag } from "@prisma/client";
import { Panel, StatusPill, adminButtonClass, adminInputClass, adminLabelClass, adminPanelClass } from "@/components/admin/AdminUI";
import { AdminForm, SubmitButton } from "@/components/admin/AdminFormControls";
import { saveTag } from "./actions";

const field = `mt-1.5 ${adminInputClass}`;
const NOUN = { EVENT: { one: "event", many: "Events", hint: "Weddings, birthdays and other occasions people shop for." }, COLLECTION: { one: "collection", many: "Collections", hint: "Groups of products that belong together, across categories." } };

type Tag = ProductTag & { _count: { products: number } };

export function TagManager({ kind, tags }: { kind: "EVENT" | "COLLECTION"; tags: Tag[] }) {
  const noun = NOUN[kind];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <section aria-labelledby={`${kind}-heading`} className="space-y-3">
        <div>
          <h2 id={`${kind}-heading`} className="text-[15px] font-semibold">{noun.many}</h2>
          <p className="mt-0.5 text-[13px] text-ink-soft">{noun.hint} Tag products in each product&apos;s form.</p>
        </div>
        {tags.map((tag) => (
          <details key={tag.id} className={`admin-disclosure ${adminPanelClass}`}>
            <summary className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{tag.name}</span>
                <span className="block text-[13px] text-ink-soft">{tag._count.products} {tag._count.products === 1 ? "product" : "products"}</span>
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <StatusPill status={tag.status} />
                <ChevronDown className="admin-chevron size-4 text-ink-soft" aria-hidden="true" />
              </span>
            </summary>
            <AdminForm action={saveTag} className="border-t border-line p-5">
              <input type="hidden" name="id" value={tag.id} />
              <input type="hidden" name="kind" value={kind} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={adminLabelClass}>Name<input name="name" defaultValue={tag.name} required className={field} /></label>
                <label className={adminLabelClass}>Slug<input name="slug" defaultValue={tag.slug} required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={field} /></label>
                <label className={`${adminLabelClass} sm:col-span-2`}>Description<textarea name="description" rows={2} maxLength={300} defaultValue={tag.description} className={field} /></label>
                <label className={adminLabelClass}>Status
                  <select name="status" defaultValue={tag.status} className={field}>
                    <option value="ACTIVE">Active</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </label>
              </div>
              <SubmitButton className={`mt-4 ${adminButtonClass}`}>Save {noun.one}</SubmitButton>
            </AdminForm>
          </details>
        ))}
      </section>
      <aside className="lg:sticky lg:top-6 lg:h-fit">
        <Panel title={`New ${noun.one}`}>
          <AdminForm action={saveTag} className="space-y-4">
            <input type="hidden" name="kind" value={kind} />
            <label className={adminLabelClass}>Name<input name="name" required className={field} /></label>
            <label className={adminLabelClass}>Slug <span className="font-normal text-ink-soft">(optional)</span><input name="slug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={field} /></label>
            <label className={adminLabelClass}>Description <span className="font-normal text-ink-soft">(optional)</span><textarea name="description" rows={2} maxLength={300} className={field} /></label>
            <SubmitButton className={adminButtonClass} pendingLabel="Creating…">Create {noun.one}</SubmitButton>
          </AdminForm>
        </Panel>
      </aside>
    </div>
  );
}
