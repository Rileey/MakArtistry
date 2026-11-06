import assert from "node:assert/strict";
import test from "node:test";
import { getLoginDestination } from "../src/lib/auth/login-destination";

test("staff use the shared login and continue to admin", () => {
  assert.equal(getLoginDestination("STAFF"), "/admin");
});

test("customers use the shared login and continue to the public site", () => {
  assert.equal(getLoginDestination("CUSTOMER"), "/");
});

test("an unavailable session falls back safely to the public site", () => {
  assert.equal(getLoginDestination(undefined), "/");
});
