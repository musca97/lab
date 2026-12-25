'use strict';
let vista = 'video', aperto = null, passo = 0;
const PASSO = [passoIdea, passoTitolo, passoCopertina, passoCopione, passoTesti, passoPubblica];
const NAV = [['video', 'Video'], ['idee', 'Idee'], ['risultati', 'Risultati'], ['altro', 'Altro']];
const DISEGNI = ['M50 14a22 22 0 0 0-12 40v10h24V54a22 22 0 0 0-12-40zM40 72h20', 'M22 22h56M50 22v46M38 68h24', 'M16 18h68v50H16zM16 56l20-18 16 14 12-10 20 16M66 32v1', 'M24 16h52M24 32h52M24 48h36M24 64h44', 'M20 20l10 10-10 10M42 40h38M20 60h60', 'M50 66V18M32 36l18-18 18 18M20 72h60'];
function disegno(i) { const s = el('span', { c: 'segno', 'aria-hidden': 'true' }); s.innerHTML = '<svg viewBox="0 0 100 84"><path d="' + DISEGNI[i] + '" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; return s; }
const testata = (...x) => el('div', { c: 'testata' }, x);
const video = () => D.video.find(v => v.id === aperto);
/* Il tasto Indietro del telefono torna alla schermata prima invece di uscire. leggi() fotografa la schermata, rimetti(foto) la ridisegna; restituisce la funzione da chiamare prima di cambiare schermata. */
function tornaIndietro(leggi, rimetti) {
  const pila = [], base = (history.state && history.state.passo) || 0;
  addEventListener('popstate', e => { const n = ((e.state && e.state.passo) || 0) - base; if (n >= pila.length) return; const v = pila[Math.max(0, n)]; pila.length = Math.max(0, n); rimetti(v || null); });
  return () => { pila.push(leggi()); try { history.pushState({ passo: base + pila.length }, ''); } catch { pila.pop(); } };
}
const segnaPasso = tornaIndietro(() => [vista, aperto, passo], v => { document.querySelector('#gobbo .fila button:last-child')?.click(); [vista, aperto, passo] = v || ['video', null, 0]; disegna(); scrollTo(0, 0); });
function vai(v, id = null, p = 0) { if (v !== vista || id !== aperto || p !== passo) segnaPasso(); vista = v; aperto = id; passo = p; disegna(); scrollTo(0, 0); $('m').focus({ preventScroll: true }); }
function disegna() {
  const m = $('m'), y = scrollY; m.textContent = '';
  const metti = (...x) => m.append(...x.flat(3).filter(z => z !== null && z !== undefined && z !== false));
  $('nav').replaceChildren(...NAV.map(([k, t]) => el('button', { type: 'button', c: vista === k ? 'on' : '', 'aria-current': vista === k ? 'page' : null, onclick: () => vai(k) }, t)));
  if (rotti) metti(el('div', { c: 'foglio', role: 'alert' }, el('b', {}, 'Non riesco a leggere i dati salvati.'), el('p', {}, 'Li ho messi da parte senza cancellarli. Se hai una copia, ricaricala da «Altro».')));
  const v = video();
  if (v) {
    const f = fatti(v);
    metti(testata(el('div', { c: 'fila', style: 'margin:0 0 6px' }, bott('← Tutti i video', () => vai('video'), 'testo')), el('h1', {}, titoloDi(v)),
      el('div', { c: 'passi', role: 'group', 'aria-label': 'Passi del video' }, PASSI.map((p, i) => el('button', { type: 'button', c: (i === passo ? 'on ' : '') + (f[i] ? 'fatta' : ''), 'aria-current': i === passo ? 'step' : null, 'aria-label': p + (f[i] ? ', fatto' : ''), onclick: () => { passo = i; disegna(); } }, el('b', { 'aria-hidden': 'true' }, f[i] ? '✓' : i + 1), p)))));
    PASSO[passo](v, metti);
    const h = m.querySelector(':scope > h2'); if (h) { h.className = 'capo'; h.prepend(disegno(passo)); }
    if (passo < 5) metti(el('div', { c: 'fila', style: 'margin-top:26px' }, bott('Avanti: ' + PASSI[passo + 1].toLowerCase(), () => { segnaPasso(); passo++; disegna(); scrollTo(0, 0); }, 'p')));
  } else ({ video: vistaVideo, idee: vistaIdee, risultati: vistaRisultati, altro: vistaAltro })[vista](metti);
  scrollTo(0, y);
}
$('casa').onclick = () => vai('video');

function crea(nome = '', promessa = '') {
  if (!pro() && D.video.filter(v => !v.esempio).length >= LIMITE_GRATIS) return toast('La versione gratis tiene ' + LIMITE_GRATIS + ' video.');
  const v = nuovoVideo(nome); v.idea.promessa = promessa; D.video.unshift(v); salva(); vai('video', v.id);
}
function vistaVideo(metti) {
  const corso = D.video.filter(v => !v.pubblicato), usciti = D.video.filter(v => v.pubblicato);
  const eroe = (...x) => el('section', { c: 'eroe' }, el('div', {}, x), el('img', { src: 'manifesto.svg', alt: '', width: 600, height: 400 }));
  if (!D.video.length) return metti(eroe(el('h1', {}, 'Il tuo video, dall\'idea a YouTube'), el('p', {}, 'Sono sei passi. Alla fine hai il titolo, la copertina, il copione e i testi da incollare su YouTube.'), el('div', { c: 'fila' }, bott('Inizia un video', () => crea(), 'p'), bott('Guarda un esempio', esempio))),
    el('ol', { c: 'story' }, [['Idea', 'Di cosa parla e per chi è.'], ['Titolo', 'Ne provi qualcuno e scegli il migliore.'], ['Copertina', 'La disegni qui dentro.'], ['Copione', 'Lo leggi dal gobbo.'], ['Testi', 'Descrizione, capitoli, hashtag.'], ['Pubblica', 'Le ultime cose da controllare.']].map(([n, t], i) => { const f = el('div', { c: 'quadro' }, disegno(i)); return el('li', {}, f, el('b', {}, (i + 1) + '. ' + n), el('span', { c: 'mut' }, t)); })));
  const carta = v => { const f = fatti(v), n = f.findIndex(x => !x), g = v.data && Math.ceil((new Date(v.data) - Date.now()) / G); return el('button', { type: 'button', c: 'video', onclick: () => vai('video', v.id, n < 0 ? 5 : n) }, el('b', { c: 't' }, titoloDi(v)), el('span', { c: 'mut' }, [v.esempio && 'Esempio', v.breve && 'Short', v.pubblicato ? 'Pubblicato' : 'Prossimo passo: ' + PASSI[n].toLowerCase(), !v.pubblicato && v.data && (g < 0 ? 'la data è passata' : g === 0 ? 'esce oggi' : g === 1 ? 'esce domani' : 'esce fra ' + g + ' giorni')].filter(Boolean).join(' · ')), el('span', { c: 'pista', 'aria-hidden': 'true' }, f.map(x => el('span', { c: 'clip' + (x ? ' fatta' : '') })))); };
  metti(eroe(el('h1', {}, corso.length ? (corso.length === 1 ? 'Un video in lavorazione' : corso.length + ' video in lavorazione') : 'Facciamo il prossimo?'), el('div', { c: 'fila' }, bott('Nuovo video', () => crea(), 'p'))), corso.map(carta), usciti.length ? [el('h2', { style: 'margin-top:28px' }, 'Usciti'), usciti.map(carta)] : null);
  if (corso.filter(v => !v.esempio).length > 3) metti(el('p', { c: 'mut' }, 'Hai tanti video iniziati. Prova a finirne uno prima di aprirne altri.'));
}
function vistaIdee(metti) {
  const inp = el('input', { id: 'nidea', maxlength: 300, placeholder: 'es. come scelgo una cintura', onkeydown: e => { if (e.key === 'Enter') agg(); } });
  const agg = () => { const t = inp.value.trim(); if (!t) return; D.idee.unshift({ id: nuovoId(), t }); salva(); disegna(); $('nidea').focus(); };
  metti(testata(el('h1', {}, 'Idee da non perdere'), el('p', {}, 'Scrivile appena ti vengono, anche se sembrano brutte. Poi scegli con calma.'), el('label', { for: 'nidea' }, 'Nuova idea'), el('div', { c: 'fila', style: 'flex-wrap:nowrap;margin:0' }, inp, bott('Aggiungi', agg, 'p'))),
    D.idee.length ? el('p', { c: 'grande' }, el('b', {}, D.idee.length), D.idee.length === 1 ? ' idea da parte' : ' idee da parte') : null,
    el('div', { c: 'griglia' }, D.idee.map(i => el('div', { c: 'foglio' }, el('b', { style: 'overflow-wrap:anywhere' }, i.t), el('div', { c: 'fila', style: 'margin:8px 0 0' }, bott('Fanne un video', () => { D.idee = D.idee.filter(x => x !== i); crea(i.t.slice(0, 120)); }), bott('Togli', () => { D.idee = D.idee.filter(x => x !== i); salva(); disegna(); }, 'testo'))))),
    el('div', { c: 'domande' }, el('h2', {}, 'Non ti viene niente?'), ['Cosa ti chiedono sempre gli altri?', 'Cosa hai imparato questo mese che un anno fa non sapevi?', 'Quale errore ti è costato tempo o soldi?', 'Cosa fai in modo diverso da tutti?', 'Quale cosa sembra difficile e invece si fa in 5 minuti?'].map(t => el('p', {}, t))));
}

/* ---------- risultati: ogni video si confronta con i propri, non con numeri inventati ---------- */
const mediana = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y), k = b.length >> 1; return b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2; };
function lettura(v, tutti) {
  const altri = k => mediana(tutti.filter(x => x !== v && x.breve === v.breve && x.ris[k] !== null).map(x => x.ris[k])), c = altri('ctr'), r = altri('ret'), out = [];
  if (v.ris.ctr !== null && c !== null) { if (v.ris.ctr < c * .8) out.push('Ha avuto meno clic degli altri tuoi video. Prova a cambiare la copertina o il titolo, il video può restare com\'è.'); else if (v.ris.ctr > c * 1.2) out.push('Il titolo e la copertina hanno funzionato. La prossima volta fanne di simili.'); }
  if (v.ris.ret !== null && r !== null) { if (v.ris.ret < r * .85) out.push('La gente smette di guardare prima del solito. Riguarda i primi 30 secondi e taglia quello che non serve.'); else if (v.ris.ret > r * 1.15) out.push('Lo guardano più a lungo del solito. Vale la pena fare un altro video su questo argomento.'); }
  return out;
}
const SOGLIE = [
  { n: 'Primo livello: abbonamenti e donazioni', isc: 500, ore: 3000, short: 3e6, nota: 'Servono anche 3 video pubblici negli ultimi 90 giorni.' },
  { n: 'Pubblicità, con le regole valide fino al 31 gennaio 2027', isc: 1000, ore: 4000, short: 1e7 },
  { n: 'Pubblicità, per chi fa domanda dal 1° febbraio 2027', isc: 1000, ore: 8000, short: 2e7 }];
