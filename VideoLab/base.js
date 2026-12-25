'use strict';
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...n) { while (this.lastChild) this.lastChild.remove(); this.append(...n); }; // browser vecchi
/* VideoLab: dati, salvataggio e funzioni comuni. I dati restano nel browser. */
const VENDITA = false;                         // lasciare false: gratis o a pagamento si decide in «Cassa Lab (solo PC)»
const LIMITE_GRATIS = 3;
const pro = () => !VENDITA;
const K = 'videolab.v1', MAX_IMMAGINI = 3000000; // caratteri di immagini conservabili: il browser ha poco spazio
const $ = id => document.getElementById(id);
function el(tag, props, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e[k] = v; else if (k === 'c') e.className = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...figli.flat(3).filter(f => f !== null && f !== undefined && f !== false));
  return e;
}
const bott = (testo, fn, c) => el('button', { type: 'button', c, onclick: fn }, testo);
function toast(t) { const x = $('toast'); x.textContent = t; x.hidden = false; clearTimeout(x.t); x.t = setTimeout(() => x.hidden = true, 3500); }
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const G = 864e5;

/* ---------- forma dei dati ---------- */
const PASSI = ['Idea', 'Titolo', 'Copertina', 'Copione', 'Testi', 'Pubblica'];
const LISTA = ['Nel video c\'è quello che dicono titolo e copertina', 'Ho riguardato i primi 30 secondi', 'L\'audio si sente bene in cuffia', 'I capitoli hanno i tempi veri del montaggio', 'Ho controllato i sottotitoli', 'Musica e immagini le posso usare', 'Se c\'è una pubblicità l\'ho dichiarata', 'Ho messo una schermata finale con un altro video'];
const LISTA_SHORT = ['Il video è verticale e si guarda bene sul telefono', 'Il primo secondo dice già di cosa si parla', 'Si capisce anche senza audio, con il testo sullo schermo', 'Il titolo è breve e la parte forte è all\'inizio', 'Niente bordi neri e niente parti tagliate ai lati', 'La fine invita a guardare il prossimo video'];
const RIEMPITIVE = ['cioè', 'tipo', 'ehm', 'allora', 'insomma', 'diciamo', 'praticamente'];   // parole che si dicono senza pensare
const PAROLE_VUOTE = new Set('come con che per una uno del della dei delle nel nella sul sulla non più anche ancora tutto senza questo questa sono hai fare sei dopo prima dalla dallo alla allo nei sui quando perché cosa quel quella ecco molto sempre ogni tutti tutte loro noi voi mio mia tuo tua suo sua ogni dove quindi essere'.split(' '));
const txt = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
const num = (x, max = 1e12) => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= max ? x : null;
const IMM_OK = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const sezioniBase = () => [['Inizio', ''], ['Cosa vedrai', ''], ['Punto 1', ''], ['Punto 2', ''], ['Punto 3', ''], ['Chiusura', '']].map(([t, x]) => ({ t, x }));
const nuovoVideo = nome => ({ id: nuovoId(), nome: nome || '', creato: Date.now(), breve: false, listaShort: LISTA_SHORT.map(() => false), idea: { chi: '', problema: '', promessa: '', voti: [0, 0, 0, 0] }, titoli: ['', '', ''], scelto: 0, copertine: [], sezioni: sezioniBase(), capitoli: '', intro: '', link: '', hashtag: '', tag: '', data: '', lista: LISTA.map(() => false), url: '', pubblicato: false, ris: { views: null, imp: null, ctr: null, ret: null, isc: null }, esempio: false });
function pulisciVideo(v) {
  if (!v || typeof v !== 'object') return null;
  const n = nuovoVideo(), i = v.idea || {}, r = v.ris || {};
  n.id = txt(v.id, 40) || n.id; n.nome = txt(v.nome, 120); n.creato = num(v.creato, 1e14) || n.creato; n.breve = v.breve === true; n.esempio = v.esempio === true;
  n.idea = { chi: txt(i.chi, 300), problema: txt(i.problema, 300), promessa: txt(i.promessa, 300), voti: [0, 1, 2, 3].map(k => Array.isArray(i.voti) && Number.isInteger(i.voti[k]) && i.voti[k] >= 0 && i.voti[k] <= 5 ? i.voti[k] : 0) };
  if (Array.isArray(v.titoli)) n.titoli = [0, 1, 2].map(k => txt(v.titoli[k], 200));
  n.scelto = [0, 1, 2].includes(v.scelto) ? v.scelto : 0;
  n.copertine = (Array.isArray(v.copertine) ? v.copertine : []).filter(c => typeof c === 'string' && c.length < 400000 && IMM_OK.test(c)).slice(0, 3);
  if (Array.isArray(v.sezioni)) n.sezioni = v.sezioni.filter(s => s && typeof s === 'object').slice(0, 40).map(s => ({ t: txt(s.t, 80), x: txt(s.x, 20000) }));
  ['capitoli', 'intro', 'link', 'tag'].forEach(k => n[k] = txt(v[k], 6000)); n.hashtag = txt(v.hashtag, 300);
  n.data = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v.data) ? v.data : ''; n.url = /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(v.url) ? txt(v.url, 300) : '';
  n.lista = LISTA.map((_, k) => Array.isArray(v.lista) && v.lista[k] === true); n.listaShort = LISTA_SHORT.map((_, k) => Array.isArray(v.listaShort) && v.listaShort[k] === true); n.pubblicato = v.pubblicato === true;
  n.ris = { views: num(r.views), imp: num(r.imp), ctr: num(r.ctr, 100), ret: num(r.ret, 1000), isc: num(r.isc) };
  return n;
}
const vuoto = () => ({ v: 1, video: [], idee: [], pam: 140, canale: { isc: null, ore: null, short: null }, ultimaCopia: Date.now() });
function pulisci(d) {
  if (!d || d.v !== 1 || !Array.isArray(d.video)) throw new Error('Non è una copia di VideoLab.');
  const s = vuoto(), visti = new Set();
  s.video = d.video.map(pulisciVideo).filter(v => v && !visti.has(v.id) && visti.add(v.id));
  s.idee = (Array.isArray(d.idee) ? d.idee : []).filter(x => x && typeof x.t === 'string').slice(0, 500).map(x => ({ id: txt(x.id, 40) || nuovoId(), t: txt(x.t, 300) }));
  if (Number.isInteger(d.pam) && d.pam >= 80 && d.pam <= 220) s.pam = d.pam;
  const c = d.canale || {}; s.canale = { isc: num(c.isc), ore: num(c.ore), short: num(c.short) };
  s.ultimaCopia = num(d.ultimaCopia, 1e14) || s.ultimaCopia;
  return s;
}
let rotti = false;
function leggi() {
  const t = localStorage.getItem(K); if (t === null) return vuoto();
  try { return pulisci(JSON.parse(t)); } catch { try { localStorage.setItem(K + '-rovinati', t); } catch { } rotti = true; return vuoto(); }
}
let D = leggi();
function salva() {
  try { localStorage.setItem(K, JSON.stringify(D)); return true; }
  catch { toast('Spazio finito: togli qualche copertina vecchia o scarica la copia.'); return false; }
}

