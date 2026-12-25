// Pezzi dello schermo ed esercizi. Ogni esercizio riempie un riquadro e alla fine chiama fine(...).
'use strict';
const UI = (() => {
  // h('button.primo', { onclick }, 'testo', nodo): i testi diventano sempre testo, mai codice
  function h(nome, attr = {}, ...figli) {
    const [tag, ...classi] = nome.split('.');
    const n = document.createElement(tag);
    if (classi.length) n.className = classi.join(' ');
    for (const [k, v] of Object.entries(attr || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'value') n.value = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...figli.flat(3).filter(f => f !== null && f !== undefined && f !== false));
    return n;
  }
  // solo per disegni scritti in questo programma, mai per testi di chi usa l'app
  const disegno = codice => { const t = document.createElement('template'); t.innerHTML = codice; return t.content.firstElementChild; };

  // risultato: numero grande su un campo pieno e un nodo per ogni risposta
  const voto = (giuste, totale, dopo = ` su ${totale}`) => h('div.voto', {}, h('p', {}, h('strong', {}, String(giuste)), dopo),
    totale <= 12 && h('span.nodi', { 'aria-hidden': 'true' }, Array.from({ length: totale }, (_, i) => h(i < giuste ? 'span.pieno' : 'span'))));

  // ---- un disegno per tecnica, che la spiega
  const T = (x, y, t, c = '') => `<text x="${x}" y="${y}" class="${c}">${t}</text>`;
  const R = (x, y, w, a, c = 'dk') => `<rect x="${x}" y="${y}" width="${w}" height="${a}" rx="6" class="${c}"/>`;
  const C = (x, y, r, c = 'dk') => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}"/>`;
  const P = (d, c = 'df') => `<path d="${d}" class="${c}"/>`;
  const SPIEGA = {
    link: ['Tre parole unite da un filo. La prima ti porta alla seconda, la seconda alla terza.', () =>
      P('M66 60C90 20 110 100 130 60M190 60C214 20 234 100 254 60') + [42, 160, 278].map(x => C(x, 60, 30)).join('') +
      C(42, 60, 13, 'dp') + P('M160 45l5 10 11 1-8 8 2 11-10-6-10 6 2-11-8-8 11-1z', 'dg') + R(266, 48, 24, 24, 'dp') +
      T(42, 116, 'una') + T(160, 116, 'tira') + T(278, 116, 'l’altra')],
    chunking: ['Dodici cifre sciolte diventano tre blocchi da quattro.', () =>
      [...'186119461492'].map((c, i) => T(27 + i * 24, 24, c)).join('') + P('M160 36v24M152 52l8 10 8-10') +
      ['1861', '1946', '1492'].map((b, i) => R(14 + i * 101, 70, 90, 42, 'dp') + T(59 + i * 101, 98, b, 'su')).join('') + T(160, 134, '12 cose diventano 3')],
    palazzo: ['Una casa con tre posti numerati, da percorrere sempre nello stesso ordine.', () =>
      P('M20 62L160 8l140 54', 'df') + R(36, 56, 248, 70) + P('M118 56v70M202 56v70', 'di') + P('M76 92C110 70 130 112 160 92S220 70 244 92') +
      [76, 160, 244].map((x, i) => C(x, 92, 17, 'dp') + T(x, 98, i + 1, 'su')).join('') + T(77, 143, 'porta') + T(160, 143, 'divano') + T(244, 143, 'tavolo')],
    richiamo: ['Prima la domanda, poi provi a rispondere, poi controlli.', () =>
      [0, 1, 2].map(i => R(12 + i * 108, 20, 80, 70, i === 1 ? 'dp' : 'dk')).join('') + T(52, 67, '?', 'grande') + T(160, 67, '…', 'grande su') + P('M250 56l11 11 21-24') +
      P('M94 55h22M110 49l7 6-7 6M202 55h22M218 49l7 6-7 6') + T(52, 116, 'domanda') + T(160, 116, 'ci provi') + T(268, 116, 'controlli')],
    dilazionata: ['Una linea del tempo: i ripassi sono sempre più lontani tra loro.', () =>
      P('M14 80h292', 'di') + P('M24 80Q40 46 56 80Q82 30 108 80Q149 4 190 80Q242 -14 294 80') +
      [24, 56, 108, 190, 294].map((x, i) => C(x, 80, 9, i ? 'dp' : 'dg')).join('') +
      T(24, 108, 'oggi') + T(56, 130, '+1') + T(108, 108, '+3') + T(190, 108, '+7') + T(286, 108, '+16') + T(190, 134, 'giorni')],
    fonetico: ['Il numero 34 diventa la parola mare: 3 è la M, 4 è la R.', () =>
      R(20, 30, 90, 60, 'dk') + T(65, 72, '34', 'grande') + P('M126 60h56M172 50l12 10-12 10') + R(198, 30, 104, 60, 'dp') + T(250, 56, 'mare', 'grande su') +
      P('M214 75q9-9 18 0t18 0 18 0 18 0', 'dv') + T(160, 120, '3 = M    4 = R')],
    pioli: ['Tre ganci fissi, numerati: a ognuno appendi una cosa nuova.', () =>
      P('M14 22h292', 'di') + [60, 160, 260].map((x, i) => C(x, 22, 15, 'dp') + T(x, 28, i + 1, 'su') + P(`M${x} 37v30`)).join('') +
      R(49, 76, 22, 34) + P('M60 76v-6', 'di') + P('M60 54c10 10 6 16 0 16s-10-6 0-16z', 'dg') + C(160, 89, 22, 'dg') + P('M236 100l24-34 24 34z', 'dp') +
      T(60, 134, 'candela') + T(160, 134, 'cigno') + T(260, 134, 'tridente')],
    elaborazione: ['Un fatto nuovo si aggancia con un perché a cose che sai già.', () =>
      P('M112 66L214 24M112 66h102M112 66l102 42') + R(8, 40, 104, 52, 'dp') + T(60, 72, 'il fatto', 'su') +
      [24, 66, 108].map(y => C(232, y, 18)).join('') + T(150, 24, 'perché?') + T(286, 58, 'cose') + T(286, 76, 'che') + T(286, 94, 'sai')],
    alternata: ['A blocchi le regole sono in fila; mescolate, ogni volta devi scegliere.', () => {
      const s = (k, x, y) => k === 'A' ? C(x, y, 14, 'dp') : k === 'B' ? R(x - 13, y - 13, 26, 26, 'dg') : P(`M${x - 15} ${y + 12}l15-26 15 26z`);
      return T(160, 18, 'A blocchi') + [...'AABBCC'].map((k, i) => s(k, 45 + i * 46, 46)).join('') + T(160, 92, 'Mescolate') + [...'BCACAB'].map((k, i) => s(k, 45 + i * 46, 120)).join('');
    }],
    acronimi: ['Le iniziali di latte, uova, pane e olio formano la parola LUPO.', () =>
      ['latte', 'uova', 'pane', 'olio'].map((p, i) => R(10 + i * 77, 14, 70, 36) + T(45 + i * 77, 38, p) + P(`M${45 + i * 77} 54v20`) +
        R(21 + i * 77, 78, 48, 52, 'dp') + T(45 + i * 77, 114, p[0].toUpperCase(), 'grande su')).join('')]
  };
  const spiegaDisegno = id => h('div.spiega-disegno', {}, disegno(`<svg viewBox="0 0 320 146" role="img" aria-label="${SPIEGA[id][0]}">${SPIEGA[id][1]()}</svg>`));

  let timer = [];
  const ogni = (f, ms) => { const t = setInterval(f, ms); timer.push(t); return t; };
  const ferma = () => { timer.forEach(clearInterval); timer = []; };
  const annuncia = t => { const a = document.getElementById('annunci'); a.textContent = ''; setTimeout(() => { a.textContent = t; }, 50); };

  function mostra(box, titolo, ...figli) {
    ferma();
    const t = h('h1', { tabindex: '-1' }, titolo);
    box.replaceChildren(t, ...figli.flat(3).filter(Boolean));
    window.scrollTo(0, 0);
    t.focus({ preventScroll: true });
  }
  const primo = (testo, onclick, attr = {}) => h('button.primo', { type: 'button', onclick, ...attr }, testo);
  const secondo = (testo, onclick, attr = {}) => h('button.secondo', { type: 'button', onclick, ...attr }, testo);
  const azioni = (...b) => h('div.azioni', {}, ...b);
  const figura = e => h('span.figura', { 'aria-hidden': 'true' }, e);
  const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { h, disegno, voto, spiegaDisegno, ogni, ferma, annuncia, mostra, primo, secondo, azioni, figura, mescola };
})();

