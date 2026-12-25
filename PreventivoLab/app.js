/* PreventivoLab - le schermate. */
'use strict';
if (!window.structuredClone) window.structuredClone = x => JSON.parse(JSON.stringify(x)); // iPhone con iOS 14 o 15
const VENDITA = false;           // lasciare false: gratis o a pagamento si decide in «Cassa Lab (solo PC)»
const LIMITE_GRATIS = 5;         // vale solo quando VENDITA diventa true
function pro() { return !VENDITA; } // quando si vende, qui si controllerà il codice di licenza

function el(tag, attr, ...figli) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k !== 'value') n.setAttribute(k, v === true ? '' : v);
  }
  for (const f of figli.flat(Infinity)) if (f != null && f !== false) n.append(f instanceof Node ? f : document.createTextNode(String(f)));
  if (attr && attr.value != null) n.value = attr.value;
  return n;
}

const $ = s => document.querySelector(s);
const avvio = D.carica(window.localStorage);
let S = avvio.stato;
let bozza = null, sporco = false, hashPrima = '';
const oggi = () => C.oggi();
const giorniFra = (da, a) => Math.round((Date.parse(a + 'T12:00:00') - Date.parse(da + 'T12:00:00')) / 864e5);
const dataInvio = q => q.inviatoIl || q.data;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function salva() {
  if (avvio.blocco) { avvisa('Non salvato: vedi l’avviso in alto.'); return false; }
  try { localStorage.setItem(D.CHIAVE, JSON.stringify(S)); return true; }
  catch (e) { avvisa('NON salvato: lo spazio del browser è pieno. Scarica una copia da Altro.'); return false; }
}
let tAvviso;
function avvisa(msg) {
  const a = $('#toast'); a.textContent = msg; a.classList.add('su');
  clearTimeout(tAvviso); tAvviso = setTimeout(() => a.classList.remove('su'), 3500);
}
function vai(h) { if (location.hash === '#' + h) disegna(); else location.hash = h; }

async function copia(t) {
  try { await navigator.clipboard.writeText(t); avvisa('Testo copiato'); }
  catch (e) {
    const a = el('textarea', { class: 'fuori' }); a.value = t; document.body.append(a); a.select();
    const ok = document.execCommand('copy'); a.remove(); avvisa(ok ? 'Testo copiato' : 'Non riesco a copiare: seleziona il testo a mano.');
  }
}
function scarica(nome, contenuto, tipo) {
  const u = URL.createObjectURL(new Blob([contenuto], { type: tipo }));
  const a = el('a', { href: u, download: nome }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 4000);
}

/* ---------- pezzi comuni ---------- */
let nCampo = 0;
function campo(etichetta, input, aiuto) {
  const id = input.id || 'c' + (++nCampo); input.id = id;
  return el('div', { class: 'campo' }, el('label', { for: id }, etichetta), input, aiuto ? el('small', {}, aiuto) : null);
}
const inp = (value, extra) => el('input', Object.assign({ type: 'text', value: value ?? '', autocomplete: 'off' }, extra));
const num = (value, extra) => inp(value, Object.assign({ inputmode: 'decimal' }, extra));
const area = (value, extra) => el('textarea', Object.assign({ rows: 3, value: value ?? '' }, extra));
const scelta = (value, opzioni, extra) => el('select', Object.assign({ value }, extra), opzioni.map(([v, t]) => el('option', { value: v }, t)));
// per le select il valore va impostato dopo le opzioni: lo fa el() alla fine
const bottone = (testo, fn, cls) => el('button', { type: 'button', class: 'b ' + (cls || ''), onclick: fn }, testo);
const collegamento = (testo, h, cls) => el('a', { href: '#' + h, class: 'b ' + (cls || '') }, testo);
const titolo = (t, sotto) => el('div', { class: 'testata-pagina' }, el('h1', { tabindex: '-1' }, t), sotto ? el('p', {}, sotto) : null);
const scheda = (...f) => el('section', { class: 'scheda' }, f);
const vuoto = (t, ...azioni) => el('div', { class: 'vuoto' }, el('p', {}, t), el('div', { class: 'azioni' }, azioni));
const timbro = s => el('span', { class: 'timbro t-' + s }, s);
const segnoEsempio = x => x.esempio ? el('span', { class: 'timbro t-esempio' }, 'esempio') : null;

function rigaLista(q, destra, sotto) {
  return el('li', {}, el('a', { href: '#preventivo/' + q.id, class: 'voce' },
    el('span', { class: 'v-sx' }, el('strong', {}, q.cliente.nome || 'Senza nome'),
      el('small', {}, 'n. ' + Stampa.numeroDi(q) + (q.titolo ? ' · ' + q.titolo : '')),
      sotto ? el('small', { class: 'v-nota' }, sotto) : null),
    el('span', { class: 'v-dx' }, el('strong', { class: 'soldi' }, destra ?? C.euro(C.totali(q).totale)), timbro(C.statoVisto(q, oggi())), segnoEsempio(q))));
}

/* ---------- esempio ---------- */
const haEsempio = () => ['clienti', 'listino', 'preventivi'].some(k => S[k].some(x => x.esempio));
function togliEsempio() {
  for (const k of ['clienti', 'listino', 'preventivi']) S[k] = S[k].filter(x => !x.esempio);
  salva(); avvisa('Esempio tolto. I tuoi dati non sono stati toccati.'); vai('home'); 
}
function caricaEsempio() {
  const e = creaEsempio(oggi());
  for (const k of ['clienti', 'listino', 'preventivi']) S[k] = S[k].filter(x => !x.esempio).concat(e[k]);
  salva(); avvisa('Esempio caricato: sono dati inventati.'); vai('home');
}

/* ---------- oggi ---------- */
function vistaHome() {
  const g = oggi(), mese = g.slice(0, 7), P = S.preventivi;
  const bozze = P.filter(q => q.stato === 'bozza');
  const inScadenza = P.filter(q => C.statoVisto(q, g) === 'inviato' && q.validoFino && q.validoFino <= C.piuGiorni(g, 7));
  const incassi = P.map(q => [q, C.incasso(q, g)]).filter(([, i]) => i.daIncassare).sort(ordineIncassi);
  // le somme contano solo i dati veri, a meno che ci siano soltanto esempi
  const veri = P.some(q => !q.esempio) ? P.filter(q => !q.esempio) : P;
  const delMese = veri.filter(q => q.data.startsWith(mese));
  const somma = l => l.reduce((s, q) => s + C.totali(q).totale, 0);
  const accettati = veri.filter(q => q.stato === 'accettato' && q.accettatoIl.startsWith(mese));
  const incassato = veri.flatMap(q => q.pagamenti).filter(p => p.data.startsWith(mese)).reduce((s, p) => s + p.cents, 0);
  const conEsito = veri.filter(q => ['accettato', 'rifiutato', 'scaduto'].includes(C.statoVisto(q, g)));
  const si = conEsito.filter(q => q.stato === 'accettato').length;
  const daVeri = incassi.filter(([q]) => veri.includes(q)), attesa = daVeri.reduce((s, [, i]) => s + i.residuo, 0), inRitardo = daVeri.filter(([, i]) => i.inRitardo).length;
  const daRichiamare = P.filter(q => q.stato === 'inviato' && dataInvio(q) <= C.piuGiorni(g, -7)).sort((a, b) => dataInvio(a).localeCompare(dataInvio(b)));
  const blocco = (t, l, ...f) => l.length ? [el('h2', {}, t), el('ul', { class: 'lista' }, l), f] : null;
  const numerone = (t, v, s) => el('div', { class: 'numerone' }, el('span', {}, t), el('strong', {}, v), s ? el('small', {}, s) : null);

  return [
    el('section', { class: 'eroe' + (P.length ? ' con-dati' : '') }, el('div', { class: 'detto' },
      el('p', { class: 'giorno' }, new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())),
      P.length ? [el('h1', { tabindex: '-1' }, attesa ? [el('span', {}, 'Da incassare '), C.euro(attesa)] : 'Nessuno ti deve soldi'), el('p', {}, attesa ? (inRitardo ? (inRitardo === 1 ? 'Un cliente è in ritardo.' : inRitardo + ' clienti sono in ritardo.') : 'Nessuno è in ritardo.') : 'Quando un cliente accetta, qui vedi quanto manca.')]
        : [el('h1', { tabindex: '-1' }, 'Fai il primo preventivo'), el('p', {}, 'Scrivi il lavoro e i prezzi, poi lo mandi. Ci vogliono due minuti. Qui poi vedi chi deve ancora pagarti.')],
      el('div', { class: 'azioni' }, collegamento('+ Nuovo preventivo', 'nuovo', 'principale grande'), P.length ? collegamento('Calcola il prezzo giusto', 'prezzo') : bottone('Prova con un esempio', caricaEsempio)),
      P.length ? null : el('p', {}, el('a', { href: '#dati' }, 'Prima metti il nome della tua attività'))), el('img', { src: 'manifesto.svg', alt: '', width: 600, height: 400 })),
    blocco('Da incassare', incassi.slice(0, 4).map(([q, i]) => rigaLista(q, C.euro(i.residuo), i.inRitardo ? 'IN RITARDO dal ' + C.dataIt(q.pagareEntro) : i.accontoMancante ? 'Acconto da ricevere: ' + C.euro(i.accontoMancante) : '')),
      el('p', {}, el('a', { href: '#incassi' }, 'Vedi tutti gli incassi'))),
    blocco('Bozze da mandare', bozze.slice(0, 5).map(q => rigaLista(q))),
    blocco('Da richiamare', daRichiamare.slice(0, 5).map(q => { const gg = giorniFra(dataInvio(q), g); return rigaLista(q, null, 'Mandato il ' + C.dataIt(dataInvio(q)) + ' · nessuna risposta da ' + gg + (gg === 1 ? ' giorno' : ' giorni')); }),
      el('p', {}, 'Preventivi mandati da almeno 7 giorni senza risposta. Apri il preventivo per chiamare o scrivere.')),
    blocco('In scadenza entro 7 giorni', inScadenza.map(q => rigaLista(q, null, 'Vale fino al ' + C.dataIt(q.validoFino)))),
    P.length && !incassi.length && !bozze.length && !inScadenza.length ? scheda(el('p', {}, 'Oggi non c\'è niente di urgente. Nessuna bozza da mandare, nessuna scadenza vicina e niente da incassare.')) : null,
    P.length ? [el('h2', {}, 'Questo mese'), el('div', { class: 'numeri' },
      numerone('Preventivati', C.euro(somma(delMese)), delMese.length + (delMese.length === 1 ? ' preventivo' : ' preventivi')),
      numerone('Accettati', C.euro(somma(accettati)), accettati.length + (accettati.length === 1 ? ' lavoro' : ' lavori')),
      numerone('Incassati', C.euro(incassato)),
      numerone('Accettazione', conEsito.length ? Math.round(si * 100 / conEsito.length) + '%' : '–', conEsito.length ? si + ' su ' + conEsito.length + ' decisi, da quando usi l\'app' : 'ancora nessun esito'))] : null
  ];
}

