"use client";

import { motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";

type CoachMarkProps = {
  title: string;
  text: string;
  pointer: "bottom" | "right";
  className: string;
  onClose: () => void;
};

const POINTER = {
  bottom: "-bottom-1.5 left-1/2 -ml-1.5",
  right: "-right-1.5 top-1/2 -mt-1.5",
};

// A hint beside the thing it explains. It never blocks the page, so people can try what it describes.
export function CoachMark({ title, text, pointer, className, onClose }: CoachMarkProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      role="status"
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
      transition={{ type: "spring", bounce: 0, duration: 0.3 }}
      className={`absolute z-[61] w-[min(17rem,calc(100vw-2.5rem))] bg-surface p-4 shadow-xl ${className}`}
    >
      <span aria-hidden="true" className={`absolute size-3 rotate-45 bg-surface ${POINTER[pointer]}`} />
      <div className="relative flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        <button type="button" aria-label="Close this hint" autoFocus onClick={onClose} className="-m-2 rounded-sm p-2 text-ink outline-mauve">
          <X className="size-4" strokeWidth={1.75} />
        </button>
      </div>
      <p className="relative mt-1.5 text-xs leading-relaxed text-ink-soft">{text}</p>
    </motion.div>
  );
}
