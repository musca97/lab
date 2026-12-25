'use strict';
/* Schedine, allegati, domande, analisi degli errori, piano del budget e statistiche.
   Usa le funzioni di base definite in index.html. */

const ESITI = ['attesa', 'presa', 'persa'];
const SCOMMESSE = 'Scommesse sportive', LOTTO = 'Lotto e SuperEnalotto';
const MAX_ALLEGATI = 2500000; // caratteri totali: il browser ha uno spazio limitato
const DATI_OK = /^data:(image\/jpeg|application\/pdf|text\/plain);base64,[A-Za-z0-9+/=]*$/;
let corrente = null, passo = 0;

const testo = (x, n) => String(x || '').slice(0, n);
const siNo = x => x === true ? true : x === false ? false : null;
const quotaOk = q => Number.isFinite(q) && q >= 1.01 && q <= 100000;

const estrazioneOk = x => x && ['lotto', 'tutte', 'super'].includes(x.tipo) && Number.isInteger(x.n) && Number.isInteger(x.k) && x.n >= (x.tipo === 'super' ? 6 : 1) && x.n <= 20 && x.k >= 1 && x.k <= Math.min(x.n, x.tipo === 'super' ? 6 : 5) ? { tipo: x.tipo, n: x.n, k: x.k } : null;
function extraGiocata(g) {
  return {
    nome: testo(g.nome, 80), lezione: testo(g.lezione, 300),
    piano: siNo(g.piano), alzato: siNo(g.alzato), continuato: siNo(g.continuato), alcol: siNo(g.alcol),
    eventi: (Array.isArray(g.eventi) ? g.eventi : []).slice(0, 20).filter(Boolean).map(v => ({ e: testo(v.e, 80), p: testo(v.p, 40), q: quotaOk(v.q) ? v.q : null, esito: ESITI.includes(v.esito) ? v.esito : 'attesa', tutte: Array.isArray(v.tutte) && v.tutte.length > 1 && v.tutte.length <= 40 && v.tutte.every(quotaOk) ? [...v.tutte] : null })),
    sito: testo(g.sito, 80), vincita: intero(g.vincita), estrazione: estrazioneOk(g.estrazione),
    allegati: (Array.isArray(g.allegati) ? g.allegati : []).slice(0, 3).filter(a => a && DATI_OK.test(a.url)).map(a => ({ nome: testo(a.nome, 80), url: a.url }))
  };
}
function extraDati(d, s) {
  const b = d.budget;
  s.budget = b && intero(b.entrate) !== null ? { entrate: intero(b.entrate), spese: intero(b.spese) || 0, risparmio: intero(b.risparmio) || 0, volte: Math.min(60, Math.max(1, intero(b.volte) || 4)), minuti: Math.min(600, Math.max(5, intero(b.minuti) || 60)) } : null;
  s.voti = pulisciVoti(d.voti);
  s.check = (Array.isArray(d.check) ? d.check : []).filter(c => c && Number.isFinite(c.t)).slice(-200).map(c => ({ t: c.t, id: intero(c.id, 100) || 0, si: c.si === true }));
  return s;
}

const spazioUsato = senza => D.giocate.filter(g => g.id !== senza).reduce((s, g) => s + (g.allegati || []).reduce((t, a) => t + a.url.length, 0), 0);
const quotaTotale = ev => ev.length && ev.every(v => v.q) ? ev.reduce((p, v) => p * v.q, 1) : null;
const percento = x => x >= 10 ? Math.round(x) + '%' : x >= 0.1 ? x.toFixed(1).replace('.', ',') + '%' : 'meno di 0,1%';
const decimale = x => x.toLocaleString('it-IT', { maximumFractionDigits: 2 });

async function preparaFile(f) {
  const dataUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('Non riesco a leggere il file.')); r.readAsDataURL(blob); });
  if (f.type.startsWith('image/')) {
    let img;
    try { img = await createImageBitmap(f); } catch { throw new Error('Foto non leggibile: fai uno screenshot e carica quello.'); }
    const k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { nome: testo(f.name, 80), url: c.toDataURL('image/jpeg', .6) };
  }
  const pdf = f.type === 'application/pdf', txt = /\.(txt|csv)$/i.test(f.name) || f.type.startsWith('text/');
  if (!pdf && !txt) throw new Error('Carica una foto, un PDF o un file di testo.');
  if (f.size > 300000) throw new Error('File troppo grande (massimo 300 KB).');
  return { nome: testo(f.name, 80), url: await dataUrl(new Blob([f], { type: pdf ? 'application/pdf' : 'text/plain' })) };
}
function mostraAllegato(a) {
  if (!a.url.startsWith('data:image/')) { el('a', { href: a.url, download: a.nome || 'schedina' }).click(); return; }
  const v = el('div', { c: 'velo', onclick: () => v.remove() }, el('img', { src: a.url, alt: a.nome }), el('p', {}, 'Tocca per chiudere'));
  document.body.append(v);
}

