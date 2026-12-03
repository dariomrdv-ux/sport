// Hors ligne : reseau d'abord (pour avoir les mises a jour), cache sinon.
// Notifications : le serveur envoie un push vide, on ecrit le texte ici.
const CACHE = 'sport-maison-v2';
const FICHIERS = [
  './', 'index.html', 'style.css', 'app.js', 'logique.js', 'programme.js', 'stockage.js', 'notifs.js',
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
  e.respondWith(
    fetch(e.request)
      .then(rep => {
        const copie = rep.clone();
        caches.open(CACHE).then(c => c.put(e.request, copie));
        return rep;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

async function texteRappel() {
  try {
    const rep = await (await caches.open('sport-infos')).match('infos-notif');
    if (rep) return (await rep.json()).texte;
  } catch { /* rien */ }
  return 'Ta séance t\'attend.';
}

self.addEventListener('push', e => {
  let donnees = {};
  try { donnees = e.data ? e.data.json() : {}; } catch { /* push vide */ }
  e.waitUntil((async () => {
    const corps = donnees.corps || await texteRappel();
    await self.registration.showNotification(donnees.titre || 'C\'est l\'heure du sport', {
      body: corps,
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
