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
- Confirmation à l'écran et ligne d'outbox. Le worker envoie ensuite via SMTP (Mailpit en développement), sans courriel réel.
- SEO technique : Open Graph, sitemap, robots, canonique, JSON-LD, redirections 301 du site Wix.
- Purge des rendez-vous passés lorsque `retention_days` est fixé.
- Dates des courriels, de l’agenda et des pages de gestion en toutes lettres, heure de Zurich.
- Admin de contenu (pages, FAQ, journal, réglages) et sauvegarde chiffrée avec restauration essayée.
- Interface d'administration : navigation latérale, une carte par section, labels au-dessus des champs, aperçu et lien vers le site, enregistrement collant, toast. Connexion dans la même palette.
- Finition admin : zone utile élargie, aperçu à droite sur les pages et le journal, champs unifiés, annulation en deux temps, barre mobile de 64 px, réservations groupées par jour.
- Compose : santé web sur toutes les interfaces, modules du worker, `DELETE` sur les codes de récupération, redirections 301 encodées, service `backup` (profil `ops`), SMTP et `SITE_INDEXABLE` lus depuis `.env`, robots et sitemap au runtime, volume Mailpit.
- Santé de Caddy sur `127.0.0.1:2020`, en HTTP interne, pour ne plus échouer sur le certificat HTTPS.
- Accueil : titre du site actuel, sans le chapô du futon. Menu mobile sans JavaScript. Liens d’accueil compatibles avec `BASE_PATH`.
- Accueil mobile : la barre « Réserver » n’apparaît qu’après le hero. Le surtitre tient sur une ligne, le bas du hero est plus lisible.
- CI : le runner installe le client PostgreSQL 17 avant les tests, pour que la restauration trouve `pg_dump`.

### Maquette
- Tokens de la palette figée, Newsreader (romain et italique) et Source Sans 3 auto-hébergées.
- Accueil, séance, à propos, questions, contact, mentions, confidentialité, journal, et réservation. Photographies du site actuel. Les points à confirmer sont dans `docs/A_VALIDER_CLIENT.md`. Pas de pages géographiques.
