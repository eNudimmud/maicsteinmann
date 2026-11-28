export const metadata = {
  title: "Confidentialité — Maïc Steinmann",
  description: "Données demandées pour un rendez-vous au cabinet de Maïc Steinmann.",
};

export default function PrivacyPage() {
  return (
    <main id="contenu">
      <section className="chapter">
        <div className="wrap measure">
          <h1 className="display">Confidentialité</h1>
          <p>Pour un rendez-vous, le formulaire demande votre nom et votre téléphone. L’e-mail est facultatif.</p>
          <p>Aucun motif de consultation n’est demandé. Le site ne constitue pas un dossier médical.</p>
          <p>Ces informations servent à tenir le rendez-vous, à le déplacer ou à l’annuler. Un lien personnel permet de gérer la séance.</p>
          <p>
            Pour une question sur ces données : <a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a>.
          </p>
        </div>
      </section>
    </main>
  );
}
