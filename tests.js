import {
  etapesSeance, debutSemaine, statsSemaine, prochaineSeance,
  peutMonter, finirSeance, changerNiveau, etatInitial, SEANCES_POUR_MONTER,
  planningSemaine, statsHistorique, changerJour,
  ajusterSeance, donnerRessenti, enregistrerBonus, compte,
  listeBadges, nouveauxBadges, meilleursRecords, testDu, ajouterRecord,
  semainesGraphique, exporter, importer,
  remplacer, appliquerRemplacements, xpTotal, rangDe, calendrier,
  calories, poidsActuel, conseilRepos, ajouterMesure, donnerEffort,
  semaineRecup, alleger, enregistrerFinisher, meilleurFinisher,
  niveauDepuisTest, progressionExos, appliquerBonusExo, compterMuscles, musclesSemaine,
  bilanPeriode, bilans, progressionObjectif, ajouterObjectif, DEFIS, cibleDefi, jourDefi, validerDefi,
  repriseValide,
} from './logique.js';
import { NIVEAUX, EXOS, ECHAUFFEMENT, CALME, seancesBonus, TEST_RECORDS, alternatives, estTemps, MUSCLES, FINISHERS, FICHES, DOULEURS, SANS_SAUT } from './programme.js';
import { aUneFigure, figure } from './figures.js';

const resultats = [];
function test(nom, fn) {
  try { fn(); resultats.push({ nom, ok: true }); }
  catch (e) { resultats.push({ nom, ok: false, err: e.message }); }
}
function egal(a, b, msg = '') {
  const sa = JSON.stringify(a), sb = JSON.stringify(b);
  if (sa !== sb) throw new Error(`${msg} attendu ${sb}, obtenu ${sa}`);
}

const T_ECH = [{ exo: 'jumping', duree: 30 }];
const T_CALME = [{ exo: 'etirement', duree: 40 }];
const seance = {
  id: '1A', nom: 'Test', tours: 2, reposExo: 20, reposTour: 60,
  exos: [{ exo: 'squat', reps: 10 }, { exo: 'gainage', duree: 30 }],
};

test('etapesSeance : ordre complet', () => {
  const e = etapesSeance(seance, T_ECH, T_CALME);
  egal(e.map(x => x.type), [
    'echauffement',
    'exo', 'repos', 'exo', 'repos',
    'exo', 'repos', 'exo',
    'calme',
  ]);
});

test('etapesSeance : repos entre tours plus long', () => {
  const e = etapesSeance(seance, T_ECH, T_CALME);
  egal(e[2].duree, 20);
  egal(e[4].duree, 60, 'repos tour');
});

test('etapesSeance : repos annonce exo suivant', () => {
  const e = etapesSeance(seance, T_ECH, T_CALME);
  egal(e[2].suivant, 'gainage');
  egal(e[4].suivant, 'squat');
});

test('etapesSeance : tours numerotes', () => {
  const e = etapesSeance(seance, T_ECH, T_CALME).filter(x => x.type === 'exo');
  egal(e.map(x => x.tour), [1, 1, 2, 2]);
  egal(e[0].toursTotal, 2);
  egal(e[0].reps, 10);
  egal(e[1].duree, 30);
});

test('etapesSeance : repos 0 ignore', () => {
  const s = { ...seance, reposExo: 0 };
  const e = etapesSeance(s, [], []);
  egal(e.map(x => x.type), ['exo', 'exo', 'repos', 'exo', 'exo']);
});

test('debutSemaine : lundi 00:00', () => {
  const d = debutSemaine(new Date(2026, 11, 3, 15, 30)); // jeudi 3 dec
  egal([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()], [2026, 10, 30, 0]); // lundi 30 nov
});

test('debutSemaine : dimanche -> lundi precedent', () => {
  const d = debutSemaine(new Date(2026, 11, 6, 23, 0)); // dimanche 6 dec
  egal(d.getDate(), 30);
  egal(d.getMonth(), 10);
});

test('statsSemaine : compte seulement cette semaine', () => {
  const maintenant = new Date(2026, 11, 3, 18, 0); // jeudi
  const h = [
    { date: new Date(2026, 10, 29, 10).toISOString() }, // dimanche passe
    { date: new Date(2026, 11, 1, 10).toISOString() },  // mardi
    { date: new Date(2026, 11, 3, 8).toISOString() },   // jeudi
  ];
  const s = statsSemaine(h, maintenant);
  egal(s.faites, 2);
  egal(s.jours, [false, true, false, true, false, false, false]);
  egal(s.faiteAujourdhui, true);
});

