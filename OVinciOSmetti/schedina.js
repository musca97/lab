'use strict';
/* Lettura della schedina (testo o PDF) e calcolo delle probabilità. */

const MARGINE = 0.06; // margine del banco ipotizzato quando non si conoscono tutte le quote

/* ---------- probabilità ---------- */
// Quote di tutti gli esiti: la somma degli inversi supera 1, e il di più è il margine del banco.
function probEvento(v) {
  if (!v.q) return null;
  if (v.tutte && v.tutte.length > 1) {
    const s = v.tutte.reduce((a, q) => a + 1 / q, 0);
    if (s >= 1 && s <= 1.6 && v.tutte.some(q => Math.abs(q - v.q) < 0.005)) return { p: 1 / v.q / s, preciso: true };
  }
  return { p: 1 / v.q / (1 + MARGINE), preciso: false };
}
function probSchedina(ev) {
  if (!ev.length || ev.some(v => !v.q)) return null;
  const l = ev.map(probEvento), nomi = ev.map(v => v.e.trim().toLowerCase()).filter(Boolean);
  return { p: l.reduce((a, x) => a * x.p, 1), preciso: l.every(x => x.preciso), doppi: new Set(nomi).size < nomi.length };
}
const comb = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
// almeno k numeri giusti giocandone n, con e estratti su 90
function probEstrazione(n, k, e) {
  let s = 0;
  for (let i = k; i <= Math.min(n, e); i++) s += comb(n, i) * comb(90 - n, e - i);
  return s / comb(90, e);
}
function percVera(p) {
  const x = p * 100;
  return x.toLocaleString('it-IT', x >= 0.01 ? { maximumFractionDigits: x >= 10 ? 1 : 2 } : { maximumSignificantDigits: 2, maximumFractionDigits: 20 }) + '%';
}
// disegno della probabilità: 100 caselle, oppure 10.000 quando è molto piccola
function disegnoProb(p, parole = 'volte') {
  const piccola = p < 0.02, col = piccola ? 100 : 20, tot = piccola ? 10000 : 100, n = Math.round(p * tot), righe = tot / col, l = 10;
  const s = document.createElementNS(NS, 'svg'), agg = (dove, tag, a) => { const e = document.createElementNS(NS, tag); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); dove.append(e); return e; };
  s.setAttribute('viewBox', '0 0 ' + col * l + ' ' + righe * l); s.setAttribute('class', 'caselle' + (piccola ? ' tante' : ''));
  const testoSotto = !piccola ? 'Su 100 ' + parole + ', quelle chiare sono circa ' + n + '.'
    : n ? 'Qui ci sono 10.000 caselle. Quelle vincenti, di un altro colore, sono ' + n + '.'
      : 'Qui ci sono 10.000 caselle e nessuna è vincente. In media ce n\'è una ogni ' + Math.round(1 / p / tot).toLocaleString('it-IT') + ' quadrati come questo.';
  s.setAttribute('role', 'img'); s.setAttribute('aria-label', testoSotto);
  const casella = (dove, i, classe) => agg(dove, 'rect', { x: i % col * l + 1, y: Math.floor(i / col) * l + 1, width: l - 2, height: l - 2, class: classe });
  if (piccola) {
    const id = 'c' + (disegnoProb.n = (disegnoProb.n || 0) + 1), m = agg(agg(s, 'defs', {}), 'pattern', { id, width: l, height: l, patternUnits: 'userSpaceOnUse' });
    casella(m, 0, 'no'); agg(s, 'rect', { width: col * l, height: righe * l, fill: 'url(#' + id + ')' });
    for (let i = 0; i < n; i++) casella(s, i, 'si');
  } else for (let i = 0; i < tot; i++) casella(s, i, i < n ? 'si' : 'no');
  return el('figure', { c: 'disegno' }, s, el('figcaption', {}, testoSotto));
}
function cartaProb(p, messo, vincita, note) {
  const media = messo && vincita ? Math.round(p * vincita - messo) : null;
  return el('div', { c: 'eroe prob' }, el('p', {}, '🎯 Probabilità di vincere'), el('div', { c: 'grande' }, percVera(p)),
    el('p', {}, p >= 0.1 ? 'Perdi circa ' + Math.round((1 - p) * 100) + ' volte su 100' : 'Vinci circa 1 volta su ' + Math.round(1 / p).toLocaleString('it-IT')),
    disegnoProb(p),
    messo ? el('p', {}, 'Metti ' + eur(messo) + (vincita ? ' · se esce incassi ' + eur(vincita) : '')) : null,
    media === null ? null : el('p', {}, el('b', {}, media < 0 ? 'In media perdi ' + eur(-media) + ' ogni volta che la giochi' : 'Risultato medio ' + segno(media) + ': controlla che le cifre siano giuste')),
    note.filter(Boolean).map(n => el('p', { c: 'piccolo' }, n)));
}
function cartaSchedina(ev, messo, vincita) {
  const r = probSchedina(ev);
  if (!r) return null;
  return cartaProb(r.p, messo, vincita || (messo ? Math.round(messo * quotaTotale(ev)) : null), [
    r.preciso ? 'Calcolata dalle quote di tutti gli esiti, togliendo la parte che si tiene il banco.' : 'Stima: dove mancano le quote di tutti gli esiti suppongo che il banco si tenga circa il 6%.',
    'Nello sport la probabilità esatta non la conosce nessuno: questa è quella che si ricava dalle quote.',
    r.doppi ? '⚠️ Due pronostici sulla stessa partita sono legati fra loro: qui il conto è meno affidabile.' : null]);
}

