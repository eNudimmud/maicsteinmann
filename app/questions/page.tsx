import Link from "next/link";
import { Photo } from "../components/Photo";
import { pageMeta } from "../seo";

export const metadata = pageMeta({
  title: "Questions — Maïc Steinmann",
  description: "Paiement, horaire, annulation et accès au cabinet de Shiatsu de Maïc Steinmann à La Sarraz.",
  path: "/questions",
});

export default function QuestionsPage() {
  return (
    <main id="contenu">
      <section className="chapter" aria-labelledby="questions-titre">
        <div className="wrap split">
          <div>
            <p className="eyebrow" style={{ color: "var(--foret)" }}>
              Cabinet
            </p>
            <h1 id="questions-titre" className="display">
              Questions fréquentes
            </h1>
            <p>Ce que je précise avant une séance, à La Sarraz.</p>
          </div>
          <Photo
            className="ratio-wide"
            src="/media/ambiance-the.webp"
            alt="Table basse, théière et coussins dans le cabinet."
            sizes="(min-width: 64rem) 36rem, 100vw"
            priority
          />
        </div>
      </section>

      <section className="chapter" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="faq">
            <details open>
              <summary>Comment se règle la séance ?</summary>
              <div className="faq-panel">
                <div>
                  <p>Chaque séance se paie sur place, à la fin. En espèces ou par Twint. Je ne fais pas d’échéancier ni de bulletin de versement QR.</p>
                </div>
              </div>
            </details>
            <details>
              <summary>Que se passe-t-il si j’arrive en retard ou si j’oublie ?</summary>
              <div className="faq-panel">
                <div>
                  <p>Un retard raccourcit votre séance : ce temps n’est pas reporté sur la personne suivante, et le tarif reste le même.</p>
                  <p>Si vous oubliez le rendez-vous, il est facturé. Ce temps vous était réservé.</p>
                </div>
              </div>
            </details>
            <details>
              <summary>Comment annuler ou déplacer ?</summary>
              <div className="faq-panel">
                <div>
                  <p>Au moins 24 heures ouvrables à l’avance. En deçà, la séance est facturée. Vous pouvez m’appeler, m’écrire un SMS ou un e-mail.</p>
                </div>
              </div>
            </details>
            <details>
              <summary>Les assurances complémentaires remboursent-elles ?</summary>
              <div className="faq-panel">
                <div>
                  <p>Je suis reconnu par le label RME. Un justificatif peut vous être remis.</p>
                  <p>Vérifiez avant la séance que votre contrat couvre la méthode et le thérapeute. Si l’assurance ne rembourse pas, le règlement reste dû.</p>
                </div>
              </div>
            </details>
            <details>
              <summary>Combien de séances ?</summary>
              <div className="faq-panel">
                <div>
                  <p>Cela change d’une personne à l’autre. Nous en parlons ensemble, sans nombre imposé.</p>
                </div>
              </div>
            </details>
            <details>
              <summary>Comment venir au cabinet ?</summary>
              <div className="faq-panel">
                <div>
                  <p>En Condémine 17, 1315 La Sarraz. Traversez la cour : la porte en bois est au fond à gauche.</p>
                  <p>Des places de parc sont gratuites devant les bâtiments.</p>
                </div>
              </div>
            </details>
          </div>
          <p style={{ marginTop: "2.5rem" }}>
            <Link className="btn" href="/reserver">
              Prendre rendez-vous
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