/* ---------- elenco preventivi ---------- */
let filtro = 'tutti', cerca = '', ordine = 'recenti';
const ORDINI = {
  recenti: (a, b) => b.data.localeCompare(a.data) || b.num - a.num,
  importo: (a, b) => C.totali(b).totale - C.totali(a).totale,
  scadenza: (a, b) => (a.validoFino || '9999').localeCompare(b.validoFino || '9999') || b.data.localeCompare(a.data)
};
function vistaPreventivi() {
  const box = el('div');
  const riempi = () => {
    const q = cerca.trim().toLowerCase(), cifra = q ? C.leggiNumero(q, 2) : null; // se scrivi 3500 cerca anche il totale 3.500,00 €
    const l = S.preventivi.filter(x => (filtro === 'tutti' || C.statoVisto(x, oggi()) === filtro) &&
      (!q || (x.cliente.nome + ' ' + x.titolo + ' ' + Stampa.numeroDi(x)).toLowerCase().includes(q) || (cifra !== null && C.totali(x).totale === cifra)))
      .sort(ORDINI[ordine]);
    box.replaceChildren(l.length ? el('ul', { class: 'lista' }, l.map(x => rigaLista(x, null, C.dataIt(x.data))))
      : vuoto(S.preventivi.length ? 'Nessun preventivo con questo filtro.' : 'Non hai ancora preventivi. Il primo richiede due minuti.',
        collegamento('+ Nuovo preventivo', 'nuovo', 'principale'), !S.preventivi.length ? bottone('Prova con un esempio', caricaEsempio) : null));
  };
  riempi();
  return [titolo('Preventivi'), el('div', { class: 'azioni' }, collegamento('+ Nuovo preventivo', 'nuovo', 'principale grande')),
    el('div', { class: 'due' },
      campo('Cerca (cliente, lavoro, numero, importo)', inp(cerca, { type: 'search', oninput: e => { cerca = e.target.value; riempi(); } }), 'Puoi scrivere anche un importo, per esempio 3500.'),
      campo('Stato', scelta(filtro, [['tutti', 'Tutti'], ['bozza', 'Bozze'], ['inviato', 'Inviati'], ['accettato', 'Accettati'], ['rifiutato', 'Rifiutati'], ['scaduto', 'Scaduti']], { onchange: e => { filtro = e.target.value; riempi(); } })),
      campo('Ordina', scelta(ordine, [['recenti', 'Più recenti'], ['importo', 'Importo più alto'], ['scadenza', 'Scadenza più vicina']], { onchange: e => { ordine = e.target.value; riempi(); } }))),
    box];
}

/* ---------- editor ---------- */
const rigaVuota = () => ({ desc: '', unita: 'a corpo', qta: '1', prezzo: '', sconto: '', iva: String(S.dati.ivaPredef) });
const rigaForm = r => ({ desc: r.desc, unita: r.unita, qta: C.numero(r.qta, 3), prezzo: C.numero(r.prezzo, 2), sconto: r.sconto ? C.numero(r.sconto, 2) : '', iva: String(r.iva) });

function nuovaBozza() {
  const g = oggi(), anno = Number(g.slice(0, 4));
  return {
    id: uid(), nuovo: true, anno, num: String(C.prossimoNumero(S.preventivi, anno)), numToccato: false, data: g, validoFino: C.piuGiorni(g, S.dati.validitaGiorni),
    stato: 'bozza', clienteId: '', cliente: { nome: '', telefono: '', email: '', indirizzo: '' }, titolo: '', righe: [], sconto: '', acconto: '',
    ivaModo: S.dati.ivaModo, notaIva: S.dati.notaSenzaIva, note: '', accettatoIl: '', pagareEntro: '', pagamenti: [], esempio: false
  };
}
function bozzaDa(q) {
  return Object.assign(structuredClone(q), { num: String(q.num), numToccato: true, righe: q.righe.map(rigaForm), sconto: q.sconto ? C.numero(q.sconto, 2) : '', acconto: q.acconto ? C.numero(q.acconto, 2) : '' });
}

/* Traduce la bozza in preventivo; gli errori dicono quale campo correggere. */
function daBozza(b) {
  const errori = [];
  const n = (t, dec, max, cosa, vale) => {
    if (String(t).trim() === '' && vale !== undefined) return vale;
    const x = C.leggiNumero(t, dec);
    if (x == null || x > max) { errori.push(cosa + ': numero non valido'); return 0; }
    return x;
  };
  const righe = b.righe.map((r, i) => {
    const dove = 'Riga ' + (i + 1);
    if (!r.desc.trim()) errori.push(dove + ': manca la descrizione');
    return {
      desc: r.desc.trim(), unita: r.unita, qta: n(r.qta, 3, D.MAX.qta, dove + ', quantità'), prezzo: n(r.prezzo, 2, D.MAX.prezzo, dove + ', prezzo'),
      sconto: n(r.sconto, 2, D.MAX.pct, dove + ', sconto', 0), iva: b.ivaModo === 'senza' ? 0 : n(r.iva === 'altra' ? '' : r.iva, 0, D.MAX.pct, dove + ', IVA')
    };
  });
  // le aliquote sono tenute in centesimi di punto
  const q = Object.assign({}, b, {
    righe, sconto: n(b.sconto, 2, D.MAX.pct, 'Sconto sul totale', 0), acconto: n(b.acconto, 2, D.MAX.pct, 'Acconto', 0),
    num: Number(b.num), anno: Number((b.data || '').slice(0, 4)), titolo: b.titolo.trim()
  });
  delete q.nuovo; delete q.numToccato;
  if (!C.dataValida(b.data)) errori.push('La data del preventivo non è valida');
  if (b.validoFino && !C.dataValida(b.validoFino)) errori.push('La data di validità non è valida');
  if (b.validoFino && b.validoFino < b.data) errori.push('La validità finisce prima della data del preventivo');
  if (!/^\d{1,6}$/.test(String(b.num).trim()) || !q.num) errori.push('Il numero deve essere un intero da 1 in su');
  return { q, errori };
}

