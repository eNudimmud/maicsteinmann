import Link from "next/link";
import { Photo } from "../components/Photo";
import { pageMeta } from "../seo";
import { getPool } from "../../lib/db.mjs";
import { loadSite } from "../../lib/content.mjs";

export const metadata = pageMeta({
  title: "Contact — Maïc Steinmann",
  description: "Cabinet de Maïc Steinmann, En Condémine 17, 1315 La Sarraz. Téléphone et e-mail.",
  path: "/contact",
});

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const cabinet = (await loadSite(getPool())).cabinet;
  const digits = cabinet.phone.replace(/\D/g, "");
  const tel = digits.startsWith("41") ? `+${digits}` : digits.startsWith("0") ? `+41${digits.slice(1)}` : `+${digits}`;
  return (
    <main id="contenu">
      <section className="chapter" aria-labelledby="contact-titre">
        <div className="wrap split">
          <div>
            <p className="eyebrow" style={{ color: "var(--foret)" }}>
              La Sarraz
            </p>
            <h1 id="contact-titre" className="display">
              Me joindre
            </h1>
            <p>{cabinet.address}.</p>
            <p>Porte en bois, au fond à gauche, dans la cour. Parking gratuit devant les bâtiments.</p>
            <p>
              <a href={`tel:${tel}`}>{cabinet.phone}</a>
            </p>
            <p>
              <a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a>
            </p>
            <p>{cabinet.cancellation}</p>
            <p>
              <Link className="btn" href="/reserver">
                Prendre rendez-vous
              </Link>
            </p>
          </div>
          <Photo
            className="ratio-pano"
            src="/media/cabinet-panorama.webp"
            alt="Le cabinet : futon, fenêtres et paravent en bois."
            sizes="(min-width: 64rem) 36rem, 100vw"
            priority
          />
        </div>
      </section>
    </main>
  );
}
