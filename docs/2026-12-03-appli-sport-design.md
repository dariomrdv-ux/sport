# Appli sport maison - Design

Date : 2026-12-03

## Pourquoi

L'utilisateur veut faire de la muscu chez lui, sans matos, pour etre en forme
et se muscler. Il veut une appli qui lui dit quoi faire pendant la seance,
avec un minuteur, et qui le fait progresser au fil des semaines. Il ne veut
pas creer ses seances lui-meme. Telephone : Samsung (Android).

## Buts

- Seances pretes, guidees pas a pas, avec minuteur.
- Poids du corps seulement, zero matos (une chaise max).
- Progression automatique par niveaux.
- Installee sur le Samsung comme une vraie appli, marche hors ligne.
- Interface en francais.

## Hors sujet (pas maintenant)

- Creer ses propres seances.
- Compte, connexion, synchro entre appareils.
- Suivi nutrition, poids, photos.
- Version iPhone native ou APK.

## A eviter (echec meme si ca marche)

- Appli lourde ou lente a ouvrir.
- Devoir toucher l'ecran sans arret pendant l'effort.
- Ecran qui s'eteint en pleine seance.
- Aucun emoji, nulle part.

## Approches considerees

1. **Appli web simple (HTML + JS, sans framework), installable (PWA)** - choisie.
   Rapide a faire, legere, hors ligne, s'installe depuis Chrome.
2. Appli web React - meme resultat, plus de code et d'outils. Inutile ici.
3. APK Android - installation directe, mais outils Android lourds et mises a
   jour penibles. Ecartee par l'utilisateur.
   (Swift / iPhone ecarte : l'utilisateur a un Samsung.)

## Ce que l'utilisateur a decide

- Sport maison, poids du corps.
- Guide avec minuteur.
- Seances pretes, pas de creation.
- Progression dans le temps : on commence toujours au niveau debutant,
  puis ca devient de plus en plus dur.
- 4 seances par semaine, 3 jours de repos.
- But : forme + muscle.
- Appli web installee sur le Samsung.

## Choix de Claude (a corriger si besoin)

- Seances de 20-30 min.
- Seances tout le corps, en circuit, avec un peu de cardio.
- **Niveaux** : 6 niveaux. Chaque niveau a 4 seances (A, B, C, D) qui
  tournent. Apres 8 seances finies dans un niveau (environ 2 semaines),
  l'appli propose de passer au niveau suivant. L'utilisateur peut accepter,
  rester, ou redescendre d'un niveau.
- **Semaine** : l'accueil montre "X / 4 seances cette semaine" et les jours
  de la semaine (seance faite / repos). Si une seance est deja faite
  aujourd'hui, ou si 4 sont faites cette semaine, l'accueil affiche
  "Repos" (mais laisse quand meme lancer une seance).
- Pas de poids ni de taille demandes (choix de l'utilisateur).
- Monter de niveau = plus de reps ou de temps d'effort, moins de repos,
  plus de tours, puis variantes plus dures (pompes genoux -> pompes ->
  pompes declinees, squat -> squat saute, etc.).
- **Structure d'une seance** : echauffement (~4 min) -> circuit (N tours
  d'exercices, repos entre exos et entre tours) -> retour au calme (~3 min).
- Exercices a temps (ex. 40 s) ou a reps (ex. 12 reps). A temps : minuteur
  qui descend. A reps : affiche le nombre, bouton "Fait" pour continuer.
- **Ecran de seance** : nom de l'exo en gros, consigne courte (1-2 lignes),
  gros minuteur, apercu de l'exo suivant pendant le repos, boutons
  Pause / Passer / Quitter.
- Bips sonores aux 3 dernieres secondes et a chaque changement, plus
  vibration (Android le permet). Ecran garde allume (Wake Lock).
- **Accueil** : niveau actuel, prochaine seance, bouton "Commencer",
  nombre de seances faites dans le niveau.
- **Historique** : liste des seances faites (date, nom, duree).
- Donnees stockees sur le telephone (localStorage). Rien envoye ailleurs.
- Les seances sont dans un fichier de donnees a part, facile a modifier.
- Theme sombre, gros textes, lisible a 2 m du telephone.

## Fichiers prevus

- `index.html`, `style.css`, `app.js`
- `programme.js` : niveaux, seances, exercices
- `manifest.json`, `sw.js` (hors ligne), icones

## Reste au builder

- Contenu exact des seances par niveau (dans le cadre ci-dessus).
- Design visuel precis.
- Mise en ligne : il faut un hebergeur HTTPS gratuit (GitHub Pages ou
  Netlify) pour installer l'appli depuis Chrome. Demande un compte a
  l'utilisateur, a voir au moment de la mise en ligne.
