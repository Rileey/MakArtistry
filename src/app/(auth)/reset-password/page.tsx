import type { Metadata } from "next";
import { ExpiredLink, ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { findUsableReset } from "@/lib/password-reset";

// The token is in the address, so this page never sends it on to another site.
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  const reset = await findUsableReset(token);
  if (!reset) return <ExpiredLink />;
  return <ResetPasswordForm token={token} accountType={reset.accountType} />;
}
