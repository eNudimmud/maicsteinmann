# Déploiement

Aucun déploiement n'a été fait. Aucun DNS n'a été modifié.

Le fichier `compose.yaml` décrit l'exécution locale : PostgreSQL non publié, migration au démarrage, application, worker, Caddy sur le port hôte 8080, Mailpit. `compose.production.yaml` ne fait que publier 80/443, forcer `COOKIE_SECURE=1` et retirer Mailpit du démarrage par défaut.

Avant toute mise en ligne il faut : un hôte avec Docker, des secrets hors dépôt, un `AUTH_SECRET` d'au moins 32 caractères, un certificat via Caddy, un SMTP de test puis de production, une sauvegarde restaurée au moins une fois, et une validation explicite. Le domaine maicsteinmann.ch ne doit pas être basculé depuis cette branche.
