import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";

const schema = z.object({
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  email: z.string().email(),
  subject: z.string().min(1).max(60),
  message: z.string().min(20).max(4000),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, schema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(req, "contact");
  if (limited) return limited;
  await prisma.contactSubmission.create({ data: parsed.data });
  return NextResponse.json({ ok: true }, { status: 201 });
}
