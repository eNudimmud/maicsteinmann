import { readFileSync } from "node:fs";

let designCss = "";
function css() {
  if (!designCss) designCss = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  return designCss;
}

const PUBLIC_HEADER = `<header class="site-header is-solid" data-header><div class="wrap header-row"><a class="brand" href="/">Maïc Steinmann</a><button type="button" class="menu-btn" aria-expanded="false" aria-controls="menu-principal">Menu</button><nav id="menu-principal" aria-label="Principal"><div class="menu-links"><a href="/seance">La séance</a><a href="/questions">Questions</a><a href="/blog">Journal</a><a href="/a-propos">À propos</a><a href="/contact">Contact</a><a class="btn" href="/reserver">Prendre rendez-vous</a></div><div class="menu-meta"><p>En Condémine 17, 1315 La Sarraz</p><p><a href="tel:+41788538678">078 853 86 78</a></p><p><a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a></p></div></nav></div></header>`;
const PUBLIC_SCRIPT = `<script>
(function () {
  var header = document.querySelector("[data-header]");
  if (!header) return;
  var btn = header.querySelector(".menu-btn");
  var nav = document.getElementById("menu-principal");
  function closeMenu() {
    header.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    if (btn) btn.setAttribute("aria-expanded", "false");
  }
  if (btn) btn.addEventListener("click", function () {
    var open = header.classList.toggle("is-open");
    document.body.classList.toggle("nav-open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  if (nav) nav.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });
})();
</script>`;
const PUBLIC_FOOTER = `<footer class="site-footer" id="contact"><div class="wrap footer-grid"><div><p class="brand">Maïc Steinmann</p><p>Shiatsu · La Sarraz</p></div><div><p>En Condémine 17, 1315 La Sarraz</p><p><a href="tel:+41788538678">078 853 86 78</a></p><p><a href="mailto:maicsito@gmail.com">maicsito@gmail.com</a></p></div><div><p><a href="/seance">La séance</a></p><p><a href="/questions">Questions</a></p><p><a href="/blog">Journal</a></p><p><a href="/contact">Contact</a></p><p><a href="/mentions-legales">Mentions légales</a></p><p><a href="/confidentialite">Confidentialité</a></p><p class="fine">Annulation ou déplacement : au moins 24 h à l’avance.</p></div></div></footer>`;

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

const FONT_LINKS = `<link rel="preload" href="/fonts/cormorant-garamond-latin-300.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/source-sans-3-latin-400.woff2" as="font" type="font/woff2" crossorigin>`;

