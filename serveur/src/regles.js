// Quand envoyer un rappel. Pas de dependance : testable avec node.

const JOURS = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
export const FENETRE_MIN = 60; // on envoie au plus tard 1 h apres l'heure prevue

// Jour (0 = lundi), date 'AAAA-MM-JJ' et minutes depuis minuit, dans le fuseau donne.
export function heureLocale(maintenant, fuseau) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: fuseau, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(maintenant).map(p => [p.type, p.value])
  );
  return {
    jour: JOURS[parts.weekday],
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

export function minutesDe(heure) {
  const [h, m] = heure.split(':').map(Number);
  return h * 60 + m;
}

// Champs de l'abonnement :
//   dernierRappel  date du dernier rappel envoye ('dernier' dans les anciennes versions)
//   dernierFait    date de la derniere seance faite
//   dernierRelance date de la derniere relance
export function doitEnvoyer(abo, maintenant) {
  const l = heureLocale(maintenant, abo.fuseau);
  if (!abo.jours.includes(l.jour)) return false;
  if ((abo.dernierRappel ?? abo.dernier) === l.date || abo.dernierFait === l.date) return false;
  const ecart = l.minutes - minutesDe(abo.heure);
  return ecart >= 0 && ecart < FENETRE_MIN;
}

export const DELAI_RELANCE_MIN = 180;   // 3 h apres l'heure prevue
const LIMITE_RELANCE = 23 * 60;         // pas de relance apres 23 h

export function doitRelancer(abo, maintenant) {
  if (!abo.relance) return false;
  const l = heureLocale(maintenant, abo.fuseau);
  if (!abo.jours.includes(l.jour)) return false;
  if (abo.dernierFait === l.date || abo.dernierRelance === l.date) return false;
  if (l.minutes >= LIMITE_RELANCE) return false;
  const ecart = l.minutes - minutesDe(abo.heure);
  return ecart >= DELAI_RELANCE_MIN && ecart < DELAI_RELANCE_MIN + FENETRE_MIN;
}
