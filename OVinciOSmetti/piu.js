'use strict';
/* Pagina «Probabilità» (roulette, Gratta e Vinci), schedine in attesa, punteggio di controllo,
   riepilogo della settimana, calendario, blocco automatico. Usa le funzioni di index.html, extra.js e macchine.js. */

const campoDi = (t, e) => [el('label', { for: e.id }, t), e];
const inEuro = (id, segnaposto, valore) => el('input', { id, inputmode: 'decimal', autocomplete: 'off', placeholder: segnaposto || '0,00', value: valore });

/* ---------- probabilità: la pagina che le raccoglie ---------- */
function vistaProbabilita(metti) {
  const nuova = gioco => { bozza = { gioco }; vista = 'nuova'; disegna(); scrollTo(0, 0); };
  metti(el('h1', {}, '🎯 Che probabilità ho?'), el('p', { c: 'mut' }, 'Scegli il gioco. Il conto lo faccio io.'),
    bott('🧮 Ho una quota: che probabilità ho?', () => vai('quote')), bott('🎫 Schedina intera, anche da testo o PDF', () => nuova(SCOMMESSE)), bott('🎰 Macchinetta o slot online', () => vai('macchinetta')),
    bott('🎡 Roulette', () => vai('roulette')), bott('🎟️ Gratta e Vinci', () => vai('gratta')),
    bott('🔢 Lotto e SuperEnalotto', () => nuova(LOTTO)),
    el('div', { c: 'card', style: 'margin-top:12px' }, el('h2', {}, 'La regola che vale per tutti'),
      el('p', {}, 'Il banco paga sempre meno del giusto. Una sera si può vincere; giocando tanto, in media, si perde.')));
}

