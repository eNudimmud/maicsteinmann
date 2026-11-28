import Link from "next/link";

export default function Home() {
  return (
    <main id="contenu">
      <section className="hero">
        <div className="wrap">
          <p className="eyebrow on-dark">Maïc Steinmann</p>
          <p className="hero-place">Cabinet de Shiatsu · La Sarraz</p>
          <hr className="hero-rule" />
          <h1>Retrouver l&apos;équilibre.</h1>
          <p className="lede on-dark">Une approche personnalisée du corps et du bien-être.</p>
          <p className="validate">Formulation à valider.</p>
          <p><Link className="btn btn-light" href="/reserver">Prendre rendez-vous</Link></p>
        </div>
      </section>
      <section className="section">
        <div className="wrap cols">
          <div className="span-7">
            <h2>La séance</h2>
            <p>Séance de Shiatsu, 60 minutes, CHF 120.–. Durée et tarif repris du site actuel, à confirmer par le client.</p>
            <p>Lieu : En Condémine 17, 1315 La Sarraz.</p>
            <p><Link className="btn" href="/seance">Voir la séance</Link></p>
          </div>
          <div className="span-5">
            <div className="placeholder" role="img" aria-label="Emplacement photo du cabinet. Aucune image n'est affichée.">
              <p>Emplacement photo</p>
              <p>Cabinet — image à fournir</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
