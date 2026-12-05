import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { removeOldAnalytics } from "@/lib/repositories/analytics";
import { clearExpiredRateLimits } from "@/lib/rate-limit";
import { removeAbandonedUploads } from "@/lib/repositories/customer-uploads";
import { storageConfigured } from "@/lib/storage";

export const dynamic = "force-dynamic";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

// Vercel calls this daily, sending CRON_SECRET as a bearer token.
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  await clearExpiredRateLimits();
  // Measurement rows are kept for six months, which is long enough to compare a season.
  const analytics = await removeOldAnalytics();
  if (!storageConfigured()) return NextResponse.json({ error: "Storage is not configured.", analytics }, { status: 503 });
  return NextResponse.json({ removed: await removeAbandonedUploads(), analytics });
}
