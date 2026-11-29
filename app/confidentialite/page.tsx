import { pageMeta } from "../seo";

export const metadata = pageMeta({
  title: "Confidentialité — Maïc Steinmann",
  description: "Données demandées pour un rendez-vous au cabinet de Maïc Steinmann.",
  path: "/confidentialite",
});

export default function PrivacyPage() {
  return (
    <main id="contenu">
      <section className="chapter">
        <div className="wrap measure">
          <h1 className="display">Confidentialité</h1>
          <p>Pour un rendez-vous, le formulaire demande votre nom et votre téléphone. L’e-mail est facultatif.</p>
          <p>Aucun motif de consultation n’est demandé. Le site ne constitue pas un dossier médical.</p>
          <p>Ces informations servent à tenir le rendez-vous, à le déplacer ou à l’annuler, et à vous écrire si une adresse a été laissée : confirmation, rappel la veille, annulation, ou place libérée sur la liste d’attente. Le cabinet reçoit les mêmes indications pour préparer la séance.</p>
          <p>Un lien personnel, valable sept jours après la fin du rendez-vous, permet de le déplacer ou de l’annuler.</p>
          <p>Le site public n’utilise pas de traceur tiers et ne pose aucun cookie publicitaire. Les pages de réservation et d’administration déposent un cookie technique, nécessaire pour refuser un formulaire envoyé depuis un autre site. La session d’administration est un cookie distinct, réservé au cabinet.</p>
          <p>La durée de conservation des rendez-vous passés est un délai configuré par le cabinet. Une fois ce délai écoulé, ces rendez-vous et la liste d’attente plus ancienne sont effacés. Tant que le délai n’est pas fixé, rien n’est effacé automatiquement.</p>
          <p>
            Pour une question sur ces données : <a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
