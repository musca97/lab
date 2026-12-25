'use strict';
/* Probabilità sulle macchinette (conto esatto) e tracker a punteggio. */

// [moltiplicatore della puntata, peso]. I pesi si scalano sul ritorno medio scelto. Sono profili di esempio, non di un gioco preciso.
const PROFILI = {
  bassa: ['Vince spesso, poco alla volta', [[.5, .10], [1, .08], [2, .07], [5, .04], [10, .018], [50, .0022]]],
  media: ['Una via di mezzo', [[.5, .08], [1, .06], [2, .05], [5, .03], [20, .01], [100, .0015]]],
  alta: ['Vince di rado, ma cifre più alte', [[.5, .07], [1, .05], [3, .03], [10, .012], [50, .003], [500, .0004]]]
};
const TIPI = { awp: ['Slot da bar o tabacchi (AWP)', 65], vlt: ['VLT in sala', 83], online: ['Slot online', 95] };

/* Conto esatto, senza numeri a caso: si segue la probabilità di ogni somma possibile, un giro dopo l'altro.
   I soldi si contano in mezze puntate, perché le vincite dei profili sono tutte multipli di mezza puntata. */
const TROPPO = 2e7; // oltre, il conto sarebbe lento sul telefono: si mostra il tetto soldi ÷ cifra, che è un limite matematico
function contaSlot({ soldi, punt, giri, rtp, profilo, cifre }) {
  const tab = PROFILI[profilo][1], k = rtp / 100 / tab.reduce((s, [m, p]) => s + m * p, 0);
  const salto = tab.map(([m]) => Math.round(m * 2) - 2), prob = tab.map(([, p]) => p * k), perde = 1 - prob.reduce((a, b) => a + b, 0);
  const resto = 2 * soldi % punt, parti = (2 * soldi - resto) / punt, basso = Math.max(0, parti - 2 * giri), vivo = Math.max(0, 2 - basso);
  // porta avanti le probabilità; chi arriva al tetto esce dal conto e finisce in «fuori». Con «cala» il tetto scende di una puntata a giro
  const segui = (alto, cala) => {
    const n = alto - basso, r = { fuori: 0, giocati: 0 }, L = salto.length, piu = Math.max(...salto);
    let ora = new Float64Array(n), poi = new Float64Array(n), a = parti - basso, b = a;
    ora[a] = 1;
    for (let g = 0; g < giri && a <= b; g++) {
      const tetto = cala ? n - 2 * (g + 1) : n, dopo = giri - 1 - g; let fuori = 0, giocati = 0;
      const na = Math.max(0, a - 2), nb = Math.min(tetto - 1, b + piu);
      for (let i = a; i <= b; i++) {
        const q = ora[i]; if (q === 0) continue;
        ora[i] = 0;
        if (i < vivo) { poi[i] += q; continue; }
        if (q < 1e-15) { if (i < tetto) poi[i] += q; else fuori += q; continue; }
        giocati += q; if (i - 2 < tetto) poi[i - 2] += q * perde; else fuori += q * perde;
        for (let x = 0; x < L; x++) { const d = i + salto[x]; if (d < tetto) poi[d] += q * prob[x]; else fuori += q * prob[x]; }
      }
      r.fuori += fuori; r.giocati += giocati + fuori * dopo;
      const v = ora; ora = poi; poi = v; a = na; b = nb;
      while (b > a && ora[b] < 1e-17) { ora[b] = 0; b--; }
    }
    r.fine = ora; return r;
  };
  // da questo indice in su si esce in vincita anche perdendo tutti i giri che restano
  const f = segui(parti + 2 * giri + 1, true); let sopra = f.fuori, finiti = 0, somma = 0, meta = null;
  f.fine.forEach((q, i) => {
    if (!q) return;
    if (i > parti - basso) sopra += q; if (i < vivo) finiti += q;
    somma += q; if (meta === null && somma >= .5) meta = ((i + basso) * punt + resto) / 2;
  });
  return { sopra, finiti, media: soldi - punt * (1 - rtp / 100) * f.giocati, meta: meta === null ? soldi : meta,
    // [cifra, probabilità, è solo il tetto?]
    cifre: cifre.map(x => { const alto = Math.ceil((2 * x - resto) / punt); return (alto - basso) * giri > TROPPO ? [x, soldi / x, true] : [x, Math.min(segui(alto).fuori, soldi / x), false]; }) };
}
const circa = p => p < 0.001 ? 'meno di 0,1%' : p > 0.999 ? 'oltre 99,9%' : percVera(p);

