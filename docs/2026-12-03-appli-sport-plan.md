# Appli sport maison - Plan

**But :** appli web installable (PWA) qui guide des seances poids du corps
avec minuteur, 4 seances/semaine, 6 niveaux qui montent.

**Archi :** HTML + CSS + JS (modules ES), sans framework, sans build.
Logique pure separee de l'affichage pour pouvoir la tester.
Pas de Node sur la machine : tests dans le navigateur (`tests.html`).

**Design :** `docs/2026-12-03-appli-sport-design.md`

## Contraintes

- Zero emoji. Interface en francais.
- Donnees en localStorage uniquement.
- Marche hors ligne apres la premiere visite.

## Points a surveiller

- Changement de semaine (lundi = debut de semaine, heure locale).
- Quitter une seance au milieu : ne compte pas comme faite.
- Appli fermee puis rouverte : niveau et historique gardes.
- Telephone en veille : Wake Lock refuse -> l'appli marche quand meme.
- Son bloque avant un toucher : on cree l'audio au clic "Commencer".

## Fichiers

- `programme.js` : `NIVEAUX` (6 niveaux x 4 seances), `EXOS` (nom, consigne).
- `logique.js` : fonctions pures
  - `etapesSeance(seance) -> Etape[]` ; Etape = `{type:'echauffement'|'exo'|'repos'|'calme', exo, duree?, reps?, tour?, toursTotal?}`
  - `debutSemaine(date) -> Date` (lundi 00:00)
  - `statsSemaine(historique, maintenant) -> {faites, jours:[bool x7], faiteAujourdhui}`
  - `prochaineSeance(etat) -> {niveau, index}`
  - `peutMonter(etat) -> bool` (8 seances faites dans le niveau, niveau < 6)
  - `finirSeance(etat, date, dureeSec) -> etat` ; `changerNiveau(etat, delta) -> etat`
- `stockage.js` : `charger() -> etat`, `sauver(etat)`
- `app.js` : ecrans accueil / seance / historique, minuteur, bips, vibration, wake lock.
- `index.html`, `style.css`, `manifest.json`, `sw.js`, `icone.svg`, icones PNG.
- `tests.html` + `tests.js` : tests de `logique.js`.

## Taches

1. `logique.js` + `tests.js` (tests d'abord, puis code, tous verts).
2. `programme.js` : 6 niveaux, 4 seances chacun, progression douce.
3. Ecrans + minuteur dans `app.js`, `index.html`, `style.css`.
4. PWA : manifest, service worker, icones.
5. Essai complet dans le navigateur (format telephone).
