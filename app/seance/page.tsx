import Link from "next/link";
import { Photo } from "../components/Photo";

export const metadata = {
  title: "La séance — Maïc Steinmann",
  description: "Séance de Shiatsu d’une heure, habillée, sur futon. Tarif publié : 120 francs.",
};

export default function SeancePage() {
  return (
    <main id="contenu">
      <section className="hero-split" aria-labelledby="seance-titre">
        <div className="hero-copy">
          <p className="kicker">01 — La séance</p>
          <h1 id="seance-titre">Une heure, habillé, au sol.</h1>
          <p>60 minutes. 120.–. Futon. T-shirt et pantalon souple, comme le propose le site actuel.</p>
          <p>
            <Link className="btn-light" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
        <div className="hero-photo">
          <Photo
            src="/media/seance-futon.webp"
            alt="Maïc Steinmann auprès d’une personne allongée sur un futon, dans le cabinet."
            sizes="(min-width: 64rem) 62vw, 100vw"
            position="center 68%"
            priority
          />
        </div>
      </section>

      <section className="chapter">
        <div className="wrap split flip">
          <figure className="quote">
            <blockquote>
              Un arbre dont la racine est dégradée ne dure pas longtemps même s’il porte momentanément de belles fleurs.
            </blockquote>
            <figcaption>Itsuo Tsuda — citation publiée sur le site actuel</figcaption>
          </figure>
          <div>
            <p className="num">02</p>
            <h2 className="display">Ce qui est décrit</h2>
            <p>
              Le Shiatsu est présenté comme une pratique manuelle venue du Japon. Le mot est glosé sur le site : pression des doigts.
              La séance publiée tient en trois temps : l’écoute, le soin, l’intégration.
            </p>
            <p className="note">
              Le site actuel ajoute un « diagnostic oriental (Shin) », un travail de nuque décrit comme un alignement des vertèbres cervicales,
              et des effets sur les douleurs, la digestion, le sommeil, le stress et l’énergie. Ces formulations sont à valider.
            </p>
          </div>
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap split">
          <div className="frame frame-tall">
            <Photo
              src="/media/seance-nuque.webp"
              alt="Séance : une main sur la nuque, paravent et étagère du cabinet en arrière-plan."
              sizes="(min-width: 64rem) 42vw, 100vw"
              position="center 40%"
            />
          </div>
          <div className="frame frame-wide">
            <Photo
              src="/media/seance-ecoute.webp"
              alt="Début de séance : Maïc Steinmann auprès d’une personne allongée, dans un temps d’échange."
              sizes="(min-width: 64rem) 50vw, 100vw"
              position="72% center"
            />
          </div>
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <p className="num">03</p>
          <h2 className="display">Avant de venir</h2>
          <ol className="steps">
            <li>
              <h3>Le règlement</h3>
              <p>Sur place, en espèces ou par Twint. Ni échéancier, ni bulletin QR, selon le site actuel.</p>
            </li>
            <li>
              <h3>Le délai</h3>
              <p>Annulation ou déplacement au moins 24 heures ouvrables à l’avance. Sinon la séance est facturée.</p>
            </li>
            <li>
              <h3>L’assurance</h3>
              <p>Agrément RME et justificatif annoncés sur le site actuel. Chacun vérifie sa couverture. À valider.</p>
            </li>
          </ol>
          <p style={{ marginTop: "2rem" }}>
            <Link className="btn" href="/reserver">
              Voir les créneaux
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
