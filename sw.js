// Hors ligne : reseau d'abord (pour avoir les mises a jour), cache sinon.
// Notifications : le serveur envoie un push vide, on ecrit le texte ici.
const CACHE = 'sport-maison-v9';
const FICHIERS = [
  './', 'index.html', 'style.css', 'app.js', 'logique.js', 'programme.js', 'stockage.js', 'notifs.js', 'figures.js', 'voix.js', 'corps.js',
  'manifest.json', 'icone.svg', 'icone-192.png', 'icone-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k !== CACHE && k !== 'sport-infos').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return;
  // no-cache : le navigateur revalide chaque fichier, pour ne jamais melanger
  // une ancienne et une nouvelle version apres une mise a jour.
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(rep => {
        const copie = rep.clone();
        caches.open(CACHE).then(c => c.put(e.request, copie));
        return rep;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

// Rappel a l'heure prevue, ou relance (au moins 2 h apres l'heure prevue).
async function texteRappel() {
  let infos = {};
  try {
    const rep = await (await caches.open('sport-infos')).match('infos-notif');
    if (rep) infos = await rep.json();
  } catch { /* rien */ }
  const corps = infos.texte || 'Ta séance t\'attend.';
  if (infos.heure) {
    const [h, m] = infos.heure.split(':').map(Number);
    const maintenant = new Date();
    const ecart = maintenant.getHours() * 60 + maintenant.getMinutes() - (h * 60 + m);
    if (ecart >= 120) return { titre: 'Pas encore fait ta séance ?', corps: 'Il est encore temps. ' + corps };
  }
  return { titre: 'C\'est l\'heure du sport', corps };
}

self.addEventListener('push', e => {
  let donnees = {};
  try { donnees = e.data ? e.data.json() : {}; } catch { /* push vide */ }
  e.waitUntil((async () => {
    const t = await texteRappel();
    await self.registration.showNotification(donnees.titre || t.titre, {
      body: donnees.corps || t.corps,
      icon: 'icone-192.png',
      badge: 'icone-192.png',
      tag: 'rappel-seance',
      renotify: true,
      vibrate: [200, 100, 200],
    });
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const f of fenetres) if ('focus' in f) return f.focus();
    return self.clients.openWindow('./');
  })());
});
