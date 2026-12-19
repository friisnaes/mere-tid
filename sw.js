/* Tidssporet. Gør siden til en app, der kan åbne uden net.
   Kun sidens egne filer hentes og gemmes. Intet, brugeren skriver, ligger i denne cache.
   Nettet først, så en ny index.html slår igennem med det samme. Uden net bruges den gemte udgave.
   Browserens cache deles af alle sider på samme adresse. Derfor læses og ryddes kun Tidssporets egne cacher. */
const V = 'tidssporet-v2';
const EGEN_GAMMEL = n => n !== V && (n.startsWith('tidssporet-') || n.startsWith('mere-tid-'));
const iCache = (req, valg) => caches.open(V).then(c => c.match(req, valg));
const FILER = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './fonts/outfit-latin-300-normal.woff2', './fonts/outfit-latin-400-normal.woff2', './fonts/outfit-latin-500-normal.woff2', './fonts/outfit-latin-600-normal.woff2', './fonts/playfair-display-latin-400-normal.woff2', './fonts/playfair-display-latin-500-normal.woff2', './fonts/playfair-display-latin-600-normal.woff2', './fonts/playfair-display-latin-400-italic.woff2', './fonts/playfair-display-latin-500-italic.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILER)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(EGEN_GAMMEL).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;   // andre domæner røres ikke
  const gemt = () => iCache(e.request, { ignoreSearch: true }).then(m => m || iCache('./index.html'));
  const net = fetch(e.request).then(r => { if (r && r.status === 200) { const kopi = r.clone(); caches.open(V).then(c => c.put(e.request, kopi)); } return r; });
  // Langsomt net: vent højst 4 sekunder på en ny udgave, før den gemte vises.
  const vent = new Promise(ok => setTimeout(ok, 4000)).then(() => iCache(e.request, { ignoreSearch: true }));
  e.respondWith(Promise.race([net.catch(() => null), vent]).then(r => r || net.catch(() => null)).then(r => r || gemt()));
});
