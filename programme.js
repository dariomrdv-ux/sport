// Programme : exercices, niveaux, seances.
//
// Principes (sources dans l'ecran "Le programme" de l'appli) :
// - Decoupage haut / bas sur 4 seances : chaque groupe musculaire travaille 2 fois
//   par semaine (OMS 2020, ACSM 2026), et deux seances qui se suivent ne touchent
//   jamais les memes muscles.
// - Chaque seance est differente : A met l'accent sur pousser, C sur tirer,
//   B sur la force des jambes, D sur les fessiers, les mollets et le cardio.
// - Equilibre pousser / tirer : autant de travail pour le dos que pour les pectoraux.
// - Surcharge progressive : 6 niveaux et ajustement selon le ressenti.
// - Repos de 60 s entre exercices, 90 s entre tours (Singer 2024).
// - Semaine allegee toutes les 6 semaines d'entrainement (Bell 2023).

// Groupes musculaires suivis. Le test "tous les muscles" verifie qu'aucun n'est oublie.
export const MUSCLES = ['pectoraux', 'epaules', 'triceps', 'quadriceps', 'fessiers', 'ischios', 'mollets',
  'dos', 'biceps', 'lombaires', 'abdos', 'obliques', 'cardio'];

export const NOMS_MUSCLES = {
  pectoraux: 'pectoraux', epaules: 'épaules', triceps: 'triceps', quadriceps: 'quadriceps', fessiers: 'fessiers',
  ischios: 'ischios', mollets: 'mollets', dos: 'dos', biceps: 'biceps', lombaires: 'lombaires',
  abdos: 'abdos', obliques: 'obliques', cardio: 'cardio',
};

const M = (...m) => m;

