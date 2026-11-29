export const publicPaths = [
  "/",
  "/seance",
  "/a-propos",
  "/questions",
  "/contact",
  "/blog",
  "/blog/le-shiatsu-a-la-sarraz",
  "/mentions-legales",
  "/confidentialite",
  "/reserver",
];

export function businessJsonLd(origin) {
  const base = String(origin || "").replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "HealthAndBeautyBusiness",
    name: "Maïc Steinmann",
    url: base || undefined,
    image: `${base}/media/portrait-1600.webp`,
    telephone: "+41788538678",
    email: "maicsito@gmail.com",
    address: {
      "@type": "PostalAddress",
      streetAddress: "En Condémine 17",
      postalCode: "1315",
      addressLocality: "La Sarraz",
      addressCountry: "CH",
    },
  };
}
