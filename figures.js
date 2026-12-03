// Petits bonshommes animes pour montrer chaque exercice.
// Une pose = 11 points : tete, cou, bassin, genou G, pied G, genou D, pied D,
// coude G, main G, coude D, main D. Vue de profil, tourne vers la droite.
// L'animation passe de la pose A a la pose B puis revient.

const P = (...pts) => pts;
const SOL = 130;

const DEBOUT = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [103, 105], [105, SOL], [96, 60], [95, 78], [104, 60], [105, 78]);
const BRAS_HAUT = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [103, 105], [105, SOL], [94, 26], [92, 8], [106, 26], [108, 8]);
const SQUAT = P([104, 52], [98, 64], [78, 98], [104, 100], [98, SOL], [108, 100], [102, SOL], [114, 66], [132, 64], [116, 68], [134, 66]);
const SAUT = DEBOUT.map(([x, y]) => [x, y - 18]);

const PLANCHE_HAUT = P([162, 88], [148, 96], [95, 106], [70, 114], [42, 127], [70, 114], [42, 127], [148, 113], [148, SOL], [149, 113], [149, SOL]);
const PLANCHE_BAS = P([160, 112], [146, 118], [95, 121], [70, 125], [42, 127], [70, 125], [42, 127], [132, 110], [148, SOL], [133, 110], [149, SOL]);
const GENOUX_HAUT = P([162, 88], [148, 96], [100, 110], [82, SOL], [60, 118], [82, SOL], [60, 118], [148, 113], [148, SOL], [149, 113], [149, SOL]);
const GENOUX_BAS = P([160, 112], [146, 118], [100, 122], [82, SOL], [60, 118], [82, SOL], [60, 118], [132, 110], [148, SOL], [133, 110], [149, SOL]);
const MUR_A = P([128, 38], [122, 50], [96, 88], [84, 110], [72, SOL], [84, 110], [72, SOL], [138, 58], [152, 50], [139, 58], [153, 52]);
const MUR_B = P([140, 42], [134, 54], [102, 90], [86, 110], [72, SOL], [86, 110], [72, SOL], [138, 70], [152, 50], [139, 70], [153, 52]);
const DECLINE_HAUT = P([162, 92], [148, 98], [95, 92], [70, 88], [42, 84], [70, 88], [42, 84], [148, 114], [148, SOL], [149, 114], [149, SOL]);
const DECLINE_BAS = P([160, 116], [146, 120], [95, 106], [70, 96], [42, 84], [70, 96], [42, 84], [132, 112], [148, SOL], [133, 112], [149, SOL]);

const GAINAGE = P([160, 102], [146, 108], [95, 112], [70, 118], [42, 127], [70, 118], [42, 127], [146, SOL], [166, SOL], [147, SOL], [167, SOL]);
const GAINAGE_B = P([160, 101], [146, 107], [95, 110], [70, 117], [42, 127], [70, 117], [42, 127], [146, SOL], [166, SOL], [147, SOL], [167, SOL]);
const TOUCHE = P([162, 88], [148, 96], [95, 106], [70, 114], [42, 127], [70, 114], [42, 127], [148, 113], [148, SOL], [158, 108], [146, 98]);
const CLIMBER = P([162, 88], [148, 96], [95, 104], [70, 114], [42, 127], [124, 110], [108, 124], [148, 113], [148, SOL], [149, 113], [149, SOL]);

const SUPERMAN_A = P([162, 120], [148, 124], [95, 125], [70, 126], [42, 126], [70, 126], [42, 126], [165, 125], [182, 124], [166, 125], [183, 124]);
const SUPERMAN_B = P([162, 110], [148, 116], [95, 125], [70, 122], [44, 112], [70, 122], [44, 112], [165, 108], [182, 100], [166, 108], [183, 100]);

const FENTE = P([100, 58], [100, 70], [100, 104], [126, 104], [126, SOL], [84, 126], [62, 126], [97, 88], [97, 104], [103, 88], [103, 104]);
const FENTE_ARRIERE = P([100, 58], [100, 70], [100, 104], [120, 104], [118, SOL], [80, 126], [56, 126], [97, 88], [97, 104], [103, 88], [103, 104]);

