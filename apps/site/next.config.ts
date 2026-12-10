import type { NextConfig } from "next";
import { allRoutesSecurityHeaders } from "@lc/config/security-headers";

const nextConfig: NextConfig = {
  transpilePackages: ["@lc/ui"],
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
  headers: allRoutesSecurityHeaders,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
