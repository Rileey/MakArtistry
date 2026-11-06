"use client";

import { AnimatePresence } from "framer-motion";
import { Check, TriangleAlert } from "lucide-react";
import { createContext, use, useActionState, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type { FormResult } from "@/lib/admin/form-action";

type ButtonProps = React.ComponentProps<"button">;

const SaveFailed = createContext(false);

type AdminFormProps = Omit<React.ComponentProps<"form">, "action" | "onReset"> & { action: (formData: FormData) => Promise<FormResult> };

// Keeps the form and everything typed into it on screen when a save is refused, with the reason above it.
export function AdminForm({ action, children, ...props }: AdminFormProps) {
  const failed = useRef(false);
  const message = useRef<HTMLParagraphElement>(null);
  const [result, submit] = useActionState(async (_previous: FormResult, formData: FormData) => {
    const next = await action(formData);
    failed.current = Boolean(next.error);
    return next;
  }, {});
  useEffect(() => {
    if (result.error) message.current?.scrollIntoView({ block: "center" });
  }, [result]);
  return (
    // React clears a form after its action finishes, which would wipe the entries on a refused save.
    <form {...props} action={submit} onReset={(event) => { if (failed.current) event.preventDefault(); }}>
      {result.error && (
        <p ref={message} role="alert" className="col-span-full flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm leading-6 text-red-800">
          <TriangleAlert className="mt-1 size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {result.error}
        </p>
      )}
      <SaveFailed value={Boolean(result.error)}>{children}</SaveFailed>
    </form>
  );
}

// Shows progress on the button that was pressed, then confirms the save. No tick after a refused save.
export function SubmitButton({ children, pendingLabel, savedLabel = "Saved", ...props }: ButtonProps & { pendingLabel?: string; savedLabel?: string }) {
  const { pending, data } = useFormStatus();
  const pressed = pending && (!props.name || data?.get(props.name) === props.value);
  const failed = use(SaveFailed);
  const [wasPressed, setWasPressed] = useState(false);
  const [saved, setSaved] = useState(false);
  if (pressed && !wasPressed) setWasPressed(true);
  if (!pending && wasPressed) {
    setWasPressed(false);
    setSaved(!failed);
  }
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);
  return (
    <button {...props} disabled={props.disabled || pending} aria-busy={pressed || undefined}>
      {pressed ? (pendingLabel ?? "Saving…") : saved ? <span role="status" className="inline-flex items-center gap-1.5"><Check className="size-4" aria-hidden="true" />{savedLabel}</span> : children}
    </button>
  );
}

const noSubscription = () => () => {};

// False in the server's HTML, true once the page's JavaScript has taken over.
const usePageReady = () => useSyncExternalStore(noSubscription, () => true, () => false);

type ConfirmButtonProps = ButtonProps & { confirmTitle: string; confirmText: string; confirmLabel?: string; pendingLabel?: string };

// Only for actions that cannot be undone. Confirming clicks the real button again, so its form and formAction still submit.
export function ConfirmButton({ confirmTitle, confirmText, confirmLabel = "Delete", pendingLabel = "Deleting…", onClick, children, ...props }: ConfirmButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  const approved = useRef(false);
  const [opener, setOpener] = useState<HTMLButtonElement | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const { pending } = useFormStatus();
  const busy = pending && confirmed;
  // Before the page is ready a click would submit the form with no confirmation.
  const ready = usePageReady();

  return (
    <>
      <button
        {...props}
        ref={button}
        disabled={props.disabled || busy || !ready}
        aria-busy={busy || undefined}
        onClick={(event) => {
          if (approved.current) {
            approved.current = false;
            onClick?.(event);
            return;
          }
          event.preventDefault();
          setOpener(event.currentTarget);
        }}
      >
        {busy ? pendingLabel : children}
      </button>
      <AnimatePresence>
        {opener && (
          <ConfirmDialog
            title={confirmTitle}
            description={confirmText}
            confirmLabel={confirmLabel}
            trigger={opener}
            onCancel={() => setOpener(null)}
            onConfirm={() => {
              approved.current = true;
              setConfirmed(true);
              setOpener(null);
              button.current?.click();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
