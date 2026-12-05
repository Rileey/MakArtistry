import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUploader } from "../guard";
import { prisma } from "@/lib/db";
import { isStoredPath } from "@/lib/media-storage-path";
import { mediaFolderSchema, mediaKindForMime, mediaSizeLimit, validateMediaSignature } from "@/lib/media-validation";
import { publicUrl, readObjectStart, removeObject } from "@/lib/storage";

const dimension = z.number().int().positive().max(100000).optional();
const schema = z.object({ path: z.string().max(200), mimeType: z.string().max(100), folder: mediaFolderSchema, altText: z.string().trim().max(300), width: dimension, height: dimension, duration: z.number().positive().optional() });

// The browser uploaded straight to storage, so nothing it says is trusted until the file is checked here.
export async function POST(request: Request) {
  const { principal, response } = await requireUploader();
  if (!principal) return response;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "That upload could not be recorded." }, { status: 400 });
  const { path, mimeType, folder, altText, width, height, duration } = parsed.data;
  const kind = mediaKindForMime(mimeType);
  if (!kind || !isStoredPath(path, folder)) return NextResponse.json({ error: "That upload could not be recorded." }, { status: 400 });
  if (!(await prisma.mediaLibrary.findUnique({ where: { folder }, select: { id: true } }))) return NextResponse.json({ error: "That library no longer exists. Choose another." }, { status: 400 });
  if (kind === "IMAGE" && !altText) return NextResponse.json({ error: "Alt text is required for images." }, { status: 400 });

  const stored = await readObjectStart(path);
  if (!stored) return NextResponse.json({ error: "The file did not reach storage. Try again." }, { status: 400 });
  const valid = validateMediaSignature(stored.bytes, mimeType) && stored.byteSize <= mediaSizeLimit(kind);
  if (!valid) {
    await removeObject(path).catch(() => undefined);
    return NextResponse.json({ error: "The file content does not match its type, or it is too large." }, { status: 400 });
  }
  try {
    const url = publicUrl(path);
    const asset = await prisma.$transaction(async (tx) => {
      const created = await tx.mediaAsset.create({ data: { providerKey: `supabase/${path}`, url, secureUrl: url, kind, mimeType, byteSize: stored.byteSize, width, height, duration, altText, folder, uploaderId: principal.id } });
      await tx.auditLog.create({ data: { actorId: principal.id, action: "media.uploaded", entityType: "MediaAsset", entityId: created.id, afterData: { providerKey: created.providerKey, kind, mimeType, byteSize: stored.byteSize } } });
      return created;
    });
    return NextResponse.json({ asset: { id: asset.id, url: asset.secureUrl, altText: asset.altText } }, { status: 201 });
  } catch (error) {
    await removeObject(path).catch(() => undefined);
    throw error;
  }
}