// ---- confronto delle risposte scritte
const Risposte = (() => {
  const ARTICOLI = /^(?:(?:il|lo|la|i|gli|le|un|uno|una)\s+|(?:l|un)['’]\s*)/;
  const norma = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[.!?;:"«»()]/g, '').replace(/\s+/g, ' ').trim().replace(ARTICOLI, '').trim();
  // vero se basta una sola correzione: una lettera in più, in meno, cambiata o due vicine scambiate
  function unErrore(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  function confronta(date, lista) {
    const giuste = lista.map(norma), trovata = lista.map(() => -1), voci = date.map((testo, n) => ({ testo, n, parola: -1, refuso: false, doppia: false }));
    voci.forEach(v => { // prima le parole esatte
      const k = giuste.indexOf(norma(v.testo));
      if (k < 0) return;
      if (trovata[k] < 0) { trovata[k] = v.n; v.parola = k; } else v.doppia = true;
    });
    voci.forEach(v => { // poi i piccoli errori, solo se non è un'altra parola della lista e non ci sono dubbi
      if (v.parola >= 0 || v.doppia) return;
      const a = norma(v.testo);
      const vicine = giuste.map((g, k) => k).filter(k => giuste[k].length >= 5 && a.length >= 4 && unErrore(a, giuste[k]));
      if (vicine.length !== 1) return;
      const k = vicine[0];
      if (trovata[k] < 0) { trovata[k] = v.n; v.parola = k; v.refuso = true; } else v.doppia = true;
    });
    // quante sono nell'ordine della lista: la più lunga fila crescente
    const fila = voci.filter(v => v.parola >= 0).map(v => v.parola), lung = [];
    fila.forEach((x, i) => { lung[i] = 1 + Math.max(0, ...fila.slice(0, i).map((y, j) => y < x ? lung[j] : 0)); });
    return { giuste: fila.length, totale: lista.length, ordine: Math.max(0, ...lung), trovata: trovata.map(x => x >= 0), voci };
  }
  // numeri: conta le cifre al posto giusto; "?" tiene il posto di una cifra dimenticata
  const cifre = s => String(s).replace(/[^\d?]/g, '');
  function numero(scritto, vero) {
    const s = cifre(scritto);
    const posti = [...vero].map((c, i) => s[i] === c);
    return { giuste: posti.filter(Boolean).length, totale: vero.length, posti, scritto: s };
  }
  return { norma, unErrore, confronta, numero, cifre };
})();

// ---- sistema fonetico: che numero nasconde una parola italiana (null se non si può leggere)
const Fonetica = (() => {
  function numero(parola) {
    let s = String(parola).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’\s]/g, '');
    if (!/^[a-ik-vz]+$/.test(s) || !/[aeiou]/.test(s)) return null;
    s = s.replace(/([b-df-hj-np-tv-z])\1+/g, '$1'); // le doppie valgono una volta
    const UNO = { z: '0', t: '1', d: '1', n: '2', m: '3', r: '4', l: '5', k: '7', q: '7', f: '8', v: '8', p: '9', b: '9' };
    let cifre = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i], dopo = s[i + 1] || '', poi = s[i + 2] || '';
      if (c === 's') { cifre += '0'; if (dopo === 'c' && /[ei]/.test(poi)) i++; } // «sci», «sce»: un suono solo
      else if (c === 'g') {
        if (dopo === 'n') { cifre += '2'; i++; }
        else if (dopo === 'l' && poi === 'i' && !/glicin|glicer|glicem|neglig|anglic|geroglif/.test(s)) { cifre += '5'; i++; }
        else cifre += /[ei]/.test(dopo) ? '6' : '7';
      }
      else if (c === 'c') { if (dopo !== 'q') cifre += /[ei]/.test(dopo) ? '6' : '7'; } // «cq» suona una volta
      else cifre += UNO[c] || '';
    }
    return cifre;
  }
  return { numero };
})();

