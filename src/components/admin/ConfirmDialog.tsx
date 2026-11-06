"use client";

import { Trash2 } from "lucide-react";
import { useId } from "react";
import { adminDangerSolidButtonClass, adminSecondaryButtonClass } from "@/components/admin/AdminUI";
import { ModalShell } from "@/components/shared/ModalShell";

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  trigger: HTMLElement | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({ title, description, confirmLabel, trigger, onCancel, onConfirm }: ConfirmDialogProps) {
  const id = useId();
  return (
    <ModalShell role="alertdialog" labelledBy={`${id}-title`} describedBy={`${id}-description`} trigger={trigger} onClose={onCancel} className="mak-modal max-w-[25rem] rounded-2xl p-6">
      <span className="flex size-11 items-center justify-center rounded-full bg-mauve-pale text-mauve-deep">
        <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h2 id={`${id}-title`} className="mt-4 text-balance font-display text-lg font-semibold leading-6 tracking-[-0.01em] text-ink">{title}</h2>
      <p id={`${id}-description`} className="mt-1.5 text-sm leading-6 text-ink-soft">{description}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" autoFocus onClick={onCancel} className={`press min-h-11 sm:min-h-0 ${adminSecondaryButtonClass}`}>Cancel</button>
        <button type="button" onClick={onConfirm} className={`press min-h-11 sm:min-h-0 ${adminDangerSolidButtonClass}`}>{confirmLabel}</button>
      </div>
    </ModalShell>
  );
}
