# Journal

## Non publié

### Lot A
- Lockfile npm versionné. CI et image utilisent `npm ci`.
- Next.js 16.4.6 et sharp 0.35.6. `npm audit` ne signale plus de faille critique ou haute.
- `npm run verify` reproduit la CI en local, avec PostgreSQL 17 embarqué si besoin.

### Lot B
- Compose : web, worker squelette, PostgreSQL 17.7, migration, Caddy, Mailpit.
- Rôles de bootstrap, de migration et d'application. Secrets uniquement par l'environnement.
- L'image n'a pas été construite dans cet environnement : Docker est absent.

### Lot C
- Connexion, cookies, CSRF, rate limit, TOTP, codes de récupération, déconnexion, révocation des sessions, journal d'audit.
- Pages `/admin/connexion` et `/admin`.
- Tests d'intégration sur PostgreSQL.

### Réservation
- Créneaux calculés en Europe/Zurich, création transactionnelle, idempotence, annulation, déplacement, liste d'attente, export ICS.
- Prestation préremplie : séance de Shiatsu, 60 min, CHF 120, La Sarraz, marquée à confirmer. Téléphone obligatoire, e-mail facultatif, pas de motif.
- Confirmation à l'écran et ligne d'outbox. Le worker n'envoie rien.

### Maquette
- Tokens de la palette figée, Newsreader (romain et italique) et Source Sans 3 auto-hébergées.
- Accueil, séance, à propos, et réservation. Photographies du site actuel en WebP et AVIF. Textes à la voix du cabinet. Les points à confirmer sont dans `docs/A_VALIDER_CLIENT.md`, pas à l’écran. Pas de pages géographiques.