function vistaMacchinetta(metti) {
  const campo = (t, e) => [el('label', { for: e.id }, t), e], nomi = k => [...new Set(D.giocate.map(g => g[k]).filter(Boolean))];
  const nome = el('input', { id: 'mnome', maxlength: 80, list: 'mnomi', autocomplete: 'off' }), sito = el('input', { id: 'msito', maxlength: 80, list: 'msiti', autocomplete: 'off' });
  const tipo = el('select', { id: 'mtipo' }, Object.entries(TIPI).map(([k, v]) => el('option', { value: k }, v[0])));
  const rtp = el('input', { id: 'mrtp', inputmode: 'decimal', value: '65' }), nota = el('p', { c: 'mut' });
  const prof = el('select', { id: 'mprof' }, Object.entries(PROFILI).map(([k, v]) => el('option', { value: k, selected: k === 'media' }, v[0])));
  const soldi = el('input', { id: 'msoldi', inputmode: 'decimal', placeholder: '20' }), punt = el('input', { id: 'mpunt', inputmode: 'decimal', value: '1' });
  const giri = el('input', { id: 'mgiri', type: 'number', min: 1, max: 3000, value: 200 }), cifra = el('input', { id: 'mcifra', inputmode: 'decimal', placeholder: 'es. 100' });
  const out = el('div', { 'aria-live': 'polite' });
  const cambia = () => {
    rtp.value = String(TIPI[tipo.value][1]);
    nota.textContent = tipo.value === 'online' ? '95 è solo un esempio: cerca «RTP» o «ritorno al giocatore» nelle informazioni del gioco e scrivilo qui.' : 'È il minimo di legge: ' + rtp.value + ' € su 100 giocati, in media su tantissime partite. Se sulla macchina c\'è un altro valore, scrivi quello.';
  };
  tipo.onchange = cambia; cambia();
  metti(el('h1', {}, '🎰 Che probabilità ho?'), el('form', { c: 'card', onsubmit: e => {
    e.preventDefault();
    const s = leggiEuro(soldi.value), p = leggiEuro(punt.value), N = Math.round(Number(giri.value)), r = Number(rtp.value.replace(',', '.')), x = cifra.value.trim() === '' ? null : leggiEuro(cifra.value);
    if (!s || !p || p > s) return toast('Controlla i soldi e la puntata.');
    if (!(N >= 1 && N <= 3000)) return toast('I giri vanno da 1 a 3000.');
    if (!(r >= 30 && r <= 99.9)) return toast('Il ritorno va da 30 a 99,9.');
    if (cifra.value.trim() !== '' && (x === null || x <= s)) return toast('La cifra da raggiungere deve superare i soldi messi.');
    const cifre = [...new Set([s * 1.5, s * 2, s * 5, s * 10, x].filter(Boolean).map(Math.round))].sort((a, b) => a - b);
    const q = contaSlot({ soldi: s, punt: p, giri: N, rtp: r, profilo: prof.value, cifre });
    out.textContent = '';
    out.append(el('div', { c: 'eroe prob' }, el('p', {}, nome.value.trim() || 'Questa macchinetta'), el('div', { c: 'grande' }, circa(q.sopra)), el('p', {}, 'probabilità di uscire in vincita dopo ' + N + ' giri'), disegnoProb(q.sopra, 'serate'),
      el('p', {}, el('b', {}, circa(1 - q.sopra) + ' di uscire in pari o in perdita')), el('p', {}, circa(q.finiti) + ' di finire tutti i soldi prima'),
      el('p', {}, 'Con ' + eur(s) + ' torni a casa in media con ' + eur(Math.round(q.media)) + '. Una volta su due, con ' + eur(Math.round(q.meta)) + ' o meno.')),
      card(el('h2', {}, '💶 Probabilità di arrivare a una cifra'), q.cifre.map(([t, pr, tetto]) => el('div', { style: 'margin-bottom:10px' }, el('div', { c: 'riga', style: 'border:0;padding:0' }, el('span', {}, (t === x ? '🎯 ' : '') + eur(t)), el('b', {}, (tetto ? 'al massimo ' : '') + circa(pr))), el('div', { c: 'barra' }, el('i', { style: 'width:' + pr * 100 + '%' })))),
        el('p', { c: 'mut' }, 'Queste percentuali valgono se ti fermi appena arrivi alla cifra.' + (x ? ' Comunque giochi, per arrivare a ' + eur(x) + ' hai al massimo il ' + percVera(s / x) + '.' : ''))),
      card(el('p', { c: 'mut' }, 'Conto esatto sui numeri che hai scritto, senza simulazioni. Una cosa però non si sa, perché il produttore non la dice: ogni quanto esce ciascuna vincita. Lì usiamo un esempio, quello che scegli in «Come paga?», quindi la tua macchinetta può essere diversa. Nessun orario, sala o «macchina calda» cambia questi numeri.')),
      bott('✋ Mi fermo: fai la pausa', () => vai('freno'), 'p'),
      bott('Ho giocato: segna la giocata', () => { bozza = { gioco: tipo.value === 'online' ? 'Casinò online' : 'Slot / VLT', messo: s, nome: nome.value.trim(), sito: sito.value.trim() }; vista = 'nuova'; disegna(); scrollTo(0, 0); }));
    out.scrollIntoView({ block: 'start' });
  } },
    campo('A quale macchinetta giochi?', nome), el('datalist', { id: 'mnomi' }, nomi('nome').map(v => el('option', { value: v }))),
    campo('Su quale sito o in quale locale?', sito), el('datalist', { id: 'msiti' }, nomi('sito').map(v => el('option', { value: v }))),
    campo('Che tipo è?', tipo), campo('Ritorno medio su 100 € giocati (RTP)', rtp), nota, campo('Come paga?', prof),
    campo('Quanti soldi metti (€)', soldi), campo('Puntata per giro (€)', punt), campo('Quanti giri al massimo', giri), campo('Cifra che vorresti raggiungere (€, facoltativa)', cifra),
    el('button', { type: 'submit', c: 'p' }, 'Calcola')), out, bott('Altri giochi', () => vai('probabilita')));
}