const PONT_A = P([46, 120], [60, 125], [100, 125], [124, 100], [136, SOL], [124, 100], [136, SOL], [75, 128], [92, 128], [76, 128], [93, 128]);
const PONT_B = P([46, 120], [60, 125], [102, 100], [126, 98], [136, SOL], [126, 98], [136, SOL], [75, 128], [92, 128], [76, 128], [93, 128]);
const PONT_UNE_B = P([46, 120], [60, 125], [102, 100], [126, 98], [136, SOL], [130, 92], [158, 84], [75, 128], [92, 128], [76, 128], [93, 128]);

const CHAISE = P([82, 46], [82, 58], [82, 100], [112, 100], [112, SOL], [114, 100], [114, SOL], [92, 78], [106, 96], [94, 78], [108, 96]);
const CHAISE_B = P([82, 45], [82, 57], [82, 100], [112, 100], [112, SOL], [114, 100], [114, SOL], [92, 77], [106, 96], [94, 77], [108, 96]);
const DIPS_A = P([84, 52], [80, 66], [80, 100], [116, 102], [132, SOL], [118, 102], [134, SOL], [70, 84], [66, 100], [71, 84], [67, 100]);
const DIPS_B = P([84, 68], [80, 82], [82, 118], [116, 110], [132, SOL], [118, 110], [134, SOL], [60, 92], [66, 100], [61, 92], [67, 100]);
const POINTES = DEBOUT.map(([x, y], i) => (i === 4 || i === 6) ? [x + 2, y - 2] : [x, y - 7]);

const CRUNCH_A = P([46, 120], [60, 125], [100, 125], [124, 100], [136, SOL], [124, 100], [136, SOL], [56, 112], [46, 104], [57, 112], [47, 104]);
const CRUNCH_B = P([62, 104], [72, 112], [100, 125], [124, 100], [136, SOL], [124, 100], [136, SOL], [70, 100], [62, 94], [71, 100], [63, 94]);
const JAMBES_A = P([46, 120], [60, 125], [100, 125], [128, 126], [158, 126], [128, 126], [158, 126], [75, 128], [92, 128], [76, 128], [93, 128]);
const JAMBES_B = P([46, 120], [60, 125], [100, 125], [102, 98], [104, 70], [102, 98], [104, 70], [75, 128], [92, 128], [76, 128], [93, 128]);

// Vue de face pour les sauts.
const FACE = P([100, 28], [100, 42], [100, 80], [94, 105], [92, SOL], [106, 105], [108, SOL], [88, 60], [84, 78], [112, 60], [116, 78]);
const ETOILE = P([100, 28], [100, 42], [100, 80], [86, 104], [76, SOL], [114, 104], [124, SOL], [84, 32], [72, 16], [116, 32], [128, 16]);
const PAS_COTE = P([100, 28], [100, 42], [100, 80], [94, 105], [92, SOL], [114, 104], [124, SOL], [84, 32], [72, 16], [116, 32], [128, 16]);

const GENOU_HAUT = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [122, 82], [118, 108], [108, 58], [116, 48], [92, 62], [86, 78]);
const GENOU_HAUT_B = P([100, 28], [100, 42], [100, 80], [122, 82], [118, 108], [103, 105], [105, SOL], [92, 62], [86, 78], [108, 58], [116, 48]);
const PATINEUR_A = P([92, 46], [96, 58], [96, 92], [104, 110], [100, SOL], [76, 116], [64, 128], [84, 72], [72, 84], [108, 70], [118, 62]);
const PATINEUR_B = P([108, 46], [104, 58], [104, 92], [96, 110], [100, SOL], [124, 116], [136, 128], [116, 72], [128, 84], [92, 70], [82, 62]);

