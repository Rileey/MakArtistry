import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";

// Stored trimmed and in lower case, so the same address typed differently is one subscriber.
const schema = z.object({ email: z.string().trim().toLowerCase().email() });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email" }, { status: 422 });
  }
  const limited = await rateLimited(req, "newsletter");
  if (limited) return limited;
  await prisma.newsletterSubscription.upsert({
    where: { email: parsed.data.email },
    create: { email: parsed.data.email },
    update: {},
  });
  return NextResponse.json({ ok: true }, { status: 201 });
}
