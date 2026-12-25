'use strict';
/* Account facoltativo di «O vinci o smetti»: schermate, unione dei dati fra dispositivi, invio. Usa conto.js e le funzioni di index.html. */
const APP_CONTO = 'o-vinci-o-smetti', K_CONTO = 'contochiaro-conto', VERS_CONTO = '2026-12-25';
let modoConto = 'crea', emailConto = '', statoConto = '', attesaInvio = 0, inCorso = null, ancora = false;

/* ---------- dove sta l'accesso ---------- */
// con la password dell'app l'accesso sta dentro i dati cifrati; senza, in una voce a parte. Mai nelle copie da scaricare
const leggiConto = () => { try { return JSON.parse(localStorage.getItem(K_CONTO)); } catch { return null; } };
const perArchivio = () => Conto.C ? { ...D, conto: Conto.C } : D;
Conto.collega(c => {
  if (cifrato) { if (D) Archivio.salva(perArchivio()).catch(() => {}); return; }
  try { if (c) localStorage.setItem(K_CONTO, JSON.stringify(c)); else localStorage.removeItem(K_CONTO); } catch { toast('Non riesco a salvare l\'accesso: lo spazio è pieno.'); }
}, () => cifrato ? null : leggiConto());

/* ---------- unione ---------- */
// impronta corta di un valore: serve a capire cosa è cambiato dall'ultima volta senza tenere una seconda copia dei dati
function impronta(v) { const s = JSON.stringify(v); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
const ELENCHI = { giocate: x => String(x.id), rinunce: x => String(x.t), check: x => String(x.t), voti: x => x.t + ' ' + x.nome }, SINGOLI = ['budget', 'limite', 'nuovoLimite', 'paga', 'obiettivo'];
// quello che va online: gli allegati restano sul dispositivo perché pesano, la pausa in corso perché vale solo qui
function daMandare(d) { const p = pulisci(JSON.parse(JSON.stringify(d))), o = { v: 1 }; for (const k of Object.keys(ELENCHI)) o[k] = p[k]; o.giocate = o.giocate.map(g => ({ ...g, allegati: [] })); for (const k of SINGOLI) o[k] = p[k]; return o; }
function impronte(d) { const o = {}; for (const [k, id] of Object.entries(ELENCHI)) for (const x of d[k]) o[k + ' ' + id(x)] = impronta(x); for (const k of SINGOLI) o[k] = impronta(d[k]); return o; }
/* base: impronte dell'ultima volta. Una voce che c'era e da una parte manca è stata cancellata, a meno che dall'altra sia stata cambiata.
   Se è cambiata da tutte e due le parti resta quella di questo dispositivo. */
function unisci(base, mio, suo) {
  const b = base || {}, o = { v: 1 };
  for (const [k, id] of Object.entries(ELENCHI)) {
    const m = new Map(mio[k].map(x => [id(x), x])), s = new Map(suo[k].map(x => [id(x), x])); o[k] = [];
    for (const n of new Set([...m.keys(), ...s.keys()])) {
      const x = m.get(n), y = s.get(n), p = b[k + ' ' + n], scelto = x && y ? (impronta(x) === p ? y : x) : p !== undefined && impronta(x || y) === p ? null : x || y;
      if (scelto) o[k].push(scelto);
    }
    o[k].sort((x, y) => x.t - y.t);
  }
  for (const k of SINGOLI) {
    const x = mio[k], y = suo[k];
    if (b[k] !== undefined) o[k] = impronta(x) === b[k] ? y : x;
    else o[k] = x === null ? y : y === null ? x : k === 'limite' ? Math.min(x, y) : x; // prima volta: fra due limiti vale il più basso
  }
  return o;
}
// mette in D il risultato, senza cambiare gli oggetti che una schermata aperta sta usando
function applica(nuovo) {
  const v = new Map(D.giocate.map(g => [String(g.id), g])), p = pulisci({ ...nuovo });
  D.giocate = p.giocate.map(g => { const c = v.get(String(g.id)); return c ? Object.assign(c, g, { allegati: c.allegati || [] }) : g; });
  for (const k of ['rinunce', 'check', 'voti', ...SINGOLI]) D[k] = p[k];
}

/* ---------- invio e ricezione ---------- */
function programma() { if (!Conto.acceso || !Conto.dentro) return; clearTimeout(attesaInvio); attesaInvio = setTimeout(() => sincronizza(), 2500); }
function sincronizza() {
  if (!Conto.acceso || !Conto.dentro || !D) return Promise.resolve(false);
  if (inCorso) { ancora = true; return inCorso; }
  clearTimeout(attesaInvio);
  inCorso = giro().then(() => { statoConto = ''; return true; }, e => { if (e.codice === 'bloccata') return false; statoConto = e.codice ? e.message : 'Non sono riuscito ad aggiornare. I dati sono salvi qui.'; if (!e.codice) console.error(e); return false; })
    .finally(() => { inCorso = null; if (ancora) { ancora = false; programma(); } if (D && vista === 'conto' && !/INPUT/.test(document.activeElement.tagName)) disegna(); });
  return inCorso;
}
async function giro() {
  const mia = D, chi = Conto.C.id, stessa = () => { if (D !== mia || !Conto.dentro || Conto.C.id !== chi) throw Object.assign(new Error(), { codice: 'bloccata' }); };
  for (let i = 0; i < 5; i++) {
    const on = await Conto.leggi(APP_CONTO); stessa();
    const mio = daMandare(D), suo = on ? daMandare(on.dati) : null, u = suo ? daMandare(unisci(Conto.C.base, mio, suo)) : mio, iu = JSON.stringify(u);
    if (iu !== JSON.stringify(mio)) { applica(u); await salvaQui(); if (['oggi', 'storico', 'numeri'].includes(vista) && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) disegna(); stessa(); }
    if (suo && iu === JSON.stringify(suo)) { Conto.aggiorna({ base: impronte(u), quando: Date.now() }); return; }
    const n = await Conto.scrivi(APP_CONTO, u, on ? on.giro : 0); stessa();
    if (n) { Conto.aggiorna({ base: impronte(u), quando: Date.now() }); return; }
  }
  throw Object.assign(new Error('Un altro dispositivo sta salvando adesso: riprovo dopo.'), { codice: 'server' });
}
addEventListener('online', programma);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(sincronizza, 300); });

