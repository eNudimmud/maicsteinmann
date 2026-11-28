# Rapport d'essais — lots A, B et C

Date : 28 novembre 2026. Branche `build/v1-complete`. Aucun déploiement, aucun DNS, aucun e-mail réel.

## `npm ci` puis `npm audit`

`npm ci --no-audit --no-fund` se termine avec le code 0 (`added 362 packages`). npm affiche des avertissements de peer dependency : `eslint-plugin-import`, `eslint-plugin-jsx-a11y` et `eslint-plugin-react`, tirés par `eslint-config-next@16.4.6`, ne déclarent pas encore ESLint 10. Le lint s'exécute quand même et sort 0.

`npm audit` :

```
found 0 vulnerabilities
```

Next.js 15.5.29 laissait une faille haute via PostCSS `<=8.5.22`. Le correctif publié est Next.js 16.4.6 (PostCSS 8.5.23) avec sharp 0.35.6. Il ne reste ni critique, ni haute, ni modérée, ni basse.

## `node scripts/verify.mjs`

PostgreSQL 17 embarqué sur `127.0.0.1:54329`, puis lint, types, deux passages de migration, tests, build. Code de sortie 0.

```
Applied 001_booking.sql
Applied 002_auth.sql
Applied 003_admin_security.sql
Migrations unchanged
```

Lint : aucune erreur, aucun avertissement. `tsc --noEmit` : OK.

Tests :

```
# tests 27
# pass 27
# fail 0
# skipped 0
```

Les 8 sous-tests d'authentification sur PostgreSQL couvrent : rejet cross-site, message identique pour un compte inconnu et un mauvais mot de passe (le mot de passe n'est pas dans le journal), blocage au sixième essai puis déblocage après expiration de la fenêtre, compte désactivé, enrôlement TOTP, codes de récupération, page `/admin` vide, déconnexion, code de récupération à usage unique avec révocation des autres sessions, session expirée, échappement de l'e-mail. Le test de privilèges refuse au rôle applicatif `DROP`, l'écriture de `schema_migrations`, la modification de `password_hash`, la suppression du journal et l'insertion d'un compte. Le chevauchement de rendez-vous est rejeté (`23P01`). Les vecteurs TOTP du RFC 6238 passent.

Build :

```
▲ Next.js 16.4.6 (Turbopack)
✓ Compiled successfully
Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /admin
├ ƒ /admin/connexion
├ ƒ /admin/deconnexion
├ ƒ /admin/mfa
├ ƒ /admin/mfa/enrolement
└ ƒ /api/health
Verification passed: lint, typecheck, migrations, tests, build
```

## Serveur Next réel

`next start` sur `127.0.0.1:3456`, PostgreSQL 17, compte fictif `admin@example.invalid`.

- `GET /api/health` → 200 `{"status":"ok","scope":"application"}`
- `GET /admin/connexion` → 200, cookie `admin_csrf` HttpOnly, SameSite=Strict, jeton identique au formulaire, pas de balise script
- `GET /admin` sans session → 302 vers `/admin/connexion`
- POST avec mauvais mot de passe et `Origin` du site → 303 `?erreur=identifiants`, puis l'alerte « Adresse e-mail ou mot de passe incorrect. »
- POST avec le bon mot de passe → 303 `/admin/mfa/enrolement`, cookie `admin_session` HttpOnly, SameSite=Strict, Max-Age=28800
- `GET /admin/mfa/enrolement` avec cette session → 200, clé TOTP en texte, saisie manuelle
- POST avec `Origin: https://evil.example` → 303 `?erreur=csrf`, aucune session utile

## Navigateur

Chrome a d'abord refusé toute connexion : avec `Referrer-Policy: no-referrer`, le POST part avec `Origin: null` et sans Referer, donc le contrôle d'origine répondait `erreur=csrf`. Corrigé : politique `same-origin`, et acceptation de `Sec-Fetch-Site: same-origin` quand l'origine est opaque. Rejeu Chrome headless après rebuild : `Origin: http://127.0.0.1:3456`, alerte « Adresse e-mail ou mot de passe incorrect. » Le focus clavier est visible. À 390 px, le formulaire tient sans défilement horizontal. `/admin` sans session revient à la connexion.

## Docker

`docker` n'est pas installé (`command not found`). L'image n'a pas été construite et `/api/health` n'a pas été appelé via Caddy. Le Compose, le Dockerfile (`npm ci`, utilisateur `node`) et le script d'initialisation des rôles sont dans le dépôt, non exécutés.

## GitHub Actions

