"use client";

import { useState } from "react";
import { LIMIT_MESSAGE } from "@/lib/rate-limit-message";
import { contactProblem } from "@/lib/contact";
import { Check, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { projectHrefFor } from "@/lib/portfolio";
import {
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
} from "@/components/shared/FloatingFields";

const SUBJECTS = [
  "Product Enquiry",
  "Design Enquiry",
  "Website Feedback",
  "Order Issue",
  "Collaborations",
  "Other(s)",
];

const SQUIGGLE =
  "M8 145.827C40.5 47.8272 55.5 8.49435 75.5 4.32712C88 0.327399 102.5 34.3273 102.5 34.3273C118.5 66.8274 135.292 113.661 135.5 114.327C139.5 125.327 145.5 136.827 145.5 136.827C153 150.827 162.5 150.827 164.5 150.827C165.5 150.827 175.5 151.827 188.5 131.827C204 105.827 202.5 98.3274 218.499 54.3236C218.499 54.3236 223.467 37.9793 231 37.8274C235.457 37.7375 238.5 43.3274 238.5 43.3274C245 53.3274 253.821 73.8274 259.499 104.824C262.223 119.694 265 132.827 263.5 143.327C263.5 143.327 263 153.827 256.999 154.824C254.5 155.239 249.501 153.831 243 143.327C233 125.827 223.5 75.3274 223.5 75.3274C223.5 75.3274 219.477 52.7097 212.5 38.3274C212.5 38.3274 205.5 21.3274 193.5 21.3274C188 21.3274 181.5 26.8274 177.5 36.3274C168.5 54.3274 158 90.3274 149.5 114.327C142.5 136.827 133.999 145.827 133.999 145.827C133.999 145.827 122 162.602 111.5 151.327C100 139.827 98 114.827 89.9999 89.8269C85.7227 78.1359 83 76.3656 79.5 75.8274C73.0001 74.8279 64 88.8274 64 88.8274C59 94.2819 40.9988 126.327 27.4999 154.827C21.4988 164.827 16.5 173.827 7.5 175.327C5.00013 175.327 4 173.327 4 166.827C4 159.827 8 145.827 8 145.827Z";

type About = { id: string; title: string; image: string };

// Opened from a Get Inspired project, the form carries that project so the team sees what the message is about.
export function ContactForm({ about: initialAbout }: { about?: About }) {
  const [about, setAbout] = useState(initialAbout);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    subject: initialAbout ? "Product Enquiry" : "",
    message: "",
  });
  const [problem, setProblem] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "submitting" | "done" | "error">("idle");

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invalid = contactProblem(form);
    if (invalid) {
      setProblem(invalid);
      setState("error");
      return;
    }
    setState("submitting");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, portfolioId: about?.id }),
      });
      setProblem(res.status === 429 ? LIMIT_MESSAGE : res.status === 422 ? "Please check the form and try again." : null);
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 self-stretch px-8 py-20 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mauve-pale text-mauve">
          <Check className="h-6 w-6" strokeWidth={2} />
        </span>
        <h3 className="font-display text-xl font-medium">Message sent</h3>
        <p className="max-w-xs text-sm text-ink-soft">
          Thanks for reaching out — our team will get back to you within 24 hours.
        </p>
      </div>
    );
  }

  return (
    <form
      method="post"
      onSubmit={submit}
      className="flex flex-col items-center gap-6 self-stretch font-body font-[450]"
    >
      <div className="flex flex-col items-start gap-4 self-stretch">
        {about && (
          <div className="flex w-full items-center gap-4 rounded-md bg-mauve-pale/30 p-3">
            <Link href={projectHrefFor(about.id)} className="relative size-16 shrink-0 overflow-hidden rounded-sm bg-canvas-soft">
              <Image src={about.image} alt="" fill sizes="64px" className="object-cover" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-ink-soft">Asking about</p>
              <Link href={projectHrefFor(about.id)} className="mt-0.5 block truncate font-display text-base font-medium text-ink hover:text-mauve">{about.title}</Link>
            </div>
            <button
              type="button"
              aria-label={`Don’t attach ${about.title}`}
              onClick={() => {
                setAbout(undefined);
                window.history.replaceState(null, "", window.location.pathname);
              }}
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-ink-soft transition-[color,background-color,transform] duration-100 hover:bg-canvas-soft hover:text-ink active:scale-90"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
        <div className="grid w-full grid-cols-2 gap-6">
          <FloatingInput id="firstName" label="First name" value={form.firstName} onChange={(v) => set("firstName", v)} />
          <FloatingInput id="lastName" label="Last name" value={form.lastName} onChange={(v) => set("lastName", v)} />
        </div>
        <FloatingInput
          id="email"
          label="Email Address"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(v) => set("email", v)}
        />
        <FloatingSelect
          id="subject"
          label="Subject"
          value={form.subject}
          onChange={(v) => set("subject", v)}
          options={SUBJECTS}
        />
        <FloatingTextarea id="message" label="Message" value={form.message} onChange={(v) => set("message", v)} />
      </div>
      {state === "error" && (
        <p className="text-sm text-red-600" role="alert">
          {problem ?? "Something went wrong — please try again."}
        </p>
      )}
      <div className="flex w-full flex-col items-center gap-2">
        <button
          type="submit"
          disabled={state === "submitting"}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded border border-canvas bg-gradient-to-r from-mauve via-mauve to-mauve-deep px-7 py-3 text-canvas transition duration-500 ease-in-out hover:bg-gradient-to-br disabled:opacity-80"
        >
          Send Message
          {state === "submitting" && (
            <svg className="w-3 text-canvas md:w-5" fill="none" viewBox="0 0 268 180" aria-hidden="true">
              <path
                d={SQUIGGLE}
                pathLength={1}
                stroke="currentColor"
                strokeDasharray="0.5"
                strokeDashoffset="-0.5"
                strokeLinecap="round"
                strokeWidth="16"
              >
                <animate attributeName="stroke-dashoffset" dur="3s" keyTimes="0;1" repeatCount="indefinite" values="0.5;-0.5" />
              </path>
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}
