// Programme : exercices, niveaux, seances.
// Pour changer une seance, modifier les tableaux ci-dessous.

export const EXOS = {
  // Echauffement / cardio doux
  'rotations-bras':    { nom: 'Rotations des bras', consigne: 'Grands cercles avec les bras, vers l\'avant puis vers l\'arrière.' },
  'rotations-hanches': { nom: 'Rotations des hanches', consigne: 'Mains sur les hanches, grands cercles dans un sens puis dans l\'autre.' },
  'marche-genoux':     { nom: 'Marche genoux hauts', consigne: 'Marche sur place en montant les genoux à hauteur de hanche.' },
  'montees-genoux':    { nom: 'Montées de genoux', consigne: 'Cours sur place en montant les genoux vite. Bras actifs.' },
  'jumping-doux':      { nom: 'Pas chassés bras en l\'air', consigne: 'Un pas sur le côté, bras qui montent. Sans sauter.' },
  'jumping':           { nom: 'Jumping jacks', consigne: 'Saute jambes écartées, bras en l\'air, puis reviens.' },
  'patineur':          { nom: 'Patineur', consigne: 'Saute d\'une jambe sur l\'autre sur le côté, buste penché.' },
  'mountain-climbers': { nom: 'Mountain climbers', consigne: 'En planche bras tendus, ramène les genoux vers la poitrine en alternant.' },
  'burpees-sans-saut': { nom: 'Burpees sans saut', consigne: 'Mains au sol, recule les pieds un par un, reviens, relève-toi.' },
  'burpees':           { nom: 'Burpees', consigne: 'Accroupi, saute en planche, reviens, saute bras en l\'air.' },

  // Haut du corps
  'pompes-murales':    { nom: 'Pompes contre le mur', consigne: 'Mains au mur, corps droit. Plie les bras, pousse.' },
  'pompes-genoux':     { nom: 'Pompes sur les genoux', consigne: 'Genoux au sol, corps droit des genoux à la tête. Poitrine vers le sol.' },
  'pompes':            { nom: 'Pompes', consigne: 'Corps gainé bien droit. Descends la poitrine près du sol, pousse.' },
  'pompes-declinees':  { nom: 'Pompes pieds sur chaise', consigne: 'Pieds sur une chaise, mains au sol. Plus dur pour les épaules.' },
  'dips-chaise':       { nom: 'Dips sur chaise', consigne: 'Mains sur le bord d\'une chaise stable, descends les fesses, pousse.' },
  'touches-epaules':   { nom: 'Touches d\'épaules', consigne: 'En planche bras tendus, touche une épaule puis l\'autre. Bassin immobile.' },
  'superman':          { nom: 'Superman', consigne: 'À plat ventre, lève bras et jambes ensemble, tiens 1 s, repose.' },

  // Bas du corps
  'squat':             { nom: 'Squats', consigne: 'Pieds largeur d\'épaules, fesses en arrière, dos droit. Remonte.' },
  'squat-pause':       { nom: 'Squats avec pause', consigne: 'Descends, tiens 2 s en bas, remonte.' },
  'squat-saute':       { nom: 'Squats sautés', consigne: 'Squat puis saute. Réception douce, genoux souples.' },
  'fentes-arriere':    { nom: 'Fentes arrière', consigne: 'Recule une jambe, genou arrière vers le sol, reviens.', cote: true },
  'fentes':            { nom: 'Fentes avant', consigne: 'Grand pas en avant, genou arrière vers le sol, reviens.', cote: true },
  'fentes-sautees':    { nom: 'Fentes sautées', consigne: 'En fente, saute et change de jambe en l\'air.', cote: true },
  'pont-fessier':      { nom: 'Pont fessier', consigne: 'Sur le dos, pieds au sol, monte le bassin en serrant les fesses.' },
  'pont-une-jambe':    { nom: 'Pont sur une jambe', consigne: 'Pont fessier avec une jambe tendue en l\'air.', cote: true },
  'chaise':            { nom: 'Chaise contre le mur', consigne: 'Dos au mur, cuisses parallèles au sol. Tiens.' },
  'mollets':           { nom: 'Montées sur pointes', consigne: 'Monte sur la pointe des pieds, redescends lentement.' },

  // Gainage / abdos
  'gainage':           { nom: 'Gainage', consigne: 'Sur les avant-bras, corps droit, ventre serré. Respire.' },
  'gainage-lateral':   { nom: 'Gainage latéral', consigne: 'Sur un avant-bras, corps droit de côté. Change de côté à mi-temps.' },
  'crunch':            { nom: 'Crunchs', consigne: 'Sur le dos, genoux pliés, décolle les épaules. Regard au plafond.' },
  'releve-jambes':     { nom: 'Relevés de jambes', consigne: 'Sur le dos, jambes tendues, monte-les à la verticale, redescends lentement.' },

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

// Reglages par niveau (index 0 = niveau 1).
const NOMS_NIVEAU = ['Débutant', 'Débutant +', 'Intermédiaire', 'Intermédiaire +', 'Confirmé', 'Expert'];
const TOURS       = [2, 3, 3, 3, 4, 4];
const TRAVAIL     = [20, 25, 30, 35, 40, 45]; // secondes pour les exos a temps
const REPOS_EXO   = [30, 25, 20, 20, 15, 15];
const REPOS_TOUR  = [90, 75, 60, 60, 60, 45];

// Chaque emplacement : variante d'exo par niveau, et reps par niveau
// (ou `temps: true` pour un exo a temps).
const SEANCES = [
  {
    nom: 'Haut du corps et gainage',
    exos: [
      { v: ['pompes-murales', 'pompes-genoux', 'pompes-genoux', 'pompes', 'pompes', 'pompes-declinees'], reps: [8, 8, 12, 10, 14, 12] },
      { v: ['dips-chaise'], reps: [6, 8, 10, 12, 14, 16] },
      { v: ['gainage'], temps: true },
      { v: ['touches-epaules'], temps: true },
      { v: ['superman'], reps: [8, 10, 12, 12, 15, 15] },
    ],
  },
  {
    nom: 'Bas du corps',
    exos: [
      { v: ['squat', 'squat', 'squat', 'squat-pause', 'squat-saute', 'squat-saute'], reps: [10, 12, 15, 12, 12, 15] },
      { v: ['fentes-arriere', 'fentes-arriere', 'fentes', 'fentes', 'fentes', 'fentes-sautees'], reps: [6, 8, 10, 12, 12, 10] },
      { v: ['pont-fessier', 'pont-fessier', 'pont-fessier', 'pont-une-jambe', 'pont-une-jambe', 'pont-une-jambe'], reps: [12, 15, 20, 10, 12, 15] },
      { v: ['chaise'], temps: true },
      { v: ['mollets'], reps: [15, 20, 20, 25, 25, 30] },
    ],
  },
  {
    nom: 'Cardio complet',
    exos: [
      { v: ['marche-genoux', 'marche-genoux', 'montees-genoux'], temps: true },
      { v: ['jumping-doux', 'jumping-doux', 'jumping'], temps: true },
      { v: ['mountain-climbers'], temps: true },
      { v: ['squat', 'squat', 'patineur'], temps: true },
      { v: ['burpees-sans-saut', 'burpees-sans-saut', 'burpees-sans-saut', 'burpees'], temps: true },
    ],
  },
  {
    nom: 'Tout le corps',
    exos: [
      { v: ['pompes-murales', 'pompes-genoux', 'pompes-genoux', 'pompes'], reps: [8, 10, 12, 12, 15, 18] },
      { v: ['fentes-arriere', 'fentes-arriere', 'fentes-arriere', 'fentes', 'fentes-sautees'], reps: [6, 8, 10, 12, 8, 10] },
      { v: ['gainage-lateral'], temps: true },
      { v: ['pont-fessier'], reps: [12, 15, 20, 20, 25, 25] },
      { v: ['crunch', 'crunch', 'crunch', 'releve-jambes'], reps: [10, 12, 15, 10, 12, 15] },
    ],
  },
];

// Prend la variante du niveau, ou la derniere dispo si le tableau est court.
function pour(tab, i) {
  return tab[Math.min(i, tab.length - 1)];
}

function construireNiveau(i) {
  return {
    numero: i + 1,
    nom: NOMS_NIVEAU[i],
    seances: SEANCES.map((s, k) => ({
      id: `${i + 1}${'ABCD'[k]}`,
      nom: s.nom,
      tours: TOURS[i],
      reposExo: REPOS_EXO[i],
      reposTour: REPOS_TOUR[i],
      exos: s.exos.map(e => e.temps
        ? { exo: pour(e.v, i), duree: TRAVAIL[i] }
        : { exo: pour(e.v, i), reps: pour(e.reps, i) }),
    })),
  };
}

export const NIVEAUX = NOMS_NIVEAU.map((_, i) => construireNiveau(i));

// ---------- Seances bonus ----------

function exosNiveau(liste, i) {
  return liste.map(e => e.temps
    ? { exo: pour(e.v, i), duree: TRAVAIL[i] }
    : { exo: pour(e.v, i), reps: pour(e.reps, i) });
}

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
  haut: SEANCES[0],
  jambes: SEANCES[1],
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
      seance: { id: 'X', nom: 'Express', tours: 2, reposExo: Math.max(10, REPOS_EXO[i] - 5), reposTour: 30, exos: exosNiveau(SEANCES[3].exos, i) },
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
  pousser: ['pompes-murales', 'pompes-genoux', 'pompes', 'pompes-declinees', 'dips-chaise'],
  epaules: ['touches-epaules', 'mountain-climbers', 'gainage'],
  dos: ['superman', 'pont-fessier'],
  jambes: ['squat', 'squat-pause', 'squat-saute', 'fentes-arriere', 'fentes', 'fentes-sautees', 'chaise', 'pont-fessier', 'pont-une-jambe', 'mollets'],
  abdos: ['gainage', 'gainage-lateral', 'crunch', 'releve-jambes', 'mountain-climbers'],
  cardio: ['marche-genoux', 'montees-genoux', 'jumping-doux', 'jumping', 'patineur', 'burpees-sans-saut', 'burpees', 'mountain-climbers'],
  echauffement: ['rotations-bras', 'rotations-hanches', 'marche-genoux', 'jumping-doux', 'squat'],
  etirement: ['etirement-quadri', 'etirement-ischio', 'etirement-pecs', 'posture-enfant', 'respiration', 'chat-vache', 'fente-basse', 'etirement-epaules', 'rotation-buste', 'papillon'],
};

export function alternatives(exo) {
  const res = new Set();
  for (const liste of Object.values(ZONES)) if (liste.includes(exo)) liste.forEach(x => res.add(x));
  res.delete(exo);
  return [...res];
}

// Exercices qui se font naturellement au temps (pas aux repetitions).
const A_TEMPS = new Set(['gainage', 'gainage-lateral', 'chaise', 'touches-epaules', 'mountain-climbers',
  'marche-genoux', 'montees-genoux', 'jumping-doux', 'jumping', 'patineur', 'burpees-sans-saut', 'burpees',
  'rotations-bras', 'rotations-hanches', ...ZONES.etirement]);

export function estTemps(exo) {
  return A_TEMPS.has(exo);
}