test('statsSemaine : vide', () => {
  const s = statsSemaine([], new Date(2026, 11, 3));
  egal(s.faites, 0);
  egal(s.faiteAujourdhui, false);
});

test('etatInitial : niveau 1', () => {
  const e = etatInitial();
  egal([e.niveau, e.faitesNiveau, e.rotation, e.historique.length], [1, 0, 0, 0]);
});

test('finirSeance : avance rotation et compteur', () => {
  let e = etatInitial();
  e = finirSeance(e, new Date(2026, 11, 3), 1500);
  egal([e.faitesNiveau, e.rotation, e.historique.length], [1, 1, 1]);
  egal(e.historique[0].niveau, 1);
  egal(e.historique[0].index, 0);
  egal(e.historique[0].duree, 1500);
});

test('finirSeance : ne modifie pas l etat passe', () => {
  const e = etatInitial();
  finirSeance(e, new Date(), 100);
  egal(e.historique.length, 0);
});

test('prochaineSeance : tourne sur 4', () => {
  let e = etatInitial();
  const vus = [];
  for (let i = 0; i < 5; i++) { vus.push(prochaineSeance(e).index); e = finirSeance(e, new Date(), 1); }
  egal(vus, [0, 1, 2, 3, 0]);
});

test('peutMonter : apres 8 seances', () => {
  let e = etatInitial();
  for (let i = 0; i < SEANCES_POUR_MONTER - 1; i++) e = finirSeance(e, new Date(), 1);
  egal(peutMonter(e), false);
  e = finirSeance(e, new Date(), 1);
  egal(peutMonter(e), true);
});

test('peutMonter : jamais au niveau max (8)', () => {
  const e = { ...etatInitial(), niveau: 8, faitesNiveau: 20 };
  egal(peutMonter(e), false);
});

test('changerNiveau : remet compteurs et borne 1..8', () => {
  let e = { ...etatInitial(), niveau: 2, faitesNiveau: 8, rotation: 3 };
  e = changerNiveau(e, 1);
  egal([e.niveau, e.faitesNiveau, e.rotation], [3, 0, 0]);
  egal(changerNiveau({ ...e, niveau: 1 }, -1).niveau, 1);
  egal(changerNiveau({ ...e, niveau: 8 }, 1).niveau, 8);
});

test('programme : 8 niveaux x 4 seances, exos connus', () => {
  egal(NIVEAUX.length, 8);
  const inconnus = [];
  const voir = id => { if (!EXOS[id]) inconnus.push(id); };
  ECHAUFFEMENT.forEach(e => voir(e.exo));
  CALME.forEach(e => voir(e.exo));
  NIVEAUX.forEach(n => {
    egal(n.seances.length, 4);
    n.seances.forEach(s => s.exos.forEach(e => voir(e.exo)));
  });
  egal(inconnus, []);
});

test('programme : plus dur a chaque niveau', () => {
  for (let i = 1; i < NIVEAUX.length; i++) {
    const a = NIVEAUX[i - 1].seances[0], b = NIVEAUX[i].seances[0];
    if (!(b.tours >= a.tours)) throw new Error('niveau ' + (i + 1));
  }
});

// ---- Planning ----
const JEUDI = new Date(2026, 11, 3, 12, 0); // semaine du lundi 30 nov

test('etatInitial : planning par defaut L M J V a 18:00', () => {
  egal(etatInitial().planning, { jours: [0, 1, 3, 4], heure: '18:00' });
});

test('planningSemaine : fait / manque / prevu / repos', () => {
  const e = {
    ...etatInitial(),
    rotation: 1,
    historique: [{ date: new Date(2026, 10, 30, 18).toISOString(), niveau: 1, index: 0, duree: 900 }],
  };
  const p = planningSemaine(e, JEUDI);
  egal(p.map(j => j.statut), ['fait', 'manque', 'repos', 'prevu', 'prevu', 'repos', 'repos']);
  egal(p.map(j => j.seance), [0, null, null, 1, 2, null, null]);
  egal(p[3].aujourdhui, true);
});

test('planningSemaine : seance faite un jour de repos compte', () => {
  const e = {
    ...etatInitial(),
    rotation: 1,
    historique: [{ date: new Date(2026, 11, 2, 9).toISOString(), niveau: 1, index: 0, duree: 900 }],
  };
  const p = planningSemaine(e, JEUDI);
  egal(p[2].statut, 'fait');
  egal(p[2].seance, 0);
});

test('planningSemaine : rotation boucle apres D', () => {
  const e = { ...etatInitial(), rotation: 3 };
  const p = planningSemaine(e, new Date(2026, 10, 30, 8)); // lundi
  egal(p.filter(j => j.statut === 'prevu').map(j => j.seance), [3, 0, 1, 2]);
});

