# Le Guéridon AR

Cinq jeux de bistrot, les échecs, les dames, le quatre à la suite, la chicane et Le Mot juste, posés sur ta table en réalité augmentée (Meta Quest), ou à jouer sur téléphone et ordinateur.

**Jouer : https://adriencphoto-commits.github.io/echecs/**

- Seul contre Marcel, Gégé, Mado ou Nino, sur quatre niveaux
- En direct à deux, avec un code de six chiffres et la voix
- À deux sur le même écran, téléphone à plat ou vue qui tourne
- Chacun son tour sur téléphone, 24 h ou 3 jours par coup : toute la partie tient dans un lien envoyé par message, sans serveur (`source/loin.js`)
- Dames aux règles françaises : 100 cases, prise obligatoire, la plus grosse rafle d'abord, dames volantes
- Chicane : plateau de 9 cases sur 9, un pion et dix barrières chacun, le premier au bord d'en face gagne
- Pièces, pions et jetons classiques, ou animaux

## Fichiers

- `index.html` : le jeu complet, en une seule page (c'est elle qui est en ligne)
- L'installation sur l'écran d'accueil passe par l'appli Ludaro (dépôt `ludaro`)
- `version.json` : numéro de version, pour proposer la mise à jour aux joueurs
- `source/` : le code d'origine, rangé par parties
- `construire.py` : fabrique `index.html` et `version.json` à partir de `source/` (`python3 construire.py`)

Polices Abril Fatface et Jost sous licence SIL OFL (textes dans `source/polices/`). Moteur 3D Babylon.js et liaison PeerJS chargés depuis jsDelivr.

Sons du dossier `sons/` (cris des animaux) créés avec ElevenLabs (elevenlabs.io), offre gratuite, usage non commercial.

## Interface commune

Les menus suivent la même feuille de style dans tous les jeux Ludaro (source/interface.css). L'original est dans le dépôt `ludaro`, `commun/interface.css`. Ici, on ne règle que les couleurs, avec les variables `--ui-*`.

## Espagnol

Les sources restent en français. `langue.json` donne l'espagnol de chaque texte et `langue.py` fabrique la page bilingue (mode d'emploi en tête du fichier). `construire.py` s'en charge.

## Le Mot juste

[Jouer en français](https://adriencphoto-commits.github.io/echecs/mot/) sur écran ou en réalité mixte. Les sources de cette table sont dans `source/mot/`. La commande `python3 construire.py` assemble aussi la page avec le réseau, la voix, les polices et le style du Guéridon. Le dictionnaire est chargé depuis jsDelivr à l’ouverture.

Six lettres sur une grille de 11 × 11. Chaque mot supplémentaire formé dans un coup rapporte cinq points. Mado joue seule contre toi. À deux, choisissez le même écran, une table en direct ou un lien à échanger après chaque tour. Gardez les liens différés entre vous, ils contiennent le tirage complet. Le bouton AR apparaît sur casque après le choix du mode. Vise la lettre puis sa case, règle la hauteur au joystick. B ou Y ouvre le menu.
