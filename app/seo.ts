export function pageMeta({ title, description, path }: { title: string; description: string; path: string }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      type: "website" as const,
      locale: "fr_CH",
      siteName: "Maïc Steinmann",
      images: [{ url: "/media/portrait-1600.webp", width: 1600, height: 901, alt: "Maïc Steinmann dans le cabinet, à La Sarraz." }],
    },
  };
}
