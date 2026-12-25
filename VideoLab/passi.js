'use strict';
/* I passi di un video: idea, titolo, copione, testi, pubblicazione. La copertina sta in copertina.js */
const VOTI = ['Io lo guarderei fino in fondo?', 'Ho qualcosa di mio da mostrare?', 'Si capisce in una frase?', 'Riesco a farlo questa settimana?'];
const STAMPI = ['Come [risultato] senza [ostacolo]', 'Ho provato [cosa] per [tempo]: com\'è andata', '[Numero] errori che fai con [argomento]', 'Perché [cosa] non funziona (e cosa fare)', '[A] o [B]? Li ho provati tutti e due', 'Vorrei averlo saputo prima di [cosa]'];
const GANCI = [['Fai vedere la fine', 'Guarda com\'è venuto. E questo è com\'era un\'ora fa. Adesso ti faccio vedere come ci sono arrivato.'], ['Fai una domanda vera', 'Ti è mai capitato di [problema]? A me sì, e la soluzione era una cosa sola.'], ['Smonta una convinzione', 'Tutti dicono di [consiglio comune]. L\'ho fatto per [tempo], ed era sbagliato.'], ['Metti una posta in gioco', 'Ho [tempo] per riuscirci. Se non ce la faccio, [conseguenza].']];
const campo = (id, nome, v, fn, extra = {}) => [el('label', { for: id }, nome), extra.righe ? el('textarea', { id, rows: extra.righe, maxlength: extra.max, placeholder: extra.ph, value: v, oninput: e => { fn(e.target.value); salva(); } }) : el('input', { id, type: extra.tipo || 'text', maxlength: extra.max, placeholder: extra.ph, value: v, oninput: e => { fn(e.target.value); salva(); } })];
const esito = (ok, t) => el('div', { c: 'esito' }, el('span', { 'aria-hidden': 'true' }, ok ? '✓' : '!'), el('span', {}, el('span', { style: ok ? '' : 'font-weight:600' }, t)));

function passoIdea(v, metti) {
  const giudizio = el('div', { 'aria-live': 'polite' });
  const valuta = () => {
    const s = v.idea.voti.reduce((a, b) => a + b, 0), tutti = v.idea.voti.every(Boolean); giudizio.textContent = '';
    if (!tutti) return giudizio.append(el('p', { c: 'mut' }, 'Rispondi alle quattro domande e ti dico se vale la pena farlo.'));
    const min = v.idea.voti.indexOf(Math.min(...v.idea.voti));
    giudizio.append(el('div', { c: 'voto ' + (s >= 16 ? 'si' : s >= 11 ? 'forse' : 'no') }, el('p', { c: 'grande' }, el('b', {}, s), ' su 20'), el('h3', {}, s >= 16 ? 'Fallo' : s >= 11 ? 'Buona, ma sistemala' : 'Lasciala riposare'), el('p', {}, s >= 16 ? 'Passa al titolo prima di registrare qualsiasi cosa.' : 'Il punto debole è: «' + VOTI[min] + '»')));
  };
  metti(el('h2', {}, 'L\'idea'), el('div', { c: 'due' }, el('div', {},
    campo('i1', 'Per chi è?', v.idea.chi, x => v.idea.chi = x, { max: 300, ph: 'es. chi apre un negozio da solo' }),
    campo('i2', 'Che problema ha, o cosa vuole vedere?', v.idea.problema, x => v.idea.problema = x, { max: 300, righe: 2 }),
    campo('i3', 'Cosa avrà alla fine del video?', v.idea.promessa, x => v.idea.promessa = x, { max: 300, righe: 2, ph: 'dillo in una frase sola' }),
    el('label', { c: 'scelta' }, el('input', { type: 'checkbox', checked: v.breve, onchange: e => { v.breve = e.target.checked; salva(); disegna(); } }), 'È uno Short (verticale e breve)')),
    el('div', { c: 'foglio' }, el('h2', {}, 'Vale la pena?'), VOTI.map((d, k) => el('fieldset', { style: 'border:0;padding:0;margin:0 0 14px' }, el('legend', { style: 'margin-bottom:6px' }, d),
      el('div', { c: 'voti' }, [1, 2, 3, 4, 5].map(n => el('label', {}, el('input', { type: 'radio', name: 'voto' + k, 'aria-label': n + ' su 5', checked: v.idea.voti[k] === n, onchange: () => { v.idea.voti[k] = n; salva(); valuta(); } }), el('span', {}, n)))))), giudizio)));
  valuta();
}

