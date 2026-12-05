"use client";

import { readConsent } from "@/lib/analytics/consent";
import type { AnalyticsEventName, AnalyticsPayload } from "@/lib/analytics/events";

// Every event goes two places: to Google Analytics for the audience, country and acquisition
// picture it is good at, and to the shop's own database, which the admin dashboard reads. The
// second copy matters because content blockers stop Google on a large share of visits, and because
// the product and checkout questions need joins GA4 cannot do.

type Queued = {
  name: AnalyticsEventName;
  path: string;
  productSlug?: string;
  value?: number;
  quantity?: number;
  meta?: Record<string, unknown>;
};

const ENDPOINT = "/api/analytics";
const SESSION_KEY = "mak-analytics-session";
/** Events are held briefly so a burst of them travels as one request. */
const FLUSH_AFTER = 1500;
const MAX_BATCH = 20;

let queue: Queued[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** A random id for this visit, kept for the session only. It identifies nobody. */
function sessionId(): string {
  try {
    const saved = window.sessionStorage.getItem(SESSION_KEY);
    if (saved) return saved;
    const fresh = crypto.randomUUID();
    window.sessionStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch {
    return "no-storage";
  }
}

function send(events: Queued[], viaBeacon: boolean) {
  if (events.length === 0) return;
  const body = JSON.stringify({ sessionId: sessionId(), referrer: document.referrer || undefined, events });
  // On the way out of the page only a beacon is guaranteed to leave.
  if (viaBeacon && typeof navigator.sendBeacon === "function") {
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }));
    return;
  }
  void fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {
    // A dropped measurement is never worth surfacing to a shopper.
  });
}

export function flushAnalytics(viaBeacon = false) {
  if (timer) { clearTimeout(timer); timer = null; }
  const batch = queue;
  queue = [];
  send(batch, viaBeacon);
}

/**
 * Records one thing the visitor did. Safe to call from anywhere: it does nothing on the server,
 * nothing before consent, and never throws into the caller.
 */
export function track(name: AnalyticsEventName, payload: AnalyticsPayload = {}) {
  if (typeof window === "undefined" || readConsent() !== "granted") return;

  const { productSlug, value, quantity, ...rest } = payload;
  try {
    window.gtag?.("event", name, { ...rest, ...(value === undefined ? {} : { value }), ...(quantity === undefined ? {} : { quantity }) });
  } catch {
    // Google's script is often blocked. The shop's own copy below still goes.
  }

  // `items` belongs to GA4's report shape and would bloat every row here, so it stays out.
  const meta = Object.fromEntries(Object.entries(rest).filter(([key]) => key !== "items"));
  queue.push({
    name,
    path: `${window.location.pathname}${window.location.search}`,
    productSlug,
    // Kobo in the database, as everywhere else in this codebase.
    value: value === undefined ? undefined : Math.round(value * 100),
    quantity,
    meta: Object.keys(meta).length ? meta : undefined,
  });

  if (queue.length >= MAX_BATCH) { flushAnalytics(); return; }
  if (!timer) timer = setTimeout(() => flushAnalytics(), FLUSH_AFTER);
}

/** Starts the page-leave flush once. Called by the provider that mounts with the app. */
export function watchForLeave() {
  const leave = () => { if (document.visibilityState === "hidden") flushAnalytics(true); };
  document.addEventListener("visibilitychange", leave);
  window.addEventListener("pagehide", () => flushAnalytics(true));
  return () => document.removeEventListener("visibilitychange", leave);
}
