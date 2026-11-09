"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FloatingInput,
  FloatingPasswordInput,
  SubmitButton,
} from "@/components/shared/FloatingFields";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, password, confirm, terms: formData.get("terms") === "on" }),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? "We could not create your account.");
      setSubmitting(false);
      return;
    }
    const result = await signIn("credentials", { email, password, redirect: false });
    setSubmitting(false);
    if (result?.error) {
      router.push("/login");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <div className="z-10 flex w-full max-w-md flex-col gap-1">
        <h1 className="text-left font-display text-2xl font-medium md:text-3xl">Sign up</h1>
        <p className="text-sm font-normal text-ink-soft md:text-base">
          Start Elevating Your Brand and Lifestyle Today! Let&apos;s Begin.
        </p>
      </div>
      <div className="z-10 w-full max-w-md">
        <form method="post" onSubmit={submit}>
          <FloatingInput
            id="name"
            label="Name"
            autoComplete="name"
            autoFocus
            value={name}
            onChange={setName}
          />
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
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
          />
          <FloatingPasswordInput
            id="password_confirmation"
            label="Confirm Password"
            autoComplete="new-password"
            value={confirm}
            onChange={setConfirm}
          />
          <label className="flex items-center" htmlFor="terms">
            <input
              id="terms"
              name="terms"
              type="checkbox"
              required
              className="rounded border-ink/40 bg-champagne/30 text-mauve-deep shadow-sm focus:ring-mauve-soft"
            />
            <span className="ms-2 text-sm text-ink-soft">
              I agree to the{" "}
              <Link
                href="/terms-of-service"
                target="_blank"
                className="text-mauve-deep underline-offset-2 hover:underline"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy-policy"
                target="_blank"
                className="text-mauve-deep underline-offset-2 hover:underline"
              >
                Privacy Policy
              </Link>
            </span>
          </label>
          {error && (
            <p className="mt-4 text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <div className="mt-6 flex items-center justify-center">
            <SubmitButton>{submitting ? "Creating account…" : "Sign Up"}</SubmitButton>
          </div>
          <div className="mt-2 flex items-center justify-center">
            <p className="text-sm">
              Already have an account?{" "}
              <Link href="/login" className="font-medium hover:underline focus:underline">
                Log In
              </Link>
            </p>
          </div>
        </form>
      </div>
    </>
  );
}
