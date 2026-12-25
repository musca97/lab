/* Prima la rete, se non c'è la copia salvata. Cancella solo le proprie cache vecchie. */
const PREFISSO = 'preventivolab-', CACHE = PREFISSO + 'v3';
const FILE = ['./', 'index.html', 'stile.css', 'calcoli.js', 'dati.js', 'esempio.js', 'stampa.js', 'app.js', 'manifesto.svg', 'manifest.webmanifest', 'icona.svg', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith(PREFISSO) && x !== CACHE).map(x => caches.delete(x))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(risposta => {
    if (risposta.ok) { const copia = risposta.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copia))); }
    return risposta;
  }).catch(() => caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true }).then(x => x || (r.mode === 'navigate' ? c.match('index.html') : Response.error())))));
});
