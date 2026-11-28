# Roadmap

Les cases cochées de cette branche correspondent à des commandes réellement exécutées. Le détail et la sortie sont dans `docs/TEST_REPORT.md`.

## Branche `build/v1-complete`
- [x] Lot A — lockfile, `npm ci`, Next.js 16.4.6, sharp 0.35.6, `npm audit` sans alerte critique ni haute, script `npm run verify` (lint, types, migrations, tests PostgreSQL, build).
- [ ] Lot B — Compose écrit : web, worker squelette, PostgreSQL 17.7, Caddy, Mailpit, healthchecks, rôles de migration et d'application, `.env.example`. L'image et la réponse de `/api/health` via Caddy ne sont pas prouvées : Docker n'est pas installé dans l'environnement d'exécution.
- [x] Lot C — connexion administrateur, cookies, CSRF, rate limit, TOTP, codes de récupération, déconnexion, révocation, journal d'audit.
- [x] Lot réservation — prestations, horaires, exceptions, créneaux Europe/Zurich, création, annulation, déplacement, idempotence, jeton haché, liste d'attente, ICS. Concurrence : 8 demandes, 1 gagnante. Changements d'heure de mars et d'octobre 2026. Parcours public et admin minimal.
- [x] Maquette — design éditorial, photos du site actuel, accueil, séance, à propos, parcours `/reserver` restylé. Les autres pages publiques ne sont pas faites.

## Lots suivants
- [ ] Reste du site public, après validation de la maquette.
- [ ] Administration métier, agenda, CMS.
- [ ] Outbox, worker pg-boss, SMTP via Mailpit, rappels, retries.
- [ ] SEO, redirections Wix, LPD, sauvegardes et restauration testée.
- [ ] Préproduction, recette, migration DNS uniquement après validation explicite.

## Gates
Aucun déploiement, aucun DNS, aucun e-mail réel. Tarifs, durées et allégations restent non inventés. Licence non choisie.

## Limite connue
Les GitHub Actions échouent avant de démarrer à cause de la facturation du compte. Le workflow est aligné sur `scripts/verify.mjs`, mais aucune exécution distante n'a réussi.
