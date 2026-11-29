import { SEEDED_SERVICE_ID } from "./booking.mjs";

export const MEDIA = [
  "/media/portrait.webp",
  "/media/seance-epaules.webp",
  "/media/seance-dos.webp",
  "/media/seance-nuque.webp",
  "/media/seance-ecoute.webp",
  "/media/seance-etirement.webp",
  "/media/ambiance-the.webp",
  "/media/cabinet-panorama.webp",
  "/media/seance-futon.webp",
  "/media/textile-cabinet.webp",
];

const PAGES = {
  home: {
    eyebrow: "Cabinet de Shiatsu, Maïc Steinmann",
    title: "Retrouvez votre plein potentiel grâce à la médecine traditionnelle chinoise",
    lede: "à La Sarraz",
    body: "",
  },
  seance: {
    eyebrow: "La séance",
    title: "Une heure,\nhabillé, au sol.",
    lede: "60 minutes. 120 francs. Un t-shirt et un pantalon souple suffisent.",
    body: "Pratique manuelle venue du Japon. Shiatsu signifie pression des doigts. La séance tient en trois temps : l’écoute, le soin, puis un moment au calme.\n\nJe travaille habillé, sur un futon, par pressions, mobilisations et étirements.",
  },
  "a-propos": {
    eyebrow: "À propos",
    title: "Mon parcours",
    lede: "Maïc Steinmann. Cabinet à La Sarraz.\n\nThérapeute diplômé Iokai Shiatsu Suisse. Agréé RME.",
    body: "En 2019, j’ai commencé une formation à l’école Iokaï, dans l’enseignement de Kasunori Sasaki, au sein d’une lignée de l’enseignement japonais.\n\nQuatre ans et demi, surtout au contact des personnes. C’est là que le toucher est devenu précis.\n\nEn 2024, j’ai ouvert le cabinet à La Sarraz, pour recevoir une personne à la fois, dans le temps d’une séance.",
  },
};

const FAQ = [
  ["Comment se règle la séance ?", "Chaque séance se paie sur place, à la fin. En espèces ou par Twint. Je ne fais pas d’échéancier ni de bulletin de versement QR."],
  ["Que se passe-t-il si j’arrive en retard ou si j’oublie ?", "Un retard raccourcit votre séance : ce temps n’est pas reporté sur la personne suivante, et le tarif reste le même.\n\nSi vous oubliez le rendez-vous, il est facturé. Ce temps vous était réservé."],
  ["Comment annuler ou déplacer ?", "Au moins 24 heures ouvrables à l’avance. En deçà, la séance est facturée. Vous pouvez m’appeler, m’écrire un SMS ou un e-mail."],
  ["Les assurances complémentaires remboursent-elles ?", "Je suis reconnu par le label RME. Un justificatif peut vous être remis.\n\nVérifiez avant la séance que votre contrat couvre la méthode et le thérapeute. Si l’assurance ne rembourse pas, le règlement reste dû."],
  ["Combien de séances ?", "Cela change d’une personne à l’autre. Nous en parlons ensemble, sans nombre imposé."],
  ["Comment venir au cabinet ?", "En Condémine 17, 1315 La Sarraz. Traversez la cour : la porte en bois est au fond à gauche.\n\nDes places de parc sont gratuites devant les bâtiments."],
];

const POST = {
  slug: "le-shiatsu-a-la-sarraz",
  title: "Le Shiatsu à La Sarraz",
  excerpt: "Ce que je pratique au cabinet : une pression des doigts, habillé, sur un futon, après un temps d’écoute.",
  body: "Shiatsu signifie pression des doigts. Je le pratique dans mon cabinet, à La Sarraz.\n\nLa rencontre commence par un temps d’écoute. Le soin se fait habillé, sur un futon. La séance publiée au cabinet dure une heure.\n\nJe me suis formé à l’école Iokaï. La méthode Iokaï vient de l’enseignement de Shizuto Masunaga.\n\nJe suis agréé RME. Le remboursement par une assurance complémentaire dépend du contrat : il faut le vérifier avant de venir.",
  image: "/media/seance-dos.webp",
  published_at: "2025-01-13T08:00:00.000Z",
};

export function fallbackSite() {
  return {
    pages: structuredClone(PAGES),
    faq: FAQ.map(([question, answer], index) => ({ id: `fallback-${index + 1}`, question, answer, position: index + 1, published: true })),
    posts: [{ id: "fallback-post", ...POST, published: true }],
    cabinet: {
      address: "En Condémine 17, 1315 La Sarraz",
      phone: "078 853 86 78",
      cancellation: "Pour annuler ou déplacer, prévenez-moi au moins 24 heures ouvrables à l’avance.",
      retention_days: null,
      practitioner_email: "",
      price_cents: 12000,
      duration_minutes: 60,
    },
  };
}

function pageMap(rows, fallback) {
  const pages = structuredClone(fallback);
  for (const row of rows) {
    if (!pages[row.slug]) continue;
    pages[row.slug] = { eyebrow: row.eyebrow, title: row.title, lede: row.lede, body: row.body };
  }
  return pages;
}

