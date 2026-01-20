import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  images: {
    domains: ["avatar.vercel.sh"],
  },
};

export default nextConfig;
