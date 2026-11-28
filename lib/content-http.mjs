import { readCookie, newCsrfToken, originAllowed, tokensMatch } from "./csrf.mjs";
import { CSRF_COOKIE, csrfCookie } from "./cookies.mjs";
import { findSession } from "./admin-session.mjs";
import { writeAudit } from "./audit.mjs";
import { escapeHtml, page } from "./html.mjs";
import { MEDIA, loadSite, saveCabinet, saveFaq, savePage, savePost } from "./content.mjs";

const CSP = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";

function html(body, { status = 200, cookies = [] } = {}) {
  const headers = new Headers();
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("content-security-policy", CSP);
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "same-origin");
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(body, { status, headers });
}

function redirect(location, cookies = []) {
  const headers = new Headers({ location, "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}

export function createContentHttp(pool, options) {
  function accepted(request, form) {
    return Boolean(form) && originAllowed(request, options.siteOrigin) && tokensMatch(readCookie(request, CSRF_COOKIE), String(form.get("csrf") || ""));
  }

  async function guard(request) {
    const client = await pool.connect();
    try {
      const session = await findSession(client, readCookie(request, "admin_session"));
      if (!session || session.state !== "active") return null;
      return session;
    } finally {
      client.release();
    }
  }

  function field(name, label, value, { area = false } = {}) {
    const control = area
      ? `<textarea name="${name}" rows="6">${escapeHtml(value)}</textarea>`
      : `<input name="${name}" value="${escapeHtml(value)}">`;
    return `<p><label>${escapeHtml(label)} ${control}</label></p>`;
  }

  function render(site, token, error) {
    const pages = ["home", "seance", "a-propos"].map((slug) => {
      const item = site.pages[slug];
      const name = slug === "home" ? "Accueil" : slug === "seance" ? "La séance" : "À propos";
      return `<section><h2>${name}</h2>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="page">
<input type="hidden" name="slug" value="${slug}">
${field("eyebrow", "Surtitre", item.eyebrow)}
${field("title", "Titre", item.title, { area: true })}
${field("lede", "Chapô", item.lede, { area: true })}
${field("body", "Texte", item.body, { area: true })}
<button type="submit">Enregistrer</button>
</form></section>`;
    }).join("");
    const imageOptions = (selected) => ["", ...MEDIA].map((src) => `<option value="${escapeHtml(src)}"${src === selected ? " selected" : ""}>${escapeHtml(src || "Sans image")}</option>`).join("");
    const faqs = site.faq.map((item) => `<form method="post" class="card">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="faq">
<input type="hidden" name="id" value="${item.id}">
${field("question", "Question", item.question)}
${field("answer", "Réponse", item.answer, { area: true })}
<p><label>Ordre <input name="position" type="number" min="1" max="99" value="${item.position}" required></label></p>
<p><label><input type="checkbox" name="published" value="1"${item.published ? " checked" : ""}> Publiée</label></p>
<button type="submit">Enregistrer</button>
</form>`).join("");
    const posts = site.posts.map((item) => `<form method="post" class="card">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="post">
<input type="hidden" name="id" value="${item.id}">
${field("slug", "Slug", item.slug)}
${field("title", "Titre", item.title)}
${field("excerpt", "Chapô", item.excerpt, { area: true })}
${field("body", "Texte", item.body, { area: true })}
<p><label>Image <select name="image">${imageOptions(item.image || "")}</select></label></p>
<p><label><input type="checkbox" name="published" value="1"${item.published ? " checked" : ""}> Publié</label></p>
<button type="submit">Enregistrer</button>
</form>`).join("");
    const francs = (Number(site.cabinet.price_cents) / 100).toFixed(2);
    return page({
      title: "Contenu",
      body: `<div class="wrap section"><p><a href="/admin">Retour</a></p>
<h1 class="display">Contenu</h1>
${error ? "<p role=\"alert\">La modification n’a pas été enregistrée.</p>" : ""}
${pages}
<h2>Questions</h2>
${faqs}
<h2>Nouvelle question</h2>
<form method="post" class="card">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="faq">
${field("question", "Question", "")}
${field("answer", "Réponse", "", { area: true })}
<p><label>Ordre <input name="position" type="number" min="1" max="99" value="${site.faq.length + 1}" required></label></p>
<p><label><input type="checkbox" name="published" value="1" checked> Publiée</label></p>
<button type="submit">Ajouter</button>
</form>
<h2>Journal</h2>
${posts}
<h2>Nouvel article</h2>
<form method="post" class="card">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="post">
${field("slug", "Slug", "")}
${field("title", "Titre", "")}
${field("excerpt", "Chapô", "", { area: true })}
${field("body", "Texte", "", { area: true })}
<p><label>Image <select name="image">${imageOptions("")}</select></label></p>
<p><label><input type="checkbox" name="published" value="1"> Publié</label></p>
<button type="submit">Ajouter</button>
</form>
<h2>Cabinet</h2>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="action" value="settings">
${field("address", "Adresse", site.cabinet.address)}
${field("phone", "Téléphone", site.cabinet.phone)}
${field("cancellation", "Délai d’annulation", site.cabinet.cancellation, { area: true })}
<p><label>Durée (minutes) <input name="duration_minutes" type="number" min="5" max="480" value="${site.cabinet.duration_minutes}" required></label></p>
<p><label>Tarif (francs) <input name="price_francs" inputmode="decimal" value="${francs}" required></label></p>
<p><label>Conservation (jours) <input name="retention_days" type="number" min="1" max="3650" value="${site.cabinet.retention_days ?? ""}"></label></p>
${field("practitioner_email", "E-mail du praticien", site.cabinet.practitioner_email)}
<button type="submit">Enregistrer le cabinet</button>
</form>
</div>`,
    });
  }

  async function handle(request) {
    const session = await guard(request);
    if (!session) return redirect("/admin/connexion");
    const form = request.method === "POST" ? await request.formData().catch(() => null) : null;
    if (request.method === "POST" && !accepted(request, form)) return redirect("/admin/contenu?erreur=1");
    const client = await pool.connect();
    try {
      if (request.method === "POST") {
        const action = String(form.get("action") || "");
        const input = { ...Object.fromEntries(form.entries()), published: form.get("published") };
        let saved = { ok: false };
        let reason = "";
        if (action === "page") {
          saved = await savePage(client, input);
          reason = "page";
        } else if (action === "faq") {
          saved = await saveFaq(client, input);
          reason = "faq";
        } else if (action === "post") {
          saved = await savePost(client, input);
          reason = "post";
        } else if (action === "settings") {
          saved = await saveCabinet(client, input);
          reason = "settings";
        }
        if (!saved.ok) return redirect("/admin/contenu?erreur=1");
        await writeAudit(client, { adminId: session.id, action: "content_updated", metadata: { reason } });
        return redirect("/admin/contenu");
      }
      const site = await loadSite(pool);
      const token = newCsrfToken();
      const url = new URL(request.url);
      return html(render(site, token, url.searchParams.get("erreur") === "1"), { cookies: [csrfCookie(token, { secure: options.secureCookies })] });
    } finally {
      client.release();
    }
  }

  return { handle };
}
