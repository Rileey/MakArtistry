import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "@prisma/client";
import { isDatabaseUnreachable, reportFallback } from "../src/lib/database-fallback";

const unreachable = new Prisma.PrismaClientKnownRequestError("Can't reach database server at `aws-0-eu-west-2.pooler.supabase.com:5432`", { code: "P1001", clientVersion: "6" });
const realBug = new Prisma.PrismaClientKnownRequestError("The column `ProductCategory.description` does not exist", { code: "P2022", clientVersion: "6" });

function capture(run: () => void) {
  const seen: { warn: number; error: number } = { warn: 0, error: 0 };
  const { warn, error } = console;
  console.warn = () => { seen.warn += 1; };
  console.error = () => { seen.error += 1; };
  try { run(); } finally { console.warn = warn; console.error = error; }
  return seen;
}

test("a lost connection is told apart from a broken query", () => {
  assert.equal(isDatabaseUnreachable(unreachable), true);
  assert.equal(isDatabaseUnreachable(new Error("getaddrinfo ENOTFOUND nzqqmxnygleemebstmfo.supabase.co")), true);
  assert.equal(isDatabaseUnreachable(realBug), false);
  assert.equal(isDatabaseUnreachable(new TypeError("Cannot read properties of undefined")), false);
});

test("a lost connection warns once a minute however many reads fail", () => {
  const start = 10_000_000;
  const seen = capture(() => {
    assert.equal(reportFallback("the products", unreachable, start), "warned");
    for (let read = 1; read < 12; read += 1) assert.equal(reportFallback("the categories", unreachable, start + read), "quiet");
    assert.equal(reportFallback("the products", unreachable, start + 61_000), "warned");
  });
  assert.deepEqual(seen, { warn: 2, error: 0 });
});

test("any other failure keeps the full error", () => {
  const seen = capture(() => {
    assert.equal(reportFallback("the categories", realBug), "error");
    assert.equal(reportFallback("the categories", realBug), "error");
  });
  assert.deepEqual(seen, { warn: 0, error: 2 });
});

// Seen on 2026-11-16: once the database stopped answering, every other read on the home page
// waited 10 seconds for a free connection and failed with P2024, one full error per read.
test("waiting too long for a connection counts as the database being unavailable", () => {
  const poolTimeout = new Prisma.PrismaClientKnownRequestError("Timed out fetching a new connection from the connection pool. More info: http://pris.ly/d/connection-pool (Current connection pool timeout: 10, connection limit: 5)", { code: "P2024", clientVersion: "6" });
  assert.equal(isDatabaseUnreachable(poolTimeout), true);
  const seen = capture(() => {
    reportFallback("the faq list", poolTimeout, 50_000_000);
    for (let read = 1; read < 8; read += 1) reportFallback("the home page text", poolTimeout, 50_000_000 + read);
  });
  assert.deepEqual(seen, { warn: 1, error: 0 });
});
