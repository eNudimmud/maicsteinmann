import { readCookie, newCsrfToken, originAllowed, tokensMatch } from "./csrf.mjs";
import { CSRF_COOKIE, csrfCookie } from "./cookies.mjs";
import { findSession } from "./admin-session.mjs";
import { writeAudit } from "./audit.mjs";
import { escapeHtml, adminShell } from "./html.mjs";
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

  function field(id, name, label, value, { area = false, type = "text", required = false } = {}) {
    const needed = required ? " required" : "";
    const control = area
      ? `<textarea id="${id}" name="${name}">${escapeHtml(value)}</textarea>`
      : `<input id="${id}" name="${name}" type="${type}" value="${escapeHtml(value)}"${needed}>`;
    return `<div class="field"><label for="${id}">${escapeHtml(label)}</label>${control}</div>`;
  }

  function saveBar() {
    return `<div class="admin-save"><button type="submit">Enregistrer</button></div>`;
  }

  function siteLink(href) {
    return `<a class="admin-external" href="${href}">Voir sur le site <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12 12 4M6.5 4H12v5.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"></path></svg></a>`;
  }

  function preview(kicker, title, lede) {
    return `<div class="admin-preview"><p class="admin-kicker">${escapeHtml(kicker)}</p><p><strong>${escapeHtml(String(title).split("\n")[0])}</strong></p><p>${escapeHtml(String(lede).split("\n")[0])}</p></div>`;
  }

  const VIEWS = {
    pages: ["Pages", "Les textes affichés sur le site."],
    faq: ["FAQ", "Les questions publiées apparaissent sur le site."],
    journal: ["Journal", "Un article publié est lisible à son adresse."],
    reglages: ["Réglages", "Ces valeurs servent au site et aux e-mails."],
  };

  function render(site, token, error, vue, saved) {
    const view = VIEWS[vue] ? vue : "pages";
    const [heading, lead] = VIEWS[view];
    const alert = error ? `<p role="alert">La modification n’a pas été enregistrée.</p>` : "";
    let cards = "";
    if (view === "pages") {
      const links = { home: "/", seance: "/seance", "a-propos": "/a-propos" };
      cards = ["home", "seance", "a-propos"].map((slug) => {
        const item = site.pages[slug];
        const name = slug === "home" ? "Accueil" : slug === "seance" ? "La séance" : "À propos";
        return `<article class="admin-card is-split"><header><h2>${name}</h2>${siteLink(links[slug])}</header>
<div class="admin-split">
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="vue" value="pages">
<input type="hidden" name="action" value="page">
<input type="hidden" name="slug" value="${slug}">
${field(`${slug}-eyebrow`, "eyebrow", "Surtitre", item.eyebrow)}
${field(`${slug}-title`, "title", "Titre", item.title)}
${field(`${slug}-lede`, "lede", "Chapô", item.lede, { area: true })}
${field(`${slug}-body`, "body", "Texte", item.body, { area: true })}
${saveBar()}
</form>
${preview(item.eyebrow, item.title, item.lede)}
</div></article>`;
      }).join("");
    } else if (view === "faq") {
      const rows = site.faq.length ? site.faq.map((item) => `<article class="admin-card"><header><h2>${escapeHtml(item.question)}</h2>${siteLink("/questions")}</header>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="vue" value="faq">
<input type="hidden" name="action" value="faq">
<input type="hidden" name="id" value="${item.id}">
${field(`q-${item.id}`, "question", "Question", item.question)}
${field(`a-${item.id}`, "answer", "Réponse", item.answer, { area: true })}
${field(`p-${item.id}`, "position", "Ordre", String(item.position), { type: "number", required: true })}
<div class="field"><label class="check" for="pub-${item.id}"><input id="pub-${item.id}" type="checkbox" name="published" value="1"${item.published ? " checked" : ""}> Publiée</label></div>
${saveBar()}
</form></article>`).join("") : `<article class="admin-card"><p class="admin-empty">Aucune question pour le moment.</p></article>`;
      cards = `${rows}<article class="admin-card"><header><h2>Nouvelle question</h2></header>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="vue" value="faq">
<input type="hidden" name="action" value="faq">
${field("new-question", "question", "Question", "")}
${field("new-answer", "answer", "Réponse", "", { area: true })}
${field("new-position", "position", "Ordre", String(site.faq.length + 1), { type: "number", required: true })}
<div class="field"><label class="check" for="new-published"><input id="new-published" type="checkbox" name="published" value="1" checked> Publiée</label></div>
${saveBar()}
</form></article>`;
    } else if (view === "journal") {
      const imageOptions = (id, selected) => ["", ...MEDIA].map((src) => `<option value="${escapeHtml(src)}"${src === selected ? " selected" : ""}>${escapeHtml(src ? src.replace("/media/", "").replace(".webp", "") : "Sans image")}</option>`).join("");
      const rows = site.posts.length ? site.posts.map((item) => `<article class="admin-card is-split"><header><h2>${escapeHtml(item.title)}</h2>${item.published ? siteLink(`/blog/${escapeHtml(item.slug)}`) : "<p class=\"admin-draft\">Brouillon</p>"}</header>
<div class="admin-split">
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="vue" value="journal">
<input type="hidden" name="action" value="post">
<input type="hidden" name="id" value="${item.id}">
${field(`slug-${item.id}`, "slug", "Slug", item.slug)}
${field(`title-${item.id}`, "title", "Titre", item.title)}
${field(`excerpt-${item.id}`, "excerpt", "Chapô", item.excerpt, { area: true })}
${field(`body-${item.id}`, "body", "Texte", item.body, { area: true })}
<div class="field"><label for="image-${item.id}">Image</label><select id="image-${item.id}" name="image">${imageOptions(item.id, item.image || "")}</select></div>
<div class="field"><label class="check" for="pub-${item.id}"><input id="pub-${item.id}" type="checkbox" name="published" value="1"${item.published ? " checked" : ""}> Publié</label></div>
${saveBar()}
</form>
${preview("Journal", item.title, item.excerpt)}
</div></article>`).join("") : `<article class="admin-card"><p class="admin-empty">Aucun article. Le premier peut être un brouillon.</p></article>`;
      cards = `${rows}<article class="admin-card"><header><h2>Nouvel article</h2></header>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="vue" value="journal">
<input type="hidden" name="action" value="post">
${field("new-slug", "slug", "Slug", "")}
${field("new-title", "title", "Titre", "")}
${field("new-excerpt", "excerpt", "Chapô", "", { area: true })}
${field("new-body", "body", "Texte", "", { area: true })}
<div class="field"><label for="new-image">Image</label><select id="new-image" name="image">${imageOptions("new", "")}</select></div>
<div class="field"><label class="check" for="new-post-published"><input id="new-post-published" type="checkbox" name="published" value="1"> Publié</label></div>
${saveBar()}
</form></article>`;
    } else {
      const francs = (Number(site.cabinet.price_cents) / 100).toFixed(2);
      cards = `<article class="admin-card"><header><h2>Cabinet</h2>${siteLink("/contact")}</header>
<form method="post">
<input type="hidden" name="csrf" value="${token}">
<input type="hidden" name="vue" value="reglages">
<input type="hidden" name="action" value="settings">
${field("address", "address", "Adresse", site.cabinet.address)}
${field("phone", "phone", "Téléphone", site.cabinet.phone)}
${field("cancellation", "cancellation", "Délai d’annulation", site.cabinet.cancellation, { area: true })}
${field("duration", "duration_minutes", "Durée (minutes)", String(site.cabinet.duration_minutes), { type: "number", required: true })}
${field("price", "price_francs", "Tarif (francs)", francs, { required: true })}
${field("retention", "retention_days", "Conservation (jours)", site.cabinet.retention_days ?? "", { type: "number" })}
${field("practitioner", "practitioner_email", "E-mail du praticien", site.cabinet.practitioner_email, { type: "email" })}
${saveBar()}
</form></article>
<article class="admin-card"><h2>Planning</h2><p><a href="/admin/horaires">Horaires de la semaine</a></p><p><a href="/admin/prestations">Prestations</a></p></article>`;
    }
    return adminShell({
      title: heading,
      section: view,
      csrf: token,
      toast: saved,
      body: `<p class="admin-kicker">Contenu</p><h1>${heading}</h1><p class="admin-lead">${lead}</p>${alert}${cards}`,
    });
  }

  async function handle(request) {
    const session = await guard(request);
    if (!session) return redirect("/admin/connexion");
    const form = request.method === "POST" ? await request.formData().catch(() => null) : null;
    const vue = form ? String(form.get("vue") || "") : "";
    const back = (flag) => {
      const params = new URLSearchParams();
      if (vue && ["pages", "faq", "journal", "reglages"].includes(vue)) params.set("vue", vue);
      params.set(flag, "1");
      return redirect(`/admin/contenu?${params}`);
    };
    if (request.method === "POST" && !accepted(request, form)) return back("erreur");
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
        if (!saved.ok) return back("erreur");
        await writeAudit(client, { adminId: session.id, action: "content_updated", metadata: { reason } });
        return back("ok");
      }
      const site = await loadSite(pool);
      const token = newCsrfToken();
      const url = new URL(request.url);
      return html(render(site, token, url.searchParams.get("erreur") === "1", url.searchParams.get("vue") || "pages", url.searchParams.get("ok") === "1"), { cookies: [csrfCookie(token, { secure: options.secureCookies })] });
    } finally {
      client.release();
    }
  }

  return { handle };
}