function campoIva(valore, cambia, etichetta) {
  // valore in centesimi di punto, come testo ("2200"); "altra:..." per le aliquote libere
  const std = ['2200', '1000', '400', '0'].includes(valore);
  const libero = num(std ? '' : C.numero(Number(valore) || 0, 2), { 'aria-label': 'Aliquota IVA in percentuale', class: 'iva-libera', oninput: e => { const x = C.leggiNumero(e.target.value, 2); cambia(x == null || x > 10000 ? 'altra' : String(x)); } });
  libero.hidden = std;
  const sel = scelta(std ? valore : 'altra', [['2200', '22%'], ['1000', '10%'], ['400', '4%'], ['0', '0%'], ['altra', 'altra…']], {
    onchange: e => { const v = e.target.value; libero.hidden = v !== 'altra'; if (v !== 'altra') cambia(v); else { cambia('altra'); libero.value = ''; libero.focus(); } }
  });
  const c = campo(etichetta || 'IVA', sel); c.append(libero); return c;
}

function vistaEditor() {
  const b = bozza;
  const tocca = () => { sporco = true; aggiorna(); };
  const totBox = el('div', { class: 'totali', 'aria-live': 'polite' }), avvisoNum = el('p', { class: 'attenzione', role: 'alert' });
  const righeBox = el('div'), erroriBox = el('div', { class: 'errori', role: 'alert', tabindex: '-1' });
  const importi = [];

  function aggiorna() {
    const ridotta = Object.assign({}, b, { righe: b.righe.map(r => Object.assign({}, r, { desc: r.desc || '-', qta: C.leggiNumero(r.qta, 3) == null ? '0' : r.qta, prezzo: C.leggiNumero(r.prezzo, 2) == null ? '0' : r.prezzo })) });
    const { q } = daBozza(ridotta);
    q.righe.forEach(r => { r.qta = Math.min(r.qta, D.MAX.qta); r.prezzo = Math.min(r.prezzo, D.MAX.prezzo); });
    const t = C.totali(q);
    importi.forEach((n, i) => { if (t.righe[i]) n.textContent = C.euro(t.righe[i].netto); });
    const r = (a, v, cls) => el('div', { class: cls || '' }, el('span', {}, a), el('span', {}, v));
    totBox.replaceChildren(...[
      t.sconto ? r('Sconto', '− ' + C.euro(t.sconto)) : null,
      b.ivaModo !== 'senza' ? r('Imponibile', C.euro(t.imponibile)) : null,
      ...(b.ivaModo !== 'senza' ? t.iva.map(x => r('IVA ' + Stampa.pct(x.aliquota), C.euro(x.imposta))) : []),
      r('Totale', C.euro(t.totale), 'grosso'),
      q.acconto ? r('Acconto', C.euro(t.acconto)) : null, q.acconto ? r('Saldo', C.euro(t.saldo)) : null].filter(Boolean));
    const n = Number(b.num), anno = Number((b.data || '').slice(0, 4));
    avvisoNum.textContent = C.doppione(S.preventivi, { id: b.id, num: n, anno }) && !b.esempio ? 'Attenzione: il numero ' + n + '/' + anno + ' esiste già.' : '';
  }

  function disegnaRighe(fuoco) {
    importi.length = 0;
    righeBox.replaceChildren(...(b.righe.length ? b.righe.map((r, i) => {
      const imp = el('strong', { class: 'soldi' }); importi.push(imp);
      const f = (k, extra, tipo) => (tipo || num)(r[k], Object.assign({ oninput: e => { r[k] = e.target.value; tocca(); } }, extra));
      return el('fieldset', { class: 'riga' }, el('legend', {}, 'Riga ' + (i + 1)),
        campo('Descrizione', f('desc', { maxlength: 500 }, inp)),
        el('div', { class: 'griglia' },
          campo('Quantità', f('qta')),
          campo('Unità', scelta(r.unita, D.UNITA.map(u => [u, u]), { onchange: e => { r.unita = e.target.value; tocca(); } })),
          campo('Prezzo €', f('prezzo')),
          campo('Sconto %', f('sconto', { placeholder: '0' })),
          b.ivaModo !== 'senza' ? campoIva(r.iva, v => { r.iva = v; tocca(); }) : null),
        el('div', { class: 'riga-piede' }, imp, bottone('Togli riga', () => { b.righe.splice(i, 1); sporco = true; disegnaRighe(); }, 'piano')));
    }) : [el('p', { class: 'vuoto' }, 'Nessuna riga. Aggiungine una dal listino o scrivila a mano.')]));
    aggiorna();
    if (fuoco) { const u = righeBox.querySelector('.riga:last-child input'); if (u) u.focus(); }
  }

  const cli = k => inp(b.cliente[k], { maxlength: k === 'indirizzo' ? 200 : 120, type: k === 'telefono' ? 'tel' : k === 'email' ? 'email' : 'text', oninput: e => { b.cliente[k] = e.target.value; if (k === 'nome') b.clienteId = ''; tocca(); },
    // i dati dalla rubrica arrivano quando il nome è finito, non a metà digitazione
    onchange: e => { const c = k === 'nome' && S.clienti.find(c => c.nome === e.target.value); if (c) { prendiCliente(c); tocca(); } } });
  const campiCli = { nome: cli('nome'), telefono: cli('telefono'), email: cli('email'), indirizzo: cli('indirizzo') };
  const scontoIn = num(b.sconto, { placeholder: '0', oninput: e => { b.sconto = e.target.value; tocca(); } });
  function prendiCliente(c) {
    b.clienteId = c.id;
    for (const k in campiCli) { b.cliente[k] = c[k]; campiCli[k].value = c[k]; }
    if (c.sconto) { b.sconto = C.numero(c.sconto, 2); scontoIn.value = b.sconto; avvisa('Sconto di questo cliente: ' + Stampa.pct(c.sconto) + '. Puoi cambiarlo.'); }
  }
  const selCliente = S.clienti.length ? campo('Scegli dalla rubrica', scelta(b.clienteId, [['', '— nuovo o scritto a mano —'], ...S.clienti.map(c => [c.id, c.nome + (c.esempio ? ' (esempio)' : '')])], { onchange: e => { const c = S.clienti.find(c => c.id === e.target.value); if (c) prendiCliente(c); else b.clienteId = ''; tocca(); } })) : null;

  const numInput = inp(b.num, { inputmode: 'numeric', maxlength: 6, oninput: e => { b.num = e.target.value.trim(); b.numToccato = true; tocca(); } });
  const selListino = S.listino.length ? scelta('', [['', '+ Aggiungi dal listino…'], ...S.listino.map(v => [v.id, v.nome + ' · ' + C.euro(v.prezzo) + '/' + v.unita + (v.esempio ? ' (esempio)' : '')])], {
    'aria-label': 'Aggiungi una voce dal listino', onchange: e => {
      const v = S.listino.find(v => v.id === e.target.value); e.target.value = '';
      if (v) { b.righe.push({ desc: v.nome, unita: v.unita, qta: '1', prezzo: C.numero(v.prezzo, 2), sconto: '', iva: String(v.iva) }); sporco = true; disegnaRighe(); avvisa('Aggiunta: ' + v.nome); }
    }
  }) : null;

  const notaIva = campo('Nota da scrivere sul preventivo', area(b.notaIva, { rows: 2, maxlength: 500, oninput: e => { b.notaIva = e.target.value; tocca(); } }), 'Il testo giusto per la tua situazione chiedilo al commercialista.');
  notaIva.hidden = b.ivaModo !== 'senza';

  function conferma(e) {
    e.preventDefault();
    const { q, errori } = daBozza(b);
    if (!b.righe.length) errori.push('Aggiungi almeno una riga');
    if (!b.cliente.nome.trim()) errori.push('Scrivi il nome del cliente');
    erroriBox.replaceChildren(...errori.map(x => el('p', {}, x)));
    if (errori.length) { erroriBox.focus(); erroriBox.scrollIntoView({ block: 'center' }); return; }
    if (!q.esempio && C.doppione(S.preventivi, q) && !confirm('Il numero ' + Stampa.numeroDi(q) + ' è già usato. Salvo lo stesso?')) return;
    let buono;
    try { buono = D.controlla.preventivo(q); } catch (err) { erroriBox.replaceChildren(el('p', {}, 'Qualcosa non va: ' + err.message + '. Controlla le righe.')); return; }
    if (!Number.isSafeInteger(C.totali(buono).totale)) { erroriBox.replaceChildren(el('p', {}, 'Il totale è troppo grande.')); return; }
    const primaClienti = S.clienti, primaPrev = S.preventivi.slice();
    buono.cliente.nome = buono.cliente.nome.trim();
    if (!buono.clienteId && !buono.esempio) {
      let c = S.clienti.find(c => !c.esempio && c.nome.toLowerCase() === buono.cliente.nome.toLowerCase());
      if (!c) { c = Object.assign({ id: uid(), note: '', esempio: false }, buono.cliente); S.clienti = S.clienti.concat(c); }
      buono.clienteId = c.id;
    }
    const i = S.preventivi.findIndex(x => x.id === buono.id);
    if (i < 0) S.preventivi.push(buono); else S.preventivi[i] = buono;
    if (!salva()) { S.clienti = primaClienti; S.preventivi = primaPrev; return; }
    sporco = false; bozza = null; avvisa('Preventivo salvato'); vai('preventivo/' + buono.id);
  }

  const form = el('form', { onsubmit: conferma, novalidate: true },
    scheda(el('h2', {}, 'Cliente'), selCliente, campo('Nome', campiCli.nome),
      el('details', { open: !!(b.cliente.telefono || b.cliente.email || b.cliente.indirizzo) }, el('summary', {}, 'Telefono, email, indirizzo'),
        campo('Telefono', campiCli.telefono), campo('Email', campiCli.email), campo('Indirizzo', campiCli.indirizzo))),
    scheda(el('h2', {}, 'Lavoro'), campo('Titolo del lavoro (facoltativo)', inp(b.titolo, { maxlength: 200, placeholder: 'es. Rifacimento bagno', oninput: e => { b.titolo = e.target.value; tocca(); } })),
      campo('IVA in questo preventivo', scelta(b.ivaModo, [['iva', 'Con IVA'], ['senza', 'Senza IVA (es. forfettario)']], { onchange: e => { b.ivaModo = e.target.value; notaIva.hidden = b.ivaModo !== 'senza'; sporco = true; disegnaRighe(); } })), notaIva),
    el('h2', {}, 'Righe'), righeBox,
    el('div', { class: 'azioni' }, selListino, bottone('+ Riga libera', () => { b.righe.push(rigaVuota()); sporco = true; disegnaRighe(true); })),
    scheda(el('h2', {}, 'Totale'),
      el('div', { class: 'due' },
        campo('Sconto sul totale %', scontoIn),
        campo('Acconto richiesto %', num(b.acconto, { placeholder: '0', oninput: e => { b.acconto = e.target.value; tocca(); } }))),
      totBox),
    scheda(el('h2', {}, 'Numero, date, note'),
      el('div', { class: 'due' },
        campo('Numero', numInput),
        campo('Data', inp(b.data, { type: 'date', onchange: e => { b.data = e.target.value; const a = Number(b.data.slice(0, 4)); if (b.nuovo && !b.numToccato && a) numInput.value = b.num = String(C.prossimoNumero(S.preventivi, a)); tocca(); } })),
        campo('Valido fino al', inp(b.validoFino, { type: 'date', onchange: e => { b.validoFino = e.target.value; tocca(); } }))),
      avvisoNum,
      campo('Note per il cliente', area(b.note, { maxlength: 3000, placeholder: 'es. Tempi, materiali esclusi, modo di pagamento', oninput: e => { b.note = e.target.value; tocca(); } }))),
    erroriBox,
    el('div', { class: 'azioni barra-salva' }, el('button', { type: 'submit', class: 'b principale grande' }, 'Salva preventivo'),
      bottone('Annulla', () => { sporco = false; const id = b.id, n = b.nuovo; bozza = null; vai(n ? 'preventivi' : 'preventivo/' + id); }, 'piano')));
  disegnaRighe();
  return [titolo(b.nuovo ? 'Nuovo preventivo' : 'Modifica preventivo', b.pagamenti.length ? 'Ha già dei pagamenti registrati: se cambi il totale cambia anche quello che resta.' : ''), form];
}

