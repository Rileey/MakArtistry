import { z } from "zod";

// A library's folder. The routes also check that the library exists.
export const mediaFolderSchema = z.string().max(120).regex(/^makartistry\/[a-z0-9]+(?:-[a-z0-9]+)*$/);

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);

function startsWith(buffer: Uint8Array, bytes: number[]) {
  return bytes.every((byte, index) => buffer[index] === byte);
}

export function validateMediaSignature(buffer: Uint8Array, mimeType: string) {
  if (mimeType === "image/jpeg") return startsWith(buffer, [0xff, 0xd8, 0xff]);
  if (mimeType === "image/png") return startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (mimeType === "application/pdf") return new TextDecoder().decode(buffer.slice(0, 5)) === "%PDF-";
  if (mimeType === "image/gif") return new TextDecoder().decode(buffer.slice(0, 6)).startsWith("GIF8");
  if (mimeType === "image/webp") return new TextDecoder().decode(buffer.slice(0, 4)) === "RIFF" && new TextDecoder().decode(buffer.slice(8, 12)) === "WEBP";
  if (mimeType === "image/avif" || mimeType === "video/mp4") return new TextDecoder().decode(buffer.slice(4, 12)).includes("ftyp");
  if (mimeType === "video/webm") return startsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3]);
  return false;
}

export function mediaKindForMime(mimeType: string): "IMAGE" | "VIDEO" | null {
  if (IMAGE_TYPES.has(mimeType)) return "IMAGE";
  if (VIDEO_TYPES.has(mimeType)) return "VIDEO";
  return null;
}

export function mediaSizeLimit(kind: "IMAGE" | "VIDEO") {
  return kind === "IMAGE" ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
}

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm", "application/pdf": "pdf" };

export const mediaExtension = (mimeType: string) => EXTENSIONS[mimeType] ?? null;
