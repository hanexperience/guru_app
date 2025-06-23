// next.config.ts

export const output = "export";
import { join } from "path";
import type { NextConfig } from "next";
import nextPWA from "next-pwa";

// 1.  Create a PWA‐wrapper with *only* PluginOptions:
const withPWA = nextPWA({
  dest: "public",                             // <<— where to put sw.js
  register: true,                             // <<— auto register
  skipWaiting: true,                          // <<— activate new SW immediately
  disable: process.env.NODE_ENV === "development", // <<— turn off in dev
  // If you need custom Workbox options, nest them here:
  // workboxOptions: { navigateFallback: "/fallback.html" }
});

// 2.  Define your “pure” Next.js config:
const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "assets.woolworths.com.au" },
      { protocol: "https", hostname: "shop.coles.com.au" },
      { protocol: "https", hostname: "cdn0.woolworths.media" },
      { protocol: "https", hostname: "cdn.productimages.coles.com.au" },
      { protocol: "https", hostname: "placehold.co" },
    ],
  },
  // …any other Next.js‐supported keys here
};


// 3.  Export your NextConfig *wrapped* by the PWA plugin:
export default withPWA(nextConfig);
