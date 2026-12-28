import type { NextConfig } from "next";

import { LEGACY_REDIRECTS } from "./lib/auth/routes";

const nextConfig: NextConfig = {
  cacheComponents: true,
  async redirects() {
    return LEGACY_REDIRECTS.map((r) => ({ ...r, permanent: false }));
  },
};

export default nextConfig;