/* ---------- conti ---------- */
const parole = t => (t.trim().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || []).length;
const secondi = t => Math.round(parole(t) / D.pam * 60);
function orario(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : String(m).padStart(2, '0') + ':' + x; }
// capitoli stimati dal copione: YouTube li vuole di almeno 10 secondi
function capitoliDa(sezioni) {
  const out = []; let t = 0;
  sezioni.forEach(s => { const d = secondi(s.x); if (!d) return; const ult = out[out.length - 1]; if (ult && ult.d < 10) ult.d += d; else out.push({ t, d, n: s.t.trim() || 'Capitolo ' + (out.length + 1) }); t += d; });
  if (out.length > 1 && out[out.length - 1].d < 10) out[out.length - 2].d += out.pop().d;
  return out.map(c => orario(c.t) + ' ' + c.n).join('\n');
}
// regole: https://support.google.com/youtube/answer/9884579
function controllaCapitoli(testo) {
  const righe = testo.split('\n').map(r => r.trim()).filter(Boolean), err = [], tempi = [];
  if (!righe.length) return { err, n: 0 };
  righe.forEach((r, i) => {
    const m = r.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\s+(.+)$/);
    if (!m || +m[3] > 59 || (m[1] && +m[2] > 59)) err.push('Riga ' + (i + 1) + ': scrivi così «01:30 Nome del capitolo».'); else tempi.push((+(m[1] || 0)) * 3600 + +m[2] * 60 + +m[3]);
  });
  if (!err.length) {
    if (tempi[0] !== 0) err.push('Il primo capitolo deve partire da 00:00.');
    if (tempi.length < 3) err.push('Servono almeno 3 capitoli.');
    tempi.forEach((t, i) => { if (i && t <= tempi[i - 1]) err.push('Riga ' + (i + 1) + ': il tempo deve crescere.'); else if (i && t - tempi[i - 1] < 10) err.push('Riga ' + i + ': il capitolo dura meno di 10 secondi.'); });
  }
  return { err, n: tempi.length };
}
const titoloDi = v => v.titoli[v.scelto].trim() || v.titoli.find(t => t.trim()) || v.nome || v.idea.promessa || 'Video senza titolo';
const hashtagDi = v => [...new Set(v.hashtag.split(/[\s,]+/).map(h => h.replace(/[^\p{L}\p{N}_]/gu, '')).filter(Boolean))].map(h => '#' + h);
const HASHTAG_MAX = 60;                                   // oltre questo numero YouTube ignora gli hashtag (README)
const parentesi = v => v.sezioni.flatMap(s => s.x.match(/\[[^\[\]\n]*\]/g) || []);   // segnaposto [tempo] ancora da riempire
const riempitive = v => { const t = v.sezioni.map(s => ' ' + s.x.toLowerCase() + ' ').join(' '), conta = {}; RIEMPITIVE.forEach(w => { const n = t.split(new RegExp('(?<=[^\\p{L}])' + w + '(?=[^\\p{L}])', 'u')).length - 1; if (n) conta[w] = n; }); return conta; };
const descrizione = v => [v.intro.trim(), v.capitoli.trim() && 'Capitoli\n' + v.capitoli.trim(), v.link.trim(), hashtagDi(v).join(' ')].filter(Boolean).join('\n\n');
const fatti = v => [!!v.idea.promessa.trim() && v.idea.voti.every(Boolean), !!v.titoli[v.scelto].trim() && v.titoli[v.scelto].trim().length <= 100, v.copertine.length > 0 || v.breve, v.sezioni.reduce((s, x) => s + parole(x.x), 0) >= 30 && !parentesi(v).length, !!v.intro.trim() && descrizione(v).length <= 5000 && !controllaCapitoli(v.capitoli).err.length && hashtagDi(v).length <= HASHTAG_MAX, v.pubblicato];
const pesoImmagini = () => D.video.reduce((s, v) => s + v.copertine.reduce((t, c) => t + c.length, 0), 0);
async function copia(t, cosa) {
  try { await navigator.clipboard.writeText(t); }
  catch { const a = el('textarea', { value: t, style: 'position:fixed;opacity:0' }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return toast('Non riesco a copiare: seleziona il testo a mano.'); }
  toast(cosa + ' copiato.');
}
function file(nome, contenuto, tipo) { const a = el('a', { href: contenuto instanceof Blob ? URL.createObjectURL(contenuto) : URL.createObjectURL(new Blob([contenuto], { type: tipo })), download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
const nomeFile = t => t.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 50) || 'video';
