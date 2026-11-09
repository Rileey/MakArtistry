import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";
import { attachCustomerUploads } from "@/lib/repositories/customer-uploads";
import { briefItemsSchema, summarizeBrief } from "@/lib/custom-order";

const schema = z.object({
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  email: z.string().email(),
  companyName: z.string().max(120).optional(),
  productType: z.string().min(1).max(120),
  hasDesign: z.string().min(1).max(60),
  quantityRange: z.string().min(1).max(40),
  message: z.string().min(1).max(4000),
  uploads: z.array(z.string().max(400)).max(10).optional(),
  items: briefItemsSchema.optional(),
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, schema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(req, "customOrder");
  if (limited) return limited;
  const requestNumber = `MAK-Q${Date.now().toString(36).toUpperCase()}`;
  const { uploads, items, ...details } = parsed.data;
  // With a brief per product, the summary is worked out here rather than trusted from the browser.
  const summary = items ? summarizeBrief(items) : {};
  const created = await prisma.$transaction(async (tx) => {
    const request = await tx.customOrderRequest.create({ data: { ...details, ...summary, items, requestNumber } });
    await attachCustomerUploads(tx, [uploads, items], { customOrderRequestId: request.id });
    return request;
  });
  return NextResponse.json({ requestNumber: created.requestNumber }, { status: 201 });
}