/* ---------- tracker a punteggio ---------- */
const VOCI_VOTO = [
  ['🎮 Quanto ti sei divertito?', 'Per niente', 'Tantissimo'],
  ['🧭 Quanto hai rispettato la cifra decisa?', 'Per niente', 'Del tutto'],
  ['⏱️ Quanto hai rispettato il tempo deciso?', 'Per niente', 'Del tutto'],
  ['😌 Quanto eri calmo mentre giocavi?', 'Agitato', 'Calmissimo'],
  ['🚪 Quanto è stato facile smettere?', 'Difficilissimo', 'Facilissimo'],
  ['🧘 Quanto sei riuscito a non inseguire le perdite?', 'Per niente', 'Del tutto'],
  ['💡 Quanto erano chiare le regole e le probabilità?', 'Per niente', 'Chiarissime']
];
const PESI = [1, 2, 1, 1, 2, 2, 1]; // le voci sul controllo contano doppio
const puntiVoto = v => Math.round(v.reduce((s, x, i) => s + x * PESI[i], 0) / PESI.reduce((a, b) => a + b, 0) * 10);
const giudizio = n => n >= 75 ? '🟢 Hai il controllo' : n >= 50 ? '🟡 Attenzione' : '🔴 Il gioco ti sta guidando';
const pulisciVoti = l => (Array.isArray(l) ? l : []).filter(x => x && Number.isFinite(x.t) && Array.isArray(x.v) && x.v.length === VOCI_VOTO.length && x.v.every(n => Number.isInteger(n) && n >= 0 && n <= 10)).slice(-500).map(x => ({ t: x.t, nome: String(x.nome || '').slice(0, 80), v: [...x.v] }));

