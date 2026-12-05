import { z } from "zod";
import { slugify } from "./slug";

// The three libraries the site started with. Pages default to them, so they cannot be deleted.
export const BUILT_IN_LIBRARIES = { products: "makartistry/products", blog: "makartistry/blog", siteContent: "makartistry/site-content" } as const;
export const isBuiltInLibrary = (folder: string) => (Object.values(BUILT_IN_LIBRARIES) as string[]).includes(folder);

export const libraryNameSchema = z.string().trim().min(2, "Give the library a name of at least 2 characters.").max(60, "Keep the library name under 60 characters.");

// New files go to makartistry/<name as a slug>/<uuid>.<extension>, so the name must make a usable slug.
export function libraryFolder(name: string) {
  const slug = slugify(name).slice(0, 60).replace(/-$/, "");
  return slug ? `makartistry/${slug}` : null;
}
