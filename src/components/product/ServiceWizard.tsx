"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { stripUploadTokens } from "@/lib/customer-uploads";
import type { Product } from "@/lib/types";
import { SwatchesField, TextField, TextareaField, UploadField } from "./fields";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ServiceWizard({ product }: { product: Product }) {
  const [step, setStep] = useState(0);
  const [brief, setBrief] = useState("");
  const [references, setReferences] = useState<string[]>([]);
  const [color, setColor] = useState("");
  const [notes, setNotes] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const emailValid = EMAIL_PATTERN.test(email.trim());

  const steps = [
    {
      title: "Define Your Design",
      valid: brief.trim().length >= 10,
      summary: brief ? `${brief.slice(0, 48)}…` : undefined,
      content: (
        <div className="space-y-5">
          <TextareaField
            field={{
              id: "brief",
              type: "textarea",
              label: "What is the purpose or nature of the design?",
              placeholder: "e.g. A monogram logo for our wedding reception",
            }}
            value={brief}
            onChange={(v) => setBrief(v as string)}
          />
          <UploadField
            field={{ id: "refs", type: "upload", label: "Any reference image(s)?" }}
            value={references}
            onChange={(v) => setReferences(v as string[])}
          />
        </div>
      ),
    },
    {
      title: "Customize your Illustration",
      valid: true,
      content: (
        <div className="space-y-5">
          <SwatchesField
            field={{
              id: "color",
              type: "swatches",
              label: "Colour preference",
              options: product.fields.find((f) => f.id === "colorPreference")?.options,
            }}
            value={color}
            onChange={(v) => setColor(v as string)}
          />
          <TextareaField
            field={{
              id: "notes",
              type: "textarea",
              label: "Any additional details you'd like us to know?",
              placeholder: "Style, mood, references…",
            }}
            value={notes}
            onChange={(v) => setNotes(v as string)}
          />
        </div>
      ),
    },
    {
      title: "Your Details",
      valid: firstName.trim().length > 0 && lastName.trim().length > 0 && emailValid,
      content: (
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField field={{ id: "quoteFirstName", type: "text", label: "First name" }} value={firstName} onChange={(v) => setFirstName(v as string)} autoComplete="given-name" />
            <TextField field={{ id: "quoteLastName", type: "text", label: "Last name" }} value={lastName} onChange={(v) => setLastName(v as string)} autoComplete="family-name" />
          </div>
          <TextField
            field={{ id: "quoteEmail", type: "text", label: "Email address" }}
            value={email}
            onChange={(v) => setEmail(v as string)}
            inputType="email"
            autoComplete="email"
            error={email !== "" && !emailValid ? "Please enter a valid email so we can reach you" : undefined}
          />
        </div>
      ),
    },
  ];

  async function submit() {
    setState("submitting");
    try {
      const res = await fetch("/api/custom-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          productType: product.title,
          hasDesign: references.length > 0 ? "Draft design available" : "Need design services",
          quantityRange: "Service",
          message: `Brief: ${brief}\nColour: ${color || "No preference"}\nNotes: ${notes}\nReferences: ${references.map(stripUploadTokens).join(", ") || "none"}`,
          uploads: references,
        }),
      });
      setState(res.ok ? "done" : "error");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="border border-line bg-surface px-8 py-12 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mauve-pale text-mauve">
          <Check className="h-6 w-6" strokeWidth={2} />
        </span>
        <h2 className="mt-4 font-display text-xl font-medium">Request received</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-ink-soft">
          Our design team will review your brief and reach out within 24 hours with a quote.
        </p>
      </div>
    );
  }

  return (
    <div className="border border-line bg-surface px-6 py-7 sm:px-8">
      <h2 className="border-b border-line pb-4 font-display text-lg font-medium">
        Craft Your Brand Mark
      </h2>
      <ol className="mt-5 space-y-4">
        {steps.map((s, i) => {
          const active = i === step;
          const done = i < step;
          return (
            <li key={s.title} className={i < steps.length - 1 ? "border-b border-line pb-4" : ""}>
              <button
                className="flex w-full items-center gap-3 text-left"
                onClick={() => done && setStep(i)}
                aria-expanded={active}
                disabled={!done && !active}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium ${
                    active
                      ? "border-mauve bg-mauve text-white"
                      : done
                      ? "border-mauve text-mauve"
                      : "border-line-strong text-ink-muted"
                  }`}
                >
                  {i + 1}
                </span>
                <span>
                  <span className={`block text-sm font-medium ${active ? "" : "text-ink-soft"}`}>
                    {s.title}
                  </span>
                  {done && s.summary && (
                    <span className="block text-xs text-ink-muted">{s.summary}</span>
                  )}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {active && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28 }}
                    className="overflow-hidden"
                  >
                    <div className="pb-1 pl-11 pt-4">{s.content}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
      {state === "error" && <p role="alert" className="mt-4 text-sm text-red-600">We could not send your request. Please check your details and try again.</p>}
      <div className="mt-6 flex items-center justify-between">
        <button
          onClick={() => step > 0 && setStep(step - 1)}
          disabled={step === 0}
          className="border border-ink px-5 py-2 text-sm font-medium transition-colors hover:bg-charcoal hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          disabled={!steps[step].valid || state === "submitting"}
          onClick={() => (step === steps.length - 1 ? submit() : setStep(step + 1))}
          className="flex items-center gap-2 bg-mauve px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-mauve-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {step === steps.length - 1 ? (state === "submitting" ? "Submitting…" : "Submit") : "Next"}
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
