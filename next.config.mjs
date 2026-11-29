import { legacyRedirects } from "./lib/redirects.mjs";

const basePath = process.env.BASE_PATH || "";

/** @type {import('next').NextConfig} */
const nextConfig = {
  ...(basePath ? { basePath } : {}),
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    // Next compares the percent-encoded request path, so non-ASCII Wix paths must be encoded here.
    return legacyRedirects.map(({ source, destination }) => ({ source: source.replace(/[^\x00-\x7f]+/g, encodeURIComponent), destination, statusCode: 301 }));
  },
  images: { formats: ["image/avif", "image/webp"] },
  outputFileTracingIncludes: {
    "/**": ["./app/globals.css"],
  },
};

export default nextConfig;