const Giochi = (() => {
  const { h, mostra, primo, secondo, azioni, figura, mescola, annuncia } = UI;

  // barra del tempo; restituisce una funzione che dice i secondi passati
  function orologio(box, secondi, scaduto) {
    const inizio = Date.now(), passati = () => Math.round((Date.now() - inizio) / 1000);
    if (!secondi) return passati;
    const testo = h('span', {}, ''), barra = h('span.tempo-pieno');
    box.append(h('div.tempo', {}, h('span.tempo-barra', { 'aria-hidden': 'true' }, barra), testo));
    let detto = false;
    const batti = () => {
      const r = Math.max(0, secondi - passati());
      testo.textContent = r > 60 ? `Restano ${Math.floor(r / 60)} min e ${r % 60} s` : `Restano ${r} secondi`;
      barra.style.transform = `scaleX(${r / secondi})`;
      if (r <= 10 && !detto) { detto = true; annuncia('Restano dieci secondi'); }
      if (r === 0) { UI.ferma(); scaduto(); }
    };
    UI.ogni(batti, 500); batti();
    return passati;
  }

  // ---- parole: guardale, poi un piccolo calcolo, poi scrivile
  function studia(box, { titolo, testo, parole, etichette, sopra, secondi, fine }) {
    const tempo = h('div');
    const vai = () => { const s = passati(); UI.ferma(); fine(s); };
    mostra(box, titolo, h('p.guida', {}, testo), tempo, sopra,
      h(etichette ? 'ol.parole.uno' : 'ol.parole', {}, parole.map((p, i) => h('li', {}, etichette && h('span.posto', {}, etichette[i] + ': '), p))),
      azioni(primo('Le ho guardate, nascondile', vai)));
    const passati = orologio(tempo, secondi, vai);
  }

  function pausa(box, fine) {
    let n = 0;
    const domanda = () => {
      if (n === 2) return fine();
      n++;
      const a = 12 + Math.floor(Math.random() * 30), b = 3 + Math.floor(Math.random() * 6), giusta = a + b;
      const esito = h('p.esito', { role: 'status' });
      mostra(box, `Quanto fa ${a} + ${b}?`, h('p.guida', {}, `Un piccolo calcolo, ${n} di 2. Serve a vedere se quello che hai letto resta anche dopo una distrazione.`),
        h('div.scelte.tre', {}, mescola([giusta, giusta + 1, giusta - 2]).map(v => secondo(String(v), e => {
          if (v === giusta) return domanda();
          e.currentTarget.disabled = true; esito.textContent = 'Quasi. Prova un altro numero: questo calcolo non dà e non toglie punti.';
        }))), esito);
    };
    domanda();
  }

  function raccogli(box, { titolo, testo, spazi = true, aiuto, bottone = 'Ho finito', minimo = 0, massimo = 30, iniziali = [], figuraSopra, fine }) {
    const date = [...iniziali]; let aiutato = false;
    const campo = h('input', { type: 'text', id: 'campo-parola', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: spazi ? '200' : '40', enterkeyhint: 'enter' });
    const lista = h('ul.scritte', { 'aria-label': 'Parole scritte' }), conta = h('p.conta', { role: 'status' });
    const disegna = () => {
      lista.replaceChildren(...date.map((d, i) => h('li', {}, h('span', {}, d), h('button', { type: 'button', 'aria-label': `Togli ${d}`, onclick: () => { date.splice(i, 1); disegna(); campo.focus(); } }, '×'))));
      conta.textContent = date.length === 1 ? 'Hai scritto 1 parola.' : `Hai scritto ${date.length} parole.`;
    };
    const aggiungi = () => {
      const pezzi = campo.value.split(spazi ? /[,;\s]+/ : /[,;\n]+/).map(s => s.trim()).filter(s => s && (!spazi || !/^(il|lo|la|i|gli|le|un|uno|una|e)$/i.test(s)));
      for (const p of pezzi) if (date.length < massimo) date.push(p.slice(0, 40));
      campo.value = ''; disegna(); campo.focus();
    };
    const avviso = h('p.esito', { role: 'status' });
    mostra(box, titolo, h('p.guida', {}, testo), figuraSopra,
      h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); aggiungi(); } },
        h('label', { for: 'campo-parola' }, 'Scrivi qui, poi premi Aggiungi'),
        h('div', {}, campo, h('button.secondo', { type: 'submit' }, 'Aggiungi'))),
      lista, conta, avviso,
      azioni(primo(bottone, () => {
        if (campo.value.trim()) aggiungi();
        if (date.length < minimo) { avviso.textContent = `Servono almeno ${minimo} parole.`; campo.focus(); return; }
        fine(date, aiutato);
      }), aiuto && secondo('Dammi un aiuto', e => { aiutato = true; avviso.textContent = aiuto; e.currentTarget.remove(); })));
    disegna(); campo.focus();
  }

  function esitoParole(box, { titolo, lista, r, nota, catena, extra, avanti }) {
    const altre = r.voci.filter(v => v.parola < 0 && !v.doppia), refusi = r.voci.filter(v => v.refuso);
    const rotto = catena ? r.trovata.findIndex((t, i) => i > 0 && !t && r.trovata[i - 1]) : -1;
    mostra(box, titolo,
      UI.voto(r.giuste, r.totale),
      nota && h('p.guida', {}, nota),
      h('ul.corrette', {}, lista.map((p, i) => h(r.trovata[i] ? 'li.si' : 'li.no', {}, h('span.segno', { 'aria-hidden': 'true' }, r.trovata[i] ? '✓' : '○'), p, h('span.solo-voce', {}, r.trovata[i] ? ': ricordata' : ': dimenticata')))),
      rotto > 0 && h('p.spiega', {}, `L’anello rotto è tra «${lista[rotto - 1]}» e «${lista[rotto]}». Capita quando la scena è troppo normale: la prossima volta falla più strana.`),
      refusi.length > 0 && h('p.piccolo', {}, 'Piccoli errori di scrittura accettati: ' + refusi.map(v => `«${v.testo}»`).join(', ') + '.'),
      altre.length > 0 && h('p.piccolo', {}, 'Non erano nella lista: ' + altre.map(v => `«${v.testo}»`).join(', ') + '. Succede: la mente riempie i vuoti.'),
      extra, avanti);
  }

  // ---- domanda con spiegazione di ogni risposta
  function scelta(box, { titolo, testo, prima, opzioni, bottone = 'Avanti', fine }) {
    let primoColpo = true;
    const esito = h('div.esito', { role: 'status' }), dopo = h('div.azioni');
    const lista = mescola(opzioni).map(o => {
      const b = h('button.opzione', { type: 'button', onclick: () => {
        esito.className = o.ok ? 'esito bene' : 'esito male';
        esito.textContent = (o.ok ? '✓ ' : 'Non ancora. ') + o.perche;
        b.classList.add(o.ok ? 'giusta' : 'sbagliata');
        if (!o.ok) { primoColpo = false; b.disabled = true; return; }
        lista.forEach(x => { x.disabled = true; });
        const v = primo(bottone, () => fine(primoColpo)); dopo.replaceChildren(v); v.focus();
      } }, o.testo);
      return b;
    });
    mostra(box, titolo, testo && h('p.guida', {}, testo), prima, h('div.scelte', {}, lista), esito, dopo);
  }

  // ---- storia: una coppia alla volta
  function storia(box, { parole, fine }) {
    let i = 0;
    const passo = () => {
      const [a, b] = [parole[i], parole[i + 1]], idea = h('p.spiega', { role: 'status', hidden: true });
      let n = Math.floor(Math.random() * Lezioni.AZIONI.length);
      mostra(box, 'Che cosa succede?', h('p.guida', {}, `Anello ${i + 1} di ${parole.length - 1}. Immagina una scena strana con queste due cose.`), coppia(a, b), idea,
        azioni(primo('Vedo la scena, avanti', () => { i++; i < parole.length - 1 ? passo() : fine(); }),
          secondo('Dammi un’idea', () => { idea.hidden = false; idea.textContent = `Prova così: «${a[0]}» ${Lezioni.AZIONI[n++ % Lezioni.AZIONI.length]} «${b[0]}».`; })));
    };
    passo();
  }
  const FILO = '<svg class="filetto" viewBox="0 0 90 40" aria-hidden="true"><path d="M2 20C18 2 28 4 34 18S52 42 46 22 62 0 88 20"/></svg>';
  const coppia = (a, b) => h('div.coppia', {}, h('div', {}, figura(a[1]), h('span', {}, a[0])), UI.disegno(FILO), h('div', {}, figura(b[1]), h('span', {}, b[0])));

  // ---- rimetti in ordine: giusta se presa al primo tocco
  function ordina(box, { titolo, parole, fine }) {
    let k = 0, errori = 0, pulite = 0;
    const fatte = h('ol.ordinate'), esito = h('p.esito', { role: 'status' });
    const tasti = mescola(parole).map(p => {
      const b = h('button.tessera', { type: 'button', onclick: () => {
        if (p !== parole[k]) {
          errori++; b.classList.add('trema'); setTimeout(() => b.classList.remove('trema'), 400);
          const prima = k ? `Che cosa faceva «${parole[k - 1][0]}»? Ripensa alla scena.` : 'Con quale parola cominciava la storia?';
          esito.className = 'esito male';
          esito.textContent = `«${p[0]}» viene dopo. ${prima}` + (errori > 1 ? ` Aiuto: la parola comincia con «${parole[k][0][0].toUpperCase()}».` : '');
          return;
        }
        if (!errori) pulite++;
        errori = 0; k++; esito.className = 'esito bene'; esito.textContent = `✓ ${p[0]}`;
        fatte.append(h('li', {}, figura(p[1]), p[0])); b.disabled = true;
        const prossimo = tasti.find(x => !x.disabled);
        if (prossimo) prossimo.focus({ preventScroll: true }); else fine({ giuste: pulite, totale: parole.length });
      } }, figura(p[1]), h('span', {}, p[0]));
      return b;
    });
    mostra(box, titolo, h('p.guida', {}, 'Segui la storia nella mente e tocca le parole nell’ordine giusto.'), h('div.tessere', {}, tasti), esito, fatte);
  }

  // ---- numeri
  // stesse regole per tutti i numeri: niente cifre uguali vicine, niente scale come 1-2-3
  function numeroNuovo(n) {
    const conta = {}; let s = '';
    while (s.length < n) {
      const c = Math.floor(Math.random() * 10), a = Number(s[s.length - 1]), b = Number(s.at(-2));
      if (!s && c === 0) continue;
      if (s && (c === a || (s.length > 1 && (c - a === a - b) && Math.abs(c - a) === 1))) continue;
      if ((conta[c] || 0) >= 2) continue;
      conta[c] = (conta[c] || 0) + 1; s += c;
    }
    return s;
  }
  function guardaNumero(box, { titolo, testo, numero, secondi, fine }) {
    const tempo = h('div'), vai = () => { const s = passati(); UI.ferma(); fine(s); };
    mostra(box, titolo, h('p.guida', {}, testo), tempo, h('p.numero', {}, numero), azioni(primo('L’ho guardato, nascondilo', vai)));
    const passati = orologio(tempo, secondi, vai);
  }
  const taglia = (numero, tagli) => { const b = []; [...numero].forEach((c, i) => { if (!i || tagli.has(i)) b.push(c); else b[b.length - 1] += c; }); return b; };

  function blocchi(box, { titolo, testo, numero, secondi, obbligo, bottone = 'Lo ricordo, nascondilo', fine }) {
    const tagli = new Set(), tempo = h('div'), area = h('div.blocchi'), esito = h('p.esito', { role: 'status' });
    const vai = () => { const s = passati(); UI.ferma(); fine(taglia(numero, tagli), s); };
    const disegna = fuoco => {
      let i = 0;
      area.replaceChildren(...taglia(numero, tagli).map(b => h('div.blocco', {}, [...b].map(c => {
        const n = i++;
        return n ? h('button', { type: 'button', 'data-n': n, 'aria-pressed': String(tagli.has(n)), 'aria-label': `Cifra ${n + 1}: ${c}. Inizia un blocco qui`, onclick: () => { tagli.has(n) ? tagli.delete(n) : tagli.add(n); disegna(n); commenta(); } }, c) : h('span', {}, c);
      }))));
      if (fuoco) area.querySelector(`[data-n="${fuoco}"]`).focus({ preventScroll: true });
    };
    const buoni = () => taglia(numero, tagli).every(b => b.length >= 2 && b.length <= 4);
    const commenta = () => {
      const b = taglia(numero, tagli), lungo = b.find(x => x.length > 4), corto = b.find(x => x.length < 2);
      esito.className = buoni() ? 'esito bene' : 'esito';
      esito.textContent = lungo ? `Il blocco ${lungo} è ancora lungo: ${lungo.length} cifre. Dividilo ancora.` : corto ? `Il blocco ${corto} ha una cifra sola. Meglio unirlo a un altro.` : `✓ ${b.length} blocchi comodi: ${b.join(' · ')}`;
    };
    mostra(box, titolo, h('p.guida', {}, testo), tempo, area, esito, azioni(primo(bottone, () => {
      if (obbligo && !buoni()) { commenta(); return; }
      vai();
    })));
    disegna();
    const passati = orologio(tempo, secondi, vai);
  }

  function scriviNumero(box, { titolo, testo, n, aiuto, fine }) {
    let aiutato = false;
    const campo = h('input.campo-numero', { type: 'text', inputmode: 'numeric', autocomplete: 'off', id: 'campo-numero', maxlength: '40' });
    const conta = h('p.conta', { role: 'status' }), avviso = h('p.esito', { role: 'status' });
    const aggiorna = () => { const q = Risposte.cifre(campo.value).length; conta.textContent = `${q} cifre su ${n}` + (q > n ? ': ce n’è qualcuna in più.' : ''); };
    campo.addEventListener('input', aggiorna);
    mostra(box, titolo, h('p.guida', {}, testo || 'Se una cifra non ti viene, scrivi ? al suo posto. Così le altre restano in fila.'),
      h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); const q = Risposte.cifre(campo.value).length; if (q > n) { avviso.textContent = `Il numero ha ${n} cifre: togline ${q - n}.`; campo.focus(); return; } fine(campo.value, aiutato); } },
        h('label', { for: 'campo-numero' }, 'Il numero'),
        h('div', {}, campo, secondo('?', () => { campo.value += '?'; aggiorna(); campo.focus(); }, { 'aria-label': 'Metti un punto interrogativo per una cifra dimenticata' })),
        conta, avviso, azioni(h('button.primo', { type: 'submit' }, 'Controlla'),
          aiuto && secondo('Dammi un aiuto', e => { aiutato = true; avviso.textContent = aiuto; e.currentTarget.remove(); campo.focus(); }))));
    aggiorna(); campo.focus();
  }

  function esitoNumero(box, { titolo, numero, r, blocchi: b, nota, consiglio = 'Dagli un senso: un prezzo, un’età, un anno, un autobus.', extra, avanti }) {
    let i = 0;
    const primoErrore = r.posti.indexOf(false);
    mostra(box, titolo,
      UI.voto(r.giuste, r.totale, ` cifre su ${r.totale}`),
      nota && h('p.guida', {}, nota),
      h('p.piccolo', {}, 'Il numero era:'),
      h('div.blocchi.fermi', {}, (b || [numero]).map(x => h('div.blocco', {}, [...x].map(c => { const ok = r.posti[i++]; return h(ok ? 'span.si' : 'span.no', {}, c, h('span.solo-voce', {}, ok ? ' giusta, ' : ' sbagliata, ')); })))),
      r.giuste < r.totale && h('p.piccolo', {}, `Hai scritto: ${r.scritto || 'niente'}. Le cifre sottolineate non erano al loro posto.`),
      r.giuste < r.totale && b && b.length > 1 && h('p.spiega', {}, `Il primo inciampo è nel blocco ${b[bloccoDi(b, primoErrore)]}. ${consiglio}`),
      extra, avanti);
  }
  const bloccoDi = (b, posto) => { let n = 0; return b.findIndex(x => (n += x.length) > posto); };

  // ---- metti ogni cosa nel suo gruppo
  function gruppi(box, { nomi, cose, fine }) {
    let k = 0; const esito = h('p.esito', { role: 'status' }), ceste = nomi.map(() => h('ul')), carta = h('div.carta-grande');
    const vedi = () => carta.replaceChildren(figura(cose[k][1]), h('span', {}, cose[k][0]));
    mostra(box, 'La spesa in tre gruppi', h('p.guida', {}, 'Nove cose sono tante da ricordare, tre gruppi molto meno. Tocca il gruppo giusto.'), carta,
      h('div.scelte.tre', {}, nomi.map((n, g) => secondo(n, () => {
        const c = cose[k];
        if (c[2] !== g) { esito.className = 'esito male'; esito.textContent = `«${c[0]}» sta meglio in un altro gruppo. Dove la useresti?`; return; }
        ceste[g].append(h('li', {}, c[0])); esito.className = 'esito bene'; esito.textContent = `✓ ${c[0]}: ${n}`; k++;
        k < cose.length ? vedi() : fine();
      }))), esito, h('div.ceste', {}, nomi.map((n, g) => h('div', {}, h('h2', {}, n), ceste[g]))));
    vedi();
  }

  return { orologio, studia, pausa, raccogli, esitoParole, scelta, storia, coppia, ordina, numeroNuovo, guardaNumero, blocchi, scriviNumero, esitoNumero, gruppi };
})();
