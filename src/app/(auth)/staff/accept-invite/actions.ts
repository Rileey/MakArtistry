"use server";

import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";

const schema = z.object({ token: z.string().min(20).max(200), name: z.string().trim().min(2).max(100), password: z.string().min(14).max(200).regex(/[a-z]/).regex(/[A-Z]/).regex(/\d/), confirm: z.string() }).refine((value) => value.password === value.confirm, { path: ["confirm"], message: "Passwords do not match" });

export async function acceptStaffInvite(formData: FormData) {
  const parsed = schema.parse({ token: formData.get("token"), name: formData.get("name"), password: formData.get("password"), confirm: formData.get("confirm") });
  const tokenHash = createHash("sha256").update(parsed.token).digest("hex");
  const invite = await prisma.staffInvite.findUnique({ where: { tokenHash }, include: { role: true } });
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date() || invite.role.key === "USER") throw new Error("This invitation is invalid or has expired.");
  const passwordHash = await bcrypt.hash(parsed.password, 12);
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.upsert({ where: { email: invite.email }, create: { email: invite.email, name: parsed.name, passwordHash, emailVerified: new Date(), userType: "STAFF", status: "ACTIVE" }, update: { name: parsed.name, passwordHash, emailVerified: new Date(), userType: "STAFF", status: "ACTIVE" } });
    await tx.userRole.deleteMany({ where: { userId: user.id } });
    await tx.userRole.create({ data: { userId: user.id, roleId: invite.roleId } });
    await tx.staffInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });
    await tx.auditLog.create({ data: { actorId: user.id, action: "staff.invite_accepted", entityType: "User", entityId: user.id, afterData: { email: user.email, role: invite.role.key } } });
  });
  redirect("/login");
}
