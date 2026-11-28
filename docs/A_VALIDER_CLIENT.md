# À valider avec le client

Ces points ne figurent pas sur le site public. Ils viennent du site Wix actuel et demandent une confirmation avant d’être affirmés, ou un choix quand deux versions coexistent.

## Adresse

- Page d’accueil du site actuel : En Condémine 17, 1315 La Sarraz.
- Foire aux questions du site actuel : « En condémine 13, à l'ancienne filature ».
- Le site public n’affiche que le 17, y compris le pied de page et la réservation. Le libellé technique en base reste aussi le 17.

## Titres et remboursement

- « Thérapeute diplômé Iokai Shiatsu Suisse » et « Agréé RME » sont repris tels quels.
- Le site actuel annonce un remboursement par la majorité des assurances complémentaires (LCA), un justificatif, et la responsabilité du client si l’assurance ne suit pas. Le site public dit seulement qu’un justificatif peut être remis et que le contrat doit être vérifié.

## Allégations de santé non reprises à l’écran

Le site actuel promet ou décrit notamment :

- libération des douleurs et des tensions, troubles digestifs, sommeil, stress, anxiété ;
- médecine traditionnelle chinoise, énergie, méridiens, Qi ;
- « diagnostic oriental (Shin) » ;
- « traitement de la nuque, alignement des vertèbres cervicales » ;
- amélioration nette en moyenne après 3 séances, et des changements parfois dès la première ;
- renforcement immunitaire et prévention des rhumes dans le billet du 13 janvier 2025.

Le site public décrit le geste (pressions, mobilisations, étirements, habillé, futon) sans annoncer de résultat. Le nombre de séances est laissé ouvert.

## Délai d’annulation

La règle publiée est 24 heures ouvrables, sinon la séance est facturée. Le moteur de réservation n’applique pas encore ce délai : `min_lead_minutes` reste un réglage technique, à 0 par défaut.

## Textes du site actuel non publiés ici

- Billet du 13 janvier 2025 : le titre complet parle de « santé » ; le corps promet des effets (douleurs, stress, immunité, grossesse, seniors, enfants, dépression). Seule la partie descriptive est sur le journal : pression des doigts, cabinet à La Sarraz, écoute, futon, une heure, école Iokaï, Masunaga, RME.
- Le même billet indique une séance de 60 à 75 minutes et « plus de 1 000 heures » de formation. Le cabinet publie une heure. Ces deux chiffres ne sont pas repris.
- Le billet cite Morges, Lausanne, Yverdon et Cossonay. Pas de pages pour ces lieux.
- La foire aux questions annonce en moyenne trois séances pour une nette amélioration. La page Questions dit seulement que le nombre varie.
- La foire aux questions cite aussi WhatsApp pour annuler. Le site public indique téléphone, SMS ou e-mail.
- Mentions légales : forme juridique, numéro IDE, hébergeur et responsable de publication ne figurent pas sur le site actuel.
- Confidentialité : durées de conservation et bases légales ne sont pas rédigées. La page décrit seulement ce que le formulaire demande vraiment.

## Photos non utilisées

Le logo jaune, les guillemets graphiques, et l’image de théière du blog (aspect de banque d’images) ne sont pas affichés. Détail dans `docs/PHOTOS.md`.

## Conservation et courriel du praticien

- `retention_days` est vide : aucun rendez-vous n’est effacé tant que le cabinet n’a pas fixé un nombre de jours dans l’administration, page Horaires.
- `PRACTITIONER_EMAIL` est vide dans l’exemple d’environnement. L’adresse publique du site est maicsito@gmail.com ; elle n’est pas utilisée comme destinataire SMTP tant qu’elle n’est pas confirmée.
- Les horaires d’ouverture ne sont pas publiés. Le JSON-LD ne contient donc pas d’horaires.
- L’indexation reste coupée (`SITE_INDEXABLE` différent de 1) tant que le site n’est pas en production.
- Le délai d’annulation affiché est un texte éditable. Le moteur de créneaux continue d’utiliser `min_lead_minutes`, qui n’est pas encore la même règle.
- Le tarif et la durée édités dans Contenu mettent à jour la prestation préremplie. Le chapô de la page La séance reste un texte, à ajuster à part s’il cite encore 60 minutes ou 120 francs.

## Redirections depuis le site actuel

Relevé le 28 novembre 2026, Chrome headless, sitemap Wix et liens du menu.

- `/reservation` vers `/reserver`
- `/questions-fréquentes` vers `/questions`
- `/blog-1` et `/blog-1/tags/…` vers `/blog`
- le seul billet, `/post/le-shiatsu-à-la-sarraz-…` vers `/blog/le-shiatsu-a-la-sarraz`
- `/profile/maicsito/profile` vers `/a-propos` (profil Wix, pas une page distincte)
- `/remerciement` est dans le sitemap et a répondu 500 ce jour-là. La redirection va vers `/reserver`.
