'use strict';
/* Un solo service worker per la vetrina e le app in questa cartella: rete prima, copia salvata se manca internet. Alzare il numero a ogni pubblicazione. */
const P = 'suitelab-', C = P + '10', APP = ['OggiLab', 'PianoLab', 'ParlaLab', 'EnglishLab', 'RimaLab', 'CodiceLab', 'TastieraLab', 'RespiroLab', 'RipassoLab', 'ViaggioLab', 'LibroLab', 'CreatorLab', 'CurriculumLab', 'NotizieLab', 'TruffaLab', 'SoldiLab', 'SportLab'];
const ICONE = ['oggi', 'piano', 'parla', 'english', 'rima', 'codice', 'tastiera', 'respiro', 'ripasso', 'viaggio', 'libro', 'creator', 'sport', 'soldi', 'truffa', 'notizie', 'curriculum', 'computer', 'telefono', 'router', 'video', 'preventivo', 'memoria', 'vinci', 'chat'];
const POSTER = [...APP, 'FocusLab', 'LearnLab', 'PhoneLab', 'RouterLab', 'VideoLab', 'PreventivoLab', 'MemoryLab', 'Ovinciosmetti', 'AssistenteWhatsApp'];
const FILE = ['./', 'index.html', 'app-lab.js', 'icona.svg', 'comune/qr.svg', 'icona-192.png', 'icona-512.png', 'manifest.webmanifest', 'comune/lab.css', 'comune/lab.js', 'comune/info.js', 'comune/punti.js', 'comune/legami.js', 'comune/metro.js', 'comune/ai.js', 'comune/parole.js', 'comune/prezzi.js', 'comune/piu.js', 'comune/conto.js', 'comune/conto-lab.js', ...ICONE.map(i => 'comune/' + i + '.svg'), ...POSTER.map(i => 'comune/poster/' + i + '.svg'), 'comune/focus.png', 'SportLab/figure.js', ...APP.flatMap(a => [a + '/index.html', a + '/manifest.webmanifest'])];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(P) && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mp4')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(async () =>
    await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && (await caches.match(u.pathname.replace(/\/?$/, '/index.html')) || await caches.match('index.html'))) || Response.error()));
});