export const EXOS = {
  // Echauffement / cardio
  'rotations-bras':    { nom: 'Rotations des bras', consigne: 'Grands cercles avec les bras, vers l\'avant puis vers l\'arrière.', muscles: M('epaules') },
  'rotations-hanches': { nom: 'Rotations des hanches', consigne: 'Mains sur les hanches, grands cercles dans un sens puis dans l\'autre.', muscles: M('fessiers') },
  'marche-genoux':     { nom: 'Marche genoux hauts', consigne: 'Marche sur place en montant les genoux à hauteur de hanche.', muscles: M('cardio') },
  'montees-genoux':    { nom: 'Montées de genoux', consigne: 'Cours sur place en montant les genoux vite. Bras actifs.', muscles: M('cardio') },
  'jumping-doux':      { nom: 'Pas chassés bras en l\'air', consigne: 'Un pas sur le côté, bras qui montent. Sans sauter.', muscles: M('cardio') },
  'jumping':           { nom: 'Jumping jacks', consigne: 'Saute jambes écartées, bras en l\'air, puis reviens.', muscles: M('cardio') },
  'patineur':          { nom: 'Patineur', consigne: 'Saute d\'une jambe sur l\'autre sur le côté, buste penché.', muscles: M('cardio', 'fessiers') },
  'mountain-climbers': { nom: 'Mountain climbers', consigne: 'En planche bras tendus, ramène les genoux vers la poitrine en alternant. Bassin bas.', muscles: M('abdos', 'cardio') },
  'burpees-sans-saut': { nom: 'Burpees sans saut', consigne: 'Mains au sol, recule les pieds un par un, reviens, relève-toi.', muscles: M('cardio', 'abdos') },
  'burpees':           { nom: 'Burpees', consigne: 'Accroupi, saute en planche, reviens, saute bras en l\'air. Garde le dos gainé.', muscles: M('cardio', 'abdos') },

  // Pousser : pectoraux, epaules, triceps
  'pompes-murales':    { nom: 'Pompes contre le mur', consigne: 'Mains au mur, corps droit. Descends en 2 s, pousse.', muscles: M('pectoraux', 'triceps', 'epaules') },
  'pompes-inclinees':  { nom: 'Pompes mains sur chaise', consigne: 'Mains sur une chaise calée contre un mur, corps droit. Descends en 2 s, pousse.', muscles: M('pectoraux', 'triceps', 'epaules') },
  'pompes-genoux':     { nom: 'Pompes sur les genoux', consigne: 'Genoux au sol, corps droit des genoux à la tête. Descends en 2 s, poitrine près du sol.', muscles: M('pectoraux', 'triceps', 'epaules') },
  'pompes':            { nom: 'Pompes', consigne: 'Corps gainé bien droit, coudes à 45°. Descends en 2 s, pousse fort.', muscles: M('pectoraux', 'triceps', 'epaules') },
  'pompes-declinees':  { nom: 'Pompes pieds sur chaise', consigne: 'Pieds sur une chaise, mains au sol. Descends en 2 s. Plus dur pour le haut des pectoraux et les épaules.', muscles: M('pectoraux', 'epaules', 'triceps') },
  'pompes-pike':       { nom: 'Pompes en V', consigne: 'Fesses en l\'air, corps en V. Plie les bras pour amener la tête vers le sol, entre les mains.', muscles: M('epaules', 'triceps') },
  'pompes-diamant':    { nom: 'Pompes serrées', consigne: 'Mains rapprochées sous la poitrine, coudes collés au corps. Sur les genoux si besoin.', muscles: M('triceps', 'pectoraux') },
  'dips-chaise':       { nom: 'Dips sur chaise', consigne: 'Mains sur le bord d\'une chaise stable, coudes vers l\'arrière. Descends en 2 s, pousse.', muscles: M('triceps', 'epaules') },
  'touches-epaules':   { nom: 'Touches d\'épaules', consigne: 'En planche bras tendus, touche une épaule puis l\'autre. Bassin immobile.', muscles: M('epaules', 'abdos') },
  'planche-haute':     { nom: 'Planche bras tendus', consigne: 'Mains sous les épaules, bras tendus, corps droit. Pousse le sol, épaules loin des oreilles.', muscles: M('epaules', 'pectoraux', 'abdos') },

  // Tirer : dos, biceps, lombaires
  'rowing-porte':      { nom: 'Rowing à la porte', consigne: 'Serviette autour de la poignée d\'une porte fermée qui s\'ouvre de l\'autre côté. Pieds près de la porte, penche-toi en arrière bras tendus, tire la poitrine vers la porte en serrant les omoplates.', muscles: M('dos', 'biceps') },
  'rowing-porte-un-bras': { nom: 'Rowing à la porte, un bras', consigne: 'Comme le rowing à la porte, avec un seul bras. Le buste ne tourne pas.', muscles: M('dos', 'biceps'), cote: true },
  'ytw':               { nom: 'Y-T-W au sol', consigne: 'À plat ventre, front au sol. Lève les bras en Y, puis en T, puis en W. Serre les omoplates à chaque fois.', muscles: M('dos', 'epaules') },
  'superman':          { nom: 'Superman', consigne: 'À plat ventre, lève bras et jambes ensemble, tiens 2 s, repose.', muscles: M('lombaires', 'fessiers') },
  'superman-nage':     { nom: 'Superman nageur', consigne: 'À plat ventre, bras et jambes décollés. Bats des bras et des jambes en alternance.', muscles: M('lombaires', 'fessiers') },
  'curl-serviette':    { nom: 'Curl à la serviette', consigne: 'Debout, serviette sous un pied, une extrémité dans chaque main. Plie les bras, le pied résiste. 2 s pour descendre.', muscles: M('biceps'), cote: true },
  'anges-inverses':    { nom: 'Anges inversés', consigne: 'À plat ventre, bras décollés du sol. Fais-les glisser des hanches jusqu\'au-dessus de la tête, sans toucher le sol.', muscles: M('dos', 'epaules') },

  // Jambes : quadriceps, fessiers, ischios, mollets
  'squat':             { nom: 'Squats', consigne: 'Pieds largeur d\'épaules, fesses en arrière, dos droit, genoux dans l\'axe des pieds. Descends en 2 s.', muscles: M('quadriceps', 'fessiers') },
  'squat-pause':       { nom: 'Squats avec pause', consigne: 'Descends en 2 s, tiens 2 s en bas, remonte.', muscles: M('quadriceps', 'fessiers') },
  'squat-saute':       { nom: 'Squats sautés', consigne: 'Squat puis saute. Réception douce, genoux souples et dans l\'axe.', muscles: M('quadriceps', 'fessiers', 'mollets') },
  'fentes-arriere':    { nom: 'Fentes arrière', consigne: 'Recule une jambe, genou arrière vers le sol, buste droit, reviens.', cote: true, muscles: M('quadriceps', 'fessiers', 'ischios') },
  'fentes':            { nom: 'Fentes avant', consigne: 'Grand pas en avant, genou arrière vers le sol, reviens.', cote: true, muscles: M('quadriceps', 'fessiers', 'ischios') },
  'fentes-sautees':    { nom: 'Fentes sautées', consigne: 'En fente, saute et change de jambe en l\'air.', cote: true, muscles: M('quadriceps', 'fessiers') },
  'squat-bulgare':     { nom: 'Squat bulgare', consigne: 'Pied arrière posé sur une chaise. Descends sur la jambe avant, genou dans l\'axe.', cote: true, muscles: M('quadriceps', 'fessiers', 'ischios') },
  'pont-fessier':      { nom: 'Pont fessier', consigne: 'Sur le dos, pieds au sol. Monte le bassin en serrant les fesses, tiens 1 s en haut.', muscles: M('fessiers', 'ischios') },
  'pont-une-jambe':    { nom: 'Pont sur une jambe', consigne: 'Pont fessier avec une jambe tendue en l\'air. Bassin bien horizontal.', cote: true, muscles: M('fessiers', 'ischios') },
  'chaise':            { nom: 'Chaise contre le mur', consigne: 'Dos au mur, cuisses parallèles au sol. Tiens.', muscles: M('quadriceps') },
  'mollets':           { nom: 'Montées sur pointes', consigne: 'Monte sur la pointe des pieds, tiens 1 s, redescends en 2 s.', muscles: M('mollets') },

  // Abdos
  'gainage':           { nom: 'Gainage', consigne: 'Sur les avant-bras, corps droit, ventre et fesses serrés. Respire.', muscles: M('abdos') },
  'gainage-lateral':   { nom: 'Gainage latéral', consigne: 'Sur un avant-bras, corps droit de côté. Change de côté à mi-temps.', muscles: M('obliques', 'abdos') },
  'crunch':            { nom: 'Crunchs', consigne: 'Sur le dos, genoux pliés, décolle les épaules en soufflant. Regard au plafond.', muscles: M('abdos') },
  'releve-jambes':     { nom: 'Relevés de jambes', consigne: 'Sur le dos, bas du dos collé au sol, monte les jambes tendues, redescends en 3 s.', muscles: M('abdos') },
  'bicyclette':        { nom: 'Bicyclette', consigne: 'Sur le dos, coude vers le genou opposé, en alternant, lentement.', muscles: M('obliques', 'abdos') },

  // Retour au calme
  'etirement-quadri':  { nom: 'Étirement avant des cuisses', consigne: 'Debout, attrape ton pied derrière toi. Change à mi-temps.' },
  'etirement-ischio':  { nom: 'Étirement arrière des cuisses', consigne: 'Jambe tendue devant, penche-toi doucement. Change à mi-temps.' },
  'etirement-pecs':    { nom: 'Étirement des pectoraux', consigne: 'Main contre un mur, bras tendu, tourne le buste. Change à mi-temps.' },
  'posture-enfant':    { nom: 'Posture de l\'enfant', consigne: 'À genoux, fesses sur les talons, bras devant au sol. Relâche.' },
  'respiration':       { nom: 'Respiration', consigne: 'Inspire 4 s par le nez, expire 6 s par la bouche.' },
  'chat-vache':        { nom: 'Chat et vache', consigne: 'À quatre pattes, arrondis le dos puis creuse-le, doucement.' },
  'fente-basse':       { nom: 'Fente basse', consigne: 'Genou arrière au sol, pousse le bassin vers l\'avant. Change à mi-temps.' },
  'etirement-epaules': { nom: 'Étirement des épaules', consigne: 'Ramène un bras tendu contre la poitrine. Change à mi-temps.' },
  'rotation-buste':    { nom: 'Rotation du buste', consigne: 'Assis, tourne le buste d\'un côté, main derrière toi. Change à mi-temps.' },
  'papillon':          { nom: 'Papillon', consigne: 'Assis, plantes de pieds collées, genoux vers le sol. Dos droit.' },
};

