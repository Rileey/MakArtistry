import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_ROLE_PERMISSIONS, PERMISSIONS } from "../src/lib/auth/permissions";

test("customer USER role never receives an admin permission", () => {
  assert.deepEqual(DEFAULT_ROLE_PERMISSIONS.USER, []);
});

test("owner receives the complete permission catalogue", () => {
  assert.deepEqual([...DEFAULT_ROLE_PERMISSIONS.OWNER].sort(), [...PERMISSIONS].sort());
});

test("editor cannot view orders, products, users, or roles", () => {
  for (const permission of ["orders.view", "products.view", "users.view", "roles.manage"] as const) assert.equal(DEFAULT_ROLE_PERMISSIONS.EDITOR.includes(permission as never), false);
  assert.equal(DEFAULT_ROLE_PERMISSIONS.EDITOR.includes("blog.create"), true);
  assert.equal(DEFAULT_ROLE_PERMISSIONS.EDITOR.includes("media.upload"), true);
});
