// Logique pure : pas de DOM, pas de stockage.

export const SEANCES_POUR_MONTER = 8;
export const NIVEAU_MAX = 6;
export const SEANCES_PAR_SEMAINE = 4;
export const SEANCES_PAR_NIVEAU = 4;

export function etatInitial() {
  return {
    niveau: 1, faitesNiveau: 0, rotation: 0, historique: [],
    planning: { jours: [0, 1, 3, 4], heure: '18:00' }, // 0 = lundi
  };
}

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
    const faites = etat.historique.filter(h => memeJour(new Date(h.date), date));
    const base = { jour: j, date, aujourdhui: j === auj };
    if (faites.length) return { ...base, statut: 'fait', seance: faites[faites.length - 1].index ?? null };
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
  const nb = t => (parSemaine.get(t) || []).length;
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
      const duree = dernierExo ? seance.reposTour : seance.reposExo;
      if (duree > 0) {
        const suivant = seance.exos[dernierExo ? 0 : i + 1].exo;
        etapes.push({ type: 'repos', duree, suivant });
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
    if (d < debut || d >= fin) continue;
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
  return { ...etat, niveau, faitesNiveau: 0, rotation: 0 };
}
