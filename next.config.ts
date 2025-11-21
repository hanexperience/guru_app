// next.config.ts

import { join } from "path";
import type { NextConfig } from "next";
import nextPWA from "next-pwa";

// 1. Create a PWA-wrapper with *only* PluginOptions:
const withPWA = nextPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  // SUGGESTION: Disable PWA for Capacitor builds if possible. 
  // Service Workers inside native apps often cause caching conflicts and white screens.
  disable: process.env.NODE_ENV === "development",
});

// 2. Define your “pure” Next.js config with the Webpack fix:
const nextConfig: NextConfig = {
  output: 'export',
  
  // 🟢 CRITICAL FIX FOR CAPACITOR 🟢
  // This forces Next.js to create 'cookbook/community/index.html' instead of 'cookbook/community.html'.
  // Capacitor's internal server resolves directory indexes perfectly, stopping the 404/White Screen crashes.
  trailingSlash: true,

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
      {
        protocol: 'https',
        hostname: 'buzwriwmcanlaqjtdqzi.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/groceries/**',
      },
    ],
    // For 'output: export' to work with images, you must disable image optimization.
    unoptimized: true,
  },
};

// 3. Export your NextConfig *wrapped* by the PWA plugin:
export default withPWA(nextConfig);