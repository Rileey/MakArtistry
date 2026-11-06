import test from "node:test";
import assert from "node:assert/strict";
import { validateProductConfiguration } from "../src/lib/product-schema";

test("product configuration rejects unknown visibility dependencies", () => {
  assert.throws(() => validateProductConfiguration([{ id: "message", type: "text", label: "Message", visibleWhen: [{ fieldId: "missing", operator: "truthy" }] }], []), /unknown field/);
});
test("product configuration rejects cycles", () => {
  assert.throws(() => validateProductConfiguration([{ id: "a", type: "toggle", label: "A", visibleWhen: [{ fieldId: "b", operator: "truthy" }] }, { id: "b", type: "toggle", label: "B", visibleWhen: [{ fieldId: "a", operator: "truthy" }] }], []), /cycle/);
});
test("pricing adjustments require integer kobo", () => {
  assert.throws(() => validateProductConfiguration([{ id: "custom", type: "toggle", label: "Custom" }], [{ id: "fee", label: "Fee", adjustmentType: "fixed", amount: 10.5, when: [{ fieldId: "custom", operator: "truthy" }] }]));
});
