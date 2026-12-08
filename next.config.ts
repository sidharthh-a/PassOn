import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Keep the repository free of auto-generated agent instruction files.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
