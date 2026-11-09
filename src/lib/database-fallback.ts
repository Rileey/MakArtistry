import { Prisma } from "@prisma/client";

// Prisma's codes for "the database could not be reached at all", as opposed to a query that is wrong.
const UNREACHABLE_CODES = new Set(["P1001", "P1002", "P1008", "P1017"]);
const UNREACHABLE_TEXT = /Can't reach database server|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN/;

export function isDatabaseUnreachable(error: unknown) {
  if (error instanceof Prisma.PrismaClientInitializationError) return true;
  if (error instanceof Prisma.PrismaClientKnownRequestError && UNREACHABLE_CODES.has(error.code)) return true;
  return UNREACHABLE_TEXT.test(error instanceof Error ? error.message : String(error));
}

const QUIET_MS = 60_000;
let lastWarning = 0;

// Every read falls back to the built-in content when the database fails. Losing the connection
// fails them all at once, so that case gets one short warning a minute, not a full error per read.
// Anything else is likely a real bug, so it keeps the full error.
export function reportFallback(what: string, error: unknown, now = Date.now()) {
  if (isDatabaseUnreachable(error)) {
    if (now - lastWarning < QUIET_MS) return "quiet";
    lastWarning = now;
    console.warn(`[database] Can't reach the database, so pages are showing built-in content and no reviews (first noticed in ${what}). Check the network connection.`);
    return "warned";
  }
  console.error(`[database] ${what} failed, so the page is showing built-in content.`, error);
  return "error";
}
