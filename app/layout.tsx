import type { Metadata } from "next";
import "./globals.css";
import { SiteFooter, SiteHeader } from "./components/SiteChrome";

export const metadata: Metadata = { title: "Maïc Steinmann | Cabinet", robots: {index:false,follow:false} };

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr-CH">
      <body className="has-chrome">
        <a className="skip" href="#contenu">Aller au contenu</a>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