// Etirements et echauffement
const HANCHES_A = DEBOUT.map(([x, y], i) => (i === 2 || i === 3 || i === 5) ? [x - 6, y] : [x, y]);
const HANCHES_B = DEBOUT.map(([x, y], i) => (i === 2 || i === 3 || i === 5) ? [x + 6, y] : [x, y]);
const RESPIRE_B = DEBOUT.map(([x, y], i) => (i < 2 || i > 6) ? [x, y - 2] : [x, y]);
const QUADRI = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [100, 104], [84, 90], [96, 60], [88, 86], [106, 60], [112, 74]);
const ISCHIO = P([128, 66], [118, 72], [92, 88], [104, 108], [96, SOL], [118, 110], [136, 126], [124, 92], [128, 110], [126, 92], [130, 110]);
const PECS = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [103, 105], [105, SOL], [96, 60], [95, 78], [120, 46], [138, 46]);
const EPAULES = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [103, 105], [105, SOL], [108, 58], [92, 52], [104, 60], [105, 78]);
const ENFANT = P([134, 120], [122, 116], [82, 112], [100, 128], [70, 128], [100, 128], [70, 128], [140, 126], [164, 128], [141, 126], [165, 128]);
const QUATRE_PATTES_A = P([146, 92], [134, 98], [86, 94], [86, SOL], [62, SOL], [86, SOL], [62, SOL], [134, 114], [134, SOL], [135, 114], [135, SOL]);
const QUATRE_PATTES_B = P([146, 104], [134, 100], [86, 98], [86, SOL], [62, SOL], [86, SOL], [62, SOL], [134, 114], [134, SOL], [135, 114], [135, SOL]);
const FENTE_BASSE = P([110, 54], [108, 66], [100, 104], [128, 104], [128, SOL], [80, 128], [56, 128], [112, 84], [124, 100], [113, 84], [125, 100]);
const ASSIS = P([92, 66], [92, 80], [92, 120], [112, 108], [104, SOL], [112, 108], [104, SOL], [100, 98], [108, 112], [101, 98], [109, 112]);
const ASSIS_B = P([92, 66], [92, 80], [92, 120], [114, 114], [104, SOL], [114, 114], [104, SOL], [100, 98], [108, 112], [101, 98], [109, 112]);
const ROTATION = P([96, 66], [92, 80], [92, 120], [116, 116], [134, 126], [116, 116], [134, 126], [80, 98], [72, 122], [104, 96], [112, 90]);