Non exécutées. Les runs précédents échouent avant le job pour facturation du compte. Le workflow appelle la même commande que la vérification locale.

## Lot réservation — `node scripts/verify.mjs`

Même commande, code 0, après la migration `004_booking_flow.sql`.

```
Applied 004_booking_flow.sql
Migrations unchanged
# tests 36
# pass 36
# fail 0
# skipped 0
▲ Next.js 16.4.6 (Turbopack)
✓ Compiled successfully
Verification passed: lint, typecheck, migrations, tests, build
```

Nouvelles routes : `/reserver`, `/reserver/[serviceId]`, `/rendez-vous/[token]`, `/rendez-vous/[token]/agenda`, `/admin/prestations`, `/admin/horaires`, `/admin/rendez-vous`.

Preuves métier dans `tests/booking.integration.test.mjs` et `tests/dst.test.mjs` :

- 8 réservations simultanées sur le même créneau : 1 succès, 1 rendez-vous confirmé.
- 29 mars 2026 : 09:00 Zurich = 07:00 UTC ; 02:30 n'existe pas et n'est pas proposé. Les créneaux 01:00–04:00 ne gardent que 01:00, 03:00 et 03:30.
- 25 octobre 2026 : 09:00 Zurich = 08:00 UTC ; 02:30 est ambigu et n'est pas proposé. Un créneau qui se terminerait à 02:00 est aussi écarté.
- Rejeu du même `idempotency_key` renvoie le même jeton et le premier nom.
- L'outbox reçoit `confirmation`, `cancellation` et `waitlist_available` avec `sent_at` null.
- Téléphone absent refusé. E-mail vide accepté. Aucune colonne motif.
- La page publique affiche « Séance de Shiatsu », « à confirmer par le client », « En Condémine 17, 1315 La Sarraz », et pas le mot motif. `/admin/rendez-vous` sans session renvoie vers la connexion.

Chrome headless, `next start` sur `127.0.0.1:3456` : choix de la séance, date du 3 décembre 2026, créneau 09:00, nom et téléphone, confirmation à l'écran (« Aucun e-mail n'est envoyé »), puis annulation. À 390 px, `scrollWidth` égale `clientWidth` (390).

Docker est toujours absent (`command not found`). L'image n'a pas été construite et Caddy n'a pas servi `/api/health`.

## Maquette, reprise avec les photos du site actuel

`node scripts/verify.mjs` après cette reprise : code 0, **37 tests, 0 échec**, lint sans avertissement, build Next.js 16.4.6. Le moteur de réservation n'est pas modifié.

Les photos ont été lues avec Chrome headless sur https://www.maicsteinmann.ch/ (l'accueil, `/reservation`, `/blog-1`, `/questions-fréquentes` et le billet du 13 janvier 2025). Un `curl` simple tombe sur la page Wix « Checking Your Request ». Les originaux `static.wixstatic.com/media/…` et les fichiers du dépôt sont listés dans `docs/PHOTOS.md`. Dix photographies du cabinet et des séances sont publiées, plus le logo conservé mais non affiché.

Lighthouse 12.8.2, Chrome headless, serveur de production `node .next/standalone/server.js` sur `http://127.0.0.1:3456`, profil mobile :

| Page | Performance | Accessibilité | Bonnes pratiques | SEO |
| --- | --- | --- | --- | --- |
| `/` | 96 | 100 | 100 | 63 |
| `/seance` | 96 | 100 | 100 | 63 |
| `/a-propos` | 97 | 100 | 100 | 63 |
| `/reserver` | 100 | 100 | 100 | 50 |

Le SEO reste limité par `noindex`. `/reserver` n'a pas de meta description. Ce n'est pas l'objectif de cette reprise.

Captures pleine page, après chargement des images :

- `/opt/cursor/artifacts/maquette-home-1440.png`
- `/opt/cursor/artifacts/maquette-home-390.png`
- `/opt/cursor/artifacts/maquette-seance-1440.png`
- `/opt/cursor/artifacts/maquette-seance-390.png`
- `/opt/cursor/artifacts/maquette-propos-1440.png`
- `/opt/cursor/artifacts/maquette-propos-390.png`
- `/opt/cursor/artifacts/maquette-reserver-1440.png`
- `/opt/cursor/artifacts/maquette-reserver-390.png`

`scrollWidth` égale la largeur de la fenêtre (1440 et 390) sur ces pages. Une première lecture des captures a montré un hero de séance cadré sur la plante, une photo de réservation bloquée par la politique de sécurité (`img-src 'none'`), et des polices dont le chemin ne correspondait pas aux fichiers. Ces trois points ont été corrigés avant les captures finales.
