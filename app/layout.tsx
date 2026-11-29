import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";
import { SiteFooter, SiteHeader } from "./components/SiteChrome";
import { businessJsonLd } from "../lib/public-site.mjs";
import { getPool } from "../lib/db.mjs";
import { loadSite } from "../lib/content.mjs";

const origin = process.env.SITE_ORIGIN || "http://127.0.0.1:8080";
const indexable = process.env.SITE_INDEXABLE === "1";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: "Maïc Steinmann — Shiatsu à La Sarraz", template: "%s" },
  description: "Cabinet de Shiatsu, Maïc Steinmann, à La Sarraz.",
  robots: indexable ? { index: true, follow: true } : {index:false,follow:false},
  openGraph: {
    type: "website",
    locale: "fr_CH",
    siteName: "Maïc Steinmann",
    images: [{ url: "/media/portrait-1600.webp", width: 1600, height: 901, alt: "Maïc Steinmann dans le cabinet, à La Sarraz." }],
  },
};

export const dynamic = "force-dynamic";

export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const headerList = await headers();
  const configured = (process.env.BASE_PATH || "").replace(/\/$/, "");
  const forwarded = (headerList.get("x-forwarded-prefix") || "").replace(/\/$/, "");
  const base = configured ? "" : forwarded;
  const site = await loadSite(getPool());
  const jsonLd = JSON.stringify(businessJsonLd(origin)).replace(/</g, "\\u003c");
  return (
    <html lang="fr-CH">
      <body className="has-chrome">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
        <a className="skip" href="#contenu">Aller au contenu</a>
        <SiteHeader base={base} />
        {children}
        <SiteFooter base={base} address={site.cabinet.address} phone={site.cabinet.phone} />
      </body>
    </html>
  );
}
