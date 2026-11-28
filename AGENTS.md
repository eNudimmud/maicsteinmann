# Instructions impératives
- Application autonome, aucun SaaS métier, aucune dépendance Wix/Cal.com.
- Ne jamais modifier DNS ou production sans validation explicite.
- Next.js TypeScript, PostgreSQL, Docker Compose; Europe/Zurich, CHF, français.
- Réservation: calcul serveur, exclusion PostgreSQL des intervalles occupés, transactions, idempotence, jetons d'annulation hachés et expirables.
- Authentification locale, contrôle serveur des droits, MFA administrateur avant production, protection CSRF et limitation de débit.
- Minimiser les données personnelles; aucun dossier médical dans le MVP. Aucun secret ni donnée réelle dans Git.
- Préserver les contenus et photos autorisés; ne pas inventer qualifications, tarifs ou allégations thérapeutiques.
- Tester chaque changement; documenter migrations, restauration, décisions et limites. Ne jamais déclarer un test exécuté sans preuve.
- Mettre à jour ROADMAP.md à chaque lot. Pas de licence avant accord client.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
