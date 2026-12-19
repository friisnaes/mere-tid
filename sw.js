/* Tidssporet · mere-tid. Gør siden til en app, der kan åbne uden net.
   Egne filer: nettet først, så en ny index.html slår igennem med det samme. Uden net bruges den gemte udgave.
   Skrifter: den gemte udgave først. Samme opsætning som golf-appen. */
const V = 'mere-tid-v1';
const SKRIFT = 'mere-tid-skrift-v1';
const FILER = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILER)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== SKRIFT).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) {
    if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
      e.respondWith(caches.open(SKRIFT).then(c => c.match(e.request).then(m => m || fetch(e.request).then(r => { if (r && (r.status === 200 || r.type === 'opaque')) c.put(e.request, r.clone()); return r; }))));
    }
    return;
  }
  const gemt = () => caches.match(e.request, { ignoreSearch: true }).then(m => m || caches.match('./index.html'));
  const net = fetch(e.request).then(r => { if (r && r.status === 200) { const kopi = r.clone(); caches.open(V).then(c => c.put(e.request, kopi)); } return r; });
  // Langsomt net: vent højst 4 sekunder på en ny udgave, før den gemte vises.
  const vent = new Promise(ok => setTimeout(ok, 4000)).then(() => caches.match(e.request, { ignoreSearch: true }));
  e.respondWith(Promise.race([net.catch(() => null), vent]).then(r => r || net.catch(() => null)).then(r => r || gemt()));
});