// Echauffement general (seances bonus) et retour au calme general.
export const ECHAUFFEMENT = [
  { exo: 'rotations-bras', duree: 30 },
  { exo: 'rotations-hanches', duree: 30 },
  { exo: 'marche-genoux', duree: 45 },
  { exo: 'jumping-doux', duree: 45 },
  { exo: 'squat', duree: 30 },
];

export const CALME = [
  { exo: 'etirement-quadri', duree: 40 },
  { exo: 'etirement-ischio', duree: 40 },
  { exo: 'etirement-pecs', duree: 40 },
  { exo: 'posture-enfant', duree: 40 },
  { exo: 'respiration', duree: 40 },
];

const D = (exo, duree) => ({ exo, duree });

// Echauffement et retour au calme adaptes au haut ou au bas du corps.
const ECHAUFFEMENTS = {
  haut: [D('marche-genoux', 45), D('rotations-bras', 40), D('chat-vache', 30), D('pompes-murales', 30), D('jumping-doux', 45)],
  bas:  [D('marche-genoux', 45), D('rotations-hanches', 40), D('squat', 30), D('fentes-arriere', 30), D('mollets', 30)],
};
const CALMES = {
  haut: [D('etirement-pecs', 40), D('etirement-epaules', 40), D('chat-vache', 30), D('posture-enfant', 40), D('respiration', 40)],
  bas:  [D('etirement-quadri', 40), D('etirement-ischio', 40), D('fente-basse', 40), D('papillon', 40), D('respiration', 40)],
};

