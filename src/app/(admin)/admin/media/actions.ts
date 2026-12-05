"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { isBuiltInLibrary, libraryFolder, libraryNameSchema } from "@/lib/media-libraries";
import { mediaFolderSchema } from "@/lib/media-validation";
import { removeObject } from "@/lib/storage";

const mediaSchema = z.object({ id: z.string().cuid(), altText: z.string().trim().max(300), folder: mediaFolderSchema.optional() });

export async function updateMedia(formData: FormData) {
  return formAction(() => writeUpdateMedia(formData));
}

async function writeUpdateMedia(formData: FormData) {
  const principal = await requirePermission("media.update");
  const parsed = mediaSchema.parse({ id: formData.get("id"), altText: formData.get("altText") ?? "", folder: formData.get("folder") ?? undefined });
  const current = await prisma.mediaAsset.findUniqueOrThrow({ where: { id: parsed.id }, select: { altText: true, kind: true, folder: true } });
  if (current.kind === "IMAGE" && !parsed.altText) throw new FormError("Alt text is required for this image.");
  // Moving a file only relabels it. Its stored address stays the same, so nothing that uses it breaks.
  const folder = parsed.folder ?? current.folder;
  if (folder !== current.folder && !(await prisma.mediaLibrary.findUnique({ where: { folder } }))) throw new FormError("That library no longer exists. Choose another.");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.mediaAsset.update({ where: { id: parsed.id }, data: { altText: parsed.altText, folder } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "media.updated", entityType: "MediaAsset", entityId: parsed.id, beforeData: { altText: current.altText, folder: current.folder }, afterData: { altText: parsed.altText, folder }, ...metadata } });
  });
  revalidatePath("/admin/media");
}

export async function deleteMedia(formData: FormData) {
  const principal = await requirePermission("media.delete");
  const id = z.string().cuid().parse(formData.get("id"));
  const asset = await prisma.mediaAsset.findUniqueOrThrow({ where: { id }, include: { _count: { select: { productImages: true, blogCovers: true, heroSlides: true, pageHeaders: true } } } });
  const references = Object.values(asset._count).reduce((sum, count) => sum + count, 0);
  // Page content, article bodies and product colour photos hold the address itself rather than a link to the record.
  const [contentRows, posts, products] = await Promise.all([
    prisma.contentItem.findMany({ select: { data: true } }),
    prisma.blogPost.findMany({ select: { body: true } }),
    prisma.product.findMany({ select: { fields: true } }),
  ]);
  const usedInContent = [...contentRows.map(({ data }) => data), ...posts.map(({ body }) => body), ...products.map(({ fields }) => fields)].some((value) => JSON.stringify(value).includes(asset.secureUrl));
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

export async function createMediaLibrary(formData: FormData) {
  return formAction(() => writeCreateMediaLibrary(formData));
}

async function writeCreateMediaLibrary(formData: FormData) {
  const principal = await requirePermission("media.update");
  const parsed = libraryNameSchema.safeParse(formData.get("name") ?? "");
  if (!parsed.success) throw new FormError(parsed.error.issues[0].message);
  const folder = libraryFolder(parsed.data);
  if (!folder) throw new FormError("Use letters or numbers in the library name.");
  const clash = await prisma.mediaLibrary.findFirst({ where: { OR: [{ folder }, { name: { equals: parsed.data, mode: "insensitive" } }] } });
  if (clash) throw new FormError(`There is already a library called ${clash.name}.`);
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    const library = await tx.mediaLibrary.create({ data: { name: parsed.data, folder } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "media_library.created", entityType: "MediaLibrary", entityId: library.id, afterData: { name: library.name, folder }, ...metadata } });
  });
  revalidatePath("/admin/media");
}

export async function renameMediaLibrary(formData: FormData) {
  return formAction(() => writeRenameMediaLibrary(formData));
}

// Only the name changes. The folder stays, because the files already stored there keep their addresses.
async function writeRenameMediaLibrary(formData: FormData) {
  const principal = await requirePermission("media.update");
  const id = z.string().min(1).max(40).parse(formData.get("id"));
  const parsed = libraryNameSchema.safeParse(formData.get("name") ?? "");
  if (!parsed.success) throw new FormError(parsed.error.issues[0].message);
  const current = await prisma.mediaLibrary.findUniqueOrThrow({ where: { id } });
  const clash = await prisma.mediaLibrary.findFirst({ where: { id: { not: id }, name: { equals: parsed.data, mode: "insensitive" } } });
  if (clash) throw new FormError(`There is already a library called ${clash.name}.`);
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.mediaLibrary.update({ where: { id }, data: { name: parsed.data } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "media_library.renamed", entityType: "MediaLibrary", entityId: id, beforeData: { name: current.name }, afterData: { name: parsed.data }, ...metadata } });
  });
  revalidatePath("/admin/media");
}

export async function deleteMediaLibrary(formData: FormData) {
  return formAction(() => writeDeleteMediaLibrary(formData));
}

async function writeDeleteMediaLibrary(formData: FormData) {
  const principal = await requirePermission("media.delete");
  const id = z.string().min(1).max(40).parse(formData.get("id"));
  const library = await prisma.mediaLibrary.findUniqueOrThrow({ where: { id } });
  if (isBuiltInLibrary(library.folder)) throw new FormError(`${library.name} is one of the starting libraries and stays.`);
  if (await prisma.mediaAsset.count({ where: { folder: library.folder } })) throw new FormError(`Move or delete the files in ${library.name} first.`);
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.mediaLibrary.delete({ where: { id } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "media_library.deleted", entityType: "MediaLibrary", entityId: id, beforeData: { name: library.name, folder: library.folder }, ...metadata } });
  });
  revalidatePath("/admin/media");
  redirect("/admin/media");
}
