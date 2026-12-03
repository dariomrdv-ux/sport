// Logique pure : pas de DOM, pas de stockage.

export const SEANCES_POUR_MONTER = 8;
export const NIVEAU_MAX = 6;
export const SEANCES_PAR_SEMAINE = 4;
export const SEANCES_PAR_NIVEAU = 4;

export function etatInitial() {
  return { niveau: 1, faitesNiveau: 0, rotation: 0, historique: [] };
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