// Reglages par niveau (index 0 = niveau 1).
const NOMS_NIVEAU = ['Débutant', 'Débutant +', 'Intermédiaire', 'Intermédiaire +', 'Confirmé', 'Expert'];
const TOURS       = [2, 3, 3, 3, 4, 4];
const TRAVAIL     = [20, 25, 30, 35, 40, 45]; // secondes pour les exos a temps
const REPOS_EXO   = [60, 60, 60, 60, 60, 60];
const REPOS_TOUR  = [90, 90, 90, 90, 90, 90];

// Emplacements reutilises (variante par niveau ; le dernier element vaut pour la suite).
const POMPES = { v: ['pompes-inclinees', 'pompes-genoux', 'pompes-genoux', 'pompes', 'pompes', 'pompes-declinees'], reps: [8, 10, 12, 10, 14, 12] };
const ROWING = { v: ['rowing-porte', 'rowing-porte', 'rowing-porte', 'rowing-porte', 'rowing-porte-un-bras'], reps: [8, 10, 12, 15, 8, 10] };
const SQUAT = { v: ['squat', 'squat', 'squat', 'squat-pause', 'squat-pause', 'squat-pause'], reps: [10, 12, 15, 12, 15, 18] };

const SEANCES = [
  {
    nom: 'Haut du corps : pousser', zone: 'haut-pousser', groupe: 'haut',
    muscles: ['pectoraux', 'epaules', 'triceps', 'dos', 'biceps'],
    exos: [
      POMPES,
      ROWING,
      { v: ['touches-epaules', 'touches-epaules', 'pompes-pike'], temps: [true, true, false], reps: [0, 0, 6, 8, 10, 12] },
      { v: ['dips-chaise'], reps: [6, 8, 10, 12, 14, 16] },
      { v: ['ytw'], reps: [5, 6, 8, 8, 10, 12] },
    ],
  },
  {
    nom: 'Bas du corps : force', zone: 'bas-force', groupe: 'bas',
    muscles: ['quadriceps', 'fessiers', 'ischios', 'mollets', 'lombaires', 'abdos', 'obliques'],
    exos: [
      SQUAT,
      { v: ['fentes-arriere', 'fentes-arriere', 'fentes', 'fentes', 'squat-bulgare'], reps: [6, 8, 10, 12, 8, 10] },
      { v: ['pont-fessier', 'pont-fessier', 'pont-fessier', 'pont-une-jambe'], reps: [12, 15, 20, 10, 12, 15] },
      { v: ['mollets'], reps: [15, 20, 20, 25, 25, 30] },
      { v: ['bicyclette'], reps: [10, 12, 16, 16, 20, 24] },
      { v: ['superman'], reps: [8, 10, 12, 12, 15, 15] },
    ],
  },
  {
    nom: 'Haut du corps : tirer', zone: 'haut-tirer', groupe: 'haut',
    muscles: ['dos', 'biceps', 'epaules', 'pectoraux', 'triceps'],
    exos: [
      ROWING,
      { v: ['pompes-murales', 'pompes-inclinees', 'pompes-inclinees', 'pompes-genoux', 'pompes', 'pompes'], reps: [10, 10, 12, 15, 12, 15] },
      { v: ['curl-serviette'], reps: [8, 10, 10, 12, 12, 15] },
      { v: ['anges-inverses'], reps: [6, 8, 8, 10, 12, 12] },
      { v: ['pompes-murales', 'pompes-murales', 'pompes-inclinees', 'pompes-diamant'], reps: [10, 12, 12, 8, 10, 12] },
    ],
  },
  {
    nom: 'Bas du corps : fessiers et cardio', zone: 'bas-cardio', groupe: 'bas',
    muscles: ['quadriceps', 'fessiers', 'ischios', 'mollets', 'lombaires', 'abdos', 'obliques', 'cardio'],
    exos: [
      { v: ['mollets', 'mollets', 'squat-saute'], reps: [15, 20, 10, 12, 15, 15] },
      { v: ['pont-fessier', 'pont-fessier', 'pont-une-jambe'], reps: [12, 15, 8, 10, 12, 15] },
      { v: ['fentes-arriere', 'fentes-arriere', 'fentes-arriere', 'squat-bulgare', 'squat-bulgare', 'fentes-sautees'], reps: [6, 8, 10, 8, 10, 10] },
      { v: ['gainage-lateral'], temps: true },
      { v: ['superman', 'superman', 'superman-nage'], temps: [false, false, true], reps: [8, 10] },
      { v: ['mountain-climbers', 'mountain-climbers', 'burpees-sans-saut', 'burpees-sans-saut', 'burpees'], temps: true },
    ],
  },
];

