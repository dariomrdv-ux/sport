import { etatInitial } from './logique.js';

const CLE = 'sport-maison-v1';

export function charger() {
  try {
    const brut = localStorage.getItem(CLE);
    if (!brut) return etatInitial();
    return { ...etatInitial(), ...JSON.parse(brut) };
  } catch {
    return etatInitial();
  }
}

export function sauver(etat) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage plein ou bloque */ }
}
