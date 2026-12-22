/* Offline cache for the work log. Bump CACHE when app files change. */
const CACHE = 'santehnik-v23';
const ASSETS = [
  './',
  './styles.css',
  './data.css',
  './currency.css',
  './entries.css',
  './theme.css',
  './motion.css',
  './i18n.js',
  './currency.js',
  './tabname.js',
  './theme.js',
  './entries.js',
  './screens.js',
  './app.js',
  './backup.js',
  './motion.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE && key.startsWith('santehnik-'))
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;

    try {
      const response = await fetch(event.request);
      if (response && response.ok) {
        cache.put(event.request, response.clone());
      }
      return response;
    } catch (error) {
      if (event.request.mode === 'navigate') {
        const fallback = (await cache.match('./')) || (await cache.match('./index.html'));
        if (fallback) return fallback;
      }
      return new Response('Немає з’єднання з інтернетом. / No internet connection. / Brak połączenia z internetem.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
