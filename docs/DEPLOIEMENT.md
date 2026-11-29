# Mise en préproduction

Ce document n’a pas été exécuté. Aucun serveur n’a été loué, aucun certificat demandé, aucun DNS modifié, aucun courriel réel envoyé.

## 1. Hôte

Une machine en Europe, avec Docker et Docker Compose. Les ports 80 et 443 ouverts vers Caddy seulement. PostgreSQL n’est pas publié sur l’hôte.

## 2. Secrets

Créer un `.env` à partir de `.env.example`, hors du dépôt :

- mots de passe des rôles PostgreSQL ;
- `AUTH_SECRET` d’au moins 32 caractères ;
- `SITE_ORIGIN=https://maicsteinmann.ch` et `SITE_HOST=maicsteinmann.ch` ;
- `COOKIE_SECURE=1` et `TRUST_PROXY=1` ;
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_FROM`, et `SMTP_USER` / `SMTP_PASSWORD` si le relais l’exige. Compose les transmet au worker depuis `.env` (en développement, `mailpit` et `1025` par défaut) ;
- `PRACTITIONER_EMAIL` seulement après confirmation du cabinet ;
- `BACKUP_KEY` d’au moins 16 caractères, et `BACKUP_DIR` si les copies ne doivent pas aller dans `./backups` ;
- `SITE_INDEXABLE=0` tant que la recette n’est pas acceptée, puis `1`. Compose le passe au service web. `robots.txt` et le sitemap le lisent au moment de la requête, pas au moment de l’image.

## 3. Démarrage

Depuis le dépôt, sans toucher au domaine :

```bash
docker compose -f compose.yaml -f compose.production.yaml up -d --build
```

Caddy obtient le certificat HTTPS pour `SITE_HOST` et transmet l’adresse réelle dans `X-Real-Ip`. Son contrôle de santé interroge `http://127.0.0.1:2020/healthz` dans le conteneur : ce port n’est pas publié, il ne suit pas la redirection HTTPS, et le nom du certificat n’entre pas en jeu. Mailpit n’est pas dans le profil de production. Le service `migrate` applique les SQL puis s’arrête. Le worker envoie l’outbox vers le SMTP configuré.

Aucun horaire hebdomadaire n’est prérempli. Après la première installation, les saisir dans l’administration (`/admin/horaires`), sinon la page de réservation ne propose aucun créneau.

Vérifier `https://maicsteinmann.ch/api/health` seulement après la bascule. Avant cela, contrôler l’hôte par son adresse IP ou un nom de recette, avec `SITE_INDEXABLE=0`.

## 4. Sauvegardes

Une fois par jour, avec les variables `BACKUP_KEY`, `MIGRATION_DB_*` et `POSTGRES_DB` du `.env` :

```bash
docker compose --profile ops run --rm backup
```

Le service `backup` (profil `ops`, image `postgres` avec Node) lance `scripts/backup.mjs` sur le réseau de `db`. Les fichiers `cabinet-*.dump.gpg` arrivent dans `BACKUP_DIR` (par défaut `./backups`, monté sur `/backups`). Conserver les copies hors de la machine (7 jours, 4 semaines, 6 mois). La restauration est décrite dans `docs/SAUVEGARDES.md`.

En développement, Mailpit conserve les messages dans le volume `mailpit_data`. Ce volume est inutile en production, où Mailpit ne démarre pas. On peut le retirer du Compose de développement si les messages capturés n’ont pas à survivre à un redémarrage.

## 5. Bascule DNS

Uniquement après une validation explicite :

1. baisser le TTL des enregistrements Wix plusieurs heures avant ;
2. pointer `maicsteinmann.ch` et `www` vers le nouvel hôte ;
3. laisser Caddy obtenir le certificat ;
4. les redirections 301 reprennent les chemins Wix (`/reservation`, `/questions-fréquentes`, `/blog-1`, le billet, le profil, `/remerciement`).

## 6. Retour arrière

1. remettre les enregistrements DNS vers Wix ;
2. attendre le TTL ;
3. arrêter Compose (`docker compose -f compose.yaml -f compose.production.yaml stop`) sans supprimer le volume `db_data` ;
4. le site Wix redevient celui qui répond. Les rendez-vous pris sur le nouveau site restent dans le volume et ne sont pas recopiés vers Wix.
