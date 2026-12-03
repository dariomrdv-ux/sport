// Logique pure : pas de DOM, pas de stockage.

export const SEANCES_POUR_MONTER = 8;
export const NIVEAU_MAX = 8;
export const SEANCES_PAR_SEMAINE = 4;
export const SEANCES_PAR_NIVEAU = 4;

export function etatInitial() {
  return {
    niveau: 1, faitesNiveau: 0, rotation: 0, historique: [],
    planning: { jours: [0, 1, 3, 4], heure: '18:00' }, // 0 = lundi
  };
}

// Une seance compte pour la semaine sauf les etirements seuls.
export const compte = h => h.type !== 'etirements' && h.type !== 'mobilite';

function indexJour(d) {
  return (d.getDay() + 6) % 7; // lundi = 0
}

// Les 7 jours de la semaine en cours, avec ce qui est fait ou prevu.
// statut : 'fait' | 'manque' | 'prevu' | 'repos'
export function planningSemaine(etat, maintenant) {
  const debut = debutSemaine(maintenant);
  const auj = indexJour(maintenant);
  const prevus = etat.planning?.jours ?? [];
  let prochaine = prochaineSeance(etat).index;

  return [0, 1, 2, 3, 4, 5, 6].map(j => {
    const date = new Date(debut);
    date.setDate(debut.getDate() + j);
    const faites = etat.historique.filter(h => compte(h) && memeJour(new Date(h.date), date));
    const base = { jour: j, date, aujourdhui: j === auj };
    if (faites.length) {
      const der = faites[faites.length - 1];
      return { ...base, statut: 'fait', seance: der.index ?? null, nom: der.nom ?? null };
    }
    if (!prevus.includes(j)) return { ...base, statut: 'repos', seance: null };
    if (j < auj) return { ...base, statut: 'manque', seance: null };
    const seance = prochaine;
    prochaine = (prochaine + 1) % SEANCES_PAR_NIVEAU;
    return { ...base, statut: 'prevu', seance };
  });
}

export function changerJour(etat, j) {
  const jours = etat.planning.jours.includes(j)
    ? etat.planning.jours.filter(x => x !== j)
    : [...etat.planning.jours, j].sort((a, b) => a - b);
  return { ...etat, planning: { ...etat.planning, jours } };
}

// Totaux, serie de semaines completes, seances groupees par semaine.
export function statsHistorique(historique, maintenant) {
  const parSemaine = new Map();
  for (const h of historique) {
    const cle = debutSemaine(new Date(h.date)).getTime();
    if (!parSemaine.has(cle)) parSemaine.set(cle, []);
    parSemaine.get(cle).push(h);
  }
  const semaines = [...parSemaine.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([cle, seances]) => ({
      debut: new Date(cle),
      seances: [...seances].sort((a, b) => new Date(b.date) - new Date(a.date)),
    }));

  // Serie : semaines consecutives avec 4 seances ou plus.
  // La semaine en cours compte seulement si deja complete.
  let serie = 0;
  const d = debutSemaine(maintenant);
  const nb = t => (parSemaine.get(t) || []).filter(compte).length;
  if (nb(d.getTime()) >= SEANCES_PAR_SEMAINE) serie++;
  for (;;) {
    d.setDate(d.getDate() - 7);
    if (nb(d.getTime()) >= SEANCES_PAR_SEMAINE) serie++;
    else break;
  }

  return {
    total: historique.length,
    dureeTotale: historique.reduce((s, h) => s + (h.duree || 0), 0),
    serie,
    semaines,
  };
}

// Transforme une seance en liste d'etapes a enchainer.
export function etapesSeance(seance, echauffement, calme) {
  const etapes = [];
  for (const e of echauffement) etapes.push({ type: 'echauffement', ...e });

  const n = seance.exos.length;
  for (let t = 1; t <= seance.tours; t++) {
    seance.exos.forEach((e, i) => {
      etapes.push({ type: 'exo', ...e, tour: t, toursTotal: seance.tours });
      const dernierTour = t === seance.tours;
      const dernierExo = i === n - 1;
      if (dernierTour && dernierExo) return;
      // e.repos : repos propre a l'exo (plus court si l'exo suivant travaille d'autres muscles).
      const duree = dernierExo ? seance.reposTour : (e.repos ?? seance.reposExo);
      if (duree > 0) {
        const suivant = seance.exos[dernierExo ? 0 : i + 1].exo;
        etapes.push({ type: 'repos', duree, suivant, ...(dernierExo ? { entreTours: true } : {}) });
      }
    });
  }

  for (const e of calme) etapes.push({ type: 'calme', ...e });
  return etapes;
}

