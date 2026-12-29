// Keeps the app's own files so it opens offline. Fresh copies win whenever there is a connection. Songs are saved by app.js.
const V = 'syk-shell-1', FILES = ['./', 'app.css', 'app.js', 'engine.js', 'songs.js', 'manifest.webmanifest', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-800-italic.woff2', 'icons/icon.svg', 'icons/icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('syk-shell') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && !u.search) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
