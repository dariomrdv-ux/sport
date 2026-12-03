// Hors ligne : reseau d'abord (pour avoir les mises a jour), cache sinon.
const CACHE = 'sport-maison-v1';
const FICHIERS = [
  './', 'index.html', 'style.css', 'app.js', 'logique.js', 'programme.js', 'stockage.js',
  'manifest.json', 'icone.svg', 'icone-192.png', 'icone-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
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
