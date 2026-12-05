import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { LIMIT_MESSAGE } from "@/lib/rate-limit-message";
import { visitorHash } from "@/lib/request";

const HOUR = 3_600_000;

// Per visitor, per hour. Mobile networks put many people behind one address,
// so these leave room for several real customers sharing it.
// Analytics is a batch of up to 20 events per request and one shopper sends a batch per page, so
// its ceiling is far higher than the form limits: a shared mobile network can put dozens of real
// customers behind one address. It is here to stop a flood, not to pace a shopper, and when it
// does bite the only cost is a gap in the figures.
const HOURLY_LIMITS = { analytics: 3000, contact: 10, customOrder: 10, newsletter: 20, order: 20, register: 10, passwordReset: 10, passwordResetSave: 20 };

// Returns the response to send when the visitor is over their limit, otherwise null.
export async function rateLimited(request: Request, scope: keyof typeof HOURLY_LIMITS) {
  const window = Math.floor(Date.now() / HOUR);
  const key = `${scope}:${visitorHash(request)}:${window}`;
  try {
    const { count } = await prisma.rateLimit.upsert({
      where: { key },
      create: { key, count: 1, expiresAt: new Date((window + 2) * HOUR) },
      update: { count: { increment: 1 } },
    });
    if (count <= HOURLY_LIMITS[scope]) return null;
  } catch (error) {
    // A fault in this check must never cost a real order.
    console.error("[rate-limit] Could not check the limit.", error);
    return null;
  }
  return NextResponse.json({ error: LIMIT_MESSAGE }, { status: 429 });
}

export const clearExpiredRateLimits = () => prisma.rateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
