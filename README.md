# Maïc Steinmann — Cabinet

Application autonome pour maicsteinmann.ch. Le site public, la réservation et le CMS ne sont pas encore livrés. Aucun SaaS métier (Wix, Cal.com, Google Calendar).

## Stack réellement installée

Next.js 16, React 19, TypeScript strict, PostgreSQL 17, SQL brut (sans Drizzle), authentification locale (sans Auth.js), Docker Compose, Caddy, Mailpit. Le worker est un squelette : il ne traite pas encore de tâches et n'envoie pas de courriel. Fuseau prévu pour la suite : Europe/Zurich. Monnaie : CHF. Interface : français.

Les mots de passe administrateur sont dérivés avec scrypt. Les sessions et les codes de récupération sont stockés sous forme de condensats SHA-256. Le secret TOTP est chiffré avec AES-256-GCM.

## Vérification locale

Node.js 22. PostgreSQL n'a pas besoin d'être installé : `npm run verify` démarre PostgreSQL 17 embarqué s'il ne trouve pas de serveur déjà joignable.

```bash
npm ci
npm run verify
```

La commande enchaîne le lint, le contrôle de types, deux passages de migration, les tests (y compris l'authentification sur PostgreSQL) et le build de production. C'est la même séquence que GitHub Actions. Les Actions du dépôt ne démarrent pas tant que la facturation du compte GitHub n'est pas rétablie ; le script local est la preuve utilisée en attendant.

Les tests qui touchent la base sont ignorés sans `TEST_DATABASE=1`. `npm run verify` positionne cette variable.

## Docker

```bash
cp .env.example .env
# Remplacer chaque secret replace-with- par une valeur aléatoire d'au moins 32 caractères.
docker compose up --build
```

- Application directe : http://127.0.0.1:3000/api/health
- Via Caddy : http://127.0.0.1:8080/api/health
- Courriel de développement (Mailpit, aucun envoi réel) : http://127.0.0.1:8025
- Connexion administrateur : http://127.0.0.1:8080/admin/connexion

`POSTGRES_USER` est le superutilisateur de bootstrap, utilisé seulement à l'initialisation du volume. Les migrations utilisent `MIGRATION_DB_USER`. L'application et le worker utilisent `APP_DB_USER`, sans droit de schéma ni d'écriture sur `schema_migrations`, `password_hash` ou le journal d'audit (insertion seule).

Créer le premier administrateur avec le rôle de migration, après les migrations :

```bash
printf '%s' 'un-mot-de-passe-long' | docker compose exec -T \
  -e PGUSER -e PGPASSWORD \
  migrate node scripts/create-admin.mjs admin@example.invalid
```

En local, hors Docker, exporter `PGUSER` / `PGPASSWORD` du rôle de migration puis `npm run create-admin -- admin@example.invalid`. La première connexion demande l'enrôlement TOTP et des codes de récupération.

`compose.production.yaml` publie les ports 80 et 443 et active `COOKIE_SECURE=1`. Il ne doit pas être utilisé contre le domaine réel sans validation explicite. Aucun DNS n'est modifié par ce dépôt.

## Propriété

Dépôt privé. Licence à convenir avec le client. Ne jamais committer de secrets, de données patients ou de sauvegardes.
