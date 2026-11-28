# Roadmap
- [x] Initialiser documentation et règles.
- [ ] Lot 01: scaffold Next.js, lockfile, Docker, PostgreSQL, migrations, CI, auth.
- [ ] Lot 02: inventaire URL/contenus, design mobile-first, pages publiques, accessibilité.
- [ ] Lot 03: prestations, horaires, exceptions, agenda, réservation, annulation, déplacement, tests de concurrence et DST.
- [ ] Lot 04: administration, CMS, médias, contacts minimisés.
- [ ] Lot 05: outbox transactionnelle, worker, SMTP, rappels, retries et déduplication.
- [ ] Lot 06: SEO local, sitemap, redirections, audit sécurité, LPD, sauvegardes et restauration.
- [ ] Lot 07: préproduction, recette client, migration DNS, transfert des comptes.
## Gates
Aucun déploiement production avant validation client, tests E2E, restauration vérifiée et revue de sécurité. Tarifs/durées à confirmer.

## Lot 01 — suivi détaillé
- [x] Scaffold applicatif, Docker, Caddy, schéma SQL initial.
- [x] Runner de migrations et CI configurés.
- [x] Primitives auth locale, création admin, stockage sessions, tests écrits.
- [ ] Vérifier installation, lockfile, compilation et résultats CI.
- [ ] Login/logout, cookies, CSRF, rate limiting effectif, MFA, tests auth.
- [ ] Rôles PostgreSQL minimaux et validation du déploiement.
Les cases cochées signifient code enregistré, pas tests réussis. Aucun déploiement effectué. Auth.js remplacé provisoirement par primitives locales; décision à revoir avant exposition publique.
