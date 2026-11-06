"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { useId, useLayoutEffect, useRef } from "react";
import { adminDangerSolidButtonClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";

const settle = { type: "spring", bounce: 0, duration: 0.32 } as const;
const leave = { type: "spring", bounce: 0, duration: 0.2 } as const;
const fade = { duration: 0.15 } as const;

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  trigger: HTMLElement | null;
  onCancel: () => void;
  onConfirm: () => void;
};

// A native modal dialog, so the browser handles the focus trap, the inert page and Escape.
export function ConfirmDialog({ title, description, confirmLabel, trigger, onCancel, onConfirm }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (!dialog || !panel) return;
    if (!dialog.open) dialog.showModal();

    // The panel grows out of the button that opened it.
    if (trigger) {
      const button = trigger.getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      panel.style.transformOrigin = `${button.left + button.width / 2 - box.left}px ${button.top + button.height / 2 - box.top}px`;
    }

    const root = document.documentElement;
    const scrollbar = window.innerWidth - root.clientWidth;
    const { overflow, paddingRight } = root.style;
    root.style.overflow = "hidden";
    root.style.paddingRight = `${scrollbar}px`;
    return () => {
      root.style.overflow = overflow;
      root.style.paddingRight = paddingRight;
      // Focus can only go back once the page stops being inert, so close before leaving the DOM.
      dialog.close();
      trigger?.focus({ preventScroll: true });
    };
  }, [trigger]);

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      <div className="flex h-full items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-6">
        <motion.div
          aria-hidden="true"
          data-testid="confirm-scrim"
          onClick={onCancel}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          className="admin-scrim fixed inset-0"
        />
        <motion.div
          ref={panelRef}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, filter: "blur(6px)" }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: "blur(4px)", transition: { default: leave, opacity: fade } }}
          transition={reduceMotion ? fade : { default: settle, opacity: fade }}
          className="admin-modal relative w-full max-w-[25rem] rounded-2xl p-6"
        >
          <span className="flex size-11 items-center justify-center rounded-full bg-mauve-pale text-mauve-deep">
            <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <h2 id={`${id}-title`} className="mt-4 text-balance font-display text-lg font-semibold leading-6 tracking-[-0.01em] text-ink">{title}</h2>
          <p id={`${id}-description`} className="mt-1.5 text-sm leading-6 text-ink-soft">{description}</p>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" autoFocus onClick={onCancel} className={`press min-h-11 sm:min-h-0 ${adminSecondaryButtonClass}`}>Cancel</button>
            <button type="button" onClick={onConfirm} className={`press min-h-11 sm:min-h-0 ${adminDangerSolidButtonClass}`}>{confirmLabel}</button>
          </div>
        </motion.div>
      </div>
    </dialog>
  );
}
