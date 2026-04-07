import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Vercel supports full Next.js with API routes
  // No static export needed

  images: {
    unoptimized: true,
  },
};

export default nextConfig;
