"use client";

import { AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Info, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/components/cart/CartContext";
import { QuantityField, ReferenceField, TextareaField } from "@/components/product/fields";
import { formatNaira } from "@/lib/data/products";
import { illustrationChoice } from "@/lib/illustration";
import { emptyReferenceChoice, hasReference, referenceEntries, referenceReady, type ReferenceChoice } from "@/lib/reference";
import { computePrice, validateConfiguration } from "@/lib/pricing";
import type { CartCustomization, Product, ProductField } from "@/lib/types";
import { CancelCustomizationDialog, ExamplesDialog } from "./IllustrationDialogs";
import { SampleCarousel } from "./SampleCarousel";
import { ColourChoice, StepBody, StepRow, detailsSummary, outlineButton, solidButton, textSummary } from "./StepParts";

const PICKER = "/shop/digital-illustration";
const REVIEW = 3;

type CustomizerText = {
  customizeHeading: string; stepOne: string; stepTwo: string; stepThree: string; confirmText: string;
  examplesLink: string; examplesTitle: string; examplesText: string; exampleOne: string; exampleTwo: string; exampleThree: string;
  cancelTitle: string; cancelText: string;
};

export function IllustrationCustomizer({ product, text }: { product: Product; text: CustomizerText }) {
  const router = useRouter();
  const { addItem } = useCart();
  const field = (id: string): ProductField | undefined => product.fields.find((candidate) => candidate.id === id);
  const choice = illustrationChoice(product);
  const quantityField = product.fields.find(({ type }) => type === "quantity");

  const [step, setStep] = useState(0);
  const [quantity, setQuantity] = useState(quantityField?.min ?? 1);
  const [people, setPeople] = useState("");
  const [purpose, setPurpose] = useState("");
  const [references, setReferences] = useState<ReferenceChoice[]>([]);
  const [colours, setColours] = useState<string[]>([]);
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
    if (colours.length) built.color = [...new Set(colours)];
    if (notes.trim()) built.notes = notes.trim();
    references.slice(0, quantity).forEach((choice, index) => Object.assign(built, referenceEntries(choice, `-${index + 1}`)));
    return built;
  }, [choice?.id, colours, notes, people, purpose, quantity, references, terms]);

  const picked = choice?.options?.find(({ value }) => value === people);
  const examples = [text.exampleOne, text.exampleTwo, text.exampleThree].filter(Boolean);
  const hasEntries = Boolean(people || purpose.trim() || notes.trim() || colours.length || references.some(hasReference));

  const summaries = [
    picked && `${picked.label}${quantity > 1 ? ` × ${quantity}` : ""}`,
    textSummary(purpose),
    detailsSummary(colours, notes),
  ];
  const stepTitles = [text.stepOne, text.stepTwo, text.stepThree];
  const referencesLabel = field("references")?.label ?? "Upload reference images for your illustration.";
  const referencesReady = references.slice(0, quantity).every(referenceReady);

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
        <p className="text-sm font-medium" aria-hidden={quantity === 1 || undefined}>{referencesLabel}</p>
        {Array.from({ length: quantity }, (_, index) => (
          <ReferenceField
            key={index}
            id={`references-${index + 1}`}
            label={quantity > 1 ? `Illustration ${index + 1}` : referencesLabel}
            hideLabel={quantity === 1}
            value={references[index] ?? emptyReferenceChoice}
            onChange={(choice) => setReferences((current) => { const next = [...current]; next[index] = choice; return next; })}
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
        <button type="button" disabled={!purpose.trim() || !referencesReady} onClick={() => setStep(2)} className={solidButton}>Next<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
    </div>,
    <div key="details" className="space-y-5">
      <ColourChoice label={field("color")?.label ?? "Preferred Color (Optional):"} value={colours} onChange={setColours} />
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
                <StepBody open={index === step} className="px-1 pb-2 pt-5 sm:pl-14">{stepBodies[index]}</StepBody>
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
