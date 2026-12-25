const PREFISSI = ['suitelab-', 'tecnichememoria-', 'o-vinci-o-smetti-', 'preventivolab-', 'videolab-'];
/* Il sito si è spostato: cancella le copie salvate qui e si toglie, così si vede la pagina con il nuovo indirizzo. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => PREFISSI.some(p => x.startsWith(p))).map(x => caches.delete(x)))).then(() => self.clients.claim()).then(() => self.registration.unregister())));
