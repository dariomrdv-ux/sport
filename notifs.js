// Rappels par notification push (serveur Cloudflare Worker dans serveur/).

export const SERVEUR = 'https://sport-notifs.sport-notifs.workers.dev';
export const CLE_PUBLIQUE = 'BBzrd7hARmiEvGUQwTRuqwA0Y1tt2ZsFurfhGxOVkuzcVXI3vZ0_DFMVpe86NyqsstLPyET0AgDEtc0Sxzca6jw';

const fuseau = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function notifsPossibles() {
  return Boolean(SERVEUR && CLE_PUBLIQUE)
    && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function versOctets(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

async function envoyer(chemin, corps) {
  const rep = await fetch(SERVEUR + chemin, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  });
  if (!rep.ok) throw new Error(`Serveur : ${rep.status}`);
  return rep.json().catch(() => ({}));
}

async function abonnementActuel() {
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

// Demande la permission, abonne le telephone, envoie le planning au serveur.
export async function activer(planning, relance = true) {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('refus');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: versOctets(CLE_PUBLIQUE) });
  }
  await envoyer('/abonner', { abonnement: sub.toJSON(), jours: planning.jours, heure: planning.heure, fuseau: fuseau(), relance });
}

export async function desactiver() {
  const sub = await abonnementActuel();
  if (!sub) return;
  try { await envoyer('/desabonner', { endpoint: sub.endpoint }); } catch { /* serveur injoignable */ }
  await sub.unsubscribe();
}

export async function majPlanning(planning, relance = true) {
  const sub = await abonnementActuel();
  if (sub) await envoyer('/abonner', { abonnement: sub.toJSON(), jours: planning.jours, heure: planning.heure, fuseau: fuseau(), relance });
}

// Seance faite : pas de rappel aujourd'hui.
export async function signalerSeanceFaite() {
  const sub = await abonnementActuel();
  if (sub) await envoyer('/fait', { endpoint: sub.endpoint });
}

export async function tester() {
  const sub = await abonnementActuel();
  if (!sub) throw new Error('pas abonne');
  await envoyer('/test', { endpoint: sub.endpoint });
}

// Le service worker lit ce texte pour ecrire la notification.
// heure : heure du rappel, pour reconnaitre une relance (plus tard).
export async function memoriserProchaine(texte, heure) {
  try {
    const c = await caches.open('sport-infos');
    await c.put('infos-notif', new Response(JSON.stringify({ texte, heure })));
  } catch { /* rien */ }
}