/* ---------- un preventivo ---------- */
function cambiaStato(q, s) {
  if (q.stato === s) return;
  if (q.stato === 'accettato' && q.pagamenti.length && !confirm('Ci sono pagamenti registrati. Se cambi stato, il preventivo esce dagli incassi, ma i pagamenti restano. Continuo?')) return;
  q.stato = s;
  if (s === 'accettato') { q.accettatoIl = oggi(); if (!q.pagareEntro) q.pagareEntro = C.piuGiorni(oggi(), 30); }
  if (s === 'inviato') q.inviatoIl = oggi();
  salva(); disegna();
}
function duplica(q) {
  if (limiteRaggiunto()) return avvisoLimite();
  const g = oggi(), anno = Number(g.slice(0, 4));
  const n = Object.assign(structuredClone(q), { id: uid(), anno, num: C.prossimoNumero(S.preventivi, anno), data: g, validoFino: C.piuGiorni(g, S.dati.validitaGiorni), stato: 'bozza', accettatoIl: '', pagareEntro: '', pagamenti: [], inviatoIl: '', firma: '', firmatoIl: '', esempio: false });
  S.preventivi.push(n); salva(); avvisa('Copia creata: n. ' + Stampa.numeroDi(n)); vai('preventivo/' + n.id);
}
/* Firma del cliente: il cliente firma con il dito su una tela bianca; la firma (PNG) finisce nel preventivo e sul foglio. */
function apriFirma(q) {
  const tela = el('canvas', { class: 'firma-tela', width: 600, height: 260, role: 'img', 'aria-label': 'Area per la firma' });
  const ctx = tela.getContext('2d');
  let disegno = false, ultimo = null, tratti = 0;
  const bianco = () => { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, tela.width, tela.height); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#14202e'; };
  bianco();
  const punto = e => { const r = tela.getBoundingClientRect(); return [(e.clientX - r.left) * tela.width / r.width, (e.clientY - r.top) * tela.height / r.height]; };
  tela.addEventListener('pointerdown', e => { e.preventDefault(); tela.setPointerCapture(e.pointerId); disegno = true; ultimo = punto(e); ctx.beginPath(); ctx.moveTo(ultimo[0], ultimo[1]); ctx.lineTo(ultimo[0] + .1, ultimo[1] + .1); ctx.stroke(); tratti++; });
  tela.addEventListener('pointermove', e => { if (!disegno) return; const p = punto(e); ctx.beginPath(); ctx.moveTo(ultimo[0], ultimo[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); ultimo = p; });
  const fine = () => { disegno = false; };
  tela.addEventListener('pointerup', fine); tela.addEventListener('pointercancel', fine);
  const velo = el('div', { class: 'firma-velo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Firma del cliente' });
  const chiudi = () => velo.remove();
  const salvaFirma = () => {
    if (!tratti) return avvisa('Il cliente non ha ancora firmato.');
    const immagine = tela.toDataURL('image/png');
    if (immagine.length > D.MAX.firma) return avvisa('Firma troppo pesante: riprova con un tratto più semplice.');
    q.firma = immagine; q.firmatoIl = oggi(); salva(); chiudi(); avvisa('Firma salvata'); disegna();
  };
  velo.append(el('div', { class: 'firma-scheda' }, el('h2', { tabindex: '-1' }, 'Firma del cliente'),
    el('p', {}, 'Chiedi al cliente di firmare qui sopra, con il dito. La firma va sul preventivo n. ' + Stampa.numeroDi(q) + '.'),
    tela,
    el('div', { class: 'azioni' }, bottone('Salva la firma', salvaFirma, 'principale'), bottone('Cancella', () => { bianco(); tratti = 0; }, 'piano'), bottone('Annulla', chiudi, 'piano'))));
  document.body.append(velo);
  velo.querySelector('h2').focus();
}

function vistaPreventivo(q) {
  const testoWa = Stampa.testo(q, S.dati), visto = C.statoVisto(q, oggi()), t = C.totali(q);
  const tel = (q.cliente.telefono || '').replace(/(?!^\+)\D/g, ''), numero = Stampa.numeroDi(q);
  const oggettoMail = 'Preventivo n. ' + numero + (S.dati.nome ? ' - ' + S.dati.nome : '');
  const corpoMail = testoWa.replace(/\*/g, '');
  return [
    el('div', { class: 'blocco-blu' }, titolo('Preventivo ' + Stampa.numeroDi(q), q.cliente.nome || ''),
      el('p', { class: 'cifra soldi' }, C.euro(t.totale)),
      el('p', { class: 'timbri' }, timbro(visto), segnoEsempio(q)),
      visto === 'scaduto' ? el('p', {}, 'La validità è finita il ' + C.dataIt(q.validoFino) + '.') : null),
    !S.dati.nome ? el('p', { class: 'attenzione' }, 'Manca il nome della tua attività. ', el('a', { href: '#dati' }, 'Scrivilo in “I miei dati”'), ' prima di mandarlo.') : null,
    el('div', { class: 'azioni comandi' },
      bottone('Stampa o salva PDF', () => window.print(), 'principale'),
      bottone('Copia testo per WhatsApp', () => copia(testoWa), 'principale'),
      navigator.share ? bottone('Condividi', () => navigator.share({ text: testoWa }).catch(() => { })) : null),
    el('div', { class: 'azioni comandi' },
      el('a', { href: 'mailto:' + encodeURIComponent(q.cliente.email || '') + '?subject=' + encodeURIComponent(oggettoMail) + '&body=' + encodeURIComponent(corpoMail), class: 'b principale' }, 'Apri l’email già scritta'),
      tel ? el('a', { href: 'tel:' + tel, class: 'b' }, 'Chiama il cliente') : null,
      tel ? el('a', { href: 'sms:' + tel + '?body=' + encodeURIComponent('Buongiorno, le scrivo per il preventivo n. ' + numero), class: 'b' }, 'Scrivi un messaggio') : null),
    scheda(el('h2', {}, 'A che punto è'),
      el('div', { class: 'scelte', role: 'group', 'aria-label': 'Stato del preventivo' }, D.STATI.map(s => el('button', { type: 'button', class: 'b', 'aria-pressed': String(q.stato === s), onclick: () => cambiaStato(q, s) }, s[0].toUpperCase() + s.slice(1)))),
      q.stato === 'accettato' ? el('p', {}, el('a', { href: '#incassi/' + q.id }, 'Registra un pagamento'), ' · da ricevere ' + C.euro(C.incasso(q, oggi()).residuo)) : null,
      q.stato !== 'accettato' ? el('p', {}, 'Il cliente firma quando accetta. Prima segna il preventivo come accettato.')
        : q.firma ? [el('p', {}, 'Firmato il ' + C.dataIt(q.firmatoIl) + '.'), el('div', { class: 'azioni' }, bottone('Rifai la firma', () => apriFirma(q)), bottone('Togli la firma', () => { if (confirm('Tolgo la firma da questo preventivo?')) { q.firma = ''; q.firmatoIl = ''; salva(); disegna(); } }, 'piano'))]
        : el('div', { class: 'azioni' }, bottone('Fai firmare il cliente', () => apriFirma(q), 'principale'))),
    el('div', { class: 'anteprima' }, Stampa.foglio(q, S.dati)),
    el('details', {}, el('summary', {}, 'Vedi il testo per WhatsApp'), el('pre', {}, testoWa)),
    el('div', { class: 'azioni' }, collegamento('Modifica', 'modifica/' + q.id), bottone('Duplica', () => duplica(q)),
      bottone('Elimina', () => {
        if (!confirm('Elimino il preventivo ' + Stampa.numeroDi(q) + (q.pagamenti.length ? ' e i suoi pagamenti' : '') + '? Non si può annullare.')) return;
        S.preventivi = S.preventivi.filter(x => x !== q); salva(); vai('preventivi');
      }, 'pericolo'))
  ];
}

/* ---------- incassi ---------- */
function ordineIncassi([a, i], [b, j]) { return (j.inRitardo - i.inRitardo) || (a.pagareEntro || '9999').localeCompare(b.pagareEntro || '9999'); }
function vistaIncassi(aperto) {
  const g = oggi();
  const tutti = S.preventivi.filter(q => q.stato === 'accettato').map(q => [q, C.incasso(q, g)]);
  const da = tutti.filter(([, i]) => i.residuo > 0).sort(ordineIncassi), saldati = tutti.filter(([, i]) => i.residuo <= 0);
  const carta = ([q, i]) => {
    const quanto = num(i.accontoMancante ? C.numero(i.accontoMancante, 2) : C.numero(Math.max(0, i.residuo), 2));
    const quando = inp(g, { type: 'date' }), nota = inp(i.accontoMancante ? 'Acconto' : 'Saldo', { maxlength: 200 });
    const err = el('p', { class: 'attenzione', role: 'alert' });
    const registra = e => {
      e.preventDefault();
      const c = C.leggiNumero(quanto.value, 2);
      if (!c) return err.textContent = 'Scrivi un importo maggiore di zero.';
      if (c > i.residuo) return err.textContent = 'È più di quello che resta (' + C.euro(i.residuo) + ').';
      if (!C.dataValida(quando.value)) return err.textContent = 'Controlla la data.';
      q.pagamenti.push({ id: uid(), data: quando.value, cents: c, nota: nota.value.trim() }); salva(); avvisa('Pagamento registrato'); vai('incassi/' + q.id);
    };
    const msg = Stampa.sollecito(q, S.dati, i);
    return el('li', { class: 'scheda' + (i.inRitardo ? ' ritardo' : ''), id: 'inc-' + q.id },
      el('div', { class: 'testa-incasso' }, el('div', {}, el('h3', {}, q.cliente.nome || 'Senza nome'), el('a', { href: '#preventivo/' + q.id }, 'n. ' + Stampa.numeroDi(q) + (q.titolo ? ' · ' + q.titolo : '')), ' ', segnoEsempio(q)),
        el('strong', { class: 'soldi grosso' }, i.residuo > 0 ? C.euro(i.residuo) : i.residuo < 0 ? C.euro(-i.residuo) + ' in più' : 'Saldato')),
      i.inRitardo ? el('p', { class: 'attenzione' }, 'IN RITARDO: scadeva il ' + C.dataIt(q.pagareEntro)) : null,
      el('div', { class: 'barra', 'aria-hidden': 'true' }, el('span', { style: 'width:' + Math.min(100, i.totale ? i.ricevuto * 100 / i.totale : 0) + '%' })),
      el('p', {}, 'Totale ' + C.euro(i.totale) + ' · ricevuti ' + C.euro(i.ricevuto) + (i.accontoMancante ? ' · acconto ancora da ricevere ' + C.euro(i.accontoMancante) : '')),
      q.pagamenti.length ? el('ul', { class: 'pagamenti' }, q.pagamenti.map(p => el('li', {}, el('span', {}, C.dataIt(p.data) + ' · ' + C.euro(p.cents) + (p.nota ? ' · ' + p.nota : '')),
        bottone('Togli', () => { if (confirm('Tolgo il pagamento di ' + C.euro(p.cents) + '?')) { q.pagamenti = q.pagamenti.filter(x => x !== p); salva(); disegna(); } }, 'piano')))) : null,
      i.residuo > 0 ? [
        el('details', { open: aperto === q.id }, el('summary', {}, 'Registra un pagamento'),
          el('form', { onsubmit: registra, novalidate: true }, el('div', { class: 'due' }, campo('Importo €', quanto), campo('Data', quando), campo('Nota', nota)), err, el('button', { type: 'submit', class: 'b principale' }, 'Registra'))),
        el('details', {}, el('summary', {}, 'Promemoria gentile'), el('pre', {}, msg), bottone('Copia promemoria', () => copia(msg))),
        campo('Saldo da pagare entro', inp(q.pagareEntro, { type: 'date', onchange: e => { if (!e.target.value || C.dataValida(e.target.value)) { q.pagareEntro = e.target.value; salva(); disegna(); } } }))
      ] : null);
  };
  const somma = da.reduce((s, [, i]) => s + i.residuo, 0), rit = da.filter(([, i]) => i.inRitardo).reduce((s, [, i]) => s + i.residuo, 0);
  return [titolo('Incassi'),
    da.length ? el('div', { class: 'blocco-blu' }, el('p', {}, 'Da incassare'), el('p', { class: 'cifra soldi' }, C.euro(somma)),
      el('p', { class: rit ? 'in-ritardo' : '' }, rit ? 'Di questi, in ritardo: ' + C.euro(rit) : 'Nessun pagamento in ritardo.')) : null,
    da.length ? el('ul', { class: 'schede' }, da.map(carta)) : vuoto('Niente da incassare. Qui compaiono i preventivi segnati come “Accettato”.', collegamento('Vai ai preventivi', 'preventivi')),
    saldati.length ? el('details', { open: saldati.some(([q]) => q.id === aperto) }, el('summary', {}, 'Saldati (' + saldati.length + ')'), el('ul', { class: 'schede' }, saldati.map(carta))) : null];
}

/* ---------- clienti e listino ---------- */
function rubrica(cfg) {
  const l = S[cfg.chiave];
  const box = el('div');
  function apri(x) {
    const nuovo = !x; x = x || cfg.nuovo();
    const { campi, leggi } = cfg.modulo(x);
    const err = el('p', { class: 'attenzione', role: 'alert' });
    box.replaceChildren(el('form', {
      class: 'scheda', novalidate: true, onsubmit: e => {
        e.preventDefault();
        const r = leggi(); if (typeof r === 'string') return err.textContent = r;
        const fatto = D.controlla[cfg.tipo](Object.assign({}, x, r));
        const i = S[cfg.chiave].findIndex(y => y.id === fatto.id);
        if (i < 0) S[cfg.chiave].push(fatto); else S[cfg.chiave][i] = fatto;
        salva(); avvisa('Salvato'); disegna();
      }
    }, el('h2', {}, (nuovo ? 'Aggiungi ' : 'Modifica ') + cfg.nome), campi, err,
      el('div', { class: 'azioni' }, el('button', { type: 'submit', class: 'b principale' }, 'Salva'), bottone('Annulla', () => disegna(), 'piano'),
        nuovo ? null : bottone('Elimina', () => { if (confirm('Elimino “' + x.nome + '”? I preventivi già fatti non cambiano.')) { S[cfg.chiave] = S[cfg.chiave].filter(y => y.id !== x.id); salva(); disegna(); } }, 'pericolo'))));
    box.querySelector('input').focus(); box.scrollIntoView({ block: 'nearest' });
  }
  const ordinati = [...l].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const ul = el('ul', { class: 'lista' }, ordinati.map(x => el('li', {}, el('button', { type: 'button', class: 'voce', onclick: () => apri(x) }, cfg.riga(x)))));
  const filtra = inp('', { type: 'search', oninput: e => { const t = e.target.value.toLowerCase(); [...ul.children].forEach((li, i) => li.hidden = !ordinati[i].nome.toLowerCase().includes(t)); } });
  return [titolo(cfg.titolo), el('div', { class: 'azioni' }, bottone('+ Aggiungi ' + cfg.nome, () => apri(null), 'principale grande')), box,
    l.length ? [campo('Cerca', filtra), ul] : vuoto(cfg.vuoto, bottone('Prova con un esempio', caricaEsempio))];
}
const vistaClienti = () => rubrica({
  chiave: 'clienti', tipo: 'cliente', nome: 'cliente', titolo: 'Clienti', vuoto: 'La rubrica è vuota. I clienti che scrivi in un preventivo finiscono qui da soli.',
  nuovo: () => ({ id: uid(), nome: '', telefono: '', email: '', indirizzo: '', note: '', esempio: false }),
  riga: c => [el('span', { class: 'iniziale', 'aria-hidden': 'true' }, Array.from(c.nome.trim())[0] || '?'), el('span', { class: 'v-sx' }, el('strong', {}, c.nome), el('small', {}, [c.telefono, c.indirizzo].filter(Boolean).join(' · '))), segnoEsempio(c)],
  modulo: c => {
    const f = { nome: inp(c.nome, { maxlength: 120 }), telefono: inp(c.telefono, { type: 'tel', maxlength: 60 }), email: inp(c.email, { type: 'email', maxlength: 120 }), indirizzo: inp(c.indirizzo, { maxlength: 200 }), sconto: num(c.sconto ? C.numero(c.sconto, 2) : '', { placeholder: '0', maxlength: 6 }), note: area(c.note, { maxlength: 2000 }) };
    return {
      campi: [campo('Nome', f.nome), campo('Telefono', f.telefono), campo('Email', f.email), campo('Indirizzo', f.indirizzo),
        campo('Sconto % per questo cliente', f.sconto, 'Si mette da solo nei suoi preventivi nuovi. Lascialo vuoto se non fai sconti.'), campo('Appunti (non vanno sul preventivo)', f.note)],
      leggi: () => {
        if (!f.nome.value.trim()) return 'Scrivi il nome.';
        const sc = f.sconto.value.trim() ? C.leggiNumero(f.sconto.value, 2) : 0;
        if (sc == null || sc > D.MAX.pct) return 'Lo sconto deve essere una percentuale da 0 a 100.';
        const r = Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'sconto').map(([k, v]) => [k, v.value.trim()]));
        return Object.assign(r, { sconto: sc });
      }
    };
  }
});
const vistaListino = () => rubrica({
  chiave: 'listino', tipo: 'voce', nome: 'voce', titolo: 'Listino', vuoto: 'Metti qui i lavori e i materiali che vendi spesso: poi li aggiungi a un preventivo con un tocco.',
  nuovo: () => ({ id: uid(), nome: '', unita: 'ora', prezzo: 0, iva: S.dati.ivaPredef, esempio: false }),
  riga: v => [el('span', { class: 'v-sx' }, el('strong', {}, v.nome), el('small', {}, (v.unita === 'ora' ? 'all’ora' : v.unita === 'a corpo' ? 'a corpo' : 'al ' + v.unita) + (S.dati.ivaModo === 'iva' ? ' · IVA ' + Stampa.pct(v.iva) : ''))), el('span', { class: 'v-dx' }, el('strong', { class: 'soldi' }, C.euro(v.prezzo)), segnoEsempio(v))],
  modulo: v => {
    let iva = String(v.iva);
    const nome = inp(v.nome, { maxlength: 300 }), unita = scelta(v.unita, D.UNITA.map(u => [u, u])), prezzo = num(v.prezzo ? C.numero(v.prezzo, 2) : '');
    return {
      campi: [campo('Descrizione', nome), campo('Unità', unita), campo('Prezzo € (senza IVA)', prezzo), S.dati.ivaModo === 'iva' ? campoIva(iva, x => iva = x) : null],
      leggi: () => {
        const p = C.leggiNumero(prezzo.value, 2);
        if (!nome.value.trim()) return 'Scrivi la descrizione.';
        if (p == null || p > D.MAX.prezzo) return 'Il prezzo non è un numero valido.';
        if (iva === 'altra') return 'Scrivi l’aliquota IVA.';
        return { nome: nome.value.trim(), unita: unita.value, prezzo: p, iva: Number(iva) };
      }
    };
  }
});