/* ---------- lettura del testo ---------- */
const NUM = '(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
function leggiSchedina(testoIntero) {
  const righe = testoIntero.split(/\r?\n/).map(r => r.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 400);
  const out = { eventi: [], messo: null, vincita: null, quota: null };
  const V = /vincita|vincite|\bvinci\b|incass|pagamento potenziale|ritorno potenziale/i, M = /importo|puntat|giocato|scommess[oa]\b.*€|\bcosto\b|\bspesa\b|\bstake\b|\bmessi?\b/i;
  const Q = /quota\s*(tot|compl|fin|multip)|totale\s*quot/i, SALTA = /bonus|codice|ticket|biglietto|concession|\bid\b|p\.?\s?iva|numero (eventi|avvenimenti)|data|tel\b/i;
  const PRON = /^(.*?\S)[\s:]+((?:1X|X2|12|1|X|2|gol|goal|gg|ng|no ?gol|no ?goal|s[iì]|no|(?:over|under|u|o) ?\d+[.,]\d)(?: ?(?:finale|ft|ht))?)$/i;
  let ultimo = null;
  const cifra = (r, i) => { const re = new RegExp(NUM, 'g'), a = r.match(re) || (righe[i + 1] || '').match(new RegExp('^[€\\s]*' + NUM + '[€\\s]*(?:EUR|euro)?$', 'i')); return a ? (r.match(re) ? a[a.length - 1] : a[1]) : null; };
  righe.forEach((r, i) => {
    const vuole = Q.test(r) ? 'quota' : V.test(r) ? 'vincita' : M.test(r) ? 'messo' : null;
    if (vuole) {
      const c = cifra(r, i); if (c === null) return;
      if (vuole === 'quota') { const q = Number(c.includes(',') ? c.replace(/\./g, '').replace(',', '.') : c); if (quotaOk(q)) out.quota = q; }
      else if (out[vuole] === null && !/bonus/i.test(r)) out[vuole] = leggiEuro(c);
      ultimo = null; return;
    }
    if (SALTA.test(r)) return;
    // via date e orari, che somigliano a quote
    let t = r.replace(/\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g, ' ').replace(/\b\d{1,2}\/\d{1,2}\b/g, ' ').replace(/\b\d{1,2}:\d{2}\b/g, ' ').replace(/^\s*\d+[.)]\s+/, '').replace(/\s+/g, ' ').trim();
    if (!t || /€/.test(t)) return;
    const m = t.match(/^(|.*[^\d.,])(\d{1,4}[.,]\d{1,2})$/); if (m) m[1] = m[1].replace(/[\s;@|]*(?:quota:?\s*)?$/i, '');
    // "Over 2,5" da solo è un pronostico, non una quota
    const linea = m && /(over|under|handicap|\bu|\bo)\s*$/i.test(m[1]);
    let q = m && !linea ? Number(m[2].replace(',', '.')) : null; if (!quotaOk(q)) q = null;
    const resto = (q ? m[1] : t).replace(/[;|@\s]+$/, '').replace(/;/g, ' ').trim();
    const partita = /\p{L}.*?(\s[-–]\s|\svs?\.?\s).*\p{L}/iu.test(resto);
    if (partita || (q && resto && !(ultimo && !ultimo.q))) {
      const p = resto.match(PRON);
      ultimo = { e: (p ? p[1] : resto).replace(/[\s:|-]+$/, '').slice(0, 80), p: p ? p[2].slice(0, 40) : '', q, esito: 'attesa', tutte: null };
      const mer = ultimo.e.match(/^(.*?(?:\s[-–]\s|\svs?\.?\s).*?)\s+((?:1X2|esito|doppia chance|under|over|goal|gol)\b.*)$/i);
      if (mer) { ultimo.e = mer[1]; ultimo.p = (mer[2] + (ultimo.p ? ': ' + ultimo.p : '')).slice(0, 40); }
      if (out.eventi.length < 20) out.eventi.push(ultimo);
    } else if (ultimo && !ultimo.q) {
      if (resto && !ultimo.p) ultimo.p = resto.slice(0, 40);
      if (q) ultimo.q = q;
    }
  });
  out.eventi = out.eventi.filter(v => v.q || /\s[-–]\s|\svs?\.?\s/i.test(v.e));
  return out;
}

