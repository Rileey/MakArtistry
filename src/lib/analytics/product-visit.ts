"use client";

import { flushAnalytics, track } from "@/lib/analytics/track";
import type { LeaveReason } from "@/lib/analytics/events";

// Holds what happened on the product page the visitor is looking at, so that when they leave
// without buying there is something to say about why. A browser cannot know a reason; it can only
// report what it watched. That is what this records, and the dashboard presents it as evidence
// rather than as a verdict.

/** Below this, the visitor did not read the page; they glanced at it. */
const GLANCE_MS = 5000;

type Visit = {
  slug: string;
  title: string;
  startedAt: number;
  /** How many times an option was changed. Choosing and not adding is the strongest signal here. */
  changes: number;
  /** Whether configuring pushed the price above the product's starting price. */
  priceRose: boolean;
  added: boolean;
  errorShown: boolean;
  unavailable: boolean;
  quoteOnly: boolean;
};

let visit: Visit | null = null;

export function startVisit(start: Pick<Visit, "slug" | "title" | "unavailable" | "quoteOnly">) {
  visit = { ...start, startedAt: Date.now(), changes: 0, priceRose: false, added: false, errorShown: false };
}

export function noteOptionChange(priceRose: boolean) {
  if (!visit) return;
  visit.changes += 1;
  visit.priceRose = visit.priceRose || priceRose;
}

export function noteAdded() {
  if (visit) visit.added = true;
}

export function noteError() {
  if (visit) visit.errorShown = true;
}

/** Exported so the order of precedence can be tested; a reason is only as good as its order. */
export function reasonFor(state: Omit<Visit, "slug" | "title" | "startedAt" | "added">, dwell: number): LeaveReason {
  if (state.errorShown) return "error_shown";
  if (state.unavailable) return "unavailable";
  if (state.quoteOnly) return "quote_only";
  // Touching an option is interest however brief the visit was, so it outranks the clock.
  if (state.changes > 0) return state.priceRose ? "price_shown" : "configured_no_add";
  if (dwell < GLANCE_MS) return "glanced";
  return "read_no_add";
}

/**
 * Called when the page is left. Someone who added to the cart did not leave empty-handed, so
 * nothing is recorded for them. `leavingPage` sends the batch by beacon, because a tab that is
 * closing will not wait for a normal request.
 */
export function endVisit(leavingPage = false) {
  const state = visit;
  visit = null;
  if (!state || state.added) return;
  const dwell = Date.now() - state.startedAt;
  track("product_left", {
    productSlug: state.slug,
    reason: reasonFor(state, dwell),
    seconds: Math.round(dwell / 1000),
    changes: state.changes,
  });
  if (leavingPage) flushAnalytics(true);
}
