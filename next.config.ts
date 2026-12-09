import type { NextConfig } from "next";

const storageUrl = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  // Stops `next dev` recreating AGENTS.md and CLAUDE.md in the project.
  agentRules: false,
  images: {
    remotePatterns: storageUrl
      ? [{ protocol: storageUrl.protocol === "http:" ? "http" : "https", hostname: storageUrl.hostname, port: storageUrl.port, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  // A cart saved in a browser keeps the photo URL it was added with. Moving the shop to another
  // Supabase project leaves those pointing at the old one, which next/image then refuses because
  // the host is no longer allowed above. The client repairs them against this.
  env: { NEXT_PUBLIC_MEDIA_HOST: storageUrl?.host ?? "" },
  turbopack: {
    root: __dirname,
  },
  async redirects() {
    // Legacy paths from the original makartistry.shop site
    return [
      { source: "/about-us", destination: "/our-story", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/shop/checkout", destination: "/checkout", permanent: true },
      { source: "/shop/custom-order", destination: "/custom-order", permanent: true },
    ];
  },
};

export default nextConfig;
