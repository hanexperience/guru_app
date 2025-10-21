// next.config.ts

import { join } from "path";
import type { NextConfig } from "next";
import nextPWA from "next-pwa";

// 1. Create a PWA-wrapper with *only* PluginOptions:
const withPWA = nextPWA({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
});

// 2. Define your “pure” Next.js config with the Webpack fix:
const nextConfig: NextConfig = {
  // Add this line back in
  output: 'export',

  // --- START OF FIX: Webpack Configuration ---
  webpack: (config, { isServer }) => {
    // This targets the problematic module that is crashing the build.
    // We tell Webpack to treat 'posthog-js' as an external dependency 
    // ONLY when building the server bundle.
    if (isServer) {
      config.externals.push('posthog-js');
    }

    return config;
  },
  // --- END OF FIX ---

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