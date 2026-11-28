# Maïc Steinmann — Cabinet

Application autonome pour maicsteinmann.ch : site public, réservation native, agenda, administration et CMS. Aucun SaaS métier (Wix, Cal.com, Google Calendar exclus).

## Architecture cible
Next.js / TypeScript, PostgreSQL, Drizzle, Auth.js, pg-boss, SMTP, Docker Compose, Caddy. Hébergement portable sous contrôle du client. Fuseau Europe/Zurich.

## Roadmap
1. Socle reproductible et CI.
2. Site public et migration des contenus autorisés.
3. Réservation transactionnelle et agenda.
4. Administration et CMS.
5. Notifications et automatisations.
6. SEO local, sécurité, conformité LPD et tests.
7. Préproduction, migration DNS réversible, transfert client.

## État
Initialisation documentaire uniquement. Aucun service de production modifié. Voir AGENTS.md et docs/ARCHITECTURE.md lorsqu'ils seront ajoutés.

## Propriété
Dépôt privé. Licence à convenir avec le client. Ne jamais committer secrets, données patients ou sauvegardes.
