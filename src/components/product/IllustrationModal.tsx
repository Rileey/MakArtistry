"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { UploadField, TextareaField } from "./fields";

export interface IllustrationConfig {
  type: string;
  brief: string;
  references: string[];
  notes: string;
}

const TYPES = ["Portrait", "Couple / Group", "Event Scene", "Brand / Mascot"];

export function IllustrationModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial?: Partial<IllustrationConfig>;
  onClose: () => void;
  onSave: (config: IllustrationConfig) => void;
}) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState(initial?.type ?? "");
  const [brief, setBrief] = useState(initial?.brief ?? "");
  const [references, setReferences] = useState<string[]>(initial?.references ?? []);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const dialogRef = useRef<HTMLDivElement>(null);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setStep(0);
  }

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const steps = [
    {
      title: "Select Your Illustration Type",
      valid: type !== "",
      content: (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Illustration type">
          {TYPES.map((t) => (
            <button
              key={t}
              role="radio"
              aria-checked={type === t}
              onClick={() => setType(t)}
              className={`border px-4 py-2.5 text-sm transition-colors ${
                type === t
                  ? "border-mauve bg-mauve-pale text-mauve-deep"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      ),
    },
    {
      title: "Define Your Design",
      valid: brief.trim().length >= 10,
      content: (
        <div className="space-y-5">
          <TextareaField
            field={{
              id: "brief",
              type: "textarea",
              label: "What is the purpose or nature of the design?",
              placeholder: "e.g. Create a joyful illustration to announce our engagement",
            }}
            value={brief}
            onChange={(v) => setBrief(v as string)}
            error={
              brief !== "" && brief.trim().length < 10
                ? "Please describe your design in a little more detail"
                : undefined
            }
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
      title: "Customize Your Illustration",
      valid: true,
      content: (
        <TextareaField
          field={{
            id: "notes",
            type: "textarea",
            label: "Any additional details you'd like us to know?",
            placeholder: "Style, colours, mood, things to avoid…",
          }}
          value={notes}
          onChange={(v) => setNotes(v as string)}
        />
      ),
    },
  ];

  const isLast = step === steps.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-[rgba(35,31,30,0.48)] backdrop-blur-[7px]"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-8 pointer-events-none">
            <motion.div
              ref={dialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="Customize Illustration"
              initial={{ opacity: 0, y: 14, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.99 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex max-h-[86vh] w-full max-w-[680px] flex-col bg-canvas shadow-[0_24px_70px_rgba(20,18,18,0.18)]"
            >
              <div className="relative border-b border-line px-6 py-4 text-center">
                <h2 className="font-display text-lg font-medium">Customize Illustration</h2>
                <button
                  aria-label="Close"
                  onClick={onClose}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                >
                  <X className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5">
                <ol className="space-y-4">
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
                            {done && i === 0 && type && (
                              <span className="block text-xs text-ink-muted">{type}</span>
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
              </div>

              <div className="flex items-center justify-between border-t border-line px-6 py-4">
                <button
                  onClick={() => (step === 0 ? onClose() : setStep(step - 1))}
                  className="border border-ink px-5 py-2 text-sm font-medium transition-colors hover:bg-charcoal hover:text-white"
                >
                  {step === 0 ? "Cancel" : "Previous"}
                </button>
                <button
                  disabled={!steps[step].valid}
                  onClick={() => {
                    if (isLast) {
                      onSave({ type, brief, references, notes });
                      onClose();
                    } else {
                      setStep(step + 1);
                    }
                  }}
                  className="flex items-center gap-2 bg-mauve px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-mauve-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isLast ? "Save" : "Next"}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
