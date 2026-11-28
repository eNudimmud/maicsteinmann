# Architecture
Monolithe modulaire Next.js + worker pg-boss, PostgreSQL, Caddy, volumes persistants. Docker Compose sur VPS client. SMTP configurable, sans API propriétaire. Pas de stockage de dossiers médicaux.
## Modules
Public, booking, availability, admin, auth, content, media, notifications, SEO, audit.
## Données
Service (durée, prix CHF en centimes, buffers), schedule (horaires locaux), exception, appointment (UTC, état, intervalle occupé), contact minimal, token hash, outbox, article, media, admin, audit.
## Invariants
Exclusion GiST sur ressource et tstzrange [) des rendez-vous actifs, buffers inclus. Création et déplacement atomiques. Vérifier horaires et exceptions côté serveur; sérialiser changements d'horaires et réservations pour une même ressource. Idempotence et tests concurrents. Gérer DST Europe/Zurich.
## Sécurité
Sessions sécurisées, MFA admin, rate limiting, validation serveur, jetons aléatoires à usage limité, chiffrement TLS, sauvegardes chiffrées hors serveur, journal sans données sensibles. Définir rétention et procédure d'incident avec client.
## Migration
Inventaire Wix et Cal.com autorisé; conserver URLs ou redirections 301. Import minimal des rendez-vous futurs après validation. Préproduction sans indexation. Préserver MX/TXT DNS, rollback documenté.
## Décisions ouvertes
Durées/tarifs, politique annulation, hébergeur, SMTP, droits sur photos et code, rétention. Aucun choix irréversible avant validation.