// Prend la variante du niveau, ou la derniere dispo si le tableau est court.
function pour(tab, i) {
  return tab[Math.min(i, tab.length - 1)];
}

function exosNiveau(liste, i) {
  return liste.map(e => {
    const temps = Array.isArray(e.temps) ? pour(e.temps, i) : e.temps;
    return temps ? { exo: pour(e.v, i), duree: TRAVAIL[i] } : { exo: pour(e.v, i), reps: pour(e.reps, i) };
  });
}

export const REPOS_COURT = 30;

// Repos apres chaque exo : court si l'exo suivant ne travaille aucun des memes muscles.
function avecRepos(exos, reposExo) {
  return exos.map((e, k) => {
    if (k === exos.length - 1) return e;
    const a = EXOS[e.exo].muscles || [];
    const b = EXOS[exos[k + 1].exo].muscles || [];
    return { ...e, repos: a.some(m => b.includes(m)) ? reposExo : REPOS_COURT };
  });
}

function construireNiveau(i) {
  return {
    numero: i + 1,
    nom: NOMS_NIVEAU[i],
    seances: SEANCES.map((s, k) => ({
      id: `${i + 1}${'ABCD'[k]}`,
      nom: s.nom,
      zone: s.zone,
      muscles: s.muscles,
      // Bas du corps : 6 exercices, donc 3 tours maximum pour garder une duree raisonnable.
      tours: s.groupe === 'bas' ? Math.min(TOURS[i], 3) : TOURS[i],
      reposExo: REPOS_EXO[i],
      reposTour: REPOS_TOUR[i],
      exos: avecRepos(exosNiveau(s.exos, i), REPOS_EXO[i]),
      groupe: s.groupe,
      echauffement: ECHAUFFEMENTS[s.groupe],
      calme: CALMES[s.groupe],
    })),
  };
}

