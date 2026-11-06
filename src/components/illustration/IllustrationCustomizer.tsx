"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Info, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartContext";
import { QuantityField, TextareaField, UploadField } from "@/components/product/fields";
import { formatNaira } from "@/lib/data/products";
import { illustrationChoice } from "@/lib/illustration";
import { computePrice, validateConfiguration } from "@/lib/pricing";
import type { CartCustomization, Product, ProductField } from "@/lib/types";
import { CancelCustomizationDialog, ExamplesDialog } from "./IllustrationDialogs";
import { SampleCarousel } from "./SampleCarousel";

const PICKER = "/shop/digital-illustration";
const REVIEW = 3;
const outlineButton = "flex items-center gap-2 border border-ink px-4 py-2 text-sm font-medium transition-colors hover:bg-canvas-soft active:scale-[0.97]";
const solidButton = "flex items-center gap-2 bg-mauve px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50";

type CustomizerText = {
  customizeHeading: string; stepOne: string; stepTwo: string; stepThree: string; confirmText: string;
  examplesLink: string; examplesTitle: string; examplesText: string; exampleOne: string; exampleTwo: string; exampleThree: string;
  cancelTitle: string; cancelText: string;
};

function StepRow({ number, title, summary, active, onOpen }: { number: number; title: string; summary?: React.ReactNode; active: boolean; onOpen?: () => void }) {
  const inner = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-canvas-soft font-display text-lg">{number}</span>
      <span className="min-w-0">
        <span className="block font-display text-base font-medium">{title}</span>
        {summary && <span className="flex items-center gap-1.5 truncate text-xs text-ink-soft">{summary}</span>}
      </span>
    </>
  );
  const shape = "flex w-full items-center gap-3 rounded-[1.75rem] rounded-r-lg border border-line p-1 pr-4 text-left";
  if (onOpen) return <button type="button" onClick={onOpen} aria-label={`Change ${title}`} className={`${shape} transition-colors hover:border-mauve`}>{inner}</button>;
  return <div aria-current={active ? "step" : undefined} className={active ? shape : `${shape} border-transparent text-ink-muted`}>{inner}</div>;
}

