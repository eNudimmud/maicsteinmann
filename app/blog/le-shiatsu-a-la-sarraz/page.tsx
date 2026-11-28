import Link from "next/link";
import { Photo } from "../../components/Photo";
import { pageMeta } from "../../seo";

export const metadata = pageMeta({
  title: "Le Shiatsu à La Sarraz — Maïc Steinmann",
  description: "Shiatsu au cabinet de Maïc Steinmann, En Condémine 17, à La Sarraz.",
  path: "/blog/le-shiatsu-a-la-sarraz",
});

export default function ArticlePage() {
  return (
    <main id="contenu">
      <article className="chapter">
        <div className="wrap measure">
          <p className="eyebrow" style={{ color: "var(--foret)" }}>
            13 janvier 2025 · Maïc Steinmann
          </p>
          <h1 className="display">Le Shiatsu à La Sarraz</h1>
          <p>Shiatsu signifie pression des doigts. Je le pratique dans mon cabinet, à La Sarraz.</p>
        </div>
        <Photo
          className="ratio-cinema cap-land"
          src="/media/seance-dos.webp"
          alt="Pressions des deux mains dans le dos, pendant une séance."
          sizes="(min-width: 64rem) 72rem, 100vw"
          position="center 40%"
          priority
        />
        <div className="wrap measure" style={{ marginTop: "2.5rem" }}>
          <p>La rencontre commence par un temps d’écoute. Le soin se fait habillé, sur un futon. La séance publiée au cabinet dure une heure.</p>
          <p>Je me suis formé à l’école Iokaï. La méthode Iokaï vient de l’enseignement de Shizuto Masunaga.</p>
          <p>Je suis agréé RME. Le remboursement par une assurance complémentaire dépend du contrat : il faut le vérifier avant de venir.</p>
          <p>
            <Link className="btn" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
          <p>
            <Link href="/blog">Retour au journal</Link>
          </p>
        </div>
      </article>
    </main>
  );
}
