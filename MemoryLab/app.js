// Schermate: percorso, prova, lezioni, ripasso, altro.
'use strict';
(() => {
  const { h, disegno, mostra, primo, secondo, azioni } = UI;
  const G = Giochi, L = Lezioni, main = document.getElementById('contenuto');
  let S = Dati.carica();

  const TEMPO_PAROLE = 120, TEMPO_NUMERO = 60;
  const secondi = n => S.senzaTempo ? 0 : n;
  const vai = dove => { if (location.hash === '#' + dove) instrada(); else location.hash = dove; };
  const plurale = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
  const fraGiorni = d => { const n = Dati.tra(Dati.oggi(), d); return n <= 0 ? 'oggi' : n === 1 ? 'domani' : `tra ${n} giorni`; };
  const dataBella = d => { const [a, m, g] = d.split('-'); return `${+g}/${+m}/${a}`; };

  function salva() { Dati.salva(S); avvisi(); bollo(); }
  function premia(n) { S.punti += n; Dati.segnaGiorno(S); salva(); return n; }
  const premio = n => h('p.premio', {}, `+${n} punti`);
  const quota = (r, max) => Math.round(max * r.giuste / r.totale);
  const livello = () => 1 + Math.floor(S.punti / 200);
  const contaStelle = t => Object.values(t.stelle).filter(Boolean).length;
  const segniStelle = (n, grande) => h(grande ? 'span.stelle.grandi' : 'span.stelle', { role: 'img', 'aria-label': `${plurale(n, 'stella', 'stelle')} su 3` },
    [0, 1, 2].map(i => h(i < n ? 'span.piena' : 'span', { 'aria-hidden': 'true' }, i < n ? '★' : '☆')));

  // ---- cornice
  function avvisi() {
    const p = Dati.problema();
    document.getElementById('avvisi').replaceChildren(...(p ? [h('p.avviso', { role: 'alert' }, p)] : []));
  }
  function bollo() {
    const n = Dati.daFare(S).length, b = document.getElementById('bollo');
    b.hidden = !n; b.replaceChildren(String(n), h('span.solo-voce', {}, ' da fare'));
  }
  function cornice(nome, colore, dentro) { // dentro: esercizio in corso, senza menu
    UI.ferma();
    document.title = nome + ' - Tecniche di memoria';
    document.body.dataset.colore = colore; document.body.classList.toggle('dentro', !!dentro);
    document.querySelectorAll('#menu a').forEach(a => a.getAttribute('href') === location.hash || (a.hash === '#percorso' && !location.hash) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    avvisi(); bollo();
    const box = h('div.schermo');
    const passi = dentro && dentro.passo !== undefined && h('ol.passi', { 'aria-label': 'Passi della lezione' }, L.PASSI.map((p, i) =>
      h('li', { class: i < dentro.passo ? 'fatto' : i === dentro.passo ? 'ora' : null, 'aria-current': i === dentro.passo ? 'step' : null }, h('span', {}, p))));
    main.replaceChildren(...[dentro && h('div.barra', {}, h('a.esci', { href: '#percorso' }, '← Esci'), h('p', {}, dentro.titolo)), passi, box].filter(Boolean));
    return box;
  }

  // ---- percorso
  const FAZZOLETTO = '<svg class="fazzoletto" viewBox="80 70 350 380" aria-hidden="true"><path d="M250 216C200 214 128 176 122 88C190 92 248 140 262 204Z" class="stoffa"/><path d="M262 216C312 214 392 186 404 104C334 100 272 142 252 204Z" class="stoffa"/><path d="M226 232C196 300 140 334 96 396C134 428 172 392 212 420C246 444 280 412 316 428C352 442 384 402 418 394C372 334 318 300 288 232Z" class="stoffa"/><path d="M112 374C146 402 180 368 218 396C248 418 280 386 314 402C346 414 374 378 402 370" fill="none" stroke="#d62840" stroke-width="13" stroke-linecap="round"/><path d="M150 112C184 126 218 156 240 196" fill="none" stroke="#d62840" stroke-width="9" stroke-linecap="round"/><path d="M374 124C336 136 300 160 274 196" fill="none" stroke="#d62840" stroke-width="9" stroke-linecap="round"/><path d="M250 250C244 300 226 340 206 372" fill="none" class="piega" stroke-width="7" stroke-linecap="round"/><path d="M268 250C276 300 292 340 306 380" fill="none" class="piega" stroke-width="7" stroke-linecap="round"/><path d="M214 214C214 178 300 178 300 214C300 256 214 256 214 214Z" fill="#ffc83a"/></svg>';

  const iniziato = () => Dati.PRONTE.some(id => S.tecniche[id].passo > 0);
  function prossimaCosa() {
    const due = Dati.daFare(S);
    if (!S.prova && !iniziato()) return { occhiello: 'Si comincia da qui', titolo: 'Dieci modi per ricordare meglio', testo: 'Ogni lezione prima ti spiega come si fa, con un esempio. Poi provi insieme a me, e alla fine giochi.', bottone: 'Inizia la prima lezione', dove: 'lezione-link', altro: ['Misura prima la tua memoria', 'prova'], disegno: true };
    if (due.length) return { occhiello: 'Prima di tutto', titolo: 'Ripasso del giorno', testo: `${due.length === 1 ? 'C’è una carta' : `Ci sono ${due.length} carte`} da ricordare. Se ripassi adesso, prima di dimenticare, il ricordo dura di più.`, bottone: 'Fai il ripasso', dove: 'ripasso' };
    const id = Dati.PRONTE.find(t => !S.tecniche[t].completata);
    if (id) {
      const t = S.tecniche[id], x = L.tecnica(id);
      return t.passo ? { occhiello: `Passo ${t.passo + 1} di 6: ${L.PASSI[t.passo]}`, titolo: x.nome, testo: 'Riprendi da dove avevi lasciato.', bottone: 'Continua la lezione', dove: 'lezione-' + id }
        : { occhiello: 'La prossima lezione', titolo: x.nome, testo: x.breve + ' Sei passi, circa quindici minuti. Puoi fermarti quando vuoi.', bottone: 'Inizia la lezione', dove: 'lezione-' + id };
    }
    if (!S.finale) return { occhiello: 'Dieci lezioni fatte', titolo: 'Prova finale', testo: 'Dodici parole nuove, con lo stesso tempo della prova iniziale. Puoi usare le tecniche che vuoi.', bottone: 'Vai alla prova finale', dove: 'finale' };
    const d = Dati.prossimaData(S);
    return { occhiello: 'Per oggi hai finito', titolo: 'Hai finito il corso', testo: `Le dieci lezioni e la prova finale sono fatte. ${d ? `Il prossimo ripasso è ${fraGiorni(d)}.` : ''} Intanto puoi allenarti con parole nuove.`, bottone: 'Allenati con un gioco', dove: 'lezione-link-gioco', disegno: true };
  }

  function percorso() {
    const box = cornice('Percorso', 'blu'), c = prossimaCosa(), s = Dati.serie(S);
    const titolo = h('h1', { tabindex: '-1' }, c.titolo);
    const eroe = h('section.eroe', {}, h('div', {}, h('p.occhiello', {}, c.occhiello), titolo, h('p', {}, c.testo), azioni(primo(c.bottone, () => vai(c.dove)), c.altro && secondo(c.altro[0], () => vai(c.altro[1])))), c.disegno && disegno(FAZZOLETTO));
    const numeri = h('dl.numeri', {},
      h('div', {}, h('dt', {}, 'Punti'), h('dd', {}, String(S.punti))),
      h('div', {}, h('dt', {}, 'Livello'), h('dd', {}, String(livello()))),
      h('div', {}, h('dt', {}, 'Giorni di fila'), h('dd', {}, String(s.attuale))));
    const mappa = h('ol.mappa', {}, L.TECNICHE.map((t, i) => {
      const st = S.tecniche[t.id], n = st ? contaStelle(st) : 0, aperta = t.pronta;
      const corpo = [h('span.nome', {}, t.nome), t.pronta && st && (st.passo > 0) && segniStelle(n), h('span.breve', {}, t.breve),
        h('span.stato', {}, !t.pronta ? 'In arrivo' : st.completata ? 'Fatta. Rivedi o gioca' : st.passo ? `Passo ${st.passo + 1} di 6` : 'Pronta')];
      return h('li', { class: [t.pronta ? 'pronta' : 'arrivo', st && st.completata ? 'fatta' : '', 'c-' + t.id].join(' ') },
        h('span.nodo', { 'aria-hidden': 'true' }, st && st.completata ? '✓' : String(i + 1)),
        aperta ? h('a.tappa', { href: '#lezione-' + t.id }, corpo) : h('div.tappa', {}, corpo));
    }), nodoFinale());
    const copia = Dati.copiaDaFare(S) && h('section.promemoria', {}, h('h2', {}, 'Metti al sicuro i progressi'),
      h('p', {}, S.ultimaCopia ? `L’ultima copia è di ${plurale(Dati.tra(S.ultimaCopia, Dati.oggi()), 'giorno', 'giorni')} fa.` : 'I progressi stanno solo in questo browser. Se si svuota, si perdono.'),
      azioni(secondo('Scarica la copia', () => { scarica(); percorso(); }), h('button.testo', { type: 'button', onclick: () => { S.copiaRimandata = Dati.oggi(); salva(); percorso(); } }, 'Ricordamelo domani')));
    box.replaceChildren(h('div.casa', {}, h('div.colonna', {}, eroe, numeri,
      h('p.piccolo', {}, s.totale ? `Giorni di allenamento in tutto: ${s.totale}. Serie più lunga: ${s.migliore}. ` : '', 'Se salti un giorno non perdi niente.'), copia),
      h('section', { 'aria-labelledby': 'tit-mappa' }, h('h2', { id: 'tit-mappa' }, 'Il filo del corso'), h('p.piccolo', {}, 'Sono dieci tecniche, da imparare una per volta. Alla fine c’è una prova.'), mappa)));
    window.scrollTo(0, 0); titolo.focus({ preventScroll: true });
  }

  // ---- prova finale
  const fatte = () => Dati.PRONTE.filter(id => S.tecniche[id].completata).length;
  const finaleAperta = () => fatte() === Dati.PRONTE.length;
  function nodoFinale() {
    const aperta = S.finale || finaleAperta();
    const corpo = [h('span.nome', {}, 'Prova finale'), h('span.breve', {}, 'Altre dodici parole, per vedere se adesso ne ricordi di più.'),
      h('span.stato', {}, S.finale ? 'Fatta. Rivedi o rifalla' : aperta ? 'Pronta' : `Si apre con tutte le lezioni: ${fatte()} su ${Dati.PRONTE.length}`)];
    return h('li', { class: ['fine', aperta ? 'pronta' : 'arrivo', S.finale ? 'fatta' : ''].join(' ') }, h('span.nodo', { 'aria-hidden': 'true' }, S.finale ? '✓' : '⚑'),
      aperta ? h('a.tappa', { href: '#finale' }, corpo) : h('div.tappa', {}, corpo));
  }
  const rigaFinale = (nome, r, classe) => h('div.riga-confronto', {}, h('span', {}, nome), h('div.pista', { 'aria-hidden': 'true' }, h('div.' + classe, { style: `width:${Math.max(3, 100 * r.giuste / r.totale)}%` })), h('strong', {}, `${r.giuste} su ${r.totale}`), h('span.piccolo', {}, `${dataBella(r.data)}, ${plurale(r.secondi, 'secondo', 'secondi')} per guardare`));
  const NOTA_FINALE = 'Un solo confronto non è una misura scientifica. Le parole erano diverse ma dello stesso tipo, con lo stesso tempo massimo. Contano anche la fortuna, la stanchezza, l’abitudine a questo tipo di prova e il tempo passato.';
  function confrontoFinale(ora) {
    const p = S.prova, f = S.finale, d = p ? (ora || f.primo).giuste - p.giuste : 0;
    return [h('p.guida', {}, !p ? 'La prova iniziale l’hai saltata, quindi qui vedi solo le prove finali.' : d > 0 ? `${plurale(d, 'parola', 'parole')} in più della prova iniziale.` : d === 0 ? 'Come nella prova iniziale.' : 'Meno parole della prova iniziale. Capita: un solo giro dice poco.'),
      h('div.confronto', {}, p && rigaFinale('Prova iniziale', p, 'barra-prima'), ora && rigaFinale('Questa volta', ora, 'barra-dopo'),
        rigaFinale('Prima prova finale', f.primo, 'barra-dopo'), rigaFinale('La migliore', f.migliore, 'barra-dopo')),
      p && h('p.nota', {}, NOTA_FINALE)];
  }
  function finale() {
    const box = cornice('Prova finale', 'blu', { titolo: 'Prova finale' });
    if (!S.finale && !finaleAperta()) return mostra(box, 'La prova finale è ancora chiusa', h('p.guida', {}, `Si apre quando hai completato tutte le lezioni. Ne hai fatte ${fatte()} su ${Dati.PRONTE.length}.`), azioni(primo('Torna al percorso', () => vai('percorso'))));
    const via = () => {
      const n = S.visteFinale || 0, lista = L.FINALE[n % L.FINALE.length]; S.visteFinale = n + 1; salva();
      giroParole(box, lista, { titolo: 'Guarda queste parole', testo: 'Usa la tecnica che vuoi. Non scriverle.' }, (r, v) => {
        const prima = S.finale;
        S.finale = { primo: prima ? prima.primo : v, migliore: prima && prima.migliore.giuste >= v.giuste ? prima.migliore : v };
        const p = premia(prima ? quota(r, 20) : quota(r, 100));
        G.esitoParole(box, { titolo: 'Prova finale: fatta', lista, r, extra: [confrontoFinale(v), premio(p)], avanti: azioni(primo('Torna al percorso', () => vai('percorso'))) });
      });
    };
    const intro = () => mostra(box, 'Dodici parole nuove', h('p.guida', {}, 'Come la prima prova, ma ora hai dieci tecniche. Scegli tu quale usare.'),
      h('ol.elenco', {}, h('li', {}, S.senzaTempo ? 'Guardi 12 parole, con calma.' : 'Guardi 12 parole, per 2 minuti al massimo.'), h('li', {}, 'Fai due piccoli calcoli.'), h('li', {}, 'Scrivi le parole che ricordi, in qualsiasi ordine.')),
      azioni(primo('Mostrami le parole', via)));
    if (!S.finale) return intro();
    mostra(box, 'Prima e dopo il corso', confrontoFinale(), azioni(primo('Rifai la prova', intro), secondo('Torna al percorso', () => vai('percorso'))));
  }

  // ---- parole: guarda, calcola, scrivi, risultato
  function giroParole(box, lista, testi, fatto) {
    G.studia(box, { titolo: testi.titolo, testo: testi.testo, parole: lista, secondi: secondi(TEMPO_PAROLE), fine: sec =>
      G.pausa(box, () => G.raccogli(box, { titolo: 'Quali parole ricordi?', testo: testi.scrivi || 'Scrivile tutte, una alla volta. Accenti e maiuscole non contano, e un piccolo errore va bene.', fine: date => {
        const r = Risposte.confronta(date, lista);
        fatto(r, { giuste: r.giuste, totale: r.totale, ordine: r.ordine, secondi: sec, data: Dati.oggi() });
      } })) });
  }

  function prova() {
    const box = cornice('Prova iniziale', 'blu', { titolo: 'Prova iniziale' });
    if (S.prova) {
      mostra(box, 'La tua prova iniziale', UI.voto(S.prova.giuste, S.prova.totale),
        h('p.guida', {}, `Fatta il ${dataBella(S.prova.data)}. Resta salvata: alla fine del corso la confronterai con una lista nuova.`), azioni(primo('Torna al percorso', () => vai('percorso'))));
      return;
    }
    mostra(box, 'Dodici parole, a modo tuo', h('p.guida', {}, 'Non importa quante ne ricordi, serve solo a vedere da dove parti.'),
      h('ol.elenco', {}, h('li', {}, S.senzaTempo ? 'Guardi 12 parole, con calma.' : 'Guardi 12 parole, per 2 minuti al massimo.'), h('li', {}, 'Fai due piccoli calcoli.'), h('li', {}, 'Scrivi le parole che ricordi, in qualsiasi ordine.')),
      azioni(primo('Mostrami le parole', () => {
        const lista = L.PROVA[S.visteProva % 2]; S.visteProva++; salva();
        giroParole(box, lista, { titolo: 'Guarda queste parole', testo: 'Ricordale come faresti di solito. Non scriverle.' }, (r, salvare) => {
          S.prova = salvare; const p = premia(quota(r, 100));
          G.esitoParole(box, { titolo: 'Ecco il tuo punto di partenza', lista, r, nota: 'Non è un voto. Senza una tecnica è normale dimenticarne molte.', extra: premio(p), avanti: azioni(primo('Vai alla prima lezione', () => vai('lezione-link'))) });
        });
      })));
  }

  // ---- lezioni
  const colore = id => ({ link: 'rosso', chunking: 'verde', palazzo: 'arancio', richiamo: 'prugna', dilazionata: 'viola', fonetico: 'petrolio', pioli: 'oliva', elaborazione: 'mare', alternata: 'marrone', acronimi: 'ardesia' })[id];
  function passoFatto(id, n) { const t = S.tecniche[id]; if (t.passo === n) t.passo = n + 1; }
  const continua = (id, testo = 'Avanti') => primo(testo, () => vai('lezione-' + id));

  function lezione(id, parte) {
    const t = S.tecniche[id], x = L.tecnica(id);
    const parti = { teoria: 1, guidato: 2, gioco: 3, confronto: 4, usala: 5 };
    if (parte && parti[parte] !== undefined && t.passo > parti[parte]) return passi[parti[parte]](id, cornice(x.nome, colore(id), { titolo: x.nome }), true);
    if (t.completata) return riepilogo(id);
    passi[t.passo](id, cornice(x.nome, colore(id), { titolo: x.nome, passo: t.passo }), false);
  }

  function riepilogo(id) {
    const t = S.tecniche[id], x = L.tecnica(id), box = cornice(x.nome, colore(id), { titolo: x.nome });
    const voce = (ok, testo) => h('li', { class: ok ? 'si' : 'no' }, h('span.segno', { 'aria-hidden': 'true' }, ok ? '★' : '☆'), testo, h('span.solo-voce', {}, ok ? ': presa' : ': da prendere'));
    mostra(box, x.nome, UI.spiegaDisegno(id), h('p.guida', {}, x.breve), segniStelle(contaStelle(t), true),
      h('ul.corrette.larga', {}, voce(t.stelle.teoria, 'Teoria capita'), voce(t.stelle.gioco, 'Almeno 7 su 10 al livello 3 del gioco'), voce(t.stelle.ripasso, 'Un ripasso riuscito, almeno una settimana dopo la lezione')),
      t.record && h('p.guida', {}, `Il tuo record al livello 3: ${t.record.giuste} su ${t.record.totale}.`),
      azioni(primo('Gioca ancora', () => vai(`lezione-${id}-gioco`)), secondo('Usala di nuovo oggi', () => vai(`lezione-${id}-usala`))),
      h('p.collegamenti', {}, h('a', { href: `#lezione-${id}-teoria` }, 'Rileggi come si fa'), h('a', { href: `#lezione-${id}-guidato` }, 'Rifai l’esercizio guidato'), h('a', { href: `#lezione-${id}-confronto` }, t.sfida ? 'Rivedi il prima e dopo' : 'Rivedi il risultato')));
  }

  const passi = [
    // 1. cos'è: spiegazione, poi chi vuole fa la sfida per avere un prima e dopo
    (id, box) => {
      const d = L[id].sfida, x = L[id].inizio, t = S.tecniche[id], C = Corsi[id];
      const sfida = () => mostra(box, d.titolo, h('p.guida', {}, d.testo), h('p.guida', {}, 'Qualsiasi risultato va bene, anche zero.'), azioni(primo('Sono pronto', () => {
        if (C) {
          const giro = t.visteSfida++; salva();
          C.sfida(box, giro, secondi, (r, sec, mostraEsito) => {
            t.sfida = { giuste: r.giuste, totale: r.totale, ordine: r.ordine || 0, secondi: sec, data: Dati.oggi() }; passoFatto(id, 0);
            const p = premia(quota(r, 100));
            mostraEsito({ titolo: 'La tua prova', nota: 'Tieni a mente questo risultato: tra poco ci riprovi con la tecnica.', extra: premio(p), avanti: azioni(continua(id, 'Ora spiegami la tecnica')) });
          });
        } else if (id === 'link') {
          const lista = L.LINK_SFIDA[t.visteSfida % 2]; t.visteSfida++; salva();
          giroParole(box, lista, { titolo: 'Guarda queste dieci parole', testo: 'Ricordale come faresti di solito.' }, (r, salvare) => {
            t.sfida = salvare; passoFatto(id, 0); const p = premia(quota(r, 100));
            G.esitoParole(box, { titolo: 'La tua prova', lista, r, nota: 'Tieni a mente questo risultato: tra poco ci riprovi con la tecnica.', extra: premio(p), avanti: azioni(continua(id, 'Ora spiegami la tecnica')) });
          });
        } else {
          const numero = G.numeroNuovo(12);
          G.guardaNumero(box, { titolo: 'Guarda il numero', testo: 'Ricordalo come faresti di solito. Non scriverlo.', numero, secondi: secondi(TEMPO_NUMERO), fine: sec =>
            G.scriviNumero(box, { titolo: 'Che numero era?', n: 12, fine: scritto => {
              const r = Risposte.numero(scritto, numero);
              t.sfida = { giuste: r.giuste, totale: 12, ordine: 0, secondi: sec, data: Dati.oggi() }; passoFatto(id, 0); const p = premia(quota(r, 100));
              G.esitoNumero(box, { titolo: 'La tua prova', numero, r, nota: 'Dodici cifre tutte insieme sono tante per chiunque. Adesso vediamo come farle diventare poche.', extra: premio(p), avanti: azioni(continua(id, 'Ora spiegami la tecnica')) });
            } }) });
        }
      }), secondo('Torna alla spiegazione', () => vai('lezione-' + id))));
      mostra(box, x.titolo, UI.spiegaDisegno(id), h('p.guida', {}, x.cosa), h('p.guida', {}, h('strong', {}, 'A cosa ti serve. '), x.quando),
        azioni(primo('Fammi vedere come si fa', () => { passoFatto(id, 0); salva(); vai('lezione-' + id); })),
        h('details', {}, h('summary', {}, 'Vuoi vedere quanto migliori?'), h('p', {}, 'Fai una prova adesso, a modo tuo. Dopo il gioco confronti i due risultati. Puoi anche lasciar perdere, la lezione è la stessa.'), azioni(secondo('Faccio prima la prova', sfida))));
    },
    // 2. teoria
    (id, box, ripeti) => {
      const d = L[id].teoria, x = L.tecnica(id), t = S.tecniche[id];
      const esempio = Corsi[id] ? Corsi[id].esempio(d) : id === 'link'
        ? h('figure.scena', {}, h('div.fila', {}, d.esempio.map(([p, e], i) => [i > 0 && disegno('<svg class="filetto" viewBox="0 0 90 40" aria-hidden="true"><path d="M2 20C18 2 28 4 34 18S52 42 46 22 62 0 88 20"/></svg>'), h('div', {}, UI.figura(e), h('span', {}, p))])), h('figcaption', {}, d.didascalia))
        : h('figure.scena', {}, h('p.numero', {}, '393275140826'), h('p.freccia', { 'aria-hidden': 'true' }, '↓'), h('div.blocchi.fermi', {}, ['393', '275', '140', '826'].map(b => h('div.blocco', {}, h('span', {}, b)))), h('figcaption', {}, 'Le cifre sono sempre quelle, ma adesso i pezzi da tenere a mente sono 4 invece di 12.'));
      mostra(box, d.titolo, h('ol.regole', {}, d.punti.map(([a, b]) => h('li', {}, h('strong', {}, a), ' ', b))), esempio,
        h('section.esempio', {}, h('h2', {}, 'Esempio, passo per passo'), h('p.guida', {}, L[id].passo.caso), h('ol.regole', {}, L[id].passo.mosse.map(m => h('li', {}, m)))),
        azioni(primo(ripeti ? 'Rifai la domanda' : 'Ho capito, fammi una domanda', () => G.scelta(box, { titolo: d.domanda.testo, opzioni: d.domanda.opzioni, fine: () => {
          if (!t.stelle.teoria) t.stelle.teoria = Dati.oggi();
          const nuovo = t.passo === 1; passoFatto(id, 1); const p = nuovo ? premia(50) : 0; salva();
          if (ripeti) return vai('lezione-' + id);
          mostra(box, 'Prima stella!', h('p.stella-grande', { 'aria-hidden': 'true' }, '★'), h('p.guida', {}, 'Hai capito come funziona. Adesso proviamo insieme.'), premio(p), azioni(continua(id, 'Proviamo insieme')));
        } }))),
        h('details', {}, h('summary', {}, 'Funziona davvero? Cosa dicono gli studi'),
          h('p', {}, h('strong', {}, `Efficacia: ${x.stima}% (stima).`), ' È una nostra opinione per confrontare le tecniche tra loro, non il risultato di uno studio.'),
          d.studi.map(s => h('p', {}, s)), h('ul', {}, d.fonti.map(fonte))));
    },
    // 3. guidato
    (id, box, ripeti) => {
      const t = S.tecniche[id];
      const finito = (titolo, testo, extra) => {
        const nuovo = t.passo === 2; passoFatto(id, 2); const p = nuovo ? premia(50) : 0; salva();
        mostra(box, titolo, h('p.guida', {}, testo), extra, nuovo && premio(p), azioni(ripeti ? primo('Fatto', () => vai('lezione-' + id)) : continua(id, 'Ora gioca da solo')));
      };
      if (Corsi[id]) {
        Corsi[id].guidato(box, { t, salva, finito });
      } else if (id === 'link') {
        const d = L.link.guidato, P = d.lista;
        const scegli = i => {
          const s = d.scelte[i];
          G.scelta(box, { titolo: s.testo, prima: G.coppia(P[i], P[i + 1]), opzioni: s.opzioni, fine: () => i ? scrivi(0) : scegli(1) });
        };
        const scrivi = i => {
          const campo = h('textarea', { id: 'frase', rows: '3', maxlength: '200', value: t.frasi[i] || '' }), esito = h('p.esito', { role: 'status' });
          mostra(box, i ? 'Ancora tu' : 'Adesso inventala tu', h('p.guida', {}, `Unisci «${P[i + 2][0]}» e «${P[i + 3][0]}». Scrivi una frase corta: chi fa che cosa?`), G.coppia(P[i + 2], P[i + 3]),
            h('label', { for: 'frase' }, 'La tua scena'), campo, esito,
            azioni(primo('Avanti', () => {
              if (!campo.value.trim()) { esito.textContent = 'Scrivi anche solo tre parole. Se non ti viene niente, premi «Dammi un’idea».'; campo.focus(); return; }
              while (t.frasi.length < i) t.frasi.push('');
              t.frasi[i] = campo.value.trim().slice(0, 200); salva(); i < 2 ? scrivi(i + 1) : ripercorri();
            }), secondo('Dammi un’idea', () => { campo.value = d.idee[i]; esito.textContent = 'Puoi tenerla così o cambiarla.'; campo.focus(); })));
        };
        const scene = () => ['Il pesce pedala e schizza acqua.', 'La bicicletta ha due orologi al posto delle ruote.', ...t.frasi];
        const ripercorri = () => mostra(box, 'Riguarda la tua storia', h('p.guida', {}, 'Leggila una volta, lentamente, e guarda ogni scena. Poi la rifai senza leggere.'),
          h('ol.regole', {}, scene().map((s, i) => h('li', {}, h('strong', {}, `${P[i][0]} → ${P[i + 1][0]}. `), s))), azioni(primo('Provo senza leggere', ricorda)));
        const ricorda = () => G.ordina(box, { titolo: 'Segui il filo', parole: P, fine: r => finito(r.giuste === 6 ? 'La catena tiene!' : 'Manca qualche anello',
          r.giuste === 6 ? 'Hai ricordato sei parole in ordine senza ripeterle nemmeno una volta. È merito della storia.' : `${r.giuste} su 6 al primo colpo. Nel punto in cui hai esitato la scena era troppo normale. Rifalla più strana.`) });
        scegli(0);
      } else {
        const d = L.chunking.guidato;
        const significato = (i, b) => {
          if (i === d.significati.length) return G.scriviNumero(box, { titolo: 'Ora scrivilo tutto', testo: 'Tre date in fila. Pensa a una alla volta. Se una cifra manca, scrivi ?.', n: 12, aiuto: 'Unità d’Italia, scelta della Repubblica, Colombo in America.', fine: s => {
            const r = Risposte.numero(s, d.numero);
            G.esitoNumero(box, { titolo: r.giuste === 12 ? 'Dodici cifre, tutte giuste' : 'Quasi tutto', numero: d.numero, r, blocchi: ['1861', '1946', '1492'], avanti: azioni(primo('Prova con la spesa', () => G.gruppi(box, { nomi: d.gruppi, cose: d.spesa, fine: () => finito('Da nove a tre', 'Al supermercato pensi «frutta, colazione, bagno». Ogni gruppo ti riporta le sue tre cose.') }))) });
          } });
          const s = d.significati[i];
          G.scelta(box, { titolo: s.testo, testo: 'Un blocco che ti dice qualcosa si ricorda più facilmente.', prima: h('div.blocchi.fermi', {}, ['1861', '1946', '1492'].map((x, k) => h(k === i ? 'div.blocco.attivo' : 'div.blocco', {}, h('span', {}, x)))), opzioni: s.opzioni, fine: () => significato(i + 1) });
        };
        G.blocchi(box, { titolo: 'Dividi il numero', testo: 'Tocca la cifra dove vuoi che cominci un blocco nuovo. Fai blocchi da 2, 3 o 4 cifre. Tocca di nuovo per riunire.', numero: d.numero, secondi: 0, obbligo: true, bottone: 'Vanno bene così', fine: b => {
          const date = b.join() === '1861,1946,1492';
          mostra(box, date ? 'Hai visto le date!' : 'Buoni blocchi. Ce ne sono di ancora migliori', h('p.guida', {}, date ? 'Tre blocchi da quattro cifre, e ognuno è un anno.' : `Hai scelto ${b.join(' · ')}: comodi da leggere. Ma guarda cosa succede con blocchi da quattro.`),
            h('div.blocchi.fermi', {}, ['1861', '1946', '1492'].map(x => h('div.blocco', {}, h('span', {}, x)))), azioni(primo('Che cosa sono?', () => significato(0))));
        } });
      }
    },
    // 4. gioco
    (id, box, ripeti) => {
      const t = S.tecniche[id];
      const C = Corsi[id];
      const nomi = C ? C.livelli : id === 'link' ? ['Cinque parole con le figure', 'Otto parole con le figure', 'Dieci parole, senza figure'] : ['Sei cifre', 'Nove cifre', 'Dodici cifre'];
      const gioca = n => {
        const giro = t.visteGioco++; salva();
        const punti = r => premia(quota(r, ripeti || n < t.livello || t.passo > 3 ? 20 : 100));
        const dopo = (r, p) => {
          const buono = r.giuste / r.totale >= 0.6, altra = secondo(C ? C.riprova : id === 'link' ? 'Riprova con altre parole' : 'Riprova con un altro numero', () => gioca(n));
          return { extra: premio(p), avanti: azioni(n < 2 ? primo(`Vai al livello ${n + 2}`, () => gioca(n + 1)) : ripeti ? primo('Ho finito', () => vai('lezione-' + id)) : continua(id, t.sfida ? 'Guarda il prima e dopo' : 'Guarda il risultato'), (!buono || (n === 2 && ripeti)) && altra) };
        };
        const chiudi = (r, sec) => { // aggiorna livello, record e stella; i punti si danno una volta
          if (n === 2) {
            const v = { giuste: r.giuste, totale: r.totale, ordine: r.ordine || 0, secondi: sec || 0, data: Dati.oggi() };
            if (!t.gioco) t.gioco = v;
            if (!t.record || v.giuste > t.record.giuste) t.record = v;
            if (r.giuste / r.totale >= 0.7 && !t.stelle.gioco) { t.stelle.gioco = Dati.oggi(); r.stella = true; }
          }
          const p = punti(r);
          if (!ripeti) { if (n < 2) t.livello = Math.max(t.livello, n + 1); else passoFatto(id, 3); }
          salva(); return p;
        };
        const nota3 = r => r.stella ? '★ Hai preso la stella del gioco!' : t.stelle.gioco ? null : 'Per la stella del gioco servono 7 risposte su 10. Puoi rigiocare quando vuoi, anche più avanti.';
        if (C) {
          C.gioco(box, n, giro, secondi, (r, sec, mostraEsito) => {
            const d = dopo(r, chiudi(r, sec));
            mostraEsito({ titolo: `Livello ${n + 1} finito`, nota: n === 2 ? nota3(r) : null, ...d });
          }, t);
        } else if (id === 'link' && n < 2) {
          const parole = L.LINK_GIOCO[n][giro % 3];
          G.storia(box, { parole, fine: () => G.ordina(box, { titolo: `Livello ${n + 1}: rimetti in ordine`, parole, fine: r => {
            const d = dopo(r, chiudi(r));
            mostra(box, r.giuste === r.totale ? 'Catena perfetta' : 'Livello finito', h('p.voto', {}, h('strong', {}, String(r.giuste)), ` su ${r.totale} al primo colpo`),
              h('p.guida', {}, r.giuste === r.totale ? 'Nessun anello rotto. Il prossimo passo è un po’ più lungo.' : 'Dove hai esitato la scena era troppo normale. Ripetere non basta, cambiala con una più strana.'), d.extra, d.avanti);
          } }) });
        } else if (id === 'link') {
          const lista = L.LINK_GIOCO[2][giro % 3];
          giroParole(box, lista, { titolo: 'Livello 3: crea la tua storia', testo: 'Adesso le figure le fai tu. Unisci la prima alla seconda, la seconda alla terza, e così via.', scrivi: 'Parti dalla prima scena e segui il filo. Accenti e maiuscole non contano.' }, (r, v) => {
            const p = chiudi(r, v.secondi), d = dopo(r, p);
            G.esitoParole(box, { titolo: 'Livello 3 finito', lista, r, catena: true, nota: `Nell’ordine della storia: ${r.ordine}. ${nota3(r) || ''}`, ...d });
          });
        } else {
          const cifre = [6, 9, 12][n], numero = G.numeroNuovo(cifre);
          G.blocchi(box, { titolo: `Livello ${n + 1}: ${cifre} cifre`, testo: 'Tocca una cifra per cominciare lì un blocco nuovo. Poi dai un senso a ogni blocco e ripeti con il ritmo.', numero, secondi: secondi(TEMPO_NUMERO), fine: (b, sec) =>
            G.scriviNumero(box, { titolo: 'Che numero era?', testo: `Un blocco alla volta. Se una cifra manca, scrivi ?.`, n: cifre, fine: s => {
              const r = Risposte.numero(s, numero), d = dopo(r, chiudi(r, sec));
              G.esitoNumero(box, { titolo: r.giuste === r.totale ? 'Tutto giusto' : `Livello ${n + 1} finito`, numero, r, blocchi: b, nota: n === 2 ? nota3(r) : null, ...d });
            } }) });
        }
      };
      if (ripeti) {
        mostra(box, 'A che livello giochi?', h('p.guida', {}, 'Ogni volta cambiano. Rigiocare vale fino a 20 punti.'), h('div.scelte', {}, nomi.map((n, i) => h('button.opzione', { type: 'button', onclick: () => gioca(i) }, h('strong', {}, `Livello ${i + 1}. `), n))));
      } else {
        const n = t.livello;
        mostra(box, n ? `Riprendi dal livello ${n + 1}` : C ? C.titoloGioco : id === 'link' ? 'Costruisci la storia' : 'Numeri sempre più lunghi', h('p.guida', {}, `Tre livelli, sempre più difficili. ${t.sfida ? 'L’ultimo è come la prova di prima, così poi li confronti.' : 'Se il primo è facile, vai avanti.'}${C ? ' ' + C.testoGioco : ''}`),
          h('ol.regole', {}, nomi.map((x, i) => h('li', { class: i < n ? 'passata' : null }, x, i < n && ' ✓'))), azioni(primo(`Gioca il livello ${n + 1}`, () => gioca(n))));
      }
    },
    // 5. confronto
    (id, box, ripeti) => {
      const t = S.tecniche[id], a = t.sfida, b = t.gioco, C = Corsi[id], cosa = C ? C.cosa : id === 'link' ? 'parole' : 'cifre';
      const fatto = () => { if (!ripeti) { passoFatto(id, 4); premia(20); } vai('lezione-' + id); };
      if (!b) return mostra(box, 'Il risultato non c’è', h('p.guida', {}, 'Non è un problema, puoi andare avanti.'), azioni(primo('Avanti', fatto)));
      const riga = (nome, r, classe) => h('div.riga-confronto', {}, h('span', {}, nome), h('div.pista', { 'aria-hidden': 'true' }, h('div.' + classe, { style: `width:${Math.max(3, 100 * r.giuste / r.totale)}%` })), h('strong', {}, `${r.giuste} su ${r.totale}`), h('span.piccolo', {}, `${plurale(r.secondi, 'secondo', 'secondi')} ${C ? C.tempo : 'per guardare'}` + (['link', 'palazzo', 'acronimi'].includes(id) ? `, ${r.ordine} in ordine` : '')));
      if (!a) return mostra(box, 'Il tuo risultato', h('div.confronto', {}, riga('Con la tecnica', b, 'barra-dopo')), h('p.guida', {}, 'Le prime volte ci vuole un po’. Se rigiochi con altre liste diventa più veloce.'), azioni(primo(ripeti ? 'Torna alla lezione' : 'Usala oggi', fatto)));
      const d = b.giuste - a.giuste;
      mostra(box, d > 0 ? `${d} ${cosa} in più` : d === 0 ? 'Come prima, per ora' : 'Questa volta meno di prima',
        h('div.confronto', {}, riga('Prima, a modo tuo', a, 'barra-prima'), riga('Dopo, con la tecnica', b, 'barra-dopo')),
        h('p.guida', {}, C ? (d > 0 ? C.meglio : C.uguale) : d > 0 ? 'Bel passo avanti. Con un po’ di pratica le immagini arrivano più in fretta.' : id === 'link' ? 'Capita spesso all’inizio: inventare scene chiede attenzione. Dopo qualche lista diventa più veloce.' : 'Capita spesso all’inizio: cercare un senso ai blocchi chiede attenzione. Dopo qualche numero diventa più veloce.'),
        h('p.nota', {}, `Un solo confronto non è una misura scientifica. ${C ? C.diverso : id === 'link' ? 'Le parole erano diverse ma dello stesso tipo' : 'I numeri erano diversi ma fatti con le stesse regole'}; contano però anche la fortuna, la stanchezza e il fatto che la seconda volta hai già fatto un po’ di pratica.`),
        azioni(primo(ripeti ? 'Torna alla lezione' : 'Usala oggi', fatto)));
    },
    // 6. usala oggi
    (id, box, ripeti) => {
      const d = L[id].usala, t = S.tecniche[id];
      const finito = () => {
        if (ripeti) { salva(); return vai('lezione-' + id); }
        t.passo = 6; t.completata = Dati.oggi(); Dati.aggiungiCarte(S, id); const p = premia(50);
        const altra = Dati.PRONTE.find(k => !S.tecniche[k].completata);
        mostra(box, 'Lezione finita', UI.spiegaDisegno(id), segniStelle(contaStelle(t), true), premio(p),
          h('p.guida', {}, `Hai finito ${L.tecnica(id).nome}. Domani troverai le prime carte nel ripasso: bastano due minuti, e servono a non dimenticare.`),
          h('p.piccolo', {}, 'La terza stella arriva con un ripasso riuscito, almeno una settimana dopo.'),
          azioni(primo('Torna al percorso', () => vai('percorso')), altra && secondo(`Inizia ${L.tecnica(altra).nome}`, () => vai('lezione-' + altra))));
      };
      if (Corsi[id]) return Corsi[id].usala(box, { t, salva, finito, carta: si => {
        const carta = L.CARTE[`${id}-mia`] ? `${id}-mia` : `${id}-mie`;
        S.ripasso = S.ripasso.filter(c => c.id !== carta); if (si) S.ripasso.push(Dati.cartaNuova(carta));
      } });
      if (id === 'chunking') return mostra(box, d.titolo, h('p.guida', {}, d.testo), h('ul.elenco', {}, d.idee.map(i => h('li', {}, i))),
        h('p.nota', {}, 'Non scrivere qui PIN, password o numeri di carte: tienili per te.'), azioni(primo('L’ho fatto', finito), secondo('Lo faccio più tardi', finito)));
      const lista = () => G.raccogli(box, { titolo: 'Scrivi la tua lista', testo: 'Da 3 a 10 cose, nell’ordine in cui ti servono. Non scrivere cose private: chi usa questo computer può leggerle.', spazi: false, minimo: 3, massimo: 10, iniziali: t.miaLista, bottone: 'Crea la storia', fine: voci =>
        G.storia(box, { parole: voci.map((v, i) => [v, String(i + 1)]), fine: () => mostra(box, 'Vuoi che te la richieda?', h('p.guida', {}, 'Se è una lista che ti serve anche nei prossimi giorni, la metto nel ripasso.'),
          h('ol.elenco', {}, voci.map(v => h('li', {}, v))),
          azioni(primo('Sì, chiedimela domani', () => { t.miaLista = voci; S.ripasso = S.ripasso.filter(c => c.id !== 'link-mia'); S.ripasso.push(Dati.cartaNuova('link-mia')); finito(); }),
            secondo('No, mi serve solo oggi', () => { t.miaLista = []; S.ripasso = S.ripasso.filter(c => c.id !== 'link-mia'); finito(); }))) }) });
      mostra(box, d.titolo, h('p.guida', {}, d.testo), azioni(primo('Scrivo la mia lista', lista), secondo('La faccio a mente', finito)));
    }
  ];

  // ---- ripasso
  function ripasso() {
    const da = Dati.daFare(S).map(c => c.id);
    if (!da.length) {
      const box = cornice('Ripasso', 'viola'), d = Dati.prossimaData(S);
      if (!d) return mostra(box, 'Il ripasso si riempie da solo', h('p.guida', {}, 'Quando finisci una lezione, le cose importanti arrivano qui. Le rivedi dopo 1 giorno, poi dopo 3, 7, 16 e 35.'), azioni(primo('Vai al percorso', () => vai('percorso'))));
      return mostra(box, 'Oggi niente ripasso', h('p.guida', {}, `Il prossimo è ${fraGiorni(d)}, il ${dataBella(d)}. L’attesa c’è apposta, perché se fai un po’ di fatica a ricordare poi ricordi meglio.`), calendario(), azioni(primo('Vai al percorso', () => vai('percorso'))));
    }
    const box = cornice('Ripasso', 'viola', { titolo: 'Ripasso del giorno' }), esiti = [];
    let punti = 0, stelle = 0;
    const carta = i => {
      if (i === da.length) return fine();
      const id = da[i], c = L.CARTE[id], sopra = `Carta ${i + 1} di ${da.length}.`;
      const segna = esito => {
        const v = Dati.valuta(S, id, esito); if (!v) return null;
        punti += premia(esito === 'bene' ? 20 : esito === 'aiuto' ? 10 : 2); if (v.stella) stelle++;
        esiti.push([c.domanda, esito, v.giorni]); return v;
      };
      const poi = (v, bene) => ({ extra: h('p.spiega', {}, bene ? `Te lo richiedo tra ${plurale(v.giorni, 'giorno', 'giorni')}.` : 'Nessun problema: te lo richiedo domani, e la distanza ricomincia a crescere.'), avanti: azioni(primo(i + 1 < da.length ? 'Prossima carta' : 'Finisci', () => carta(i + 1))) });
      if (c.tipo === 'scelta') return G.scelta(box, { titolo: c.domanda, testo: sopra, opzioni: c.opzioni, bottone: i + 1 < da.length ? 'Prossima carta' : 'Finisci', fine: ok => { segna(ok ? 'bene' : 'male'); carta(i + 1); } });
      if (c.tipo === 'numero') return G.scriviNumero(box, { titolo: c.domanda, testo: `${sopra} Prova prima senza aiuto. Se una cifra manca, scrivi ?.`, n: c.numero.length, aiuto: c.aiuto, fine: (s, aiuto) => {
        const r = Risposte.numero(s, c.numero), ok = r.giuste >= Math.ceil(0.8 * c.numero.length), v = segna(!ok ? 'male' : aiuto ? 'aiuto' : 'bene');
        G.esitoNumero(box, { titolo: ok ? 'Lo ricordi' : 'Da ripassare', numero: c.numero, blocchi: c.blocchi, r, ...poi(v, ok) });
      } });
      if (c.tipo === 'parola') return Corsi.cartaParola(box, { carta: c, sopra, fine: (ok, aiuto, mostraEsito) => mostraEsito(poi(segna(!ok ? 'male' : aiuto ? 'aiuto' : 'bene'), ok)) });
      if (c.tipo === 'coppie') return Corsi.cartaCoppie(box, { titolo: c.domanda, sopra, coppie: S.tecniche[c.tecnica].coppie, fine: ok => { const v = segna(ok ? 'bene' : 'male'), x = poi(v, ok); mostra(box, ok ? 'Le ricordi' : 'Da ripassare', x.extra, x.avanti); } });
      const mia = c.tipo === 'mia', lista = mia ? S.tecniche[c.tecnica].miaLista : c.parole;
      G.raccogli(box, { titolo: c.domanda, testo: `${sopra} ${c.tecnica === 'acronimi' ? 'Ripensa alla parola o alla frase.' : 'Ripensa alle scene, una dopo l’altra.'}`, spazi: !mia, aiuto: mia ? 'Le iniziali: ' + lista.map(p => p[0].toUpperCase()).join(', ') + '.' : c.aiuto, bottone: 'Controlla', fine: (date, aiuto) => {
        const r = Risposte.confronta(date, lista), ok = r.giuste / r.totale >= 0.8, v = segna(!ok ? 'male' : aiuto ? 'aiuto' : 'bene');
        G.esitoParole(box, { titolo: !ok ? 'Da ripassare' : c.tecnica === 'link' ? 'La storia tiene' : 'Lo ricordi', lista, r, ...poi(v, ok) });
      } });
    };
    const fine = () => {
      const buone = esiti.filter(e => e[1] !== 'male').length;
      mostra(box, 'Ripasso finito', UI.voto(buone, esiti.length), premio(punti),
        stelle > 0 && h('p.guida', {}, `★ ${stelle === 1 ? 'Hai preso la stella' : `Hai preso ${stelle} stelle`} del ripasso: dopo una settimana te ne ricordi ancora.`),
        h('ul.date', {}, esiti.map(([d, e, g]) => h('li', {}, h('span', {}, d), h('strong', {}, e === 'male' ? 'domani' : `tra ${plurale(g, 'giorno', 'giorni')}`)))), azioni(primo('Torna al percorso', () => vai('percorso'))));
    };
    carta(0);
  }
  const calendario = () => h('ul.date', {}, [...S.ripasso].sort((a, b) => a.prossimo < b.prossimo ? -1 : 1).map(c => h('li', {}, h('span', {}, L.CARTE[c.id].domanda), h('strong', {}, fraGiorni(c.prossimo)))));

  // ---- altro
  const fonte = k => h('li', {}, h('a', { href: L.FONTI[k].url, target: '_blank', rel: 'noopener noreferrer' }, L.FONTI[k].testo, h('span.solo-voce', {}, ' (si apre in un’altra scheda, serve internet)')));

  function scarica() {
    S.ultimaCopia = Dati.oggi(); S.copiaRimandata = null; salva();
    const url = URL.createObjectURL(new Blob([Dati.testoCopia(S)], { type: 'application/json' }));
    const a = h('a', { href: url, download: `tecniche-di-memoria-${Dati.oggi()}.json` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function altro(messaggio) {
    const box = cornice('Altro', 'blu'), esito = h('p.esito', { role: 'status' }, messaggio || '');
    const scegli = h('input', { type: 'file', id: 'file-copia', accept: '.json,application/json' });
    scegli.addEventListener('change', async () => {
      const f = scegli.files[0]; if (!f) return;
      let letta;
      if (f.size > 2e6) letta = { errore: 'Questo file è troppo grande per essere una copia del corso. I tuoi progressi non sono cambiati.' };
      else try { letta = Dati.leggiCopia(await f.text()); } catch { letta = { errore: 'Non riesco a leggere questo file. I tuoi progressi non sono cambiati.' }; }
      scegli.value = '';
      if (letta.errore) { esito.className = 'esito male'; esito.textContent = letta.errore; return; }
      const riga = (n, s) => h('li', {}, h('span', {}, n), h('strong', {}, `${s.punti} punti, ${plurale(Dati.PRONTE.reduce((x, k) => x + contaStelle(s.tecniche[k]), 0), 'stella', 'stelle')}`));
      mostra(box, 'Vuoi usare questa copia?', h('p.guida', {}, `La copia${letta.esportato ? ` del ${dataBella(letta.esportato)}` : ''} prenderà il posto dei progressi di adesso.`),
        h('ul.date', {}, riga('Adesso', S), riga('Nella copia', letta.dati)),
        azioni(primo('Sì, usa la copia', () => { S = letta.dati; const ok = Dati.salva(S); altro(ok ? '✓ Copia ricaricata.' : 'La copia è aperta, ma non riesco a salvarla in questo browser.'); }), secondo('No, lascia tutto com’è', () => altro('Non è cambiato niente.'))));
    });
    const online = !!window.ContoLab && ContoLab.dentro();
    mostra(box, 'Altro', window.ContoLab ? ContoLab.riquadro() : null, h('section.riquadro', {}, h('h2', {}, 'Copia di sicurezza'),
      h('p', {}, (online ? 'I progressi sono in questo browser e nel tuo account.' : 'I progressi stanno solo in questo browser.') + ' La copia è un file da tenere dove vuoi: ogni 7 giorni ti ricordo di scaricarla.'),
      h('p.piccolo', {}, S.ultimaCopia ? `Ultima copia: ${dataBella(S.ultimaCopia)}.` : 'Non hai ancora scaricato una copia.'),
      azioni(primo('Scarica la copia', () => { scarica(); altro('✓ Copia pronta. La trovi nella cartella dei file scaricati.'); })),
      h('div.carica', {}, h('label', { for: 'file-copia' }, 'Ricarica una copia'), scegli), esito),
      h('section.riquadro', {}, h('h2', {}, 'Tempo'), h('label.spunta', { for: 'senza-tempo' }, h('input', { type: 'checkbox', id: 'senza-tempo', checked: S.senzaTempo, onchange: e => { S.senzaTempo = e.target.checked; salva(); } }), 'Senza limite di tempo negli esercizi')),
      h('details', {}, h('summary', {}, 'Come funzionano punti, stelle e giorni'), h('ul', {},
        h('li', {}, 'Prova, sfida e ogni livello del gioco: fino a 100 punti, secondo quanto ricordi. Rigiocare: fino a 20.'),
        h('li', {}, 'Teoria, guidato e «Usala oggi»: 50 punti. Confronto: 20.'),
        h('li', {}, 'Prova finale: fino a 100 punti la prima volta, fino a 20 quando la rifai.'),
        h('li', {}, 'Ripasso: 20 punti a carta, 10 se hai chiesto un aiuto, 2 se era da ripassare.'),
        h('li', {}, 'Ogni 200 punti sali di un livello.'),
        h('li', {}, 'Tre stelle per tecnica: teoria, gioco, ripasso dopo una settimana.'),
        h('li', {}, 'Giorni di fila: un giorno saltato non interrompe la serie. Se ne salti di più la serie riparte, ma punti, stelle e serie più lunga restano.'))),
      h('details', {}, h('summary', {}, 'Come funziona il ripasso'), h('p', {}, 'Una carta nuova torna dopo 1 giorno. Se la ricordi, torna dopo 3, 7, 16 e poi ogni 35 giorni. Se la dimentichi, ricomincia da domani. Se chiedi un aiuto, la distanza resta uguale. Gli intervalli precisi sono una nostra scelta: gli studi dicono che distanziare aiuta, non quali numeri usare.')),
      h('details', {}, h('summary', {}, 'Quanto sono efficaci le dieci tecniche'), h('p', {}, 'Le percentuali sono una nostra stima, non il risultato di uno studio. Accanto c’è quello che sappiamo delle prove.'),
        h('table.tabella', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Tecnica'), h('th', { scope: 'col' }, 'Stima'), h('th', { scope: 'col' }, 'Prove'))),
          h('tbody', {}, L.TECNICHE.map(t => h('tr', {}, h('th', { scope: 'row' }, t.nome), h('td', {}, `${t.stima}%`), h('td', {}, t.prove)))))),
      h('details', {}, h('summary', {}, 'Che cosa promette questo corso'), h('p', {}, 'Insegna modi pratici per ricordare liste, numeri e cose in ordine. Non cura problemi di memoria e non rende più intelligenti. Se la memoria ti preoccupa, parlane con il medico.'), h('p', {}, 'Le percentuali di efficacia sono una nostra stima. Le prove scientifiche che abbiamo controllato sono queste:'), h('ul', {}, Object.keys(L.FONTI).map(fonte))),
      h('details', {}, h('summary', {}, 'I tuoi dati'), h('p', {}, (online ? 'Quello che scrivi è in questo browser e, cifrato, nel tuo account. Qui non è protetto' : 'Quello che scrivi resta in questo browser e non viene mandato a nessuno. Non è protetto') + ' da una password: chi usa lo stesso computer può vederlo.')),
      h('details', {}, h('summary', {}, 'Ricomincia da capo'), h('p', {}, 'Cancella punti, stelle, lezioni e ripasso da questo browser.'), azioni(secondo('Cancella tutto…', () =>
        mostra(box, 'Cancellare tutti i progressi?', h('p.guida', {}, 'Non si può tornare indietro, a meno di avere una copia di sicurezza.' + (window.ContoLab ? ContoLab.anche() : '')), azioni(primo('No, tienili', () => altro()), secondo('Scarica prima una copia', scarica), h('button.testo.pericolo', { type: 'button', onclick: () => { S = Dati.pulisci({}); salva(); vai('percorso'); } }, 'Sì, cancella tutto')))))),
      h('p.piccolo.firma', {}, 'Tecniche di memoria, terza versione. Di Antonio.'));
    if (messaggio) { esito.className = 'esito bene'; esito.scrollIntoView({ block: 'center' }); }
  }

  // ---- strade
  function instrada() {
    const dove = location.hash.slice(1), m = dove.match(new RegExp(`^lezione-(${Dati.PRONTE.join('|')})(?:-(\\w+))?$`));
    if (dove === 'contenuto') return;
    if (m) return lezione(m[1], m[2]);
    ({ prova, ripasso, finale, altro: () => altro() }[dove] || percorso)();
  }
  document.querySelector('.salta').addEventListener('click', e => { e.preventDefault(); main.focus(); });
  addEventListener('hashchange', instrada);
  addEventListener('storage', e => { // stessa app aperta in due schede: vale l'ultimo salvataggio
    if (e.key !== Dati.CHIAVE || document.body.classList.contains('dentro')) return;
    S = Dati.carica(); instrada();
  });
  let giorno = Dati.oggi();
  document.addEventListener('visibilitychange', () => { // pagina lasciata aperta fino al giorno dopo
    if (document.hidden || giorno === Dati.oggi()) return;
    giorno = Dati.oggi(); if (!document.body.classList.contains('dentro')) instrada(); else bollo();
  });
  instrada();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('service-worker.js').catch(() => { });
})();