test('changerJour : ajoute, retire, garde trie', () => {
  let e = etatInitial();
  e = changerJour(e, 2);
  egal(e.planning.jours, [0, 1, 2, 3, 4]);
  e = changerJour(e, 0);
  egal(e.planning.jours, [1, 2, 3, 4]);
});

test('statsHistorique : totaux et semaines groupees', () => {
  const h = [
    { date: new Date(2026, 10, 24).toISOString(), duree: 600 },
    { date: new Date(2026, 11, 1).toISOString(), duree: 900 },
    { date: new Date(2026, 11, 3).toISOString(), duree: 1200 },
  ];
  const s = statsHistorique(h, JEUDI);
  egal(s.total, 3);
  egal(s.dureeTotale, 2700);
  egal(s.semaines.length, 2);
  egal(s.semaines[0].seances.length, 2, 'semaine recente en premier');
  egal(s.semaines[0].seances[0].duree, 1200, 'seance recente en premier');
});

test('statsHistorique : serie de semaines a 4 seances', () => {
  const h = [];
  const ajoute = (m, j) => h.push({ date: new Date(2026, m, j, 10).toISOString(), duree: 1 });
  [16, 17, 19, 20].forEach(j => ajoute(10, j)); // sem 16 nov : 4
  [23, 24, 26, 27].forEach(j => ajoute(10, j)); // sem 23 nov : 4
  ajoute(10, 30);                                 // sem en cours : 1
  egal(statsHistorique(h, JEUDI).serie, 2);
  [1, 2, 3].forEach(j => ajoute(11, j));          // sem en cours : 4
  egal(statsHistorique(h, JEUDI).serie, 3);
});

test('statsHistorique : serie cassee par une semaine faible', () => {
  const h = [];
  const ajoute = (m, j) => h.push({ date: new Date(2026, m, j, 10).toISOString(), duree: 1 });
  [16, 17, 19, 20].forEach(j => ajoute(10, j));
  [23, 24].forEach(j => ajoute(10, j));
  egal(statsHistorique(h, JEUDI).serie, 0);
});

// ---- Ressenti / ajustement ----
test('ajusterSeance : +10 % par cran, arrondis', () => {
  const s = ajusterSeance(seance, 2);
  egal(s.exos[0].reps, 12);       // 10 * 1.2
  egal(s.exos[1].duree, 35);      // 30 * 1.2 = 36 -> multiple de 5
  egal(ajusterSeance(seance, 0), seance);
});

test('ajusterSeance : jamais sous 1 rep ni 10 s', () => {
  const s = ajusterSeance({ ...seance, exos: [{ exo: 'a', reps: 1 }, { exo: 'b', duree: 10 }] }, -3);
  egal([s.exos[0].reps, s.exos[1].duree], [1, 10]);
});

test('donnerRessenti : facile monte, dur baisse, borne -3..3, note la seance', () => {
  let e = finirSeance(etatInitial(), new Date(), 100);
  e = donnerRessenti(e, 'facile');
  egal(e.ajust, 1);
  egal(e.historique[0].ressenti, 'facile');
  e = donnerRessenti(donnerRessenti(e, 'dur'), 'dur');
  egal(e.ajust, -1);
  for (let i = 0; i < 5; i++) e = donnerRessenti(e, 'dur');
  egal(e.ajust, -3);
  egal(donnerRessenti(e, 'bien').ajust, -3);
});

test('changerNiveau : remet l ajustement a zero et retient le niveau max', () => {
  const e = changerNiveau({ ...etatInitial(), ajust: 2 }, 2);
  egal([e.ajust, e.niveauMax], [0, 3]);
  egal(changerNiveau(e, -1).niveauMax, 3);
});

// ---- Seances bonus ----
test('enregistrerBonus : historique sans toucher a la progression', () => {
  const e = enregistrerBonus(etatInitial(), { type: 'express', nom: 'Express' }, new Date(2026, 11, 2), 600);
  egal([e.faitesNiveau, e.rotation, e.historique.length], [0, 0, 1]);
  egal(e.historique[0].type, 'express');
  egal(e.historique[0].nom, 'Express');
});

