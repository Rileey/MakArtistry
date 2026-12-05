import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

// Lets a phone install the shop to the home screen with the right name and mark instead of a
// screenshot, and tells Android which colour to paint the title bar.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name,
    short_name: "MakArtistry",
    description: BRAND.tagline,
    start_url: "/",
    display: "standalone",
    background_color: BRAND.cream,
    theme_color: BRAND.ink,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
