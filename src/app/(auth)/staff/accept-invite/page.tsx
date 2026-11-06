import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { AdminPageHeader, adminButtonClass, adminInputClass } from "@/components/admin/AdminUI";
import { prisma } from "@/lib/db";
import { acceptStaffInvite } from "./actions";

export const metadata: Metadata = { title: "Accept staff invitation" };

export default async function AcceptInvitePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  const tokenHash = token ? createHash("sha256").update(token).digest("hex") : "missing";
  const invite = await prisma.staffInvite.findUnique({ where: { tokenHash }, include: { role: true } });
  const valid = Boolean(invite && !invite.acceptedAt && invite.expiresAt > new Date());
  if (!valid || !invite) return <div className="z-10 w-full max-w-md rounded-xl border border-line bg-canvas/90 p-6"><AdminPageHeader title="Invitation unavailable" description="This staff invitation is invalid, expired, or has already been used." /></div>;
  return <div className="z-10 w-full max-w-md rounded-xl border border-line bg-canvas/90 p-6"><AdminPageHeader title="Join the admin team" description={`Accept the ${invite.role.name} invitation for ${invite.email}.`} /><form action={acceptStaffInvite} className="space-y-4"><input type="hidden" name="token" value={token} /><label className="block text-sm font-medium">Name<input name="name" required minLength={2} className={`mt-1 ${adminInputClass}`} /></label><label className="block text-sm font-medium">Password<input name="password" type="password" required minLength={14} autoComplete="new-password" className={`mt-1 ${adminInputClass}`} /><span className="mt-1 block text-xs text-ink-soft">At least 14 characters with upper/lowercase letters and a number.</span></label><label className="block text-sm font-medium">Confirm password<input name="confirm" type="password" required minLength={14} autoComplete="new-password" className={`mt-1 ${adminInputClass}`} /></label><button className={adminButtonClass}>Accept invitation</button></form></div>;
}
