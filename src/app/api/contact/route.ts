import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";
import { contactSchema } from "@/lib/contact";

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, contactSchema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(req, "contact");
  if (limited) return limited;
  await prisma.contactSubmission.create({ data: parsed.data });
  return NextResponse.json({ ok: true }, { status: 201 });
}