// Lundi 00:00 heure locale de la semaine de `date`.
export function debutSemaine(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jour = (d.getDay() + 6) % 7; // lundi = 0
  d.setDate(d.getDate() - jour);
  return d;
}

function memeJour(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

export function statsSemaine(historique, maintenant) {
  const debut = debutSemaine(maintenant);
  const fin = new Date(debut);
  fin.setDate(fin.getDate() + 7);
  const jours = [false, false, false, false, false, false, false];
  let faites = 0;
  let faiteAujourdhui = false;
  for (const h of historique) {
    const d = new Date(h.date);
    if (!compte(h) || d < debut || d >= fin) continue;
    faites++;
    jours[(d.getDay() + 6) % 7] = true;
    if (memeJour(d, maintenant)) faiteAujourdhui = true;
  }
  return { faites, jours, faiteAujourdhui };
}

export function prochaineSeance(etat) {
  return { niveau: etat.niveau, index: etat.rotation % SEANCES_PAR_NIVEAU };
}

export function peutMonter(etat) {
  return etat.niveau < NIVEAU_MAX && etat.faitesNiveau >= SEANCES_POUR_MONTER;
}

export function finirSeance(etat, date, dureeSec) {
  const { niveau, index } = prochaineSeance(etat);
  return {
    ...etat,
    faitesNiveau: etat.faitesNiveau + 1,
    rotation: etat.rotation + 1,
    historique: [...etat.historique, { date: date.toISOString(), niveau, index, duree: dureeSec }],
  };
}

export function changerNiveau(etat, delta) {
  const niveau = Math.min(NIVEAU_MAX, Math.max(1, etat.niveau + delta));
  const niveauMax = Math.max(etat.niveauMax || 1, niveau);
  return { ...etat, niveau, niveauMax, faitesNiveau: 0, rotation: 0, ajust: 0, bonusExo: {} };
}

// ---------- Ressenti : trop facile / trop dur ----------

export const AJUST_MAX = 3;

// Chaque cran = 10 % de reps ou de temps en plus (ou en moins).
export function ajusterSeance(seance, ajust) {
  if (!ajust) return seance;
  const f = 1 + 0.1 * ajust;
  return {
    ...seance,
    exos: seance.exos.map(e => e.duree
      ? { ...e, duree: Math.max(10, Math.round((e.duree * f) / 5) * 5) }
      : { ...e, reps: Math.max(1, Math.round(e.reps * f)) }),
  };
}

export function donnerRessenti(etat, ressenti) {
  const delta = ressenti === 'facile' ? 1 : ressenti === 'dur' ? -1 : 0;
  const ajust = Math.max(-AJUST_MAX, Math.min(AJUST_MAX, (etat.ajust || 0) + delta));
  const historique = [...etat.historique];
  if (historique.length) historique[historique.length - 1] = { ...historique[historique.length - 1], ressenti };
  return { ...etat, ajust, historique };
}

// ---------- Seances bonus (express, ciblees, etirements) ----------

// Ne fait pas avancer le programme : seulement l'historique.
export function enregistrerBonus(etat, { type, nom }, date, dureeSec) {
  return {
    ...etat,
    historique: [...etat.historique, { date: date.toISOString(), niveau: etat.niveau, type, nom, duree: dureeSec }],
  };
}

// ---------- Badges ----------

function serieMax(historique) {
  const semaines = new Map();
  for (const h of historique.filter(compte)) {
    const t = debutSemaine(new Date(h.date)).getTime();
    semaines.set(t, (semaines.get(t) || 0) + 1);
  }
  const pleines = [...semaines.entries()].filter(([, n]) => n >= SEANCES_PAR_SEMAINE).map(([t]) => t).sort((a, b) => a - b);
  let max = 0, cour = 0, prec = null;
  for (const t of pleines) {
    const suite = prec !== null && Math.round((t - prec) / (7 * 86400000)) === 1;
    cour = suite ? cour + 1 : 1;
    max = Math.max(max, cour);
    prec = t;
  }
  return max;
}

export function listeBadges(etat) {
  const h = etat.historique;
  const prog = h.filter(compte);
  const heures = h.reduce((s, x) => s + (x.duree || 0), 0) / 3600;
  const niveauMax = Math.max(etat.niveauMax || 1, etat.niveau, ...h.map(x => x.niveau || 1));
  const serie = serieMax(h);
  const heureDe = x => new Date(x.date).getHours();
  const bonus = h.filter(x => x.type && x.type !== 'etirements').length;
  const def = [
    ['premiere', 'Premier pas', 'Faire ta première séance', prog.length >= 1],
    ['dix', 'Lancé', '10 séances', prog.length >= 10],
    ['vingtcinq', 'Régulier', '25 séances', prog.length >= 25],
    ['cinquante', 'Solide', '50 séances', prog.length >= 50],
    ['cent', 'Machine', '100 séances', prog.length >= 100],
    ['semaine', 'Semaine parfaite', '4 séances dans une semaine', serie >= 1],
    ['serie4', 'Un mois carré', '4 semaines parfaites de suite', serie >= 4],
    ['serie12', 'Inarrêtable', '12 semaines parfaites de suite', serie >= 12],
    ['niveau3', 'Intermédiaire', 'Atteindre le niveau 3', niveauMax >= 3],
    ['niveau6', 'Expert', 'Atteindre le niveau 6', niveauMax >= 6],
    ['niveau8', 'Maître', 'Atteindre le niveau 8', niveauMax >= 8],
    ['heures5', '5 heures', '5 heures de sport au total', heures >= 5],
    ['heures20', '20 heures', '20 heures de sport au total', heures >= 20],
    ['matin', 'Lève-tôt', 'Une séance avant 8 h', prog.some(x => heureDe(x) < 8)],
    ['soir', 'Oiseau de nuit', 'Une séance après 21 h', prog.some(x => heureDe(x) >= 21)],
    ['bonus', 'Bonus', '5 séances bonus', bonus >= 5],
    ['etirements', 'Souple', '5 séances d\'étirements', h.filter(x => x.type === 'etirements').length >= 5],
    ['record', 'Testé', 'Faire un test de records', (etat.records || []).length >= 1],
  ];
  return def.map(([id, nom, desc, obtenu]) => ({ id, nom, desc, obtenu }));
}

export function nouveauxBadges(avant, apres) {
  const deja = new Set(listeBadges(avant).filter(b => b.obtenu).map(b => b.id));
  return listeBadges(apres).filter(b => b.obtenu && !deja.has(b.id));
}

// ---------- Records ----------

export const JOURS_ENTRE_TESTS = 28;

export function ajouterRecord(etat, r) {
  return { ...etat, records: [...(etat.records || []), r] };
}

export function meilleursRecords(records = []) {
  const max = k => records.reduce((m, r) => Math.max(m, r[k] || 0), 0);
  return { pompes: max('pompes'), gainage: max('gainage'), squats: max('squats') };
}

export function testDu(etat, maintenant) {
  const r = etat.records || [];
  if (!r.length) return true;
  const der = Math.max(...r.map(x => new Date(x.date).getTime()));
  return (maintenant - der) / 86400000 >= JOURS_ENTRE_TESTS;
}

// ---------- Graphique ----------

// n dernieres semaines, de la plus ancienne a la plus recente.
export function semainesGraphique(historique, maintenant, n = 12) {
  const fin = debutSemaine(maintenant);
  const res = [];
  for (let i = n - 1; i >= 0; i--) {
    const debut = new Date(fin);
    debut.setDate(fin.getDate() - 7 * i);
    const t = debut.getTime();
    const dans = historique.filter(h => debutSemaine(new Date(h.date)).getTime() === t);
    res.push({
      debut,
      seances: dans.filter(compte).length,
      minutes: Math.round(dans.reduce((s, h) => s + (h.duree || 0), 0) / 60),
    });
  }
  return res;
}

// ---------- Sauvegarde ----------

export function exporter(etat) {
  return JSON.stringify({ app: 'sport-maison', version: 1, date: new Date().toISOString(), etat }, null, 1);
}

export function importer(texte) {
  const d = JSON.parse(texte);
  const e = d?.etat;
  if (d?.app !== 'sport-maison' || !e) throw new Error('Ce fichier ne vient pas de l\'appli.');
  if (!Number.isInteger(e.niveau) || e.niveau < 1 || e.niveau > NIVEAU_MAX) throw new Error('Niveau invalide.');
  if (!Array.isArray(e.historique) || e.historique.some(h => isNaN(new Date(h?.date)))) throw new Error('Historique invalide.');
  return { ...etatInitial(), ...e };
}

// ---------- Remplacement d'exercice ----------

// Remplace l'exo d'une etape. Convertit reps <-> temps si le nouvel exo
// se fait naturellement autrement (environ 3 s par repetition).
export function remplacer(etape, nouveau, estTemps) {
  const res = { ...etape, exo: nouveau };
  if (etape.duree !== undefined) {
    // Temps garde si le nouvel exo se fait au temps, ou si l'ancien n'etait pas un exo au temps.
    if (estTemps(nouveau) || !estTemps(etape.exo)) return res;
    delete res.duree;
    res.reps = Math.max(1, Math.round(etape.duree / 3));
    return res;
  }
  if (!estTemps(nouveau)) return res;
  delete res.reps;
  res.duree = Math.max(10, Math.round((etape.reps * 3) / 5) * 5);
  return res;
}

export function appliquerRemplacements(seance, remplacements, estTemps) {
  if (!remplacements || !Object.keys(remplacements).length) return seance;
  return { ...seance, exos: seance.exos.map(e => remplacements[e.exo] ? remplacer(e, remplacements[e.exo], estTemps) : e) };
}

// ---------- XP et rangs ----------

export const RANGS = [
  ['Bronze', 0], ['Argent', 1500], ['Or', 5000], ['Platine', 12000], ['Diamant', 25000], ['Légende', 50000],
];

export function xpTotal(etat) {
  const minutes = etat.historique.reduce((s, h) => s + Math.round((h.duree || 0) / 60), 0);
  return minutes * 10 + etat.historique.filter(compte).length * 50 + (etat.records || []).length * 100;
}

export function xpSeance(h) {
  return Math.round((h.duree || 0) / 60) * 10 + (compte(h) ? 50 : 0);
}

export function rangDe(xp) {
  let i = 0;
  while (i + 1 < RANGS.length && xp >= RANGS[i + 1][1]) i++;
  const [nom, min] = RANGS[i];
  const suivant = RANGS[i + 1];
  return {
    nom, xp, min,
    prochain: suivant ? suivant[0] : null,
    max: suivant ? suivant[1] : null,
    pct: suivant ? Math.round(((xp - min) / (suivant[1] - min)) * 100) : 100,
  };
}

// ---------- Calendrier de regularite ----------

// n semaines (la derniere = semaine en cours), 7 jours chacune.
export function calendrier(historique, maintenant, n = 26) {
  const parJour = new Map();
  for (const h of historique) {
    const d = new Date(h.date);
    const cle = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    parJour.set(cle, (parJour.get(cle) || 0) + (h.duree || 0));
  }
  const fin = debutSemaine(maintenant);
  const auj = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()).getTime();
  const semaines = [];
  for (let w = n - 1; w >= 0; w--) {
    const jours = [];
    for (let j = 0; j < 7; j++) {
      const date = new Date(fin);
      date.setDate(fin.getDate() - 7 * w + j);
      jours.push({ date, minutes: Math.round((parJour.get(date.getTime()) || 0) / 60), futur: date.getTime() > auj });
    }
    semaines.push(jours);
  }
  return semaines;
}