export function page({ title, body, publicNav = false, canonical = "", admin = false, adminAuth = false, toast = false }) {
  const origin = String(process.env.SITE_ORIGIN || "http://127.0.0.1:8080").replace(/\/$/, "");
  const indexable = publicNav && canonical && process.env.SITE_INDEXABLE === "1";
  const canonicalLink = canonical ? `<link rel="canonical" href="${escapeHtml(origin + canonical)}">` : "";
  const toastHtml = toast ? `<p class="toast" role="status">Enregistré.</p>` : "";
  const kind = admin ? "admin" : adminAuth ? "admin-auth" : publicNav ? "is-public" : "";
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="${indexable ? "index, follow" : "noindex, nofollow"}">
${canonicalLink}
${FONT_LINKS}
<title>${escapeHtml(title)}</title>
<style>${css()}</style>
</head>
<body class="${kind}">
<a class="skip" href="#contenu">Aller au contenu</a>
${publicNav ? PUBLIC_HEADER : ""}
<main id="contenu">
${body}
${toastHtml}
</main>
${publicNav ? PUBLIC_FOOTER : ""}
${publicNav ? PUBLIC_SCRIPT : ""}
</body>
</html>`;
}

const ADMIN_NAV = [
  ["/admin/rendez-vous", "Réservations", "reservations"],
  ["/admin/contenu?vue=pages", "Pages", "pages"],
  ["/admin/contenu?vue=faq", "FAQ", "faq"],
  ["/admin/contenu?vue=journal", "Journal", "journal"],
  ["/admin/contenu?vue=reglages", "Réglages", "reglages"],
  ["/admin/horaires", "Horaires", "horaires"],
  ["/admin/prestations", "Prestations", "prestations"],
];

const MENU_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 7h14M5 12h14M5 17h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"></path></svg>`;

export function adminShell({ title, section = "", csrf, body, toast = false }) {
  const links = ADMIN_NAV.map(([href, label, id]) => `<a href="${href}"${section === id ? ' aria-current="page"' : ""}>${label}</a>`).join("");
  const logout = csrf
    ? `<form method="post" action="/admin/deconnexion"><input type="hidden" name="csrf" value="${escapeHtml(csrf)}"><button type="submit">Se déconnecter</button></form>`
    : "";
  return page({
    title,
    admin: true,
    toast,
    body: `<div class="admin-shell"><aside class="admin-nav"><a class="admin-brand" href="/admin">Maïc Steinmann</a><input id="admin-menu" class="admin-menu" type="checkbox" aria-controls="admin-nav-list"><label class="admin-menu-btn" for="admin-menu">${MENU_ICON}<span class="admin-menu-word">Menu</span></label><div class="admin-panel"><nav id="admin-nav-list" aria-label="Administration">${links}</nav>${logout}</div></aside><div class="admin-main">${body}</div></div>`,
  });
}

const LOGIN_ERRORS = {
  identifiants: "Adresse e-mail ou mot de passe incorrect.",
  limite: "Trop de tentatives. Réessayez dans quelques minutes.",
  csrf: "La demande a été refusée. Rechargez la page.",
};

export function loginError(code) {
  return LOGIN_ERRORS[code] || "";
}

export function loginPage({ csrf, error }) {
  const alert = error ? `<p role="alert">${error}</p>` : "";
  return page({
    title: "Connexion administrateur",
    adminAuth: true,
    body: `<div class="auth-card"><a class="brand" href="/">Maïc Steinmann</a>
<h1>Connexion administrateur</h1>
${alert}
<form method="post" action="/admin/connexion">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<div class="field"><label for="email">Adresse e-mail</label>
<input id="email" name="email" type="email" autocomplete="username" required></div>
<div class="field"><label for="password">Mot de passe</label>
<input id="password" name="password" type="password" autocomplete="current-password" required></div>
<button type="submit">Se connecter</button>
</form></div>`,
  });
}

export function enrollPage({ csrf, secret, uri, error }) {
  const alert = error ? `<p role="alert">${escapeHtml(error)}</p>` : "";
  return page({
    title: "Authentification à deux facteurs",
    adminAuth: true,
    body: `<div class="auth-card"><a class="brand" href="/">Maïc Steinmann</a><h1>Authentification à deux facteurs</h1>
<p>Ajoutez cette clé dans une application d'authentification. La saisie manuelle suffit, un code QR n'est pas nécessaire.</p>
<p>Clé : <code id="totp-secret">${escapeHtml(secret)}</code></p>
<p>URI : <a href="${escapeHtml(uri)}">${escapeHtml(uri)}</a></p>
${alert}
<form method="post" action="/admin/mfa/enrolement">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<label for="code">Code à 6 chiffres</label>
<input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required>
<button type="submit">Confirmer</button>
</form></div>`,
  });
}

export function recoveryPage({ csrf, codes, error }) {
  const alert = error ? `<p role="alert">${escapeHtml(error)}</p>` : "";
  const items = codes.map((code) => `<li><code class="recovery">${escapeHtml(code)}</code></li>`).join("");
  return page({
    title: "Codes de récupération",
    adminAuth: true,
    body: `<div class="auth-card"><a class="brand" href="/">Maïc Steinmann</a><h1>Conservez ces codes de récupération</h1>
<p>Chaque code ne fonctionne qu'une fois. Ils restent affichés ici jusqu'à confirmation.</p>
<ul>${items}</ul>
${alert}
<form method="post" action="/admin/mfa/enrolement">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<input type="hidden" name="ack" value="1">
<button type="submit">J'ai enregistré ces codes</button>
</form></div>`,
  });
}

export function mfaPage({ csrf, error }) {
  const alert = error ? `<p role="alert">${escapeHtml(error)}</p>` : "";
  return page({
    title: "Vérification",
    adminAuth: true,
    body: `<div class="auth-card"><a class="brand" href="/">Maïc Steinmann</a>
<h1>Vérification</h1>
${alert}
<form method="post" action="/admin/mfa">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<div class="field"><label for="code">Code d'authentification ou code de récupération</label>
<input id="code" name="code" type="text" autocomplete="one-time-code" required></div>
<button type="submit">Vérifier</button>
</form></div>`,
  });
}

export function adminPage({ csrf, email }) {
  return adminShell({
    title: "Administration",
    csrf,
    body: `<p class="admin-kicker">Cabinet</p><h1>Administration</h1><p class="admin-lead">Session de ${escapeHtml(email)}</p>`,
  });
}

export function errorPage() {
  return page({
    title: "Erreur",
    body: "<h1>Une erreur est survenue</h1><p>Réessayez plus tard.</p>",
  });
}
