import Link from "next/link";
import { Photo } from "../components/Photo";
import { pageMeta } from "../seo";

export const metadata = pageMeta({
  title: "Journal — Maïc Steinmann",
  description: "Textes de Maïc Steinmann sur le Shiatsu à La Sarraz.",
  path: "/blog",
});

export default function BlogPage() {
  return (
    <main id="contenu">
      <section className="chapter" aria-labelledby="journal-titre">
        <div className="wrap">
          <h1 id="journal-titre" className="display">
            Journal
          </h1>
          <article className="split" style={{ marginTop: "2.5rem", alignItems: "center" }}>
            <Photo
              className="ratio-wide"
              src="/media/seance-etirement.webp"
              alt="Étirement pendant une séance, au cabinet."
              sizes="(min-width: 64rem) 36rem, 100vw"
              position="center 40%"
              priority
            />
            <div>
              <p className="eyebrow" style={{ color: "var(--foret)" }}>
                13 janvier 2025
              </p>
              <h2>
                <Link href="/blog/le-shiatsu-a-la-sarraz">Le Shiatsu à La Sarraz</Link>
              </h2>
              <p>Ce que je pratique au cabinet : une pression des doigts, habillé, sur un futon, après un temps d’écoute.</p>
              <p>
                <Link href="/blog/le-shiatsu-a-la-sarraz">Lire</Link>
              </p>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
