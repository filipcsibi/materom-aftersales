import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page here is per-user and behind login, so there is nothing to
  // prerender or cache: Cache Components stays off.
  // Logo-urile se servesc direct din /public: optimizarea de imagini Vercel
  // are limită pe planul gratuit, iar când se termină logo-ul LEPAS nu mai apare.
  images: {
    unoptimized: true,
  },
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