test('etirements : ne comptent pas dans la semaine', () => {
  let e = enregistrerBonus(etatInitial(), { type: 'etirements', nom: 'Etirements' }, new Date(2026, 11, 2, 10), 480);
  egal(statsSemaine(e.historique.filter(compte), JEUDI).faites, 0);
  egal(planningSemaine(e, JEUDI)[2].statut, 'repos');
  e = enregistrerBonus(e, { type: 'express', nom: 'Express' }, new Date(2026, 11, 2, 18), 600);
  egal(planningSemaine(e, JEUDI)[2].statut, 'fait');
  egal(planningSemaine(e, JEUDI)[2].nom, 'Express');
});

// ---- Badges ----
test('listeBadges : premiere seance et semaine parfaite', () => {
  const h = [1, 2, 3, 4].map(j => ({ date: new Date(2026, 10, 23 + j - 1, 18).toISOString(), duree: 900, niveau: 1, index: 0 }));
  const b = listeBadges({ ...etatInitial(), historique: h });
  const obtenu = id => b.find(x => x.id === id).obtenu;
  egal([obtenu('premiere'), obtenu('semaine'), obtenu('dix'), obtenu('niveau3')], [true, true, false, false]);
});

test('listeBadges : horaires matin et soir', () => {
  const h = [{ date: new Date(2026, 10, 2, 7, 30).toISOString(), duree: 1 }, { date: new Date(2026, 10, 3, 21, 30).toISOString(), duree: 1 }];
  const b = listeBadges({ ...etatInitial(), historique: h });
  egal([b.find(x => x.id === 'matin').obtenu, b.find(x => x.id === 'soir').obtenu], [true, true]);
});

test('nouveauxBadges : seulement ceux gagnes entre deux etats', () => {
  const avant = etatInitial();
  const apres = finirSeance(avant, new Date(2026, 10, 2, 12), 100);
  egal(nouveauxBadges(avant, apres).map(b => b.id), ['premiere']);
});

// ---- Records ----
test('meilleursRecords et testDu', () => {
  let e = etatInitial();
  egal(testDu(e, JEUDI), true);
  e = ajouterRecord(e, { date: new Date(2026, 10, 20).toISOString(), pompes: 12, gainage: 45, squats: 30 });
  e = ajouterRecord(e, { date: new Date(2026, 11, 1).toISOString(), pompes: 10, gainage: 60, squats: 32 });
  egal(meilleursRecords(e.records), { pompes: 12, gainage: 60, squats: 32 });
  egal(testDu(e, JEUDI), false);
  egal(testDu(e, new Date(2026, 11, 29)), true);
});

// ---- Graphique ----
test('semainesGraphique : n semaines, de la plus ancienne, avec zeros', () => {
  const h = [
    { date: new Date(2026, 10, 24).toISOString(), duree: 600 },
    { date: new Date(2026, 11, 1).toISOString(), duree: 900 },
    { date: new Date(2026, 11, 2).toISOString(), duree: 300, type: 'etirements' },
  ];
  const g = semainesGraphique(h, JEUDI, 3);
  egal(g.map(s => s.seances), [0, 1, 1]);
  egal(g.map(s => s.minutes), [0, 10, 20]);
  egal(g[2].debut.getDate(), 30);
});

// ---- Sauvegarde ----
test('exporter puis importer redonne le meme etat', () => {
  const e = finirSeance(etatInitial(), new Date(2026, 10, 2), 100);
  egal(importer(exporter(e)), e);
});

test('importer : refuse un mauvais fichier', () => {
  for (const t of ['pas du json', '{"app":"autre"}', '{"app":"sport-maison","etat":{"niveau":9,"historique":[]}}']) {
    let ok = false;
    try { importer(t); } catch { ok = true; }
    if (!ok) throw new Error('accepte : ' + t);
  }
});

test('bonus : 5 seances par niveau, exos connus', () => {
  for (let n = 1; n <= NIVEAUX.length; n++) {
    const b = seancesBonus(n);
    egal(b.map(x => x.type), ['express', 'abdos', 'haut', 'jambes', 'mobilite', 'etirements']);
    b.forEach(x => [...x.seance.exos, ...x.echauffement, ...x.calme].forEach(e => { if (!EXOS[e.exo]) throw new Error(e.exo); }));
  }
  TEST_RECORDS.forEach(t => { if (!EXOS[t.exo]) throw new Error(t.exo); });
});

test('figures : chaque exercice a son animation', () => {
  const manque = Object.keys(EXOS).filter(id => !aUneFigure(id));
  egal(manque, []);
  if (!figure('pompes').includes('<animate')) throw new Error('pas anime');
});

// ---- Remplacement d'exercice ----
test('alternatives : meme zone, sans l exo lui-meme', () => {
  const a = alternatives('pompes');
  if (!a.includes('pompes-genoux') || a.includes('pompes') || a.includes('squat')) throw new Error(a.join(','));
  Object.keys(EXOS).forEach(id => { if (!Array.isArray(alternatives(id))) throw new Error(id); });
});

