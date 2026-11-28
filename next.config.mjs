/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  images: { formats: ["image/avif", "image/webp"] },
  outputFileTracingIncludes: {
    "/**": ["./app/globals.css"],
  },
};

export default nextConfig;