// ---------- Calories ----------

export const POIDS_DEFAUT = 70;

// Equivalent metabolique (MET) par type de seance.
function met(h) {
  if (h.type === 'etirements') return 2.5;
  if (h.type === 'abdos') return 4;
  if (h.type === 'express') return 7;
  if (h.type === 'haut') return 5;
  if (h.type === 'jambes') return 6;
  return 5 + 0.4 * (h.niveau || 1);
}

export function calories(h, poids) {
  return Math.round(met(h) * (poids || POIDS_DEFAUT) * ((h.duree || 0) / 3600));
}

export function poidsActuel(mesures = []) {
  const avec = mesures.filter(m => m.poids).sort((a, b) => new Date(a.date) - new Date(b.date));
  return avec.length ? avec[avec.length - 1].poids : null;
}

// ---------- Effort et conseil de repos ----------

export function donnerEffort(etat, effort) {
  const historique = [...etat.historique];
  if (historique.length) historique[historique.length - 1] = { ...historique[historique.length - 1], effort };
  return { ...etat, historique };
}

// Conseille un jour de repos de plus si la derniere seance etait a 10,
// ou si les 3 dernieres notees font 8,5 de moyenne ou plus.
export function conseilRepos(historique) {
  const notes = historique.filter(h => h.effort).slice(-3).map(h => h.effort);
  if (!notes.length) return false;
  if (notes[notes.length - 1] >= 10) return true;
  return notes.length === 3 && notes.reduce((a, b) => a + b, 0) / 3 >= 8.5;
}

