'use strict';
/* Probabilità sulle macchinette (simulazione) e tracker a punteggio. */

// [moltiplicatore della puntata, peso]. I pesi si scalano sul ritorno medio scelto. Sono profili di esempio, non di un gioco preciso.
const PROFILI = {
  bassa: ['Vince spesso, poco alla volta', [[.5, .10], [1, .08], [2, .07], [5, .04], [10, .018], [50, .0022]]],
  media: ['Una via di mezzo', [[.5, .08], [1, .06], [2, .05], [5, .03], [20, .01], [100, .0015]]],
  alta: ['Vince di rado, ma cifre più alte', [[.5, .07], [1, .05], [3, .03], [10, .012], [50, .003], [500, .0004]]]
};
const TIPI = { awp: ['Slot da bar o tabacchi (AWP)', 65], vlt: ['VLT in sala', 83], online: ['Slot online', 95] };

function simulaSlot({ soldi, punt, giri, rtp, profilo, cifre, prove = 4000 }) {
  const tab = PROFILI[profilo][1], k = rtp / 100 / tab.reduce((s, [m, p]) => s + m * p, 0);
  let c = 0; const cum = tab.map(([m, p]) => [c += p * k, m * punt]);
  let sopra = 0, finiti = 0, somma = 0; const presi = cifre.map(() => 0), fine = [];
  for (let i = 0; i < prove; i++) {
    let s = soldi, max = soldi;
    for (let g = 0; g < giri && s >= punt; g++) {
      s -= punt; const r = Math.random();
      if (r < c) for (const [q, v] of cum) if (r < q) { s += v; break; }
      if (s > max) max = s;
    }
    if (s > soldi) sopra++; if (s < punt) finiti++;
    somma += s; fine.push(s); cifre.forEach((x, j) => { if (max >= x) presi[j]++; });
  }
  fine.sort((a, b) => a - b);
  // tetto matematico: con un gioco a perdere non si arriva a T partendo da S più spesso di S/T
  return { sopra: sopra / prove, finiti: finiti / prove, media: somma / prove, meta: fine[prove >> 1], cifre: cifre.map((x, j) => [x, Math.min(presi[j] / prove, soldi / x)]), vincita: c };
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
    const q = simulaSlot({ soldi: s, punt: p, giri: N, rtp: r, profilo: prof.value, cifre });
    out.textContent = '';
    out.append(el('div', { c: 'eroe prob' }, el('p', {}, nome.value.trim() || 'Questa macchinetta'), el('div', { c: 'grande' }, circa(q.sopra)), el('p', {}, 'probabilità di uscire in vincita dopo ' + N + ' giri'),
      el('p', {}, el('b', {}, circa(1 - q.sopra) + ' di uscire in pari o in perdita')), el('p', {}, circa(q.finiti) + ' di finire tutti i soldi prima'),
      el('p', {}, 'Con ' + eur(s) + ' torni a casa in media con ' + eur(Math.round(q.media)) + '. Una volta su due, con ' + eur(Math.round(q.meta)) + ' o meno.')),
      card(el('h2', {}, '💶 Probabilità di arrivare a una cifra'), q.cifre.map(([t, pr]) => el('div', { style: 'margin-bottom:10px' }, el('div', { c: 'riga', style: 'border:0;padding:0' }, el('span', {}, (t === x ? '🎯 ' : '') + eur(t)), el('b', {}, circa(pr))), el('div', { c: 'barra' }, el('i', { style: 'width:' + pr * 100 + '%' })))),
        el('p', { c: 'mut' }, 'Vale solo se ti fermi appena ci arrivi.' + (x ? ' Tetto matematico per ' + eur(x) + ': mai più del ' + percVera(s / x) + '.' : ''))),
      card(el('p', { c: 'mut' }, 'Stima su 4000 serate simulate. Il produttore non dice quanto spesso escono le singole vincite: il profilo scelto è un esempio. Nessun orario, sala o «macchina calda» cambia questi numeri.')),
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
    el('p', { c: 'mut' }, 'Un punteggio alto vuol dire che ti controlli, non che conviene giocare.')));
  if (!l.length) return;
  if (l.length > 1) metti(card(el('h2', {}, 'Come va nel tempo'), linea([{ v: l.map(x => puntiVoto(x.v)), c: 'var(--acc)' }])));
  const per = [...new Set(l.map(x => x.nome))].map(n => { const q = l.filter(x => x.nome === n); return [n, q.length, Math.round(q.reduce((s, x) => s + puntiVoto(x.v), 0) / q.length)]; }).sort((a, b) => b[2] - a[2]);
  metti(card(el('h2', {}, 'Dove ti controlli di più e di meno'), per.map(([n, q, p]) => el('div', { c: 'riga' }, el('span', {}, n, el('br'), el('span', { c: 'mut' }, q + (q === 1 ? ' voto' : ' voti'))), el('b', {}, p + ' / 100')))),
    card(el('h2', {}, 'Voti dati'), [...l].reverse().slice(0, 20).map(x => el('div', { c: 'riga' }, el('span', {}, x.nome + ' · ' + new Date(x.t).toLocaleDateString('it-IT')), el('span', {}, el('b', {}, puntiVoto(x.v) + ' '), bott('🗑️', async () => { if (!confirm('Cancello questo voto?')) return; D.voti = D.voti.filter(y => y !== x); await salva(); disegna(); }, 'mini'))))));
}
