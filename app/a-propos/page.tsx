import Link from "next/link";
import { Photo } from "../components/Photo";

export const metadata = {
  title: "À propos — Maïc Steinmann",
  description: "Parcours publié de Maïc Steinmann : formation Iokaï dès 2019, cabinet à La Sarraz depuis 2024.",
};

const LINKS = [
  { href: "https://iokai.ch/", label: "École suisse de shiatsu Iokai" },
  { href: "https://www.kikai-shiatsu.ch/", label: "Kikai shiatsu" },
  { href: "https://www.iokai-shiatsu.eu/", label: "European Iokai Shiatsu Association" },
  { href: "https://shiatsuverband.ch/fr/", label: "Association suisse de shiatsu" },
  { href: "https://www.lesamare-shiatsu.ch/", label: "Le SAMARE Shiatsu" },
];

export default function AboutPage() {
  return (
    <main id="contenu">
      <section className="chapter" aria-labelledby="propos-titre">
        <div className="wrap split">
          <div className="frame frame-portrait">
            <Photo
              src="/media/portrait.webp"
              alt="Portrait de Maïc Steinmann, thérapeute, dans son cabinet à La Sarraz."
              sizes="(min-width: 64rem) 42vw, 100vw"
              position="74% 50%"
              priority
            />
          </div>
          <div>
            <p className="kicker">À propos</p>
            <h1 id="propos-titre" className="display">
              Le parcours, tel qu’il est écrit.
            </h1>
            <p>Maïc Steinmann. Cabinet à La Sarraz.</p>
            <p>Thérapeute diplômé Iokai Shiatsu Suisse. Agréé RME. À valider : c’est le libellé du site actuel.</p>
          </div>
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <ol className="steps">
            <li>
              <p className="num">2019</p>
              <h2>L’école Iokaï</h2>
              <p>
                Formation commencée en 2019, dans l’enseignement de Kasunori Sasaki. Le site actuel la situe dans une lignée de l’enseignement japonais.
              </p>
            </li>
            <li>
              <p className="num">4,5</p>
              <h2>Années de pratique</h2>
              <p>
                Durée publiée : quatre ans et demi. Le site actuel dit que la formation s’appuie sur la médecine orientale et sur le toucher. Cette formulation est à valider.
              </p>
            </li>
            <li>
              <p className="num">2024</p>
              <h2>La Sarraz</h2>
              <p>Ouverture du cabinet. Le site actuel en parle comme d’un accompagnement vers le mieux-être : à valider.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap split flip">
          <figure className="quote">
            <blockquote>
              Les individus, se sentant vidés de leur vrai contenu qui est la vie, cherchent à se parer de fleurs artificielles.
            </blockquote>
            <figcaption>Itsuo Tsuda — suite de la citation publiée</figcaption>
          </figure>
          <div className="frame frame-tall">
            <Photo
              src="/media/textile-cabinet.webp"
              alt="Textile à dessins géométriques accroché dans le cabinet."
              sizes="(min-width: 64rem) 36vw, 100vw"
              position="center"
            />
          </div>
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap split">
          <div>
            <p className="num">04</p>
            <h2 className="display">Repères publiés</h2>
            <p>Liens présents sur le site actuel. Ils ne sont pas une validation de titres.</p>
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
          <p>
            <Link className="btn" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
