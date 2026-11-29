import { pageMeta } from "../seo";

export const metadata = pageMeta({
  title: "Mentions légales — Maïc Steinmann",
  description: "Identité du cabinet de Shiatsu de Maïc Steinmann à La Sarraz.",
  path: "/mentions-legales",
});

export default function MentionsPage() {
  return (
    <main id="contenu">
      <section className="chapter">
        <div className="wrap measure">
          <h1 className="display">Mentions légales</h1>
          <p>Maïc Steinmann, thérapeute de Shiatsu.</p>
          <p>En Condémine 17, 1315 La Sarraz, Suisse.</p>
          <p>
            <a href="tel:+41788538678">078 853 86 78</a>
            <br />
            <a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a>
          </p>
          <p>Le site présente le cabinet et permet de demander un rendez-vous.</p>
        </div>
      </section>
    </main>
  );
}
