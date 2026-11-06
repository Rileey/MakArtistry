import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";
import { attachCustomerUploads } from "@/lib/repositories/customer-uploads";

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
});

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, schema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(req, "customOrder");
  if (limited) return limited;
  const requestNumber = `MAK-Q${Date.now().toString(36).toUpperCase()}`;
  const { uploads, ...details } = parsed.data;
  const created = await prisma.$transaction(async (tx) => {
    const request = await tx.customOrderRequest.create({ data: { ...details, requestNumber } });
    await attachCustomerUploads(tx, uploads, { customOrderRequestId: request.id });
    return request;
  });
  return NextResponse.json({ requestNumber: created.requestNumber }, { status: 201 });
}
