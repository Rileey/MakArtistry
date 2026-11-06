import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CUSTOMER_UPLOAD_MAX_BYTES, CUSTOMER_UPLOAD_TYPES, safeFileName } from "@/lib/customer-uploads";
import { prisma } from "@/lib/db";
import { mediaExtension } from "@/lib/media-validation";
import { visitorHash } from "@/lib/request";
import { CUSTOMER_BUCKET, createSignedUpload, storageConfigured } from "@/lib/storage";

const HOURLY_LIMIT_PER_VISITOR = 20;
const DAILY_LIMIT_SITEWIDE = 300;
const HOUR = 3_600_000;

const schema = z.object({ fileName: z.string().min(1).max(300), mimeType: z.enum(CUSTOMER_UPLOAD_TYPES as [string, ...string[]]), byteSize: z.number().int().positive().max(CUSTOMER_UPLOAD_MAX_BYTES) });

// Open to guests, because customers can order without an account, so it is limited instead.
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please use a JPG, PNG, WebP, GIF, AVIF or PDF up to 10 MB." }, { status: 400 });
  if (!storageConfigured()) return NextResponse.json({ error: "Uploads are unavailable right now." }, { status: 503 });
  const ipHash = visitorHash(request);
  const now = Date.now();
  const [recent, today] = await Promise.all([
    prisma.customerUpload.count({ where: { ipHash, createdAt: { gt: new Date(now - HOUR) } } }),
    prisma.customerUpload.count({ where: { createdAt: { gt: new Date(now - 24 * HOUR) } } }),
  ]);
  if (recent >= HOURLY_LIMIT_PER_VISITOR || today >= DAILY_LIMIT_SITEWIDE) return NextResponse.json({ error: "Too many uploads right now. Please try again later." }, { status: 429 });

  const path = `${new Date(now).toISOString().slice(0, 7)}/${randomUUID()}.${mediaExtension(parsed.data.mimeType)}`;
  const { uploadUrl } = await createSignedUpload(path, CUSTOMER_BUCKET);
  const upload = await prisma.customerUpload.create({ data: { path, fileName: safeFileName(parsed.data.fileName), mimeType: parsed.data.mimeType, byteSize: parsed.data.byteSize, ipHash } });
  return NextResponse.json({ id: upload.id, uploadUrl });
}