/* ---------- prezzo giusto ---------- */
function vistaPrezzo() {
  const v = S.calcolo, esito = el('div', { 'aria-live': 'polite' });
  const CAMPI = [
    ['spese', 'Spese fisse al mese €', 'Affitto, furgone, assicurazione, telefono, attrezzi, commercialista…', 2, 'es. 900'],
    ['guadagno', 'Quanto vuoi guadagnare al mese €', 'I soldi che vuoi portare a casa.', 2, 'es. 1800'],
    ['quota', 'Di ogni 100 € guadagnati, quanti ne metti da parte', 'Per tasse e contributi. Il numero giusto chiedilo al commercialista. Se lo lasci vuoto, il conto non mette niente da parte.', 2, 'es. 30'],
    ['ore', 'Ore al mese che riesci davvero a farti pagare', 'Non contare i viaggi, i preventivi, le carte e le pause. Di solito restano molte meno ore di quelle che lavori.', 2, 'es. 100'],
    ['oreLavoro', 'Ore per questo lavoro', '', 2, 'es. 8'],
    ['materiali', 'Materiali per questo lavoro €', '', 2, 'es. 250'],
    ['margine', 'Margine in più %', 'Qualcosa in più sul costo del lavoro, per gli imprevisti e per far crescere l’attività.', 2, 'es. 10']
  ];
  function calcola() {
    const x = {}; let errore = '';
    for (const [k, nome, , dec] of CAMPI) {
      const t = v[k].trim(), n = t ? C.leggiNumero(t, dec) : 0;
      if (n == null || n > 100000000000) errore = 'Controlla il campo “' + nome + '”.';
      x[k] = n || 0;
    }
    if (!errore && x.quota >= 10000) errore = 'La parte da mettere da parte deve essere meno di 100.';
    if (!errore && !(x.ore && (x.spese || x.guadagno))) errore = 'Scrivi almeno spese o guadagno, e le ore che ti fai pagare.';
    if (errore) return esito.replaceChildren(el('p', { class: 'vuoto' }, errore));
    const r = C.prezzoGiusto(x);
    const euroOra = C.euro(r.orario), passi = [
      x.quota ? 'Per tenerti ' + C.euro(x.guadagno) + ' mettendo da parte ' + C.numero(x.quota, 2) + ' su 100, devi guadagnare ' + C.euro(r.lordo) + ' (guadagno ÷ (100 − ' + C.numero(x.quota, 2) + ') × 100).' : null,
      'Ogni mese devi far entrare: spese ' + C.euro(x.spese) + ' + guadagno ' + C.euro(r.lordo) + ' = ' + C.euro(r.mensile) + ' (materiali esclusi).',
      'Diviso ' + C.numero(x.ore, 2) + ' ore pagate = ' + euroOra + ' all’ora.',
      x.oreLavoro || x.materiali ? 'Lavoro: ' + C.numero(x.oreLavoro, 2) + ' ore × ' + euroOra + ' = ' + C.euro(r.manodopera) + ', più materiali ' + C.euro(x.materiali) + ' = ' + C.euro(r.costo) + '.' : null,
      (x.oreLavoro || x.materiali) && x.margine ? 'Margine ' + C.numero(x.margine, 2) + '% = ' + C.euro(r.margine) + ', in totale ' + C.euro(r.prezzo) + '.' : null
    ].filter(Boolean);
    const parti = [['Spese fisse', x.spese, 'p-spese'], ['Per te', x.guadagno, 'p-te'], ['Da mettere da parte', r.lordo - x.guadagno, 'p-parte']].filter(p => p[1] > 0);
    const disegno = el('figure', { class: 'torta' }, el('figcaption', {}, 'Ogni mese devi far entrare ', el('strong', { class: 'soldi' }, C.euro(r.mensile))),
      el('div', { class: 'fette', 'aria-hidden': 'true' }, parti.map(p => el('span', { class: p[2], style: 'flex-grow:' + p[1] }))),
      el('ul', {}, parti.map(p => el('li', {}, el('i', { class: p[2], 'aria-hidden': 'true' }), el('span', {}, p[0]), el('strong', { class: 'soldi' }, C.euro(p[1]))))));
    esito.replaceChildren(...[el('div', { class: 'numeri' },
      el('div', { class: 'numerone' }, el('span', {}, 'Tariffa oraria'), el('strong', {}, euroOra), el('small', {}, 'senza IVA, margine escluso')),
      x.oreLavoro || x.materiali ? el('div', { class: 'numerone' }, el('span', {}, 'Prezzo del lavoro'), el('strong', {}, C.euro(r.prezzo)), el('small', {}, 'senza IVA')) : null),
    disegno,
    el('h3', {}, 'Come è calcolato'), el('ol', {}, passi.map(p => el('li', {}, p))),
    el('p', { class: 'nota' }, 'Il conto usa solo i numeri che hai scritto tu. Non tiene conto dei prezzi degli altri e non sostituisce il commercialista.'),
    el('div', { class: 'azioni' },
      bottone('Metti la tariffa nel listino', () => {
        const prezzo = Math.min(r.orario, D.MAX.prezzo), vecchia = S.listino.find(v => v.nome.trim().toLowerCase() === 'manodopera');
        if (vecchia) { vecchia.prezzo = prezzo; vecchia.esempio = false; avvisa('Aggiornata la voce Manodopera: ' + euroOra + ' all’ora'); }
        else { S.listino.push({ id: uid(), nome: 'Manodopera', unita: 'ora', prezzo, iva: S.dati.ivaPredef, esempio: false }); avvisa('Aggiunta al listino: ' + euroOra + ' all’ora'); }
        salva();
      }),
      x.oreLavoro || x.materiali ? bottone('Fai un preventivo con questo prezzo', () => {
        if (limiteRaggiunto()) return avvisoLimite();
        bozza = nuovaBozza(); bozza.righe.push(Object.assign(rigaVuota(), { desc: 'Lavoro completo, materiali compresi', prezzo: C.numero(Math.min(r.prezzo, D.MAX.prezzo), 2) })); sporco = true; vai('nuovo');
      }, 'principale') : null)].filter(Boolean));
  }
  const campi = CAMPI.map(([k, nome, aiuto, , es]) => campo(nome, num(v[k], { placeholder: es, maxlength: 20, oninput: e => { v[k] = e.target.value; calcola(); }, onchange: () => salva() }), aiuto));
  calcola();
  return [titolo('Prezzo giusto', 'Quanto chiedere per coprire le spese e guadagnarci, con i numeri che scrivi tu.'),
    el('div', { class: 'prezzo-due' }, el('div', {}, scheda(el('h2', {}, 'Ogni mese'), campi.slice(0, 4)), scheda(el('h2', {}, 'Il lavoro (facoltativo)'), campi.slice(4))),
      el('section', { class: 'scheda risultato' }, el('h2', {}, 'Risultato'), esito))];
}

