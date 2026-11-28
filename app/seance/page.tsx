import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Séance de Shiatsu | Maïc Steinmann" };

export default function Seance() {
  return (
    <main id="contenu">
      <section className="section">
        <div className="wrap cols">
          <div className="span-7">
            <p className="eyebrow">Prestation</p>
            <h1>Séance de Shiatsu</h1>
            <p>60 minutes · CHF 120.–</p>
            <p className="validate">Durée et tarif repris du site actuel, à confirmer par le client.</p>
            <p>La séance a lieu au cabinet, En Condémine 17, 1315 La Sarraz.</p>
            <p>Aucune promesse de résultat n&apos;est affichée ici. Les formulations de santé du site actuel restent à valider avant publication.</p>
            <p><Link className="btn" href="/reserver">Prendre rendez-vous</Link></p>
          </div>
          <div className="span-5">
            <div className="placeholder" role="img" aria-label="Emplacement photo de la séance. Aucune image n'est affichée.">
              <p>Emplacement photo</p>
              <p>Séance — image à fournir</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
