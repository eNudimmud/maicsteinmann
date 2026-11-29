# Développement

Node.js 22. Copier `.env.example` vers `.env` et remplacer chaque valeur `replace-with-`.

## Vérifier sans Docker

```bash
npm ci
npm run verify
```

Le script lance, dans l'ordre : lint, contrôle de types, deux passages de `scripts/migrate.mjs`, tests, build. S'il ne peut pas joindre PostgreSQL avec les variables `PG*`, il démarre PostgreSQL 17 embarqué sur `127.0.0.1:54329` (utilisateur `cabinet`, base `cabinet`, mot de passe `verify-only`, réservé à cette vérification).

Les tests d'authentification et le rejet de chevauchement ne s'exécutent que lorsque `TEST_DATABASE=1`. `npm run verify` le définit. `npm test` seul les ignore si la variable est absente.

## Docker Compose

```bash
docker compose up --build
```

Services : `db` (Postgres 17.7, non publié sur l'hôte), `migrate` (une passe, puis arrêt), `web`, `worker` (outbox vers Mailpit), `caddy` (http://127.0.0.1:8080), `mailpit` (http://127.0.0.1:8025 et SMTP 1025).

La réservation locale est sur http://127.0.0.1:3000/reserver une fois les horaires saisis dans l'administration. Aucun horaire n'est prérempli.

Créer un administrateur avec le rôle de migration, le mot de passe lu sur l'entrée standard :

```bash
npm run create-admin -- admin@example.invalid
```

La première connexion enrôle le TOTP. Aucun message réel n'est envoyé : le worker parle à Mailpit sur le réseau Compose, pas à un SMTP public.

## CI

`.github/workflows/ci.yml` installe le client PostgreSQL 17 (dépôt PGDG) et GnuPG, puis appelle `npm ci` et `node scripts/verify.mjs` avec le service PostgreSQL 17. Le conteneur de service n’expose pas `pg_dump` sur le runner : sans le client 17 à `/usr/lib/postgresql/17/bin/pg_dump`, le test de restauration s’arrête tout de suite.