/* ---------- i miei dati ---------- */
function riduciLogo(file) {
  return new Promise((ok, no) => {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return no(new Error('Scegli una foto o un’immagine PNG o JPG.'));
    const u = URL.createObjectURL(file), img = new Image();
    img.onerror = () => { URL.revokeObjectURL(u); no(new Error('Non riesco a leggere l’immagine.')); };
    img.onload = () => {
      URL.revokeObjectURL(u);
      let k = Math.min(1, 600 / img.width, 300 / img.height);
      for (let giro = 0; giro < 8; giro++, k *= .8) {
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
        let d = c.toDataURL('image/png');
        if (d.length > 200000) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', .85); }
        if (d.length <= 200000) return ok(d);
      }
      no(new Error('L’immagine è troppo pesante.'));
    };
    img.src = u;
  });
}
function vistaDati() {
  const d = S.dati, e = Object.assign({}, d), err = el('p', { class: 'attenzione', role: 'alert' });
  let iva = String(d.ivaPredef);
  const f = (k, extra) => inp(d[k], Object.assign({ oninput: ev => { e[k] = ev.target.value; sporco = true; } }, extra));
  const anteprima = el('div', { class: 'logo-box' });
  const mostraLogo = () => anteprima.replaceChildren(...(e.logo ? [el('img', { src: e.logo, alt: 'Il tuo logo' }), bottone('Togli il logo', () => { e.logo = ''; sporco = true; mostraLogo(); }, 'piano')] : [el('small', {}, 'Nessun logo.')]));
  mostraLogo();
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', onchange: async ev => { const x = ev.target.files[0]; if (!x) return; try { e.logo = await riduciLogo(x); sporco = true; err.textContent = ''; mostraLogo(); } catch (er) { err.textContent = er.message; } } });
  const boxIva = campoIva(iva, v => { iva = v; sporco = true; }, 'IVA proposta nelle righe nuove');
  const boxSenza = campo('Nota per i preventivi senza IVA', area(d.notaSenzaIva, { maxlength: 500, oninput: ev => { e.notaSenzaIva = ev.target.value; sporco = true; } }), 'PreventivoLab non scrive frasi di legge al posto tuo: chiedi al commercialista cosa mettere.');
  const mostraIva = () => { boxIva.hidden = e.ivaModo !== 'iva'; boxSenza.hidden = e.ivaModo !== 'senza'; };
  mostraIva();
  return [titolo('I miei dati', 'Compaiono in cima a ogni preventivo.'), el('form', {
    novalidate: true, onsubmit: ev => {
      ev.preventDefault();
      const gg = Number(String(e.validitaGiorni).trim());
      if (!Number.isInteger(gg) || gg < 1 || gg > 365) return err.textContent = 'I giorni di validità vanno da 1 a 365.';
      if (iva === 'altra') { if (e.ivaModo === 'iva') return err.textContent = 'Scrivi l’aliquota IVA.'; iva = String(d.ivaPredef); }
      const prima = S.dati;
      S.dati = D.controlla.dati(Object.assign({}, e, { validitaGiorni: gg, ivaPredef: Number(iva) }));
      if (!salva()) { S.dati = prima; return; }
      sporco = false; avvisa('Dati salvati'); vai('home');
    }
  },
    el('div', { class: 'colonne' }, scheda(el('h2', {}, 'La tua attività'), campo('Nome dell’attività', f('nome', { maxlength: 120 })), campo('Indirizzo', f('indirizzo', { maxlength: 200 })),
      campo('Telefono', f('telefono', { type: 'tel', maxlength: 60 })), campo('Email', f('email', { type: 'email', maxlength: 120 })),
      campo('Riga con i dati fiscali (facoltativa)', f('rigaFiscale', { maxlength: 200, placeholder: 'es. P.IVA …' }), 'Scritta così com’è sotto i contatti.'),
      campo('Logo (facoltativo)', file, 'Viene rimpicciolito da solo.'), anteprima),
    scheda(el('h2', {}, 'IVA e validità'),
      campo('Come fai i preventivi', scelta(d.ivaModo, [['iva', 'Con IVA 22 / 10 / 4 / altra'], ['senza', 'Senza IVA (es. forfettario)']], { onchange: ev => { e.ivaModo = ev.target.value; sporco = true; mostraIva(); } }), 'Non sai quale? Chiedi al commercialista.'),
      boxIva, boxSenza, campo('Un preventivo vale per giorni', f('validitaGiorni', { inputmode: 'numeric', maxlength: 3 })))),
    err, el('div', { class: 'azioni barra-salva' }, el('button', { type: 'submit', class: 'b principale grande' }, 'Salva')))];
}

