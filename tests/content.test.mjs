import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { randomBytes } from "node:crypto";
import { insertSession } from "../lib/admin-session.mjs";
import { createContentHttp } from "../lib/content-http.mjs";
import { loadSite } from "../lib/content.mjs";

const skip = process.env.TEST_DATABASE !== "1";

test("content admin rejects a foreign form and records a change", { skip }, async () => {
  const pool = new pg.Pool({ max: 2 });
  const admin = (await pool.query(
    "INSERT INTO admin_accounts (email, password_hash) VALUES ('editeur@example.invalid', 'unused') RETURNING id",
  )).rows[0].id;
  const token = await insertSession(pool, admin, "active");
  const csrf = randomBytes(32).toString("base64url");
  const http = createContentHttp(pool, { siteOrigin: "http://127.0.0.1:8080", secureCookies: false });
  function post(fields, origin = "http://127.0.0.1:8080") {
    return new Request("http://127.0.0.1:8080/admin/contenu", {
      method: "POST",
      headers: {
        origin,
        cookie: `admin_session=${token}; admin_csrf=${csrf}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(fields).toString(),
    });
  }
  try {
    const forbidden = await http.handle(post({ csrf, action: "page", slug: "home", title: "Piraté" }, "https://evil.example"));
    assert.equal(forbidden.status, 303);
    assert.equal(new URL(forbidden.headers.get("location"), "http://127.0.0.1:8080").searchParams.get("erreur"), "1");
    const before = await loadSite(pool);
    assert.equal(before.pages.home.title, "Retrouvez votre plein potentiel grâce à la médecine traditionnelle chinoise");

    const saved = await http.handle(post({
      csrf,
      action: "page",
      slug: "home",
      eyebrow: before.pages.home.eyebrow,
      title: "Retrouver le calme.",
      lede: before.pages.home.lede,
      body: before.pages.home.body,
    }));
    assert.equal(saved.status, 303);
    assert.equal(new URL(saved.headers.get("location"), "http://127.0.0.1:8080").searchParams.get("erreur"), null);
    const after = await loadSite(pool);
    assert.equal(after.pages.home.title, "Retrouver le calme.");
    const audit = await pool.query("SELECT action, metadata FROM admin_audit_log WHERE admin_id = $1 AND action = 'content_updated'", [admin]);
    assert.equal(audit.rows[0].metadata.reason, "page");

    const added = await http.handle(post({ csrf, action: "faq", question: "Une question nouvelle", answer: "Une réponse brève.", position: "9", published: "1" }));
    assert.equal(added.status, 303);
    const withFaq = await loadSite(pool);
    const created = withFaq.faq.find((item) => item.question === "Une question nouvelle");
    assert.equal(created.published, true);
    const hidden = await http.handle(post({ csrf, action: "faq", id: created.id, question: created.question, answer: created.answer, position: "2" }));
    assert.equal(hidden.status, 303);
    const reordered = await loadSite(pool);
    const moved = reordered.faq.find((item) => item.id === created.id);
    assert.equal(moved.position, 2);
    assert.equal(moved.published, false);
    assert.equal(reordered.faq.filter((item) => item.published).some((item) => item.id === created.id), false);

    const draft = await http.handle(post({
      csrf,
      action: "post",
      slug: "brouillon-interne",
      title: "Brouillon",
      excerpt: "Pas encore.",
      body: "Texte en réserve.",
      image: "/media/portrait.webp",
    }));
    assert.equal(draft.status, 303);
    const posts = await loadSite(pool);
    assert.equal(posts.posts.some((item) => item.slug === "brouillon-interne" && item.published), false);
    assert.equal(posts.posts.some((item) => item.slug === "le-shiatsu-a-la-sarraz" && item.published), true);

    const cabinet = await http.handle(post({
      csrf,
      action: "settings",
      address: "En Condémine 17, 1315 La Sarraz",
      phone: "078 000 00 00",
      cancellation: "Prévenir la veille.",
      duration_minutes: "60",
      price_francs: "120",
      retention_days: "400",
      practitioner_email: "cabinet@example.invalid",
    }));
    assert.equal(cabinet.status, 303);
    const updated = await loadSite(pool);
    assert.equal(updated.cabinet.phone, "078 000 00 00");
    assert.equal(updated.cabinet.retention_days, 400);
    assert.equal(updated.cabinet.practitioner_email, "cabinet@example.invalid");
    assert.equal(updated.cabinet.price_cents, 12000);
  } finally {
    await pool.query("UPDATE content_pages SET title = 'Retrouvez votre plein potentiel grâce à la médecine traditionnelle chinoise', eyebrow = 'Cabinet de Shiatsu, Maïc Steinmann', lede = 'à La Sarraz' WHERE slug = 'home'");
    await pool.query("DELETE FROM faq_entries WHERE question = 'Une question nouvelle'");
    await pool.query("DELETE FROM journal_posts WHERE slug = 'brouillon-interne'");
    await pool.query("UPDATE booking_settings SET phone = '078 853 86 78', practitioner_email = '', cancellation_notice = 'Pour annuler ou déplacer, prévenez-moi au moins 24 heures ouvrables à l’avance.', retention_days = NULL");
    await pool.query("UPDATE services SET duration_minutes = 60, price_cents = 12000 WHERE id = '00000000-0000-4000-8000-000000000002'");
    await pool.query("DELETE FROM admin_accounts WHERE id = $1", [admin]);
    await pool.end();
  }
});
