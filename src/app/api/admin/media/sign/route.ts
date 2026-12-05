import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUploader } from "../guard";
import { mediaExtension, mediaFolderSchema, mediaKindForMime, mediaSizeLimit } from "@/lib/media-validation";
import { prisma } from "@/lib/db";
import { createSignedUpload, storageConfigured } from "@/lib/storage";

const schema = z.object({ mimeType: z.string().max(100), byteSize: z.number().int().positive(), folder: mediaFolderSchema, altText: z.string().trim().max(300) });

export async function POST(request: Request) {
  const { response } = await requireUploader();
  if (response) return response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a file and a library." }, { status: 400 });
  const { mimeType, byteSize, folder, altText } = parsed.data;
  const kind = mediaKindForMime(mimeType);
  const extension = mediaExtension(mimeType);
  if (!kind || !extension) return NextResponse.json({ error: "This file type is not allowed." }, { status: 400 });
  if (byteSize > mediaSizeLimit(kind)) return NextResponse.json({ error: `That ${kind.toLowerCase()} is over the ${mediaSizeLimit(kind) / 1024 / 1024} MB limit.` }, { status: 400 });
  if (kind === "IMAGE" && !altText) return NextResponse.json({ error: "Alt text is required for images." }, { status: 400 });
  if (!(await prisma.mediaLibrary.findUnique({ where: { folder }, select: { id: true } }))) return NextResponse.json({ error: "That library no longer exists. Choose another." }, { status: 400 });
  if (!storageConfigured()) return NextResponse.json({ error: "Uploads are not set up yet. Add the Supabase key to the site settings." }, { status: 503 });
  const path = `${folder}/${randomUUID()}.${extension}`;
  return NextResponse.json({ path, ...(await createSignedUpload(path)) });
}
