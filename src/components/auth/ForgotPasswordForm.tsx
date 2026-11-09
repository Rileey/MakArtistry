"use client";

import Link from "next/link";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { FloatingInput, SubmitButton } from "@/components/shared/FloatingFields";
import { LIMIT_MESSAGE } from "@/lib/rate-limit-message";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setState("sending");
    try {
      const response = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      if (response.ok) return setState("sent");
      setError(response.status === 429 ? LIMIT_MESSAGE : response.status === 422 ? "Enter the email address you signed up with." : "Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setState("idle");
  }

  if (state === "sent") {
    return (
      <div className="z-10 w-full max-w-md" role="status">
        <span className="flex size-12 items-center justify-center rounded-full bg-mauve-pale text-mauve-deep">
          <MailCheck className="size-6" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-medium md:text-3xl">Check your email</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft md:text-base">
          If there&apos;s an account for <span className="font-medium text-ink">{email}</span>, we&apos;ve sent it a link to choose a new password. The link works for 30 minutes.
        </p>
        <p className="mt-4 text-sm text-ink-soft">Nothing arrived? Check your spam folder, or <button type="button" onClick={() => setState("idle")} className="font-medium text-mauve-deep underline underline-offset-2">try again</button>.</p>
        <Link href="/login" className="mt-8 inline-block text-sm font-medium hover:underline">Back to log in</Link>
      </div>
    );
  }

  return (
    <>
      <div className="z-10 flex w-full max-w-md flex-col gap-1">
        <h1 className="text-left font-display text-2xl font-medium md:text-3xl">Forgot your password?</h1>
        <p className="text-sm font-normal text-ink-soft md:text-base">Enter the email you signed up with and we&apos;ll send you a link to choose a new one.</p>
      </div>
      <div className="z-10 w-full max-w-md">
        <form method="post" onSubmit={submit}>
          <FloatingInput id="email" label="Email" type="email" autoComplete="email" autoFocus value={email} onChange={setEmail} />
          {error && <p className="mb-4 text-sm text-red-700" role="alert">{error}</p>}
          <SubmitButton>{state === "sending" ? "Sending…" : "Send reset link"}</SubmitButton>
        </form>
        <p className="mt-6 text-center text-sm">
          Remembered it? <Link href="/login" className="font-medium hover:underline focus:underline">Log in</Link>
        </p>
      </div>
    </>
  );
}
