import Link from "next/link";
import { Photo } from "../components/Photo";
import { Reveal } from "../components/Reveal";
import { pageMeta } from "../seo";

export const metadata = pageMeta({
  title: "La séance — Maïc Steinmann",
  description: "Séance de Shiatsu d’une heure, habillée, sur futon. 120 francs.",
  path: "/seance",
});

export default function SeancePage() {
  return (
    <main id="contenu">
      <section className="hero hero-seance" aria-labelledby="seance-titre">
        <Photo
          className="hero-media hero-wide"
          src="/media/seance-dos.webp"
          alt="Pressions dans le dos, la personne est allongée et habillée."
          sizes="100vw"
          position="center 45%"
          priority
        />
        <Photo
          className="hero-media hero-tall"
          src="/media/seance-futon.webp"
          alt="Séance sur futon, dans le cabinet."
          sizes="100vw"
          position="center 40%"
          priority
        />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow">La séance</p>
          <h1 id="seance-titre">
            Une heure,
            <br />
            habillé, au sol.
          </h1>
          <p>60 minutes. 120 francs. Un t-shirt et un pantalon souple suffisent.</p>
          <p>
            <Link className="btn-light" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
      </section>

      <section className="chapter">
        <div className="wrap split flip">
          <figure className="quote">
            <blockquote>
              Un arbre dont la racine est dégradée ne dure pas longtemps même s’il porte momentanément de belles fleurs.
            </blockquote>
            <figcaption>Itsuo Tsuda</figcaption>
          </figure>
          <Reveal>
            <h2 className="display">Le Shiatsu</h2>
            <p>
              Pratique manuelle venue du Japon. Shiatsu signifie pression des doigts. La séance tient en trois temps : l’écoute, le soin, puis un moment au calme.
            </p>
            <p>Je travaille habillé, sur un futon, par pressions, mobilisations et étirements.</p>
          </Reveal>
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap split">
          <Photo
            className="ratio-wide"
            src="/media/seance-nuque.webp"
            alt="Séance : une main sur la nuque, paravent et étagère du cabinet en arrière-plan."
            sizes="(min-width: 64rem) 42vw, 100vw"
            position="center 40%"
            drift
          />
          <Photo
            className="ratio-wide"
            src="/media/seance-ecoute.webp"
            alt="Début de séance : Maïc Steinmann auprès d’une personne allongée, dans un temps d’échange."
            sizes="(min-width: 64rem) 48vw, 100vw"
            position="72% center"
            drift
          />
        </div>
      </section>

      <section className="chapter ink">
        <div className="wrap">
          <h2 className="display">Avant de venir</h2>
          <ol className="steps">
            <li>
              <h3>Le règlement</h3>
              <p>Sur place, en espèces ou par Twint. Ni échéancier, ni bulletin QR.</p>
            </li>
            <li>
              <h3>Le délai</h3>
              <p>Annulation ou déplacement au moins 24 heures ouvrables à l’avance. Sinon la séance est facturée.</p>
            </li>
            <li>
              <h3>L’assurance</h3>
              <p>Agréé RME, je peux remettre un justificatif. Chacun vérifie sa couverture avant de venir.</p>
            </li>
          </ol>
          <p style={{ marginTop: "2rem" }}>
            <Link className="btn-light" href="/reserver">
              Voir les créneaux
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