// Nouveaux exercices (programme Pousser / Tirer)
const INCLINE_HAUT = P([160, 66], [148, 74], [100, 98], [72, 113], [44, 128], [72, 113], [44, 128], [150, 88], [152, 102], [151, 88], [153, 102]);
const INCLINE_BAS = P([162, 84], [150, 90], [100, 106], [72, 117], [44, 128], [72, 117], [44, 128], [134, 88], [152, 102], [135, 88], [153, 102]);
const PIKE_HAUT = P([132, 104], [126, 94], [100, 62], [82, 96], [66, 128], [82, 96], [66, 128], [140, 112], [152, SOL], [141, 112], [153, SOL]);
const PIKE_BAS = P([142, 122], [132, 112], [102, 68], [82, 98], [66, 128], [82, 98], [66, 128], [128, 120], [152, SOL], [129, 120], [153, SOL]);
const PLANCHE_RESPIRE = PLANCHE_HAUT.map(([x, y], i) => (i < 3) ? [x, y - 1.5] : [x, y]);
const BULGARE_A = P([104, 30], [104, 44], [102, 82], [118, 106], [120, SOL], [84, 100], [60, 96], [100, 62], [98, 80], [106, 62], [106, 80]);
const BULGARE_B = P([106, 52], [106, 66], [102, 104], [126, 108], [120, SOL], [84, 122], [60, 96], [102, 84], [100, 102], [108, 84], [108, 102]);
const ROW_A = P([70, 44], [78, 54], [104, 94], [124, 112], [132, SOL], [126, 112], [134, SOL], [112, 58], [150, 64], [113, 60], [151, 66]);
const ROW_B = P([88, 36], [94, 48], [110, 92], [126, 110], [132, SOL], [128, 110], [134, SOL], [104, 70], [150, 64], [105, 72], [151, 66]);
const ROW_UN_B = P([88, 36], [94, 48], [110, 92], [126, 110], [132, SOL], [128, 110], [134, SOL], [96, 68], [98, 84], [105, 72], [151, 66]);
const VENTRE = P([162, 120], [148, 125], [95, 126], [70, 127], [42, 127], [70, 127], [42, 127], [166, 126], [184, 126], [167, 126], [185, 126]);
const YTW_B = P([162, 116], [148, 122], [95, 126], [70, 127], [42, 127], [70, 127], [42, 127], [164, 112], [182, 104], [150, 108], [156, 96]);
const NAGE_A = P([162, 112], [148, 118], [95, 125], [70, 120], [44, 110], [70, 124], [44, 124], [165, 106], [182, 98], [166, 116], [183, 118]);
const NAGE_B = P([162, 112], [148, 118], [95, 125], [70, 124], [44, 124], [70, 120], [44, 110], [165, 116], [182, 118], [166, 106], [183, 98]);
const ANGE_A = P([162, 118], [148, 123], [95, 126], [70, 127], [42, 127], [70, 127], [42, 127], [128, 118], [106, 116], [129, 118], [107, 116]);
const ANGE_B = P([162, 118], [148, 123], [95, 126], [70, 127], [42, 127], [70, 127], [42, 127], [166, 116], [186, 112], [167, 116], [187, 112]);
const CURL_A = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [108, 104], [112, 128], [100, 62], [104, 84], [101, 62], [105, 84]);
const CURL_B = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [108, 104], [112, 128], [100, 62], [110, 46], [101, 62], [111, 46]);
const VELO_A = P([62, 106], [72, 114], [100, 125], [112, 98], [126, 108], [126, 122], [152, 124], [72, 98], [62, 96], [74, 100], [64, 98]);
const VELO_B = P([62, 106], [72, 114], [100, 125], [126, 122], [152, 124], [112, 98], [126, 108], [72, 98], [62, 96], [74, 100], [64, 98]);

// Niveaux 7-8, mobilite et dos
const ARCHER_HAUT = P([162, 88], [148, 96], [95, 106], [70, 114], [42, 127], [70, 114], [42, 127], [130, 114], [118, SOL], [166, 114], [178, SOL]);
const ARCHER_BAS = P([150, 112], [138, 118], [92, 121], [70, 125], [42, 127], [70, 125], [42, 127], [124, 124], [118, SOL], [156, 112], [178, SOL]);
const PISTOL_A = P([100, 28], [100, 42], [100, 80], [98, 105], [96, SOL], [118, 96], [140, 96], [110, 58], [150, 50], [111, 60], [151, 52]);
const PISTOL_B = P([110, 64], [104, 76], [86, 106], [108, 108], [98, SOL], [124, 118], [150, 118], [116, 80], [150, 70], [117, 82], [151, 72]);
const BIRD_A = QUATRE_PATTES_A;
const BIRD_B = P([146, 92], [134, 98], [86, 94], [86, SOL], [62, SOL], [66, 92], [40, 92], [134, 114], [134, SOL], [158, 88], [178, 84]);
const CHEVILLE_A = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [108, 104], [118, 120], [94, 60], [88, 76], [106, 60], [112, 76]);
const CHEVILLE_B = P([100, 28], [100, 42], [100, 80], [97, 105], [95, SOL], [108, 104], [124, 116], [94, 60], [88, 76], [106, 60], [112, 76]);
const PIKE_SUR_HAUT = P([132, 104], [126, 94], [96, 60], [74, 76], [52, 92], [74, 76], [52, 92], [140, 112], [152, SOL], [141, 112], [153, SOL]);
const PIKE_SUR_BAS = P([142, 122], [132, 112], [98, 66], [74, 78], [52, 92], [74, 78], [52, 92], [128, 120], [152, SOL], [129, 120], [153, SOL]);

