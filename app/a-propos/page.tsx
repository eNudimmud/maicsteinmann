import Link from "next/link";
import { Photo } from "../components/Photo";
import { Reveal } from "../components/Reveal";
import { pageMeta } from "../seo";
import { renderMarkdown } from "../markdown";
import { getPool } from "../../lib/db.mjs";
import { loadSite } from "../../lib/content.mjs";

export const metadata = pageMeta({
  title: "À propos — Maïc Steinmann",
  description: "Maïc Steinmann, thérapeute de Shiatsu à La Sarraz. Formation Iokaï dès 2019, cabinet ouvert en 2024.",
  path: "/a-propos",
});

const LINKS = [
  { href: "https://iokai.ch/", label: "École suisse de shiatsu Iokai" },
  { href: "https://www.kikai-shiatsu.ch/", label: "Kikai shiatsu" },
  { href: "https://www.iokai-shiatsu.eu/", label: "European Iokai Shiatsu Association" },
  { href: "https://shiatsuverband.ch/fr/", label: "Association suisse de shiatsu" },
  { href: "https://www.lesamare-shiatsu.ch/", label: "Le SAMARE Shiatsu" },
];

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const about = (await loadSite(getPool())).pages["a-propos"];
  return (
    <main id="contenu">
      <section className="chapter" aria-labelledby="propos-titre">
        <div className="wrap split">
          <Photo
            className="ratio-portrait"
            src="/media/portrait.webp"
            alt="Portrait de Maïc Steinmann, thérapeute, dans son cabinet à La Sarraz."
            sizes="(min-width: 64rem) 42vw, 100vw"
            position="74% 50%"
            priority
            drift
          />
          <Reveal>
            <p className="eyebrow" style={{ color: "var(--foret)" }}>
              {about.eyebrow}
            </p>
            <h1 id="propos-titre" className="display">
              {about.title}
            </h1>
            <div dangerouslySetInnerHTML={{ __html: renderMarkdown(about.lede) }} />
          </Reveal>
        </div>
      </section>

      <section className="chapter ink">
        <div className="wrap measure">
          <div dangerouslySetInnerHTML={{ __html: renderMarkdown(about.body) }} />
        </div>
      </section>

      <section className="chapter">
        <div className="wrap split flip">
          <figure className="quote">
            <blockquote>
              Les individus, se sentant vidés de leur vrai contenu qui est la vie, cherchent à se parer de fleurs artificielles.
            </blockquote>
            <figcaption>Itsuo Tsuda</figcaption>
          </figure>
          <Photo
            className="ratio-portrait cap-textile"
            src="/media/textile-cabinet.webp"
            alt="Textile à dessins géométriques accroché dans le cabinet."
            sizes="(min-width: 64rem) 36vw, 100vw"
            drift
          />
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap split">
          <div>
            <h2 className="display">Repères</h2>
            <p>Écoles et associations de la lignée dans laquelle je me suis formé.</p>
          </div>
          <ul className="links">
            {LINKS.map((item) => (
              <li key={item.href}>
                <a href={item.href} rel="noreferrer">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="wrap" style={{ marginTop: "2.5rem" }}>
          <Link className="btn" href="/reserver">
            Prendre rendez-vous
          </Link>
        </div>
      </section>
    </main>
  );
}
