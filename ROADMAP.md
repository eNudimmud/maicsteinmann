# Roadmap

Les cases cochées de cette branche correspondent à des commandes réellement exécutées. Le détail et la sortie sont dans `docs/TEST_REPORT.md`.

## Branche `build/v1-complete`
- [x] Lot A — lockfile, `npm ci`, Next.js 16.4.6, sharp 0.35.6, `npm audit` sans alerte critique ni haute, script `npm run verify` (lint, types, migrations, tests PostgreSQL, build).
- [ ] Lot B — Compose écrit : web, worker squelette, PostgreSQL 17.7, Caddy, Mailpit, healthchecks, rôles de migration et d'application, `.env.example`. L'image et la réponse de `/api/health` via Caddy ne sont pas prouvées : Docker n'est pas installé dans l'environnement d'exécution.
- [x] Lot C — connexion administrateur, cookies HttpOnly / SameSite=Strict / Secure selon `COOKIE_SECURE`, CSRF, rate limit sur `admin_login_limits`, TOTP, codes de récupération, déconnexion, révocation, journal d'audit, page de connexion et page `/admin` vide. Tests d'intégration sur PostgreSQL 17.
- [ ] Lot réservation — prochain. Ne pas le commencer dans cette branche.

## Lots suivants
- [ ] Prestations, horaires, exceptions, calcul serveur Europe/Zurich, création, annulation, déplacement, idempotence, jetons hachés, liste d'attente, export ICS. Preuve attendue : concurrence et changements d'heure.
- [ ] Site public, design system, pages, accessibilité.
- [ ] Administration métier, agenda, CMS.
- [ ] Outbox, worker pg-boss, SMTP via Mailpit, rappels, retries.
- [ ] SEO, redirections Wix, LPD, sauvegardes et restauration testée.
- [ ] Préproduction, recette, migration DNS uniquement après validation explicite.

## Gates
Aucun déploiement, aucun DNS, aucun e-mail réel. Tarifs, durées et allégations restent non inventés. Licence non choisie.

## Limite connue
Les GitHub Actions échouent avant de démarrer à cause de la facturation du compte. Le workflow est aligné sur `scripts/verify.mjs`, mais aucune exécution distante n'a réussi.