/* ---------- dalla quota alla probabilità ---------- */
function vistaQuote(metti) {
  const quote = [''], lista = el('div', {}), out = el('div', { 'aria-live': 'polite' }), soldi = inEuro('qsoldi', 'es. 10');
  const leggi = t => { const n = Number(t.trim().replace(',', '.')); return quotaOk(n) ? n : null; };
  const eventi = () => quote.filter(t => t.trim()).map(t => ({ e: '', p: '', q: leggi(t), esito: 'attesa', tutte: null }));
  const conta = () => {
    const ev = eventi(), m = leggiEuro(soldi.value), qt = quotaTotale(ev); out.textContent = '';
    if (!qt) return;
    if (ev.length > 1) out.append(el('p', { c: 'mut', style: 'margin-top:12px' }, 'Devono uscire tutte e ' + ev.length + '. Quota totale ' + decimale(qt) + '.'));
    out.append(cartaSchedina(ev, m, null), bott('✋ Mi fermo: fai la pausa', () => vai('freno'), 'p'),
      bott('Ho giocato: segna la schedina', () => { bozza = { gioco: SCOMMESSE, messo: m || undefined, eventi: ev }; vista = 'nuova'; disegna(); scrollTo(0, 0); }));
  };
  const righe = () => {
    lista.textContent = '';
    quote.forEach((t, i) => {
      const dice = el('p', { c: 'mut', style: 'margin:4px 0 0' }), id = 'quota' + i;
      const scrivi = () => { const q = leggi(quote[i]); dice.textContent = q ? 'Esce circa ' + percVera(probEvento({ q }).p) + ' delle volte.' : quote[i].trim() ? 'Scrivi la quota così: 1,10 oppure 3. Deve essere più alta di 1.' : ''; };
      const campo = el('input', { id, inputmode: 'decimal', autocomplete: 'off', maxlength: 9, placeholder: 'es. 1,30', value: t || null, oninput: () => { quote[i] = campo.value; scrivi(); conta(); } });
      lista.append(el('label', { for: id }, quote.length > 1 ? 'Quota ' + (i + 1) : 'Quota'), quote.length > 1
        ? el('div', { style: 'display:flex;gap:6px' }, campo, el('button', { type: 'button', c: 'mini', 'aria-label': 'Togli la quota ' + (i + 1), onclick: () => { quote.splice(i, 1); righe(); conta(); } }, '✕')) : campo, dice);
      scrivi();
    });
  };
  const altra = bott('+ Aggiungi un\'altra quota', () => { if (quote.length >= 20) return toast('Al massimo 20 quote.'); quote.push(''); righe(); conta(); $('quota' + (quote.length - 1)).focus(); });
  soldi.oninput = conta; righe();
  metti(el('h1', {}, '🧮 Dalla quota alla probabilità'), el('div', { c: 'card' }, el('p', {}, 'Scrivi la quota che vedi sulla schedina. Se hai più partite, aggiungile tutte.'), lista, altra, campoDi('Quanto metti (€, facoltativo)', soldi)), out,
    el('div', { c: 'card', style: 'margin-top:12px' }, el('h2', {}, 'Quante volte esce, circa'),
      [1.1, 1.3, 2, 3, 10].map(q => el('div', { c: 'riga' }, el('span', {}, 'Quota ' + decimale2(q)), el('b', {}, Math.round(probEvento({ q }).p * 100) + ' volte su 100'))),
      el('p', { c: 'mut', style: 'margin-top:10px' }, 'Più la quota è alta, più è difficile che esca. Il conto è 100 diviso la quota: con 1,10 fa 91. Il banco però paga meno del giusto, quindi tolgo circa il 6% e resta 86. È una stima: nello sport la probabilità esatta non la conosce nessuno.')),
    bott('Altri giochi', () => vai('probabilita')));
}
const decimale2 = x => x.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- roulette: conto esatto ---------- */
// [nome, numeri coperti, quanto paga per 1 puntato]
const PUNTATE_R = [['Rosso o nero, pari o dispari', 18, 1], ['Dozzina o colonna', 12, 2], ['Sestina (6 numeri)', 6, 5], ['Carré (4 numeri)', 4, 8], ['Terzina (3 numeri)', 3, 11], ['Cavallo (2 numeri)', 2, 17], ['Un numero solo', 1, 35]];
const lnFatt = (() => { const m = [0]; return n => { for (let i = m.length; i <= n; i++) m[i] = m[i - 1] + Math.log(i); return m[n]; }; })();
// probabilità di chiudere in vincita dopo n giri con puntata sempre uguale (binomiale)
function probRoulette(p, paga, n) {
  let su = 0, pari = 0;
  for (let w = 0; w <= n; w++) {
    const saldo = w * (paga + 1) - n; if (saldo < 0) continue;
    const q = Math.exp(lnFatt(n) - lnFatt(w) - lnFatt(n - w) + w * Math.log(p) + (n - w) * Math.log(1 - p));
    if (saldo === 0) pari += q; else su += q;
  }
  return { su: Math.min(1, su), pari: Math.min(1, pari) };
}
// probabilità che in n giri capiti almeno una serie di m sconfitte di fila
function probSerieNera(persa, n, m) {
  let stati = new Array(m).fill(0), presa = 0; stati[0] = 1;
  for (let i = 0; i < n; i++) {
    const nuovi = new Array(m).fill(0), tot = stati.reduce((a, b) => a + b, 0);
    nuovi[0] = tot * (1 - persa);
    for (let j = 0; j < m; j++) { if (j + 1 === m) presa += stati[j] * persa; else nuovi[j + 1] = stati[j] * persa; }
    stati = nuovi;
  }
  return presa;
}
function vistaRoulette(metti) {
  const tipo = el('select', { id: 'rtipo' }, PUNTATE_R.map((x, i) => el('option', { value: i }, x[0]))), tavolo = el('select', { id: 'rtav' }, el('option', { value: 37 }, 'Uno zero (europea, francese)'), el('option', { value: 38 }, 'Due zeri (americana)'));
  const punt = inEuro('rpunt', '5'), giri = el('input', { id: 'rgiri', type: 'number', min: 1, max: 2000, value: 50 }), out = el('div', { 'aria-live': 'polite' });
  metti(el('h1', {}, '🎡 Roulette'), el('form', { c: 'card', onsubmit: e => {
    e.preventDefault();
    const s = leggiEuro(punt.value), n = Math.round(Number(giri.value)), tot = Number(tavolo.value), [nome, quanti, paga] = PUNTATE_R[tipo.value];
    if (!s) return toast('Scrivi la puntata, per esempio 5.');
    if (!(n >= 1 && n <= 2000)) return toast('I giri vanno da 1 a 2000.');
    const p = quanti / tot, r = probRoulette(p, paga, n), media = Math.round(s * n * (1 - p * (paga + 1)));
    out.textContent = '';
    out.append(el('div', { c: 'eroe prob' }, el('p', {}, nome), el('div', { c: 'grande' }, circa(r.su)), el('p', {}, el('b', {}, 'probabilità di essere in vincita dopo ' + n + (n === 1 ? ' giro' : ' giri'))), disegnoProb(r.su, 'serate'),
      el('p', {}, 'Un giro solo: ' + percVera(p) + ' (' + quanti + ' su ' + tot + ').'), r.pari > .0005 ? el('p', {}, percVera(r.pari) + ' di finire in pari') : null,
      el('p', {}, 'Punti ' + eur(s * n) + ' in tutto e in media ne perdi ' + eur(media) + '.'),
      el('p', { c: 'piccolo' }, 'Conto esatto, con puntata sempre uguale e soldi per tutti i giri.' + (paga === 1 && tot === 37 ? ' Alcuni tavoli francesi, se esce lo zero, rendono metà puntata: lì si perde un po\' meno.' : ''))));
    if (paga === 1) {
      const m = 7, serie = probSerieNera(1 - p, n, m), costo = s * (2 ** m - 1);
      if (n >= m) out.append(card(el('h2', {}, '🧨 E se raddoppio quando perdo?'), el('p', {}, 'Bastano ' + m + ' sconfitte di fila per bruciare ' + eur(costo) + ', partendo da ' + eur(s) + '.'),
        el('p', {}, 'In ' + n + ' giri succede con probabilità ', el('b', { c: 'giu' }, circa(serie)), '.'), el('p', { c: 'mut' }, 'Il banco resta comunque in vantaggio. Fai tante vincite piccole e poi una perdita grossa.')));
    }
    out.append(bott('✋ Mi fermo: fai la pausa', () => vai('freno'), 'p'), bott('Ho giocato: segna la giocata', () => { bozza = { gioco: 'Casinò online', nome: 'Roulette' }; vista = 'nuova'; disegna(); scrollTo(0, 0); }));
    out.scrollIntoView({ block: 'start' });
  } }, campoDi('Su cosa punti?', tipo), campoDi('Che roulette è?', tavolo), campoDi('Puntata per giro (€)', punt), campoDi('Quanti giri', giri), el('button', { type: 'submit', c: 'p' }, 'Calcola')), out,
    bott('Altri giochi', () => vai('probabilita')));
}

