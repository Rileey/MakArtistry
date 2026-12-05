import { ArrowDown, ArrowUp, LayoutList } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, EmptyState, FilterTabs, StatusPill, adminPanelClass, tableRowClass, tableRowLinkClass } from "@/components/admin/AdminUI";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { CONTENT_COLLECTIONS, getCollection, readField } from "@/lib/content/collections";
import { prisma } from "@/lib/db";
import { moveContentItem } from "../actions";

const moveButtonClass = "flex size-7 items-center justify-center rounded-md text-ink-soft transition-colors hover:bg-canvas-soft hover:text-ink";

export default async function ContentListPage({ params }: { params: Promise<{ collection: string }> }) {
  const principal = await requirePermission("site_content.view");
  const collection = getCollection((await params).collection);
  if (!collection) notFound();
  const rows = await prisma.contentItem.findMany({ where: { collection: collection.key }, orderBy: { sortOrder: "asc" } });
  const canUpdate = hasPermission(principal, "site_content.update");
  const subtitleField = collection.fields.find(({ name }) => name === collection.subtitleField);
  const subtitle = subtitleField && ((data: Record<string, unknown>) => {
    const value = readField(subtitleField, data);
    return Array.isArray(value) ? value.join(", ") : String(value ?? "");
  });
  const tabs = CONTENT_COLLECTIONS.map(({ key, label }) => ({ href: `/admin/content/${key}`, label, current: key === collection.key }));
  return (
    <div>
      <AdminPageHeader title="Page content" description={collection.description} action={canUpdate && !collection.singleton ? { href: `/admin/content/${collection.key}/new`, label: `New ${collection.singular}` } : undefined} />
      <div className="mb-4"><FilterTabs label="Content type" tabs={tabs} /></div>
      <div className={adminPanelClass}>
        {rows.length ? (
          <ul>
            {rows.map((row) => {
              const data = row.data as Record<string, string>;
              return (
                <li key={row.id} className={`${tableRowClass} flex items-center justify-between gap-4 px-5 py-3 text-sm`}>
                  <div className="min-w-0">
                    <Link href={`/admin/content/${collection.key}/${row.id}`} className={`block truncate ${tableRowLinkClass}`}>{data[collection.titleField]}</Link>
                    {subtitle && <span className="block truncate text-[13px] text-ink-soft">{subtitle(data)}</span>}
                  </div>
                  <div className="relative z-10 flex shrink-0 items-center gap-3">
                    {!row.enabled && <StatusPill status="ARCHIVED" />}
                    {canUpdate && !collection.singleton && (
                      <div className="flex">
                        {(["up", "down"] as const).map((direction) => (
                          <form key={direction} action={moveContentItem}>
                            <input type="hidden" name="collection" value={collection.key} />
                            <input type="hidden" name="id" value={row.id} />
                            <button name="direction" value={direction} aria-label={`Move ${data[collection.titleField]} ${direction}`} className={moveButtonClass}>
                              {direction === "up" ? <ArrowUp className="size-4" aria-hidden="true" /> : <ArrowDown className="size-4" aria-hidden="true" />}
                            </button>
                          </form>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : <EmptyState icon={LayoutList} title="Nothing here yet" description="The site is showing its original content for this section." />}
      </div>
    </div>
  );
}
