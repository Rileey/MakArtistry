import test from "node:test";
import assert from "node:assert/strict";
import { canTransition, CUSTOM_ORDER_TRANSITIONS, ORDER_TRANSITIONS } from "../src/lib/admin/workflows";

test("order workflow rejects skipping from pending to completed", () => { assert.equal(canTransition(ORDER_TRANSITIONS, "PENDING", "COMPLETED"), false); });
test("order workflow permits expected fulfilment progress", () => { assert.equal(canTransition(ORDER_TRANSITIONS, "CONFIRMED", "PROCESSING"), true); });
test("closed custom requests cannot be reopened by a direct mutation", () => { assert.equal(canTransition(CUSTOM_ORDER_TRANSITIONS, "CLOSED", "REVIEWING"), false); });
