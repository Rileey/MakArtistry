import { NextResponse } from "next/server";
import { z } from "zod";
import { CUSTOMER_UPLOAD_MAX_BYTES } from "@/lib/customer-uploads";
import { prisma } from "@/lib/db";
import { validateMediaSignature } from "@/lib/media-validation";
import { CUSTOMER_BUCKET, readPrivateObjectStart, removeObject } from "@/lib/storage";

// The browser uploaded straight to storage, so the file is checked here before it counts.
export async function POST(request: Request) {
  const parsed = z.object({ id: z.string().cuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That upload could not be found." }, { status: 400 });
  const upload = await prisma.customerUpload.findUnique({ where: { id: parsed.data.id } });
  if (!upload) return NextResponse.json({ error: "That upload could not be found." }, { status: 404 });
  if (upload.verified) return NextResponse.json({ fileName: upload.fileName });

  const stored = await readPrivateObjectStart(upload.path, CUSTOMER_BUCKET);
  if (!stored) return NextResponse.json({ error: "The file did not arrive. Please try again." }, { status: 400 });
  if (!validateMediaSignature(stored.bytes, upload.mimeType) || stored.byteSize > CUSTOMER_UPLOAD_MAX_BYTES) {
    await removeObject(upload.path, CUSTOMER_BUCKET).catch(() => undefined);
    await prisma.customerUpload.delete({ where: { id: upload.id } });
    return NextResponse.json({ error: `${upload.fileName} is not a valid image or PDF.` }, { status: 400 });
  }
  await prisma.customerUpload.update({ where: { id: upload.id }, data: { verified: true, byteSize: stored.byteSize } });
  return NextResponse.json({ fileName: upload.fileName });
}
