import Link from "next/link";
import { Photo } from "./components/Photo";

export const metadata = {
  title: "Maïc Steinmann — Shiatsu à La Sarraz",
  description: "Cabinet de Shiatsu de Maïc Steinmann à La Sarraz. Séance d’une heure, habillé, sur futon.",
};

export default function HomePage() {
  return (
    <main id="contenu">
      <section className="hero-split" aria-labelledby="accueil-titre">
        <div className="hero-copy rise">
          <p className="kicker">Shiatsu · La Sarraz</p>
          <h1 id="accueil-titre">Retrouver l’équilibre.</h1>
          <p>Cabinet de Maïc Steinmann. Une séance d’une heure, habillé, sur un futon.</p>
          <p>
            <Link className="btn-light" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
        <div className="hero-photo">
          <Photo
            src="/media/seance-epaules.webp"
            alt="Maïc Steinmann, mains posées sur les épaules d’une personne habillée, dans le cabinet."
            sizes="(min-width: 64rem) 62vw, 100vw"
            position="62% 40%"
            priority
          />
        </div>
      </section>

      <section className="chapter" aria-labelledby="portrait-titre">
        <div className="wrap split">
          <div className="frame frame-portrait">
            <Photo
              src="/media/portrait.webp"
              alt="Portrait de Maïc Steinmann dans le cabinet, devant une étagère en bois et une plante."
              sizes="(min-width: 64rem) 40vw, 100vw"
              position="74% 48%"
            />
          </div>
          <div>
            <p className="num">02</p>
            <h2 id="portrait-titre" className="display">
              Maïc Steinmann
            </h2>
            <p>Thérapeute diplômé Iokai Shiatsu Suisse. Agréé RME.</p>
            <p className="fine">Tel que publié sur le site actuel. À valider.</p>
            <p>
              En 2019, formation à l’école Iokaï, dans la lignée de Kasunori Sasaki. Quatre ans et demi, avec une grande part de pratique.
              En 2024, ouverture du cabinet à La Sarraz.
            </p>
            <p className="note">
              Le site actuel parle de bienfaits pour le corps et l’esprit, et d’un accompagnement vers le mieux-être. Ces formulations sont à valider.
            </p>
            <p>
              <Link href="/a-propos">Le parcours</Link>
            </p>
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="shiatsu-titre">
        <div className="band-photo">
          <Photo
            src="/media/seance-dos.webp"
            alt="Séance de Shiatsu : pressions des deux mains dans le dos, la personne est allongée et habillée."
            sizes="100vw"
            position="center 45%"
          />
        </div>
        <div className="band-copy">
          <p className="num">03</p>
          <h2 id="shiatsu-titre">Le Shiatsu</h2>
          <p>
            Pratique manuelle japonaise. Le site actuel la décrit par des pressions, et la séance par un temps habillé sur futon.
            Pression des doigts : c’est le sens du mot, tel qu’il est rappelé sur le site.
          </p>
          <p className="note">
            Le site actuel relie le Shiatsu à la médecine chinoise, à l’énergie et au soulagement de douleurs, de troubles digestifs ou de sommeil, et du stress.
            Ces allégations sont à valider. Elles ne sont pas reprises ici comme des effets établis.
          </p>
          <p>
            <Link href="/seance">La séance, en détail</Link>
          </p>
        </div>
      </section>

      <section className="chapter" aria-labelledby="deroulement-titre">
        <div className="wrap">
          <div className="chapter-head">
            <p className="num">04</p>
            <h2 id="deroulement-titre" className="display">
              Déroulement
            </h2>
          </div>
          <div className="split" style={{ marginBottom: "2.5rem" }}>
            <p className="measure">
              Sur le site actuel, on prend contact, on convient d’un rendez-vous, puis vient la première séance. Celle-ci est décrite en trois temps.
            </p>
            <p className="measure">
              Durée publiée : 60 minutes. Tarif publié : 120.–. Le site actuel indique aussi un remboursement par les assurances complémentaires : à valider.
            </p>
          </div>
          <ol className="steps">
            <li>
              <p className="num">01</p>
              <h3>L’écoute</h3>
              <p>
                Le site actuel nomme ce temps « diagnostic oriental (Shin) », pour entendre la demande et l’état du moment. Le mot diagnostic est à valider.
              </p>
            </li>
            <li>
              <p className="num">02</p>
              <h3>Le soin</h3>
              <p>Habillé, sur un futon. Le site actuel suggère un t-shirt et un pantalon souple.</p>
            </li>
            <li>
              <p className="num">03</p>
              <h3>L’intégration</h3>
              <p>Un temps de retour au calme. Des conseils pour le quotidien sont annoncés sur le site actuel : à valider.</p>
            </li>
          </ol>
        </div>
      </section>

      <div className="frame frame-cinema">
        <Photo
          src="/media/seance-etirement.webp"
          alt="Séance : étirement de la jambe, la personne reste habillée sur le futon."
          sizes="100vw"
          position="center 40%"
        />
      </div>

      <section className="chapter snug" aria-labelledby="cabinet-titre">
        <div className="frame frame-panorama">
          <Photo
            src="/media/cabinet-panorama.webp"
            alt="Le cabinet : futon au sol, deux fenêtres, textile mural, étagère et paravent en bois."
            sizes="100vw"
            position="center"
          />
        </div>
        <div className="wrap split" style={{ paddingTop: "2.2rem" }}>
            <div>
              <p className="num">05</p>
              <h2 id="cabinet-titre" className="display">
                Le cabinet
              </h2>
            </div>
            <div>
              <p>En Condémine 17, 1315 La Sarraz.</p>
              <p className="note">
                La page d’accueil du site actuel indique le 17. La foire aux questions indique « En condémine 13, à l’ancienne filature ». Les deux sont à confirmer.
              </p>
              <p>Parking gratuit devant les bâtiments. Porte en bois, au fond à gauche, dans la cour.</p>
              <p>
                <a href="tel:+41788538678">078 853 86 78</a>
              </p>
            </div>
          </div>
      </section>

      <section className="chapter" aria-labelledby="faq-titre" style={{ paddingTop: 0 }}>
        <div className="wrap split flip">
          <div className="frame frame-wide">
            <Photo
              src="/media/ambiance-the.webp"
              alt="Table basse en bois, théière en fonte, coussins vert et ocre, parquet du cabinet."
              sizes="(min-width: 64rem) 55vw, 100vw"
            />
          </div>
          <div>
            <p className="num">06</p>
            <h2 id="faq-titre" className="display">
              Questions
            </h2>
            <div className="faq">
              <details>
                <summary>Comment se règle la séance ?</summary>
                <p>Sur place, en espèces ou par Twint. Le site actuel précise qu’il n’y a ni échéancier ni bulletin QR.</p>
              </details>
              <details>
                <summary>Que se passe-t-il en cas de retard ou d’oubli ?</summary>
                <p>
                  Un retard raccourcit la séance : le temps n’est pas reporté, le tarif reste celui qui est affiché. Un rendez-vous oublié est facturé, selon le site actuel.
                </p>
              </details>
              <details>
                <summary>Comment annuler ou déplacer ?</summary>
                <p>Au moins 24 heures ouvrables à l’avance, par téléphone, SMS ou e-mail. En deçà, la séance est facturée, selon le site actuel.</p>
              </details>
              <details>
                <summary>Les assurances complémentaires remboursent-elles ?</summary>
                <p>
                  Le site actuel indique un agrément RME, un justificatif, et demande à chacun de vérifier sa couverture. Si l’assurance ne rembourse pas, le règlement reste dû. À valider.
                </p>
              </details>
              <details>
                <summary>Combien de séances ?</summary>
                <p>
                  Le site actuel parle d’une moyenne de trois séances pour une nette amélioration, et de changements parfois dès la première. Il dit aussi que cela varie d’une personne à l’autre. À valider.
                </p>
              </details>
            </div>
          </div>
        </div>
      </section>

      <section className="closing" aria-labelledby="reserver-titre">
        <div className="closing-copy">
          <p className="kicker">07</p>
          <h2 id="reserver-titre">La prochaine heure est à prendre.</h2>
          <p>Les créneaux affichés viennent du cabinet. La durée et le tarif restent à confirmer par le client.</p>
          <p>
            <Link className="btn-light" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
        <div className="closing-photo">
          <Photo
            src="/media/seance-futon.webp"
            alt="Séance sur futon bleu, dans la pièce claire du cabinet, une plante sur un guéridon."
            sizes="(min-width: 64rem) 55vw, 100vw"
            position="center 62%"
          />
        </div>
      </section>
    </main>
  );
}
