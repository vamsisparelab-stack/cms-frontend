import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const backend = process.env.NODE_ENV === "development"
      ? "http://localhost:4000"
      : process.env.NEXT_PUBLIC_CMS_URL?.trim();
    if (!backend) return [];
    const origin = new URL(backend).origin;
    return ["login", "refresh", "logout"].map((action) => ({
      source: "/api/v1/auth/" + action,
      destination: origin + "/api/v1/auth/" + action,
    }));
  },
};
export default nextConfig;
