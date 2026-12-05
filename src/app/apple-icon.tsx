import { ImageResponse } from "next/og";
import { BRAND, markDataUri } from "@/lib/brand";

// iOS wants a PNG for the home-screen icon, so the mark is rasterised here rather than served
// as the SVG the browsers get from icon.svg.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: BRAND.ink }}>
        <img src={markDataUri(180)} width={180} height={180} alt="" />
      </div>
    ),
    size,
  );
}
