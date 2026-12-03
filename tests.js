import {
  etapesSeance, debutSemaine, statsSemaine, prochaineSeance,
  peutMonter, finirSeance, changerNiveau, etatInitial, SEANCES_POUR_MONTER,
  planningSemaine, statsHistorique, changerJour,
} from './logique.js';
import { NIVEAUX, EXOS, ECHAUFFEMENT, CALME } from './programme.js';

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

test('peutMonter : jamais au niveau 6', () => {
  const e = { ...etatInitial(), niveau: 6, faitesNiveau: 20 };
  egal(peutMonter(e), false);
});

test('changerNiveau : remet compteurs et borne 1..6', () => {
  let e = { ...etatInitial(), niveau: 2, faitesNiveau: 8, rotation: 3 };
  e = changerNiveau(e, 1);
  egal([e.niveau, e.faitesNiveau, e.rotation], [3, 0, 0]);
  egal(changerNiveau({ ...e, niveau: 1 }, -1).niveau, 1);
  egal(changerNiveau({ ...e, niveau: 6 }, 1).niveau, 6);
});

test('programme : 6 niveaux x 4 seances, exos connus', () => {
  egal(NIVEAUX.length, 6);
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
  for (let i = 1; i < 6; i++) {
    const a = NIVEAUX[i - 1].seances[0], b = NIVEAUX[i].seances[0];
    if (!(b.tours >= a.tours && b.reposExo <= a.reposExo)) throw new Error('niveau ' + (i + 1));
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

// Affichage
const ok = resultats.filter(r => r.ok).length;
document.body.innerHTML =
  `<h1 id="bilan">${ok} / ${resultats.length} OK</h1><ul>` +
  resultats.map(r => `<li style="color:${r.ok ? 'green' : 'red'}">${r.nom}${r.ok ? '' : ' : ' + r.err}</li>`).join('') +
  '</ul>';
window.__resultats = resultats;
