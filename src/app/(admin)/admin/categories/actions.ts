"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { normalizeCategoryTabs } from "@/lib/category-tabs";

const schema = z.object({ id: z.string().cuid().optional().or(z.literal("")), name: z.string().trim().min(2).max(120), description: z.string().trim().max(300), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), status: z.enum(["ACTIVE", "ARCHIVED"]), tabs: z.string().max(2000), variant: z.enum(["editorial", "commerce"]) });

export async function saveCategory(formData: FormData) {
  return formAction(() => writeSaveCategory(formData));
}

async function writeSaveCategory(formData: FormData) {
  const principal = await requirePermission("categories.manage");
  const parsed = schema.parse({ id: formData.get("id") ?? "", name: formData.get("name"), description: formData.get("description") ?? "", slug: formData.get("slug"), status: formData.get("status"), tabs: formData.get("tabs") ?? "", variant: formData.get("variant") });
  const tabs = normalizeCategoryTabs(parsed.tabs.split(","));
  const current = parsed.id ? await prisma.productCategory.findUniqueOrThrow({ where: { id: parsed.id } }) : null;
  if (parsed.status === "ARCHIVED" && current && await prisma.product.count({ where: { categoryId: current.id, status: { not: "ARCHIVED" } } })) throw new FormError("Archive or move active products before archiving their category.");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => { const saved = current ? await tx.productCategory.update({ where: { id: current.id }, data: { name: parsed.name, description: parsed.description, slug: parsed.slug, status: parsed.status, tabs, variant: parsed.variant } }) : await tx.productCategory.create({ data: { name: parsed.name, description: parsed.description, slug: parsed.slug, status: parsed.status, tabs, variant: parsed.variant, sortOrder: await tx.productCategory.count() } }); await tx.auditLog.create({ data: { actorId: principal.id, action: current ? "category.updated" : "category.created", entityType: "ProductCategory", entityId: saved.id, beforeData: current ? { name: current.name, slug: current.slug, status: current.status } : undefined, afterData: { name: saved.name, slug: saved.slug, status: saved.status }, ...metadata } }); });
  revalidatePath("/admin/categories"); revalidatePath("/shop"); revalidatePath("/shop/category/[slug]", "page");
}