function vistaTracker(metti) {
  const l = [...D.voti].sort((a, b) => a.t - b.t);
  metti(el('h1', {}, '⭐ Tracker'));
  if (l.length) {
    const ult = l.slice(-5), m = Math.round(ult.reduce((s, x) => s + puntiVoto(x.v), 0) / ult.length);
    metti(el('div', { c: 'eroe' }, el('p', {}, 'Punteggio di controllo'), el('div', { c: 'grande' }, m + ' / 100'), el('p', {}, giudizio(m) + ' · media degli ultimi ' + ult.length + ' voti'), m < 50 ? el('p', {}, 'Parlarne aiuta: 800 558822, gratuito e anonimo.') : null));
  }
  const giochi = [...new Set(D.giocate.map(g => g.nome || g.gioco))];
  const ultima = ordinate().pop(), nome = el('input', { id: 'tnome', maxlength: 80, list: 'tnomi', autocomplete: 'off', value: ultima ? ultima.nome || ultima.gioco : null });
  const cur = VOCI_VOTO.map((v, i) => el('input', { id: 'v' + i, type: 'range', min: 0, max: 10, step: 1, value: 5 })), tot = el('p', { c: 'grande' });
  const conta = () => tot.textContent = puntiVoto(cur.map(c => Number(c.value))) + ' / 100';
  const righe = VOCI_VOTO.map(([d, a, b], i) => { const n = el('b', {}, '5'); cur[i].oninput = () => { n.textContent = cur[i].value; conta(); }; return [el('label', { for: 'v' + i }, d + ' ', n), cur[i], el('div', { c: 'riga mut', style: 'border:0;padding:0' }, el('span', {}, a), el('span', {}, b))]; });
  conta();
  metti(el('form', { c: 'card', onsubmit: async e => {
    e.preventDefault();
    D.voti.push({ t: Date.now(), nome: nome.value.trim() || 'Senza nome', v: cur.map(c => Number(c.value)) });
    await salva(); disegna(); scrollTo(0, 0); toast('Voto salvato.');
  } }, el('h2', {}, 'Dai un voto all\'ultima volta'), el('label', { for: 'tnome' }, 'Quale gioco?'), nome, el('datalist', { id: 'tnomi' }, giochi.map(g => el('option', { value: g }))), righe.flat(), tot, el('button', { type: 'submit', c: 'p' }, 'Salva il voto'),
    el('p', { c: 'mut' }, 'Un punteggio alto vuol dire che ti controlli bene. Non vuol dire che ti conviene giocare.')));
  if (!l.length) return;
  if (l.length > 1) metti(card(el('h2', {}, 'Come va nel tempo'), linea([{ v: l.map(x => puntiVoto(x.v)), c: 'var(--acc)' }])));
  const per = [...new Set(l.map(x => x.nome))].map(n => { const q = l.filter(x => x.nome === n); return [n, q.length, Math.round(q.reduce((s, x) => s + puntiVoto(x.v), 0) / q.length)]; }).sort((a, b) => b[2] - a[2]);
  metti(card(el('h2', {}, 'Dove ti controlli di più e di meno'), per.map(([n, q, p]) => el('div', { c: 'riga' }, el('span', {}, n, el('br'), el('span', { c: 'mut' }, q + (q === 1 ? ' voto' : ' voti'))), el('b', {}, p + ' / 100')))),
    card(el('h2', {}, 'Voti dati'), [...l].reverse().slice(0, 20).map(x => el('div', { c: 'riga' }, el('span', {}, x.nome + ' · ' + new Date(x.t).toLocaleDateString('it-IT')), el('span', {}, el('b', {}, puntiVoto(x.v) + ' '), bott('🗑️', async () => { if (!confirm('Cancello questo voto?')) return; D.voti = D.voti.filter(y => y !== x); await salva(); disegna(); }, 'mini'))))));
}
