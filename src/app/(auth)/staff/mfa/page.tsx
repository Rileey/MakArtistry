import { generateURI } from "otplib";
import { AdminPageHeader, adminButtonClass, adminInputClass } from "@/components/admin/AdminUI";
import { requireSession } from "@/lib/auth/dal";
import { prisma } from "@/lib/db";
import { beginMfaSetup, verifyMfaSetup } from "./actions";
import { decryptMfaSecret } from "@/lib/auth/secret-vault";

export default async function MfaSetupPage() {
  const session = await requireSession();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (user.userType !== "STAFF") return <div className="z-10 w-full max-w-md rounded-xl border border-line bg-canvas/90 p-6"><AdminPageHeader title="Staff security only" description="Customer accounts do not use the admin MFA enrolment flow." /></div>;
  if (user.mfaEnabled) return <div className="z-10 w-full max-w-md rounded-xl border border-line bg-canvas/90 p-6"><AdminPageHeader title="MFA enabled" description="Your staff account is protected by an authenticator code." /><a href="/admin" className={adminButtonClass}>Continue to admin</a></div>;
  if (!user.mfaSecret) return <div className="z-10 w-full max-w-md rounded-xl border border-line bg-canvas/90 p-6"><AdminPageHeader title="Protect your staff account" description="Owners must enable time-based one-time-password MFA before entering the admin area." /><form action={beginMfaSetup}><button className={adminButtonClass}>Begin MFA setup</button></form></div>;
  const secret = decryptMfaSecret(user.mfaSecret);
  const uri = generateURI({ issuer: "Mak Artistry", label: user.email, secret });
  return <div className="z-10 w-full max-w-lg rounded-xl border border-line bg-canvas/90 p-6"><AdminPageHeader title="Add Mak Artistry to your authenticator" description="Enter the secret manually or use the otpauth URI in a compatible authenticator, then confirm a six-digit code." /><div className="rounded-lg bg-canvas-soft p-4"><p className="text-xs font-semibold uppercase text-ink-soft">Secret</p><code className="mt-1 block break-all text-sm">{secret}</code><details className="mt-3"><summary className="cursor-pointer text-xs text-mauve-deep">Show otpauth URI</summary><code className="mt-2 block break-all text-xs">{uri}</code></details></div><form action={verifyMfaSetup} className="mt-5 space-y-4"><label className="block text-sm font-medium">Six-digit authenticator code<input name="token" inputMode="numeric" pattern="[0-9]{6}" required autoComplete="one-time-code" className={`mt-1 ${adminInputClass}`} /></label><button className={adminButtonClass}>Verify and enable MFA</button></form></div>;
}
