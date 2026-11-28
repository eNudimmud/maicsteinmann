# Maquette — choix de design

Le brief ne fixait ni police, ni grille, ni échelle. Ces choix sont donc les nôtres, à valider. La palette, elle, est figée.

## Palette

Ivoire `#F5F1E8`, Sable `#D8C9B4`, Sauge `#78836B`, Forêt `#354638`, Encre `#252923`.

Sauge sur ivoire est à 3,5:1 : elle n’est pas utilisée pour le texte. Sable sur Forêt est à 6,2:1, Sable sur Encre à 9,1:1, Encre sur Ivoire à 13,1:1, Ivoire sur Forêt à 8,9:1. Le texte courant est Encre sur Ivoire. Les mentions « à valider » sont en Forêt.

## Polices

Auto-hébergées, SIL Open Font License, aucun appel à un CDN.

- Newsreader (Production Type, 2020), graisse 400, romain et italique, pour les titres et les citations.
- Source Sans 3 (Adobe), graisses 400 et 600, pour le texte, la navigation et les boutons.

Fichiers dans `public/fonts/`, avec les licences.

## Grille et espacements

Mobile d'abord. Contenu plafonné à 76 rem. Une colonne, puis une composition à deux colonnes à partir de 64 rem. Les cibles tactiles font au moins 44 px. Les apparitions sont une translation courte, coupée si `prefers-reduced-motion: reduce`.

## Pages

Accueil, séance, à propos, et `/reserver` restylé sans changer les champs, les jetons, ni les transactions. Pas de pages pour Cossonay ni Morges.

Les photos viennent du site actuel. La liste et les URL d’origine sont dans `docs/PHOTOS.md`. Le hero est une photo plein cadre et un bloc de titre asymétrique. Les sections alternent portrait, citation, filets numérotés, et une image en bord à bord.

## Adresse

La page d’accueil du site actuel indique En Condémine 17. La foire aux questions indique En Condémine 13. Les deux sont affichées, à confirmer. Le moteur de réservation n’est pas modifié : le libellé technique reste le 17.
