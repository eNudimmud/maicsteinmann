import type { MetadataRoute } from "next";
import { publicPaths } from "../lib/public-site.mjs";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = (process.env.SITE_ORIGIN || "http://127.0.0.1:8080").replace(/\/$/, "");
  return publicPaths.map((path) => ({
    url: path === "/" ? `${origin}/` : `${origin}${path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));
}
