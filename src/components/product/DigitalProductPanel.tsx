"use client";

import { AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import { useMemo, useState } from "react";
import { useCart } from "@/components/cart/CartContext";
import { ExamplesDialog } from "@/components/illustration/IllustrationDialogs";
import { ColourChoice, StepBody, StepRow, detailsSummary, outlineButton, solidButton, textSummary } from "@/components/illustration/StepParts";
import { stripUploadTokens } from "@/lib/customer-uploads";
import { formatNaira } from "@/lib/data/products";
import { validateConfiguration } from "@/lib/pricing";
import { LIMIT_MESSAGE } from "@/lib/rate-limit-message";
import type { CartCustomization, Product, ProductField } from "@/lib/types";
import { Accordion } from "./Accordion";
import { describeReference, emptyReferenceChoice, hasReference, referenceEntries, referenceReady, type ReferenceChoice } from "@/lib/reference";
import { ReferenceField, TextField, TextareaField } from "./fields";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REVIEW = 2;

type PanelText = {
  enquiryText: string; enquiryNote: string; confirmText: string; quoteConfirmText: string; quoteDoneTitle: string; quoteDoneText: string;
  examplesLink: string; examplesTitle: string; examplesText: string; exampleOne: string; exampleTwo: string; exampleThree: string;
};

// Event Logo and Digital Art share this panel. A product with a price ends at the cart, and one without ends with a quote request.
export function DigitalProductPanel({ product, text }: { product: Product; text: PanelText }) {
  const { addItem } = useCart();
  const quote = product.price == null;
  const field = (id: string): ProductField | undefined => product.fields.find((candidate) => candidate.id === id);

  const [started, setStarted] = useState(!quote);
  const [step, setStep] = useState(0);
  const [purpose, setPurpose] = useState("");
  const [reference, setReference] = useState<ReferenceChoice>(emptyReferenceChoice);
  const [colours, setColours] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const [examplesTrigger, setExamplesTrigger] = useState<HTMLElement | null>(null);

  const customization = useMemo(() => {
    const built: CartCustomization = { purpose: purpose.trim() };
    if (colours.length) built.color = [...new Set(colours)];
    if (notes.trim()) built.notes = notes.trim();
    return { ...built, ...referenceEntries(reference) };
  }, [colours, notes, purpose, reference]);

  const stepTitles = [`Define Your ${product.title}`, `Customize your ${product.title}`];
  const summaries = [textSummary(purpose), detailsSummary(colours, notes)];
  const examples = [text.exampleOne, text.exampleTwo, text.exampleThree].filter(Boolean);
  const emailValid = EMAIL_PATTERN.test(email.trim());
  const contactReady = firstName.trim() !== "" && lastName.trim() !== "" && emailValid;

  function startOver() {
    setStep(0);
    setPurpose("");
    setReference(emptyReferenceChoice);
    setColours([]);
    setNotes("");
    setBusy(false);
  }

  async function addToCart() {
    const issues = validateConfiguration(product, customization);
    if (issues.length) return setProblem(issues[0].message);
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch("/api/product-config/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: product.slug, config: customization }) });
      if (!response.ok) throw new Error();
      const verified = await response.json();
      addItem({ productSlug: product.slug, title: product.title, image: product.images[0], unitPrice: verified.unitPrice, quantity: verified.quantity, customization, breakdown: verified.breakdown });
      startOver();
    } catch {
      setBusy(false);
      setProblem("That could not be added to your cart. Please try again.");
    }
  }

  async function requestQuote() {
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch("/api/custom-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          productType: product.title,
          hasDesign: hasReference(reference) ? "Draft design available" : "Need design services",
          quantityRange: "Service",
          message: `Brief: ${purpose.trim()}\nColours: ${colours.join(", ") || "No preference"}\nNotes: ${notes.trim()}\nReferences: ${describeReference(reference, stripUploadTokens)}`,
          uploads: reference.mode === "file" ? reference.files : [],
        }),
      });
      if (response.ok) return setRequested(true);
      setProblem(response.status === 429 ? LIMIT_MESSAGE : "We could not send your request. Please check your details and try again.");
    } catch {
      setProblem("We could not send your request. Please check your details and try again.");
    }
    setBusy(false);
  }

  const shell = "border border-line bg-surface px-6 py-7 sm:px-8";
  const heading = <h2 className="border-b border-line pb-4 font-display text-xl font-medium">Craft Your {product.title}</h2>;

  if (requested) {
    return (
      <div className={`${shell} text-center`}>
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-mauve-pale text-mauve"><Check className="size-6" strokeWidth={2} aria-hidden="true" /></span>
        <h2 className="mt-4 font-display text-xl font-medium">{text.quoteDoneTitle}</h2>
        <p role="status" className="mx-auto mt-2 max-w-xs text-sm text-ink-soft">{text.quoteDoneText}</p>
      </div>
    );
  }

  if (!started) {
    return (
      <div className={shell}>
        {heading}
        <p className="mt-4 text-sm leading-relaxed text-ink-soft">{text.enquiryText}</p>
        <p className="mt-4 font-display text-lg text-mauve-deep">Price: To Be Decided</p>
        <button type="button" onClick={() => setStarted(true)} className="mt-4 w-full bg-mauve py-3 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.99]">Make Enquiry</button>
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">{text.enquiryNote}</p>
      </div>
    );
  }

  const stepBodies = [
    <div key="define" className="space-y-5">
      <TextareaField field={field("purpose") ?? { id: "purpose", type: "textarea", label: "What's the purpose or nature of your design?" }} value={purpose} onChange={(value) => setPurpose(value as string)} />
      <ReferenceField id="references" label={field("references")?.label ?? "Upload reference images (optional)."} value={reference} onChange={setReference} />
      {examples.length > 0 && (
        <button type="button" onClick={(event) => setExamplesTrigger(event.currentTarget)} className="flex items-center gap-1.5 text-left text-xs text-ink-soft underline">
          <Info className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {text.examplesLink}
        </button>
      )}
      <div className="flex justify-end">
        <button type="button" disabled={!purpose.trim() || !referenceReady(reference)} onClick={() => setStep(1)} className={solidButton}>Next<ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
    </div>,
    <div key="customize" className="space-y-5">
      <ColourChoice label={field("color")?.label ?? "Color Preference (Optional):"} value={colours} onChange={setColours} />
      <TextareaField field={field("notes") ?? { id: "notes", type: "textarea", label: "Any additional details you'd like us to know?" }} value={notes} onChange={(value) => setNotes(value as string)} />
      <div className="flex justify-between gap-3">
        <button type="button" onClick={() => setStep(0)} className={outlineButton}><ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />Previous</button>
        <button type="button" onClick={() => setStep(REVIEW)} className={solidButton}>Submit</button>
      </div>
    </div>,
  ];

  return (
    <div className={shell}>
      {heading}
      {step === REVIEW ? (
        <div className="mt-4">
          <p className="text-sm leading-relaxed text-ink-soft">{quote ? text.quoteConfirmText : text.confirmText}</p>
          <ol className="mt-5 space-y-3">
            {stepTitles.map((title, index) => <li key={title}><StepRow number={index + 1} title={title} summary={summaries[index]} active={false} onOpen={() => setStep(index)} /></li>)}
          </ol>
          {quote && (
            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField field={{ id: "quoteFirstName", type: "text", label: "First name" }} value={firstName} onChange={(value) => setFirstName(value as string)} autoComplete="given-name" />
                <TextField field={{ id: "quoteLastName", type: "text", label: "Last name" }} value={lastName} onChange={(value) => setLastName(value as string)} autoComplete="family-name" />
              </div>
              <TextField field={{ id: "quoteEmail", type: "text", label: "Email address" }} value={email} onChange={(value) => setEmail(value as string)} inputType="email" autoComplete="email" error={email !== "" && !emailValid ? "Please enter a valid email so we can reach you" : undefined} />
            </div>
          )}
          <p className="mt-4 font-display text-lg text-mauve-deep">Price: {quote ? "To Be Decided" : formatNaira(product.price ?? 0)}</p>
          {problem && <p role="alert" className="mt-2 text-sm text-red-700">{problem}</p>}
          <button type="button" disabled={busy || (quote && !contactReady)} onClick={quote ? requestQuote : addToCart} className="mt-3 w-full bg-mauve py-3 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50">
            {quote ? (busy ? "Sending…" : "Get a Quote") : busy ? "Adding…" : "Add to Cart"}
          </button>
        </div>
      ) : (
        <ol className="mt-5 space-y-3">
          {stepTitles.map((title, index) => (
            <li key={title}>
              <StepRow number={index + 1} title={title} summary={index < step ? summaries[index] : undefined} active={index === step} onOpen={index < step ? () => setStep(index) : undefined} />
              <StepBody open={index === step} className="px-1 pb-2 pt-5">{stepBodies[index]}</StepBody>
            </li>
          ))}
        </ol>
      )}

      {!quote && (
        <div className="mt-6">
          <Accordion title="Description">
            <p>{product.description}</p>
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
              {product.details.map((detail) => (
                <div key={detail.label} className="flex gap-2 text-xs">
                  <dt className="font-medium">{detail.label}:</dt>
                  <dd className="text-ink-muted">{detail.value}</dd>
                </div>
              ))}
            </dl>
          </Accordion>
          <Accordion title="Shipping"><p>{product.shippingNote}</p></Accordion>
        </div>
      )}

      <AnimatePresence>
        {examplesTrigger && <ExamplesDialog title={text.examplesTitle} text={text.examplesText} images={examples} trigger={examplesTrigger} onClose={() => setExamplesTrigger(null)} />}
      </AnimatePresence>
    </div>
  );
}
