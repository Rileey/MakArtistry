import { ChevronDown, Images } from "lucide-react";
import Image from "next/image";
import { AdminPageHeader, EmptyState, FilterTabs, Panel, adminDangerButtonClass, adminHintClass, adminInputClass, adminLabelClass, adminPanelClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { AdminForm, ConfirmButton, SubmitButton } from "@/components/admin/AdminFormControls";
import { MediaUploadForm } from "@/components/admin/MediaUploadForm";
import { formatBytes } from "@/lib/admin/format";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { isBuiltInLibrary } from "@/lib/media-libraries";
import { createMediaLibrary, deleteMedia, deleteMediaLibrary, renameMediaLibrary, updateMedia } from "./actions";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ folder?: string }> }) {
  const principal = await requirePermission("media.view");
  const requested = (await searchParams).folder;
  const [libraries, counts] = await Promise.all([
    prisma.mediaLibrary.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, folder: true } }),
    prisma.mediaAsset.groupBy({ by: ["folder"], _count: { _all: true } }),
  ]);
  const library = libraries.find(({ folder }) => folder === requested);
  const countFor = (folder: string) => counts.find((row) => row.folder === folder)?._count._all ?? 0;
  const assets = await prisma.mediaAsset.findMany({ where: library ? { folder: library.folder } : undefined, orderBy: { createdAt: "desc" }, take: 100, include: { _count: { select: { productImages: true, blogCovers: true, heroSlides: true, pageHeaders: true } } } });
  const canUpload = hasPermission(principal, "media.upload");
  const canUpdate = hasPermission(principal, "media.update");
  const canDelete = hasPermission(principal, "media.delete");
  const tabs = [{ href: "/admin/media", label: "All", current: !library }, ...libraries.map(({ folder, name }) => ({ href: `/admin/media?folder=${folder}`, label: name, current: folder === library?.folder }))];
  return (
    <div>
      <AdminPageHeader title="Media" description="Images and video used across the shop, blog and site, grouped into libraries." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <div className="mb-4"><FilterTabs label="Filter by library" tabs={tabs} /></div>
          {assets.length ? (
            <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
              {assets.map((asset, index) => {
                const references = Object.values(asset._count).reduce((sum, count) => sum + count, 0);
                const libraryName = libraries.find(({ folder }) => folder === asset.folder)?.name ?? "No library";
                return (
                  <article key={asset.id} className={`${adminPanelClass} overflow-hidden`}>
                    <div className="relative aspect-[4/3] bg-canvas-soft">
                      {asset.kind === "IMAGE" ? <Image src={asset.secureUrl} alt={asset.altText} fill sizes="(max-width: 768px) 50vw, 25vw" loading={index < 6 ? "eager" : undefined} className="object-cover" /> : <video src={asset.secureUrl} controls className="h-full w-full object-cover" />}
                    </div>
                    <details className="admin-disclosure">
                      <summary className="flex items-start justify-between gap-2 px-3 py-2.5">
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">{asset.altText || "No description"}</span>
                          <span className="block truncate text-xs text-ink-soft">{library ? "" : `${libraryName} · `}{formatBytes(asset.byteSize)} · {references ? `Used ${references}×` : "Unused"}</span>
                        </span>
                        <ChevronDown className="admin-chevron mt-0.5 size-4 shrink-0 text-ink-soft" aria-hidden="true" />
                      </summary>
                      <div className="space-y-2 border-t border-line p-3">
                        {canUpdate && (
                          <AdminForm action={updateMedia} className="space-y-2">
                            <input type="hidden" name="id" value={asset.id} />
                            <label className={adminLabelClass}>Alt text<input name="altText" defaultValue={asset.altText} className={`mt-1.5 ${adminInputClass}`} /></label>
                            <label className={adminLabelClass}>Library
                              <select name="folder" defaultValue={asset.folder} className={`mt-1.5 ${adminInputClass}`}>
                                {!libraries.some(({ folder }) => folder === asset.folder) && <option value={asset.folder}>No library</option>}
                                {libraries.map(({ folder, name }) => <option key={folder} value={folder}>{name}</option>)}
                              </select>
                            </label>
                            <SubmitButton className={`w-full ${adminSecondaryButtonClass}`}>Save</SubmitButton>
                          </AdminForm>
                        )}
                        {canDelete && (
                          <form action={deleteMedia}>
                            <input type="hidden" name="id" value={asset.id} />
                            <ConfirmButton confirmTitle="Delete this file?" confirmText="This permanently removes the file from your media library. You can’t undo this." disabled={references > 0} title={references > 0 ? "Remove it everywhere it is used first" : undefined} className={`w-full ${adminDangerButtonClass}`}>Delete</ConfirmButton>
                          </form>
                        )}
                        <p className="truncate text-xs text-ink-muted" title={asset.providerKey}>{asset.mimeType}</p>
                      </div>
                    </details>
                  </article>
                );
              })}
            </section>
          ) : <div className={adminPanelClass}><EmptyState icon={Images} title={library ? `Nothing in ${library.name} yet` : "Nothing here yet"} description={canUpload ? "Upload a file, or move files here from another library." : undefined} /></div>}
        </div>
        <aside className="space-y-6 lg:sticky lg:top-6 lg:h-fit">
          {canUpload && <Panel title="Upload"><MediaUploadForm key={library?.folder ?? "all"} libraries={libraries} defaultFolder={library?.folder} /></Panel>}
          <Panel title="Libraries">
            <ul className="-mx-1 space-y-0.5">
              {libraries.map((item) => {
                const count = countFor(item.folder);
                const removable = canDelete && !isBuiltInLibrary(item.folder) && count === 0;
                return (
                  <li key={item.id}>
                    <details className="admin-disclosure rounded-lg">
                      <summary className="flex items-center justify-between gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-canvas-soft">
                        <span className="min-w-0 truncate">{item.name}</span>
                        <span className="flex shrink-0 items-center gap-1.5 text-xs text-ink-soft">{count} {count === 1 ? "file" : "files"}<ChevronDown className="admin-chevron size-4" aria-hidden="true" /></span>
                      </summary>
                      <div className="space-y-2 px-1 pb-3 pt-1">
                        {canUpdate && (
                          <AdminForm action={renameMediaLibrary} className="space-y-2">
                            <input type="hidden" name="id" value={item.id} />
                            <label className={adminLabelClass}>Name<input name="name" defaultValue={item.name} required maxLength={60} className={`mt-1.5 ${adminInputClass}`} /></label>
                            <SubmitButton className={`w-full ${adminSecondaryButtonClass}`}>Rename</SubmitButton>
                          </AdminForm>
                        )}
                        {canDelete && !isBuiltInLibrary(item.folder) && (
                          <AdminForm action={deleteMediaLibrary}>
                            <input type="hidden" name="id" value={item.id} />
                            <ConfirmButton confirmTitle={`Delete ${item.name}?`} confirmText="This removes the empty library. You can add it again later." disabled={!removable} title={removable ? undefined : "Move or delete its files first"} className={`w-full ${adminDangerButtonClass}`}>Delete library</ConfirmButton>
                          </AdminForm>
                        )}
                        {isBuiltInLibrary(item.folder) && <p className={adminHintClass}>One of the starting libraries, so it can’t be deleted.</p>}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
            {canUpdate && (
              <AdminForm action={createMediaLibrary} className="mt-4 space-y-2 border-t border-line pt-4">
                <label className={adminLabelClass}>New library<input name="name" required minLength={2} maxLength={60} placeholder="For example, Weddings" className={`mt-1.5 ${adminInputClass}`} /></label>
                <SubmitButton pendingLabel="Adding…" savedLabel="Added" className={`w-full ${adminSecondaryButtonClass}`}>Add library</SubmitButton>
              </AdminForm>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
