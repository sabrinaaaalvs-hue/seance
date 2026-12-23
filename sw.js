// Cache hors-ligne : l'app fonctionne même sans réseau à la salle.
// Incrémente CACHE à chaque mise à jour des fichiers.
const CACHE = 'seance-v14';
const ASSETS = ['./', './index.html', './styles.css', './app.js', './themes.js', './sync.js', './config.js', './exercises.js', './foods.js', './calories.js', './needs.js', './install.js', './diagrams.js', './manifest.webmanifest',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  // Les appels à Supabase passent toujours par le réseau
  if (url.origin !== location.origin && url.hostname !== 'cdn.jsdelivr.net') return;

  // Fichiers de l'app : réponse immédiate depuis le cache, mise à jour en arrière-plan
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => cached);
    return cached || fresh;
  }));
});