export const NIVEAUX = NOMS_NIVEAU.map((_, i) => construireNiveau(i));

// ---------- Finishers ----------
// Defi optionnel d'une minute en fin de seance : un maximum de repetitions.
export const FINISHERS = {
  'haut-pousser': { v: ['pompes-inclinees', 'pompes-genoux', 'pompes-genoux', 'pompes'], consigne: 'Un maximum de pompes en 1 minute. Tu peux faire des pauses.' },
  'bas-force':    { v: ['squat'], consigne: 'Un maximum de squats en 1 minute, amplitude complète.' },
  'haut-tirer':   { v: ['rowing-porte'], consigne: 'Un maximum de rowings en 1 minute, sans tricher sur l\'amplitude.' },
  'bas-cardio':   { v: ['burpees-sans-saut', 'burpees-sans-saut', 'burpees'], consigne: 'Un maximum de burpees en 1 minute.' },
};

export function finisherDe(zone, niveau) {
  const f = FINISHERS[zone];
  return f ? { exo: pour(f.v, niveau - 1), duree: 60, consigne: f.consigne } : null;
}

// ---------- Seances bonus ----------

const CIBLEES = {
  abdos: {
    nom: 'Abdos et gainage',
    exos: [
      { v: ['gainage'], temps: true },
      { v: ['crunch', 'crunch', 'crunch', 'releve-jambes'], reps: [10, 12, 15, 10, 12, 15] },
      { v: ['gainage-lateral'], temps: true },
      { v: ['mountain-climbers'], temps: true },
      { v: ['superman'], reps: [8, 10, 12, 12, 15, 15] },
    ],
  },
  haut: {
    nom: 'Haut du corps',
    exos: [POMPES, ROWING, SEANCES[0].exos[2], SEANCES[2].exos[2], SEANCES[0].exos[3]],
  },
  jambes: { nom: 'Jambes', exos: SEANCES[1].exos },
};

const ETIREMENTS = ['chat-vache', 'etirement-quadri', 'etirement-ischio', 'fente-basse', 'papillon',
  'rotation-buste', 'etirement-pecs', 'etirement-epaules', 'posture-enfant', 'respiration'];