test('remplacer : garde le type, convertit reps et temps', () => {
  egal(remplacer({ type: 'exo', exo: 'pompes', reps: 12, tour: 1 }, 'pompes-genoux', estTemps), { type: 'exo', exo: 'pompes-genoux', reps: 12, tour: 1 });
  egal(remplacer({ exo: 'squat', reps: 12 }, 'chaise', estTemps), { exo: 'chaise', duree: 35 });
  egal(remplacer({ exo: 'gainage', duree: 30 }, 'crunch', estTemps), { exo: 'crunch', reps: 10 });
});

test('appliquerRemplacements : remplace partout dans la seance', () => {
  const s = appliquerRemplacements(seance, { squat: 'fentes' }, estTemps);
  egal(s.exos[0].exo, 'fentes');
  egal(appliquerRemplacements(seance, {}, estTemps), seance);
});

// ---- XP et rangs ----
test('xpTotal : 10 par minute, 50 par seance, 100 par test', () => {
  const e = { ...etatInitial(), historique: [{ date: new Date(2026, 10, 2).toISOString(), duree: 1200 }], records: [{ date: '2026-11-02' }] };
  egal(xpTotal(e), 200 + 50 + 100);
});

test('rangDe : rang, prochain, pourcentage', () => {
  egal(rangDe(0).nom, 'Bronze');
  const r = rangDe(3250);
  egal([r.nom, r.prochain, r.pct], ['Argent', 'Or', 50]);
  egal(rangDe(999999).prochain, null);
});

// ---- Calendrier ----
test('calendrier : semaines completes, minutes par jour, jours futurs', () => {
  const h = [{ date: new Date(2026, 11, 1, 18).toISOString(), duree: 1200 }, { date: new Date(2026, 11, 1, 20).toISOString(), duree: 600 }];
  const c = calendrier(h, JEUDI, 4);
  egal(c.length, 4);
  egal(c[3][1].minutes, 30);       // mardi 1 dec
  egal(c[3][4].futur, true);       // vendredi
  egal(c[3][3].futur, false);      // aujourd'hui
  egal(c[0][0].date.getDate(), 9); // lundi 9 nov
});

// ---- Calories ----
test('calories : MET x poids x heures', () => {
  egal(calories({ duree: 1800, niveau: 1 }, 70), 189);                 // programme niv 1 : MET 5.4
  egal(calories({ duree: 1800, type: 'etirements' }, 70), 88);
  egal(poidsActuel([{ date: '2026-11-01', poids: 80 }, { date: '2026-11-20', taille: 90 }, { date: '2026-11-10', poids: 78 }]), 78);
  egal(poidsActuel([]), null);
});

// ---- Effort ----
test('donnerEffort : note la derniere seance', () => {
  const e = donnerEffort(finirSeance(etatInitial(), new Date(), 100), 8);
  egal(e.historique[0].effort, 8);
});

test('conseilRepos : fatigue forte recente', () => {
  const h = efforts => efforts.map((effort, i) => ({ date: new Date(2026, 11, 1 + i).toISOString(), effort }));
  egal(conseilRepos(h([5, 6, 7])), false);
  egal(conseilRepos(h([5, 6, 10])), true);
  egal(conseilRepos(h([9, 8, 9])), true);
  egal(conseilRepos(h([])), false);
});

// ---- Mesures ----
test('ajouterMesure : ignore les champs vides', () => {
  const e = ajouterMesure(etatInitial(), { date: '2026-12-03', poids: 72.5, taille: null, bras: undefined });
  egal(e.mesures, [{ date: '2026-12-03', poids: 72.5 }]);
});

// ---- Hydratation ----
test('etapesSeance : marque le repos entre tours', () => {
  const e = etapesSeance(seance, [], []);
  egal(e.filter(x => x.type === 'repos').map(x => Boolean(x.entreTours)), [false, true, false]);
});

// ---- Programme fiable : 4 zones, tout le corps ----
test('programme : 4 seances differentes, haut / bas en alternance', () => {
  NIVEAUX.forEach(n => {
    egal(new Set(n.seances.map(s => s.zone)).size, 4);
    egal(n.seances.map(s => s.groupe), ['haut', 'bas', 'haut', 'bas']);
  });
});