function ColourChoice({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <p className="text-sm font-medium">{label}</p>
      <div className="mt-2 flex items-center gap-3">
        <label className="relative block size-9 cursor-pointer overflow-hidden rounded-full border border-line-strong has-focus-visible:outline-2 has-focus-visible:outline-mauve" style={{ background: value || "conic-gradient(#e05a5a, #e8c14d, #6cc47f, #5aa9e6, #a5668b, #e05a5a)" }}>
          <input type="color" aria-label={label} value={value || "#a5668b"} onChange={(event) => onChange(event.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
        </label>
        {value && <button type="button" onClick={() => onChange("")} className="text-xs text-ink-soft underline">Clear colour</button>}
      </div>
    </div>
  );
}

export function IllustrationCustomizer({ product, text }: { product: Product; text: CustomizerText }) {
  const router = useRouter();
  const { addItem } = useCart();
  const reduceMotion = useReducedMotion();
  const field = (id: string): ProductField | undefined => product.fields.find((candidate) => candidate.id === id);
  const choice = illustrationChoice(product);
  const quantityField = product.fields.find(({ type }) => type === "quantity");

  const [step, setStep] = useState(0);
  const [quantity, setQuantity] = useState(quantityField?.min ?? 1);
  const [people, setPeople] = useState("");
  const [purpose, setPurpose] = useState("");
  const [references, setReferences] = useState<string[][]>([]);
  const [colour, setColour] = useState("");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [dialog, setDialog] = useState<{ kind: "cancel" | "examples"; trigger: HTMLElement } | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) body.current?.scrollIntoView({ block: "nearest" });
    moved.current = true;
  }, [step]);

  const customization = useMemo(() => {
    const built: CartCustomization = { quantity, [choice?.id ?? "people"]: people, purpose: purpose.trim(), terms };
    if (colour) built.color = colour;
    if (notes.trim()) built.notes = notes.trim();
    references.slice(0, quantity).forEach((files, index) => { if (files?.length) built[`references-${index + 1}`] = files; });
    return built;
  }, [choice?.id, colour, notes, people, purpose, quantity, references, terms]);

  const picked = choice?.options?.find(({ value }) => value === people);
  const examples = [text.exampleOne, text.exampleTwo, text.exampleThree].filter(Boolean);
  const hasEntries = Boolean(people || purpose.trim() || notes.trim() || colour || references.some((files) => files?.length));

  const summaries = [
    picked && `${picked.label}${quantity > 1 ? ` × ${quantity}` : ""}`,
    purpose.trim() && `${purpose.trim().slice(0, 48)}${purpose.trim().length > 48 ? "…" : ""}`,
    (colour || notes.trim()) && (
      <>
        {colour && <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-line-strong" style={{ background: colour }} />}
        <span className="truncate">{notes.trim() ? `${notes.trim().slice(0, 48)}${notes.trim().length > 48 ? "…" : ""}` : "Colour chosen"}</span>
      </>
    ),
  ];
  const stepTitles = [text.stepOne, text.stepTwo, text.stepThree];

  function close(trigger: HTMLElement) {
    if (hasEntries) setDialog({ kind: "cancel", trigger });
    else router.push(PICKER);
  }

  async function addToCart() {
    const issues = validateConfiguration(product, customization);
    if (issues.length) return setProblem(issues[0].message);
    setAdding(true);
    setProblem(null);
    try {
      const response = await fetch("/api/product-config/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: product.slug, config: customization }) });
      if (!response.ok) throw new Error();
      const verified = await response.json();
      addItem({ productSlug: product.slug, title: product.title, image: product.images[0], unitPrice: verified.unitPrice, quantity: verified.quantity, customization, breakdown: verified.breakdown });
      router.push(PICKER);
    } catch {
      setAdding(false);
      setProblem("That could not be added to your cart. Please try again.");
    }
  }

  const stepBodies = [
    <div key="type" className="space-y-5">
      {quantityField && <QuantityField field={quantityField} value={quantity} onChange={(value) => setQuantity(value as number)} />}
      <div>
        <p className="text-sm font-medium" id="people-label">{choice?.label}</p>
        <ul role="radiogroup" aria-labelledby="people-label" className="mt-3 grid grid-cols-2 gap-3 sm:gap-4">
          {choice?.options?.map((option) => {
            const active = option.value === people;
            const images = option.gallery?.length ? option.gallery : option.image ? [option.image] : product.images.slice(0, 1);
            return (
              <li key={option.value} className={`p-1.5 transition-colors duration-150 ${active ? "bg-mauve-pale/50 outline outline-1 outline-mauve" : ""}`}>
                <div className="relative aspect-[8/9] overflow-hidden bg-surface" onClick={() => setPeople(option.value)}>
                  <SampleCarousel images={images} alt={option.label} sizes="(min-width: 640px) 260px, 45vw" dotsClassName="bg-surface/70" />
                </div>
                <label className="mt-2 block cursor-pointer rounded-sm pb-1 text-center has-focus-visible:outline-2 has-focus-visible:outline-mauve">
                  <input type="radio" name="people" value={option.value} checked={active} onChange={() => setPeople(option.value)} className="sr-only" />
                  <span className="block font-display text-base font-medium">{option.label}</span>
                  <span className="mt-0.5 block text-sm text-mauve-deep">{formatNaira((product.price ?? 0) + (option.priceDelta ?? 0))}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex justify-end">
        <button type="button" disabled={!people} onClick={() => setStep(1)} className={solidButton}>Next step<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
    </div>,
    <div key="design" className="space-y-5">
      <TextareaField field={field("purpose") ?? { id: "purpose", type: "textarea", label: "What's the purpose or nature of your design?" }} value={purpose} onChange={(value) => setPurpose(value as string)} />
      <div className="space-y-3">
        <p className="text-sm font-medium">{field("references")?.label ?? "Upload reference images for your illustration."}</p>
        {Array.from({ length: quantity }, (_, index) => (
          <UploadField
            key={index}
            field={{ id: `references-${index + 1}`, type: "upload", label: quantity > 1 ? `Illustration ${index + 1}` : "" }}
            value={references[index] ?? []}
            onChange={(value) => setReferences((current) => { const next = [...current]; next[index] = value as string[]; return next; })}
          />
        ))}
        {examples.length > 0 && (
          <button type="button" onClick={(event) => setDialog({ kind: "examples", trigger: event.currentTarget })} className="flex items-center gap-1.5 text-left text-xs text-ink-soft underline">
            <Info className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {text.examplesLink}
          </button>
        )}
      </div>
      <div className="flex justify-between gap-3">
        <button type="button" onClick={() => setStep(0)} className={outlineButton}><ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />Previous</button>
        <button type="button" disabled={!purpose.trim()} onClick={() => setStep(2)} className={solidButton}>Next<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
    </div>,
    <div key="details" className="space-y-5">
      <ColourChoice label={field("color")?.label ?? "Preferred Color (Optional):"} value={colour} onChange={setColour} />
      <TextareaField field={field("notes") ?? { id: "notes", type: "textarea", label: "Any additional details you'd like us to know?" }} value={notes} onChange={(value) => setNotes(value as string)} />
      <TermsCheck checked={terms} onChange={setTerms} />
      <div className="flex justify-between gap-3">
        <button type="button" onClick={() => setStep(1)} className={outlineButton}><ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />Previous</button>
        <button type="button" disabled={!terms} onClick={() => setStep(REVIEW)} className={solidButton}>Submit</button>
      </div>
    </div>,
  ];

  return (
    <section aria-label={text.customizeHeading} className="mx-auto mt-14 max-w-[560px] md:mt-20">
      <div className="relative border-b border-line pb-3 text-center">
        <h2 className="px-10 font-display text-2xl font-medium">{text.customizeHeading}</h2>
        <button type="button" aria-label="Cancel customization" onClick={(event) => close(event.currentTarget)} className="absolute right-0 top-0 p-2"><X className="size-4" strokeWidth={1.75} /></button>
      </div>

      <div ref={body} className="mt-5 scroll-mt-24">
        {step === REVIEW ? (
          <div>
            <p className="text-sm leading-relaxed text-ink-soft">{text.confirmText}</p>
            <ol className="mt-5 space-y-3">
              {stepTitles.map((title, index) => <li key={title}><StepRow number={index + 1} title={title} summary={summaries[index]} active={false} onOpen={() => setStep(index)} /></li>)}
            </ol>
            <div className="mt-5"><TermsCheck checked={terms} onChange={setTerms} /></div>
            <p className="mt-4 text-right font-display text-2xl text-mauve-deep">{formatNaira(computePrice(product, customization).subtotal)}</p>
            {problem && <p role="alert" className="mt-2 text-right text-sm text-red-700">{problem}</p>}
            <button type="button" disabled={!terms || adding} onClick={addToCart} className="mt-3 w-full bg-mauve py-3 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50">{adding ? "Adding…" : "Add to Cart"}</button>
          </div>
        ) : (
          <ol className="space-y-3">
            {stepTitles.map((title, index) => (
              <li key={title}>
                <StepRow number={index + 1} title={title} summary={index < step ? summaries[index] : undefined} active={index === step} onOpen={index < step ? () => setStep(index) : undefined} />
                <AnimatePresence initial={false}>
                  {index === step && (
                    <motion.div
                      initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={reduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                      className="overflow-hidden"
                    >
                      <div className="px-1 pb-2 pt-5 sm:pl-14">{stepBodies[index]}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            ))}
          </ol>
        )}
      </div>

      <AnimatePresence>
        {dialog?.kind === "cancel" && <CancelCustomizationDialog title={text.cancelTitle} text={text.cancelText} trigger={dialog.trigger} onClose={() => setDialog(null)} onConfirm={() => router.push(PICKER)} />}
        {dialog?.kind === "examples" && <ExamplesDialog title={text.examplesTitle} text={text.examplesText} images={examples} trigger={dialog.trigger} onClose={() => setDialog(null)} />}
      </AnimatePresence>
    </section>
  );
}

function TermsCheck({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-soft">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 size-4 accent-[var(--mak-accent)]" />
      <span>I&apos;ve read and agree to the <Link href="/terms-of-service" target="_blank" className="font-medium text-ink underline">Terms of Service</Link>.</span>
    </label>
  );
}
