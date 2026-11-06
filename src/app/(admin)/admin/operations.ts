"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { canTransition, CONTACT_STATUSES, CONTACT_TRANSITIONS, CUSTOM_ORDER_STATUSES, CUSTOM_ORDER_TRANSITIONS, ORDER_STATUSES, ORDER_TRANSITIONS } from "@/lib/admin/workflows";

const baseUpdateSchema = z.object({
  id: z.string().cuid(),
  adminNotes: z.string().trim().max(4000),
});

export async function updateOrder(formData: FormData) {
  const principal = await requirePermission("orders.update");
  const parsed = baseUpdateSchema.extend({ status: z.enum(ORDER_STATUSES) }).parse({
    id: formData.get("id"),
    status: formData.get("status"),
    adminNotes: formData.get("adminNotes") ?? "",
  });
  const current = await prisma.order.findUniqueOrThrow({ where: { id: parsed.id }, select: { status: true, adminNotes: true, isRead: true } });
  if (!canTransition(ORDER_TRANSITIONS, current.status, parsed.status)) throw new Error("Invalid order status transition.");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: parsed.id }, data: { status: parsed.status, adminNotes: parsed.adminNotes || null, isRead: true } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "order.updated", entityType: "Order", entityId: parsed.id, beforeData: current, afterData: { status: parsed.status, adminNotes: parsed.adminNotes || null, isRead: true }, ...metadata } });
  });
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.id}`);
}

export async function updateCustomOrder(formData: FormData) {
  const principal = await requirePermission("custom_orders.update");
  const parsed = baseUpdateSchema.extend({ status: z.enum(CUSTOM_ORDER_STATUSES), assignedToId: z.string().cuid().optional().or(z.literal("")) }).parse({
    id: formData.get("id"),
    status: formData.get("status"),
    adminNotes: formData.get("adminNotes") ?? "",
    assignedToId: formData.get("assignedToId") ?? "",
  });
  const current = await prisma.customOrderRequest.findUniqueOrThrow({ where: { id: parsed.id }, select: { status: true, adminNotes: true, isRead: true, assignedToId: true } });
  if (!canTransition(CUSTOM_ORDER_TRANSITIONS, current.status, parsed.status)) throw new Error("Invalid custom-order status transition.");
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
  const principal = await requirePermission("contacts.update");
  const parsed = baseUpdateSchema.extend({ status: z.enum(CONTACT_STATUSES) }).parse({
    id: formData.get("id"),
    status: formData.get("status"),
    adminNotes: formData.get("adminNotes") ?? "",
  });
  const current = await prisma.contactSubmission.findUniqueOrThrow({ where: { id: parsed.id }, select: { status: true, adminNotes: true, isRead: true } });
  if (!canTransition(CONTACT_TRANSITIONS, current.status, parsed.status)) throw new Error("Invalid contact status transition.");
  const next = { status: parsed.status, adminNotes: parsed.adminNotes || null, isRead: true };
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.contactSubmission.update({ where: { id: parsed.id }, data: next });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "contact.updated", entityType: "ContactSubmission", entityId: parsed.id, beforeData: current, afterData: next, ...metadata } });
  });
  revalidatePath("/admin/contacts");
  revalidatePath(`/admin/contacts/${parsed.id}`);
}