/* ---------- altro ---------- */
function csvPreventivi() {
  const soldi = c => (c < 0 ? '-' : '') + Math.floor(Math.abs(c) / 100) + ',' + String(Math.abs(c) % 100).padStart(2, '0');
  return C.csv([['Numero', 'Anno', 'Data', 'Valido fino', 'Stato', 'Cliente', 'Telefono', 'Lavoro', 'Imponibile', 'IVA', 'Totale', 'Ricevuto', 'Da ricevere', 'Esempio'],
    ...S.preventivi.map(q => { const t = C.totali(q), i = C.incasso(q, oggi()); return [q.num, q.anno, C.dataIt(q.data), C.dataIt(q.validoFino), C.statoVisto(q, oggi()), q.cliente.nome, q.cliente.telefono, q.titolo, soldi(t.imponibile), soldi(t.imposta), soldi(t.totale), soldi(i.ricevuto), q.stato === 'accettato' ? soldi(i.residuo) : '', q.esempio ? 'sì' : '']; })]);
}
function ripristina(file, esito) {
  const no = m => { esito.textContent = 'File rifiutato: ' + m + '. I tuoi dati non sono cambiati.'; };
  if (file.size > 8e6) return no('è troppo grande');
  file.text().then(t => {
    let nuovo;
    try { nuovo = D.leggi(JSON.parse(t), true).stato; } catch (e) { return no(e instanceof SyntaxError ? 'non è una copia di PreventivoLab' : e.message); }
    if (!confirm('La copia contiene ' + nuovo.preventivi.length + ' preventivi e ' + nuovo.clienti.length + ' clienti. Prende il posto di tutti i dati che hai ora. Continuo?')) return;
    const prima = S; S = nuovo;
    if (!salva()) { S = prima; return; }
    avvisa('Copia ripristinata'); vai('home');
  });
}
function vistaAltro() {
  const esito = el('p', { class: 'attenzione', role: 'alert' });
  const chiaviRovinate = Object.keys(localStorage).filter(k => k.startsWith(D.ROVINATI));
  return [titolo('Altro'),
    el('nav', { class: 'menu-altro', 'aria-label': 'Altre sezioni' }, [['Clienti', 'clienti', 'La tua rubrica'], ['Listino', 'listino', 'I tuoi prezzi'], ['Prezzo giusto', 'prezzo', 'Quanto chiedere'], ['I miei dati', 'dati', 'La tua attività']]
      .map(([t, h, s]) => el('a', { href: '#' + h, class: 'b' }, el('strong', {}, t), el('small', {}, s)))),
    el('div', { class: 'colonne' },
    window.ContoLab ? ContoLab.riquadro() : null,
    scheda(el('h2', {}, 'I tuoi dati su questo dispositivo'),
      el('p', {}, (window.ContoLab && ContoLab.dentro() ? 'Nomi e numeri dei clienti sono salvati in questo browser e, cifrati, nel tuo account. In questo browser non sono cifrati:' : 'Nomi e numeri dei clienti sono salvati solo in questo browser, su questo dispositivo. Non sono cifrati:') + ' chi usa il dispositivo li può leggere. Metti il blocco schermo (PIN o impronta).'),
      el('p', {}, 'Se cancelli i dati del browser spariscono: scarica ogni tanto una copia. Anche la copia contiene i dati dei clienti, tienila al sicuro.')),
    scheda(el('h2', {}, 'Copia di sicurezza'),
      el('div', { class: 'azioni' }, bottone('Scarica la copia', () => scarica('preventivolab-copia-' + oggi() + '.json', JSON.stringify(S, null, 1), 'application/json'), 'principale')),
      campo('Ripristina una copia', el('input', { type: 'file', accept: '.json,application/json', onchange: e => { if (e.target.files[0]) ripristina(e.target.files[0], esito); e.target.value = ''; } })), esito,
      chiaviRovinate.length ? el('div', { class: 'azioni' }, bottone('Scarica i dati illeggibili messi da parte', () => scarica('preventivolab-rovinati.txt', chiaviRovinate.map(k => localStorage.getItem(k)).join('\n\n'), 'text/plain'))) : null),
    scheda(el('h2', {}, 'Elenco per Excel'), el('p', {}, 'Tutti i preventivi in un file che si apre con Excel.'), bottone('Scarica CSV', () => scarica('preventivi-' + oggi() + '.csv', csvPreventivi(), 'text/csv;charset=utf-8'))),
    scheda(el('h2', {}, 'Esempio'), el('div', { class: 'azioni' }, haEsempio() ? bottone('Togli l’esempio', togliEsempio) : bottone('Prova con un esempio', caricaEsempio))))];
}

