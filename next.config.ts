import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    // CI runs `npm run typecheck`; avoid repeating the same pass during the production bundle.
    ignoreBuildErrors: true,
  },
  experimental: {
    cpus: 2,
  },
};

export default nextConfig;
