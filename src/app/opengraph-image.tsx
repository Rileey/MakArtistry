import { ImageResponse } from "next/og";
import { BRAND, markDataUri } from "@/lib/brand";

// The card WhatsApp, X, Facebook and Slack show when someone shares the shop. Without one they
// pick an arbitrary image off the page, or none at all.
export const alt = "Mak Artistry — everyday art, made in Lagos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          background: BRAND.ink,
          color: BRAND.cream,
          padding: 80,
        }}
      >
        <img src={markDataUri(220)} width={220} height={220} alt="" />
        <div style={{ marginTop: 44, fontSize: 68, fontWeight: 700, letterSpacing: -1 }}>{BRAND.name}</div>
        <div style={{ marginTop: 18, fontSize: 32, color: "#d9cfc6", textAlign: "center" }}>{BRAND.tagline}</div>
      </div>
    ),
    size,
  );
}
