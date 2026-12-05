import assert from "node:assert/strict";
import test from "node:test";
import { reasonFor } from "@/lib/analytics/product-visit";
import { EVENT_NAMES, LEAVE_REASONS, type LeaveReason } from "@/lib/analytics/events";

// The reason a visitor appears to have left is the one judgement this feature makes, so the order
// it is decided in is the thing worth pinning down. A certain fact always beats a guess: an error
// the shop showed outranks "they looked at the price", which outranks "they were only here a moment".

const state = (over: Partial<Parameters<typeof reasonFor>[0]> = {}) => ({
  changes: 0,
  priceRose: false,
  errorShown: false,
  unavailable: false,
  quoteOnly: false,
  ...over,
});

const LONG = 60_000;

test("an error the shop showed outranks every softer signal", () => {
  const reason = reasonFor(state({ errorShown: true, unavailable: true, quoteOnly: true, changes: 4, priceRose: true }), 1_000);
  assert.equal(reason, "error_shown");
});

test("a product nobody could buy is not a product nobody wanted", () => {
  assert.equal(reasonFor(state({ unavailable: true, changes: 3 }), LONG), "unavailable");
  assert.equal(reasonFor(state({ quoteOnly: true, changes: 3 }), LONG), "quote_only");
});

test("a glance is only a glance when nothing else happened", () => {
  assert.equal(reasonFor(state(), 1_200), "glanced");
  // Choosing options in the first seconds is interest, so dwell no longer decides it.
  assert.equal(reasonFor(state({ changes: 2 }), 1_200), "configured_no_add");
});

test("configuring is told apart from configuring into a higher price", () => {
  assert.equal(reasonFor(state({ changes: 2 }), LONG), "configured_no_add");
  assert.equal(reasonFor(state({ changes: 2, priceRose: true }), LONG), "price_shown");
});

test("reading the page and leaving is the last resort, not the default", () => {
  assert.equal(reasonFor(state(), LONG), "read_no_add");
});

test("every reason the code can produce has wording for the dashboard", () => {
  const produced: LeaveReason[] = [
    reasonFor(state({ errorShown: true }), LONG),
    reasonFor(state({ unavailable: true }), LONG),
    reasonFor(state({ quoteOnly: true }), LONG),
    reasonFor(state(), 500),
    reasonFor(state({ changes: 1 }), LONG),
    reasonFor(state({ changes: 1, priceRose: true }), LONG),
    reasonFor(state(), LONG),
  ];
  for (const reason of produced) assert.ok(LEAVE_REASONS[reason], `${reason} has no label`);
});

test("the names the browser sends are all names the server will accept", () => {
  // The API rejects anything not on this list, so a typo in an event name would silently drop it.
  for (const name of ["view_item", "add_to_cart", "purchase", "product_left", "checkout_left", "checkout_error", "page_view"]) {
    assert.ok(EVENT_NAMES.includes(name), `${name} is not an accepted event`);
  }
  assert.equal(new Set(EVENT_NAMES).size, EVENT_NAMES.length, "an event name is listed twice");
});