const ANIMS = {
  'pompes-archer': [ARCHER_HAUT, ARCHER_BAS, 2.2],
  'pistol-assiste': [PISTOL_A, PISTOL_B, 2.4],
  'bird-dog': [BIRD_A, BIRD_B, 2.4],
  'cercles-chevilles': [CHEVILLE_A, CHEVILLE_B, 1.2],
  'pompes-pike-surelevees': [PIKE_SUR_HAUT, PIKE_SUR_BAS],
  'pompes-inclinees': [INCLINE_HAUT, INCLINE_BAS],
  'pompes-pike': [PIKE_HAUT, PIKE_BAS],
  'pompes-diamant': [PLANCHE_HAUT, PLANCHE_BAS.map(([x, y], i) => (i === 7 || i === 9) ? [x + 8, y + 4] : [x, y])],
  'planche-haute': [PLANCHE_HAUT, PLANCHE_RESPIRE, 3],
  'squat-bulgare': [BULGARE_A, BULGARE_B, 2],
  'rowing-porte': [ROW_A, ROW_B],
  'rowing-porte-un-bras': [ROW_A, ROW_UN_B],
  'ytw': [VENTRE, YTW_B, 2.2],
  'superman-nage': [NAGE_A, NAGE_B, 0.9],
  'curl-serviette': [CURL_A, CURL_B],
  'anges-inverses': [ANGE_A, ANGE_B, 2.4],
  'bicyclette': [VELO_A, VELO_B, 1.6],
  'rotations-bras': [DEBOUT, BRAS_HAUT],
  'rotations-hanches': [HANCHES_A, HANCHES_B],
  'marche-genoux': [GENOU_HAUT, GENOU_HAUT_B, 1.4],
  'montees-genoux': [GENOU_HAUT, GENOU_HAUT_B, 0.7],
  'jumping-doux': [FACE, PAS_COTE],
  'jumping': [FACE, ETOILE, 0.8],
  'patineur': [PATINEUR_A, PATINEUR_B, 1],
  'mountain-climbers': [PLANCHE_HAUT, CLIMBER, 0.6],
  'burpees-sans-saut': [SQUAT, PLANCHE_HAUT, 2],
  'burpees': [SAUT, PLANCHE_HAUT, 1.6],
  'pompes-murales': [MUR_A, MUR_B],
  'pompes-genoux': [GENOUX_HAUT, GENOUX_BAS],
  'pompes': [PLANCHE_HAUT, PLANCHE_BAS],
  'pompes-declinees': [DECLINE_HAUT, DECLINE_BAS],
  'dips-chaise': [DIPS_A, DIPS_B],
  'touches-epaules': [PLANCHE_HAUT, TOUCHE, 1.2],
  'superman': [SUPERMAN_A, SUPERMAN_B],
  'squat': [DEBOUT, SQUAT],
  'squat-pause': [DEBOUT, SQUAT, 3],
  'squat-saute': [SAUT, SQUAT, 1.2],
  'fentes-arriere': [DEBOUT, FENTE_ARRIERE],
  'fentes': [DEBOUT, FENTE],
  'fentes-sautees': [FENTE, FENTE_ARRIERE.map(([x, y]) => [x, y - 10]), 1.2],
  'pont-fessier': [PONT_A, PONT_B],
  'pont-une-jambe': [PONT_A, PONT_UNE_B],
  'chaise': [CHAISE, CHAISE_B, 3],
  'mollets': [DEBOUT, POINTES],
  'gainage': [GAINAGE, GAINAGE_B, 3],
  'gainage-lateral': [GAINAGE, GAINAGE_B, 3],
  'crunch': [CRUNCH_A, CRUNCH_B],
  'releve-jambes': [JAMBES_A, JAMBES_B, 2.4],
  'etirement-quadri': [QUADRI, QUADRI.map(([x, y]) => [x, y - 1]), 4],
  'etirement-ischio': [ISCHIO, ISCHIO.map(([x, y], i) => i < 2 ? [x + 3, y + 3] : [x, y]), 4],
  'etirement-pecs': [PECS, PECS.map(([x, y], i) => i === 0 ? [x - 3, y] : [x, y]), 4],
  'posture-enfant': [ENFANT, ENFANT.map(([x, y], i) => i < 3 ? [x, y - 2] : [x, y]), 4],
  'respiration': [DEBOUT, RESPIRE_B, 5],
  'chat-vache': [QUATRE_PATTES_A, QUATRE_PATTES_B, 3],
  'fente-basse': [FENTE_BASSE, FENTE_BASSE.map(([x, y], i) => i < 3 ? [x + 3, y + 2] : [x, y]), 4],
  'etirement-epaules': [EPAULES, EPAULES.map(([x, y], i) => i === 0 ? [x - 2, y] : [x, y]), 4],
  'rotation-buste': [ASSIS, ROTATION, 4],
  'papillon': [ASSIS, ASSIS_B, 2],
};