// Series par muscle et par semaine (un exo compte pour chaque muscle qu'il travaille).
function seriesParMuscle(n) {
  const series = Object.fromEntries(MUSCLES.map(m => [m, 0]));
  const seances = Object.fromEntries(MUSCLES.map(m => [m, 0]));
  n.seances.forEach(s => {
    const vus = new Set();
    s.exos.forEach(e => EXOS[e.exo].muscles.forEach(m => { series[m] += s.tours; vus.add(m); }));
    vus.forEach(m => seances[m]++);
  });
  return { series, seances };
}

test('programme : chaque muscle travaille 2 fois par semaine (OMS, ACSM)', () => {
  NIVEAUX.forEach(n => {
    const { seances } = seriesParMuscle(n);
    const manque = MUSCLES.filter(m => m !== 'cardio' && seances[m] < 2);
    if (manque.length) throw new Error(`niveau ${n.numero} : ${manque.join(', ')}`);
  });
});

test('programme : volume par semaine pour les grands muscles (ACSM : 10 series environ)', () => {
  const grands = ['pectoraux', 'dos', 'quadriceps', 'fessiers', 'epaules'];
  NIVEAUX.forEach(n => {
    const { series } = seriesParMuscle(n);
    const mini = n.numero >= 5 ? 12 : n.numero >= 2 ? 9 : 6;
    const faibles = grands.filter(m => series[m] < mini);
    if (faibles.length) throw new Error(`niveau ${n.numero} : ${faibles.map(m => m + '=' + series[m]).join(', ')}`);
  });
});

test('programme : tous les muscles sont travailles chaque semaine', () => {
  NIVEAUX.forEach(n => {
    const vus = new Set(n.seances.flatMap(s => s.muscles));
    const manque = MUSCLES.filter(m => !vus.has(m));
    if (manque.length) throw new Error(`niveau ${n.numero} : ${manque.join(', ')}`);
  });
});

test('programme : deux seances qui se suivent ne travaillent pas les memes muscles', () => {
  NIVEAUX.forEach(n => {
    n.seances.forEach((s, i) => {
      const suivante = n.seances[(i + 1) % 4];
      const communs = s.muscles.filter(m => suivante.muscles.includes(m));
      if (communs.length) throw new Error(`niveau ${n.numero} ${s.nom} -> ${suivante.nom} : ${communs}`);
    });
  });
});

test('programme : chaque exercice cible un muscle de sa seance', () => {
  NIVEAUX.forEach(n => n.seances.forEach(s => s.exos.forEach(e => {
    const m = EXOS[e.exo].muscles || [];
    if (!m.some(x => s.muscles.includes(x))) throw new Error(`${s.nom} : ${e.exo}`);
  })));
});

test('programme : 5 ou 6 exercices par seance et le volume monte avec le niveau', () => {
  for (let k = 0; k < 4; k++) {
    let avant = 0;
    NIVEAUX.forEach(n => {
      const s = n.seances[k];
      if (s.exos.length < 5 || s.exos.length > 6) throw new Error(s.nom);
      const volume = s.tours * s.exos.reduce((t, e) => t + (e.reps ? e.reps * 3 * (EXOS[e.exo].cote ? 2 : 1) : e.duree), 0);
      if (volume < avant * 0.9) throw new Error(`${s.nom} niveau ${n.numero}`);
      avant = volume;
    });
  }
});

test('repos : 60 s si deux exos qui se suivent partagent un muscle, 30 s sinon', () => {
  NIVEAUX.forEach(n => n.seances.forEach(s => s.exos.forEach((e, k) => {
    if (k === s.exos.length - 1) return;
    const communs = EXOS[e.exo].muscles.some(m => EXOS[s.exos[k + 1].exo].muscles.includes(m));
    egal(e.repos, communs ? s.reposExo : 30, `${s.nom} ${e.exo}`);
  })));
});

test('etapesSeance : utilise le repos propre a l exo', () => {
  const s2 = { ...seance, exos: [{ exo: 'squat', reps: 10, repos: 30 }, { exo: 'gainage', duree: 30 }] };
  egal(etapesSeance(s2, [], [])[1].duree, 30);
});

// ---- Semaine de recup ----
test('semaineRecup : la 6e semaine d entrainement est legere', () => {
  const h = [];
  for (let w = 0; w < 5; w++) h.push({ date: new Date(2026, 9, 26 + 7 * w, 18).toISOString(), duree: 900 });
  // semaines du 26 oct au 23 nov : 5 semaines avant celle du 30 nov
  egal(semaineRecup(h, JEUDI), true);
  egal(semaineRecup(h.slice(1), JEUDI), false);
  egal(semaineRecup(h, JEUDI, debutSemaine(JEUDI).getTime()), false, 'ignoree');
  egal(semaineRecup([], JEUDI), false);
});

