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
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, et `SMTP_USER` / `SMTP_PASSWORD` si le relais l’exige ;
- `PRACTITIONER_EMAIL` seulement après confirmation du cabinet ;
- `BACKUP_KEY` d’au moins 16 caractères ;
- `SITE_INDEXABLE=0` tant que la recette n’est pas acceptée, puis `1`.

## 3. Démarrage

Depuis le dépôt, sans toucher au domaine :

```bash
docker compose -f compose.yaml -f compose.production.yaml up -d --build
```

Caddy obtient le certificat HTTPS pour `SITE_HOST` et transmet l’adresse réelle dans `X-Real-Ip`. Mailpit n’est pas dans le profil de production. Le service `migrate` applique les SQL puis s’arrête. Le worker envoie l’outbox vers le SMTP configuré.

Vérifier `https://maicsteinmann.ch/api/health` seulement après la bascule. Avant cela, contrôler l’hôte par son adresse IP ou un nom de recette, avec `SITE_INDEXABLE=0`.

## 4. Sauvegardes

Une fois par jour, sur l’hôte :

```bash
BACKUP_DIR=/var/backups/cabinet BACKUP_KEY=… PGDATABASE=cabinet PGHOST=127.0.0.1 PGUSER=… PGPASSWORD=… node scripts/backup.mjs
```

PostgreSQL du Compose n’écoute pas sur l’hôte. Le plus simple est d’exécuter la commande dans un conteneur du même réseau, ou d’ouvrir un `docker compose exec` vers `db` pour `pg_dump`, puis de chiffrer le fichier comme le script. Conserver les copies hors de la machine (7 jours, 4 semaines, 6 mois). La restauration est décrite dans `docs/SAUVEGARDES.md` et a été essayée sur une base vide de test, pas sur un serveur réel.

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
