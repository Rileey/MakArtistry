"use server";

import { generateSecret, verify } from "otplib";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { decryptMfaSecret, encryptMfaSecret } from "@/lib/auth/secret-vault";

export async function beginMfaSetup() {
  const session = await requireSession();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (user.userType !== "STAFF" || user.status !== "ACTIVE" || !user.emailVerified) throw new Error("MFA enrolment is available only to verified active staff.");
  await prisma.user.update({ where: { id: user.id }, data: { mfaSecret: encryptMfaSecret(generateSecret()), mfaEnabled: false } });
  redirect("/staff/mfa");
}

export async function verifyMfaSetup(formData: FormData) {
  const session = await requireSession();
  const token = z.string().trim().regex(/^\d{6}$/).parse(formData.get("token"));
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (user.userType !== "STAFF" || !user.mfaSecret) throw new Error("Start MFA setup first.");
  const result = await verify({ secret: decryptMfaSecret(user.mfaSecret), token });
  if (!result.valid) throw new Error("The authenticator code is invalid.");
  await prisma.$transaction(async (tx) => { await tx.user.update({ where: { id: user.id }, data: { mfaEnabled: true } }); await tx.auditLog.create({ data: { actorId: user.id, action: "staff.mfa_enabled", entityType: "User", entityId: user.id, afterData: { mfaEnabled: true } } }); });
  redirect("/admin");
}
