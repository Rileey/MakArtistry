// A cart lives in the shopper's browser, so it outlives deploys — and it stores the photo URL
// each item was added with. When the shop moved to another Supabase project those saved URLs
// still named the old one, and next/image throws on a host that is not in next.config.ts,
// which took the whole cart drawer down rather than just dropping a thumbnail.
//
// Storage URLs only differ by host, so the path is kept and the host swapped for the one this
// build serves. Anything else unrecognised returns undefined, and the caller shows a blank tile.

const STORAGE_PATH = "/storage/v1/object/public/";

export function cartImageSrc(src: string | undefined | null): string | undefined {
  if (!src) return undefined;
  // Files served from the app itself, like /images/foo.svg, need no repair.
  if (src.startsWith("/")) return src;

  // Read inside the function so a test can set it; Next inlines the literal either way.
  const mediaHost = process.env.NEXT_PUBLIC_MEDIA_HOST ?? "";

  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return undefined;
  }

  if (!mediaHost) return undefined;
  if (url.host === mediaHost) return src;
  if (!url.pathname.startsWith(STORAGE_PATH)) return undefined;

  url.host = mediaHost;
  url.protocol = "https:";
  url.port = "";
  return url.toString();
}
