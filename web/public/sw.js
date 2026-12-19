/* TEZ BOZOR service worker — ilova qobig'i keshlanadi, API javoblari hech qachon keshlanmaydi. */
const CACHE = 'tezbozor-v2';
const SHELL = ['/', '/manifest.json', '/logo.png', '/logo-big.webp', '/icon-192.png', '/icon-512.png'];

/* Vite dev server manbalari keshlanmaydi — aks holda yangi kod ko'rinmay qoladi. */
const KESH_SIZ = /^\/(src|@vite|@react-refresh|node_modules)\//;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Baza va admin API — har doim tarmoqdan, keshga olinmaydi.
  if (url.pathname.startsWith('/api/')) return;
  if (KESH_SIZ.test(url.pathname)) return;

  // Sahifa: avval tarmoq, oflayn bo'lsa keshdan.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put('/', copy));
          return response;
        })
        .catch(() => caches.match('/')),
    );
    return;
  }

  // Rasm va statik fayllar: avval kesh, keyin tarmoq.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
