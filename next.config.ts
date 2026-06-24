import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable React 19 features
  experimental: {
    // Required for @react-pdf/renderer server-side usage
    serverComponentsExternalPackages: ["@react-pdf/renderer"],
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.youtube.com",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
      // Supabase Storage
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },

  // Headers for Trigger.dev webhook route
  async headers() {
    return [
      {
        source: "/api/billing/webhook",
        headers: [
          {
            key: "Content-Type",
            value: "application/json",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
