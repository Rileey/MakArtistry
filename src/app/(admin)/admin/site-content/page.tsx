import { AdminPageHeader, adminButtonClass, adminCheckRowClass, adminDangerButtonClass, adminInputClass, adminLabelClass, adminPanelClass, adminPanelTitleClass } from "@/components/admin/AdminUI";
import { AdminForm, ConfirmButton, SubmitButton } from "@/components/admin/AdminFormControls";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { defaultHeroSlides } from "@/lib/data/site-content";
import { prisma } from "@/lib/db";
import { deleteHeroSlide, saveHeroSlide, savePageHeader } from "./actions";

const PAGE_KEYS = ["contact", "custom-order", "faq", "shop", "blog", "our-story", "get-inspired"] as const;
const field = `mt-1.5 ${adminInputClass}`;
const cardClass = `${adminPanelClass} scroll-mt-6 p-5 target:border-mauve target:ring-3 target:ring-mauve/15`;

function ImageTreatment({ focalX, focalY, overlay, overlayMax = 90, disabled }: { focalX: number; focalY: number; overlay: number; overlayMax?: number; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <label className={adminLabelClass}>Focus X %<input name="focalX" type="number" min="0" max="100" defaultValue={focalX} disabled={disabled} className={field} /></label>
      <label className={adminLabelClass}>Focus Y %<input name="focalY" type="number" min="0" max="100" defaultValue={focalY} disabled={disabled} className={field} /></label>
      <label className={adminLabelClass}>Overlay %<input name="overlay" type="number" min="0" max={overlayMax} defaultValue={overlay} disabled={disabled} className={field} /></label>
    </div>
  );
}

