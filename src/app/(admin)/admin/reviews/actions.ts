"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";

function refresh(slug: string) {
  revalidatePath(`/shop/${slug}`);
  revalidatePath("/admin/reviews");
  revalidatePath("/admin");
}

export async function moderateReview(formData: FormData) {
  const principal = await requirePermission("products.update");
  const id = z.string().cuid().parse(formData.get("id"));
  const status = z.enum(["APPROVED", "REJECTED"]).parse(formData.get("status"));
  const current = await prisma.productReview.findUniqueOrThrow({ where: { id }, include: { product: { select: { slug: true } } } });
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.productReview.update({ where: { id }, data: { status, moderatedAt: new Date() } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: `review.${status.toLowerCase()}`, entityType: "ProductReview", entityId: id, beforeData: { status: current.status }, afterData: { status }, ...metadata } });
  });
  refresh(current.product.slug);
}

export async function deleteReview(formData: FormData) {
  const principal = await requirePermission("products.update");
  const id = z.string().cuid().parse(formData.get("id"));
  const current = await prisma.productReview.findUniqueOrThrow({ where: { id }, include: { product: { select: { slug: true } } } });
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.productReview.delete({ where: { id } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "review.deleted", entityType: "ProductReview", entityId: id, beforeData: { rating: current.rating, status: current.status, productId: current.productId }, ...metadata } });
  });
  refresh(current.product.slug);
}
