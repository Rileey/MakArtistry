"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { UNTRACKED_STOCK } from "@/lib/inventory";
import { canTransition, CONTACT_STATUSES, CONTACT_TRANSITIONS, CUSTOM_ORDER_STATUSES, CUSTOM_ORDER_TRANSITIONS, ORDER_STATUSES, ORDER_TRANSITIONS } from "@/lib/admin/workflows";

// Reverses what checkout took. A product marked unavailable by staff stays that way, because only selling out flips it back on here.
async function returnStock(tx: Prisma.TransactionClient, orderId: string) {
  const items = await tx.orderItem.findMany({ where: { orderId }, select: { productSlug: true, quantity: true } });
  for (const { productSlug, quantity } of items) {
    const product = await tx.product.findUnique({ where: { slug: productSlug }, select: { availableQuantity: true } });
    if (!product || product.availableQuantity >= UNTRACKED_STOCK) continue;
    await tx.product.update({ where: { slug: productSlug }, data: { availableQuantity: { increment: quantity }, ...(product.availableQuantity === 0 ? { isAvailable: true } : {}) } });
  }
}

const baseUpdateSchema = z.object({
  id: z.string().cuid(),
  adminNotes: z.string().trim().max(4000),
});

export async function updateOrder(formData: FormData) {
  return formAction(() => writeUpdateOrder(formData));
}

async function writeUpdateOrder(formData: FormData) {
  const principal = await requirePermission("orders.update");
  const parsed = baseUpdateSchema.extend({ status: z.enum(ORDER_STATUSES) }).parse({
    id: formData.get("id"),
    status: formData.get("status"),
    adminNotes: formData.get("adminNotes") ?? "",
  });
  const current = await prisma.order.findUniqueOrThrow({ where: { id: parsed.id }, select: { status: true, adminNotes: true, isRead: true } });
  if (!canTransition(ORDER_TRANSITIONS, current.status, parsed.status)) throw new FormError("Invalid order status transition.");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: parsed.id }, data: { status: parsed.status, adminNotes: parsed.adminNotes || null, isRead: true } });
    if (parsed.status === "CANCELLED" && current.status !== "CANCELLED") await returnStock(tx, parsed.id);
    await tx.auditLog.create({ data: { actorId: principal.id, action: "order.updated", entityType: "Order", entityId: parsed.id, beforeData: current, afterData: { status: parsed.status, adminNotes: parsed.adminNotes || null, isRead: true }, ...metadata } });
  });
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.id}`);
}

export async function updateCustomOrder(formData: FormData) {
  return formAction(() => writeUpdateCustomOrder(formData));
}

async function writeUpdateCustomOrder(formData: FormData) {
  const principal = await requirePermission("custom_orders.update");
  const parsed = baseUpdateSchema.extend({ status: z.enum(CUSTOM_ORDER_STATUSES), assignedToId: z.string().cuid().optional().or(z.literal("")) }).parse({
    id: formData.get("id"),
    status: formData.get("status"),
    adminNotes: formData.get("adminNotes") ?? "",
    assignedToId: formData.get("assignedToId") ?? "",
  });
  const current = await prisma.customOrderRequest.findUniqueOrThrow({ where: { id: parsed.id }, select: { status: true, adminNotes: true, isRead: true, assignedToId: true } });
  if (!canTransition(CUSTOM_ORDER_TRANSITIONS, current.status, parsed.status)) throw new FormError("Invalid custom-order status transition.");
  const next = { status: parsed.status, adminNotes: parsed.adminNotes || null, assignedToId: parsed.assignedToId || null, isRead: true };
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.customOrderRequest.update({ where: { id: parsed.id }, data: next });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "custom_order.updated", entityType: "CustomOrderRequest", entityId: parsed.id, beforeData: current, afterData: next, ...metadata } });
  });
  revalidatePath("/admin");
  revalidatePath("/admin/custom-orders");
  revalidatePath(`/admin/custom-orders/${parsed.id}`);
}

export async function updateContact(formData: FormData) {
  return formAction(() => writeUpdateContact(formData));
}

async function writeUpdateContact(formData: FormData) {
  const principal = await requirePermission("contacts.update");
  const parsed = baseUpdateSchema.extend({ status: z.enum(CONTACT_STATUSES) }).parse({
    id: formData.get("id"),
    status: formData.get("status"),
    adminNotes: formData.get("adminNotes") ?? "",
  });
  const current = await prisma.contactSubmission.findUniqueOrThrow({ where: { id: parsed.id }, select: { status: true, adminNotes: true, isRead: true } });
  if (!canTransition(CONTACT_TRANSITIONS, current.status, parsed.status)) throw new FormError("Invalid contact status transition.");
  const next = { status: parsed.status, adminNotes: parsed.adminNotes || null, isRead: true };
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.contactSubmission.update({ where: { id: parsed.id }, data: next });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "contact.updated", entityType: "ContactSubmission", entityId: parsed.id, beforeData: current, afterData: next, ...metadata } });
  });
  revalidatePath("/admin/contacts");
  revalidatePath(`/admin/contacts/${parsed.id}`);
}
