import { legacyRedirects } from "./lib/redirects.mjs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    return legacyRedirects;
  },
  images: { formats: ["image/avif", "image/webp"] },
  outputFileTracingIncludes: {
    "/**": ["./app/globals.css"],
  },
};

export default nextConfig;
