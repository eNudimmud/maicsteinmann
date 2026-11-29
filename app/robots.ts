import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const origin = (process.env.SITE_ORIGIN || "http://127.0.0.1:8080").replace(/\/$/, "");
  const indexable = process.env.SITE_INDEXABLE === "1";
  return {
    rules: indexable
      ? [{ userAgent: "*", allow: "/", disallow: ["/admin", "/rendez-vous"] }]
      : [{ userAgent: "*", disallow: "/" }],
    sitemap: `${origin}/sitemap.xml`,
  };
}
