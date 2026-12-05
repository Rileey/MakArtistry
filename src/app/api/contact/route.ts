import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";
import { contactSchema, type ContactReference } from "@/lib/contact";
import { getPortfolio } from "@/lib/repositories/content";

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, contactSchema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(req, "contact");
  if (limited) return limited;
  const { portfolioId, ...message } = parsed.data;
  // An unknown or hidden project is left off rather than refusing the message.
  const project = portfolioId ? (await getPortfolio()).find(({ id }) => id === portfolioId) : undefined;
  const reference: ContactReference | undefined = project && { kind: "portfolio", id: project.id, title: project.title, image: project.image };
  await prisma.contactSubmission.create({ data: { ...message, reference } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
