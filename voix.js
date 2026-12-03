// Annonces a voix haute (synthese vocale du telephone, en francais).

let voixFr = null;

function choisirVoix() {
  const voix = window.speechSynthesis?.getVoices() || [];
  voixFr = voix.find(v => v.lang === 'fr-FR' && v.localService) || voix.find(v => v.lang?.startsWith('fr')) || null;
}

if ('speechSynthesis' in window) {
  choisirVoix();
  window.speechSynthesis.onvoiceschanged = choisirVoix;
}

export function voixPossible() {
  return 'speechSynthesis' in window;
}

// coupe : arrete la phrase en cours avant de parler.
export function parler(texte, { coupe = true } = {}) {
  if (!voixPossible() || !texte) return;
  const s = window.speechSynthesis;
  if (coupe) s.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = 'fr-FR';
  if (voixFr) u.voice = voixFr;
  u.rate = 1.05;
  s.speak(u);
}

export function taire() {
  if (voixPossible()) window.speechSynthesis.cancel();
}

// Debloque la voix sur mobile : a appeler pendant un toucher.
export function debloquer() {
  if (!voixPossible()) return;
  const u = new SpeechSynthesisUtterance('');
  u.volume = 0;
  window.speechSynthesis.speak(u);
}
