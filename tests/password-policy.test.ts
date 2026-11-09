import assert from "node:assert/strict";
import test from "node:test";
import { minimumPasswordLength, passwordHint, passwordProblem } from "../src/lib/password-policy";

test("customers need 10 characters and staff 14", () => {
  assert.equal(minimumPasswordLength("CUSTOMER"), 10);
  assert.equal(minimumPasswordLength("STAFF"), 14);
  assert.equal(passwordProblem("Abcdefgh12", "CUSTOMER"), null);
  assert.equal(passwordProblem("Abcdefgh12", "STAFF"), "Use at least 14 characters.");
  assert.equal(passwordProblem("Abcdefghijkl12", "STAFF"), null);
});

test("a password needs a lowercase letter, an uppercase letter and a number", () => {
  assert.equal(passwordProblem("ABCDEFGH12", "CUSTOMER"), "Include a lowercase letter.");
  assert.equal(passwordProblem("abcdefgh12", "CUSTOMER"), "Include an uppercase letter.");
  assert.equal(passwordProblem("Abcdefghij", "CUSTOMER"), "Include a number.");
  assert.equal(passwordProblem(`A1${"a".repeat(199)}`, "CUSTOMER"), "Use 200 characters or fewer.");
});

test("the hint states the same rules the check applies", () => {
  assert.match(passwordHint("STAFF"), /14 characters/);
  assert.match(passwordHint("CUSTOMER"), /10 characters/);
});