/* ---------- lettura del PDF, senza librerie ---------- */
const lat = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; };
async function gonfia(b) {
  const ds = new DecompressionStream('deflate'), w = ds.writable.getWriter(), r = ds.readable.getReader(), pezzi = [];
  w.write(b).catch(() => {}); w.close().catch(() => {});
  let tot = 0;
  try { for (;;) { const { done, value } = await r.read(); if (done) break; tot += value.length; if (tot > 3e7) break; pezzi.push(value); } } catch { /* byte in più alla fine: si tiene ciò che è uscito */ }
  const o = new Uint8Array(pezzi.reduce((s, p) => s + p.length, 0)); let i = 0;
  for (const p of pezzi) { o.set(p, i); i += p.length; }
  return o;
}
function da85(b) {
  const o = []; let g = [];
  const chiudi = n => { let v = 0; for (const x of g) v = v * 85 + x; o.push(...[v / 16777216, v / 65536, v / 256, v].map(x => Math.floor(x) % 256).slice(0, n)); g = []; };
  for (const c of b) {
    if (c === 126) break;
    if (c === 122 && !g.length) o.push(0, 0, 0, 0);
    else if (c >= 33 && c <= 117) { g.push(c - 33); if (g.length === 5) chiudi(4); }
  }
  if (g.length > 1) { const n = g.length - 1; while (g.length < 5) g.push(84); chiudi(n); }
  return new Uint8Array(o);
}
async function testoPdf(buffer) {
  const by = new Uint8Array(buffer), s = lat(by), ogg = new Map(), re = /(\d+)\s+\d+\s+obj\b/g;
  if (!s.startsWith('%PDF') && s.indexOf('%PDF') > 1024) throw new Error('Il file non è un PDF valido.');
  if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(s)) throw new Error('PDF protetto: copia il testo e incollalo.');
  for (let m; (m = re.exec(s));) {
    const i = re.lastIndex, e = s.indexOf('endobj', i), st = s.indexOf('stream', i);
    if (st >= 0 && (e < 0 || st < e)) {
      const d = s.slice(i, st), ini = st + 6 + (s[st + 6] === '\r' ? 1 : 0) + (s[st + 6] === '\n' || s[st + 7] === '\n' ? 1 : 0);
      const L = d.match(/\/Length\s+(\d+)(?!\s+\d+\s+R)/); let fine = L ? ini + Number(L[1]) : -1;
      if (fine < 0 || !/^\s*endstream/.test(s.slice(fine, fine + 20))) fine = s.indexOf('endstream', ini);
      if (fine < 0) break;
      ogg.set(m[1], { d, b: by.subarray(ini, fine) }); re.lastIndex = fine;
    } else { if (e < 0) break; ogg.set(m[1], { d: s.slice(i, e) }); re.lastIndex = e; }
  }
  const flusso = async o => {
    if (!o || !o.b) return '';
    let b = o.b; const f = (o.d.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/) || [])[1] || '';
    for (const n of f.match(/\w+/g) || []) { if (n === 'ASCII85Decode' || n === 'A85') b = da85(b); else if (n === 'FlateDecode' || n === 'Fl') b = await gonfia(b); else return ''; }
    return lat(b);
  };
  for (const o of [...ogg.values()]) if (/\/Type\s*\/ObjStm/.test(o.d)) {
    const t = await flusso(o), F = Number((o.d.match(/\/First\s+(\d+)/) || [])[1]), h = (t.slice(0, F).match(/\d+/g) || []).map(Number);
    for (let i = 0; i + 1 < h.length; i += 2) if (!ogg.has(String(h[i]))) ogg.set(String(h[i]), { d: t.slice(F + h[i + 1], i + 3 < h.length ? F + h[i + 3] : undefined) });
  }
  const uni = h => { let r = ''; for (let i = 0; i + 3 < h.length + 0; i += 4) r += String.fromCharCode(parseInt(h.substr(i, 4), 16)); return r; };
  const fatti = new Map();
  const carattere = async n => {
    if (fatti.has(n)) return fatti.get(n);
    const o = ogg.get(n), f = { byte: /\/Type0\b/.test(o.d) ? 2 : 1, mappa: null }, tu = o.d.match(/\/ToUnicode\s+(\d+)/);
    if (tu) {
      const c = await flusso(ogg.get(tu[1])); f.mappa = new Map();
      for (const [, x] of c.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const [, a, b] of x.matchAll(/<([\da-f\s]+)>\s*<([\da-f\s]*)>/gi)) f.mappa.set(parseInt(a, 16), uni(b.replace(/\s/g, '')));
      for (const [, x] of c.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const [, a, z, u, l] of x.matchAll(/<([\da-f]+)>\s*<([\da-f]+)>\s*(?:<([\da-f]+)>|\[([^\]]*)\])/gi)) {
        const A = parseInt(a, 16), Z = Math.min(parseInt(z, 16), A + 65535), el = l ? l.match(/[\da-f]+/gi) || [] : null;
        for (let k = A; k <= Z; k++) { if (el) { if (el[k - A]) f.mappa.set(k, uni(el[k - A])); } else { const b = uni(u); f.mappa.set(k, b.slice(0, -1) + String.fromCharCode(b.charCodeAt(b.length - 1) + k - A)); } }
      }
    }
    fatti.set(n, f); return f;
  };
  const w1252 = new TextDecoder('windows-1252');
  const decodifica = (t, f) => {
    if (!f || (!f.mappa && f.byte === 1)) return w1252.decode(Uint8Array.from(t, c => c.charCodeAt(0)));
    if (!f.mappa) return '';
    let r = ''; for (let i = 0; i + f.byte <= t.length; i += f.byte) r += f.mappa.get(f.byte === 2 ? t.charCodeAt(i) * 256 + t.charCodeAt(i + 1) : t.charCodeAt(i)) ?? (f.byte === 1 ? t[i] : '');
    return r;
  };
  const per = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
  const leggi = (c, fonti) => {
    const pezzi = [], I = [1, 0, 0, 1, 0, 0], pila = []; let i = 0, a = [], ctm = I, tm = I, tl = I, lead = 0, f = null, dim = 10;
    const scrivi = t => { if (!t) return; const m = per(tm, ctm); pezzi.push({ x: m[4], y: m[5], s: t, d: Math.abs(dim * Math.hypot(m[0], m[1])) || 10 }); };
    const giu = (x, y) => { tl = per([1, 0, 0, 1, x, y], tl); tm = tl; };
    const stringa = () => {
      let r = '', n = 1; i++;
      for (; i < c.length; i++) {
        const k = c[i];
        if (k === '\\') { const o = c.slice(i + 1, i + 4).match(/^[0-7]{1,3}/); if (o) { r += String.fromCharCode(parseInt(o[0], 8) & 255); i += o[0].length; } else { const z = c[++i]; r += ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', '\n': '', '\r': '' })[z] ?? z; } }
        else if (k === '(') { n++; r += k; } else if (k === ')') { if (!--n) { i++; break; } r += k; } else r += k;
      }
      return r;
    };
    let elenco = null;
    const metti = v => (elenco || a).push(v);
    while (i < c.length) {
      const k = c[i];
      if (/\s/.test(k)) { i++; continue; }
      if (k === '%') { while (i < c.length && c[i] !== '\n' && c[i] !== '\r') i++; continue; }
      if (k === '(') { metti({ t: stringa() }); continue; }
      if (k === '<' && c[i + 1] !== '<') { const e = c.indexOf('>', i); if (e < 0) break; let h = c.slice(i + 1, e).replace(/\s/g, ''); if (h.length % 2) h += '0'; metti({ t: (h.match(/../g) || []).map(x => String.fromCharCode(parseInt(x, 16))).join('') }); i = e + 1; continue; }
      if (k === '<' || k === '>') { i += 2; continue; }
      if (k === '[') { elenco = []; i++; continue; }
      if (k === ']') { a.push(elenco || []); elenco = null; i++; continue; }
      const w = c.slice(i, i + 200).match(/^\/?[^\s()<>[\]{}\/%]*/)[0]; i += w.length || 1;
      if (w[0] === '/') { metti(w.slice(1)); continue; }
      if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)) { metti(Number(w)); continue; }
      if (w === 'q') pila.push(ctm); else if (w === 'Q') ctm = pila.pop() || I; else if (w === 'cm' && a.length >= 6) ctm = per(a.slice(-6), ctm);
      else if (w === 'BT') tm = tl = I; else if (w === 'Tm' && a.length >= 6) tm = tl = a.slice(-6);
      else if (w === 'Td') giu(a[0] || 0, a[1] || 0); else if (w === 'TD') { lead = -a[1] || 0; giu(a[0] || 0, a[1] || 0); }
      else if (w === 'TL') lead = a[0] || 0; else if (w === 'T*') giu(0, -lead);
      else if (w === 'Tf') { f = fonti.get(a[0]) || null; dim = a[1] || 10; }
      else if (w === 'Tj' && a[0]) scrivi(decodifica(a[0].t || '', f));
      else if (w === "'" || w === '"') { giu(0, -lead); const z = a[a.length - 1]; if (z) scrivi(decodifica(z.t || '', f)); }
      else if (w === 'TJ' && Array.isArray(a[0])) scrivi(a[0].map(z => typeof z === 'number' ? (z < -200 ? ' ' : '') : decodifica(z.t || '', f)).join(''));
      else if (w === 'BI') { const e = c.indexOf('EI', i); i = e < 0 ? c.length : e + 2; }
      a = [];
    }
    pezzi.sort((p, q) => q.y - p.y);
    const righe = [];
    for (const p of pezzi) { const r = righe[righe.length - 1]; if (r && Math.abs(r.y - p.y) < Math.max(2, p.d * .3)) r.l.push(p); else righe.push({ y: p.y, l: [p] }); }
    return righe.map(r => r.l.sort((p, q) => p.x - q.x).reduce((t, p, k, l) => t + (k && !(l[k - 1].s.length <= 3 && p.x - l[k - 1].x < l[k - 1].s.length * p.d * (l[k - 1].s.length === 1 ? .8 : .62)) ? ' ' : '') + p.s, '')).join('\n');
  };
  const nomiFonti = async t => { const m = new Map(); for (const [, n, r] of t.matchAll(/\/([^\s\/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)) if (ogg.has(r) && /\/Type\s*\/Font\b/.test(ogg.get(r).d)) m.set(n, await carattere(r)); return m; };
  const tutte = await nomiFonti([...ogg.values()].map(o => o.d).join('\n')), pagine = [];
  for (const o of ogg.values()) if (/\/Type\s*\/Page(?![s\w])/.test(o.d)) {
    let ris = o.d;
    for (const chiave of ['Resources', 'Font']) { const r = ris.match(new RegExp('/' + chiave + '\\s+(\\d+)\\s+\\d+\\s+R')); if (r && ogg.has(r[1])) ris += '\n' + ogg.get(r[1]).d; }
    const fonti = new Map([...tutte, ...await nomiFonti(ris)]);
    let ids = (o.d.match(/\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/) || [])[1] || '';
    const solo = ids.match(/^(\d+)/); if (solo && ogg.has(solo[1]) && !ogg.get(solo[1]).b) ids = ogg.get(solo[1]).d;
    let c = ''; for (const [, n] of ids.matchAll(/(\d+)\s+\d+\s+R/g)) c += await flusso(ogg.get(n)) + '\n';
    pagine.push(leggi(c, fonti));
  }
  if (!pagine.join('').trim()) for (const o of ogg.values()) if (o.b && /\/Subtype\s*\/Form/.test(o.d)) pagine.push(leggi(await flusso(o), tutte));
  return pagine.join('\n').replace(/\0/g, '').trim();
}

/* ---------- Lotto e SuperEnalotto: calcolo esatto ---------- */
function calcolatoreEstrazione(iniziale, cambia) {
  const tipo = el('select', { id: 'etipo' }, [['lotto', 'Lotto, una ruota'], ['tutte', 'Lotto, tutte le ruote'], ['super', 'SuperEnalotto']].map(([v, t]) => el('option', { value: v }, t)));
  const quanti = el('input', { id: 'equanti', type: 'number', min: 1, max: 20, value: 2 }), giusti = el('input', { id: 'egiusti', type: 'number', min: 1, max: 6, value: 2 });
  if (iniziale) { tipo.value = iniziale.tipo; quanti.value = iniziale.n; giusti.value = iniziale.k; }
  const agg = () => {
    const n = Number(quanti.value), k = Number(giusti.value), e = tipo.value === 'super' ? 6 : 5, min = tipo.value === 'super' ? 6 : 1;
    const ok = Number.isInteger(n) && Number.isInteger(k) && n >= min && n <= 20 && k >= 1 && k <= Math.min(e, n);
    cambia(ok ? { tipo: tipo.value, n, k } : null, ok ? '' : tipo.value === 'super' ? 'Nel SuperEnalotto si giocano almeno 6 numeri.' : 'Controlla: i numeri da indovinare sono al massimo 5 e non più di quelli giocati.');
  };
  tipo.onchange = () => { if (tipo.value === 'super' && Number(quanti.value) < 6) { quanti.value = 6; giusti.value = 6; } agg(); };
  quanti.oninput = giusti.oninput = agg;
  return { nodo: el('div', {}, el('h2', {}, '🔢 I tuoi numeri'), el('label', { for: 'etipo' }, 'Tipo'), tipo, el('label', { for: 'equanti' }, 'Quanti numeri giochi'), quanti, el('label', { for: 'egiusti' }, 'Quanti ne devi indovinare (ambo 2, terno 3…)'), giusti), agg };
}
function probLotto(x) {
  const p = probEstrazione(x.n, x.k, x.tipo === 'super' ? 6 : 5);
  return x.tipo === 'tutte' ? 1 - Math.pow(1 - p, 10) : p;
}
const cartaLotto = (x, messo, vincita) => cartaProb(probLotto(x), messo, vincita, ['Calcolo esatto: ' + x.n + ' numeri giocati, almeno ' + x.k + ' giusti.', 'Numeri «in ritardo» o «frequenti» non cambiano la percentuale.']);