/* ---------- schermate ---------- */
function cartaConto() {
  if (!Conto.acceso) return null;
  if (Conto.dentro) return card(el('h2', {}, '👤 Account'), el('p', {}, 'Sei dentro con ', el('b', { style: 'overflow-wrap:anywhere' }, Conto.C.email), '.'), statoConto ? el('p', { c: 'mut' }, statoConto) : null, bott('Gestisci l\'account', () => vai('conto')));
  return card(el('h2', {}, '👤 Account (facoltativo)'), el('p', {}, 'Con un account ritrovi i tuoi dati sul telefono e sul computer, anche se cambi telefono. È lo stesso account delle altre app della suite.'),
    bott('Crea un account', () => { modoConto = 'crea'; vai('conto'); }, 'p'), bott('Ho già un account', () => { modoConto = 'entra'; vai('conto'); }));
}
/* prima volta: chiede il login in cima alla pagina, e si può dire di no. Il segno è lo stesso delle altre app. */
const segniInvito = () => { try { const x = JSON.parse(localStorage.getItem('lab.conto.invito')); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch { return {}; } };
function cartaInvito() {
  if (!Conto.acceso || Conto.dentro || segniInvito()['O vinci o smetti']) return null;
  const fatto = dopo => { try { localStorage.setItem('lab.conto.invito', JSON.stringify({ ...segniInvito(), 'O vinci o smetti': 1 })); } catch { } dopo(); };
  return card(el('h2', {}, 'Entra e usa l\'app su tutti i tuoi dispositivi'), el('p', {}, 'Con il login ritrovi le stesse cose sul telefono, sul tablet e sul computer. Se vai avanti senza, i dati restano solo qui.'),
    bott('Crea un account', () => fatto(() => { modoConto = 'crea'; vai('conto'); }), 'p'), bott('Ho già un account', () => fatto(() => { modoConto = 'entra'; vai('conto'); })), bott('Continua senza account', () => fatto(disegna)));
}
const campoPw = (id, tipo) => el('input', { type: 'password', id, autocomplete: tipo, maxlength: 200, required: true });
function vediPw(...campi) { return el('label', { style: 'font-weight:400' }, el('input', { type: 'checkbox', onchange: e => campi.forEach(c => c.type = e.target.checked ? 'text' : 'password') }), 'Mostra la password'); }
// un modulo che fa una cosa alla volta e scrive l'errore dove si vede
function modulo(titolo, campi, testoBottone, fai) {
  const err = el('p', { c: 'giu', role: 'alert' }), b = el('button', { type: 'submit', c: 'p' }, testoBottone);
  return el('form', { c: 'card', novalidate: true, onsubmit: async e => {
    e.preventDefault(); if (b.disabled) return; err.textContent = ''; b.disabled = true; b.textContent = 'Un attimo…';
    try { await fai(); } catch (x) { err.textContent = x.codice || x.mio ? x.message : 'Non ci sono riuscito, riprova tra poco.'; if (!x.codice && !x.mio) console.error(x); }
    b.disabled = false; b.textContent = testoBottone;
  } }, titolo ? el('h2', {}, titolo) : null, campi.flat(), err, b);
}
const no = t => { throw Object.assign(new Error(t), { mio: true }); };
const controllaEmail = t => /^\S+@\S+\.\S+$/.test(t.trim()) || no('Controlla l\'email: sembra scritta male.');
const controllaPw = (a, b) => { if (a.length < 8) no('La password deve avere almeno 8 caratteri.'); if (a !== b) no('Le due password sono diverse.'); };
async function entrato(frase) { statoConto = ''; await salvaQui(); const ok = await sincronizza(); vista = 'oggi'; vai('conto'); toast(ok ? frase : 'Sei dentro. I dati si aggiornano appena possibile.'); }
async function entraConto(email, pw) {
  try { await Conto.entra(email, pw); }
  catch (e) {
    if (e.codice !== 'chiave') throw e;
    if (!confirm('Hai cambiato password con il link dell\'email. I dati online erano chiusi con quella vecchia e non si possono più aprire, neanche da chi gestisce l\'app.\n\nSe hai un altro dispositivo dove usavi già l\'account, premi Annulla. Vai lì, esci dall\'account e rientra con la password nuova: così si sistema tutto.\n\nVuoi ripartire con i dati che hai su questo dispositivo?')) { Conto.esci(); no('Sull\'altro dispositivo esci e rientra con la password nuova, poi riprova qui.'); }
    await Conto.ricomincia();
  }
}
const PRIVACY_CONTO = [
  'Gestisce l\'app Antonio Muscarà. Per qualsiasi domanda sui tuoi dati: skilllllab@gmail.com.',
  'Online arrivano la tua email, le date di accesso, l\'indirizzo IP nei registri tecnici e i dati dell\'app già cifrati. Chi gestisce l\'app non ha la chiave e non può leggere le giocate. Vede l\'email, quando salvi e quanto spazio occupi.',
  'I dati servono solo a farti ritrovare le stesse cose su più dispositivi. Niente pubblicità, niente statistiche su di te, niente vendita.',
  'Li conserva Supabase, il servizio che fa da archivio, che può trattare alcuni dati anche fuori dall\'Unione Europea.',
  'Restano finché non elimini l\'account: lo fai da qui, quando vuoi. Puoi chiedere una copia, una correzione o la cancellazione, e fare reclamo al Garante privacy (garanteprivacy.it).'];
function vistaConto(metti) {
  if (!Conto.acceso) return metti(el('h1', {}, 'Account'), card(el('p', {}, 'L\'account non è ancora disponibile. I dati restano su questo dispositivo.')), bott('Torna ad Altro', () => vai('altro')));
  if (Conto.dentro) return contoDentro(metti);
  const email = el('input', { type: 'email', id: 'cemail', autocomplete: 'username', inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', maxlength: 200, value: emailConto || (Conto.C && Conto.C.email) || null }), cambia = m => { emailConto = email.value; modoConto = m; disegna(); };
  metti(el('h1', {}, '👤 Account'));
  if (Conto.avviso) { metti(card(el('p', {}, Conto.avviso))); Conto.avviso = ''; }
  if (modoConto === 'dimenticata') return metti(modulo('Password dimenticata', [el('p', {}, 'Scrivi la tua email: ti arriva un link per sceglierne una nuova.'), campoDi('Email', email),
    el('p', { c: 'mut' }, 'Apri il link da un dispositivo dove eri già dentro: lì i tuoi dati ci sono ancora. Se non ne hai uno, quelli online non si possono recuperare.')], 'Mandami il link', async () => {
    controllaEmail(email.value); emailConto = email.value; await Conto.dimenticata(email.value); modoConto = 'entra'; disegna(); toast('Se l\'email è giusta, tra poco ti arriva il link. Guarda anche nello spam.');
  }), bott('Indietro', () => cambia('entra')));
  metti(el('div', { c: 'chip' }, [['crea', 'Crea account'], ['entra', 'Entra']].map(([m, t]) => el('button', { type: 'button', c: modoConto === m ? 'on' : '', 'aria-pressed': String(modoConto === m), onclick: () => cambia(m) }, t))));
  const uniti = D.giocate.length ? el('p', { c: 'mut' }, 'Le giocate che hai già qui vengono unite a quelle dell\'account.') : null;
  if (modoConto === 'entra') { const pw = campoPw('cpw', 'current-password');
    return metti(modulo(null, [campoDi('Email', email), campoDi('Password', pw), vediPw(pw), uniti], 'Entra', async () => { controllaEmail(email.value); if (!pw.value) no('Scrivi la password.'); emailConto = email.value; await entraConto(email.value, pw.value); await entrato('Sei dentro.'); }), bott('Password dimenticata?', () => cambia('dimenticata')), bott('Continua senza account', () => vai('altro'))); }
  const p1 = campoPw('cpw', 'new-password'), p2 = campoPw('cpw2', 'new-password'), si = el('input', { type: 'checkbox', id: 'csi' });
  metti(modulo(null, [el('p', {}, 'Non è obbligatorio. Serve a ritrovare i dati su telefono e computer.'), campoDi('Email', email), campoDi('Password (almeno 8 caratteri)', p1), campoDi('Ripeti la password', p2), vediPw(p1, p2), uniti,
    el('details', {}, el('summary', {}, 'Che fine fanno i miei dati'), PRIVACY_CONTO.map(t => el('p', { c: 'mut' }, t))),
    el('label', { for: 'csi', style: 'font-weight:400' }, si, 'Ho almeno 18 anni, ho letto come vengono trattati i miei dati e accetto che siano salvati online, cifrati.')], 'Crea account', async () => {
    controllaEmail(email.value); controllaPw(p1.value, p2.value); if (!si.checked) no('Per creare l\'account serve la spunta qui sopra.'); emailConto = email.value;
    if (await Conto.registra(email.value, p1.value, { app: APP_CONTO, consenso: VERS_CONTO, quando: new Date().toISOString() })) return entrato('Account creato.');
    modoConto = 'entra'; Conto.avviso = 'Ti ho mandato un\'email: apri il link per confermare, poi torna qui ed entra.'; disegna();
  }), bott('Continua senza account', () => vai('altro')));
}
function contoDentro(metti) {
  const v = campoPw('cv', 'current-password'), n1 = campoPw('cn1', 'new-password'), n2 = campoPw('cn2', 'new-password'), q = Conto.C.quando;
  metti(el('h1', {}, '👤 Account'), card(el('p', {}, 'Sei dentro con ', el('b', { style: 'overflow-wrap:anywhere' }, Conto.C.email), '.'),
    el('p', {}, statoConto || (q ? 'Dati aggiornati: ' + new Date(q).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : 'Sto aggiornando i dati.')),
    el('p', { c: 'mut' }, 'Si aggiornano da soli ogni volta che cambi qualcosa. Foto e PDF delle schedine restano solo su questo dispositivo.'),
    bott('Aggiorna adesso', async () => { const ok = await sincronizza(); disegna(); toast(ok ? 'Tutto aggiornato.' : statoConto || 'Riprova tra poco.'); }, 'p'),
    bott('Esci', () => { if (!confirm('Esci dall\'account? I dati restano su questo dispositivo, ma non si aggiornano più.')) return; Conto.esci(); modoConto = 'entra'; vai('altro'); toast('Sei uscito.'); })),
    el('details', { c: 'card' }, el('summary', {}, 'Cambia password'), modulo(null, [campoDi('Password di adesso', v), campoDi('Password nuova', n1), campoDi('Ripeti la nuova', n2), vediPw(v, n1, n2)], 'Cambia', async () => { controllaPw(n1.value, n2.value); await Conto.cambiaPw(v.value, n1.value); disegna(); toast('Password cambiata.'); })),
    el('details', { c: 'card' }, el('summary', {}, 'Che fine fanno i miei dati'), PRIVACY_CONTO.map(t => el('p', { c: 'mut' }, t))),
    el('details', { c: 'card' }, el('summary', {}, 'Elimina l\'account'), el('p', {}, 'Cancella per sempre l\'email e tutto quello che c\'è online. I dati su questo dispositivo restano.'),
      bott('Elimina l\'account', async () => { if (!confirm('Elimino l\'account e i dati online di tutte le app collegate. Non si torna indietro. Continuo?')) return; try { await Conto.elimina(); modoConto = 'crea'; vai('altro'); toast('Account eliminato.'); } catch (e) { toast(e.codice ? e.message : 'Non ci sono riuscito, riprova tra poco.'); } })),
    bott('Torna ad Altro', () => vai('altro')));
}
function vistaNuovaPw(metti) {
  const a = campoPw('cn1', 'new-password'), b = campoPw('cn2', 'new-password');
  metti(logo(true), modulo('Scegli la password nuova', [Conto.recupero.email ? el('p', { style: 'overflow-wrap:anywhere' }, Conto.recupero.email) : null, campoDi('Password nuova (almeno 8 caratteri)', a), campoDi('Ripetila', b), vediPw(a, b)], 'Salva la password', async () => {
    controllaPw(a.value, b.value); emailConto = await Conto.nuovaPw(a.value); modoConto = 'entra'; Conto.avviso = 'Password cambiata. Ora entra con quella nuova.'; vista = D ? 'conto' : 'oggi'; disegna(); toast('Password cambiata. Ora entra con quella nuova.');
  }), bott('Annulla', () => { Conto.recupero = null; disegna(); }));
}