export async function loadSite(pool) {
  const fallback = fallbackSite();
  if (process.env.NEXT_PHASE === "phase-production-build") return fallback;
  try {
    const [pages, faq, posts, settings, service] = await Promise.all([
      pool.query("SELECT slug, eyebrow, title, lede, body FROM content_pages"),
      pool.query("SELECT id, question, answer, position, published FROM faq_entries ORDER BY position, question"),
      pool.query("SELECT id, slug, title, excerpt, body, image, published_at FROM journal_posts ORDER BY published_at DESC NULLS LAST, title"),
      pool.query("SELECT location_label, phone, practitioner_email, cancellation_notice, retention_days FROM booking_settings WHERE id = true"),
      pool.query("SELECT price_cents, duration_minutes FROM services WHERE id = $1", [SEEDED_SERVICE_ID]),
    ]);
    const cabinet = settings.rows[0];
    return {
      pages: pageMap(pages.rows, fallback.pages),
      faq: faq.rows.map((row) => ({ ...row, published: row.published === true })),
      posts: posts.rows.map((row) => ({ ...row, published: Boolean(row.published_at) })),
      cabinet: {
        address: cabinet?.location_label || fallback.cabinet.address,
        phone: cabinet?.phone || fallback.cabinet.phone,
        cancellation: cabinet?.cancellation_notice || fallback.cabinet.cancellation,
        retention_days: cabinet?.retention_days ?? null,
        practitioner_email: cabinet?.practitioner_email || "",
        price_cents: service.rows[0]?.price_cents ?? fallback.cabinet.price_cents,
        duration_minutes: service.rows[0]?.duration_minutes ?? fallback.cabinet.duration_minutes,
      },
    };
  } catch {
    return fallback;
  }
}

function clean(value, max) {
  return String(value || "").replace(/\r\n/g, "\n").trim().slice(0, max);
}

export async function savePage(client, input) {
  if (!PAGES[input.slug]) return { ok: false };
  const eyebrow = clean(input.eyebrow, 120);
  const title = clean(input.title, 200);
  const lede = clean(input.lede, 500);
  const body = clean(input.body, 20000);
  if (!title) return { ok: false };
  await client.query(
    `INSERT INTO content_pages (slug, eyebrow, title, lede, body) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (slug) DO UPDATE SET eyebrow = EXCLUDED.eyebrow, title = EXCLUDED.title, lede = EXCLUDED.lede, body = EXCLUDED.body, updated_at = now()`,
    [input.slug, eyebrow, title, lede, body],
  );
  return { ok: true };
}

export async function saveFaq(client, input) {
  const question = clean(input.question, 300);
  const answer = clean(input.answer, 4000);
  const position = Number(input.position);
  if (!question || !answer || !Number.isInteger(position) || position < 1 || position > 99) return { ok: false };
  const published = input.published === true || input.published === "1";
  if (input.id) {
    const updated = await client.query(
      "UPDATE faq_entries SET question = $2, answer = $3, position = $4, published = $5, updated_at = now() WHERE id = $1",
      [input.id, question, answer, position, published],
    );
    return { ok: updated.rowCount === 1 };
  }
  await client.query(
    "INSERT INTO faq_entries (question, answer, position, published) VALUES ($1, $2, $3, $4)",
    [question, answer, position, published],
  );
  return { ok: true };
}

export async function savePost(client, input) {
  const slug = String(input.slug || "").trim();
  const title = clean(input.title, 200);
  const excerpt = clean(input.excerpt, 400);
  const body = clean(input.body, 20000);
  const image = String(input.image || "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 80 || !title || !body) return { ok: false };
  if (image && !MEDIA.includes(image)) return { ok: false };
  const published = input.published === true || input.published === "1";
  if (input.id) {
    const clash = await client.query("SELECT id FROM journal_posts WHERE slug = $1 AND id <> $2", [slug, input.id]);
    if (clash.rowCount) return { ok: false };
    const updated = await client.query(
      `UPDATE journal_posts
       SET slug = $2, title = $3, excerpt = $4, body = $5, image = $6,
           published_at = CASE WHEN $7 THEN COALESCE(published_at, now()) ELSE NULL END,
           updated_at = now()
       WHERE id = $1`,
      [input.id, slug, title, excerpt, body, image, published],
    );
    return { ok: updated.rowCount === 1 };
  }
  const clash = await client.query("SELECT id FROM journal_posts WHERE slug = $1", [slug]);
  if (clash.rowCount) return { ok: false };
  await client.query(
    `INSERT INTO journal_posts (slug, title, excerpt, body, image, published_at)
     VALUES ($1, $2, $3, $4, $5, CASE WHEN $6 THEN now() ELSE NULL END)`,
    [slug, title, excerpt, body, image, published],
  );
  return { ok: true };
}

export async function saveCabinet(client, input) {
  const address = clean(input.address, 200);
  const phone = clean(input.phone, 40);
  const cancellation = clean(input.cancellation, 300);
  const practitioner = clean(input.practitioner_email, 200).toLowerCase();
  const duration = Number(input.duration_minutes);
  const francs = Number(String(input.price_francs || "").trim().replace(",", "."));
  const price = Math.round(francs * 100);
  if (!address || !phone || !cancellation) return { ok: false };
  if (practitioner && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(practitioner)) return { ok: false };
  if (!Number.isInteger(duration) || duration < 5 || duration > 480) return { ok: false };
  if (!Number.isInteger(price) || price < 0 || price > 10000000) return { ok: false };
  let retention = null;
  if (input.retention_days !== "" && input.retention_days !== undefined && input.retention_days !== null) {
    retention = Number(input.retention_days);
    if (!Number.isInteger(retention) || retention < 1 || retention > 3650) return { ok: false };
  }
  await client.query(
    `UPDATE booking_settings
     SET location_label = $1, phone = $2, cancellation_notice = $3, practitioner_email = $4, retention_days = $5, updated_at = now()
     WHERE id = true`,
    [address, phone, cancellation, practitioner, retention],
  );
  await client.query("UPDATE services SET duration_minutes = $2, price_cents = $3 WHERE id = $1", [SEEDED_SERVICE_ID, duration, price]);
  return { ok: true };
}
