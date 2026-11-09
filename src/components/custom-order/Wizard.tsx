"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import { LIMIT_MESSAGE } from "@/lib/rate-limit-message";
import { CUSTOM_PRODUCTS, summarizeBrief } from "@/lib/custom-order";
import { stripUploadTokens } from "@/lib/customer-uploads";
import { ProductBrief, draftProblems, emptyDraft, toBriefItem, type BriefDraft } from "./ProductBrief";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import {
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
} from "@/components/shared/FloatingFields";

const INTENTS = [
  {
    key: "event",
    image: "/images/event.png",
    title: "Event Planning",
    text: "Weddings, celebrations, parties",
  },
  {
    key: "business",
    image: "/images/business.png",
    title: "Business Needs",
    text: "Branding, marketing materials",
  },
  {
    key: "personal",
    image: "/images/personal.png",
    title: "Personal Projects",
    text: "Gifts, keepsakes, journals",
  },
  {
    key: "creative",
    image: "/images/creative.png",
    title: "Creative Ideas",
    text: "Something unique & custom",
  },
];

const TIMELINE_OPTIONS = ["Flexible", "Within a month", "2 – 4 weeks", "As soon as possible"];

const STEPS = [
  { name: "Vision", title: "Project Vision", description: "Tell us about your project goals" },
  { name: "Customize", title: "Customize", description: "Choose the products you need" },
  { name: "Contact", title: "Contact", description: "How can we reach you?" },
  { name: "Review", title: "Review", description: "Confirm your request" },
];

const cardCls = (selected: boolean) =>
  `cursor-pointer rounded-lg border-[1.5px] px-2 py-4 text-center transition-all duration-200 hover:shadow sm:px-4 sm:py-6 ${
    selected ? "border-mauve bg-mauve-pale/30" : "border-blush/70 hover:border-mauve"
  }`;

