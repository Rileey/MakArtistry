"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";

const commonImageSchema = z.object({ imageId: z.string().cuid(), altText: z.string().trim().min(1).max(300), focalX: z.coerce.number().int().min(0).max(100), focalY: z.coerce.number().int().min(0).max(100), overlay: z.coerce.number().int().min(0).max(90) });

export async function saveHeroSlide(formData: FormData) {
  return formAction(() => writeSaveHeroSlide(formData));
}

async function writeSaveHeroSlide(formData: FormData) {
  const principal = await requirePermission("site_content.update");
  const parsed = commonImageSchema.extend({ id: z.string().cuid().optional().or(z.literal("")), title: z.string().trim().min(1).max(180), subtitle: z.string().trim().max(220), description: z.string().trim().max(500), enabled: z.boolean(), sortOrder: z.coerce.number().int().min(0).max(1000) }).parse({ id: formData.get("id") ?? "", imageId: formData.get("imageId"), altText: formData.get("altText"), title: formData.get("title"), subtitle: formData.get("subtitle") ?? "", description: formData.get("description") ?? "", enabled: formData.get("enabled") === "on", sortOrder: formData.get("sortOrder"), focalX: formData.get("focalX"), focalY: formData.get("focalY"), overlay: formData.get("overlay") });
  const current = parsed.id ? await prisma.homeHeroSlide.findUniqueOrThrow({ where: { id: parsed.id } }) : null;
  if (current?.enabled && !parsed.enabled && await prisma.homeHeroSlide.count({ where: { enabled: true, id: { not: current.id } } }) === 0) throw new FormError("At least one homepage hero slide must remain enabled.");
  const image = await prisma.mediaAsset.findFirst({ where: { id: parsed.imageId, kind: "IMAGE" } }); if (!image) throw new FormError("Select a valid image.");
  const payload = { imageId: parsed.imageId, altText: parsed.altText, title: parsed.title, subtitle: parsed.subtitle || null, description: parsed.description || null, enabled: parsed.enabled, sortOrder: parsed.sortOrder, focalX: parsed.focalX, focalY: parsed.focalY, overlay: parsed.overlay, updatedById: principal.id };
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => { const saved = current ? await tx.homeHeroSlide.update({ where: { id: current.id }, data: payload }) : await tx.homeHeroSlide.create({ data: payload }); await tx.auditLog.create({ data: { actorId: principal.id, action: current ? "hero_slide.updated" : "hero_slide.created", entityType: "HomeHeroSlide", entityId: saved.id, beforeData: current ? { title: current.title, enabled: current.enabled, sortOrder: current.sortOrder } : undefined, afterData: { title: saved.title, enabled: saved.enabled, sortOrder: saved.sortOrder }, ...metadata } }); });
  revalidatePath("/"); revalidatePath("/admin/site-content");
}

export async function deleteHeroSlide(formData: FormData) {
  const principal = await requirePermission("site_content.update"); const id = z.string().cuid().parse(formData.get("id")); const slide = await prisma.homeHeroSlide.findUniqueOrThrow({ where: { id } });
  if (slide.enabled && await prisma.homeHeroSlide.count({ where: { enabled: true } }) <= 1) throw new FormError("At least one homepage hero slide must remain enabled.");
  const metadata = await requestAuditMetadata(); await prisma.$transaction(async (tx) => { await tx.homeHeroSlide.delete({ where: { id } }); await tx.auditLog.create({ data: { actorId: principal.id, action: "hero_slide.deleted", entityType: "HomeHeroSlide", entityId: id, beforeData: { title: slide.title, enabled: slide.enabled }, ...metadata } }); }); revalidatePath("/"); revalidatePath("/admin/site-content");
}

export async function savePageHeader(formData: FormData) {
  return formAction(() => writeSavePageHeader(formData));
}

async function writeSavePageHeader(formData: FormData) {
  const principal = await requirePermission("site_content.update");
  const parsed = commonImageSchema.extend({ pageKey: z.enum(["contact", "custom-order", "faq", "shop", "blog"]), title: z.string().trim().max(180), subtitle: z.string().trim().max(300) }).parse({ pageKey: formData.get("pageKey"), imageId: formData.get("imageId"), altText: formData.get("altText"), title: formData.get("title") ?? "", subtitle: formData.get("subtitle") ?? "", focalX: formData.get("focalX"), focalY: formData.get("focalY"), overlay: formData.get("overlay") });
  const image = await prisma.mediaAsset.findFirst({ where: { id: parsed.imageId, kind: "IMAGE" } }); if (!image) throw new FormError("Select a valid image.");
  const current = await prisma.pageHeader.findUnique({ where: { pageKey: parsed.pageKey } }); const payload = { imageId: parsed.imageId, altText: parsed.altText, title: parsed.title || null, subtitle: parsed.subtitle || null, focalX: parsed.focalX, focalY: parsed.focalY, overlay: parsed.overlay, updatedById: principal.id };
  const metadata = await requestAuditMetadata(); const saved = await prisma.pageHeader.upsert({ where: { pageKey: parsed.pageKey }, create: { pageKey: parsed.pageKey, ...payload }, update: payload }); await prisma.auditLog.create({ data: { actorId: principal.id, action: current ? "page_header.updated" : "page_header.created", entityType: "PageHeader", entityId: saved.id, beforeData: current ? { pageKey: current.pageKey, imageId: current.imageId } : undefined, afterData: { pageKey: saved.pageKey, imageId: saved.imageId }, ...metadata } }); revalidatePath(`/${parsed.pageKey}`); revalidatePath("/admin/site-content");
}
