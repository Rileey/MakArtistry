import assert from "node:assert/strict";
import test from "node:test";
import { formatAuditAction, formatBytes, formatDateTime, formatKobo, formatNaira, formatStatus, initials, parseCustomization } from "../src/lib/admin/format";

test("statuses and audit actions read as plain English", () => {
  assert.equal(formatStatus("IN_PROGRESS"), "In progress");
  assert.equal(formatAuditAction("custom_order.updated"), "Custom order updated");
});

test("money keeps naira and kobo apart", () => {
  assert.equal(formatNaira(22000), "₦22,000");
  assert.equal(formatKobo(1850000), "₦18,500");
});

test("times display in Lagos whatever the server timezone", () => {
  assert.equal(formatDateTime(new Date("2026-11-03T23:30:00Z")), "4 Nov 2026, 00:30");
});

test("file sizes pick a readable unit", () => {
  assert.equal(formatBytes(512 * 1024), "512 KB");
  assert.equal(formatBytes(2.5 * 1024 * 1024), "2.5 MB");
});

test("initials fall back to the email address", () => {
  assert.equal(initials("Ada Okafor", "ada@example.com"), "AO");
  assert.equal(initials(null, "ada@example.com"), "A");
});

test("customization JSON becomes readable rows and bad input is safe", () => {
  assert.deepEqual(parseCustomization('{"ribbonColor":"gold","gift":true,"note":""}'), [
    { label: "Ribbon color", value: "gold" },
    { label: "Gift", value: "Yes" },
  ]);
  assert.deepEqual(parseCustomization("not json"), []);
  assert.deepEqual(parseCustomization("[1,2]"), []);
});