// ---------- Mesures du corps ----------

export function ajouterMesure(etat, m) {
  const propre = Object.fromEntries(Object.entries(m).filter(([, v]) => v !== null && v !== undefined && v !== ''));
  return { ...etat, mesures: [...(etat.mesures || []), propre] };
}

// ---------- Semaine de recup ----------

export const CYCLE_RECUP = 6;

// Toutes les 6 semaines d'entrainement, une semaine allegee.
// ignoree : debut (ms) d'une semaine de recup que l'utilisateur a refusee.
export function semaineRecup(historique, maintenant, ignoree = null) {
  const cette = debutSemaine(maintenant).getTime();
  if (ignoree === cette) return false;
  const avant = new Set(historique.filter(compte).map(h => debutSemaine(new Date(h.date)).getTime()).filter(t => t < cette));
  return avant.size > 0 && (avant.size + 1) % CYCLE_RECUP === 0;
}

// Un tour de moins et 20 % de volume en moins.
export function alleger(seance) {
  return { ...ajusterSeance(seance, -2), tours: Math.max(1, seance.tours - 1) };
}

// ---------- Finishers ----------

export function enregistrerFinisher(etat, resultat) {
  const historique = [...etat.historique];
  if (historique.length) historique[historique.length - 1] = { ...historique[historique.length - 1], finisher: resultat };
  return { ...etat, historique };
}

