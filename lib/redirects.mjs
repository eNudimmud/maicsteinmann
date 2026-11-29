// Chemins publics lus le 28 novembre 2026 sur https://www.maicsteinmann.ch/
// (pages-sitemap.xml, profil auteur, et le seul billet lié depuis /blog-1).
export const legacyRedirects = [
  { source: "/reservation", destination: "/reserver", permanent: true },
  { source: "/questions-fréquentes", destination: "/questions", permanent: true },
  { source: "/blog-1", destination: "/blog", permanent: true },
  { source: "/blog-1/tags/:tag", destination: "/blog", permanent: true },
  { source: "/post/le-shiatsu-à-la-sarraz-au-cœur-du-canton-de-vaud-bien-être-et-équilibre-au-service-de-votre-santé", destination: "/blog/le-shiatsu-a-la-sarraz", permanent: true },
  { source: "/profile/:member/profile", destination: "/a-propos", permanent: true },
  { source: "/remerciement", destination: "/reserver", permanent: true },
];