export function CustomOrderWizard() {
  const [problem, setProblem] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [intent, setIntent] = useState("");
  const [products, setProducts] = useState<string[]>([]);
  // A product switched off keeps its answers, so switching it back on restores them.
  const [drafts, setDrafts] = useState<Record<string, BriefDraft>>({});
  const [contact, setContact] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    companyName: "",
    description: "",
    timeline: "",
  });
  const [state, setState] = useState<"idle" | "submitting" | "error">("idle");
  const [inquiryNumber, setInquiryNumber] = useState<string | null>(null);

  function setC(key: keyof typeof contact, value: string) {
    setContact((c) => ({ ...c, [key]: value }));
  }

  function toggleProduct(product: string) {
    setProducts((p) =>
      p.includes(product) ? p.filter((item) => item !== product) : [...p, product]
    );
  }

  function updateDraft(product: string, patch: Partial<BriefDraft>) {
    setDrafts((all) => ({ ...all, [product]: { ...(all[product] ?? emptyDraft), ...patch } }));
  }

  // Shown in the order of the cards, whatever order they were picked in.
  const chosen = CUSTOM_PRODUCTS.filter((product) => products.includes(product));
  const draftFor = (product: string) => drafts[product] ?? emptyDraft;
  const briefProblems = chosen.flatMap((product) => draftProblems(product, draftFor(product)));
  const stepValid = [
    intent !== "",
    chosen.length > 0 && briefProblems.length === 0,
    contact.firstName !== "" &&
      contact.lastName !== "" &&
      /.+@.+\..+/.test(contact.email) &&
      contact.description !== "",
    true,
  ][step];

  const hints = [
    ["Please select a project intent."],
    chosen.length === 0 ? ["Please select at least one product."] : briefProblems,
    ["Please fill in your name, email and project description."],
    [],
  ][step];

  async function submit() {
    setState("submitting");
    const items = chosen.map((product) => toBriefItem(product, draftFor(product)));
    try {
      const res = await fetch("/api/custom-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: contact.firstName,
          lastName: contact.lastName,
          email: contact.email,
          companyName: contact.companyName || undefined,
          productType: `${INTENTS.find((i) => i.key === intent)?.title ?? intent}: ${chosen.join(", ")}`,
          ...summarizeBrief(items),
          items,
          message: [
            contact.description,
            contact.phone && `Phone: ${contact.phone}`,
            contact.timeline && `Timeline: ${contact.timeline}`,
          ]
            .filter(Boolean)
            .join("\n"),
        }),
      });
      if (!res.ok) {
        setProblem(res.status === 429 ? LIMIT_MESSAGE : null);
        setState("error");
        return;
      }
      const data = await res.json();
      setInquiryNumber(data.requestNumber);
    } catch {
      setState("error");
    }
  }

  if (inquiryNumber) {
    return (
      <div className="min-h-screen bg-canvas pb-16 font-body">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mauve-pale text-mauve">
            <Check className="h-7 w-7" strokeWidth={2} />
          </span>
          <h2 className="mt-5 font-display text-2xl font-[450] text-ink sm:text-3xl">
            Request received!
          </h2>
          <p className="mt-3 text-sm text-ink-soft">
            Your inquiry <span className="font-medium text-mauve-deep">{inquiryNumber}</span> is in —
            our team will reach out within 24 hours with a personalised quote.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-flex items-center gap-2 rounded bg-gradient-to-r from-mauve via-mauve to-mauve-deep px-8 py-3 text-sm font-[450] uppercase text-canvas transition duration-500 ease-in-out hover:bg-gradient-to-tl hover:shadow"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const progress = `${(step / (STEPS.length - 1)) * 100 || 2}%`;
  const active = STEPS[step];

  return (
    <div className="min-h-screen bg-canvas pb-16 font-body">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Mobile progress */}
        <div className="mb-8 block md:hidden">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-[450] text-ink sm:text-2xl">{active.title}</h2>
            <div className="text-right">
              <span className="text-xl font-[450] text-mauve-deep">{step + 1}</span>
              <span className="text-xs text-ink/50">/4</span>
            </div>
          </div>
          <div className="mb-2 h-2 w-full rounded-full bg-ink/10">
            <div
              className="relative h-2 rounded-full bg-gradient-to-r from-mauve to-mauve-deep transition-all duration-300"
              style={{ width: progress }}
            />
          </div>
          <p className="text-left text-xs text-ink/60">{active.description}</p>
        </div>

        {/* Desktop progress */}
        <div className="mb-16 mt-4 hidden md:block">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-[475] text-ink sm:text-2xl">{active.title}</h2>
              <p className="mt-0 text-sm text-ink/60">{active.description}</p>
            </div>
            <div className="text-right">
              <span className="text-xl font-[450] text-mauve-deep">{step + 1}</span>
              <span className="text-sm text-ink/50">/4</span>
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-ink/10">
            <div
              className="relative h-1.5 rounded-full bg-gradient-to-r from-mauve to-mauve-deep transition-all duration-500 ease-in-out"
              style={{ width: progress }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between">
            {STEPS.map((s, i) => (
              <div key={s.name} className="relative flex flex-col items-center font-normal">
                <span
                  className={`absolute left-1/2 top-0 mt-2 -translate-x-1/2 transform whitespace-nowrap transition-all duration-300 ${
                    i === step ? "text-xs font-[450] text-mauve-deep" : "text-[10px] text-ink/40"
                  }`}
                >
                  {s.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Step card */}
        <div className="overflow-hidden rounded border border-ink/10 bg-canvas">
          <div className="p-6 sm:p-12">
            {step === 0 && (
              <>
                <h3 className="mb-4 font-display text-lg font-[450] tracking-tight text-ink">
                  What&apos;s your project about?
                </h3>
                <div className="mb-4 grid grid-cols-1 gap-4 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4">
                  {INTENTS.map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={intent === option.key}
                      onClick={() => setIntent(option.key)}
                      className={`group ${cardCls(intent === option.key)}`}
                    >
                      <div className="mb-1 flex justify-center overflow-hidden sm:mb-3">
                        <Image
                          src={option.image}
                          alt={option.title}
                          width={80}
                          height={80}
                          className="size-12 transform object-contain transition-transform duration-700 ease-out will-change-transform group-hover:scale-95 sm:size-20"
                        />
                      </div>
                      <div className="mb-1 text-sm font-medium text-ink">{option.title}</div>
                      <div className="text-xs text-ink-soft">{option.text}</div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h3 className="mb-4 font-display text-lg font-[450] tracking-tight text-ink">
                  What would you like us to create?
                </h3>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {CUSTOM_PRODUCTS.map((product) => (
                    <button
                      key={product}
                      type="button"
                      aria-pressed={products.includes(product)}
                      onClick={() => toggleProduct(product)}
                      className={cardCls(products.includes(product))}
                    >
                      <div className="text-sm font-medium text-ink">{product}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-10 space-y-10 empty:mt-0">
                  <AnimatePresence initial={false} mode="popLayout">
                    {chosen.map((product) => (
                      <ProductBrief key={product} product={product} draft={draftFor(product)} onChange={(patch) => updateDraft(product, patch)} />
                    ))}
                  </AnimatePresence>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h3 className="mb-6 font-display text-lg font-[450] tracking-tight text-ink">
                  How can we reach you?
                </h3>
                <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                  <FloatingInput id="firstName" label="First name" value={contact.firstName} onChange={(v) => setC("firstName", v)} />
                  <FloatingInput id="lastName" label="Last name" value={contact.lastName} onChange={(v) => setC("lastName", v)} />
                  <FloatingInput id="email" label="Email Address" type="email" autoComplete="email" value={contact.email} onChange={(v) => setC("email", v)} />
                  <FloatingInput id="phone" label="Phone (optional)" type="tel" autoComplete="tel" value={contact.phone} onChange={(v) => setC("phone", v)} />
                </div>
                <FloatingInput id="companyName" label="Company name (optional)" value={contact.companyName} onChange={(v) => setC("companyName", v)} />
                <FloatingTextarea id="description" label="Tell us about your project" rows={4} value={contact.description} onChange={(v) => setC("description", v)} />
                <FloatingSelect
                  id="timeline"
                  label="Timeline preference"
                  value={contact.timeline}
                  onChange={(v) => setC("timeline", v)}
                  options={TIMELINE_OPTIONS}
                />
              </>
            )}

            {step === 3 && (
              <>
                <h3 className="mb-6 font-display text-lg font-[450] tracking-tight text-ink">
                  Review your request
                </h3>
                <dl className="divide-y divide-ink/10 text-sm">
                  {[
                    ["Project", INTENTS.find((i) => i.key === intent)?.title ?? "—"],
                    ["Name", `${contact.firstName} ${contact.lastName}`.trim() || "—"],
                    ["Email", contact.email || "—"],
                    ["Phone", contact.phone || "—"],
                    ["Company", contact.companyName || "—"],
                    ["Timeline", contact.timeline || "—"],
                    ["Description", contact.description || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex gap-4 py-2.5">
                      <dt className="w-28 shrink-0 text-ink/60">{label}</dt>
                      <dd className="text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
                {chosen.map((product) => {
                  const item = toBriefItem(product, draftFor(product));
                  return (
                    <section key={product} className="mt-8">
                      <h4 className="font-display text-base font-[450] text-ink">{product}</h4>
                      <dl className="mt-2 divide-y divide-ink/10 text-sm">
                        {[
                          ["Design", item.hasDesign],
                          ["Quantity", item.quantityRange],
                          ["Reference", item.referenceFile ? stripUploadTokens(item.referenceFile) : item.referenceLink ?? "—"],
                          ["Anything else", item.notes ?? "—"],
                        ].map(([label, value]) => (
                          <div key={label} className="flex gap-4 py-2.5">
                            <dt className="w-28 shrink-0 text-ink/60">{label}</dt>
                            <dd className="min-w-0 whitespace-pre-wrap break-words text-ink">{value}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  );
                })}
                {state === "error" && (
                  <p className="mt-4 text-sm text-red-600" role="alert">
                    {problem ?? "Something went wrong — please try again."}
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div className="mt-8">
          <div className="flex w-full flex-col-reverse items-center justify-between gap-4 sm:flex-row">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="flex w-full items-center justify-center gap-2 rounded border border-ink/20 px-8 py-3 text-sm font-[450] uppercase text-ink transition duration-300 hover:border-ink/40 sm:w-fit sm:min-w-40"
              >
                <ArrowLeft className="size-4" strokeWidth={1.75} />
                Back
              </button>
            )}
            <div className="group relative block w-full min-w-32 sm:ml-auto sm:w-fit sm:min-w-64">
              <button
                type="button"
                disabled={!stepValid || state === "submitting"}
                onClick={() => (step === STEPS.length - 1 ? submit() : setStep((s) => s + 1))}
                className={`flex w-full items-center justify-center gap-2 rounded bg-gradient-to-r from-mauve via-mauve to-mauve-deep px-8 py-3 text-sm font-[450] uppercase text-canvas transition duration-500 ease-in-out sm:max-w-xs ${
                  !stepValid || state === "submitting"
                    ? "cursor-not-allowed opacity-75"
                    : "cursor-pointer hover:bg-gradient-to-tl hover:shadow"
                }`}
              >
                {step === STEPS.length - 1
                  ? state === "submitting"
                    ? "Submitting…"
                    : "Submit Request"
                  : "Next"}
                {step < STEPS.length - 1 && <ArrowRight className="size-4" strokeWidth={1.75} />}
              </button>
              {!stepValid && hints.length > 0 && (
                <div className="pointer-events-none absolute bottom-full right-0 mb-2 w-64 rounded-lg bg-charcoal/95 p-3 text-xs text-canvas opacity-0 shadow-lg transition-opacity duration-200 group-hover:opacity-100">
                  <div className="space-y-1">
                    {hints.map((hint) => (
                      <div key={hint} className="flex items-start gap-2">
                        <span className="mt-0.5 size-1.5 shrink-0 rounded-full bg-champagne" />
                        <span>{hint}</span>
                      </div>
                    ))}
                  </div>
                  <div className="absolute right-4 top-full h-0 w-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-charcoal/95" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
