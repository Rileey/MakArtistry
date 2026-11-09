"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FloatingSelect, FloatingTextarea } from "@/components/shared/FloatingFields";
import { DESIGN_OPTIONS, QUANTITY_OPTIONS, isWebLink, type BriefItem } from "@/lib/custom-order";
import { ReferenceInput, emptyReference, type Reference } from "./ReferenceInput";

export type BriefDraft = { hasDesign: string; quantityRange: string; reference: Reference; notes: string };
export const emptyDraft: BriefDraft = { hasDesign: "", quantityRange: "", reference: emptyReference, notes: "" };

const slug = (product: string) => product.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function draftProblems(product: string, draft: BriefDraft) {
  return [
    draft.hasDesign === "" && `${product}: tell us about your design.`,
    draft.quantityRange === "" && `${product}: choose a quantity range.`,
    draft.reference.uploading && `${product}: wait for your file to finish uploading.`,
    draft.reference.mode === "link" && draft.reference.link.trim() !== "" && !isWebLink(draft.reference.link) && `${product}: check the reference link.`,
  ].filter((problem): problem is string => Boolean(problem));
}

// Only the reference that is showing is sent, so a file and a link never arrive together.
export function toBriefItem(product: string, draft: BriefDraft) {
  const { mode, file, link } = draft.reference;
  return {
    product,
    hasDesign: draft.hasDesign,
    quantityRange: draft.quantityRange,
    referenceFile: mode === "file" ? file : undefined,
    referenceLink: mode === "link" && link.trim() ? link.trim() : undefined,
    notes: draft.notes.trim() || undefined,
  } as BriefItem;
}

// Sends only the field that changed, so a file finishing its upload cannot undo typing done meanwhile.
export function ProductBrief({ product, draft, onChange }: { product: string; draft: BriefDraft; onChange: (patch: Partial<BriefDraft>) => void }) {
  const reduceMotion = useReducedMotion();
  const id = slug(product);
  return (
    <motion.section
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={reduceMotion ? { duration: 0.15 } : { type: "spring", bounce: 0, duration: 0.35 }}
      aria-labelledby={`${id}-heading`}
      className="border-t border-ink/10 pt-8"
    >
      <h4 id={`${id}-heading`} className="mb-6 font-display text-base font-[450] text-ink">{product}</h4>
      <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        <FloatingSelect id={`${id}-design`} label="Do you have a design already?" value={draft.hasDesign} onChange={(hasDesign) => onChange({ hasDesign })} options={[...DESIGN_OPTIONS]} />
        <FloatingSelect id={`${id}-quantity`} label="Quantity range" value={draft.quantityRange} onChange={(quantityRange) => onChange({ quantityRange })} options={[...QUANTITY_OPTIONS]} />
        <ReferenceInput id={id} value={draft.reference} onChange={(reference) => onChange({ reference })} />
        <FloatingTextarea id={`${id}-notes`} label="Anything else? (optional)" rows={3} required={false} value={draft.notes} onChange={(notes) => onChange({ notes })} />
      </div>
    </motion.section>
  );
}
