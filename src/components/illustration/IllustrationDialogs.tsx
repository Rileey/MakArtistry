"use client";

import { X } from "lucide-react";
import { useId } from "react";
import { ModalShell } from "@/components/shared/ModalShell";
import { SampleCarousel } from "./SampleCarousel";

type DialogProps = { trigger: HTMLElement | null; onClose: () => void };

export function CancelCustomizationDialog({ title, text, trigger, onClose, onConfirm }: DialogProps & { title: string; text: string; onConfirm: () => void }) {
  const id = useId();
  return (
    <ModalShell role="alertdialog" labelledBy={`${id}-title`} describedBy={`${id}-text`} trigger={trigger} onClose={onClose} className="mak-modal max-w-[25rem] rounded-2xl p-6">
      <h2 id={`${id}-title`} className="font-display text-lg font-semibold text-ink">{title}</h2>
      <p id={`${id}-text`} className="mt-1.5 text-sm leading-6 text-ink-soft">{text}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" autoFocus onClick={onClose} className="min-h-11 border border-line-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas-soft active:scale-[0.97] sm:min-h-10">Not now</button>
        <button type="button" onClick={onConfirm} className="min-h-11 bg-mauve px-4 text-sm font-medium text-white transition-colors hover:bg-mauve-hover active:scale-[0.97] sm:min-h-10">Cancel Selection</button>
      </div>
    </ModalShell>
  );
}

export function ExamplesDialog({ title, text, images, trigger, onClose }: DialogProps & { title: string; text: string; images: string[] }) {
  const id = useId();
  return (
    <ModalShell labelledBy={`${id}-title`} describedBy={`${id}-text`} trigger={trigger} onClose={onClose} className="max-w-md bg-charcoal p-5 text-white shadow-2xl sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <h2 id={`${id}-title`} className="font-display text-xl font-medium">{title}</h2>
        <button type="button" aria-label="Close examples" autoFocus onClick={onClose} className="-m-2 p-2"><X className="size-4" strokeWidth={1.75} /></button>
      </div>
      <p id={`${id}-text`} className="mt-2 text-xs leading-relaxed text-white/80">{text}</p>
      <div className="mt-4 aspect-[5/4] bg-white/5">
        <SampleCarousel images={images} alt={title} sizes="(min-width: 640px) 400px, 90vw" fit="contain" eager dotsClassName="bg-surface" />
      </div>
    </ModalShell>
  );
}
