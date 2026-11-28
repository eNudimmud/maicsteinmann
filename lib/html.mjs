const CSS = [
  ":root{color-scheme:light}",
  "*{box-sizing:border-box}",
  "body{margin:0;background:#f5f1e8;color:#252923;font-family:system-ui,sans-serif;line-height:1.5}",
  "main{max-width:40rem;margin:auto;padding:clamp(1.5rem,5vw,4rem) 1.25rem}",
  "h1{font-family:Georgia,serif;font-weight:400;font-size:2rem;line-height:1.2}",
  "label{display:block;margin-top:1rem;font-weight:600}",
  "input,button,select{width:100%;max-width:28rem;min-height:44px;margin-top:.35rem;font:inherit}",
  "input[type=checkbox],input[type=radio]{width:auto;min-height:auto}",
  "input{padding:.5rem .7rem;border:1px solid #354638;background:#fff}",
  "button{padding:.5rem .8rem;border:0;background:#354638;color:#f5f1e8;cursor:pointer}",
  ":focus-visible{outline:2px solid #252923;outline-offset:2px}",
  "a{color:#354638}",
  ".skip{position:absolute;left:-999px;top:0}",
  ".skip:focus{left:1rem;top:1rem;background:#fff;padding:.5rem;z-index:1}",
  "[role=alert]{color:#6b2d2d;font-weight:600}",
  "code{font-family:ui-monospace,monospace;font-size:1rem}",
  "ul{padding-left:1.2rem}",
].join("");

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

export function page({ title, body }) {
  return `<!DOCTYPE html>
<html lang="fr-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(title)}</title>
<style>${CSS}</style>
</head>
<body>
<a class="skip" href="#contenu">Aller au contenu</a>
<main id="contenu">
${body}
</main>
</body>
</html>`;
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
    body: `<h1>Connexion administrateur</h1>
${alert}
<form method="post" action="/admin/connexion">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<label for="email">Adresse e-mail</label>
<input id="email" name="email" type="email" autocomplete="username" required>
<label for="password">Mot de passe</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
<button type="submit">Se connecter</button>
</form>`,
  });
}

export function enrollPage({ csrf, secret, uri, error }) {
  const alert = error ? `<p role="alert">${escapeHtml(error)}</p>` : "";
  return page({
    title: "Authentification à deux facteurs",
    body: `<h1>Authentification à deux facteurs</h1>
<p>Ajoutez cette clé dans une application d'authentification. La saisie manuelle suffit, un code QR n'est pas nécessaire.</p>
<p>Clé : <code id="totp-secret">${escapeHtml(secret)}</code></p>
<p>URI : <a href="${escapeHtml(uri)}">${escapeHtml(uri)}</a></p>
${alert}
<form method="post" action="/admin/mfa/enrolement">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<label for="code">Code à 6 chiffres</label>
<input id="code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" required>
<button type="submit">Confirmer</button>
</form>`,
  });
}

export function recoveryPage({ csrf, codes, error }) {
  const alert = error ? `<p role="alert">${escapeHtml(error)}</p>` : "";
  const items = codes.map((code) => `<li><code class="recovery">${escapeHtml(code)}</code></li>`).join("");
  return page({
    title: "Codes de récupération",
    body: `<h1>Conservez ces codes de récupération</h1>
<p>Chaque code ne fonctionne qu'une fois. Ils restent affichés ici jusqu'à confirmation.</p>
<ul>${items}</ul>
${alert}
<form method="post" action="/admin/mfa/enrolement">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<input type="hidden" name="ack" value="1">
<button type="submit">J'ai enregistré ces codes</button>
</form>`,
  });
}

export function mfaPage({ csrf, error }) {
  const alert = error ? `<p role="alert">${escapeHtml(error)}</p>` : "";
  return page({
    title: "Vérification",
    body: `<h1>Vérification</h1>
${alert}
<form method="post" action="/admin/mfa">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<label for="code">Code d'authentification ou code de récupération</label>
<input id="code" name="code" type="text" autocomplete="one-time-code" required>
<button type="submit">Vérifier</button>
</form>`,
  });
}

export function adminPage({ csrf, email }) {
  return page({
    title: "Administration",
    body: `<h1>Administration</h1>
<nav aria-label="Sections">
<p><a href="/admin/prestations">Prestations</a></p>
<p><a href="/admin/horaires">Horaires</a></p>
<p><a href="/admin/rendez-vous">Rendez-vous</a></p>
</nav>
<p>Session de ${escapeHtml(email)}</p>
<form method="post" action="/admin/deconnexion">
<input type="hidden" name="csrf" value="${escapeHtml(csrf)}">
<button type="submit">Se déconnecter</button>
</form>`,
  });
}

export function errorPage() {
  return page({
    title: "Erreur",
    body: "<h1>Une erreur est survenue</h1><p>Réessayez plus tard.</p>",
  });
}
