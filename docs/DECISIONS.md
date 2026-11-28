# Décisions

## SQL brut
Les migrations et la contrainte d'exclusion GiST sont déjà en SQL. Drizzle n'est pas ajouté. Les requêtes passent par `pg` et des paramètres, jamais par concaténation de valeurs.

## Authentification maison
Auth.js ne couvre pas correctement le couple mot de passe scrypt et TOTP obligatoire. Le lot C s'appuie sur les primitives existantes : scrypt (N=32768, r=8, p=3) et sessions de 32 octets stockées en SHA-256, expirées au bout de huit heures.

Le secret TOTP est chiffré en AES-256-GCM avec une clé dérivée de `AUTH_SECRET` (SHA-256). L'implémentation TOTP suit le RFC 6238 (HMAC-SHA1, 6 chiffres, fenêtre d'un pas de 30 secondes) et est vérifiée contre les vecteurs du RFC. Les codes de récupération ne sont stockés qu'en SHA-256. Leur forme en clair, chiffrée, reste disponible seulement jusqu'à l'accusé de réception.

## Next.js 16.4.6 et sharp 0.35.6
Next.js 15.5.29, dernier correctif de la ligne 15, dépend encore de PostCSS 8.4.31. `npm audit` y signale une faille haute. Le correctif publié est Next.js 16.4.6, qui dépend de PostCSS 8.5.23. sharp est déclaré en dépendance directe à 0.35.6. Après installation, `npm audit` ne signale plus aucune vulnérabilité.

## ESLint 10
`eslint-config-next` 16.4.6 accepte ESLint >= 9. ESLint 9.39.x est marqué non supporté par le projet ESLint. La configuration utilise ESLint 10.16.0.

## Vérification sans Docker
`scripts/verify.mjs` utilise un PostgreSQL déjà joignable (cas de la CI) ou, à défaut, `embedded-postgres` 17.12. C'est un outil de développement, pas le PostgreSQL du Compose. Le Compose reste la cible d'exécution.

## Cookies
`COOKIE_SECURE=0` en HTTP local, `COOKIE_SECURE=1` derrière HTTPS. Les cookies sont HttpOnly, SameSite=Strict, Path=/, sans attribut Domain. Le jeton CSRF est à double soumission. Chaque POST exige aussi une origine acceptable : `Origin` égal à `SITE_ORIGIN`, ou, si Chrome envoie `Origin: null` (cas observé avec `Referrer-Policy: no-referrer`), `Sec-Fetch-Site: same-origin` ou un Referer de la même origine. Les pages d'administration annoncent `Referrer-Policy: same-origin`, qui conserve l'origine réelle sur un formulaire du même site et ne la transmet pas à un autre site.

## Rate limit
Cinq échecs par fenêtre fixe de quinze minutes, par adresse e-mail et par adresse IP (`X-Real-Ip`, uniquement si `TRUST_PROXY=1`). Caddy remplace cet en-tête par l'adresse réelle du client. Le compteur est la table `admin_login_limits`.

## Rôles PostgreSQL
`POSTGRES_USER` initialise le volume. `MIGRATION_DB_USER` applique les migrations et crée les administrateurs. `APP_DB_USER` lit et écrit les données métier, met à jour seulement les colonnes TOTP du compte, insère dans le journal, et ne peut ni changer un mot de passe, ni modifier le journal, ni écrire `schema_migrations`.

## Courriel et indexation
Le worker consomme l’outbox. Le transporteur vient des variables `SMTP_*`. Mailpit reçoit le courrier de développement. Aucune adresse de production n’est codée : `PRACTITIONER_EMAIL` reste vide tant que le client ne la confirme. `SITE_INDEXABLE` différent de 1 laisse `noindex` sur les pages, y compris dans `robots.txt`. Le sitemap et les canoniques sont prêts pour le jour où ce drapeau passe à 1.

La durée de conservation est `booking_settings.retention_days`. Vide, la purge ne supprime rien.

## Ce qui n'est pas décidé
Durée et tarif des séances, politique d'annulation, hébergeur, SMTP réel, textes juridiques, licence, photos. Aucun de ces points n'est inventé ici.
