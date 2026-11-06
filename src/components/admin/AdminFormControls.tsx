"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

type ButtonProps = React.ComponentProps<"button">;

// Shows progress on the button that was pressed, then confirms the save. A failed save
// goes to the admin error screen instead, so reaching idle again means it worked.
export function SubmitButton({ children, pendingLabel, savedLabel = "Saved", ...props }: ButtonProps & { pendingLabel?: string; savedLabel?: string }) {
  const { pending, data } = useFormStatus();
  const pressed = pending && (!props.name || data?.get(props.name) === props.value);
  const [wasPressed, setWasPressed] = useState(false);
  const [saved, setSaved] = useState(false);
  if (pressed && !wasPressed) setWasPressed(true);
  if (!pending && wasPressed) {
    setWasPressed(false);
    setSaved(true);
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

// Only for actions that cannot be undone.
export function ConfirmButton({ message, onClick, ...props }: ButtonProps & { message: string }) {
  return (
    <button
      {...props}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
        else onClick?.(event);
      }}
    />
  );
}
