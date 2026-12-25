'use strict';
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...n) { while (this.lastChild) this.lastChild.remove(); this.append(...n); }; // browser vecchi
/* Parti comuni delle app Lab: elementi, salvataggio, menu, copia di sicurezza.
   Ogni app chiama lab({...}) una volta sola. I dati restano nel browser. */
const $ = id => document.getElementById(id);
function el(tag, props, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e[k] = v; else if (k === 'c') e.className = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...figli.flat(4).filter(f => f !== null && f !== undefined && f !== false)); return e;
}
/* fascia iniziale: a sinistra le parole, a destra il disegno dell'app (markup scritto da noi, mai testo di chi usa l'app) */
const disegno = (markup, box, c, altro) => { const t = document.createElement('template'); t.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '" class="' + (c || '') + '" aria-hidden="true" focusable="false"' + (altro || '') + '>' + markup + '</svg>'; return t.content.firstChild; };
const eroe = (parole, arte, c) => el('section', { c: 'eroe' + (c ? ' ' + c : '') }, el('div', { c: 'detto' }, parole), arte ? el('div', { c: 'arte' }, arte) : null);
const bott = (t, fn, c, altro) => el('button', { type: 'button', c, onclick: fn, ...altro }, t);
function toast(t) { const x = $('toast'); x.textContent = t; x.hidden = false; clearTimeout(x.t); x.t = setTimeout(() => x.hidden = true, 3500); }
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7), aspetta = ms => new Promise(r => setTimeout(r, ms));
const caso = a => a[Math.floor(Math.random() * a.length)], mescola = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const oggi = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const piuGiorni = n => { const d = new Date(); d.setDate(d.getDate() + n); return oggi(d); };
const testo = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', intero = (x, min, max, d) => Number.isInteger(x) && x >= min && x <= max ? x : d, giornoOk = x => /^\d{4}-\d\d-\d\d$/.test(x) ? x : '';
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function scarica(nome, t, tipo = 'application/json') { const a = el('a', { href: URL.createObjectURL(t instanceof Blob ? t : new Blob([t], { type: tipo })), download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }
let D, APP, vistaOra, puliture = [], _ac;
const alCambio = fn => puliture.push(fn);                       // da chiamare quando si lascia la schermata
const audio = () => { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') _ac.resume(); return _ac; };
function salva() { try { localStorage.setItem(APP.chiave, JSON.stringify(D)); return true; } catch { toast('Non riesco a salvare: lo spazio del browser è finito.'); return false; } }
/* Il tasto Indietro del telefono torna alla schermata prima invece di uscire. leggi() fotografa la schermata, rimetti(foto) la ridisegna; restituisce la funzione da chiamare prima di cambiare schermata. */
function tornaIndietro(leggi, rimetti) {
  const pila = [], base = (history.state && history.state.passo) || 0;
  addEventListener('popstate', e => { const n = ((e.state && e.state.passo) || 0) - base; if (n >= pila.length) return; const v = pila[Math.max(0, n)]; pila.length = Math.max(0, n); rimetti(v || null); });
  return () => { pila.push(leggi()); try { history.pushState({ passo: base + pila.length }, ''); } catch { pila.pop(); } };
}
let segnaPasso;
function vai(id, arg) { if (vistaOra && (vistaOra[0] !== id || vistaOra[1] !== arg)) segnaPasso(); mostraVista(id, arg); }
function mostraVista(id, arg) { puliture.splice(0).forEach(f => { try { f(); } catch { } }); vistaOra = [id, arg]; disegna(); $('m').classList.remove('entra'); void $('m').offsetWidth; $('m').classList.add('entra'); scrollTo(0, 0); $('m').focus({ preventScroll: true }); }
function disegna() {
  const m = $('m'), [id, arg] = vistaOra, metti = (...x) => m.append(...x.flat(4).filter(z => z !== null && z !== undefined && z !== false)); m.textContent = '';
  $('nav').replaceChildren(...APP.viste.filter(v => v[1]).concat([['altro', 'Altro']]).map(([k, t]) => bott(t, () => vai(k), k === id ? 'on' : '', { 'aria-current': k === id ? 'page' : null })));
  if (APP.rotti) metti(el('div', { c: 'foglio', role: 'alert' }, 'Non riesco a leggere i dati salvati. Li ho messi da parte: se hai una copia, ricaricala da «Altro».'));
  id === 'altro' ? altro(metti) : APP.viste.find(v => v[0] === id)[2](metti, arg);
}
function altro(metti) {
  metti(el('h1', {}, 'Altro')); if (APP.altro) APP.altro(metti);
  const f = el('input', { type: 'file', id: 'ric', accept: '.json,application/json', onchange: async e => { const x = e.target.files[0]; e.target.value = ''; if (!x) return; try { const j = JSON.parse(await x.text()); if (j.app !== APP.nome) throw 0; const n = APP.pulisci(j.dati); if (!confirm('Sostituisco i dati che ci sono adesso con quelli della copia?')) return; const p = D; D = n; if (!salva()) { D = p; return; } APP.rotti = false; toast('Copia ricaricata.'); vai(APP.viste[0][0]); } catch { toast('Questo file non è una copia di ' + APP.nome + ': non ho cambiato niente.'); } } });
  const conto = typeof ContoLab === 'object' ? ContoLab : null, online = conto && conto.dentro();
  metti(conto && conto.riquadro(), el('div', { c: 'foglio' }, el('h2', { style: 'margin-top:0' }, online ? 'Copia sul dispositivo' : 'I tuoi dati'), el('p', {}, online ? 'I dati sono qui e nel tuo account. Una copia in un file ti serve se un giorno perdi la password.' : 'Restano in questo browser e non vengono mandati a nessuno. Se cancelli i dati di navigazione li perdi, quindi ogni tanto scarica una copia.'),
    el('div', { c: 'fila' }, bott('Scarica la copia', () => { scarica(APP.nome.toLowerCase() + '-' + oggi() + '.json', JSON.stringify({ app: APP.nome, dati: D })); toast('Copia scaricata.'); }, 'p')), el('label', { for: 'ric' }, 'Ricarica una copia'), f,
    el('div', { c: 'fila' }, bott('Ricomincia da zero', () => { if (!confirm('Cancello tutto quello che c\'è in ' + APP.nome + '? Non si recupera.' + (conto ? conto.anche() : ''))) return; D = APP.pulisci({}); salva(); vai(APP.viste[0][0]); }, 'testo'))),
    typeof Piu === 'object' ? Piu.riquadro(APP.nome, () => vai('altro')) : null,
    el('p', { c: 'mut' }, APP.nome + ' fa parte della ', el('a', { href: '../index.html' }, 'suite Lab'), '.'));
}
/* ripasso a intervalli crescenti: 1, 3, 7, 16, 35 giorni; se sbagli si riparte */
const INTERVALLI = [1, 3, 7, 16, 35, 90];
const ripassa = (s, ok) => ok ? { g: Math.min(s.g + 1, INTERVALLI.length), quando: piuGiorni(INTERVALLI[Math.min(s.g, INTERVALLI.length - 1)]) } : { g: 0, quando: oggi() };
function lab(o) {
  APP = o; const t = localStorage.getItem(o.chiave);
  try { D = o.pulisci(t === null ? {} : JSON.parse(t) || {}); } catch { try { localStorage.setItem(o.chiave + '-rovinati', t); } catch { } o.rotti = true; D = o.pulisci({}); }
  document.body.prepend(el('a', { c: 'salta', href: '#m', onclick: e => { e.preventDefault(); $('m').focus(); } }, 'Vai al contenuto'), el('header', { id: 'testa' }, el('button', { id: 'marchio', type: 'button', onclick: () => vai(o.viste[0][0]) }, o.nome), el('nav', { id: 'nav', 'aria-label': 'Sezioni' })), el('main', { id: 'm', tabindex: '-1' }), el('div', { id: 'toast', role: 'status', hidden: true }));
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('../service-worker.js').catch(() => { });
  segnaPasso = tornaIndietro(() => vistaOra, v => { try { mostraVista(...(v || [o.viste[0][0]])); } catch { mostraVista(o.viste[0][0]); } });
  vistaOra = [o.viste[0][0]]; disegna();
  { const s = el('script', { src: '../comune/info.js' }); s.onload = () => { const f = typeof ContoLab === 'object' && ContoLab.faccia(); $('marchio').after(Info.tasto(o.nome), ...(f ? [f] : [])); Info.coda(o.nome, () => vistaOra[0] === o.viste[0][0]); }; document.head.append(s); } // consigli e messaggi
  if (typeof ContoLab === 'object') ContoLab.segui(o.nome, o.chiave);
  if (typeof Piu === 'object') { Piu.cancello(o.nome, [o.chiave]); if (o.nome !== 'OggiLab') Diario.segui(o.nome); }
}