/* ---------- nuova giocata ---------- */
function vistaNuova(metti) {
  const g = modifica ? D.giocate.find(x => x.id === modifica) : null, pre = g || bozza || {};
  let eventi = (pre.eventi || []).map(v => ({ ...v })), allegati = g ? [...g.allegati] : [], estrazione = g ? g.estrazione : null, quotaLetta = null;
  const locale = t => new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const inE = (id, v) => el('input', { id, inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00', value: v === undefined ? null : (v / 100).toFixed(2).replace('.', ',') });
  const messo = inE('messo', pre.messo), ripreso = inE('ripreso', g ? g.ripreso : undefined);
  const gioco = el('select', { id: 'gioco' }, GIOCHI.map(x => el('option', { selected: pre.gioco === x }, x)));
  const nomi = [...new Set(D.giocate.map(x => x.nome).filter(Boolean))];
  const nome = el('input', { id: 'nome', maxlength: 80, list: 'nomi', autocomplete: 'off', value: pre.nome || null });
  const sito = el('input', { id: 'sito', maxlength: 80, list: 'siti', autocomplete: 'off', value: pre.sito || null });
  const etNome = el('label', { for: 'nome' }, '');
  const quando = el('input', { id: 'quando', type: 'datetime-local', value: locale(g ? g.t : Date.now()), max: locale(Date.now() + G) });
  const min = el('input', { id: 'min', type: 'number', min: 0, max: 100000, value: g && g.min !== null ? g.min : null });
  const umore = el('select', { id: 'umore' }, el('option', { value: '' }, 'Non lo dico'), UMORI.map(x => el('option', { selected: pre.umore === x }, x)));
  const rinc = el('input', { type: 'checkbox', id: 'rinc', checked: !!(g && g.rincorsa) });
  const nota = el('input', { id: 'nota', maxlength: 200, value: g ? g.nota : null });
  const campo = (t, e) => [el('label', { for: e.id }, t), e];

  const vincita = inE('vincita', g && g.vincita !== null ? g.vincita : undefined);
  const lista = el('div', {}), riassunto = el('p', { c: 'mut' }), sched = el('div', { c: 'riquadro' }), prob = el('div', { 'aria-live': 'polite' }), numeri = el('div', { c: 'riquadro' });
  const aggiorna = () => {
    const qt = quotaTotale(eventi), m = leggiEuro(messo.value);
    if (qt && m) vincita.placeholder = (m * qt / 100).toFixed(2).replace('.', ',');
    riassunto.textContent = qt ? 'Quota totale ' + decimale(qt) + (quotaLetta && Math.abs(quotaLetta - qt) / qt > .02 ? ' · ⚠️ sulla schedina c\'è scritto ' + decimale(quotaLetta) + ': controlla partite e quote' : '') : eventi.length ? 'Scrivi tutte le quote per vedere la probabilità.' : '';
    const v = leggiEuro(vincita.value), c = gioco.value === SCOMMESSE ? cartaSchedina(eventi, m, v) : gioco.value === LOTTO && estrazione ? cartaLotto(estrazione, m, v) : null;
    prob.textContent = ''; if (c) prob.append(c);
  };
  const righe = () => {
    lista.textContent = '';
    eventi.forEach((v, i) => {
      const e = el('input', { maxlength: 80, placeholder: 'Partita o evento', 'aria-label': 'Evento ' + (i + 1), value: v.e, oninput: ev => v.e = ev.target.value });
      const p = el('input', { maxlength: 40, placeholder: 'Pronostico', 'aria-label': 'Pronostico', value: v.p, oninput: ev => v.p = ev.target.value });
      const q = el('input', { inputmode: 'decimal', placeholder: 'Quota', 'aria-label': 'Quota', value: v.q ? String(v.q).replace('.', ',') : '', oninput: ev => { const n = Number(ev.target.value.replace(',', '.')); v.q = quotaOk(n) ? n : null; aggiorna(); } });
      const s = el('select', { 'aria-label': 'Esito', onchange: ev => v.esito = ev.target.value }, [['attesa', 'In attesa'], ['presa', '✅ Presa'], ['persa', '❌ Persa']].map(([k, t]) => el('option', { value: k, selected: v.esito === k }, t)));
      const tutte = el('input', { placeholder: 'es. 1,85  3,40  4,20', 'aria-label': 'Quote di tutti gli esiti', value: v.tutte ? v.tutte.map(x => String(x).replace('.', ',')).join('  ') : '', oninput: ev => {
        const n = ev.target.value.trim().split(/[\s;/]+/).map(x => Number(x.replace(',', '.')));
        v.tutte = n.length > 1 && n.every(quotaOk) ? n : null;
        esitoTutte.textContent = !ev.target.value.trim() ? '' : (probEvento(v) || {}).preciso ? '✅ Probabilità di questo evento: ' + percVera(probEvento(v).p) : 'Scrivi tutte le quote, compresa la tua.'; aggiorna(); } });
      const esitoTutte = el('p', { c: 'mut' });
      lista.append(el('div', { c: 'evento' }, e, el('div', { c: 'tre' }, p, q, s),
        el('details', { open: !!v.tutte }, el('summary', {}, 'Calcolo più preciso'), el('p', { c: 'mut' }, 'Scrivi le quote di tutti gli esiti, per esempio 1, X e 2.'), tutte, esitoTutte), bott('Togli', () => { eventi.splice(i, 1); righe(); }, 'mini')));
    });
    aggiorna();
  };
  const incolla = el('textarea', { id: 'incolla', rows: 3, placeholder: 'Inter - Milan 1 1,85\nImporto 10,00\nVincita 18,50' });
  const applica = t => {
    const r = leggiSchedina(t);
    if (!r.eventi.length && r.messo === null && r.vincita === null) return false;
    eventi = [...eventi, ...r.eventi].slice(0, 20); quotaLetta = r.quota;
    if (r.messo !== null && !messo.value.trim()) messo.value = (r.messo / 100).toFixed(2).replace('.', ',');
    if (r.vincita !== null && !vincita.value.trim()) vincita.value = (r.vincita / 100).toFixed(2).replace('.', ',');
    righe(); toast('Letti ' + r.eventi.length + ' eventi. Controlla che sia tutto giusto.'); return true;
  };
  sched.append(el('h2', {}, '🎫 La schedina'), lista,
    bott('➕ Aggiungi evento', () => { if (eventi.length >= 20) return toast('Massimo 20 eventi.'); eventi.push({ e: '', p: '', q: null, esito: 'attesa', tutte: null }); righe(); }),
    el('details', { open: !g && !eventi.length }, el('summary', {}, 'Incolla il testo della schedina'), incolla,
      bott('Leggi il testo', () => { if (applica(incolla.value)) incolla.value = ''; else toast('Non trovo partite con le quote: scrivile a mano.'); })),
    riassunto);

  const fotine = el('div', { c: 'fotine' });
  const mostraFile = () => {
    fotine.textContent = '';
    allegati.forEach((a, i) => fotine.append(el('div', { c: 'fotina' },
      a.url.startsWith('data:image/') ? el('img', { src: a.url, alt: a.nome, onclick: () => mostraAllegato(a) }) : el('button', { type: 'button', c: 'mini', onclick: () => mostraAllegato(a) }, '📄 ' + a.nome),
      bott('✕', () => { allegati.splice(i, 1); mostraFile(); }, 'mini'))));
  };
  const file = el('input', { id: 'allega', type: 'file', multiple: true, accept: 'image/*,application/pdf,.txt,.csv', onchange: async ev => {
    for (const f of ev.target.files) {
      if (allegati.length >= 3) { toast('Massimo 3 file per giocata.'); break; }
      try {
        const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
        if (gioco.value === SCOMMESSE && (pdf || /\.(txt|csv)$/i.test(f.name))) {
          if (f.size > 1e7) throw new Error('File troppo grande (massimo 10 MB).');
          let t = ''; try { t = pdf ? await testoPdf(await f.arrayBuffer()) : await f.text(); } catch (e) { toast(e.message); }
          if (!applica(t)) toast('Non riesco a leggere le partite da questo file: incolla il testo o scrivile a mano.');
          if (f.size > 300000) continue; // letto, ma troppo grande da conservare
        }
        const a = await preparaFile(f);
        if (spazioUsato(g && g.id) + allegati.reduce((s, x) => s + x.url.length, 0) + a.url.length > MAX_ALLEGATI) throw new Error('Spazio per i file finito: togli qualche foto vecchia.');
        allegati.push(a);
      } catch (e) { toast(e.message); }
    }
    ev.target.value = ''; mostraFile();
  } });

  const avvisoNumeri = el('p', { c: 'mut' });
  const calc = calcolatoreEstrazione(estrazione, (x, avviso) => { estrazione = x; avvisoNumeri.textContent = avviso; aggiorna(); });
  numeri.append(calc.nodo, avvisoNumeri);
  const campoVincita = el('div', {}, campo('Vincita possibile (€)', vincita));
  const cambiaGioco = () => {
    const sc = gioco.value === SCOMMESSE;
    sched.hidden = !sc; numeri.hidden = gioco.value !== LOTTO; campoVincita.hidden = !sc && gioco.value !== LOTTO;
    if (gioco.value === LOTTO) calc.agg(); else aggiorna();
    etNome.textContent = sc ? 'Che schedina hai giocato? (un nome)' : gioco.value === 'Slot / VLT' || gioco.value === 'Casinò online' ? 'Quale slot o gioco?' : 'Quale gioco, di preciso?';
  };
  gioco.onchange = cambiaGioco; messo.oninput = vincita.oninput = aggiorna;
  righe(); mostraFile(); cambiaGioco();

  metti(el('h1', {}, g ? 'Modifica giocata' : 'Nuova giocata'),
    el('form', { c: 'card', onsubmit: async e => {
      e.preventDefault();
      const a = leggiEuro(messo.value), b = ripreso.value.trim() === '' ? 0 : leggiEuro(ripreso.value), t = new Date(quando.value).getTime();
      if (a === null || b === null) return toast('Scrivi le cifre così: 12,50');
      if (!a && !b) return toast('Scrivi quanto hai messo.');
      if (!Number.isFinite(t)) return toast('Controlla la data.');
      const n = { ...extraGiocata(g || {}), id: g ? g.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t, gioco: gioco.value, messo: a, ripreso: b,
        min: min.value === '' ? null : intero(Number(min.value), 100000), umore: umore.value, rincorsa: rinc.checked, nota: nota.value.trim(),
        nome: nome.value.trim(), sito: sito.value.trim(), eventi: gioco.value === SCOMMESSE ? eventi.filter(v => v.e.trim() || v.q) : [], allegati,
        vincita: vincita.value.trim() === '' || campoVincita.hidden ? null : leggiEuro(vincita.value), estrazione: gioco.value === LOTTO ? estrazione : null };
      if (g) Object.assign(g, n); else D.giocate.push(n);
      await salva();
      corrente = n.id; passo = 0; vai(g ? 'analisi' : 'domande'); toast('Salvata.');
    } },
      campo('Gioco', gioco), campo('Soldi messi (€)', messo),
      etNome, nome, el('datalist', { id: 'nomi' }, nomi.map(x => el('option', { value: x }))),
      campo('Su quale sito o in quale locale?', sito), el('datalist', { id: 'siti' }, [...new Set(D.giocate.map(x => x.sito).filter(Boolean))].map(x => el('option', { value: x }))),
      el('label', { for: 'allega' }, '📎 Carica la schedina. Nelle scommesse sportive leggo PDF e testo, le foto le conservo'), file, fotine,
      sched, numeri, campoVincita, prob,
      campo('Soldi ripresi davvero (€) — vuoto se niente o in attesa', ripreso),
      campo('Quando', quando), campo('Quanti minuti (facoltativo)', min), campo('Come ti sentivi prima', umore),
      el('label', {}, rinc, 'Giocavo per recuperare una perdita'), campo('Nota (facoltativa)', nota),
      el('button', { type: 'submit', c: 'p' }, 'Salva')),
    bott('Annulla', () => vai(g ? 'storico' : 'oggi')));
}

/* ---------- domande dopo la giocata ---------- */
function domandeDi(g) {
  return [
    !g.nome && { k: 'nome', d: g.gioco === SCOMMESSE ? 'Che schedina hai giocato?' : g.gioco === 'Slot / VLT' || g.gioco === 'Casinò online' ? 'Quale slot hai giocato?' : 'A cosa hai giocato, di preciso?', testo: 80 },
    !g.sito && { k: 'sito', d: 'Su quale sito o in quale locale?', testo: 80 },
    g.piano === null && { k: 'piano', d: 'Avevi deciso prima quanto mettere?' },
    g.alzato === null && g.messo > 0 && { k: 'alzato', d: 'Hai alzato la puntata dopo aver perso?' },
    g.continuato === null && g.ripreso > 0 && { k: 'continuato', d: 'Hai continuato a giocare dopo aver vinto?' },
    g.alcol === null && { k: 'alcol', d: 'Avevi bevuto?' },
    !g.lezione && { k: 'lezione', d: 'Secondo te, come poteva andare meglio?', testo: 300 }
  ].filter(Boolean);
}
let coda = null;
function vistaDomande(metti) {
  const g = D.giocate.find(x => x.id === corrente);
  if (!g) return vai('oggi');
  if (passo === 0 || !coda) coda = domandeDi(g);
  if (passo >= coda.length) { vista = 'analisi'; return disegna(); }
  const q = coda[passo];
  const avanti = async v => { if (v !== undefined) { g[q.k] = v; await salva(); } passo++; disegna(); };
  const campo = q.testo ? el('input', { id: 'risp', maxlength: q.testo, 'aria-label': q.d }) : null;
  metti(el('p', { c: 'mut' }, 'Domanda ' + (passo + 1) + ' di ' + coda.length),
    el('div', { c: 'barra' }, el('i', { style: 'width:' + passo / coda.length * 100 + '%' })),
    card(el('h1', {}, q.d),
      campo ? el('form', { onsubmit: e => { e.preventDefault(); avanti(campo.value.trim() || undefined); } }, campo, el('button', { type: 'submit', c: 'p' }, 'Avanti'))
        : [bott('Sì', () => avanti(true)), bott('No', () => avanti(false))],
      bott('Salta', () => avanti(undefined), 'mini')),
    bott('Salta tutte', () => { vista = 'analisi'; disegna(); }));
}

/* ---------- analisi degli errori ---------- */
function errori(g) {
  const out = [], add = (k, t, c) => out.push({ k, t, c });
  if (g.rincorsa) add('rincorsa', 'Inseguivi una perdita', 'Giocare ancora non ti fa recuperare quello che hai perso. Se perdi, per quel giorno basta.');
  if (g.piano === false) add('piano', 'Non avevi deciso prima la cifra', 'Decidi quanto mettere prima di aprire il gioco, e porta solo quella.');
  if (g.alzato) add('alzato', 'Hai alzato la puntata dopo aver perso', 'Se raddoppi le probabilità restano uguali, e perdi solo più in fretta.');
  if (g.continuato) add('continuato', 'Hai continuato dopo aver vinto', 'Se vinci, esci: è l\'unico modo per tenere la vincita.');
  if (g.alcol) add('alcol', 'Avevi bevuto', 'Se hai bevuto non giocare, perché decidi peggio.');
  if (['Stressato', 'Arrabbiato', 'Euforico'].includes(g.umore)) add('umore', 'Giocavi da ' + g.umore.toLowerCase(), 'Quando sei nervoso o troppo contento punti di più. Aspetta che ti passi.');
  if (new Date(g.t).getHours() < 6) add('notte', 'Hai giocato di notte', 'Di notte c\'è la stanchezza e vai avanti senza accorgertene. Decidi un\'ora dopo la quale non giochi più.');
  const maxMin = D.budget ? D.budget.minuti : 60;
  if (g.min > maxMin) add('tempo', 'Hai giocato per ' + g.min + ' minuti', 'Imposta un timer: a ' + maxMin + ' minuti ti alzi.');
  const p = D.budget ? calcola(D.budget) : null;
  if (p && g.messo > p.volta) add('volta', 'Hai superato la cifra per volta (' + eur(p.volta) + ')', 'Porta solo quella cifra, senza carta.');
  const d = new Date(g.t), inizio = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), lim = limite();
  if (lim !== null && D.giocate.filter(x => x.t >= inizio && x.t <= g.t).reduce((s, x) => s + x.messo, 0) > lim) add('limite', 'Eri oltre il limite del mese', 'Se hai raggiunto il limite, per questo mese non si gioca più.');
  const ev = g.eventi || [], qt = quotaTotale(ev);
  if (ev.length >= 5) add('lunga', 'Schedina lunga: ' + ev.length + ' eventi', 'Ogni evento in più abbassa la probabilità' + (qt ? '. Secondo le quote questa era al massimo ' + percento(100 / qt) : '') + '.');
  else if (qt > 20) add('quota', 'Quota molto alta (' + decimale(qt) + ')', 'Se la quota è alta, vuol dire che esce di rado. Secondo le quote, al massimo ' + percento(100 / qt) + '.');
  const perse = ev.filter(v => v.esito === 'persa');
  if (perse.length === 1 && ev.length > 1) add('uno', 'Persa per un solo evento: ' + (perse[0].e || 'senza nome'), 'È persa come tutte le altre. Con le multiple capita spesso, ed è proprio quello che ti fa riprovare.');
  return out;
}
function vistaAnalisi(metti) {
  const g = D.giocate.find(x => x.id === corrente);
  if (!g) return vai('storico');
  const er = errori(g), bene = [], netto = g.ripreso - g.messo;
  if (g.piano) bene.push('Avevi deciso prima la cifra');
  if (g.alzato === false) bene.push('Non hai alzato la puntata');
  if (g.continuato === false) bene.push('Ti sei fermato dopo la vincita');
  if (!g.rincorsa) bene.push('Non inseguivi perdite');
  const ev = g.eventi || [];
  const meglio = ev.length
    ? 'Con meno eventi è più facile che una schedina esca, anche se paga meno. E se metti meno soldi rischi meno in ogni caso.'
    : g.gioco === 'Poker' ? 'Nel poker conta anche la bravura, ma la perdita massima la decidi tu prima: tavolo più piccolo e un solo ingresso.'
      : 'Qui non c\'era una mossa giusta da fare. Potevi solo mettere meno soldi o smettere prima.';
  metti(el('h1', {}, 'Com\'è andata'),
    el('div', { c: 'eroe' }, el('p', {}, (g.nome || g.gioco)), el('div', { c: 'grande' }, segno(netto)), el('p', {}, 'Messi ' + eur(g.messo) + ' · ripresi ' + eur(g.ripreso))),
    ev.length ? card(el('h2', {}, '🎫 La tua schedina'), ev.map(v => el('div', { c: 'riga' }, el('span', {}, ({ presa: '✅ ', persa: '❌ ', attesa: '⏳ ' })[v.esito] + (v.e || 'Evento') + (v.p ? ' · ' + v.p : '')), el('b', {}, v.q ? decimale(v.q) : '—'))),
      quotaTotale(ev) ? el('p', { c: 'mut' }, 'Quota totale ' + decimale(quotaTotale(ev))) : null) : null,
    ev.length ? cartaSchedina(ev, g.messo, g.vincita) : g.estrazione ? cartaLotto(g.estrazione, g.messo, g.vincita) : null,
    g.allegati.length ? card(el('h2', {}, '📎 File'), el('div', { c: 'fotine' }, g.allegati.map(a => a.url.startsWith('data:image/') ? el('img', { src: a.url, alt: a.nome, onclick: () => mostraAllegato(a) }) : bott('📄 ' + a.nome, () => mostraAllegato(a), 'mini')))) : null,
    cartaControllo(g),
    card(el('h2', {}, er.length ? '⚠️ Gli errori di questa volta' : '👏 Nessun errore segnato'), er.map(e => el('div', { c: 'errore' }, el('b', {}, e.t), el('p', {}, e.c)))),
    bene.length ? card(el('h2', {}, '✅ Hai fatto bene'), bene.map(x => el('p', {}, '• ' + x))) : null,
    card(el('h2', {}, '💡 Come poteva andare meglio'), el('p', {}, meglio), g.lezione ? el('p', {}, el('b', {}, 'Tu hai scritto: '), g.lezione) : null),
    bott('⭐ Dai un voto a questa volta', () => vai('tracker')),
    bott('Fatto', () => vai('oggi'), 'p'),
    bott(ev.length ? 'Segna gli esiti / modifica' : 'Modifica', () => { modifica = g.id; vista = 'nuova'; disegna(); scrollTo(0, 0); }));
}

/* ---------- domanda ogni tanto ---------- */
const CHECK = [
  { d: 'Ti è capitato di sentire il bisogno di puntare sempre di più?', allarme: true },
  { d: 'Ti è capitato di mentire a persone importanti su quanto giochi?', allarme: true },
  { d: 'Questa settimana hai giocato soldi che servivano per altro?', allarme: true },
  { d: 'Negli ultimi giorni hai pensato spesso al gioco mentre facevi altro?', allarme: false },
  { d: 'Hai un\'altra cosa bella in programma questa settimana, senza gioco?', allarme: false }
];
function cartaDomanda() {
  const ultima = D.check.length ? D.check[D.check.length - 1] : null;
  if (!D.giocate.length) return null;
  if (ultima && Date.now() - ultima.t < 3 * G) {
    return Date.now() - ultima.t < 60000 && ultima.si && CHECK[ultima.id].allarme
      ? el('div', { c: 'card avviso' }, el('p', {}, 'Non tenertelo per te. Parlarne aiuta: ', el('a', { href: 'tel:800558822' }, '800 558822'), ', gratuito e anonimo.')) : null;
  }
  const id = ultima ? (ultima.id + 1) % CHECK.length : 0;
  const rispondi = async si => { D.check.push({ t: Date.now(), id, si }); await salva(); disegna(); toast('Risposta salvata.'); };
  return el('div', { c: 'card domanda' }, el('h2', {}, '💬 Una domanda per te'), el('p', {}, CHECK[id].d),
    el('div', { c: 'due' }, bott('Sì', () => rispondi(true), ''), bott('No', () => rispondi(false), '')));
}

/* ---------- piano del budget ---------- */
function calcola(b) {
  const libero = b.entrate - b.spese - b.risparmio, mese = Math.max(0, Math.floor(libero * 0.05 / 100) * 100);
  return { libero, mese, volta: Math.floor(mese / b.volte), settimana: Math.floor(mese * 12 / 52) };
}
function vistaPiano(metti) {
  const b = D.budget, val = c => c === undefined ? null : (c / 100).toFixed(2).replace('.', ',');
  const ent = el('input', { id: 'ent', inputmode: 'decimal', value: val(b?.entrate) }), spe = el('input', { id: 'spe', inputmode: 'decimal', value: val(b?.spese) });
  const ris = el('input', { id: 'ris', inputmode: 'decimal', value: val(b?.risparmio) });
  const vol = el('input', { id: 'vol', type: 'number', min: 1, max: 60, value: b ? b.volte : 4 }), mnt = el('input', { id: 'mnt', type: 'number', min: 5, max: 600, value: b ? b.minuti : 60 });
  const campo = (t, e) => [el('label', { for: e.id }, t), e];
  metti(el('h1', {}, 'Il tuo piano'));
  if (b) {
    const p = calcola(b), speso = somma(D.giocate.filter(g => g.t >= inizioMese())).messo, resta = p.mese - speso;
    const oggi = new Date(), giorni = new Date(oggi.getFullYear(), oggi.getMonth() + 1, 0).getDate() - oggi.getDate() + 1;
    metti(el('div', { c: 'eroe' }, el('p', {}, 'Tetto di gioco consigliato al mese'), el('div', { c: 'grande' }, eur(p.mese)),
      el('p', {}, p.libero <= 0 ? 'Tolte le spese e i risparmi non resta niente, quindi questo mese non si gioca.' : resta < 0 ? 'Sei oltre di ' + eur(-resta) + ': fermati fino al mese prossimo.' : 'Ti restano ' + eur(resta) + ' per ' + giorni + ' giorni.')),
      el('div', { c: 'due', style: 'margin-bottom:12px' }, [['Per volta', eur(p.volta)], ['A settimana', eur(p.settimana)], ['Volte al mese', String(b.volte)], ['Minuti per volta', String(b.minuti)]].map(([t, v]) => el('div', { c: 'card num', style: 'margin:0' }, el('span', { c: 'mut' }, t), el('b', {}, v)))),
      card(el('h2', {}, '📋 Le regole del piano'),
        ['Porta solo la cifra per volta: niente carta, niente prelievi.', 'Finita quella cifra, hai finito.', 'Se vinci, metti via la vincita ed esci.', 'Dopo ' + b.minuti + ' minuti ti alzi.', 'Mai per recuperare, mai dopo aver bevuto.'].map(r => el('p', {}, '• ' + r)),
        el('p', { c: 'mut' }, 'In un anno il tetto vale ' + eur(p.mese * 12) + '. Se non giochi restano tutti a te.'),
        p.mese !== limite() ? bott('Usa ' + eur(p.mese) + ' come limite del mese', async () => {
          if (D.limite !== null && p.mese > D.limite) { D.nuovoLimite = { v: p.mese, dal: Date.now() + G }; toast('Il limite più alto vale da domani.'); } else { D.limite = p.mese; D.nuovoLimite = null; toast('Limite impostato.'); }
          await salva(); disegna();
        }, 'p') : el('p', { c: 'su' }, '✅ È già il tuo limite del mese.')));
  }
  metti(el('form', { c: 'card', onsubmit: async e => {
    e.preventDefault();
    const n = [ent, spe, ris].map(x => x.value.trim() === '' ? 0 : leggiEuro(x.value));
    if (n.includes(null) || !n[0]) return toast('Scrivi le entrate e le cifre così: 1200');
    D.budget = { entrate: n[0], spese: n[1], risparmio: n[2], volte: Math.min(60, Math.max(1, Math.round(Number(vol.value)) || 4)), minuti: Math.min(600, Math.max(5, Math.round(Number(mnt.value)) || 60)) };
    await salva(); disegna(); scrollTo(0, 0); toast('Piano calcolato.');
  } },
    el('h2', {}, b ? 'Cambia i dati' : 'Scrivi i tuoi numeri, il conto lo faccio io'),
    campo('Entrate al mese (€)', ent), campo('Spese fisse al mese: casa, bollette, cibo (€)', spe), campo('Quanto vuoi mettere da parte (€)', ris),
    campo('Quante volte al mese vuoi giocare, al massimo', vol), campo('Minuti massimi per volta', mnt),
    el('button', { type: 'submit', c: 'p' }, 'Calcola il piano'),
    el('p', { c: 'mut' }, 'Il tetto è il 5% di quello che ti resta. È una cifra prudente che abbiamo scelto noi, non una regola ufficiale. La cosa migliore resta non giocare.')));
}

/* ---------- statistiche: dove va meglio e dove peggio ---------- */
function classifica(titolo, gruppi) {
  const l = gruppi.filter(([, v]) => v.length).map(([n, v]) => [n, somma(v)]).sort((a, b) => b[1].netto - a[1].netto);
  if (!l.length) return null;
  return card(el('h2', {}, titolo), l.map(([n, s], i) => el('div', { c: 'riga' },
    el('span', {}, (l.length > 1 && i === 0 ? '🔼 ' : l.length > 1 && i === l.length - 1 ? '🔽 ' : '') + n, el('br'), el('span', { c: 'mut' }, s.n + ' giocate · vinte ' + Math.round(s.vinte / s.n * 100) + '%')),
    el('b', { c: colore(s.netto) }, segno(s.netto)))));
}
function altreStatistiche(l, metti) {
  const gruppi = (chiave, nomi) => nomi.map(n => [n, l.filter(g => chiave(g) === n)]);
  const fascia = g => { const h = new Date(g.t).getHours(); return h < 6 ? 'Notte (0-6)' : h < 12 ? 'Mattina (6-12)' : h < 18 ? 'Pomeriggio (12-18)' : 'Sera (18-24)'; };
  metti(el('h1', {}, 'Dove va meglio e dove peggio'),
    el('p', { c: 'mut' }, 'Qui vedi solo com\'è andata finora. Non ti dice dove vincerai.' + (l.length < 20 ? ' Hai ancora poche giocate, quindi le differenze possono essere solo un caso.' : '')),
    classifica('Slot, schedine e giochi', gruppi(g => g.nome, [...new Set(l.map(g => g.nome).filter(Boolean))])),
    classifica('Siti e locali', gruppi(g => g.sito, [...new Set(l.map(g => g.sito).filter(Boolean))])),
    classifica('A che ora', gruppi(fascia, ['Mattina (6-12)', 'Pomeriggio (12-18)', 'Sera (18-24)', 'Notte (0-6)'])));
  const chiuse = l.filter(g => g.eventi.length && !g.eventi.some(v => v.esito === 'attesa'));
  const quanti = g => g.eventi.length === 1 ? 'Singola' : g.eventi.length <= 3 ? '2-3 eventi' : g.eventi.length <= 5 ? '4-5 eventi' : '6 o più';
  const fq = g => { const q = quotaTotale(g.eventi); return !q ? null : q < 3 ? 'Quota sotto 3' : q <= 10 ? 'Quota 3-10' : 'Quota sopra 10'; };
  metti(classifica('Schedine per numero di eventi', ['Singola', '2-3 eventi', '4-5 eventi', '6 o più'].map(n => [n, chiuse.filter(g => quanti(g) === n)])),
    classifica('Schedine per quota', ['Quota sotto 3', 'Quota 3-10', 'Quota sopra 10'].map(n => [n, chiuse.filter(g => fq(g) === n)])));
  const conta = new Map();
  l.forEach(g => errori(g).forEach(e => { const k = ({ umore: 'Giocare con emozioni forti', tempo: 'Restare troppo tempo', volta: 'Superare la cifra per volta', lunga: 'Schedine con tanti eventi', quota: 'Quote molto alte', uno: 'Multiple perse per un evento' })[e.k] || e.t; conta.set(k, (conta.get(k) || 0) + 1); }));
  if (conta.size) metti(card(el('h2', {}, '⚠️ I tuoi errori più frequenti'), [...conta].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([t, n]) => el('div', { c: 'riga' }, el('span', {}, t), el('b', {}, n + (n === 1 ? ' volta' : ' volte'))))));
}