export function meilleurFinisher(historique, exo) {
  return historique.reduce((m, h) => (h.finisher?.exo === exo ? Math.max(m, h.finisher.score) : m), 0);
}

// ---------- Test de niveau au depart ----------

// Seuils (niveau 1 a 6) pour chaque test. On garde la mediane des trois.
const SEUILS = {
  pompes: [1, 6, 13, 21, 31],   // pompes classiques d'affilee
  squats: [20, 30, 40, 50, 60],  // squats en 1 minute
  gainage: [20, 40, 60, 90, 120], // secondes
};

function niveauPour(valeur, seuils) {
  let n = 1;
  for (const s of seuils) if (valeur >= s) n++;
  return n;
}

export function niveauDepuisTest(r) {
  const n = ['pompes', 'squats', 'gainage'].map(k => niveauPour(r[k] || 0, SEUILS[k])).sort((a, b) => a - b);
  return n[1];
}

// ---------- Progression par exercice (double progression) ----------

export const BONUS_MAX = 5;

// series : [{ exo, cible, faites }] pour les exos aux repetitions de la seance.
// Toutes les series reussies : +1 rep la prochaine fois. Plus de la moitie ratees : -1.
export function progressionExos(bonus = {}, series) {
  const res = { ...bonus };
  const parExo = new Map();
  for (const x of series) {
    if (!parExo.has(x.exo)) parExo.set(x.exo, []);
    parExo.get(x.exo).push(x);
  }
  for (const [exo, liste] of parExo) {
    const ratees = liste.filter(x => x.faites < x.cible).length;
    let delta = 0;
    if (ratees === 0) delta = 1;
    else if (ratees > liste.length / 2) delta = -1;
    const v = Math.max(-BONUS_MAX, Math.min(BONUS_MAX, (res[exo] || 0) + delta));
    if (v) res[exo] = v; else delete res[exo];
  }
  return res;
}

export function appliquerBonusExo(seance, bonus) {
  if (!bonus || !Object.keys(bonus).length) return seance;
  return { ...seance, exos: seance.exos.map(e => (e.reps && bonus[e.exo]) ? { ...e, reps: Math.max(1, e.reps + bonus[e.exo]) } : e) };
}

// ---------- Muscles travailles ----------

// exos : liste des exos faits (un element par serie). musclesDe : id -> muscles.
export function compterMuscles(exos, musclesDe) {
  const res = {};
  for (const id of exos) for (const m of musclesDe(id)) res[m] = (res[m] || 0) + 1;
  return res;
}

