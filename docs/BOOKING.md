# Réservation

Le calcul des créneaux est fait sur le serveur, en heure de Zurich, puis stocké en UTC. Une heure locale inexistante (fin mars) ou ambiguë (fin octobre) n'est pas proposée.

Une réservation verrouille la ressource, revérifie le créneau, puis insère le rendez-vous. La contrainte d'exclusion GiST refuse un chevauchement. La même clé d'idempotence renvoie la réservation déjà créée. Le lien de gestion contient un jeton de 32 octets ; seul son condensat SHA-256 est stocké, plus une copie chiffrée pour rejouer la confirmation. Il expire sept jours après la fin de la séance.

Le téléphone et le nom sont obligatoires. L'e-mail est facultatif tant que le réglage « e-mail obligatoire » n'est pas coché. Il n'y a pas de motif de consultation.

La prestation préremplie est une séance de Shiatsu de 60 minutes à CHF 120, au cabinet (En Condémine 17, 1315 La Sarraz). Elle est marquée « durée et tarif à confirmer par le client » et se modifie dans `/admin/prestations`. Aucun horaire n'est prérempli : sans horaire, aucun créneau n'est proposé.

Chaque création, annulation ou déplacement ajoute une ligne dans `notification_outbox`. Le worker ne la traite pas et n'envoie pas de courriel. Mailpit est présent dans le Compose pour un usage ultérieur.

L'administration protégée permet de modifier les prestations, les horaires, les vacances, les pauses, les fermetures, le délai minimal et l'horizon, puis de voir et d'annuler les rendez-vous. Le délai et l'horizon livrés (0 minute, 90 jours) sont des valeurs techniques, pas une règle du cabinet.
