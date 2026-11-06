import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";
import { getPublishedProducts } from "@/lib/repositories/products";
import { computePrice, validateConfiguration } from "@/lib/pricing";
import { attachCustomerUploads } from "@/lib/repositories/customer-uploads";
import type { CartCustomization } from "@/lib/types";

const MAX_CUSTOMIZATION_LENGTH = 20_000;

const itemSchema = z.object({
  productSlug: z.string(),
  quantity: z.number().int().min(1).max(1000),
  customization: z.record(z.string(), z.unknown()).refine((value) => JSON.stringify(value).length <= MAX_CUSTOMIZATION_LENGTH, "Those options are too long."),
});

const schema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  phone: z.string().regex(/^\+?[\d\s()-]{7,20}$/),
  address: z.string().min(4).max(200),
  city: z.string().min(1).max(80),
  state: z.string().min(1).max(80),
  items: z.array(itemSchema).min(1).max(50),
});

const SHIPPING_FLAT = 2500;

export async function POST(req: Request) {
  const parsed = await parseJsonBody(req, schema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(req, "order");
  if (limited) return limited;

  // Recompute every line server-side — never trust client prices.
  const lines: Array<{
    productSlug: string;
    productTitle: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    customization: string;
    imageUrl: string;
    inventoryManaged: boolean;
  }> = [];
  let subtotal = 0;
  const catalogue = new Map((await getPublishedProducts()).map((product) => [product.slug, product]));
  for (const item of parsed.data.items) {
    const product = catalogue.get(item.productSlug);
    if (!product || product.price == null) {
      return NextResponse.json({ error: `Unknown product ${item.productSlug}` }, { status: 422 });
    }
    const config = { ...item.customization, quantity: item.quantity } as CartCustomization;
    const issues = validateConfiguration(product, config);
    if (issues.length > 0) {
      return NextResponse.json({ error: issues[0].message, issues }, { status: 422 });
    }
    const price = computePrice(product, config);
    subtotal += price.subtotal;
    lines.push({
      productSlug: product.slug,
      productTitle: product.title,
      quantity: price.quantity,
      unitPrice: price.unitPrice,
      lineTotal: price.subtotal,
      customization: JSON.stringify(item.customization),
      imageUrl: product.images[0],
      inventoryManaged: product.inventoryManaged === true,
    });
  }

  const orderNumber = `MAK-${Date.now().toString(36).toUpperCase()}`;
  const order = await prisma.$transaction(async (tx) => {
    for (const line of lines) {
      if (!line.inventoryManaged) continue;
      const reserved = await tx.product.updateMany({
        where: {
          slug: line.productSlug,
          status: "PUBLISHED",
          isAvailable: true,
          availableQuantity: { gte: line.quantity },
        },
        data: { availableQuantity: { decrement: line.quantity } },
      });
      if (reserved.count !== 1) {
        throw new Error(`INSUFFICIENT_STOCK:${line.productSlug}`);
      }
      await tx.product.updateMany({
        where: { slug: line.productSlug, availableQuantity: 0 },
        data: { isAvailable: false },
      });
    }

    const created = await tx.order.create({
      data: {
        orderNumber,
        email: parsed.data.email,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        phone: parsed.data.phone,
        address: parsed.data.address,
        city: parsed.data.city,
        state: parsed.data.state,
        subtotal,
        shipping: SHIPPING_FLAT,
        total: subtotal + SHIPPING_FLAT,
        status: "CONFIRMED",
        items: {
          create: lines.map((line) => ({
            productSlug: line.productSlug,
            productTitle: line.productTitle,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            lineTotal: line.lineTotal,
            customization: line.customization,
            imageUrl: line.imageUrl,
          })),
        },
      },
    });
    await attachCustomerUploads(tx, lines.map(({ customization }) => customization), { orderId: created.id });
    return created;
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message.startsWith("INSUFFICIENT_STOCK:")) return null;
    throw error;
  });

  if (!order) {
    return NextResponse.json(
      { error: "One or more products no longer have enough stock. Refresh your cart and try again." },
      { status: 409 },
    );
  }

  return NextResponse.json(
    { orderNumber: order.orderNumber, total: order.total },
    { status: 201 }
  );
}
