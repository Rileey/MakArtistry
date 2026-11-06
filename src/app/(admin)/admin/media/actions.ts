"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { removeObject } from "@/lib/storage";

const mediaSchema = z.object({ id: z.string().cuid(), altText: z.string().trim().max(300) });

export async function updateMedia(formData: FormData) {
  return formAction(() => writeUpdateMedia(formData));
}

async function writeUpdateMedia(formData: FormData) {
  const principal = await requirePermission("media.update");
  const parsed = mediaSchema.parse({ id: formData.get("id"), altText: formData.get("altText") ?? "" });
  const current = await prisma.mediaAsset.findUniqueOrThrow({ where: { id: parsed.id }, select: { altText: true, kind: true } });
  if (current.kind === "IMAGE" && !parsed.altText) throw new FormError("Alt text is required for this image.");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.mediaAsset.update({ where: { id: parsed.id }, data: { altText: parsed.altText } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "media.updated", entityType: "MediaAsset", entityId: parsed.id, beforeData: { altText: current.altText }, afterData: { altText: parsed.altText }, ...metadata } });
  });
  revalidatePath("/admin/media");
}

export async function deleteMedia(formData: FormData) {
  const principal = await requirePermission("media.delete");
  const id = z.string().cuid().parse(formData.get("id"));
  const asset = await prisma.mediaAsset.findUniqueOrThrow({ where: { id }, include: { _count: { select: { productImages: true, blogCovers: true, heroSlides: true, pageHeaders: true } } } });
  const references = Object.values(asset._count).reduce((sum, count) => sum + count, 0);
  const contentRows = await prisma.contentItem.findMany({ select: { data: true } });
  const usedInContent = contentRows.some(({ data }) => JSON.stringify(data).includes(asset.secureUrl));
  if (references > 0 || usedInContent) throw new FormError("This asset is still referenced. Replace or remove every usage before deleting it.");
  // Imported images live in public/images, so only uploaded files have a stored copy to remove.
  if (asset.providerKey.startsWith("supabase/")) await removeObject(asset.providerKey.slice("supabase/".length));
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.mediaAsset.delete({ where: { id } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "media.deleted", entityType: "MediaAsset", entityId: id, beforeData: { providerKey: asset.providerKey, secureUrl: asset.secureUrl, kind: asset.kind }, ...metadata } });
  });
  revalidatePath("/admin/media");
}
