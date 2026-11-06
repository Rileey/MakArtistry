"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export const outlineButton = "flex items-center gap-2 border border-ink px-4 py-2 text-sm font-medium transition-colors hover:bg-canvas-soft active:scale-[0.97]";
export const solidButton = "flex items-center gap-2 bg-mauve px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50";

export function StepRow({ number, title, summary, active, onOpen }: { number: number; title: string; summary?: React.ReactNode; active: boolean; onOpen?: () => void }) {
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

// The first open step is in the server's HTML, and the server cannot know the motion setting, so only the timing may depend on it.
export function StepBody({ open, className, children }: { open: boolean; className: string; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", bounce: 0, duration: 0.35 }}
          className="overflow-hidden"
        >
          <div className={className}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ColourChoice({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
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

const shorten = (text: string) => (text.length > 48 ? `${text.slice(0, 48)}…` : text);

export const textSummary = (text: string) => text.trim() && shorten(text.trim());

export function detailsSummary(colour: string, notes: string) {
  if (!colour && !notes.trim()) return undefined;
  return (
    <>
      {colour && <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-line-strong" style={{ background: colour }} />}
      <span className="truncate">{notes.trim() ? shorten(notes.trim()) : "Colour chosen"}</span>
    </>
  );
}
