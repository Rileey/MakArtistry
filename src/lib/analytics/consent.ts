"use client";

// Nothing is recorded, and no identifier is kept, until the visitor says yes. Declining is
// remembered too, so the banner does not ask again. Both answers live in this browser only.

const KEY = "mak-analytics-consent";
const CHANGED = "mak-analytics-consent-change";
const ASK = "mak-analytics-consent-ask";

export type Consent = "granted" | "denied" | "unknown";

/** Reading storage throws in some privacy modes, which must never take the page down. */
export function readConsent(): Consent {
  if (typeof window === "undefined") return "unknown";
  try {
    const saved = window.localStorage.getItem(KEY);
    return saved === "granted" || saved === "denied" ? saved : "unknown";
  } catch {
    return "unknown";
  }
}

export function writeConsent(consent: Exclude<Consent, "unknown">) {
  try {
    window.localStorage.setItem(KEY, consent);
  } catch {
    // A visitor who blocks storage simply gets asked again next time.
  }
  window.dispatchEvent(new CustomEvent(CHANGED, { detail: consent }));
}

export function onConsentChange(listener: (consent: Consent) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<Consent>).detail);
  window.addEventListener(CHANGED, handle);
  return () => window.removeEventListener(CHANGED, handle);
}

/** Lets a visitor change their mind. Withdrawing has to be as easy as agreeing was. */
export function askAgain() {
  window.dispatchEvent(new Event(ASK));
}

export function onAskAgain(listener: () => void) {
  window.addEventListener(ASK, listener);
  return () => window.removeEventListener(ASK, listener);
}