test('alleger : un tour de moins, 20 % de volume en moins', () => {
  const s = alleger({ ...seance, tours: 3 });
  egal(s.tours, 2);
  egal(s.exos[0].reps, 8);
  egal(alleger({ ...seance, tours: 1 }).tours, 1);
});

// ---- Finishers ----
test('finishers : un par seance, exos connus', () => {
  egal(Object.keys(FINISHERS).sort(), NIVEAUX[0].seances.map(s => s.zone).sort());
  Object.values(FINISHERS).forEach(f => f.v.forEach(x => { if (!EXOS[x]) throw new Error(x); }));
});

test('enregistrerFinisher : sur la derniere seance, meilleur score', () => {
  let e = finirSeance(etatInitial(), new Date(2026, 10, 2), 100);
  e = enregistrerFinisher(e, { exo: 'pompes', score: 20 });
  egal(e.historique[0].finisher, { exo: 'pompes', score: 20 });
  e = finirSeance(e, new Date(2026, 10, 3), 100);
  e = enregistrerFinisher(e, { exo: 'pompes', score: 25 });
  egal(meilleurFinisher(e.historique, 'pompes'), 25);
  egal(meilleurFinisher(e.historique, 'burpees'), 0);
});

// ---- Fiches, zones sensibles, sans saut ----
test('fiches : chaque exercice des seances a sa fiche', () => {
  const manque = new Set();
  NIVEAUX.forEach(n => n.seances.forEach(s => s.exos.forEach(e => { if (!FICHES[e.exo]) manque.add(e.exo); })));
  egal([...manque], []);
  Object.values(FICHES).forEach(f => { if (!f.erreurs.length || !f.astuce) throw new Error('fiche vide'); });
});

test('douleurs et sans saut : remplacants connus et sans danger pour la zone', () => {
  Object.values(DOULEURS).forEach(z => Object.entries(z.remplacements).forEach(([a, b]) => {
    if (!EXOS[a] || !EXOS[b]) throw new Error(a + ' ' + b);
    if (z.remplacements[b]) throw new Error(`${b} est lui-meme a eviter`);
  }));
  Object.entries(SANS_SAUT).forEach(([a, b]) => { if (!EXOS[a] || !EXOS[b] || SANS_SAUT[b]) throw new Error(a); });
});

// ---- Test de niveau au depart ----
test('niveauDepuisTest : mediane des 3 tests', () => {
  egal(niveauDepuisTest({ pompes: 0, squats: 15, gainage: 15 }), 1);
  egal(niveauDepuisTest({ pompes: 10, squats: 35, gainage: 50 }), 3);
  egal(niveauDepuisTest({ pompes: 40, squats: 70, gainage: 150 }), 6);
  egal(niveauDepuisTest({ pompes: 0, squats: 55, gainage: 100 }), 5, 'mediane');
});

// ---- Progression par exercice ----
test('progressionExos : +1 si toutes les series reussies, -1 si plus de la moitie ratees', () => {
  const series = [
    { exo: 'pompes', cible: 10, faites: 10 }, { exo: 'pompes', cible: 10, faites: 11 },
    { exo: 'squat', cible: 12, faites: 8 }, { exo: 'squat', cible: 12, faites: 9 },
    { exo: 'dips-chaise', cible: 8, faites: 8 }, { exo: 'dips-chaise', cible: 8, faites: 6 },
  ];
  egal(progressionExos({ squat: 2 }, series), { squat: 1, pompes: 1 });
});

test('progressionExos : borne +5 / -5', () => {
  egal(progressionExos({ pompes: 5 }, [{ exo: 'pompes', cible: 15, faites: 15 }]), { pompes: 5 });
  egal(progressionExos({ squat: -5 }, [{ exo: 'squat', cible: 5, faites: 2 }]), { squat: -5 });
});

test('appliquerBonusExo : seulement les exos aux reps, jamais sous 1', () => {
  const s2 = appliquerBonusExo(seance, { squat: 2, gainage: 3 });
  egal([s2.exos[0].reps, s2.exos[1].duree], [12, 30]);
  egal(appliquerBonusExo(seance, { squat: -20 }).exos[0].reps, 1);
});

test('changerNiveau : remet la progression par exo a zero', () => {
  egal(changerNiveau({ ...etatInitial(), bonusExo: { pompes: 3 } }, 1).bonusExo, {});
});

