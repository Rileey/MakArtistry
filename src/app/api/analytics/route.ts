import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { EVENT_NAMES } from "@/lib/analytics/events";
import { rateLimited } from "@/lib/rate-limit";

// Takes what the browser recorded after the visitor accepted analytics. Nothing identifying is
// kept: no IP, no account, no name. The country comes from the edge header the host already sets,
// and the session id was made up by the browser for this visit alone.

const MAX_EVENTS = 20;

const eventSchema = z.object({
  name: z.string().refine((name) => EVENT_NAMES.includes(name), "Unknown event"),
  path: z.string().max(300).default(""),
  productSlug: z.string().max(200).optional(),
  value: z.number().int().min(0).max(1_000_000_000).optional(),
  quantity: z.number().int().min(0).max(100_000).optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

const bodySchema = z.object({
  sessionId: z.string().min(1).max(100),
  referrer: z.string().max(500).optional(),
  events: z.array(eventSchema).min(1).max(MAX_EVENTS),
});

/** The host tells us the country without us ever seeing the address it came from. */
const countryOf = (headers: Headers) =>
  headers.get("x-vercel-ip-country") ?? headers.get("cf-ipcountry") ?? headers.get("x-country-code") ?? null;

function deviceOf(headers: Headers) {
  const agent = headers.get("user-agent") ?? "";
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(agent)) return "tablet";
  if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(agent)) return "mobile";
  return agent ? "desktop" : null;
}

/** Only where the referrer came from, never the full address someone was reading. */
function originOf(referrer: string | undefined) {
  if (!referrer) return null;
  try {
    return new URL(referrer).hostname.replace(/^www\./, "").slice(0, 200) || null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  let parsed;
  try {
    parsed = bodySchema.safeParse(await req.json());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  // A beacon cannot read a reply, so a bad batch is dropped quietly rather than explained.
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  const limited = await rateLimited(req, "analytics");
  if (limited) return limited;

  const country = countryOf(req.headers);
  const device = deviceOf(req.headers);
  const referrer = originOf(parsed.data.referrer);

  try {
    await prisma.analyticsEvent.createMany({
      data: parsed.data.events.map((event) => ({
        sessionId: parsed.data.sessionId,
        name: event.name,
        path: event.path.slice(0, 300),
        productSlug: event.productSlug ?? null,
        country,
        device,
        referrer,
        value: event.value ?? null,
        quantity: event.quantity ?? null,
        meta: (event.meta ?? undefined) as never,
      })),
    });
  } catch (error) {
    // Measurement must never cost a visitor their page.
    console.error("[analytics] Could not record the batch.", error);
  }
  return new NextResponse(null, { status: 204 });
}
