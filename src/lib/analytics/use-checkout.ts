"use client";

import { useCallback, useEffect, useRef } from "react";
import { cartItems } from "@/lib/analytics/cart";
import type { LeaveReason } from "@/lib/analytics/events";
import { flushAnalytics, track } from "@/lib/analytics/track";
import type { CartItem } from "@/lib/types";

// Checkout is the one place where leaving is expensive, so it is the one place worth watching
// closely. Three things are recorded: that it was reached, what went wrong if anything did, and —
// if the order was never placed — which field the buyer was last in. A pile-up on one field is a
// field that needs fixing, and that is a finding no page view can give you.

/** Below this, nobody was filling anything in; they looked at the total and went. */
const GLANCE_MS = 6000;

export type CheckoutErrorKind = "out_of_stock" | "too_many_tries" | "details_rejected" | "network";

export function useCheckoutAnalytics({
  items,
  subtotal,
  shipping,
}: {
  items: CartItem[];
  subtotal: number;
  shipping: number;
}) {
  // Refs, not state: none of this should cause a re-render in the middle of someone typing, and
  // the handlers below read the latest cart without being rebuilt every time it changes.
  const visit = useRef({ startedAt: 0, lastField: "", error: "", done: false, empty: true });
  const cart = useRef({ items, subtotal });
  useEffect(() => {
    cart.current = { items, subtotal };
  }, [items, subtotal]);

  const reached = items.length > 0;

  useEffect(() => {
    if (!reached) return;
    visit.current.startedAt = Date.now();
    const { items: lines, subtotal: total } = cart.current;
    track("begin_checkout", { currency: "NGN", value: total, items: cartItems(lines) });
    // The total the buyer is asked for is the one with delivery in it; recording the moment it is
    // shown is what makes "left once they saw the real total" a measurable thing.
    track("shipping_revealed", { shipping, total: total + shipping });
  }, [reached, shipping]);

  const fieldTouched = useCallback((label: string) => {
    visit.current.lastField = label;
    visit.current.empty = false;
  }, []);

  const noteError = useCallback((kind: CheckoutErrorKind) => {
    visit.current.error = kind;
    track("checkout_error", { kind, field: visit.current.lastField || undefined });
  }, []);

  const notePurchase = useCallback((orderNumber: string, total: number) => {
    visit.current.done = true;
    const { items: lines } = cart.current;
    track("purchase", {
      transaction_id: orderNumber,
      currency: "NGN",
      value: total,
      shipping,
      items: cartItems(lines),
    });
  }, [shipping]);

  /** Sent when the buyer hands over their delivery details, which is GA4's own meaning for it. */
  const noteShippingSubmitted = useCallback(() => {
    const { items: lines, subtotal: total } = cart.current;
    track("add_shipping_info", { currency: "NGN", value: total + shipping, items: cartItems(lines) });
  }, [shipping]);

  useEffect(() => {
    if (!reached) return;

    const leave = (beacon: boolean) => {
      const state = visit.current;
      if (state.done) return;
      state.done = true;
      const dwell = Date.now() - state.startedAt;
      const reason: LeaveReason = state.error
        ? "error_shown"
        : !state.empty
          ? "started_details"
          : dwell < GLANCE_MS
            ? "glanced"
            : "shipping_shown";
      track("checkout_left", {
        reason,
        lastField: state.lastField || undefined,
        kind: state.error || undefined,
        seconds: Math.round(dwell / 1000),
        value: cart.current.subtotal,
      });
      if (beacon) flushAnalytics(true);
    };

    const onVisibility = () => { if (document.visibilityState === "hidden") leave(true); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      leave(false);
    };
  }, [reached]);

  return { fieldTouched, noteError, notePurchase, noteShippingSubmitted };
}
