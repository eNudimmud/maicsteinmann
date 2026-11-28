# Architecture

Monolithe Next.js, worker séparé encore réduit à un contrôle de santé, PostgreSQL, Caddy. Docker Compose est décrit pour un VPS du client. SMTP sera configurable ; Mailpit sert uniquement au développement. Pas de dossier médical.

## Modules présents
Santé (`/api/health`), authentification administrateur, réservation (créneaux, prise, annulation, déplacement, liste d'attente, ICS), migrations SQL, worker squelette. Le site public, le CMS et l'envoi des notifications ne sont pas implémentés. L'outbox est remplie et n'est pas vidée.

## Données
Le schéma de réservation (services, ressources, horaires, rendez-vous avec exclusion GiST, jetons, outbox) est migré mais aucune écriture applicative ne l'utilise encore. L'authentification ajoute le secret TOTP, les codes de récupération, l'état de session et le journal d'audit.

## Invariants
Exclusion GiST sur les rendez-vous non annulés, buffers inclus dans `occupied`. Sessions et jetons stockés par condensat. Le rôle applicatif n'est pas propriétaire du schéma.

## Sécurité
Voir `docs/SECURITY.md`. Décisions : SQL brut, authentification locale, pas Drizzle, pas Auth.js. Détail dans `docs/DECISIONS.md`.

## Décisions encore ouvertes
Durées et tarifs, politique d'annulation, hébergeur, SMTP de production, droits sur les photos et le code, rétention, textes juridiques. Aucun choix de production dans cette branche.
