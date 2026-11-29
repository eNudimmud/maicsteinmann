# Roadmap

Les cases cochées de cette branche correspondent à des commandes réellement exécutées. Le détail et la sortie sont dans `docs/TEST_REPORT.md`.

## Branche `build/v1-complete`
- [x] Lot A — lockfile, `npm ci`, Next.js 16.4.6, sharp 0.35.6, `npm audit` sans alerte critique ni haute, script `npm run verify` (lint, types, migrations, tests PostgreSQL, build).
- [ ] Lot B — Compose écrit : web, worker squelette, PostgreSQL 17.7, Caddy, Mailpit, healthchecks, rôles de migration et d'application, `.env.example`. L'image et la réponse de `/api/health` via Caddy ne sont pas prouvées : Docker n'est pas installé dans l'environnement d'exécution.
- [x] Lot C — connexion administrateur, cookies, CSRF, rate limit, TOTP, codes de récupération, déconnexion, révocation, journal d'audit.
- [x] Lot réservation — prestations, horaires, exceptions, créneaux Europe/Zurich, création, annulation, déplacement, idempotence, jeton haché, liste d'attente, ICS. Concurrence : 8 demandes, 1 gagnante. Changements d'heure de mars et d'octobre 2026. Parcours public et admin minimal.
- [x] Maquette — accueil, séance, à propos, questions, contact, mentions, confidentialité, journal, `/reserver`. Le hero reprend la phrase du site actuel.

## Lots suivants
- [ ] Reste du site public, après validation de la maquette.
- [ ] Administration métier, agenda, CMS.
- [x] Outbox — Nodemailer, SMTP configurable, Mailpit en développement, confirmation avec ICS, annulation, rappel 24 h, liste d’attente, notification au praticien, retry. Pas d’envoi réel.
- [x] SEO — métadonnées, Open Graph, sitemap, robots, canonique, JSON-LD sans horaires inventés, redirections 301 du site Wix.
- [x] Protection des données — pas de traceur, purge selon `retention_days` (vide par défaut), page de confidentialité alignée.
- [x] Contenu — pages, FAQ, journal et réglages du cabinet en SQL, édition admin (navigation, cartes, aperçu, toast), audit, CSRF, repli sur les textes actuels.
- [x] Sauvegardes — `pg_dump` chiffré, rotation 7 jours / 4 semaines / 6 mois, restauration essayée dans une base vide.
- [x] Préprod — `docs/DEPLOIEMENT.md` décrit Compose, Caddy, HTTPS, le service `backup`, la bascule DNS et le retour arrière. La santé de Caddy passe par un HTTP interne. La stack a été prouvée sur une autre machine ; elle n’a pas été relancée ici.
- [ ] SEO, redirections Wix, LPD, sauvegardes et restauration testée.
- [ ] Préproduction, recette, migration DNS uniquement après validation explicite.

## Gates
Aucun déploiement, aucun DNS, aucun e-mail réel. Tarifs, durées et allégations restent non inventés. Licence non choisie.

## Limite connue
Les GitHub Actions échouent avant de démarrer à cause de la facturation du compte. Le workflow est aligné sur `scripts/verify.mjs`, mais aucune exécution distante n'a réussi.
