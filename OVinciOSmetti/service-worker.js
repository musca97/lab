// Prima la rete (così arrivano le correzioni); senza internet si usa la copia salvata.
const NOME = 'o-vinci-o-smetti-3';
const FILE = ['./', 'index.html', 'dati.js', 'schedina.js', 'macchine.js', 'extra.js', 'piu.js', 'conto.js', 'account.js', 'manifest.webmanifest', 'icona.svg', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOME).then(c => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('o-vinci-o-smetti-') && x !== NOME).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NOME).then(x => x.put(e.request, c))); }
    return r;
  }).catch(async () => { const c = await caches.open(NOME); return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? c.match('index.html') : undefined) || Response.error(); }));
});
