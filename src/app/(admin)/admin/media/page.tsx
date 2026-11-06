import { ChevronDown, Images } from "lucide-react";
import Image from "next/image";
import { AdminPageHeader, EmptyState, FilterTabs, Panel, adminDangerButtonClass, adminInputClass, adminLabelClass, adminPanelClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { AdminForm, ConfirmButton, SubmitButton } from "@/components/admin/AdminFormControls";
import { MediaUploadForm } from "@/components/admin/MediaUploadForm";
import { formatBytes } from "@/lib/admin/format";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { mediaFolderSchema } from "@/lib/media-validation";
import { deleteMedia, updateMedia } from "./actions";

const LIBRARIES = [
  { label: "Products", folder: "makartistry/products" },
  { label: "Blog", folder: "makartistry/blog" },
  { label: "Site content", folder: "makartistry/site-content" },
];

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ folder?: string }> }) {
  const principal = await requirePermission("media.view");
  const parsedFolder = mediaFolderSchema.safeParse((await searchParams).folder);
  const folder = parsedFolder.success ? parsedFolder.data : undefined;
  const assets = await prisma.mediaAsset.findMany({ where: folder ? { folder } : undefined, orderBy: { createdAt: "desc" }, take: 100, include: { uploader: { select: { name: true, email: true } }, _count: { select: { productImages: true, blogCovers: true, heroSlides: true, pageHeaders: true } } } });
  const canUpload = hasPermission(principal, "media.upload");
  const canUpdate = hasPermission(principal, "media.update");
  const canDelete = hasPermission(principal, "media.delete");
  const tabs = [{ href: "/admin/media", label: "All", current: !folder }, ...LIBRARIES.map((library) => ({ href: `/admin/media?folder=${library.folder}`, label: library.label, current: library.folder === folder }))];
  return (
    <div>
      <AdminPageHeader title="Media" description="Images and video used across the shop, blog and site." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <div className="mb-4"><FilterTabs label="Filter by library" tabs={tabs} /></div>
          {assets.length ? (
            <section className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
              {assets.map((asset, index) => {
                const references = Object.values(asset._count).reduce((sum, count) => sum + count, 0);
                return (
                  <article key={asset.id} className={`${adminPanelClass} overflow-hidden`}>
                    <div className="relative aspect-[4/3] bg-canvas-soft">
                      {asset.kind === "IMAGE" ? <Image src={asset.secureUrl} alt={asset.altText} fill sizes="(max-width: 768px) 50vw, 25vw" loading={index < 6 ? "eager" : undefined} className="object-cover" /> : <video src={asset.secureUrl} controls className="h-full w-full object-cover" />}
                    </div>
                    <details className="admin-disclosure">
                      <summary className="flex items-start justify-between gap-2 px-3 py-2.5">
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">{asset.altText || "No description"}</span>
                          <span className="block text-xs text-ink-soft">{formatBytes(asset.byteSize)} · {references ? `Used ${references}×` : "Unused"}</span>
                        </span>
                        <ChevronDown className="admin-chevron mt-0.5 size-4 shrink-0 text-ink-soft" aria-hidden="true" />
                      </summary>
                      <div className="space-y-2 border-t border-line p-3">
                        {canUpdate && (
                          <AdminForm action={updateMedia} className="space-y-2">
                            <input type="hidden" name="id" value={asset.id} />
                            <label className={adminLabelClass}>Alt text<input name="altText" defaultValue={asset.altText} className={`mt-1.5 ${adminInputClass}`} /></label>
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
          ) : <div className={adminPanelClass}><EmptyState icon={Images} title="Nothing here yet" description={canUpload ? "Upload a file to get started." : undefined} /></div>}
        </div>
        {canUpload && <aside className="lg:sticky lg:top-6 lg:h-fit"><Panel title="Upload"><MediaUploadForm /></Panel></aside>}
      </div>
    </div>
  );
}