/* ---------- limite della versione gratis (spento) ---------- */
const limiteRaggiunto = () => !pro() && S.preventivi.filter(q => !q.esempio).length >= LIMITE_GRATIS;
function avvisoLimite() { alert('La versione gratis arriva a ' + LIMITE_GRATIS + ' preventivi. Quelli che hai restano tutti tuoi: li puoi leggere, stampare ed esportare.'); }

/* ---------- navigazione ---------- */
const SEZIONE = { home: 'home', preventivi: 'preventivi', preventivo: 'preventivi', nuovo: 'preventivi', modifica: 'preventivi', incassi: 'incassi', listino: 'listino', clienti: 'clienti', prezzo: 'prezzo', dati: 'dati', altro: 'altro' };
function rotta() { const [p, id] = location.hash.slice(1).split('/'); return [SEZIONE[p] ? p : 'home', id]; }
function disegna() {
  let [pagina, id] = rotta(), contenuto;
  const q = id && S.preventivi.find(x => x.id === id);
  if (pagina === 'nuovo') {
    if (!bozza || !bozza.nuovo) {
      if (limiteRaggiunto()) { avvisoLimite(); return vai('preventivi'); }
      bozza = nuovaBozza(); sporco = false;
    }
    contenuto = vistaEditor();
  } else if (pagina === 'modifica' && q) {
    if (!bozza || bozza.id !== q.id) { bozza = bozzaDa(q); sporco = false; }
    contenuto = vistaEditor();
  } else {
    bozza = null;
    if (pagina === 'preventivo' && q) contenuto = vistaPreventivo(q);
    else {
      const viste = { home: vistaHome, preventivi: vistaPreventivi, incassi: () => vistaIncassi(id), clienti: vistaClienti, listino: vistaListino, prezzo: vistaPrezzo, dati: vistaDati, altro: vistaAltro };
      if (!viste[pagina]) pagina = 'preventivi';
      contenuto = viste[pagina]();
    }
  }
  $('#vista').replaceChildren(...[contenuto].flat(Infinity).filter(Boolean));
  const s = SEZIONE[pagina];
  document.querySelectorAll('nav.principale a').forEach(a => {
    const h = a.getAttribute('href').slice(1);
    const qui = h === s || (h === 'altro' && ['clienti', 'prezzo', 'dati'].includes(s) && matchMedia('(max-width: 899px)').matches);
    if (qui) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $('#banda-esempio').hidden = !haEsempio();
}
window.addEventListener('hashchange', () => {
  if (location.hash === hashPrima) return;
  if (sporco && /^#(nuovo|modifica|dati)/.test(hashPrima) && !confirm('Hai modifiche non salvate. Esco e le perdo?')) { location.hash = hashPrima; return; }
  const daEditor = /^#(nuovo|modifica|dati)/.test(hashPrima);
  if (daEditor && sporco) { sporco = false; bozza = null; }
  hashPrima = location.hash; disegna(); window.scrollTo(0, 0);
  const h = $('#vista h1'); if (h) h.focus({ preventScroll: true });
});
window.addEventListener('beforeunload', e => { if (sporco) { e.preventDefault(); e.returnValue = ''; } });
// altra scheda dello stesso browser: ricarica i dati, senza buttare via ciò che si sta scrivendo
window.addEventListener('storage', e => { if (e.key === D.CHIAVE) { S = D.carica(localStorage).stato; if (!sporco) disegna(); } });

function preparaStampa() {
  const [pagina, id] = rotta(), q = pagina === 'preventivo' && S.preventivi.find(x => x.id === id);
  $('#stampa').replaceChildren(...(q ? [Stampa.foglio(q, S.dati)] : []));
  document.body.classList.toggle('stampa-foglio', !!q);
  if (q) document.title = ('Preventivo ' + q.num + '-' + q.anno + ' ' + q.cliente.nome).replace(/[\\/:*?"<>|]+/g, ' ').trim();
}
window.addEventListener('beforeprint', preparaStampa);
window.addEventListener('afterprint', () => { document.title = 'PreventivoLab'; });

$('#togli-esempio').addEventListener('click', togliEsempio);
$('.salta').addEventListener('click', e => { e.preventDefault(); $('#vista').focus(); });
if (avvio.avviso) { $('#avviso-dati').textContent = avvio.avviso; $('#avviso-dati').hidden = false; }
hashPrima = location.hash;
disegna();

if (location.protocol.startsWith('http')) {
  document.head.append(el('link', { rel: 'manifest', href: 'manifest.webmanifest' }));
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => { });
}
