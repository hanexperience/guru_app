import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true, // Ignores TypeScript errors during build
  },
  eslint: {
    ignoreDuringBuilds: true, // Ignores ESLint errors during build
  },
  images: {
    remotePatterns: [
      // Your existing patterns
      {
        protocol: "https",
        hostname: "assets.woolworths.com.au",
      },
      {
        protocol: "https",
        hostname: "shop.coles.com.au",
      },
      {
        protocol: "https",
        hostname: "cdn0.woolworths.media",
      },
      {
        protocol: "https",
        hostname: "cdn.productimages.coles.com.au",
      },
      // --- ADD THIS OBJECT ---
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },
};

export default nextConfig;