// ---- Muscles de la semaine ----
test('compterMuscles et musclesSemaine', () => {
  const musclesDe = id => ({ pompes: ['pectoraux', 'triceps'], squat: ['quadriceps'] })[id] || [];
  egal(compterMuscles(['pompes', 'pompes', 'squat'], musclesDe), { pectoraux: 2, triceps: 2, quadriceps: 1 });
  const h = [
    { date: new Date(2026, 10, 30, 18).toISOString(), muscles: { pectoraux: 6 } },
    { date: new Date(2026, 11, 2, 18).toISOString(), muscles: { pectoraux: 3, dos: 6 } },
    { date: new Date(2026, 10, 25, 18).toISOString(), muscles: { pectoraux: 9 } },
  ];
  egal(musclesSemaine(h, JEUDI), { pectoraux: 9, dos: 6 });
});

// ---- Bilans ----
test('bilanPeriode et bilans semaine / mois', () => {
  const h = [
    { date: new Date(2026, 10, 24, 18).toISOString(), duree: 1200, niveau: 1 },
    { date: new Date(2026, 11, 1, 18).toISOString(), duree: 1800, niveau: 1 },
    { date: new Date(2026, 11, 2, 18).toISOString(), duree: 600, niveau: 1, type: 'etirements' },
  ];
  const b = bilanPeriode(h, new Date(2026, 11, 1), new Date(2026, 11, 8));
  egal([b.seances, b.minutes], [1, 40]);
  const x = bilans({ ...etatInitial(), historique: h }, JEUDI);
  egal([x.semaine.actuel.seances, x.semaine.precedent.seances], [1, 1]);
  egal([x.mois.actuel.seances, x.mois.precedent.seances], [1, 1]);
  egal(x.mois.precedent.debut.getMonth(), 10);
});

// ---- Objectifs ----
test('progressionObjectif : record, poids, seances du mois', () => {
  let e = ajouterRecord(etatInitial(), { date: '2026-11-20', pompes: 12, gainage: 50, squats: 30 });
  egal(progressionObjectif({ type: 'pompes', cible: 20 }, e, JEUDI), { actuel: 12, pct: 60, atteint: false });
  e = ajouterMesure(e, { date: '2026-12-01', poids: 78 });
  egal(progressionObjectif({ type: 'poids', cible: 74, depart: 80 }, e, JEUDI), { actuel: 78, pct: 33, atteint: false });
  e = { ...e, historique: [{ date: new Date(2026, 11, 1).toISOString(), duree: 1 }, { date: new Date(2026, 11, 2).toISOString(), duree: 1 }] };
  egal(progressionObjectif({ type: 'seances', cible: 2 }, e, JEUDI), { actuel: 2, pct: 100, atteint: true });
  egal(ajouterObjectif(etatInitial(), { type: 'pompes', cible: 20 }).objectifs.length, 1);
});

// ---- Defi 30 jours ----
test('defi 30 jours : cible, jours de repos, jour courant, validation', () => {
  egal(cibleDefi('pompes', 1), DEFIS.pompes.depart);
  egal(cibleDefi('pompes', 7), 0, 'repos le 7e jour');
  egal(cibleDefi('pompes', 8), DEFIS.pompes.depart + 7 * DEFIS.pompes.pas);
  const defi = { type: 'pompes', debut: new Date(2026, 10, 30, 9).toISOString(), faits: [] };
  egal(jourDefi(defi, JEUDI), 4);
  egal(jourDefi(defi, new Date(2027, 0, 5)), 37);
  const e = validerDefi({ ...etatInitial(), defi }, JEUDI);
  egal(e.defi.faits, [4]);
  egal(validerDefi(e, JEUDI).defi.faits, [4], 'pas deux fois');
});

// ---- Reprise d'une seance ----
test('repriseValide : moins de 3 h', () => {
  egal(repriseValide({ maj: JEUDI.getTime() - 3600e3, i: 5 }, JEUDI), true);
  egal(repriseValide({ maj: JEUDI.getTime() - 4 * 3600e3, i: 5 }, JEUDI), false);
  egal(repriseValide(null, JEUDI), false);
});

// Affichage
const ok = resultats.filter(r => r.ok).length;
if (typeof document !== 'undefined') {
  document.body.innerHTML =
    `<h1 id="bilan">${ok} / ${resultats.length} OK</h1><ul>` +
    resultats.map(r => `<li style="color:${r.ok ? 'green' : 'red'}">${r.nom}${r.ok ? '' : ' : ' + r.err}</li>`).join('') +
    '</ul>';
  window.__resultats = resultats;
} else {
  for (const r of resultats) if (!r.ok) console.log('ECHEC', r.nom, ':', r.err);
  console.log(`${ok} / ${resultats.length} OK`);
  if (ok !== resultats.length) process.exitCode = 1;
}
