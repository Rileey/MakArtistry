"use client";

import Link from "next/link";
import { getSession, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getLoginDestination } from "@/lib/auth/login-destination";
import {
  FloatingInput,
  FloatingPasswordInput,
  SubmitButton,
} from "@/components/shared/FloatingFields";

export function LoginForm({ notice }: { notice?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await signIn("credentials", {
      email,
      password,
      mfaCode,
      redirect: false,
    });
    setSubmitting(false);
    if (result?.error) {
      setError("The email, password, or authenticator code was not accepted.");
      return;
    }
    const session = await getSession();
    router.push(getLoginDestination(session?.user?.userType));
    router.refresh();
  }

  return (
    <>
      <div className="z-10 flex w-full max-w-md flex-col gap-1">
        <h1 className="text-left font-display text-2xl font-medium md:text-3xl">Log in</h1>
        <p className="text-sm font-normal text-ink-soft md:text-base">
          Welcome back, Please sign in to continue
        </p>
      </div>
      <div className="z-10 w-full max-w-md">
        {notice && <p role="status" className="mb-6 rounded-sm border border-mauve/30 bg-mauve-pale/40 px-4 py-3 text-sm text-ink">{notice}</p>}
        <form method="post" onSubmit={submit}>
          <FloatingInput
            id="email"
            label="Email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={setEmail}
          />
          <FloatingPasswordInput
            id="password"
            label="Password"
            autoComplete="current-password"
            minLength={1}
            value={password}
            onChange={setPassword}
          />
          <div className="group relative z-0 mb-5 block w-full">
            <input
              id="mfaCode"
              name="mfaCode"
              value={mfaCode}
              onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Optional for accounts using MFA"
              className="mt-1 block w-full rounded-sm border-0 border-b border-ink/60 bg-transparent px-0 py-2.5 text-sm focus:border-mauve focus:outline-none"
            />
            <label htmlFor="mfaCode" className="mt-1 block text-xs text-ink-soft">
              Authenticator code
            </label>
          </div>
          <div className="mt-4 flex justify-between">
            <label className="flex items-center" htmlFor="remember_me">
              <input
                id="remember_me"
                name="remember"
                type="checkbox"
                className="rounded border-ink/40 bg-champagne/30 text-mauve-deep shadow-sm focus:ring-mauve-soft"
              />
              <span className="ms-2 text-sm text-ink-soft">Remember me</span>
            </label>
            <Link
              href="/forgot-password"
              className="rounded-md text-sm text-ink-soft underline hover:text-mauve-deep focus:outline-none focus:ring-2 focus:ring-mauve-soft focus:ring-offset-2"
            >
              Forgot your password?
            </Link>
          </div>
          {error && <p className="mt-4 text-sm text-red-700" role="alert">{error}</p>}
          <div className="mt-4 flex items-center justify-end">
            <SubmitButton>{submitting ? "Logging in…" : "Log in"}</SubmitButton>
          </div>
          <div className="mt-6 flex items-center justify-center">
            <p className="text-sm">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-medium hover:underline focus:underline">
                Sign Up
              </Link>
            </p>
          </div>
        </form>
      </div>
    </>
  );
}