export function musclesSemaine(historique, maintenant) {
  const debut = debutSemaine(maintenant).getTime();
  const fin = debut + 7 * 86400000;
  const res = {};
  for (const h of historique) {
    const t = new Date(h.date).getTime();
    if (t < debut || t >= fin || !h.muscles) continue;
    for (const [m, n] of Object.entries(h.muscles)) res[m] = (res[m] || 0) + n;
  }
  return res;
}

// ---------- Bilans semaine et mois ----------

export function bilanPeriode(historique, debut, fin) {
  const dans = historique.filter(h => { const d = new Date(h.date); return d >= debut && d < fin; });
  return {
    debut, fin,
    seances: dans.filter(compte).length,
    minutes: Math.round(dans.reduce((t, h) => t + (h.duree || 0), 0) / 60),
    finishers: dans.filter(h => h.finisher).length,
  };
}

export function bilans(etat, maintenant) {
  const s0 = debutSemaine(maintenant);
  const s1 = new Date(s0); s1.setDate(s0.getDate() + 7);
  const sp = new Date(s0); sp.setDate(s0.getDate() - 7);
  const m0 = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
  const m1 = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 1);
  const mp = new Date(maintenant.getFullYear(), maintenant.getMonth() - 1, 1);
  const h = etat.historique;
  return {
    semaine: { actuel: bilanPeriode(h, s0, s1), precedent: bilanPeriode(h, sp, s0) },
    mois: { actuel: bilanPeriode(h, m0, m1), precedent: bilanPeriode(h, mp, m0) },
  };
}

// ---------- Objectifs perso ----------

export const TYPES_OBJECTIF = {
  pompes: 'Pompes d\'affilée',
  gainage: 'Gainage (secondes)',
  squats: 'Squats en 1 minute',
  poids: 'Poids (kg)',
  seances: 'Séances ce mois-ci',
};

export function ajouterObjectif(etat, obj) {
  return { ...etat, objectifs: [...(etat.objectifs || []), { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...obj }] };
}

export function supprimerObjectif(etat, id) {
  return { ...etat, objectifs: (etat.objectifs || []).filter(o => o.id !== id) };
}

export function progressionObjectif(obj, etat, maintenant) {
  let actuel = 0, pct = 0;
  if (obj.type === 'poids') {
    actuel = poidsActuel(etat.mesures) ?? obj.depart;
    const total = obj.depart - obj.cible;
    pct = total ? ((obj.depart - actuel) / total) * 100 : 100;
  } else {
    if (obj.type === 'seances') {
      const m0 = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
      const m1 = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 1);
      actuel = bilanPeriode(etat.historique, m0, m1).seances;
    } else {
      actuel = meilleursRecords(etat.records)[obj.type] || 0;
    }
    pct = obj.cible ? (actuel / obj.cible) * 100 : 0;
  }
  pct = Math.max(0, Math.min(100, Math.round(pct)));
  return { actuel, pct, atteint: pct >= 100 };
}

// ---------- Defi 30 jours ----------

// Un jour de repos tous les 7 jours, comme dans les defis classiques.
export const DEFIS = {
  pompes: { nom: 'Pompes', exo: 'pompes', unite: 'pompes', depart: 5, pas: 1 },
  squats: { nom: 'Squats', exo: 'squat', unite: 'squats', depart: 15, pas: 2 },
  gainage: { nom: 'Gainage', exo: 'gainage', unite: 's', depart: 20, pas: 4 },
};
export const DUREE_DEFI = 30;

export function cibleDefi(type, jour) {
  if (jour % 7 === 0) return 0;
  const d = DEFIS[type];
  return d.depart + d.pas * (jour - 1);
}

export function jourDefi(defi, maintenant) {
  const a = new Date(defi.debut);
  const j0 = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const j1 = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
  return Math.round((j1 - j0) / 86400000) + 1;
}

export function validerDefi(etat, maintenant) {
  const jour = jourDefi(etat.defi, maintenant);
  if (etat.defi.faits.includes(jour) || jour > DUREE_DEFI) return etat;
  return { ...etat, defi: { ...etat.defi, faits: [...etat.defi.faits, jour] } };
}

// ---------- Reprise d'une seance interrompue ----------

export const REPRISE_MAX_MS = 3 * 3600 * 1000;

export function repriseValide(sauvegarde, maintenant) {
  return Boolean(sauvegarde) && maintenant.getTime() - sauvegarde.maj < REPRISE_MAX_MS;
}
