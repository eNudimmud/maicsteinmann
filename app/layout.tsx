import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Maïc Steinmann | Cabinet", robots: {index:false,follow:false} };
export default function Layout({children}: Readonly<{children: React.ReactNode}>) {
 return <html lang="fr-CH"><body>{children}</body></html>;
}