function controllaTitolo(t, v) {
  const n = t.trim().length, out = [];
  if (!n) return out;
  out.push([n <= 100, n <= 100 ? n + ' caratteri su 100' : 'Troppo lungo: ' + n + ' caratteri, il massimo è 100']);
  if (n > 60 && n <= 100) out.push([false, 'Oltre i 60 caratteri di solito viene tagliato: metti la parte forte all\'inizio']);
  const lettere = t.replace(/[^\p{L}]/gu, ''); if (lettere.length > 8 && lettere === lettere.toUpperCase()) out.push([false, 'Tutto in maiuscolo sembra che urli. Scrivi in maiuscolo una parola sola']);
  if (/\[|\]/.test(t)) out.push([false, 'Ci sono ancora le parentesi del modello da riempire']);
  if ((t.match(/[!?]/g) || []).length > 2) out.push([false, 'Troppi punti esclamativi o di domanda']);
  if (/incredibile|sconvolgente|non ci crederai|assurdo|pazzesco/i.test(t)) out.push([false, 'Sono parole che usano tutti. Se dici la cosa precisa incuriosisce di più']);
  if (lavoro && lavoro.id === v.id && lavoro.testo.trim() && t.toLowerCase().includes(lavoro.testo.trim().toLowerCase())) out.push([false, 'Copertina e titolo dicono la stessa cosa. Sulla copertina scrivi qualcosa in più']);
  if (out.length === 1 && out[0][0]) out.push([true, 'Nessun problema evidente. Prova finale: leggilo ad alta voce a qualcuno']);
  return out;
}
function richiestaAI(v) {
  return 'Sei un autore di video YouTube in italiano. Proponi 10 titoli per questo video.\n\nPer chi: ' + (v.idea.chi || '-') + '\nProblema: ' + (v.idea.problema || '-') + '\nPromessa: ' + (v.idea.promessa || '-') + '\n\nRegole: massimo 60 caratteri, parole semplici, la parte forte all\'inizio, niente promesse che il video non mantiene. Per ognuno scrivi 3 parole da mettere sulla copertina che NON ripetano il titolo. Alla fine dimmi quale sceglieresti e perché, in una riga.';
}
function richiestaCopione(v) {
  const g = v.sezioni.map(s => s.x.trim()).filter(Boolean).join('\n\n');
  return 'Sei un autore di video YouTube in italiano. Scrivi la bozza del copione di questo video.\n\nTitolo: ' + (titoloDi(v) || '-') + '\nPer chi: ' + (v.idea.chi || '-') + '\nProblema: ' + (v.idea.problema || '-') + '\nPromessa: ' + (v.idea.promessa || '-') + '\nDurata: ' + (v.breve ? 'meno di un minuto' : 'circa 6 minuti, ' + D.pam * 6 + ' parole') + '\n\nRegole:\n- la prima frase fa restare chi guarda: niente saluti, niente presentazioni\n- frasi corte, parole di tutti i giorni, come se parlassi a una persona sola\n- un esempio concreto per ogni punto\n- dove serve un dato o un\'esperienza che non conosci scrivi [DA COMPLETARE], non inventare\n- ogni parte comincia con una riga così: ## Nome della parte\n- sotto metti solo le parole da dire, niente indicazioni di regia\n' + (g ? '\nQuesto è quello che ho già scritto: tieni le mie idee e il mio modo di parlare.\n\n' + g : '');
}
/* la risposta torna in parti: ogni riga «## Nome» ne apre una. Senza titoli è una parte sola */
function partiDa(t) {
  const r = []; t.replace(/\r/g, '').split('\n').forEach(x => { const m = /^\s*#{1,4}\s+(.+?)\s*#*\s*$/.exec(x); if (m) r.push({ t: m[1].replace(/\*/g, '').trim().slice(0, 80), x: '' }); else { if (!r.length) { if (!x.trim()) return; r.push({ t: 'Inizio', x: '' }); } r[r.length - 1].x += x.replace(/\*\*(.+?)\*\*/g, '$1') + '\n'; } });
  if (r.length > 1 && r[0].t === 'Inizio' && r[0].x.trim().length < 300 && !/^\s*#/.test(t)) r.shift(); // «Certo, ecco la bozza»
  return r.map(p => ({ t: p.t, x: p.x.trim().slice(0, 20000) })).filter(p => p.x).slice(0, 40);
}
function conAI(v) {
  const t = el('textarea', { id: 'risp', rows: 5, placeholder: 'Incolla qui la risposta' });
  return el('details', { c: 'foglio' }, el('summary', { style: 'cursor:pointer;font-weight:600' }, 'Fatti aiutare da un\'AI'), el('p', { style: 'margin-top:10px' }, 'Copia la richiesta, incollala nell\'AI che usi e riporta qui la risposta. La divido io nelle varie parti.'), el('div', { c: 'fila' }, bott('Copia la richiesta per l\'AI', () => copia(richiestaCopione(v), 'Testo'))),
    el('label', { for: 'risp' }, 'La risposta'), t, el('div', { c: 'fila' }, bott('Metti nel copione', () => { const p = partiDa(t.value); if (!p.length) return toast('Incolla prima la risposta.'); if (v.sezioni.some(s => s.x.trim()) && !confirm('Sostituisco il copione che c\'è? Se vuoi tenerlo, prima usa «Copia tutto».')) return; v.sezioni = p; salva(); disegna(); toast(p.length === 1 ? 'Messo in una parte sola.' : 'Diviso in ' + p.length + ' parti.'); }, 'p')), el('p', { c: 'mut' }, 'È solo una bozza. Riscrivila con parole tue e controlla che quello che dice sia vero.'));
}
function passoTitolo(v, metti) {
  const esiti = [el('div'), el('div'), el('div')];
  const vedi = k => { esiti[k].textContent = ''; controllaTitolo(v.titoli[k], v).forEach(([ok, t]) => esiti[k].append(esito(ok, t))); };
  metti(el('h2', {}, 'Il titolo'), el('p', {}, 'Il titolo scrivilo prima di registrare. Fanne tre e scegli. Se non te ne piace nessuno, forse l\'idea va ancora sistemata.'), el('div', { c: 'due' },
    el('div', {}, v.titoli.map((t, k) => el('div', { c: 'foglio titolo' }, el('label', { for: 't' + k, style: 'margin-top:0' }, 'Titolo ' + 'ABC'[k]), el('textarea', { id: 't' + k, rows: 2, maxlength: 200, value: t, oninput: e => { v.titoli[k] = e.target.value.replace(/\n/g, ' '); salva(); vedi(k); } }), esiti[k],
      el('label', { c: 'scelta', style: 'margin-top:10px' }, el('input', { type: 'radio', name: 'scelto', checked: v.scelto === k, onchange: () => { v.scelto = k; salva(); toast('Scelto il titolo ' + 'ABC'[k] + '.'); } }), 'Uso questo')))),
    el('div', {}, el('h3', { style: 'margin-top:0' }, 'Parti da un modello'), el('div', { c: 'fila' }, STAMPI.map(s => bott(s, () => { const k = v.titoli.findIndex(t => !t.trim()); if (k < 0) return toast('I tre titoli sono già scritti: svuotane uno.'); v.titoli[k] = s; salva(); disegna(); $('t' + k).focus(); }, 'poco'))),
      el('h3', {}, 'Vuoi più idee?'), el('p', { c: 'mut' }, 'Copia la richiesta già pronta e incollala nell\'AI che usi.'), bott('Copia la richiesta per l\'AI', () => copia(richiestaAI(v), 'Testo')))));
  v.titoli.forEach((_, k) => vedi(k));
}

function passoCopione(v, metti) {
  const totale = el('div', { c: 'durata', 'aria-live': 'off' }), avvisi = el('div', { 'aria-live': 'polite' });
  const somma = () => {
    const p = v.sezioni.reduce((s, x) => s + parole(x.x), 0), g = secondi(v.sezioni[0]?.x || ''); totale.textContent = ''; avvisi.textContent = '';
    const segnaposto = [...new Set(parentesi(v))], riempi = riempitive(v), nRiempi = Object.values(riempi).reduce((a, b) => a + b, 0);
    if (segnaposto.length) avvisi.append(esito(false, 'Ci sono ancora parentesi nel copione: ' + segnaposto.join(' ') + '. Sostituiscile con le tue parole, o il video le dirà così come sono.'));
    if (!p) return totale.append(el('p', {}, 'Scrivi come parli. Qui vedi quanto dura.'));
    totale.append(el('p', { c: 'grande' }, el('b', {}, orario(p / D.pam * 60)), ' di video'), el('div', { c: 'linea', 'aria-hidden': 'true' }, v.sezioni.filter(s => parole(s.x)).map(s => el('i', { style: 'flex:' + parole(s.x), title: s.t }))), el('p', {}, p + ' parole a ' + D.pam + ' al minuto. Ogni pezzo della barra è una parte.' + (g > 20 ? ' L\'inizio dura ' + g + ' secondi: prova a stare sotto i 15.' : '')),
      el('p', { c: 'mut' }, nRiempi ? 'Parole riempitive: ' + nRiempi + ' (' + Object.entries(riempi).map(([w, n]) => w + ' ' + n).join(', ') + '). Se ne togli qualcuna il parlato suona più netto.' : 'Nessuna parola riempitiva («cioè», «tipo», «ehm»…). Bene.'));
  };
  const sposta = (i, d) => { const [s] = v.sezioni.splice(i, 1); v.sezioni.splice(i + d, 0, s); salva(); disegna(); };
  metti(el('h2', {}, 'Il copione'), totale, avvisi,
    el('div', { c: 'fila' }, bott('Leggi con il gobbo', () => gobbo(v), 'p'), bott('Copia tutto', () => copia(v.sezioni.filter(s => s.x.trim()).map(s => s.t.toUpperCase() + '\n' + s.x.trim()).join('\n\n'), 'Copione'))),
    el('details', { c: 'foglio' }, el('summary', { style: 'cursor:pointer;font-weight:600' }, 'Quattro modi per iniziare'), el('p', { c: 'mut' }, 'Le parti tra parentesi quadre le riempi con le tue parole: il controllo sopra ti ricorda quelle che restano.'), GANCI.map(([n, t]) => el('div', { c: 'esito', style: 'display:block' }, el('b', {}, n), el('p', { style: 'margin:4px 0' }, t), bott('Usa come inizio', () => { const s = v.sezioni[0]; if (!s) return; s.x = s.x.trim() ? t + '\n' + s.x : t; salva(); disegna(); }, 'testo')))),
    conAI(v),
    v.sezioni.map((s, i) => {
      const dur = el('span', { c: 'conta' }), conta = () => dur.textContent = parole(s.x) ? orario(secondi(s.x)) : '';
      conta();
      return el('section', { c: 'sez' }, el('div', { c: 'testa' }, el('input', { 'aria-label': 'Nome della parte ' + (i + 1), maxlength: 80, value: s.t, oninput: e => { s.t = e.target.value; salva(); } }), dur),
        el('textarea', { rows: Math.min(12, Math.max(3, Math.ceil(s.x.length / 70) + 1)), 'aria-label': 'Testo di ' + (s.t || 'parte ' + (i + 1)), style: 'margin-top:8px', placeholder: i === 0 ? 'Con la prima frase devi far venire voglia di restare, quindi niente saluti lunghi.' : '', value: s.x, oninput: e => { s.x = e.target.value; salva(); conta(); somma(); } }),
        el('div', { c: 'fila', style: 'margin:4px 0' }, i > 0 && bott('Su', () => sposta(i, -1), 'testo'), i < v.sezioni.length - 1 && bott('Giù', () => sposta(i, 1), 'testo'), bott('Togli', () => { if (s.x.trim() && !confirm('Tolgo questa parte con il suo testo?')) return; v.sezioni.splice(i, 1); salva(); disegna(); }, 'testo')));
    }),
    bott('Aggiungi una parte', () => { if (v.sezioni.length >= 40) return; v.sezioni.push({ t: 'Punto ' + (v.sezioni.length - 1), x: '' }); salva(); disegna(); }));
  somma();
}

/* gobbo: testo che scorre, a tutto schermo. Misura quante parole al minuto leggi davvero */
function gobbo(v) {
  const testo = v.sezioni.map(s => s.x.trim()).filter(Boolean).join('\n\n'); if (!testo) return toast('Prima scrivi qualcosa nel copione.');
  let vel = D.pam, corpo = Math.min(64, Math.max(30, innerWidth / 15)), va = false, pos = 0, prima = 0, tempo = 0, blocco = null, prec = document.activeElement;
  const righe = el('div', {}, testo), area = el('div', { c: 'testo', style: 'font-size:' + corpo + 'px' }, el('div', { style: 'height:30vh' }), righe, el('div', { style: 'height:90vh' }));
  const via = bott('Via', () => avvia(!va)), n = parole(testo), out = el('output', {}, vel);
  const avvia = async x => { va = x; via.textContent = x ? 'Pausa' : 'Via'; prima = 0; if (x) { requestAnimationFrame(muovi); try { blocco = await navigator.wakeLock?.request('screen'); } catch { } } else blocco?.release?.(); };
  const muovi = t => { if (!va || !d.isConnected) return; if (prima) { const dt = Math.min(.1, (t - prima) / 1000); tempo += dt; pos += righe.offsetHeight / (n / vel * 60) * dt; area.scrollTop = pos; } prima = t; if (pos >= righe.offsetHeight) { avvia(false); toast('Finito in ' + orario(tempo) + '.'); } else requestAnimationFrame(muovi); };
  const chiudi = () => { va = false; blocco?.release?.(); d.remove(); document.body.style.overflow = ''; if (vel !== D.pam && tempo > 20) { D.pam = vel; salva(); toast('Da ora uso ' + vel + ' parole al minuto per le durate.'); } disegna(); prec?.isConnected && prec.focus(); };
  const d = el('div', { id: 'gobbo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Gobbo' }, el('span', { c: 'guida', 'aria-hidden': 'true' }), area,
    el('div', { c: 'fila' }, via, bott('Dall\'inizio', () => { pos = tempo = 0; area.scrollTop = 0; }), el('label', {}, 'Velocità', el('input', { type: 'range', min: 80, max: 220, step: 5, value: vel, oninput: e => { vel = +e.target.value; out.textContent = vel; } }), out), el('label', {}, 'Grandezza', el('input', { type: 'range', min: 24, max: 96, value: corpo, oninput: e => { area.style.fontSize = e.target.value + 'px'; pos = area.scrollTop; } })), bott('Specchio', () => d.classList.toggle('specchio')), bott('Chiudi', chiudi)));
  area.addEventListener('wheel', () => setTimeout(() => pos = area.scrollTop)); area.addEventListener('touchmove', () => pos = area.scrollTop, { passive: true });
  d.onkeydown = e => { if (e.key === 'Escape') chiudi(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); avvia(!va); } else if (e.key === 'Tab') { const f = [...d.querySelectorAll('button,input')], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } };
  document.body.append(d); document.body.style.overflow = 'hidden'; via.focus();
}

function passoTesti(v, metti) {
  const vista = el('pre', {}), conta = el('p', { c: 'conta' }), err = el('div', { 'aria-live': 'polite' }), tagC = el('p', { c: 'conta' });
  const vedi = () => {
    const t = descrizione(v); vista.textContent = t || 'La descrizione appare qui.'; conta.textContent = t.length + ' caratteri su 5000'; conta.classList.toggle('no', t.length > 5000);
    err.textContent = ''; const c = controllaCapitoli(v.capitoli); c.err.forEach(x => err.append(esito(false, x))); if (c.n && !c.err.length) err.append(esito(true, c.n + ' capitoli scritti nel modo giusto'));
    const nh = hashtagDi(v).length; if (nh > HASHTAG_MAX) err.append(esito(false, nh + ' hashtag: oltre ' + HASHTAG_MAX + ' YouTube li ignora. Tienine al massimo ' + HASHTAG_MAX + ', di solito bastano 3 o 4.'));
    const n = v.tag.trim().length; tagC.textContent = n ? n + ' caratteri su 500' : 'Puoi anche lasciarli vuoti. Contano poco, servono più che altro per i nomi che la gente sbaglia a scrivere.'; tagC.classList.toggle('no', n > 500);
  };
  const c = (id, nome, k, extra) => { const x = campo(id, nome, v[k], t => { v[k] = t; vedi(); }, extra); return x; };
  metti(el('h2', {}, 'I testi'), el('div', { c: 'due' }, el('div', {},
    c('d1', 'Le prime due righe', 'intro', { righe: 3, max: 3000, ph: 'Racconta cosa c\'è nel video. Queste righe si vedono anche senza aprire la descrizione.' }),
    c('d2', 'Capitoli', 'capitoli', { righe: 6, max: 4000, ph: '00:00 Inizio' }), err,
    el('div', { c: 'fila' }, bott('Prendili dal copione', () => { const x = capitoliDa(v.sezioni); if (!x) return toast('Il copione è ancora vuoto.'); if (v.capitoli.trim() && !confirm('Sostituisco i capitoli che ci sono?')) return; v.capitoli = x; salva(); disegna(); })),
    el('p', { c: 'mut' }, 'I tempi presi dal copione sono indicativi. Dopo il montaggio metti quelli veri.'),
    c('d3', 'Link e contatti', 'link', { righe: 3, max: 3000 }), c('d4', 'Hashtag', 'hashtag', { max: 300, ph: 'es. cucina ricetteveloci (ne bastano 3)' }), c('d5', 'Tag, separati da virgola', 'tag', { righe: 2, max: 1000 }), tagC),
    el('div', { c: 'foglio' }, el('h2', {}, 'Pronta da incollare'), vista, conta, el('div', { c: 'fila' }, bott('Copia la descrizione', () => copia(descrizione(v), 'Testo'), 'p'), bott('Copia il titolo', () => copia(titoloDi(v), 'Titolo')), v.tag.trim() && bott('Copia i tag', () => copia(v.tag.trim(), 'Testo'))))));
  vedi();
}

function calendario(v) {
  const g = new Date(v.data), f = d => d.toISOString().replace(/[-:]|\.\d+/g, ''), e = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  file('pubblica-' + nomeFile(titoloDi(v)) + '.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VideoLab//IT', 'BEGIN:VEVENT', 'UID:' + v.id + '@videolab', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(g), 'DTEND:' + f(new Date(+g + 18e5)), 'SUMMARY:' + e('Pubblica: ' + titoloDi(v)), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Video', 'TRIGGER:-PT1H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
}
function passoPubblica(v, metti) {
  const f = fatti(v), manca = PASSI.slice(0, 5).filter((_, i) => !f[i]);
  const quando = el('input', { id: 'pq', type: 'datetime-local', value: v.data, onchange: e => { v.data = e.target.value; salva(); disegna(); } });
  const conto = el('div', { c: 'durata', 'aria-live': 'polite' }), conta = () => { const n = v.lista.filter(Boolean).length; conto.replaceChildren(el('p', { c: 'grande' }, el('b', {}, n + ' su ' + LISTA.length), ' controlli fatti'), el('div', { c: 'linea', 'aria-hidden': 'true' }, v.lista.map((_, k) => el('i', { c: k < n ? '' : 'vuoto' })))); };
  conta();
  metti(el('h2', {}, v.pubblicato ? 'Pubblicato' : 'Prima di pubblicare'), conto, el('div', { c: 'due' }, el('div', { c: 'foglio' },
    manca.length ? esito(false, 'Da finire: ' + manca.join(', ').toLowerCase()) : esito(true, 'Tutti i passi sono completi'),
    LISTA.map((t, k) => el('label', { c: 'scelta', style: 'font-weight:500;margin:12px 0' }, el('input', { type: 'checkbox', checked: v.lista[k], onchange: e => { v.lista[k] = e.target.checked; salva(); conta(); } }), t))),
    el('div', {}, el('label', { for: 'pq', style: 'margin-top:0' }, 'Quando esce?'), quando, v.data && el('div', { c: 'fila' }, bott('Mettilo nel calendario', () => calendario(v))),
      el('label', { for: 'pu' }, 'Link del video, quando c\'è'), el('input', { id: 'pu', type: 'url', placeholder: 'https://youtu.be/…', value: v.url, onchange: e => { const u = e.target.value.trim(); if (u && !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(u)) return toast('Incolla un link di YouTube che inizia con https://'); v.url = u; salva(); disegna(); } }),
      el('div', { c: 'fila' }, bott(v.pubblicato ? 'Non è ancora pubblicato' : 'L\'ho pubblicato', () => { v.pubblicato = !v.pubblicato; salva(); disegna(); toast(v.pubblicato ? 'Fatto. Fra una settimana scrivi com\'è andato in «Risultati».' : 'Rimesso tra quelli da finire.'); }, v.pubblicato ? '' : 'p'), v.url && bott('Copia il messaggio per gli amici', () => copia('È uscito il mio nuovo video: ' + titoloDi(v) + '\n' + v.url, 'Messaggio'))))),
    v.breve ? checklistShort(v) : null);
}
/* Lista per gli Short: controlli a parte, salvata nel video (listaShort) */
function checklistShort(v) {
  const conto = el('p', { c: 'conta', 'aria-live': 'polite' });
  const aggiorna = () => conto.textContent = v.listaShort.filter(Boolean).length + ' su ' + LISTA_SHORT.length + ' controlli fatti';
  aggiorna();
  return el('div', { c: 'foglio' }, el('h2', {}, 'Controlli per lo Short'), el('p', { c: 'mut' }, 'Lo Short ha regole sue. Le durate ammesse cambiano: controllale in YouTube Studio prima di pubblicare.'), conto,
    LISTA_SHORT.map((t, k) => el('label', { c: 'scelta', style: 'font-weight:500;margin:12px 0' }, el('input', { type: 'checkbox', checked: v.listaShort[k], onchange: e => { v.listaShort[k] = e.target.checked; salva(); aggiorna(); } }), t)));
}
