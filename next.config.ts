import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Filing acknowledgements are uploaded through server actions (app limit 4 MB; Vercel's request cap is 4.5 MB).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
};

export default nextConfig;
