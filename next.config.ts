import type { NextConfig } from "next";

const config: NextConfig = {
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 82] },
  turbopack: { root: __dirname },
};

export default config;
