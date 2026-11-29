import Link from "next/link";
import { Photo } from "../components/Photo";
import { pageMeta } from "../seo";
import { FaqList } from "../components/FaqList";
import { getPool } from "../../lib/db.mjs";
import { loadSite } from "../../lib/content.mjs";

export const metadata = pageMeta({
  title: "Questions — Maïc Steinmann",
  description: "Paiement, horaire, annulation et accès au cabinet de Shiatsu de Maïc Steinmann à La Sarraz.",
  path: "/questions",
});

export const dynamic = "force-dynamic";

export default async function QuestionsPage() {
  const faq = (await loadSite(getPool())).faq.filter((item: { published: boolean }) => item.published);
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
          <FaqList items={faq} openFirst />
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