export default async function SiteContentPage({ searchParams }: { searchParams: Promise<{ sourceSlide?: string }> }) {
  const principal = await requirePermission("site_content.view");
  const canUpdate = hasPermission(principal, "site_content.update");
  const sourceIndex = Number((await searchParams).sourceSlide);
  const sourceSlide = Number.isInteger(sourceIndex) ? defaultHeroSlides[sourceIndex] : undefined;
  const [slides, headers, media] = await Promise.all([
    prisma.homeHeroSlide.findMany({ orderBy: { sortOrder: "asc" }, include: { image: true } }),
    prisma.pageHeader.findMany({ include: { image: true } }),
    prisma.mediaAsset.findMany({ where: { kind: "IMAGE", folder: "makartistry/site-content" }, orderBy: { createdAt: "desc" }, select: { id: true, altText: true, secureUrl: true } }),
  ]);

  return (
    <div>
      <AdminPageHeader title="Site content" description="Homepage slides and the header image on each page." />

      <section id="homepage-slides" className="scroll-mt-6">
        <h2 className="mb-3 text-[15px] font-semibold">Homepage slides</h2>
        <div className="grid gap-4 xl:grid-cols-2">
          {slides.map((slide, slideIndex) => (
            <AdminForm id={`hero-slide-${slide.id}`} key={slide.id} action={saveHeroSlide} className={`${cardClass} space-y-4`}>
              <input type="hidden" name="id" value={slide.id} />
              <ImagePicker name="imageId" label="Slide image" media={media} selected={[slide.imageId]} required disabled={!canUpdate} eager={slideIndex === 0} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={adminLabelClass}>Title<input name="title" defaultValue={slide.title} required disabled={!canUpdate} className={field} /></label>
                <label className={adminLabelClass}>Subtitle<input name="subtitle" defaultValue={slide.subtitle ?? ""} disabled={!canUpdate} className={field} /></label>
              </div>
              <label className={adminLabelClass}>Description<textarea name="description" defaultValue={slide.description ?? ""} rows={2} disabled={!canUpdate} className={field} /></label>
              <label className={adminLabelClass}>Alt text<input name="altText" defaultValue={slide.altText} required disabled={!canUpdate} className={field} /></label>
              <ImageTreatment focalX={slide.focalX} focalY={slide.focalY} overlay={slide.overlay} disabled={!canUpdate} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={adminLabelClass}>Position<input name="sortOrder" type="number" defaultValue={slide.sortOrder} disabled={!canUpdate} className={field} /></label>
                <label className={`${adminCheckRowClass} items-center self-end`}><input name="enabled" type="checkbox" defaultChecked={slide.enabled} disabled={!canUpdate} /> Show on homepage</label>
              </div>
              {canUpdate && (
                <div className="flex items-center justify-between gap-3">
                  <SubmitButton className={adminButtonClass}>Save slide</SubmitButton>
                  <ConfirmButton formAction={deleteHeroSlide} formNoValidate confirmTitle="Delete this slide?" confirmText="This removes the slide from your home page. You can’t undo this." className={adminDangerButtonClass}>Delete</ConfirmButton>
                </div>
              )}
            </AdminForm>
          ))}

          {canUpdate && (
            <AdminForm id="hero-slide-new" action={saveHeroSlide} className={`${cardClass} space-y-4 border-dashed border-line-strong`}>
              <h3 className={adminPanelTitleClass}>New slide</h3>
              <ImagePicker name="imageId" label="Slide image" media={media} required />
              {sourceSlide && <p className="rounded-lg bg-mauve-pale/30 px-3 py-2 text-[13px] text-ink-soft">The live fallback uses <code>{sourceSlide.image}</code>. Upload or select that image before saving this slide.</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={adminLabelClass}>Title<input name="title" defaultValue={sourceSlide?.title ?? ""} required className={field} /></label>
                <label className={adminLabelClass}>Subtitle<input name="subtitle" defaultValue={sourceSlide?.subtitle ?? ""} className={field} /></label>
              </div>
              <label className={adminLabelClass}>Description<textarea name="description" defaultValue={sourceSlide?.description ?? ""} rows={2} className={field} /></label>
              <label className={adminLabelClass}>Alt text<input name="altText" defaultValue={sourceSlide?.alt ?? ""} required className={field} /></label>
              <ImageTreatment focalX={sourceSlide?.focalX ?? 50} focalY={sourceSlide?.focalY ?? 50} overlay={sourceSlide?.overlay ?? 52} />
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={adminLabelClass}>Position<input name="sortOrder" type="number" defaultValue={slides.length} className={field} /></label>
                <label className={`${adminCheckRowClass} items-center self-end`}><input name="enabled" type="checkbox" defaultChecked /> Show on homepage</label>
              </div>
              <SubmitButton className={adminButtonClass} pendingLabel="Creating…">Create slide</SubmitButton>
            </AdminForm>
          )}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-[15px] font-semibold">Page headers</h2>
        <div className="grid gap-4 xl:grid-cols-2">
          {PAGE_KEYS.map((pageKey) => {
            const header = headers.find((item) => item.pageKey === pageKey);
            return (
              <AdminForm id={`page-header-${pageKey}`} key={pageKey} action={savePageHeader} className={`${cardClass} space-y-4`}>
                <input type="hidden" name="pageKey" value={pageKey} />
                <h3 className={`${adminPanelTitleClass} capitalize`}>{pageKey.replace("-", " ")}</h3>
                <ImagePicker name="imageId" label={`${pageKey} header image`} media={media} selected={header ? [header.imageId] : []} required disabled={!canUpdate} />
                <label className={adminLabelClass}>Alt text<input name="altText" defaultValue={header?.altText ?? ""} required disabled={!canUpdate} className={field} /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={adminLabelClass}>Title override<input name="title" defaultValue={header?.title ?? ""} disabled={!canUpdate} className={field} /></label>
                  <label className={adminLabelClass}>Subtitle override<input name="subtitle" defaultValue={header?.subtitle ?? ""} disabled={!canUpdate} className={field} /></label>
                </div>
                <ImageTreatment focalX={header?.focalX ?? 50} focalY={header?.focalY ?? 50} overlay={header?.overlay ?? 20} disabled={!canUpdate} />
                {canUpdate && <SubmitButton className={adminButtonClass}>Save header</SubmitButton>}
              </AdminForm>
            );
          })}
        </div>
      </section>
    </div>
  );
}