/* ---------- Gratta e Vinci ---------- */
function vistaGratta(metti) {
  const costo = inEuro('gcosto', '5'), uno = inEuro('guno', 'es. 3,5'), quanti = el('input', { id: 'gquanti', type: 'number', min: 1, max: 1000, value: 1 }), premio = inEuro('gpremio', 'es. 500000'), su = el('input', { id: 'gsu', inputmode: 'numeric', autocomplete: 'off', placeholder: 'es. 6.000.000' }), out = el('div', { 'aria-live': 'polite' });
  const num = t => { const x = Number(t.replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(x) ? x : NaN; };
  metti(el('h1', {}, '🎟️ Gratta e Vinci'), el('form', { c: 'card', onsubmit: e => {
    e.preventDefault();
    const c = leggiEuro(costo.value), u = num(uno.value), n = Math.round(Number(quanti.value)), P = premio.value.trim() ? leggiEuro(premio.value) : null, S = su.value.trim() ? num(su.value) : null;
    if (!c) return toast('Scrivi quanto costa un biglietto.');
    if (!(u >= 1 && u <= 1e6)) return toast('Scrivi ogni quanti biglietti ce n\'è uno vincente, per esempio 3,5.');
    if (!(n >= 1 && n <= 1000)) return toast('I biglietti vanno da 1 a 1000.');
    if ((P === null) !== (S === null) || (S !== null && !(S >= 1 && S <= 1e10))) return toast('Per il premio grande servono sia la cifra sia «uno su quanti».');
    const almeno = 1 - (1 - 1 / u) ** n;
    out.textContent = '';
    out.append(el('div', { c: 'eroe prob' }, el('p', {}, 'Su ogni biglietto'), el('div', { c: 'grande' }, percVera(1 - 1 / u)), el('p', {}, el('b', {}, 'di non vincere niente')), disegnoProb(1 / u, 'biglietti'),
      el('p', {}, 'Con ' + (n === 1 ? 'un biglietto' : n + ' biglietti') + ' spendi ' + eur(c * n) + '. Probabilità di trovarne almeno uno vincente: ' + percVera(almeno) + '.'), el('p', { c: 'piccolo' }, 'Attento: «vincente» comprende i premi che ridanno solo il prezzo del biglietto.')));
    if (P) {
      const g = -Math.expm1(n * Math.log1p(-1 / S)), anni = S / 365;
      out.append(card(el('h2', {}, '💎 Il premio da ' + eur(P)), el('div', { c: 'grande' }, percVera(S === 1 ? 1 : g)), el('p', {}, 'probabilità di prenderlo'), disegnoProb(S === 1 ? 1 : g),
        anni >= 2 ? el('p', {}, 'Con un biglietto al giorno servirebbero in media ' + Math.round(anni).toLocaleString('it-IT') + ' anni, spendendo ' + eur(Math.round(c * S)) + '.') : null));
    }
    out.append(bott('✋ Mi fermo: fai la pausa', () => vai('freno'), 'p'), bott('Ho giocato: segna la giocata', () => { bozza = { gioco: 'Gratta e vinci', messo: c * n }; vista = 'nuova'; disegna(); scrollTo(0, 0); }));
    out.scrollIntoView({ block: 'start' });
  } }, el('p', { c: 'mut' }, 'I numeri sono sul sito ufficiale del gioco, nel regolamento di ogni biglietto, alla voce «probabilità di vincita».'),
    campoDi('Quanto costa un biglietto (€)', costo), campoDi('Un biglietto vincente ogni…', uno), campoDi('Quanti biglietti compri', quanti),
    campoDi('Premio più alto (€, facoltativo)', premio), campoDi('Il premio più alto esce una volta su… (facoltativo)', su), el('button', { type: 'submit', c: 'p' }, 'Calcola')), out,
    bott('Altri giochi', () => vai('probabilita')));
}

/* ---------- schedine in attesa ---------- */
const inAttesa = () => ordinate().filter(g => !g.ripreso && g.eventi.some(v => v.esito === 'attesa') && !g.eventi.some(v => v.esito === 'persa'));
function cartaAttesa() {
  const l = inAttesa(); if (!l.length) return null;
  return el('div', { c: 'card domanda' }, el('h2', {}, l.length === 1 ? '⏳ Una schedina in attesa' : '⏳ ' + l.length + ' schedine in attesa'),
    el('p', { c: 'mut' }, 'Finché non mi dici com\'è finita, nel saldo conta come persa.'),
    l.slice(0, 5).map(g => el('div', { c: 'riga' }, el('span', {}, el('b', {}, g.nome || g.eventi[0].e || 'Schedina'), el('br'), el('span', { c: 'mut' }, new Date(g.t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) + ' · messi ' + eur(g.messo))),
      bott('Com\'è finita?', () => { corrente = g.id; vai('esiti'); }, 'mini'))));
}
function vistaEsiti(metti) {
  const g = D.giocate.find(x => x.id === corrente);
  if (!g || !g.eventi.length) return vai('oggi');
  const qt = quotaTotale(g.eventi), attesa = g.vincita || (qt ? Math.round(g.messo * qt) : 0), testoEuro = c => (c / 100).toFixed(2).replace('.', ',');
  const es = g.eventi.map(v => v.esito === 'persa' ? 'persa' : 'presa'), preso = inEuro('epreso', '0,00'), box = el('div', {});
  const righe = () => {
    box.textContent = '';
    g.eventi.forEach((v, i) => box.append(el('div', { c: 'riga' }, el('span', {}, (v.e || 'Evento ' + (i + 1)) + (v.p ? ' · ' + v.p : '')),
      el('span', {}, ['presa', 'persa'].map(k => el('button', { type: 'button', c: 'mini esito' + (es[i] === k ? ' on' : ''), 'aria-pressed': String(es[i] === k), 'aria-label': (k === 'presa' ? 'Presa: ' : 'Persa: ') + (v.e || 'evento ' + (i + 1)), onclick: () => { es[i] = k; righe(); } }, k === 'presa' ? '✅' : '❌'))))));
    preso.value = es.includes('persa') ? '0,00' : attesa ? testoEuro(attesa) : '';
  };
  righe();
  metti(el('h1', {}, 'Com\'è finita?'), el('form', { c: 'card', onsubmit: async e => {
    e.preventDefault();
    const r = preso.value.trim() === '' ? null : leggiEuro(preso.value);
    if (r === null) return toast('Scrivi quanto hai incassato. Se niente, 0.');
    g.eventi.forEach((v, i) => v.esito = es[i]); g.ripreso = r;
    await salva(); vai('analisi'); toast('Schedina chiusa.');
  } }, el('h2', {}, g.nome || 'La tua schedina'), el('p', { c: 'mut' }, 'Tocca ❌ sugli eventi andati male.'), box, campoDi('Quanto hai incassato davvero (€)', preso), el('button', { type: 'submit', c: 'p' }, 'Salva')),
    bott('Non è ancora finita', () => vai('oggi')));
}

/* ---------- punteggio di controllo ---------- */
const PESO_ERRORE = { rincorsa: 25, limite: 25, alzato: 20, piano: 15, alcol: 15, tempo: 15, volta: 15, continuato: 10, umore: 10, notte: 10, lunga: 5, quota: 5, uno: 0 };
const controllo = g => Math.max(0, 100 - errori(g).reduce((s, e) => s + (PESO_ERRORE[e.k] || 0), 0));
const mediaControllo = l => l.length ? Math.round(l.reduce((s, g) => s + controllo(g), 0) / l.length) : null;
function cartaControllo(g) {
  const n = controllo(g);
  return card(el('h2', {}, '🧭 Controllo: ' + n + ' su 100'), el('div', { c: 'barra' + (n < 50 ? ' oltre' : '') }, el('i', { style: 'width:' + n + '%' })),
    el('p', {}, giudizio(n)), el('p', { c: 'mut' }, 'Il voto guarda come ti sei comportato, vincere o perdere non conta. Più domande rispondi, più è preciso.'));
}

/* ---------- riepilogo della settimana e calendario ---------- */
function cartaSettimana() {
  if (!D.giocate.length) return null;
  const ora = Date.now(), fra = (a, b) => D.giocate.filter(g => g.t > ora - a * G && g.t <= ora - b * G + (b ? 0 : G));
  const ques = fra(7, 0), prima = fra(14, 7), a = somma(ques), b = somma(prima), c = mediaControllo(D.giocate.filter(g => g.t > ora - 30 * G)), diff = a.messo - b.messo;
  return card(el('h2', {}, '📅 Gli ultimi 7 giorni'),
    a.n ? el('p', {}, a.n + (a.n === 1 ? ' giocata' : ' giocate') + ', messi ' + eur(a.messo) + ', saldo ', el('b', { c: colore(a.netto) }, segno(a.netto)), '.') : el('p', {}, '🌱 Non hai giocato. Ottimo.'),
    a.n || b.n ? el('p', { c: 'mut' }, diff === 0 ? 'Hai messo quanto la settimana prima.' : diff > 0 ? '🔺 ' + eur(diff) + ' in più della settimana prima.' : '🔻 ' + eur(-diff) + ' in meno della settimana prima.') : null,
    c === null ? null : el('p', {}, '🧭 Controllo del mese: ', el('b', {}, c + ' su 100'), ' · ' + giudizio(c)));
}
function calendario() {
  if (!D.giocate.length) return null;
  const giocati = new Map(); D.giocate.forEach(g => { const k = giorno0(g.t); giocati.set(k, (giocati.get(k) || 0) + 1); });
  const primo = Math.min(...giocati.keys()), oggi = giorno0(Date.now()), dow = (new Date(oggi).getDay() + 6) % 7, celle = [];
  for (let i = 27 + dow; i >= 0; i--) {
    const d = new Date(oggi); d.setDate(d.getDate() - i); const t = d.getTime(), n = giocati.get(t) || 0, noto = t >= primo;
    celle.push(el('span', { c: 'cella' + (!noto ? '' : n ? ' si' : ' no'), title: d.toLocaleDateString('it-IT') }, el('span', { 'aria-hidden': 'true' }, String(d.getDate())), noto ? el('i', { 'aria-hidden': 'true' }, n ? '✕' : '✓') : null));
  }
  const senza = celle.filter(c => c.classList.contains('no')).length, con = celle.filter(c => c.classList.contains('si')).length;
  return card(el('h2', {}, '🗓️ I tuoi giorni'), el('p', {}, senza + ' giorni senza gioco, ' + con + ' con.'),
    el('div', { c: 'griglia', role: 'img', 'aria-label': 'Ultime settimane: ' + senza + ' giorni senza gioco e ' + con + ' con' }, ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(x => el('b', {}, x)), celle),
    el('p', { c: 'mut' }, '✓ senza gioco · ✕ hai giocato'));
}
function mesePerMese(l) {
  const m = new Map(); [...l].sort((a, b) => a.t - b.t).forEach(g => { const k = new Date(g.t).toLocaleDateString('it-IT', { month: 'short', year: 'numeric' }); m.set(k, [...(m.get(k) || []), g]); });
  return m.size > 1 ? barre('Mese per mese', [...m].slice(-12).map(([k, v]) => [k, somma(v)])) : null;
}
function cartaInizio() {
  if (D.giocate.length) return null;
  return card(el('h2', {}, '👋 Da dove comincio?'), el('p', {}, '1. Tocca ', el('b', {}, 'Segna una giocata'), ' e scrivi quanto hai messo e quanto hai ripreso.'),
    el('p', {}, '2. Fai il ', el('b', {}, 'Piano'), ': ti propone un tetto di spesa.'), el('p', {}, '3. Quando ti viene voglia, tocca ', el('b', {}, 'Sto per giocare'), '.'));
}

/* ---------- blocco automatico: con la password, dopo 5 minuti fuori dall'app ---------- */
let nascosta = 0;
function bloccaSeServe() {
  if (!D || !cifrato || !nascosta || Date.now() - nascosta < 5 * 60000 || vista === 'nuova' || vista === 'esiti') return false;
  Archivio.chiudi(); D = null; Conto.carica(null); vista = 'oggi'; document.querySelectorAll('.velo').forEach(v => v.remove()); disegna(); return true;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) nascosta = Date.now(); else { bloccaSeServe(); nascosta = 0; } });

/* ---------- installazione e uso senza internet ---------- */
let invito = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); invito = e; });
function cartaInstalla() {
  if (!location.protocol.startsWith('http') || matchMedia('(display-mode: standalone)').matches || navigator.standalone) return null;
  const mela = /iPhone|iPad/.test(navigator.userAgent);
  return card(el('h2', {}, '📲 Mettila sul telefono'), invito ? bott('Installa l\'app', async () => { const i = invito; invito = null; try { await i.prompt(); } catch { } disegna(); }, 'p')
    : el('p', {}, mela ? 'In Safari tocca Condividi, poi «Aggiungi alla schermata Home».' : 'Apri il menu del browser e tocca «Installa app» o «Aggiungi a schermata Home».'),
    el('p', { c: 'mut' }, 'Poi si apre anche senza internet.' + (Conto.dentro ? '' : ' I dati restano su questo dispositivo.')));
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('service-worker.js').catch(() => {});
