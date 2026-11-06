import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublishedProduct } from "@/lib/repositories/products";
import { computePrice, validateConfiguration } from "@/lib/pricing";
import type { CartCustomization } from "@/lib/types";

const bodySchema = z.object({
  slug: z.string(),
  config: z.record(z.string(), z.unknown()),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const product = await getPublishedProduct(parsed.data.slug);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  const config = parsed.data.config as CartCustomization;
  const issues = validateConfiguration(product, config);
  if (issues.length > 0) {
    return NextResponse.json({ error: "Invalid configuration", issues }, { status: 422 });
  }
  const price = computePrice(product, config);
  return NextResponse.json(price);
}
