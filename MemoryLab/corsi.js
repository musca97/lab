// Le lezioni dopo le prime due: dal Palazzo della memoria agli Acronimi.
// I testi stanno in lezioni.js. Punti, passi e salvataggio li gestisce app.js.
'use strict';
const Corsi = (() => {
  const { h, disegno, mostra, primo, secondo, azioni, figura, mescola } = UI;
  const G = Giochi, L = Lezioni;
  const TEMPO_STUDIO = 120, TEMPO_DOMANDE = 150;
  const giustaScritta = (data, vera) => Risposte.confronta([data], [vera]).giuste === 1;
  const casuali = (n, quanti) => mescola([...Array(n).keys()]).slice(0, quanti);

  // =============== la casa disegnata (disegno nostro) ===============
  // per ogni posto, nello stesso ordine di Lezioni.LUOGHI: disegno in un riquadro 40x40 e posizione in pianta
  const OGGETTI = [
    '<path d="M9 38V4h22v34M5 38h30"/><circle cx="26" cy="22" r="1.8"/>',
    '<path d="M20 5v32M11 38h18M20 11l-9 5v4M20 11l9 5v4"/><circle cx="20" cy="5" r="2"/>',
    '<path d="M7 20v-8h26v8M3 20h6v8h22v-8h6v14H3zM7 34v3M33 34v3"/>',
    '<path d="M4 8h32v22H4zM20 30v5M11 36h18"/>',
    '<path d="M3 16h34M7 16v21M33 16v21M14 16v-5h12v5"/>',
    '<path d="M10 3h20v34H10zM10 15h20M14 8v3M14 20v7"/>',
    '<path d="M5 8h30v28H5z"/><circle cx="13" cy="16" r="4"/><circle cx="27" cy="16" r="4"/><circle cx="13" cy="28" r="4"/><circle cx="27" cy="28" r="4"/>',
    '<path d="M5 20h30c0 8-7 12-15 12S5 28 5 20zM16 32v6h8v-6M20 20v-9h7v4"/>',
    '<path d="M3 19h34v5c0 7-5 10-11 10H14C8 34 3 31 3 24zM9 34l-2 4M31 34l2 4M8 19V8c0-4 7-4 7 0"/>',
    '<path d="M4 8v30M4 25h32v13M36 25v-3c0-3-2-4-5-4H17v7M8 19h6v6H8z"/>'
  ];
  const PIANTA = [[38, 40], [80, 82], [146, 84], [228, 40], [314, 84], [318, 166], [244, 208], [156, 166], [126, 216], [46, 188]];
  const oggetto = i => disegno(`<svg viewBox="0 0 40 40" aria-hidden="true"><g class="oggetto">${OGGETTI[i]}</g></svg>`);
  function casa(acceso, quanti = 10) {
    const posti = PIANTA.slice(0, quanti);
    return disegno(`<svg class="casa-disegno" viewBox="0 0 360 260" role="img" aria-label="La casa vista dall’alto, con i posti numerati: ${L.LUOGHI.slice(0, quanti).map((n, i) => `${i + 1} ${n}`).join(', ')}">
      <path class="muro" d="M4 4h352v252H4z"/><path class="muro" fill="none" d="M110 4v80M110 108v16M4 124h72M100 124h110M236 124h120M90 124v132M184 124v80M184 232v24"/>
      <text x="12" y="116">Ingresso</text><text x="176" y="116">Soggiorno</text><text x="266" y="248">Cucina</text><text x="98" y="140">Bagno</text><text x="12" y="248">Camera</text>
      <path class="giro" d="M${posti.map(p => p.join(' ')).join(' L')}"/>
      ${posti.map(([x, y], i) => `<g transform="translate(${x - 20} ${y - 20})"><rect x="-2" y="-2" width="44" height="44" rx="8" class="muro" style="stroke:none"/><g class="oggetto">${OGGETTI[i]}</g><circle cx="0" cy="0" r="10" class="num${acceso === i ? ' acceso' : ''}"/><text x="0" y="4" text-anchor="middle" class="num-testo">${i + 1}</text></g>`).join('')}
    </svg>`);
  }
  const luoghiCasa = n => L.LUOGHI.slice(0, n).map((nome, i) => ({ nome, i }));
  const cartello = (l, k, tot, cosa) => h('div.luogo', {}, l.i !== undefined && oggetto(l.i),
    h('div', {}, h('div', {}, `Posto ${k + 1} di ${tot}: ${l.nome}`), cosa && h('div', {}, cosa[1] && figura(cosa[1]), ' ', cosa[0])));

  // metti le cose nei posti, uno alla volta
  function posa(box, { luoghi, cose, fine }) {
    let k = 0;
    const passo = () => {
      const l = luoghi[k], c = cose[k], idea = h('p.spiega', { role: 'status', hidden: true });
      let n = Math.floor(Math.random() * L.AZIONI.length);
      mostra(box, `Lascia «${c[0]}» qui`, h('p.guida', {}, 'Guarda il posto nella mente. Che cosa succede, proprio lì?'),
        cartello(l, k, cose.length, c), l.i !== undefined && casa(l.i), idea,
        azioni(primo('Vedo la scena, avanti', () => { ++k < cose.length ? passo() : fine(); }),
          secondo('Dammi un’idea', () => { idea.hidden = false; idea.textContent = `Prova così: «${c[0]}» ${L.AZIONI[n++ % L.AZIONI.length]} «${l.nome}».`; })));
    };
    passo();
  }
  // rifai il giro e tocca la cosa lasciata in ogni posto
  function camminata(box, { titolo, luoghi, cose, fine }) {
    let k = 0, pulite = 0, errori = 0;
    const ordine = mescola(cose), presi = new Set();
    const passo = () => {
      const l = luoghi[k], esito = h('p.esito', { role: 'status' });
      mostra(box, titolo, h('p.guida', {}, 'Che cosa hai lasciato qui? Tocca la risposta.'), cartello(l, k, cose.length),
        h('div.tessere', {}, ordine.filter(c => !presi.has(c[0])).map(c => h('button.tessera', { type: 'button', onclick: e => {
          if (c !== cose[k]) {
            errori++; e.currentTarget.classList.add('trema'); e.currentTarget.disabled = true;
            esito.className = 'esito male'; esito.textContent = `Qui non c’era «${c[0]}». Ripensa alla scena in questo posto.`; return;
          }
          if (!errori) pulite++;
          errori = 0; presi.add(c[0]);
          ++k < cose.length ? passo() : fine({ giuste: pulite, totale: cose.length, ordine: 0 });
        } }, c[1] && figura(c[1]), h('span', {}, c[0])))), esito);
    };
    passo();
  }

  const scriviStoria = (box, { t, salva, idee, coppie, fine }) => { // tre scene scritte da chi impara
    const scrivi = i => {
      const [l, c] = coppie[i];
      const campo = h('textarea', { id: 'frase', rows: '3', maxlength: '200', value: t.frasi[i] || '' }), esito = h('p.esito', { role: 'status' });
      mostra(box, i ? 'Ancora tu' : 'Adesso inventala tu', h('p.guida', {}, `«${c[0]}» va nel posto «${l.nome}». Scrivi una frase corta: che cosa succede?`),
        cartello(l, coppie[i][2], 5, c), h('label', { for: 'frase' }, 'La tua scena'), campo, esito,
        azioni(primo('Avanti', () => {
          if (!campo.value.trim()) { esito.textContent = 'Scrivi anche solo tre parole. Se non ti viene niente, premi «Dammi un’idea».'; campo.focus(); return; }
          while (t.frasi.length < i) t.frasi.push('');
          t.frasi[i] = campo.value.trim().slice(0, 200); salva(); i < coppie.length - 1 ? scrivi(i + 1) : fine();
        }), secondo('Dammi un’idea', () => { campo.value = idee[i]; esito.textContent = 'Puoi tenerla così o cambiarla.'; campo.focus(); })));
    };
    scrivi(0);
  };

  const palazzo = {
    livelli: ['Cinque posti con le figure', 'Otto posti con le figure', 'Dieci posti, solo parole'],
    titoloGioco: 'Riempi la casa', testoGioco: '', riprova: 'Riprova con altre cose',
    cosa: 'parole', tempo: 'per studiare', diverso: 'Le parole erano diverse ma dello stesso tipo',
    meglio: 'Bel passo avanti. Con un po’ di pratica il giro della casa diventa naturale.',
    uguale: 'Capita all’inizio: costruire le scene chiede attenzione. Rifai il giro un’altra volta.',
    esempio: d => h('figure.scena', {}, casa(0), h('figcaption', {}, d.didascalia)),
    sfida(box, giro, secondi, fine) {
      paroleLibere(box, L.palazzo.liste[giro % 2], { titolo: 'Guarda queste dieci parole', testo: 'Ricordale come faresti di solito.' }, secondi, fine);
    },
    gioco(box, n, giro, secondi, fine) {
      if (n === 2) {
        const lista = L.palazzo.gioco[2][giro % 3];
        return paroleLibere(box, lista, { titolo: 'Livello 3: fai il giro', testo: 'Metti ogni parola nel suo posto, con una scena. Poi le riscrivi.', scrivi: 'Entra in casa con la mente e guarda un posto dopo l’altro.', etichette: L.LUOGHI, sopra: casa(undefined) }, secondi, fine);
      }
      const cose = L.palazzo.gioco[n][giro % 3], luoghi = luoghiCasa(cose.length);
      posa(box, { luoghi, cose, fine: () => camminata(box, { titolo: `Livello ${n + 1}: rifai il giro`, luoghi, cose, fine: r => fine(r, 0, x => {
        mostra(box, r.giuste === r.totale ? 'Giro perfetto' : x.titolo, h('p.voto', {}, h('strong', {}, String(r.giuste)), ` su ${r.totale} al primo colpo`),
          h('p.guida', {}, r.giuste === r.totale ? 'Ogni cosa era al suo posto.' : 'Dove hai esitato, la scena era debole: falla più strana.'), x.extra, x.avanti);
      }) }) });
    },
    guidato(box, { t, salva, finito }) {
      const d = L.palazzo.guidato, cose = d.cose, luoghi = luoghiCasa(5);
      const impara = k => mostra(box, 'Prima impara il giro', h('p.guida', {}, 'Guarda i primi cinque posti. Il giro è sempre questo.'),
        cartello(luoghi[k], k, 5), casa(k, 5),
        azioni(primo(k < 4 ? 'Prossimo posto' : 'Ho imparato il giro', () => k < 4 ? impara(k + 1) : scegli(0))));
      const scegli = i => {
        const s = d.scelte[i];
        G.scelta(box, { titolo: s.testo, prima: cartello(luoghi[i], i, 5, cose[i]), opzioni: s.opzioni, fine: () => i ? scriviStoria(box, { t, salva, idee: d.idee, coppie: [2, 3, 4].map(k => [luoghi[k], cose[k], k]), fine: ripensa }) : scegli(1) });
      };
      const scene = () => ['La mucca resta incastrata nella porta e muggisce.', 'La chitarra indossa il tuo cappotto e suona.', ...t.frasi];
      const ripensa = () => mostra(box, 'Riguarda il giro', h('p.guida', {}, 'Leggi una volta, lentamente. Guarda ogni scena. Poi rifai il giro senza leggere.'),
        h('ol.regole', {}, scene().map((s, i) => h('li', {}, h('strong', {}, `${luoghi[i].nome}: `), s))), azioni(primo('Provo senza leggere', () =>
          camminata(box, { titolo: 'Rifai il giro', luoghi, cose, fine: r => finito(r.giuste === 5 ? 'Tutto al suo posto!' : 'La casa c’è',
            r.giuste === 5 ? 'Cinque cose, nei cinque posti, senza ripeterle.' : `${r.giuste} su 5 al primo colpo. Dove hai esitato, rendi la scena più strana.`) }))));
      impara(0);
    },
    usala(box, { t, salva, finito, carta }) {
      const d = L.palazzo.usala;
      const cose = luoghi => G.raccogli(box, { titolo: 'Che cosa ti serve?', testo: `Da 3 a ${luoghi.length} cose. Non scrivere cose private: chi usa questo computer può leggerle.`, spazi: false, minimo: 3, massimo: luoghi.length, iniziali: t.miaLista.slice(0, luoghi.length), bottone: 'Mettile nella casa', fine: voci =>
        posa(box, { luoghi, cose: voci.map(v => [v]), fine: () => mostra(box, 'Vuoi che te la richieda?', h('p.guida', {}, 'Se ti serve anche nei prossimi giorni, la metto nel ripasso.'),
          h('ol.elenco', {}, voci.map((v, i) => h('li', {}, `${luoghi[i].nome}: ${v}`))),
          azioni(primo('Sì, chiedimela domani', () => { t.miaLista = voci; carta(true); finito(); }),
            secondo('No, mi serve solo oggi', () => { t.miaLista = []; carta(false); finito(); }))) }) });
      const stanze = () => G.raccogli(box, { titolo: 'Le tue stanze', testo: 'Scrivi da 3 a 10 posti di casa tua, nell’ordine del giro. Per esempio: ingresso, cucina, balcone. Non scrivere l’indirizzo.', spazi: false, minimo: 3, massimo: 10, iniziali: t.stanze || [], bottone: 'Questo è il mio giro', fine: voci => { t.stanze = voci; salva(); cose(voci.map(nome => ({ nome }))); } });
      mostra(box, d.titolo, h('p.guida', {}, d.testo), azioni(primo('Uso la casa del corso', () => cose(luoghiCasa(10))), secondo('Scrivo le mie stanze', stanze), secondo('Lo faccio a mente', finito)));
    }
  };

  // guarda la lista, piccolo calcolo, scrivi tutte le parole
  function paroleLibere(box, lista, testi, secondi, fine) {
    G.studia(box, { titolo: testi.titolo, testo: testi.testo, parole: lista, etichette: testi.etichette, sopra: testi.sopra, secondi: secondi(TEMPO_STUDIO), fine: sec =>
      G.pausa(box, () => G.raccogli(box, { titolo: 'Quali parole ricordi?', testo: testi.scrivi || 'Scrivile tutte, una alla volta. Accenti e maiuscole non contano, e un piccolo errore va bene.', fine: date => {
        const r = Risposte.confronta(date, lista);
        fine(r, sec, x => G.esitoParole(box, { lista, r, ...x }));
      } })) });
  }

  // =============== schede: una domanda e una risposta ===============
  const quesito = (sotto, q, r) => h('p.quesito', {}, h('small', {}, sotto), q, r !== undefined && h('small', {}, 'risposta'), r !== undefined && r);

  // modo 'prova': guarda, poi interrògati (le sbagliate tornano). 'fila': ognuna tre volte di seguito. 'giri': tre giri distanziati.
  function schede(box, { coppie, sotto, modo, secondi, fine }) {
    let passi = [];
    if (modo === 'fila') coppie.forEach(c => passi.push([c, true], [c, false], [c, false]));
    else {
      passi = coppie.map(c => [c, true]);
      for (let g = 0; g < (modo === 'giri' ? 2 : 1); g++) passi.push(...coppie.map(c => [c, false]));
    }
    const inizio = Date.now(), usati = () => Math.round((Date.now() - inizio) / 1000);
    let i = 0, finito = false;
    const chiudi = () => { if (finito) return; finito = true; UI.ferma(); fine(usati()); };
    const orologio = tempo => { if (secondi) G.orologio(tempo, Math.max(1, secondi - usati()), chiudi); };
    const passo = () => {
      if (i >= passi.length) return chiudi();
      if (secondi && usati() >= secondi) return chiudi();
      const [c, nuova] = passi[i], tempo = h('div'), titolo = modo === 'prova' ? (nuova ? 'Guarda la coppia' : 'Prova a dirla') : (nuova ? 'Guarda la coppia' : 'La ricordi?');
      const avanti = () => { i++; passo(); };
      const conta = h('p.conta', {}, modo === 'prova' ? (nuova ? `Coppia ${i + 1} di ${coppie.length}` : 'Le coppie che non sai tornano.') : `Scheda ${i + 1} di ${passi.length}`);
      const riquadro = h('div', {}, quesito(sotto, c[0], nuova ? c[1] : undefined));
      const tasti = h('div.azioni');
      if (nuova) tasti.append(primo('Avanti', avanti));
      else tasti.append(primo('Mostra la risposta', () => {
        riquadro.replaceChildren(quesito(sotto, c[0], c[1]));
        if (modo === 'prova') tasti.replaceChildren(primo('La sapevo', avanti), secondo('Non la sapevo', () => { passi.push([c, false]); avanti(); }));
        else tasti.replaceChildren(primo('Avanti', avanti));
        tasti.querySelector('button').focus();
      }));
      if (modo === 'prova' && !nuova) conta.append(' ', h('button.testo', { type: 'button', onclick: chiudi }, 'Basta, interrogami'));
      mostra(box, titolo, tempo, riquadro, tasti, conta);
      orologio(tempo);
      tasti.querySelector('button').focus({ preventScroll: true });
    };
    passo();
  }

  // le domande, una alla volta, in ordine sparso; risposta scritta o scelta fra tre
  function interroga(box, { coppie, sotto, scegli, fine }) {
    const ordine = mescola(coppie), righe = [];
    const domanda = () => {
      const i = righe.length;
      if (i === ordine.length) return fine({ giuste: righe.filter(x => x.ok).length, totale: ordine.length, ordine: 0, righe });
      const [q, a] = ordine[i];
      const segna = data => { righe.push({ q, a, data, ok: !!data && giustaScritta(data, a) }); domanda(); };
      const titolo = `Domanda ${i + 1} di ${ordine.length}`;
      if (scegli) {
        const altre = mescola(coppie.map(c => c[1]).filter(x => x !== a)).slice(0, 2);
        return mostra(box, titolo, quesito(sotto, q), h('div.scelte', {}, mescola([a, ...altre]).map(v => h('button.opzione', { type: 'button', onclick: () => segna(v) }, v))));
      }
      const campo = h('input', { type: 'text', id: 'risposta', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '40', enterkeyhint: 'next' });
      mostra(box, titolo, quesito(sotto, q), h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); segna(campo.value.trim()); } },
        h('label', { for: 'risposta' }, 'La tua risposta'), h('div', {}, campo),
        azioni(h('button.primo', { type: 'submit' }, 'Avanti'), secondo('Non lo so', () => segna('')))));
      campo.focus({ preventScroll: true });
    };
    domanda();
  }

  function esitoRighe(box, { titolo, r, nota, extra, avanti }) {
    mostra(box, titolo, h('p.voto', {}, h('strong', {}, String(r.giuste)), ` su ${r.totale}`), nota && h('p.guida', {}, nota),
      h('ul.corrette.larga', {}, r.righe.map(x => h(x.ok ? 'li.si' : 'li.no', {}, h('span.segno', { 'aria-hidden': 'true' }, x.ok ? '✓' : '○'), `${x.q}: ${x.a}`,
        h('span.solo-voce', {}, x.ok ? ', giusta' : ', sbagliata'), !x.ok && x.data && h('small', {}, `Hai risposto: ${x.data}`)))), extra, avanti);
  }

  // domande scritte da chi usa l'app
  function mieCoppie(box, { t, salva, finito, carta, prima }) {
    const campi = [0, 1, 2].map(i => [0, 1].map(j => h('input', { type: 'text', id: `c${i}-${j}`, autocomplete: 'off', maxlength: j ? '40' : '80', value: t.coppie && t.coppie[i] ? t.coppie[i][j] : '' })));
    const avviso = h('p.esito', { role: 'status' });
    mostra(box, 'Le tue domande', h('p.guida', {}, 'Scrivine da una a tre. Non scrivere password, PIN o cose private: chi usa questo computer può leggerle.'), prima,
      campi.map(([q, a], i) => h('div.modulo', {}, h('label', { for: q.id }, `Domanda ${i + 1}`), q, h('label', { for: a.id }, `Risposta ${i + 1}`), a)), avviso,
      azioni(primo('Mettile nel ripasso', () => {
        const coppie = campi.map(([q, a]) => [q.value.trim(), a.value.trim()]).filter(c => c[0] && c[1]);
        if (!coppie.length) { avviso.textContent = 'Scrivi almeno una domanda e la sua risposta.'; campi[0][0].focus(); return; }
        t.coppie = coppie; salva(); carta(true); finito();
      }), secondo('La faccio a mente', finito)));
  }
  function cartaCoppie(box, { titolo, sopra, coppie, fine }) {
    let i = 0, tutte = true;
    const una = () => {
      if (i === coppie.length) return fine(tutte);
      const [q, a] = coppie[i], riquadro = h('div', {}, quesito(`${sopra} Domanda ${i + 1} di ${coppie.length}`, q));
      const vai = ok => { if (!ok) tutte = false; i++; una(); };
      const tasti = azioni(primo('Mostra la risposta', () => {
        riquadro.replaceChildren(quesito(q, a));
        tasti.replaceChildren(primo('La sapevo', () => vai(true)), secondo('Non la sapevo', () => vai(false)));
        tasti.querySelector('button').focus();
      }));
      mostra(box, titolo, h('p.guida', {}, 'Prova a dire la risposta, poi guardala.'), riquadro, tasti);
    };
    una();
  }

  // ---- richiamo attivo
  const ISOLA = 'parola dell’isola';
  const richiamo = {
    livelli: ['Quattro parole, scegli la risposta', 'Sette parole, scrivi la risposta', 'Dieci parole in due minuti'],
    titoloGioco: 'Interrògati', testoGioco: '', riprova: 'Riprova con altre parole',
    cosa: 'risposte', tempo: 'per studiare', diverso: 'Le parole erano diverse ma dello stesso tipo',
    meglio: 'Bel passo avanti. Il vantaggio più grande di solito si vede dopo alcuni giorni.',
    uguale: 'È normale: subito dopo, rileggere può andare altrettanto bene. Il vantaggio di interrogarsi si vede dopo giorni, nel ripasso.',
    esempio: () => h('figure.scena', {}, quesito(ISOLA, 'zuki', '?'), h('figcaption', {}, 'Prima prova a rispondere. Solo dopo scopri che vuol dire «gatto».')),
    sfida(box, giro, secondi, fine) {
      const coppie = L.richiamo.liste[giro % 2];
      G.studia(box, { titolo: 'Leggi e rileggi', testo: 'Parola dell’isola, e il suo significato. Rileggile quante volte vuoi.', etichette: coppie.map(c => c[0]), parole: coppie.map(c => c[1]), secondi: secondi(TEMPO_STUDIO), fine: sec =>
        G.pausa(box, () => interroga(box, { coppie, sotto: ISOLA, fine: r => fine(r, sec, x => esitoRighe(box, { r, ...x })) })) });
    },
    gioco(box, n, giro, secondi, fine) {
      const coppie = L.richiamo.gioco[n][giro % 3];
      const domande = sec => interroga(box, { coppie, sotto: ISOLA, scegli: n === 0, fine: r => fine(r, sec, x => esitoRighe(box, { r, ...x })) });
      schede(box, { coppie, sotto: ISOLA, modo: 'prova', secondi: n === 2 ? secondi(TEMPO_STUDIO) : 0, fine: sec => n === 2 ? G.pausa(box, () => domande(sec)) : domande(sec) });
    },
    guidato(box, { finito }) {
      const d = L.richiamo.guidato;
      const frase = i => G.scelta(box, { titolo: d.frasi[i].testo, opzioni: d.frasi[i].opzioni, fine: () => i + 1 < d.frasi.length ? frase(i + 1) : presenta() });
      const presenta = () => mostra(box, 'Ora con le schede', h('p.guida', {}, 'Quattro parole nuove. Le guardi una volta. Poi compare solo la parola: dilla a voce, e dopo scopri la risposta.'),
        azioni(primo('Mostrami le schede', () => schede(box, { coppie: d.coppie, sotto: ISOLA, modo: 'prova', secondi: 0, fine: () =>
          interroga(box, { coppie: d.coppie, sotto: ISOLA, fine: r => finito(r.giuste === 4 ? 'Le sai tutte!' : 'Hai scoperto i buchi',
            r.giuste === 4 ? 'Quattro su quattro, tirate fuori dalla tua testa.' : `${r.giuste} su 4. Ora sai quali parole ripassare: il ripasso te le richiederà.`) }) }))));
      frase(0);
    },
    usala(box, x) {
      mostra(box, L.richiamo.usala.titolo, h('p.guida', {}, L.richiamo.usala.testo), h('ul.elenco', {}, ['Che cosa devo chiedere al medico?', 'In quale cassetto è la chiave di riserva?', 'Qual è il punto più importante di quello che ho letto?'].map(i => h('li', {}, i))),
        azioni(primo('Scrivo le mie domande', () => mieCoppie(box, x)), secondo('La faccio a mente', x.finito)));
    }
  };

  // ---- ripetizione dilazionata
  const FESTA = 'che cosa porta?';
  function giroFesta(box, coppie, modo, scegli, fine) {
    schede(box, { coppie, sotto: FESTA, modo, secondi: 0, fine: sec => G.pausa(box, () => interroga(box, { coppie, sotto: FESTA, scegli, fine: r => fine(r, sec, x => esitoRighe(box, { r, ...x })) })) });
  }
  const dilazionata = {
    livelli: ['Quattro amici, scegli la risposta', 'Sette amici, scrivi la risposta', 'Dieci amici, scrivi la risposta'],
    titoloGioco: 'Ripassi distanziati', testoGioco: 'Ogni coppia si vede tre volte, ma in tre giri distanti.', riprova: 'Riprova con altri amici',
    cosa: 'risposte', tempo: 'di studio', diverso: 'I nomi e le cose erano diversi ma dello stesso tipo, e ogni coppia si è vista tre volte',
    meglio: 'Bel risultato. In una sola seduta la differenza è piccola: il vantaggio vero si vede a distanza di giorni.',
    uguale: 'È normale: in pochi minuti la differenza può non vedersi. La ripetizione distanziata conta soprattutto dopo giorni.',
    esempio: d => h('figure.scena', {}, h('ol.tappe-tempo', {}, d.esempio.map(x => h('li', {}, x))), h('figcaption', {}, 'La stessa cosa, rivista poche volte, con pause sempre più lunghe.')),
    sfida(box, giro, secondi, fine) { giroFesta(box, L.dilazionata.liste[giro % 2], 'fila', false, fine); },
    gioco(box, n, giro, secondi, fine) { giroFesta(box, L.dilazionata.gioco[n][giro % 3], 'giri', n === 0, fine); },
    guidato(box, { finito }) {
      const d = L.dilazionata.guidato;
      const piano = i => G.scelta(box, { titolo: d.piani[i].testo, testo: 'Quale piano è il migliore?', opzioni: d.piani[i].opzioni, fine: () => i + 1 < d.piani.length ? piano(i + 1) : calendario() });
      const calendario = () => {
        const scelti = new Set(), esito = h('p.esito', { role: 'status' });
        const tasti = Array.from({ length: 30 }, (_, k) => h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `Tra ${k + 1} ${k ? 'giorni' : 'giorno'}`, onclick: () => {
          scelti.has(k + 1) ? scelti.delete(k + 1) : scelti.add(k + 1); segna();
        } }, String(k + 1)));
        const segna = () => tasti.forEach((b, k) => b.setAttribute('aria-pressed', String(scelti.has(k + 1))));
        mostra(box, 'Fai il tuo calendario', h('p.guida', {}, 'Oggi impari una cosa. Tocca 4 giorni per ripassarla. Il primo presto, poi pause sempre più lunghe. Il numero dice tra quanti giorni.'),
          h('div.calendario', {}, tasti), esito, azioni(primo('Controlla', () => {
            const g = [...scelti].sort((a, b) => a - b), pause = g.map((x, k) => x - (g[k - 1] || 0));
            const errore = g.length !== 4 ? `Servono 4 giorni: ne hai scelti ${g.length}.`
              : pause[0] > 2 ? 'Il primo ripasso è troppo lontano. Fallo entro uno o due giorni.'
              : pause.some((p, k) => k && p < pause[k - 1]) || pause[3] <= pause[0] ? 'Le pause devono allungarsi: ogni pausa è lunga almeno quanto quella di prima.' : '';
            if (errore) { esito.className = 'esito male'; esito.textContent = errore; return; }
            finito('Il calendario è pronto', `Ripassi tra ${g.join(', ')} giorni, con pause di ${pause.join(', ')} giorni. Il ripasso di questo corso fa lo stesso per te.`);
          }), secondo('Dammi un’idea', () => { scelti.clear(); d.giorni.forEach(x => scelti.add(x)); segna(); esito.className = 'esito'; esito.textContent = 'Un’idea: 1, 3, 7 e 16. Puoi cambiarla.'; })));
      };
      piano(0);
    },
    usala(box, x) {
      const giorni = h('ul.date', {}, L.dilazionata.guidato.giorni.map((n, i) => {
        const [a, m, g] = Dati.piu(Dati.oggi(), n).split('-');
        return h('li', {}, h('span', {}, `Ripasso ${i + 1}`), h('strong', {}, `${+g}/${+m}/${a}`));
      }));
      mostra(box, L.dilazionata.usala.titolo, h('p.guida', {}, L.dilazionata.usala.testo), giorni,
        azioni(primo('L’ho segnato', x.finito), secondo('Scrivo le domande qui', () => mieCoppie(box, x))));
    }
  };

  // =============== sistema fonetico ===============
  const due = n => String(n).padStart(2, '0');
  const suoni = () => {
    const spiega = h('p.spiega', { role: 'status' }, 'Tocca una cifra per vedere il suo trucco.');
    const tasti = L.SUONI.map(s => h('button', { type: 'button', 'aria-expanded': 'false', onclick: e => {
      tasti.forEach(b => b.setAttribute('aria-expanded', 'false')); e.currentTarget.setAttribute('aria-expanded', 'true');
      spiega.textContent = `${s.cifra}: ${s.gancio} Esempio: «${s.esempio}».`;
    } }, h('strong', {}, String(s.cifra)), h('small', {}, s.lettere)));
    return h('div', {}, h('ul.suoni', {}, tasti.map(b => h('li', {}, b))), spiega);
  };
  // dieci domande con un solo tempo per tutte; allo scadere, quelle rimaste contano come sbagliate
  function aTempo(box, { quante, secondi, domanda, fine }) {
    const inizio = Date.now(), righe = [];
    let chiuso = false;
    const usati = () => Math.round((Date.now() - inizio) / 1000);
    const chiudi = () => {
      if (chiuso) return; chiuso = true; UI.ferma();
      while (righe.length < quante.length) { const x = domanda(quante[righe.length]); righe.push({ q: x.q, a: x.a, data: '', ok: false }); }
      fine({ giuste: righe.filter(x => x.ok).length, totale: quante.length, ordine: 0, righe }, usati());
    };
    const prossima = () => {
      if (righe.length === quante.length || (secondi && usati() >= secondi)) return chiudi();
      const x = domanda(quante[righe.length]), tempo = h('div');
      const rispondi = data => { righe.push({ q: x.q, a: x.a, data, ok: x.giusta(data) }); prossima(); };
      mostra(box, `${x.titolo} (${righe.length + 1} di ${quante.length})`, tempo, x.corpo(rispondi));
      if (secondi) G.orologio(tempo, Math.max(1, secondi - usati()), chiudi);
      const campo = box.querySelector('input'); if (campo) campo.focus({ preventScroll: true });
    };
    prossima();
  }
  const daNumero = n => { // numero -> scegli la parola
    const P = L.PAROLE_NUMERI, rovescio = Number([...due(n)].reverse().join(''));
    const altre = [...new Set([rovescio, ...mescola([...Array(100).keys()])])].filter(k => k !== n).slice(0, 2);
    return { titolo: 'Dal numero alla parola', q: due(n), a: P[n], giusta: v => v === P[n],
      corpo: rispondi => h('div', {}, quesito('quale parola?', due(n)), h('div.scelte', {}, mescola([n, ...altre]).map(k => h('button.opzione', { type: 'button', onclick: () => rispondi(P[k]) }, P[k])))) };
  };
  const daParola = n => { // parola -> scrivi il numero
    const P = L.PAROLE_NUMERI;
    return { titolo: 'Dalla parola al numero', q: P[n], a: due(n), giusta: v => v === due(n),
      corpo: rispondi => {
        const campo = h('input.campo-numero', { type: 'text', inputmode: 'numeric', id: 'risposta', autocomplete: 'off', maxlength: '4' });
        return h('div', {}, quesito('quale numero?', P[n]), h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); rispondi(Risposte.cifre(campo.value)); } },
          h('label', { for: 'risposta' }, 'Il numero'), h('div', {}, campo),
          azioni(h('button.primo', { type: 'submit' }, 'Avanti'), secondo('Non lo so', () => rispondi('')))));
      } };
  };
  // controlla una parola scritta rispetto a un numero
  const giudizio = (parola, numero) => {
    const c = Fonetica.numero(parola);
    if (!parola.trim()) return '';
    if (c === null) return 'Scrivi una parola italiana, con sole lettere.';
    return c === numero ? `✓ «${parola.trim()}» vale ${numero}.` : `«${parola.trim()}» vale ${c || 'niente'}, non ${numero}.`;
  };
  const coppieDi = numero => numero.match(/.{2}/g);
  const DIECI = 'Cinque coppie di cifre.';

  // guarda un numero di dieci cifre, con un campo per la parola di ogni coppia
  function studiaNumero(box, numero, secondi, fine) {
    const tempo = h('div'), coppie = coppieDi(numero);
    const vai = () => { const s = passati(); UI.ferma(); fine(s); };
    const campi = coppie.map((c, i) => {
      const segno = h('span', { role: 'status' });
      const campo = h('input', { type: 'text', id: 'p' + i, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '30', 'aria-label': `La tua parola per ${c}` });
      campo.addEventListener('input', () => { const ok = Fonetica.numero(campo.value) === c; segno.textContent = ok ? '✓' : ''; segno.setAttribute('aria-label', ok ? 'parola giusta' : ''); });
      return { c, campo, segno };
    });
    mostra(box, 'Livello 3: cinque parole', h('p.guida', {}, `${DIECI} Scrivi una parola per ogni coppia e uniscile in una storia. Puoi anche pensarle senza scrivere.`), tempo,
      h('ul.coppie-numero', {}, campi.map(x => h('li', {}, h('strong', {}, x.c), x.campo, x.segno))),
      azioni(primo('Ho la mia storia, nascondi', vai), secondo('Dammi le parole', () => campi.forEach(x => {
        if (Fonetica.numero(x.campo.value) !== x.c) x.campo.value = L.PAROLE_NUMERI[+x.c];
        x.segno.textContent = '✓';
      }))));
    const passati = G.orologio(tempo, secondi, vai);
  }
  function richiamaNumero(box, numero, sec, fine) {
    G.scriviNumero(box, { titolo: 'Che numero era?', n: 10, fine: s => {
      const r = Risposte.numero(s, numero);
      fine(r, sec, x => G.esitoNumero(box, { numero, r, blocchi: coppieDi(numero), consiglio: 'Ripensa alla parola di quella coppia.', ...x }));
    } });
  }

  const fonetico = {
    livelli: ['Dal numero alla parola, a tempo', 'Dalla parola al numero, a tempo', 'Un numero di dieci cifre'],
    titoloGioco: 'Numeri e parole', testoGioco: '', riprova: 'Riprova con altri numeri',
    cosa: 'cifre', tempo: 'per guardare', diverso: 'I numeri erano diversi ma fatti con le stesse regole',
    meglio: 'Bel passo avanti. Con la pratica le parole arrivano più in fretta.',
    uguale: 'È normale: la tabella è nuova, e trovare le parole chiede tempo. Allenati con i livelli 1 e 2.',
    esempio: d => h('figure.scena', {}, h('p.numero', {}, d.esempio.numero), h('p.freccia', { 'aria-hidden': 'true' }, '↓'),
      h('div.blocchi.fermi', {}, d.esempio.pezzi.map(([n, p]) => h('div.blocco', {}, h('span', {}, `${n} ${p}`)))),
      h('figcaption', {}, d.esempio.didascalia), h('p.piccolo', {}, 'La tabella dei suoni:'), suoni()),
    sfida(box, giro, secondi, fine) {
      const numero = G.numeroNuovo(10);
      G.guardaNumero(box, { titolo: 'Guarda il numero', testo: 'Ricordalo come faresti di solito. Non scriverlo.', numero, secondi: secondi(TEMPO_STUDIO), fine: sec => richiamaNumero(box, numero, sec, fine) });
    },
    gioco(box, n, giro, secondi, fine) {
      if (n === 2) { const numero = G.numeroNuovo(10); return studiaNumero(box, numero, secondi(TEMPO_STUDIO), sec => richiamaNumero(box, numero, sec, fine)); }
      // le domande si preparano una volta sola: così allo scadere non cambiano
      const domande = casuali(100, 10).map(k => (n ? daParola : daNumero)(k));
      aTempo(box, { quante: domande, secondi: secondi(TEMPO_DOMANDE), domanda: x => x, fine: (r, sec) => fine(r, sec, x => esitoRighe(box, { r, ...x })) });
    },
    guidato(box, { t, salva, finito }) {
      const d = L.fonetico.guidato;
      const tabella = () => mostra(box, 'La tabella dei suoni', h('p.guida', {}, 'Tocca ogni cifra e ripeti il suo suono a voce alta.'), suoni(), azioni(primo('Ora leggiamo una parola', () => leggi(0))));
      const leggi = i => {
        const [parola, numero, scelte] = d.leggi[i];
        G.scelta(box, { titolo: `Che numero nasconde «${parola}»?`, testo: 'Dì le consonanti, una alla volta.', opzioni: scelte.map(v => ({ testo: v, ok: v === numero,
          perche: v === numero ? `${[...parola].filter(c => !/[aeiou]/.test(c)).join('').toUpperCase()}: viene ${numero}.` : 'Conta solo i suoni delle consonanti, nell’ordine. Le doppie valgono una volta.' })),
          fine: () => i + 1 < d.leggi.length ? leggi(i + 1) : scrivi(0) });
      };
      const scrivi = i => {
        const [numero, idea] = d.scrivi[i];
        const campo = h('input', { type: 'text', id: 'parola', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '30', value: t.frasi[i] || '' });
        const esito = h('p.esito', { role: 'status' }), dopo = h('div.azioni');
        const controlla = () => {
          const ok = Fonetica.numero(campo.value) === numero;
          esito.className = ok ? 'esito bene' : 'esito male'; esito.textContent = giudizio(campo.value, numero) || 'Scrivi una parola.';
          if (!ok) { dopo.replaceChildren(); return; }
          while (t.frasi.length < i) t.frasi.push('');
          t.frasi[i] = campo.value.trim().slice(0, 30); salva();
          const b = primo('Avanti', () => i + 1 < d.scrivi.length ? scrivi(i + 1) : storia()); dopo.replaceChildren(b); b.focus();
        };
        mostra(box, `Trova una parola per ${numero}`, h('p.guida', {}, `${[...numero].map(c => `${c} è ${L.SUONI[+c].lettere}`).join('. ')}. Aggiungi le vocali che vuoi.`),
          h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); controlla(); } }, h('label', { for: 'parola' }, 'La tua parola'), h('div', {}, campo, h('button.secondo', { type: 'submit' }, 'Controlla'))),
          esito, dopo, azioni(secondo('Dammi un’idea', () => { campo.value = idea; controlla(); })));
        campo.focus({ preventScroll: true });
      };
      const storia = () => finito('Sai andare e tornare', 'Hai letto tre parole e ne hai trovate tre. Per ricordare un numero lungo, unisci le parole in una storia.',
        h('ul.date', {}, d.scrivi.map(([n], i) => h('li', {}, h('span', {}, t.frasi[i] || ''), h('strong', {}, n)))));
      tabella();
    },
    usala(box, { finito }) {
      const d = L.fonetico.usala;
      const scrivi = () => {
        const numero = h('input.campo-numero', { type: 'text', inputmode: 'numeric', id: 'mio-numero', autocomplete: 'off', maxlength: '4' });
        const parola = h('input', { type: 'text', id: 'mia-parola', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '40' });
        const esito = h('p.esito', { role: 'status' });
        const controlla = () => {
          const n = Risposte.cifre(numero.value).replace(/\?/g, '');
          const msg = n ? giudizio(parola.value, n) || 'Ora scrivi la parola.' : 'Scrivi prima il numero, da 1 a 4 cifre.';
          esito.className = msg.startsWith('✓') ? 'esito bene' : 'esito'; esito.textContent = msg;
        };
        mostra(box, 'Il tuo numero', h('p.guida', {}, 'Non usare PIN, password o numeri di carte. Quello che scrivi qui non viene salvato.'),
          h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); controlla(); } },
            h('label', { for: 'mio-numero' }, 'Il numero'), h('div', {}, numero), h('label', { for: 'mia-parola' }, 'La tua parola'), h('div', {}, parola),
            azioni(h('button.secondo', { type: 'submit' }, 'Controlla'))), esito, azioni(primo('Fatto', finito)));
      };
      mostra(box, d.titolo, h('p.guida', {}, d.testo), azioni(primo('Provo qui', scrivi), secondo('La faccio a mente', finito)));
    }
  };

  // =============== sistema dei pioli ===============
  // disegni nostri, riquadro 40x40, nello stesso ordine di Lezioni.PIOLI
  const FORME = [
    '<path d="M17 15h6v21h-6zM11 36h18M20 15v-3"/><path d="M20 3c4 4 3 8 0 8s-4-4 0-8z"/>',
    '<path d="M6 12l7-3c1-7 14-7 14 2 0 6-9 8-11 13 7-3 13-3 19 0-2 8-9 12-17 12-8 0-13-4-13-9 4 3 8 3 11 0"/><circle cx="17" cy="9" r=".8"/>',
    '<path d="M20 4v34M8 6v10c0 5 5 8 12 8s12-3 12-8V6M5 10l3-4 3 4M17 8l3-4 3 4M29 10l3-4 3 4"/>',
    '<path d="M10 4v34M10 22h21v16M10 6h6v16"/>',
    '<path d="M13 37c-2-6-6-9-8-14 2-2 5 0 7 3V10c0-3 4-3 4 0v10V6c0-3 4-3 4 0v14V8c0-3 4-3 4 0v13l1-8c1-3 5-2 4 1l-1 13c0 5-2 8-4 11z"/>',
    '<circle cx="19" cy="27" r="9"/><path d="M10 27C10 14 18 6 29 4M29 4c-2 5-6 6-10 4"/>',
    '<path d="M9 8h24L21 37M15 37h12"/><path d="M4 15c0-8 11-8 11 0zM9 8v1"/>',
    '<circle cx="20" cy="27" r="10"/><circle cx="20" cy="11" r="7"/><circle cx="17" cy="10" r=".8"/><circle cx="23" cy="10" r=".8"/><circle cx="20" cy="26" r=".8"/>',
    '<circle cx="19" cy="13" r="10"/><path d="M29 13c0 12-4 18-11 25M19 23l-2 4h5z"/>',
    '<path d="M5 4v10c0 5 8 5 8 0V4M9 4v34"/><circle cx="28" cy="21" r="10"/><circle cx="28" cy="21" r="5"/>'
  ];
  const forma = i => disegno(`<svg viewBox="0 0 40 40" aria-hidden="true"><g class="oggetto">${FORME[i]}</g></svg>`);
  const griglia = (quanti = 10) => h('ul.pioli', {}, L.PIOLI.slice(0, quanti).map(([nome], i) => h('li', {}, h('strong', {}, String(i + 1)), forma(i), h('span', {}, nome))));
  const cartelloPiolo = (i, cosa) => h('div.luogo', {}, forma(i), h('div', {}, h('div', {}, `${i + 1}: ${L.PIOLI[i][0]}`), cosa && h('div', {}, cosa[1] && figura(cosa[1]), ' ', cosa[0])));
  function appendi(box, cose, fine) {
    let k = 0;
    const passo = () => {
      const c = cose[k], nome = L.PIOLI[k][0], idea = h('p.spiega', { role: 'status', hidden: true });
      let n = Math.floor(Math.random() * L.AZIONI.length);
      mostra(box, `Aggancia «${c[0]}»`, h('p.guida', {}, `Cosa ${k + 1} di ${cose.length}. Guarda il piolo e la cosa insieme: che cosa succede?`), cartelloPiolo(k, c), idea,
        azioni(primo('Vedo la scena, avanti', () => { ++k < cose.length ? passo() : fine(); }),
          secondo('Dammi un’idea', () => { idea.hidden = false; idea.textContent = `Prova così: «${nome}» ${L.AZIONI[n++ % L.AZIONI.length]} «${c[0]}».`; })));
    };
    passo();
  }
  const AL = 'che cosa c’è al numero';
  const suiPioli = cose => cose.map((c, i) => [String(i + 1), Array.isArray(c) ? c[0] : c]);
  const chiediPioli = (box, cose, scegli, fine) => interroga(box, { coppie: suiPioli(cose), sotto: AL, scegli, fine });
  const studiaNumerate = (box, lista, testi, secondi, fine) => G.studia(box, { titolo: testi.titolo, testo: testi.testo, parole: lista, sopra: testi.sopra, etichette: lista.map((_, i) => testi.pioli ? `${i + 1}, ${L.PIOLI[i][0]}` : String(i + 1)), secondi: secondi(TEMPO_STUDIO), fine: sec =>
    G.pausa(box, () => chiediPioli(box, lista, false, r => fine(r, sec, x => esitoRighe(box, { r, ...x })))) });

  const pioli = {
    livelli: ['Cinque pioli con le figure, scegli', 'Dieci pioli con le figure, scrivi', 'Dieci pioli, solo parole'],
    titoloGioco: 'Appendi ai pioli', testoGioco: '', riprova: 'Riprova con altre cose',
    cosa: 'risposte', tempo: 'per studiare', diverso: 'Le cose erano diverse ma dello stesso tipo',
    meglio: 'Bel passo avanti. I pioli restano: la prossima lista è già più facile.',
    uguale: 'Capita all’inizio, perché i pioli sono nuovi. Ripassali e riprova.',
    esempio: d => h('figure.scena', {}, griglia(), h('figcaption', {}, d.didascalia)),
    sfida(box, giro, secondi, fine) { studiaNumerate(box, L.pioli.liste[giro % 2], { titolo: 'Guarda le dieci cose', testo: 'Ognuna ha il suo numero. Ricordale come faresti di solito.' }, secondi, fine); },
    gioco(box, n, giro, secondi, fine) {
      if (n === 2) return studiaNumerate(box, L.pioli.gioco[2][giro % 2], { titolo: 'Livello 3: appendi tutto', testo: 'Per ogni riga fai una scena tra il piolo e la parola.', pioli: true }, secondi, fine);
      const cose = L.pioli.gioco[n][giro % 2];
      appendi(box, cose, () => chiediPioli(box, cose, n === 0, r => fine(r, 0, x => esitoRighe(box, { r, ...x }))));
    },
    guidato(box, { t, salva, finito }) {
      const d = L.pioli.guidato;
      const impara = () => mostra(box, 'Prima impara i pioli', h('p.guida', {}, 'Guardali uno alla volta e di’ a voce numero e oggetto.'), griglia(),
        h('ol.regole', {}, L.PIOLI.map(([nome, perche]) => h('li', {}, h('strong', {}, `${nome}. `), perche))),
        azioni(primo('Ora interrogami sui pioli', prova)));
      const prova = () => interroga(box, { coppie: casuali(10, 4).map(i => [String(i + 1), L.PIOLI[i][0].split(' ')[0]]), sotto: 'quale oggetto è il numero', scegli: true, fine: r =>
        mostra(box, r.giuste === r.totale ? 'I pioli ci sono' : 'Ripassali ancora un momento', h('p.voto', {}, h('strong', {}, String(r.giuste)), ` su ${r.totale}`), griglia(),
          azioni(primo('Aggancia le prime cose', () => scegli(0)), r.giuste < r.totale && secondo('Riprova sui pioli', prova))) });
      const scegli = i => {
        const s = d.scelte[i];
        G.scelta(box, { titolo: `Al numero ${s.n + 1} aggancia «${s.cosa}»`, prima: cartelloPiolo(s.n, [s.cosa]), opzioni: s.opzioni, fine: () => i ? scrivi(0) : scegli(1) });
      };
      const scrivi = i => {
        const k = i + 2, c = d.cose[k];
        const campo = h('textarea', { id: 'frase', rows: '3', maxlength: '200', value: t.frasi[i] || '' }), esito = h('p.esito', { role: 'status' });
        mostra(box, i ? 'Ancora tu' : 'Adesso inventala tu', h('p.guida', {}, `Aggancia «${c}». Scrivi una frase corta: che cosa succede?`), cartelloPiolo(k, [c]),
          h('label', { for: 'frase' }, 'La tua scena'), campo, esito,
          azioni(primo('Avanti', () => {
            if (!campo.value.trim()) { esito.textContent = 'Scrivi anche solo tre parole. Se non ti viene niente, premi «Dammi un’idea».'; campo.focus(); return; }
            while (t.frasi.length < i) t.frasi.push('');
            t.frasi[i] = campo.value.trim().slice(0, 200); salva(); i < 2 ? scrivi(i + 1) : ricorda();
          }), secondo('Dammi un’idea', () => { campo.value = d.idee[i]; esito.textContent = 'Puoi tenerla così o cambiarla.'; campo.focus(); })));
      };
      const ricorda = () => mostra(box, 'Pronto per le domande', h('p.guida', {}, 'Ripensa alle cinque scene. Ti chiedo i numeri in ordine sparso.'), azioni(primo('Interrogami', () =>
        chiediPioli(box, d.cose, false, r => finito(r.giuste === 5 ? 'Ogni cosa al suo piolo!' : 'I ganci ci sono',
          r.giuste === 5 ? 'Cinque su cinque, in ordine sparso.' : `${r.giuste} su 5. Dove hai sbagliato, rendi la scena più strana.`)))));
      impara();
    },
    usala(box, { t, salva, finito, carta }) {
      const d = L.pioli.usala;
      const lista = () => G.raccogli(box, { titolo: 'Che cosa ti serve?', testo: 'Da 3 a 10 cose. Non scrivere cose private: chi usa questo computer può leggerle.', spazi: false, minimo: 3, massimo: 10, iniziali: t.miaLista, bottone: 'Appendile ai pioli', fine: voci =>
        appendi(box, voci.map(v => [v]), () => mostra(box, 'Vuoi che te la richieda?', h('p.guida', {}, 'Se ti serve anche nei prossimi giorni, la metto nel ripasso.'),
          h('ol.elenco', {}, voci.map((v, i) => h('li', {}, `${L.PIOLI[i][0]}: ${v}`))),
          azioni(primo('Sì, chiedimela domani', () => { t.miaLista = voci; salva(); carta(true); finito(); }),
            secondo('No, mi serve solo oggi', () => { t.miaLista = []; carta(false); finito(); })))) });
      mostra(box, d.titolo, h('p.guida', {}, d.testo), azioni(primo('Scrivo la mia lista', lista), secondo('La faccio a mente', finito)));
    }
  };

  // =============== elaborazione ===============
  const risposteDi = f => f[2].split('|');
  const eGiusta = (data, f) => !!data && risposteDi(f).some(a => giustaScritta(data, a));
  // domande sui fatti, in ordine sparso
  function domandeFatti(box, fatti, fine) {
    const ordine = mescola(fatti), righe = [];
    const domanda = () => {
      const i = righe.length;
      if (i === ordine.length) return fine({ giuste: righe.filter(x => x.ok).length, totale: ordine.length, ordine: 0, righe });
      const f = ordine[i];
      const segna = data => { righe.push({ q: f[1], a: risposteDi(f)[0], data, ok: eGiusta(data, f) }); domanda(); };
      const campo = h('input', { type: 'text', id: 'risposta', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '40', enterkeyhint: 'next' });
      mostra(box, `Domanda ${i + 1} di ${ordine.length}`, h('p.quesito.lungo', {}, f[1]), h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); segna(campo.value.trim()); } },
        h('label', { for: 'risposta' }, 'La tua risposta, anche una parola sola'), h('div', {}, campo),
        azioni(h('button.primo', { type: 'submit' }, 'Avanti'), secondo('Non lo so', () => segna('')))));
      campo.focus({ preventScroll: true });
    };
    domanda();
  }
  // un fatto alla volta: chiediti perché, scrivi, confronta, valutati
  function spiega(box, fatti, fine) {
    let k = 0;
    const inizio = Date.now();
    const passo = () => {
      if (k === fatti.length) return fine(Math.round((Date.now() - inizio) / 1000));
      const f = fatti[k], campo = h('textarea', { id: 'perche', rows: '2', maxlength: '200' }), dopo = h('div', { role: 'status' });
      const avanti = () => { k++; passo(); };
      const tasti = azioni(primo('Confronta con la spiegazione', () => {
        campo.readOnly = true;
        dopo.replaceChildren(h('p.spiega', {}, f[3]), h('p', {}, h('strong', {}, 'La tua aveva l’idea principale?')));
        tasti.replaceChildren(...['Sì', 'In parte', 'No'].map(v => secondo(v, () => {
          if (v === 'Sì') return avanti();
          dopo.replaceChildren(h('p.spiega', {}, f[3]), h('p', {}, 'Va bene così. Ripeti la causa a voce con parole tue, poi vai avanti.'));
          const b = primo('L’ho ripetuta, avanti', avanti); tasti.replaceChildren(b); b.focus();
        })));
        tasti.querySelector('button').focus();
      }));
      mostra(box, `Perché? (${k + 1} di ${fatti.length})`, h('p.quesito.lungo', {}, f[0]),
        h('label', { for: 'perche' }, 'Secondo te, perché? Scrivi o pensa la risposta'), campo, dopo, tasti);
    };
    passo();
  }
  const elencoFatti = (box, fatti, secondi, fine) => {
    const tempo = h('div'), vai = () => { const s = passati(); UI.ferma(); fine(s); };
    mostra(box, 'Leggi i dieci fatti', h('p.guida', {}, 'Ricordali come faresti di solito.'), tempo, h('ol.fatti', {}, fatti.map(f => h('li', {}, f[0]))),
      azioni(primo('Li ho letti, nascondili', vai)));
    const passati = G.orologio(tempo, secondi, vai);
  };
  const elaborazione = {
    livelli: ['Scegli il perché giusto', 'Spiega cinque fatti con parole tue', 'Dieci fatti: spiega e poi rispondi'],
    titoloGioco: 'Il gioco dei perché', testoGioco: '', riprova: 'Riprova con altri fatti',
    cosa: 'risposte', tempo: 'per studiare', diverso: 'I fatti erano diversi, e spiegando hai usato di solito più tempo',
    meglio: 'Bel passo avanti. Chiedersi perché richiede tempo, ma dà al fatto un gancio.',
    uguale: 'Può capitare: alcuni fatti li sapevi già, altri no. Riprova con fatti nuovi.',
    esempio: d => h('figure.scena', {}, h('p.quesito.lungo', {}, 'Perché?'), h('figcaption', {}, d.didascalia)),
    sfida(box, giro, secondi, fine) {
      const fatti = L.elaborazione.liste[giro % 2];
      elencoFatti(box, fatti, secondi(TEMPO_STUDIO), sec => G.pausa(box, () => domandeFatti(box, fatti, r => fine(r, sec, x => esitoRighe(box, { r, ...x })))));
    },
    gioco(box, n, giro, secondi, fine, t) {
      const esito = (r, sec) => fine(r, sec, x => esitoRighe(box, { r, ...x }));
      if (n === 0) {
        const fatti = mescola(L.elaborazione.pratica).slice(0, 4), righe = [];
        const una = i => {
          if (i === 4) return esito({ giuste: righe.filter(x => x.ok).length, totale: 4, ordine: 0, righe }, 0);
          const f = fatti[i];
          G.scelta(box, { titolo: `Perché? (${i + 1} di 4)`, testo: f[0], opzioni: [
            { testo: f[3], ok: true, perche: 'Giusto.' },
            ...[f[4], f[5]].map(v => ({ testo: v, perche: 'Questa non è la causa. Pensa a che cosa sai già.' }))
          ], fine: subito => { righe.push({ q: f[0], a: f[3], data: '', ok: subito }); una(i + 1); } });
        };
        return una(0);
      }
      // al livello 3 la prima volta si usa la lista che non è servita alla sfida
      const lista = n === 1 ? mescola(L.elaborazione.pratica).slice(0, 5) : L.elaborazione.liste[(t.visteSfida + (t.record ? giro : 0)) % 2];
      spiega(box, lista, sec => G.pausa(box, () => domandeFatti(box, lista, r => esito(r, sec))));
    },
    guidato(box, { t, salva, finito }) {
      const f = L.elaborazione.pratica;
      const scegli = i => G.scelta(box, { titolo: `Perché? ${f[i][0]}`, opzioni: [
        { testo: f[i][3], ok: true, perche: 'Sì. Ora il fatto ha una causa a cui agganciarsi.' },
        ...[f[i][4], f[i][5]].map(v => ({ testo: v, perche: 'Questa non è la causa. Cerca qualcosa che sai già.' }))
      ], fine: () => i ? tocca() : scegli(1) });
      const tocca = () => spiega(box, [f[2]], () => mostra(box, 'Ora rispondi', h('p.guida', {}, 'Tre domande sui fatti appena spiegati.'), azioni(primo('Vai', () =>
        domandeFatti(box, f.slice(0, 3), r => finito(r.giuste === 3 ? 'Tre su tre!' : 'Il metodo è questo',
          r.giuste === 3 ? 'Hai dato a ogni fatto un perché, e sono rimasti.' : `${r.giuste} su 3. Dove non ti è venuto, ripeti la causa con parole tue.`))))));
      scegli(0);
    },
    usala(box, x) {
      mostra(box, L.elaborazione.usala.titolo, h('p.guida', {}, L.elaborazione.usala.testo),
        h('ul.elenco', {}, ['Perché l’acqua bolle prima con il coperchio sulla pentola?', 'Perché in quella riunione si è deciso così?', 'Perché quella regola di grammatica vale qui?'].map(i => h('li', {}, i))),
        azioni(primo('Scrivo i miei perché', () => mieCoppie(box, x)), secondo('Lo faccio a mente', x.finito)));
    }
  };

  // =============== pratica alternata ===============
  const FORMULE = [(a, b) => `(${a} + ${b}) × 2`, (a, b) => `${a} × ${b}`, (a, b) => `${a} × ${b} ÷ 100`, (a, b) => `(${a} + ${b}) ÷ 2`];
  const tra2 = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  // tipi: quale regola per ogni problema; ogni tipo usa le sue frasi senza ripeterle
  function problemi(tipi) {
    const frasi = L.alternata.problemi.map(mescola), usate = [0, 0, 0, 0];
    return tipi.map(tipo => {
      let a = tra2(3, 9), b = tra2(3, 9);
      if (a === b) b = a === 9 ? 4 : a + 1;
      if (tipo === 2) { a = 5 * tra2(2, 8); b = 20 * tra2(3, 15); }
      const testo = frasi[tipo][usate[tipo]++ % frasi[tipo].length].replace('{a}', a).replace('{b}', b);
      const opzioni = FORMULE.map(f => f(a, b));
      return { titolo: 'Quale calcolo serve?', q: testo, a: `${L.alternata.regole[tipo].nome}, ${opzioni[tipo]}`, giusta: v => v === opzioni[tipo],
        corpo: rispondi => h('div', {}, h('p.quesito.lungo', {}, testo), h('div.scelte', {}, opzioni.map(o => h('button.opzione.calcolo', { type: 'button', onclick: () => rispondi(o) }, o)))) };
    });
  }
  const mescolati = quanti => mescola(Array.from({ length: quanti }, (_, i) => i % 4));
  const regole = () => h('ul.date.regole-calcolo', {}, L.alternata.regole.map(r => h('li', {}, h('span', {}, h('strong', {}, r.nome), `: ${r.uso}`), h('strong', {}, r.forma))));
  function serie(box, tipi, secondi, fine) {
    const domande = problemi(tipi);
    aTempo(box, { quante: domande, secondi, domanda: x => x, fine: (r, sec) => fine(r, sec, x => esitoRighe(box, { r, ...x })) });
  }
  const conRegole = (box, titolo, testo, bottone, avanti) => mostra(box, titolo, h('p.guida', {}, testo), regole(), azioni(primo(bottone, avanti)));
  const alternata = {
    livelli: ['A blocchi: due problemi per tipo di fila', 'Mescolati: otto problemi', 'Mescolati: dieci problemi'],
    titoloGioco: 'Prima a blocchi, poi mescolati', testoGioco: '', riprova: 'Riprova con altri problemi',
    cosa: 'risposte', tempo: 'per rispondere', diverso: 'I problemi erano diversi ma delle stesse quattro regole',
    meglio: 'Bel passo avanti nel riconoscere la regola giusta.',
    uguale: 'Se conoscevi già bene le regole è normale. Il vantaggio di mescolare si cerca nel tempo, non in pochi minuti.',
    esempio: () => h('figure.scena', {}, h('div.tappe-tempo', {}, h('p', {}, 'A blocchi: AAA BBB CCC'), h('p', {}, h('strong', {}, 'Mescolati: B C A C A B'))), h('figcaption', {}, 'Le quattro regole di questa lezione:'), regole()),
    sfida(box, giro, secondi, fine) {
      conRegole(box, 'Quattro regole', 'Guardale: servono per i dieci problemi mescolati. Il tempo parte quando premi il pulsante.', 'Comincia', () => serie(box, mescolati(10), secondi(TEMPO_DOMANDE), fine));
    },
    gioco(box, n, giro, secondi, fine) {
      const tipi = n === 0 ? mescola([0, 1, 2, 3]).flatMap(t => [t, t]) : mescolati(n === 1 ? 8 : 10);
      conRegole(box, `Livello ${n + 1}`, n === 0 ? 'Due problemi dello stesso tipo, poi altri due.' : 'Ora sono mescolati. Prima di toccare, chiediti che cosa chiede.', 'Comincia', () => serie(box, tipi, secondi(TEMPO_DOMANDE), fine));
    },
    guidato(box, { finito }) {
      const d = L.alternata.guidato;
      const frase = i => G.scelta(box, { titolo: d.scelte[i].testo, opzioni: d.scelte[i].opzioni, fine: () => i + 1 < d.scelte.length ? frase(i + 1) : blocco() });
      const giro = (tipi, poi) => serie(box, tipi, 0, (r, sec, mostraEsito) => poi(r, mostraEsito));
      const blocco = () => conRegole(box, 'Prima a blocchi', 'Tre problemi dello stesso tipo. Nota quanto poco devi pensare alla scelta.', 'Comincia', () => { const t = tra2(0, 3); giro([t, t, t], (r, mostraEsito) =>
        mostraEsito({ titolo: 'Blocco finito', avanti: azioni(primo('Ora mescolati', mix)) })); });
      const mix = () => conRegole(box, 'Ora mescolati', 'Quattro problemi, uno per tipo. Qui la scelta è la parte difficile.', 'Comincia', () => giro(mescola([0, 1, 2, 3]), r =>
        finito(r.giuste === 4 ? 'Le hai riconosciute tutte' : 'Hai sentito la differenza', `${r.giuste} su 4 mescolati. A ogni problema hai dovuto scegliere la regola: è questo che si allena.`)));
      frase(0);
    },
    usala(box, { finito }) {
      const d = L.alternata.usala;
      mostra(box, d.titolo, h('p.guida', {}, d.testo), h('ul.elenco', {}, d.idee.map(i => h('li', {}, i))), azioni(primo('Ho scelto cosa mescolare', finito), secondo('Lo faccio più tardi', finito)));
    }
  };

  // =============== acronimi e frasi ===============
  const lettera = p => Risposte.norma(p).charAt(0);
  const sigla = lista => lista.map(p => p.trim()[0].toUpperCase()).join('');
  // vale una parola con quelle lettere, oppure una frase con le iniziali in ordine
  function vaBene(testo, lista) {
    const pulito = String(testo).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const parole = pulito.split(/[^a-z0-9]+/).filter(Boolean), s = lista.map(lettera).join('');
    return (parole.length === 1 && parole[0] === s) || parole.map(p => p[0]).join('') === s;
  }
  // una schermata per ogni gruppo: crea la sigla o la frase
  function crea(box, { gruppi, secondi, fine, iniziali = [], scritte }) {
    const inizio = Date.now();
    let k = 0;
    const passo = () => {
      const [lista, idea] = gruppi[k], tempo = h('div'), esito = h('p.esito', { role: 'status' });
      const campo = h('input', { type: 'text', id: 'sigla', autocomplete: 'off', spellcheck: 'false', maxlength: '200', value: iniziali[k] || '' });
      campo.addEventListener('input', () => { const ok = vaBene(campo.value, lista); esito.className = ok ? 'esito bene' : 'esito'; esito.textContent = ok ? '✓ Le iniziali tornano.' : ''; });
      const avanti = () => { UI.ferma(); if (scritte) scritte[k] = campo.value.trim(); ++k < gruppi.length ? passo() : fine(Math.round((Date.now() - inizio) / 1000)); };
      mostra(box, gruppi.length > 1 ? `Gruppo ${k + 1} di ${gruppi.length}` : 'Crea la sigla', h('p.guida', {}, `Iniziali: ${sigla(lista).split('').join(' ')}. Inventa una parola o una frase, poi imparala. Puoi anche solo pensarla.`), tempo,
        h('ol.parole.uno', {}, lista.map(p => h('li', {}, h('strong.iniziale', {}, p[0].toUpperCase()), p.slice(1)))),
        h('form.riga-scrivi', { onsubmit: e => { e.preventDefault(); avanti(); } }, h('label', { for: 'sigla' }, 'La tua parola o frase'), h('div', {}, campo), esito,
          azioni(h('button.primo', { type: 'submit' }, 'La so, nascondi'), idea && secondo('Dammi un’idea', () => { campo.value = idea; campo.dispatchEvent(new Event('input')); campo.focus(); }))));
      if (secondi) G.orologio(tempo, secondi, avanti);
    };
    passo();
  }
  function ricostruisci(box, lista, sec, fine, testo = 'Ripensa alla tua parola o frase. Una lettera alla volta, scrivi le cose nell’ordine.') {
    G.pausa(box, () => G.raccogli(box, { titolo: 'Ricostruisci la lista', testo, fine: date => {
      const r = Risposte.confronta(date, lista);
      fine(r, sec, x => G.esitoParole(box, { lista, r, ...x }));
    } }));
  }
  const acronimi = {
    livelli: ['Quattro cose, una parola', 'Sei cose, una frase', 'Dieci cose, due frasi'],
    titoloGioco: 'Crea la sigla', testoGioco: '', riprova: 'Riprova con un’altra lista',
    cosa: 'parole', tempo: 'per studiare', diverso: 'Le cose erano diverse, e per inventare le frasi hai avuto tempo a parte',
    meglio: 'Bel passo avanti. La sigla ti dice anche quante cose sono.',
    uguale: 'Può capitare: inventare una frase chiede attenzione. Le prove su questa tecnica sono poche.',
    esempio: d => h('figure.scena', {}, h('p.numero', {}, 'LUPO'), h('figcaption', {}, d.didascalia)),
    sfida(box, giro, secondi, fine) {
      const lista = L.acronimi.liste[giro % 2];
      G.studia(box, { titolo: 'Guarda le dieci cose', testo: 'Ricordale in ordine, come faresti di solito.', parole: lista, etichette: lista.map((_, i) => String(i + 1)), secondi: secondi(TEMPO_STUDIO), fine: sec =>
        ricostruisci(box, lista, sec, fine, 'Scrivile tutte, se riesci nell’ordine. Accenti e maiuscole non contano.') });
    },
    gioco(box, n, giro, secondi, fine) {
      const gruppi = L.acronimi.gioco[n][giro % 3];
      crea(box, { gruppi, secondi: n === 2 ? secondi(TEMPO_STUDIO) : 0, fine: sec => ricostruisci(box, gruppi.flatMap(g => g[0]), sec, fine) });
    },
    guidato(box, { t, salva, finito }) {
      const d = L.acronimi.guidato;
      const pronta = () => mostra(box, `La parola è ${d.parola.sigla}`, h('p.guida', {}, 'Cinque cose da portare fuori. Leggi le iniziali: fanno una parola che hai già.'),
        h('ol.parole.uno', {}, d.parola.lista.map(p => h('li', {}, h('strong.iniziale', {}, p[0].toUpperCase()), p.slice(1)))),
        azioni(primo('Nascondi e interrogami', () => ricostruisci(box, d.parola.lista, 0, (r, sec, mostraEsito) => mostraEsito({ titolo: 'La parola ti guida', avanti: azioni(primo('Ora la frase la fai tu', tua)) })))));
      const tua = () => crea(box, { gruppi: [[d.frase.lista, d.frase.idea]], iniziali: t.frasi, scritte: t.frasi, fine: () => { salva(); ricostruisci(box, d.frase.lista, 0, (r, sec, mostraEsito) =>
        mostraEsito({ titolo: r.giuste === r.totale ? 'Lista ricostruita' : 'Quasi', avanti: azioni(primo('Finisco l’esercizio', () => finito('Due modi, stessa idea', 'Una parola quando le lettere la permettono, una frase quando non la permettono.'))) })); } });
      pronta();
    },
    usala(box, { t, salva, finito, carta }) {
      const d = L.acronimi.usala;
      const lista = () => G.raccogli(box, { titolo: 'Scrivi la tua lista', testo: 'Da 3 a 8 cose. Non scrivere cose private: chi usa questo computer può leggerle.', spazi: false, minimo: 3, massimo: 8, iniziali: t.miaLista.slice(0, 8), bottone: 'Crea la sigla', fine: voci =>
        crea(box, { gruppi: [[voci]], fine: () => mostra(box, 'Vuoi che te la richieda?', h('p.guida', {}, `Se la lista ti serve anche nei prossimi giorni, la metto nel ripasso. Le iniziali sono ${sigla(voci)}.`),
          h('ol.elenco', {}, voci.map(v => h('li', {}, v))),
          azioni(primo('Sì, chiedimela domani', () => { t.miaLista = voci; salva(); carta(true); finito(); }),
            secondo('No, mi serve solo oggi', () => { t.miaLista = []; carta(false); finito(); }))) }) });
      mostra(box, d.titolo, h('p.guida', {}, d.testo), azioni(primo('Scrivo la mia lista', lista), secondo('La faccio a mente', finito)));
    }
  };

  // carta del ripasso: scrivi una parola per il numero
  function cartaParola(box, { carta, sopra, fine }) {
    let aiutato = false;
    const campo = h('input', { type: 'text', id: 'parola', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '30' });
    const avviso = h('p.esito', { role: 'status' });
    mostra(box, carta.domanda, h('p.guida', {}, sopra),
      h('form.riga-scrivi', { onsubmit: e => {
        e.preventDefault();
        if (Fonetica.numero(campo.value) === null) { avviso.textContent = 'Scrivi una parola italiana, con sole lettere.'; campo.focus(); return; }
        const ok = Fonetica.numero(campo.value) === carta.numero, parola = campo.value.trim();
        fine(ok, aiutato, x => mostra(box, ok ? 'Lo ricordi' : 'Da ripassare', h('p.guida', {}, ok ? giudizio(parola, carta.numero) : `${giudizio(parola, carta.numero)} Per esempio: «${L.PAROLE_NUMERI[+carta.numero]}».`), x.extra, x.avanti));
      } }, h('label', { for: 'parola' }, 'La tua parola'), h('div', {}, campo), avviso,
        azioni(h('button.primo', { type: 'submit' }, 'Controlla'), secondo('Dammi un aiuto', e => { aiutato = true; avviso.textContent = carta.aiuto; e.currentTarget.remove(); campo.focus(); }))));
    campo.focus({ preventScroll: true });
  }

  return { palazzo, richiamo, dilazionata, fonetico, pioli, elaborazione, alternata, acronimi, cartaParola, cartaCoppie };
})();
