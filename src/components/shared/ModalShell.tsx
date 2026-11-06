"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useLayoutEffect, useRef } from "react";

const settle = { type: "spring", bounce: 0, duration: 0.32 } as const;
const leave = { type: "spring", bounce: 0, duration: 0.2 } as const;
const fade = { duration: 0.15 } as const;

type ModalShellProps = {
  role?: "dialog" | "alertdialog";
  labelledBy: string;
  describedBy?: string;
  trigger: HTMLElement | null;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
};

// A native modal dialog, so the browser handles the focus trap, the inert page and Escape.
export function ModalShell({ role = "dialog", labelledBy, describedBy, trigger, onClose, className = "", children }: ModalShellProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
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
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
    >
      <div className="flex h-full items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:items-center sm:p-6">
        <motion.div
          aria-hidden="true"
          data-testid="modal-scrim"
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          className="mak-scrim fixed inset-0"
        />
        <motion.div
          ref={panelRef}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, filter: "blur(6px)" }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: "blur(4px)", transition: { default: leave, opacity: fade } }}
          transition={reduceMotion ? fade : { default: settle, opacity: fade }}
          className={`relative w-full ${className}`}
        >
          {children}
        </motion.div>
      </div>
    </dialog>
  );
}