// Liste des seances bonus pour un niveau (1..6).
// Chaque entree : { type, nom, description, seance, echauffement, calme }.
export function seancesBonus(niveau) {
  const i = niveau - 1;
  const base = { tours: TOURS[i], reposExo: REPOS_EXO[i], reposTour: REPOS_TOUR[i] };
  return [
    {
      type: 'express', nom: 'Express', description: 'Tout le corps, version courte.',
      seance: {
        id: 'X', nom: 'Express', tours: 2, reposExo: 20, reposTour: 45,
        exos: exosNiveau([POMPES, SQUAT, ROWING, SEANCES[1].exos[4], SEANCES[3].exos[5]], i),
      },
      echauffement: ECHAUFFEMENT.slice(2, 4), calme: CALME.slice(3, 5),
    },
    ...['abdos', 'haut', 'jambes'].map(type => ({
      type, nom: CIBLEES[type].nom, description: 'Séance ciblée en bonus.',
      seance: { id: type, nom: CIBLEES[type].nom, ...base, exos: exosNiveau(CIBLEES[type].exos, i) },
      echauffement: ECHAUFFEMENT, calme: CALME,
    })),
    {
      type: 'etirements', nom: 'Étirements', description: 'Pour les jours de repos. Ne compte pas dans la semaine.',
      seance: { id: 'E', nom: 'Étirements', tours: 1, reposExo: 0, reposTour: 0, exos: ETIREMENTS.map(exo => ({ exo, duree: 45 })) },
      echauffement: [], calme: [],
    },
  ];
}

// Exercices du test de records.
export const TEST_RECORDS = [
  { cle: 'pompes', exo: 'pompes', mode: 'reps', consigne: 'Un maximum de pompes d\'affilée, sans pause. Sur les genoux si besoin, mais toujours pareil d\'un test à l\'autre.' },
  { cle: 'gainage', exo: 'gainage', mode: 'chrono', consigne: 'Tiens le plus longtemps possible. Appuie sur Stop quand tu lâches.' },
  { cle: 'squats', exo: 'squat', mode: 'minute', consigne: 'Un maximum de squats en 1 minute. Compte-les.' },
];

// ---------- Remplacement d'exercices ----------

// Zone travaillee par chaque exercice (pour proposer un remplacant).
const ZONES = {
  pousser: ['pompes-murales', 'pompes-inclinees', 'pompes-genoux', 'pompes', 'pompes-declinees', 'pompes-diamant', 'dips-chaise'],
  epaules: ['touches-epaules', 'pompes-pike', 'planche-haute'],
  tirer: ['rowing-porte', 'rowing-porte-un-bras', 'ytw', 'anges-inverses', 'curl-serviette'],
  lombaires: ['superman', 'superman-nage', 'anges-inverses'],
  jambes: ['squat', 'squat-pause', 'squat-saute', 'fentes-arriere', 'fentes', 'fentes-sautees', 'squat-bulgare', 'chaise'],
  fessiers: ['pont-fessier', 'pont-une-jambe', 'fentes-arriere'],
  mollets: ['mollets', 'squat-saute'],
  abdos: ['gainage', 'gainage-lateral', 'crunch', 'releve-jambes', 'bicyclette', 'mountain-climbers', 'planche-haute'],
  cardio: ['marche-genoux', 'montees-genoux', 'jumping-doux', 'jumping', 'patineur', 'burpees-sans-saut', 'burpees', 'mountain-climbers'],
  echauffement: ['rotations-bras', 'rotations-hanches', 'marche-genoux', 'jumping-doux', 'squat', 'chat-vache'],
  etirement: ['etirement-quadri', 'etirement-ischio', 'etirement-pecs', 'posture-enfant', 'respiration', 'chat-vache', 'fente-basse', 'etirement-epaules', 'rotation-buste', 'papillon'],
};

export function alternatives(exo) {
  const res = new Set();
  for (const liste of Object.values(ZONES)) if (liste.includes(exo)) liste.forEach(x => res.add(x));
  res.delete(exo);
  return [...res];
}

// Exercices qui se font naturellement au temps (pas aux repetitions).
const A_TEMPS = new Set(['gainage', 'gainage-lateral', 'chaise', 'touches-epaules', 'mountain-climbers', 'planche-haute', 'superman-nage',
  'marche-genoux', 'montees-genoux', 'jumping-doux', 'jumping', 'patineur', 'burpees-sans-saut', 'burpees',
  'rotations-bras', 'rotations-hanches', ...ZONES.etirement]);

export function estTemps(exo) {
  return A_TEMPS.has(exo);
}
