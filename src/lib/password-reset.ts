import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { passwordProblem, type AccountType } from "@/lib/password-policy";

export const RESET_LIFETIME_MS = 30 * 60 * 1000;
export const RESETS_PER_HOUR = 3;

// Only the hash is stored, so a copy of the database cannot be used to reset anyone's password.
export const hashResetToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Links are built from the configured address, never from the request, so a forged Host header cannot redirect them.
export function resetLink(token: string) {
  const base = process.env.AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/reset-password?token=${token}`;
}

// Issues a link for an active account with a password. Returns nothing for anyone else, and the caller
// answers the same either way, so the form cannot be used to find out who has an account.
export async function issuePasswordReset(email: string, now = new Date()) {
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, name: true, status: true, passwordHash: true } });
  if (!user || user.status !== "ACTIVE" || !user.passwordHash) return null;
  const recent = await prisma.passwordResetToken.count({ where: { userId: user.id, createdAt: { gt: new Date(now.getTime() - 3_600_000) } } });
  if (recent >= RESETS_PER_HOUR) return null;
  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    // A new link replaces any earlier one still waiting.
    prisma.passwordResetToken.updateMany({ where: { userId: user.id, usedAt: null }, data: { usedAt: now } }),
    prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: hashResetToken(token), expiresAt: new Date(now.getTime() + RESET_LIFETIME_MS), createdAt: now } }),
  ]);
  return { to: user.email, name: user.name, link: resetLink(token) };
}

export async function findUsableReset(token: string, now = new Date()) {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  const reset = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashResetToken(token) }, include: { user: { select: { id: true, status: true, userType: true } } } });
  if (!reset || reset.usedAt || reset.expiresAt <= now || reset.user.status !== "ACTIVE") return null;
  return { id: reset.id, userId: reset.user.id, accountType: reset.user.userType as AccountType };
}

export type ResetOutcome = { ok: true } | { ok: false; reason: "expired" } | { ok: false; reason: "weak"; problem: string };

export async function completePasswordReset(token: string, password: string, now = new Date()): Promise<ResetOutcome> {
  const reset = await findUsableReset(token, now);
  if (!reset) return { ok: false, reason: "expired" };
  const problem = passwordProblem(password, reset.accountType);
  if (problem) return { ok: false, reason: "weak", problem };
  const passwordHash = await bcrypt.hash(password, 12);
  // Claiming the token inside the transaction means two tabs racing with the same link cannot both win.
  const claimed = await prisma.$transaction(async (tx) => {
    const { count } = await tx.passwordResetToken.updateMany({ where: { id: reset.id, usedAt: null }, data: { usedAt: now } });
    if (count === 0) return false;
    await tx.passwordResetToken.updateMany({ where: { userId: reset.userId, usedAt: null }, data: { usedAt: now } });
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash, failedLoginAttempts: 0, lockedUntil: null } });
    await tx.auditLog.create({ data: { actorId: reset.userId, action: "user.password_reset", entityType: "User", entityId: reset.userId } });
    return true;
  });
  return claimed ? { ok: true } : { ok: false, reason: "expired" };
}

export function resetEmail(name: string | null, link: string) {
  const greeting = name ? `Hi ${name.split(" ")[0]},` : "Hello,";
  const text = `${greeting}\n\nSomeone asked to reset the password for your MAK Artistry account. To choose a new password, open this link within 30 minutes:\n\n${link}\n\nIf you didn't ask for this, you can ignore this email. Your password stays the same.\n\nMAK Artistry`;
  const html = `<div style="font-family:Arial,sans-serif;color:#222121;line-height:1.6;max-width:480px">
<p>${greeting.replace(/[<>&"]/g, "")}</p>
<p>Someone asked to reset the password for your MAK Artistry account. To choose a new password, use this button within 30 minutes.</p>
<p><a href="${link}" style="display:inline-block;background:#a0628d;color:#ffffff;padding:12px 22px;text-decoration:none;border-radius:4px">Choose a new password</a></p>
<p style="font-size:13px;color:#6b6266">If you didn't ask for this, you can ignore this email. Your password stays the same.</p>
<p>MAK Artistry</p></div>`;
  return { subject: "Reset your MAK Artistry password", text, html };
}
