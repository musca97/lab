// Prima la rete, poi la copia salvata. Tocca solo le memorie di questa app (stesso prefisso).
const PREFISSO = 'tecnichememoria-';
const NOME = PREFISSO + '4';
const FILE = ['./', 'index.html', 'styles.css', 'lezioni.js', 'dati.js', 'giochi.js', 'corsi.js', 'app.js',
  'manifest.webmanifest', 'icona.svg', 'icona-192.png', 'icona-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NOME).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomi => Promise.all(nomi.filter(n => n.startsWith(PREFISSO) && n !== NOME).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const memoria = await caches.open(NOME);
    try {
      const risposta = await fetch(r);
      if (risposta.ok) e.waitUntil(memoria.put(r, risposta.clone()));
      return risposta;
    } catch (errore) {
      const salvata = await memoria.match(r, { ignoreSearch: true })
        || (r.mode === 'navigate' && await memoria.match('index.html'));
      return salvata || Response.error();
    }
  })());
});
