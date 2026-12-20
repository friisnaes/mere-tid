/* Tidssporet. Gør siden til en app, der kan åbne uden net.
   Kun sidens egne filer hentes og gemmes. Intet, brugeren skriver, ligger i denne cache.
   Nettet først, så en ny index.html slår igennem med det samme. Uden net bruges den gemte udgave.
   Browserens cache deles af alle sider på samme adresse. Derfor bærer cachens navn den mappe, siden ligger i,
   og kun cacher med det navn læses og ryddes. To udgaver på samme adresse rører ikke hinandens. */
const STED = new URL(self.registration.scope).pathname;                    // fx /mere-tid/
const NAVN = 'tidssporet:' + STED + ':', V = NAVN + 'v3';
// Navne fra version 0.4 og 0.5. De blev kun brugt af siden i mappen /mere-tid/ og ryddes kun dér.
const FOER = n => STED === '/mere-tid/' && (n.startsWith('tidssporet-') || n.startsWith('mere-tid-'));
const EGEN_GAMMEL = n => n !== V && (n.startsWith(NAVN) || FOER(n));
const iCache = (req, valg) => caches.open(V).then(c => c.match(req, valg));
const FILER = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './fonts/outfit-latin-300-normal.woff2', './fonts/outfit-latin-400-normal.woff2', './fonts/outfit-latin-500-normal.woff2', './fonts/outfit-latin-600-normal.woff2', './fonts/playfair-display-latin-400-normal.woff2', './fonts/playfair-display-latin-500-normal.woff2', './fonts/playfair-display-latin-600-normal.woff2', './fonts/playfair-display-latin-400-italic.woff2', './fonts/playfair-display-latin-500-italic.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILER)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(EGEN_GAMMEL).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(STED)) return;   // andre domæner og andre mapper røres ikke
  const gemt = () => iCache(e.request, { ignoreSearch: true }).then(m => m || iCache('./index.html'));
  const net = fetch(e.request).then(r => { if (r && r.status === 200) { const kopi = r.clone(); caches.open(V).then(c => c.put(e.request, kopi)); } return r; });
  // Langsomt net: vent højst 4 sekunder på en ny udgave, før den gemte vises.
  const vent = new Promise(ok => setTimeout(ok, 4000)).then(() => iCache(e.request, { ignoreSearch: true }));
  e.respondWith(Promise.race([net.catch(() => null), vent]).then(r => r || net.catch(() => null)).then(r => r || gemt()));
});
