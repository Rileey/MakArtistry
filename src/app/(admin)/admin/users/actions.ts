"use server";

import { formAction } from "@/lib/admin/form-action";
import { FormError } from "@/lib/form-error";
import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requestAuditMetadata } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";

const inviteSchema = z.object({ email: z.string().trim().toLowerCase().email(), roleId: z.string().cuid() });

export async function inviteStaff(formData: FormData) {
  return formAction(() => writeInviteStaff(formData));
}

async function writeInviteStaff(formData: FormData) {
  const principal = await requirePermission("users.invite");
  const parsed = inviteSchema.parse({ email: formData.get("email"), roleId: formData.get("roleId") });
  const role = await prisma.role.findUniqueOrThrow({ where: { id: parsed.roleId } });
  if (role.key === "USER") throw new FormError("The customer role cannot be used for a staff invitation.");
  if (role.key === "OWNER" && !principal.roleKeys.includes("OWNER")) throw new FormError("Only an owner can invite another owner.");

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.staffInvite.updateMany({ where: { email: parsed.email, acceptedAt: null }, data: { expiresAt: new Date() } });
    const invite = await tx.staffInvite.create({ data: { email: parsed.email, roleId: parsed.roleId, invitedById: principal.id, tokenHash, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "staff.invited", entityType: "StaffInvite", entityId: invite.id, afterData: { email: parsed.email, role: role.key, expiresInHours: 48 }, ...metadata } });
  });
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  redirect(`/admin/users?invite=${encodeURIComponent(`${origin}/staff/accept-invite?token=${token}`)}`);
}

const updateUserSchema = z.object({ userId: z.string().cuid(), roleId: z.string().cuid(), status: z.enum(["ACTIVE", "SUSPENDED"]) });

export async function updateStaff(formData: FormData) {
  return formAction(() => writeUpdateStaff(formData));
}

async function writeUpdateStaff(formData: FormData) {
  const principal = await requirePermission("users.update");
  const parsed = updateUserSchema.parse({ userId: formData.get("userId"), roleId: formData.get("roleId"), status: formData.get("status") });
  const [target, nextRole] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: parsed.userId }, include: { roles: { include: { role: true } } } }),
    prisma.role.findUniqueOrThrow({ where: { id: parsed.roleId } }),
  ]);
  if (target.userType !== "STAFF" || nextRole.key === "USER") throw new FormError("Invalid staff role assignment.");
  if (nextRole.key === "OWNER" && !principal.roleKeys.includes("OWNER")) throw new FormError("Only an owner can assign the owner role.");
  const currentlyOwner = target.roles.some(({ role }) => role.key === "OWNER");
  if (currentlyOwner && (nextRole.key !== "OWNER" || parsed.status !== "ACTIVE")) {
    const activeOwners = await prisma.user.count({ where: { id: { not: target.id }, userType: "STAFF", status: "ACTIVE", roles: { some: { role: { key: "OWNER" } } } } });
    if (activeOwners === 0) throw new FormError("The final active owner cannot be suspended or demoted.");
  }
  const metadata = await requestAuditMetadata();
  await prisma.$transaction(async (tx) => {
    await tx.userRole.deleteMany({ where: { userId: target.id } });
    await tx.userRole.create({ data: { userId: target.id, roleId: nextRole.id } });
    await tx.user.update({ where: { id: target.id }, data: { status: parsed.status } });
    await tx.auditLog.create({ data: { actorId: principal.id, action: "staff.updated", entityType: "User", entityId: target.id, beforeData: { status: target.status, roles: target.roles.map(({ role }) => role.key) }, afterData: { status: parsed.status, roles: [nextRole.key] }, ...metadata } });
  });
  revalidatePath("/admin/users");
}
