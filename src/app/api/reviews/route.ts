import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseJsonBody, visitorHash } from "@/lib/request";
import { reviewSchema } from "@/lib/reviews";

const HOURLY_LIMIT_PER_VISITOR = 5;
const HOUR = 3_600_000;

// Open to guests, because customers can buy without an account. Nothing shows publicly until staff approve it.
export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, reviewSchema);
  if (!parsed.data) return parsed.response;
  const { productSlug, website, title, ...review } = parsed.data;
  // Only bots fill the hidden field, so they get a normal reply and nothing is saved.
  if (website) return NextResponse.json({ ok: true }, { status: 201 });

  const ipHash = visitorHash(request);
  const recent = await prisma.productReview.count({ where: { ipHash, createdAt: { gt: new Date(Date.now() - HOUR) } } });
  if (recent >= HOURLY_LIMIT_PER_VISITOR) return NextResponse.json({ error: "Too many reviews right now. Please try again later." }, { status: 429 });

  const product = await prisma.product.findFirst({ where: { slug: productSlug, status: "PUBLISHED" }, select: { id: true } });
  if (!product) return NextResponse.json({ error: "That product could not be found." }, { status: 404 });
  const purchase = await prisma.orderItem.findFirst({ where: { productSlug, order: { email: { equals: review.email, mode: "insensitive" }, status: { not: "CANCELLED" } } }, select: { id: true } });

  try {
    await prisma.productReview.create({ data: { ...review, title: title || null, productId: product.id, ipHash, verifiedPurchase: Boolean(purchase) } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "You have already reviewed this product." }, { status: 409 });
    throw error;
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
