import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "gl.lnwfile.com" },
      { protocol: "https", hostname: "gg.lnwfile.com" },
      { protocol: "https", hostname: "aa.lnwfile.com" },
      { protocol: "https", hostname: "cdn.shopify.com" },
      { protocol: "https", hostname: "zerodesign.sgp1.digitaloceanspaces.com" },
      { protocol: "https", hostname: "sgp1.digitaloceanspaces.com" },
    ],
  },
};

export default nextConfig;