// Accessoires : mur ou chaise.
const MUR = x => `<line class="sol" x1="${x}" y1="20" x2="${x}" y2="${SOL + 4}"/>`;
const CHAISE_DERRIERE = '<path class="sol" d="M40 100 H70 M44 100 V134 M66 100 V134 M44 100 V60"/>';
const CHAISE_PIEDS = '<path class="sol" d="M22 84 H56 M26 84 V134 M52 84 V134"/>';
const PORTE = '<path class="sol" d="M158 20 V134 M150 64 H158"/>';
const ACCESSOIRES = {
  'pompes-pike-surelevees': '<path class="sol" d="M38 92 H66 M42 92 V134 M62 92 V134"/>',
  'pistol-assiste': PORTE,
  'pompes-inclinees': '<path class="sol" d="M140 102 H170 M144 102 V134 M166 102 V134 M170 102 V60"/>',
  'squat-bulgare': '<path class="sol" d="M44 98 H74 M48 98 V134 M70 98 V134"/>',
  'rowing-porte': PORTE,
  'rowing-porte-un-bras': PORTE,
  'pompes-murales': MUR(156),
  'chaise': MUR(70),
  'dips-chaise': CHAISE_DERRIERE,
  'pompes-declinees': CHAISE_PIEDS,
  'etirement-pecs': MUR(142),
};

// Segments : [debut, fin, cote] (cote 'loin' = membre gauche, plus discret).
const SEGMENTS = [
  [1, 2, 'pres'], [2, 3, 'loin'], [3, 4, 'loin'], [2, 5, 'pres'], [5, 6, 'pres'],
  [1, 7, 'loin'], [7, 8, 'loin'], [1, 9, 'pres'], [9, 10, 'pres'],
];

function valeurs(a, b, i, k) {
  return `${a[i][k]};${b[i][k]};${a[i][k]}`;
}

export function figure(exo) {
  const anim = ANIMS[exo];
  if (!anim) return '';
  const [a, b, duree = 1.8] = anim;
  const dur = `${duree}s`;
  const anime = (attr, i, k) => `<animate attributeName="${attr}" values="${valeurs(a, b, i, k)}" dur="${dur}" repeatCount="indefinite" calcMode="spline" keyTimes="0;0.5;1" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
  const traits = SEGMENTS.map(([d, f, cote]) => `
    <line class="${cote}" x1="${a[d][0]}" y1="${a[d][1]}" x2="${a[f][0]}" y2="${a[f][1]}">
      ${anime('x1', d, 0)}${anime('y1', d, 1)}${anime('x2', f, 0)}${anime('y2', f, 1)}
    </line>`).join('');
  return `<svg class="figure" viewBox="20 0 180 140" aria-hidden="true">
    <line class="sol" x1="20" y1="${SOL + 4}" x2="200" y2="${SOL + 4}"/>
    ${ACCESSOIRES[exo] || ''}
    ${traits}
    <circle class="tete" cx="${a[0][0]}" cy="${a[0][1]}" r="10">
      ${anime('cx', 0, 0)}${anime('cy', 0, 1)}
    </circle>
  </svg>`;
}

export function aUneFigure(exo) {
  return Boolean(ANIMS[exo]);
}
