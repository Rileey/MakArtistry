"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pipette, Plus, X } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { HexColorInput, HexColorPicker } from "react-colorful";
import { MAX_COLOURS } from "@/lib/colours";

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

const COLOUR_WHEEL = "conic-gradient(#e05a5a, #e8c14d, #6cc47f, #5aa9e6, #a5668b, #e05a5a)";
// A new colour starts on one of these that is not in the list yet, so it never opens as a repeat.
const STARTING_COLOURS = ["#a5668b", "#5aa9e6", "#e8c14d", "#6cc47f", "#e05a5a", "#2f4858", "#f2a65a", "#7b6cc4", "#d17ba8", "#3c8d7a"];

type EyeDropperResult = { sRGBHex: string };
type EyeDropperWindow = Window & { EyeDropper?: new () => { open: () => Promise<EyeDropperResult> } };

const subscribeNever = () => () => {};
const useEyeDropper = () => useSyncExternalStore(subscribeNever, () => "EyeDropper" in window, () => false);

// Any number of colours up to MAX_COLOURS, each shown and typed as a hex code. A colour joins the list
// as it is picked, so nothing is lost if the customer moves on without pressing Done. Cancel undoes it.
export function ColourChoice({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  const id = useId();
  const [editing, setEditing] = useState<{ index: number; before: string[] } | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const canSample = useEyeDropper();
  const current = editing ? value[editing.index] : undefined;
  const duplicate = editing !== null && current !== undefined && value.some((colour, index) => index !== editing.index && colour === current);

  useEffect(() => {
    if (editing) picker.current?.querySelector<HTMLElement>("[role=slider]")?.focus();
  }, [editing]);

  function close() {
    setEditing(null);
    requestAnimationFrame(() => addButton.current?.focus());
  }

  function start(index: number) {
    if (index === value.length) onChange([...value, STARTING_COLOURS.find((colour) => !value.includes(colour)) ?? "#000000"]);
    setEditing({ index, before: value });
  }

  function pick(colour: string) {
    if (!editing) return;
    onChange(value.map((other, index) => (index === editing.index ? colour.toLowerCase() : other)));
  }

  function done() {
    if (duplicate && editing) onChange(value.filter((_, index) => index !== editing.index));
    close();
  }

  function cancel() {
    if (editing) onChange(editing.before);
    close();
  }

  function remove(index: number) {
    setEditing(null);
    onChange(value.filter((_, other) => other !== index));
    requestAnimationFrame(() => addButton.current?.focus());
  }

  async function sample() {
    const EyeDropper = (window as EyeDropperWindow).EyeDropper;
    if (!EyeDropper) return;
    try {
      pick((await new EyeDropper().open()).sRGBHex);
    } catch {
      // The customer pressed Escape.
    }
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="text-sm font-medium">{label}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {value.map((colour, index) => {
          const active = editing?.index === index;
          return (
            <li key={index} className={`inline-flex items-center rounded-full border bg-surface text-xs transition-colors ${active ? "border-mauve" : "border-line-strong"}`}>
              <button type="button" aria-label={`Change ${colour}`} aria-pressed={active} disabled={editing !== null && !active} onClick={() => (active ? done() : start(index))} className="inline-flex items-center gap-1.5 rounded-l-full py-1 pl-1 pr-1 disabled:cursor-default">
                <span aria-hidden="true" className="size-5 rounded-full border border-line" style={{ background: colour }} />
                <span className="font-mono uppercase">{colour}</span>
              </button>
              <button type="button" aria-label={`Remove ${colour}`} onClick={() => remove(index)} className="mr-1 rounded-full p-0.5 text-ink-soft transition-colors hover:text-mauve">
                <X className="size-3.5" strokeWidth={1.75} />
              </button>
            </li>
          );
        })}
        {value.length < MAX_COLOURS && editing === null && (
          <li>
            <button ref={addButton} type="button" onClick={() => start(value.length)} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-line-strong py-1 pl-1 pr-3 text-xs text-ink-soft transition-[color,border-color,transform] duration-100 hover:border-mauve hover:text-mauve active:scale-[0.97]">
              <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full" style={{ background: COLOUR_WHEEL }}><Plus className="size-3 text-white" strokeWidth={2.5} /></span>
              {value.length ? "Add another colour" : "Add a colour"}
            </button>
          </li>
        )}
      </ul>

      {editing && current !== undefined && (
        <div
          ref={picker}
          role="group"
          aria-label="Pick a colour"
          onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); cancel(); } }}
          className="mt-3 w-full max-w-72 border border-line bg-surface p-3 shadow-sm"
        >
          <HexColorPicker color={current} onChange={pick} style={{ width: "100%", height: 170 }} />
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor={`${id}-hex`} className="text-xs text-ink-soft">Hex</label>
            <HexColorInput
              id={`${id}-hex`}
              color={current}
              onChange={pick}
              prefixed
              onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); done(); } }}
              className="w-full min-w-0 border border-line bg-surface px-2 py-1.5 font-mono text-sm uppercase focus:border-mauve focus:outline-none"
            />
            {canSample && (
              <button type="button" aria-label="Pick a colour from the screen" onClick={() => void sample()} className="shrink-0 rounded-full p-1.5 text-ink-soft transition-colors hover:text-mauve">
                <Pipette className="size-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
          {duplicate && <p role="status" className="mt-2 text-xs text-ink-soft">This colour is already in your list.</p>}
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={cancel} className="px-3 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:text-ink">Cancel</button>
            <button type="button" onClick={done} className="bg-mauve px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-mauve-hover">Done</button>
          </div>
        </div>
      )}
      {value.length >= MAX_COLOURS && editing === null && <p className="mt-2 text-xs text-ink-muted">That is the most colours we can take. Remove one to add another.</p>}
    </div>
  );
}

const shorten = (text: string) => (text.length > 48 ? `${text.slice(0, 48)}…` : text);

export const textSummary = (text: string) => text.trim() && shorten(text.trim());

export function detailsSummary(colours: string[], notes: string) {
  if (!colours.length && !notes.trim()) return undefined;
  return (
    <>
      {colours.slice(0, 5).map((colour) => <span key={colour} aria-hidden="true" className="size-3.5 shrink-0 rounded-full border border-line-strong" style={{ background: colour }} />)}
      <span className="truncate">{notes.trim() ? shorten(notes.trim()) : `${colours.length} ${colours.length === 1 ? "colour" : "colours"} chosen`}</span>
    </>
  );
}