function vistaRisultati(metti) {
  const u = D.video.filter(v => v.pubblicato), n = x => x.toLocaleString('it-IT'), leggiN = (t, max) => { const x = t.trim() === '' ? null : Number(t.trim().replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return x === null ? null : num(x, max); };
  const cam = (id, nome, ogg, k, max) => el('div', {}, el('label', { for: id }, nome), el('input', { id, inputmode: 'decimal', value: ogg[k] === null ? '' : String(ogg[k]).replace('.', ','), onchange: e => { const x = leggiN(e.target.value, max); if (e.target.value.trim() && x === null) { toast('Scrivi un numero valido.'); e.target.value = ogg[k] === null ? '' : String(ogg[k]).replace('.', ','); return; } ogg[k] = x; salva(); disegna(); } }));
  metti(testata(el('h1', {}, 'Com\'è andata'), el('p', {}, 'Una settimana dopo l\'uscita copia qui i numeri da YouTube Studio. Aspetta sempre lo stesso tempo, così puoi confrontare i tuoi video fra loro.')));
  const tre = v => el('div', { c: 'tre' }, [['views', 'visualizzazioni', ''], ['ctr', 'clic', '%'], ['ret', 'vista in media', '%']].map(([k, t, s]) => el('div', {}, el('b', {}, v.ris[k] === null ? '–' : n(v.ris[k]) + s), el('span', {}, t))));
  if (!u.length) metti(el('p', { c: 'foglio' }, 'Qui compaiono i video segnati come pubblicati.'));
  u.forEach((v, i) => { const l = lettura(v, u); metti(el('details', { c: 'foglio', open: i === 0 }, el('summary', { style: 'cursor:pointer' }, el('b', {}, titoloDi(v))), tre(v), l.map(t => esito(!/meno clic|smette/.test(t), t)), el('div', { c: 'cifre' }, cam('v' + i, 'Visualizzazioni', v.ris, 'views', 1e12), cam('p' + i, 'Impressioni', v.ris, 'imp', 1e12), cam('c' + i, 'Clic sulle impressioni, %', v.ris, 'ctr', 100), cam('r' + i, 'Percentuale vista in media, %', v.ris, 'ret', 1000), cam('s' + i, 'Iscritti guadagnati', v.ris, 'isc', 1e9)))); });
  const c = D.canale;
  metti(el('h2', { style: 'margin-top:28px' }, 'Quanto manca per poter guadagnare'), el('div', { c: 'cifre' }, cam('ci', 'Iscritti', c, 'isc', 1e10), cam('co', 'Ore viste sui video lunghi, ultimi 12 mesi', c, 'ore', 1e10), cam('cs', 'Visualizzazioni degli Short, ultimi 90 giorni', c, 'short', 1e12)),
    c.isc !== null && SOGLIE.map(s => { const q = Math.max((c.ore || 0) / s.ore, (c.short || 0) / s.short), via = (c.ore || 0) / s.ore >= (c.short || 0) / s.short, riga = (t, x) => [el('div', { c: 'mut' }, t), el('div', { c: 'meta' }, el('i', { style: 'width:' + Math.min(100, x * 100) + '%' }))]; return el('div', { c: 'foglio', style: 'margin-top:14px' }, el('h3', { style: 'margin-top:0' }, s.n), riga(n(c.isc) + ' iscritti su ' + n(s.isc), c.isc / s.isc), riga(via ? n(c.ore || 0) + ' ore su ' + n(s.ore) + ' (oppure ' + n(s.short) + ' visualizzazioni di Short)' : n(c.short) + ' visualizzazioni di Short su ' + n(s.short), q), s.nota && el('p', { c: 'mut' }, s.nota)); }),
    el('p', { c: 'mut' }, 'Soglie lette sulla guida ufficiale il 25 dicembre 2026. Poi YouTube controlla comunque ogni canale prima di accettarlo. Se sei già nel programma, entro il 31 gennaio 2027 accetta le nuove condizioni in YouTube Studio. ', el('a', { href: 'https://support.google.com/youtube/answer/72851?hl=it', target: '_blank', rel: 'noopener' }, 'Guida di YouTube')));
}

/* ---------- altro ---------- */
function esempio() {
  const v = nuovoVideo(''); v.esempio = true; v.idea = { chi: 'chi cucina la sera dopo il lavoro', problema: 'ha poco tempo e mangia sempre le stesse cose', promessa: 'Tre cene diverse con la stessa spesa', voti: [5, 4, 5, 4] };
  v.titoli = ['3 cene diverse con un pollo solo', 'Ho cucinato una volta e mangiato tre sere', 'La spesa da 12 euro che dura tre cene'];
  v.sezioni = [['Inizio', 'Questa è la spesa di stasera. Dodici euro. Ci faccio tre cene, e nessuna sembra un avanzo. Guarda.'], ['La spesa', 'Un pollo intero, un chilo di patate, due cipolle, un sacchetto di spinaci, un limone e un pacco di piadine. Tutto qui. Il trucco è cuocere il pollo una volta sola e usarlo in tre modi. La prima sera è la più lunga, le altre due si fanno mentre l\'acqua bolle.'], ['Prima sera', 'Pollo al forno con patate. Lo lascio in forno un\'ora e un quarto, intanto sistemo la cucina. Mangiamo le cosce e teniamo da parte il petto. Non buttare le ossa: domani ci fai il brodo.'], ['Seconda sera', 'Con le ossa faccio un brodo in venti minuti, ci metto gli spinaci e un po\' di petto a pezzetti. Viene una zuppa come quella della domenica. Il limone lo metto alla fine, mai prima, altrimenti diventa amaro.'], ['Terza sera', 'Quello che resta lo salto con le cipolle e lo metto in una piadina. Dieci minuti, ed è la preferita dei bambini. Nessuno si accorge che è lo stesso pollo di lunedì.'], ['Chiusura', 'Dimmi nei commenti cosa hai in frigo adesso: il prossimo video lo faccio con quello.']].map(([t, x]) => ({ t, x }));
  v.intro = 'Tre cene diverse con la stessa spesa da 12 euro. La lista completa è qui sotto.'; v.capitoli = capitoliDa(v.sezioni); v.link = 'La lista della spesa: un pollo, patate, cipolle, spinaci, un limone, piadine.'; v.hashtag = 'cucina ricetteveloci'; D.video.unshift(v); salva(); vai('video', v.id);
}
function vistaAltro(metti) {
  const giorni = Math.floor((Date.now() - D.ultimaCopia) / G), kb = Math.round((localStorage.getItem(K) || '').length / 1024);
  const pick = el('input', { type: 'file', accept: '.json,application/json', id: 'ric', onchange: async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const n = pulisci(JSON.parse(await f.text())); if (!confirm('La copia contiene ' + n.video.length + ' video. Sostituisco quelli che ci sono adesso (' + D.video.length + ')?')) return; const prima = D; D = n; if (!salva()) { D = prima; return; } rotti = false; toast('Copia ricaricata.'); vai('video'); } catch { toast('Questo file non è una copia di VideoLab: non ho cambiato niente.'); } } });
  metti(testata(el('h1', {}, 'Altro'), el('p', { c: 'grande' }, el('b', {}, D.video.length), D.video.length === 1 ? ' video salvato qui' : ' video salvati qui')), el('div', { c: 'foglio' }, el('h2', {}, 'Copia di sicurezza'), el('p', {}, 'I video stanno solo in questo browser (' + kb + ' KB). Se cancelli i dati di navigazione, spariscono.' + (giorni >= 14 && D.video.length ? ' Non fai una copia da ' + giorni + ' giorni.' : '')),
    el('div', { c: 'fila' }, bott('Scarica la copia', () => { D.ultimaCopia = Date.now(); salva(); file('videolab-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(D), 'application/json'); disegna(); toast('Copia scaricata.'); }, 'p')), el('label', { for: 'ric' }, 'Ricarica una copia'), pick),
    el('div', { c: 'foglio' }, el('h2', {}, 'Quanto parli veloce'), el('label', { for: 'pam', style: 'margin-top:0' }, 'Parole al minuto'), el('input', { id: 'pam', type: 'number', min: 80, max: 220, value: D.pam, onchange: e => { const x = Math.round(+e.target.value); if (x >= 80 && x <= 220) { D.pam = x; salva(); toast('Fatto.'); } else { e.target.value = D.pam; toast('Da 80 a 220.'); } } }), el('p', { c: 'mut' }, '140 è una velocità tranquilla. Se la cambi nel gobbo e leggi un po\', si aggiorna da sola.')),
    el('div', { c: 'foglio' }, el('h2', {}, 'Esempio e pulizia'), el('div', { c: 'fila' }, bott('Metti un video di esempio', esempio), D.video.some(v => v.esempio) && bott('Togli gli esempi', () => { D.video = D.video.filter(v => !v.esempio); salva(); disegna(); toast('Esempi tolti.'); })),
      D.video.length ? [el('label', { for: 'canc' }, 'Elimina un video'), el('select', { id: 'canc' }, D.video.map(v => el('option', { value: v.id }, titoloDi(v)))), el('div', { c: 'fila' }, bott('Elimina', () => { const v = D.video.find(x => x.id === $('canc').value); if (!v || !confirm('Elimino «' + titoloDi(v) + '» con copione e copertine? Non si recupera.')) return; D.video = D.video.filter(x => x !== v); salva(); disegna(); }))] : null),
    el('p', { c: 'mut' }, 'VideoLab non è di YouTube e non si collega al tuo canale. Niente viene inviato da nessuna parte.'));
}
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('service-worker.js').catch(() => { });
disegna();
