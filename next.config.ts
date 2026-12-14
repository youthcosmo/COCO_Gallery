import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/api/music": ["./COCO Gallery - 음악 카페/**/*"],
    "/api/music/*": ["./COCO Gallery - 음악 카페/**/*"],
    "/api/photos": ["./COCO Gallery - 사진 보관소/**/*"],
    "/api/photos/**": ["./COCO Gallery - 사진 보관소/**/*"],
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
