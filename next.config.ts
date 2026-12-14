import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* keeps Next from writing an AGENTS.md into the project */
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
