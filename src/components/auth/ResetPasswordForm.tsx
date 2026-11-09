"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FloatingPasswordInput, SubmitButton } from "@/components/shared/FloatingFields";
import { LIMIT_MESSAGE } from "@/lib/rate-limit-message";
import { passwordHint, passwordProblem, type AccountType } from "@/lib/password-policy";

export function ResetPasswordForm({ token, accountType }: { token: string; accountType: AccountType }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    // The same rules as the server, so most mistakes show before anything is sent.
    const problem = passwordProblem(password, accountType) ?? (password !== confirm ? "The two passwords don't match." : null);
    if (problem) return setError(problem);
    setError(null);
    setSaving(true);
    try {
      const response = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password, confirm }) });
      if (response.ok) {
        router.replace("/login?reset=1");
        return;
      }
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (response.status === 410) setExpired(true);
      setError(response.status === 429 ? LIMIT_MESSAGE : body.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setSaving(false);
  }

  if (expired) return <ExpiredLink />;

  return (
    <>
      <div className="z-10 flex w-full max-w-md flex-col gap-1">
        <h1 className="text-left font-display text-2xl font-medium md:text-3xl">Choose a new password</h1>
        <p className="text-sm font-normal text-ink-soft md:text-base">{passwordHint(accountType)}</p>
      </div>
      <div className="z-10 w-full max-w-md">
        {/* The browser's own length check would quote a different minimum, so the site's rules speak instead. */}
        <form method="post" noValidate onSubmit={submit}>
          <input type="text" name="username" autoComplete="username" value="" readOnly hidden />
          <FloatingPasswordInput id="password" label="New password" autoComplete="new-password" value={password} onChange={setPassword} />
          <FloatingPasswordInput id="confirm" label="Confirm new password" autoComplete="new-password" value={confirm} onChange={setConfirm} />
          {error && <p className="mb-4 text-sm text-red-700" role="alert">{error}</p>}
          <SubmitButton>{saving ? "Saving…" : "Save new password"}</SubmitButton>
        </form>
      </div>
    </>
  );
}

export function ExpiredLink() {
  return (
    <div className="z-10 w-full max-w-md">
      <h1 className="font-display text-2xl font-medium md:text-3xl">This link has expired</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft md:text-base">Reset links work once, for 30 minutes. Ask for a new one and use the latest email.</p>
      <Link href="/forgot-password" className="mt-6 inline-flex w-full items-center justify-center rounded bg-gradient-to-br from-mauve via-mauve-hover to-mauve-deep px-7 py-3 text-sm font-medium uppercase tracking-wider text-canvas transition duration-500 hover:bg-gradient-to-tl">Send a new link</Link>
      <Link href="/login" className="mt-6 inline-block text-sm font-medium hover:underline">Back to log in</Link>
    </div>
  );
}
