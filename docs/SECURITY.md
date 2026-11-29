# Sécurité

## En place sur cette branche
- Mots de passe scrypt, sel aléatoire, comparaison à temps constant.
- Sessions aléatoires de 32 octets, condensat SHA-256, durée huit heures, révocation à la déconnexion et lors d'un code de récupération.
- Cookies HttpOnly, SameSite=Strict, Secure si `COOKIE_SECURE=1`, sans Domain.
- CSRF par double soumission et contrôle d'origine sur chaque POST administrateur. `Referrer-Policy: same-origin` : avec `no-referrer`, Chrome envoie `Origin: null` et le formulaire de connexion est refusé.
- Rate limit : 5 échecs / 15 minutes, table `admin_login_limits`, verrou de ligne.
- TOTP RFC 6238 et dix codes de récupération à usage unique. Le secret TOTP et les codes encore non accusés sont chiffrés (AES-256-GCM).
- Journal `admin_audit_log` : action, métadonnées filtrées (`reason`, `method`), condensat d'adresse IP. Pas de mot de passe, de code ou de jeton.
- Page de connexion sans script, en français, avec labels et alerte. L'espace `/admin` refuse toute session non active.
- Réservation : pas de motif de consultation. Téléphone obligatoire, e-mail facultatif. Cinq tentatives publiques par quart d'heure et par adresse IP, sur la même table de limitation.
- Rôles PostgreSQL séparés. Le rôle applicatif ne modifie pas les mots de passe ni le journal, et n'écrit pas les migrations.
- `npm audit` : aucune vulnérabilité signalée avec Next.js 16.4.6 et sharp 0.35.6.
- En-têtes : `nosniff`, Referrer-Policy, CSP `default-src 'none'` sur les pages d'administration, `X-Frame-Options` via Caddy.

## Encore ouvert
- Docker et Caddy n'ont pas été exécutés ici.
- MFA non imposée par un garde de déploiement : l'enrôlement est exigé à la première connexion, mais rien n'empêche encore de publier l'application.
- Pas de sauvegarde chiffrée, pas d'exercice de restauration, pas de procédure d'incident.
- Rétention, export et suppression des données de rendez-vous : pas de données de rendez-vous dans ce lot.
- Revue humaine de sécurité non faite.
- `AUTH_SECRET`, mots de passe de rôles et SMTP réel restent à fournir hors du dépôt.
- Le compte GitHub Actions ne démarre pas (facturation). La vérification retenue est locale.
- La politique de confidentialité et les mentions légales ne sont pas rédigées : validation juridique requise.
