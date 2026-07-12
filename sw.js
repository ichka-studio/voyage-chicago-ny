/* Service Worker — Voyage Chicago & New York 2026
   Stratégie : précache du cœur + runtime caching (stale-while-revalidate)
   pour polices Google et images d'en-tête. Une fois le site visité,
   il fonctionne 100 % hors-ligne. */

const CACHE = 'voyage-chi-ny-v1';
const CORE = [
  './',
  './index.html',
  './manifest.json'
];

// Installation : on précache le cœur de l'app
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

// Activation : on nettoie les anciens caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch : cache d'abord, puis réseau en arrière-plan (stale-while-revalidate)
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  event.respondWith(
    caches.match(req).then(cached => {
      const network = fetch(req).then(res => {
        // On met en cache une copie des réponses valides (y compris opaques : fonts, images)
        if (res && (res.status === 200 || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached); // hors-ligne : on retombe sur le cache

      // On sert le cache immédiatement s'il existe, sinon on attend le réseau
      return cached || network;
    })
  );
});
