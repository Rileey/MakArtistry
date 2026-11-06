import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import type { z } from "zod";

// Reads and validates a JSON body. Callers return `response` when `data` is missing.
export async function parseJsonBody<T extends z.ZodType>(request: Request, schema: T) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (parsed.success) return { data: parsed.data as z.infer<T> };
  const fieldErrors = "flatten" in parsed.error ? (parsed.error as z.ZodError).flatten().fieldErrors : {};
  return { response: NextResponse.json({ error: "Validation failed", issues: fieldErrors }, { status: 422 }) };
}

export const clientIp = (headers: Headers) => headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

// Lets rate limits recognise a visitor without storing their IP address.
export const visitorHash = (request: Request) => createHash("sha256").update(`${process.env.AUTH_SECRET}:${clientIp(request.headers) ?? "unknown"}`).digest("hex");
