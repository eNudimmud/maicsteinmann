import Link from "next/link";
import { Photo } from "./components/Photo";
import { Reveal } from "./components/Reveal";
import { pageMeta } from "./seo";
import { FaqList } from "./components/FaqList";
import { getPool } from "../lib/db.mjs";
import { loadSite } from "../lib/content.mjs";

export const metadata = pageMeta({
  title: "Maïc Steinmann — Shiatsu à La Sarraz",
  description: "Cabinet de Shiatsu, Maïc Steinmann, à La Sarraz.",
  path: "/",
});

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const site = await loadSite(getPool());
  const home = site.pages.home;
  const faq = site.faq.filter((item: { published: boolean }) => item.published).slice(0, 5);
  return (
    <main id="contenu">
      <section className="hero" aria-labelledby="accueil-titre">
        <Photo
          className="hero-media hero-wide"
          src="/media/seance-epaules.webp"
          alt="Maïc Steinmann, mains posées sur les épaules d’une personne habillée, dans le cabinet."
          sizes="100vw"
          position="62% 42%"
          priority
        />
        <Photo
          className="hero-media hero-tall"
          src="/media/seance-futon.webp"
          alt="Séance sur futon, dans le cabinet."
          sizes="100vw"
          position="center 42%"
          priority
        />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow">{home.eyebrow}</p>
          <h1 id="accueil-titre">{home.title}</h1>
          {home.lede ? <p>{home.lede}</p> : null}
          <p>
            <Link className="btn-light" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
      </section>
      <Link className="dock dock-follow" href="/reserver">
        Réserver
      </Link>

      <section className="chapter overlap" aria-labelledby="portrait-titre">
        <div className="wrap split trio">
          <div className="overlap-photo">
            <Photo
              className="ratio-portrait"
              src="/media/portrait.webp"
              alt="Portrait de Maïc Steinmann dans le cabinet, devant une étagère en bois et une plante."
              sizes="(min-width: 64rem) 28vw, 86vw"
              position="74% 48%"
              drift
            />
          </div>
          <Reveal>
            <h2 id="portrait-titre" className="display">
              Maïc Steinmann
            </h2>
            <p>Thérapeute diplômé Iokai Shiatsu Suisse. Agréé RME.</p>
            <p>
              J’ai découvert le Shiatsu, puis j’ai commencé en 2019 une formation de quatre ans et demi à l’école Iokaï, dans l’enseignement de Kasunori Sasaki. En 2024, j’ai ouvert le cabinet à La Sarraz.
            </p>
            <p>
              <Link href="/a-propos">Le parcours</Link>
            </p>
          </Reveal>
          <Photo
            className="ratio-wide"
            src="/media/seance-ecoute.webp"
            alt="Début de séance : Maïc Steinmann auprès d’une personne allongée."
            sizes="(min-width: 64rem) 24vw, 80vw"
            position="72% center"
            drift
          />
        </div>
      </section>

      <section className="feature" aria-labelledby="shiatsu-titre">
        <Photo
          className="ratio-cinema"
          src="/media/seance-dos.webp"
          alt="Séance de Shiatsu : pressions des deux mains dans le dos, la personne est allongée et habillée."
          sizes="100vw"
          position="center 45%"
          drift
        />
        <Reveal className="feature-card">
          <h2 id="shiatsu-titre" className="display">
            Le Shiatsu
          </h2>
          <p>
            Pratique manuelle venue du Japon. Le mot désigne la pression des doigts. J’y ajoute des mobilisations et des étirements. Vous restez habillé, allongé sur un futon.
          </p>
          <p>
            <Link href="/seance">La séance, en détail</Link>
          </p>
        </Reveal>
      </section>

      <section className="chapter" aria-labelledby="deroulement-titre">
        <div className="wrap">
          <Reveal>
            <h2 id="deroulement-titre" className="display">
              Déroulement
            </h2>
            <div className="split" style={{ marginBottom: "2.5rem" }}>
              <p className="measure">Vous me contactez, nous fixons un rendez-vous, puis vient la première séance. Elle se déroule en trois temps.</p>
              <p className="measure">Une heure. 120 francs. Un t-shirt et un pantalon souple suffisent.</p>
            </div>
          </Reveal>
          <ol className="steps">
            <li>
              <h3>L’écoute</h3>
              <p>Je commence par vous écouter : ce qui vous amène, et comment vous vous sentez ce jour-là.</p>
            </li>
            <li>
              <h3>Le soin</h3>
              <p>Pressions, mobilisations et étirements, habillé, sur le futon.</p>
            </li>
            <li>
              <h3>L’intégration</h3>
              <p>Un moment au calme avant de vous relever.</p>
            </li>
          </ol>
        </div>
      </section>

      <Photo
        className="ratio-cinema"
        src="/media/seance-etirement.webp"
        alt="Séance : étirement de la jambe, la personne reste habillée sur le futon."
        sizes="100vw"
        position="center 40%"
        drift
      />

      <section className="chapter" aria-labelledby="cabinet-titre">
        <Photo
          className="ratio-pano"
          src="/media/cabinet-panorama.webp"
          alt="Le cabinet : futon au sol, deux fenêtres, textile mural, étagère et paravent en bois."
          sizes="100vw"
        />
        <div className="wrap split" style={{ paddingTop: "clamp(2rem, 5vw, 4rem)" }}>
          <h2 id="cabinet-titre" className="display">
            Le cabinet
          </h2>
          <div>
            <p>En Condémine 17, 1315 La Sarraz.</p>
            <p>Parking gratuit devant les bâtiments. Porte en bois, au fond à gauche, dans la cour.</p>
            <p>
              <a href="tel:+41788538678">078 853 86 78</a>
            </p>
          </div>
        </div>
      </section>

      <section className="chapter" aria-labelledby="faq-titre" style={{ paddingTop: 0 }}>
        <div className="wrap split flip">
          <Photo
            className="ratio-wide"
            src="/media/ambiance-the.webp"
            alt="Table basse en bois, théière en fonte, coussins vert et ocre, parquet du cabinet."
            sizes="(min-width: 64rem) 48vw, 100vw"
            drift
          />
          <div>
            <h2 id="faq-titre" className="display">
              Questions
            </h2>
            <FaqList items={faq} />
            <p style={{ marginTop: "1.5rem" }}>
              <Link href="/questions">Toutes les questions</Link>
            </p>
          </div>
        </div>
      </section>

      <section className="closing ink" aria-labelledby="reserver-titre">
        <div className="closing-photo">
          <Photo
            src="/media/seance-futon.webp"
            alt="Séance sur futon bleu, dans la pièce claire du cabinet."
            sizes="(min-width: 64rem) 58vw, 100vw"
            position="center 62%"
          />
        </div>
        <div className="hero-copy" style={{ padding: "clamp(3rem, 8vw, 6rem) var(--gutter)" }}>
          <h2 id="reserver-titre" className="display">
            La prochaine heure est à prendre.
          </h2>
          <p>Choisissez un jour et un horaire. Je vous reçois à La Sarraz.</p>
          <p>
            <Link className="btn-light" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
