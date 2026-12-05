import "server-only";
import { prisma } from "@/lib/db";
import type { PickerMedia } from "@/components/admin/ImagePicker";

// Every image, newest first, with the name of its library so pickers can filter by it.
export async function loadPickerMedia(): Promise<PickerMedia[]> {
  const [libraries, media] = await Promise.all([
    prisma.mediaLibrary.findMany({ select: { folder: true, name: true } }),
    prisma.mediaAsset.findMany({ where: { kind: "IMAGE" }, orderBy: { createdAt: "desc" }, select: { id: true, altText: true, secureUrl: true, folder: true } }),
  ]);
  const names = new Map(libraries.map(({ folder, name }) => [folder, name]));
  return media.map(({ folder, ...asset }) => ({ ...asset, library: names.get(folder) ?? "Other" }));
}
