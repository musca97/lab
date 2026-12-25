'use strict';
/* Un account solo per tutte le app della suite, facoltativo. Senza account, o finché SERVER in conto.js è vuoto, i dati restano nel browser come sempre.
   Ogni app manda e riceve soltanto i suoi dati, quando è aperta. «O vinci o smetti» ha schermate sue (account.js), ma email e password sono le stesse.
   Regola: i dati dell'app aperta si cambiano solo ricaricando subito la pagina, perché l'app li tiene in memoria e li riscriverebbe. */
const ContoLab = window.ContoLab = (() => {
  const K = 'lab.conto.v1', KB = 'lab.conto.b.', VERSIONE = '2026-12-25', DIARIO = 'lab.diario.v1', FACCIA = 'lab.profilo.v1';
  /* app con una cartella propria. Mai mettere qui le chiavi di RouterLab che finiscono con api_key o api_settings */
  const PROPRIE = { VideoLab: ['videolab.v1'], PreventivoLab: ['preventivolab.v1'], MemoryLab: ['tecnichememoria.v1'], PhoneLab: ['telefonofacile.v1'], LearnLab: ['learnlab.profile.v1'], RouterLab: ['routerlab_state_v2', 'routerlab_guide'] };
  const FUORI = new Set(['copertine']);                                             // troppo pesanti: restano sul dispositivo
  const INTERI = new Set(['preventivi[]', 'video[]', 'archive[]', 'timer', 'corrente', 'spiega', 'finale', 'promptStyle']); // non si mescolano: vale una versione o l'altra
  const PROFONDI = new Set(['viaggi[]', 'libri[]']);                                // si uniscono anche dentro
  const SCELTE = new Set(['voce', 'livello', 'oggetti', 'evita', 'dim', 'suoni', 'ob', 'paga', 'ore', 'cent', 'resto', 'tasso', 'rata', 'extra', 'giorno', 'velocita', 'conto', 'ultima', 'ora', 'obiettivo', 'modo', 'pausa', 'tipo', 'fant', 'sconto', 'quante', 'grandi', 'calma', 'inglese', 'citta', 'squadra', 'tinta', 'gVel', 'gDim', 'lento', 'telTesto', 'base', 'ogni', 'sa', 'sb', 'turni', 'barre', 'vel', 'bpm', 'giro', 'tono', 'min', 'forma', 'pam', 'ivaPredef', 'validitaGiorni', 'meta', 'quanti', 'colore', 'prezzo', 'iva', 'budget', 'cambio', 'suono', 'aiuto']); // preferenze, non punteggi
  let nome = '', chiavi = [], stato = '', inCorso = null, ancora = false, toccato = false, visto = {}, mosso = false, ultima = 0, carte = [], fin = null, email = '', via = false;

  /* ---------- impronte: dicono cosa è cambiato dall'ultima volta senza tenere una seconda copia ---------- */
  const oggetto = v => v && typeof v === 'object' && !Array.isArray(v), ha = (o, k) => Object.prototype.hasOwnProperty.call(o, k), DATA = /^\d{4}-\d\d-\d\d/;
  const canone = v => Array.isArray(v) ? '[' + v.map(canone).join() + ']' : oggetto(v) ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canone(v[k])).join() + '}' : JSON.stringify(v === undefined ? null : v);
  function impronta(v) { const s = canone(v); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
  /* che elenco è: con codice, registro di cose fatte, lista di nomi, oppure posti fissi */
  const unici = l => new Set(l).size === l.length, conId = l => l.every(x => oggetto(x) && ['string', 'number'].includes(typeof x.id)) && unici(l.map(x => String(x.id)));
  function genere(x, y) {
    const t = x.concat(y); if (!t.length) return 'posti'; if (conId(x) && conId(y)) return 'id';
    if (t.every(oggetto) || t.every(v => Array.isArray(v) && DATA.test(v[0]))) return 'registro';
    return t.every(v => typeof v === 'string' && /^\S{1,60}$/.test(v)) && unici(x) && unici(y) ? 'nomi' : 'posti';
  }
  function voci(l, g) { const n = {}; return new Map(l.map(v => { if (g === 'id') return [String(v.id), v]; if (g === 'nomi') return [v, v]; const h = impronta(v); n[h] = (n[h] || 0) + 1; return [h + '#' + n[h], v]; })); }
  function impronte(v, p = '', n = '', o = Object.create(null)) {
    o[p] = impronta(v); if (INTERI.has(n) || (n.endsWith('[]') && !PROFONDI.has(n))) return o;
    if (oggetto(v)) for (const k of Object.keys(v)) impronte(v[k], p + '|' + k, k, o);
    else if (Array.isArray(v)) { const g = genere(v, v); if (g !== 'posti') for (const [k, x] of voci(v, g)) impronte(x, p + '|' + k, n + '[]', o); }
    return o;
  }
  /* b: impronte dell'ultima volta (null la prima). x: dati di qui, y: dati online.
     Cambiato da una parte sola: vale quella. Tolto da una parte e non toccato dall'altra: resta tolto. Cambiato da tutte e due: si unisce quello che si può. */
  function unisci(b, x, y, p = '', n = '') {
    const prima = !b || b[p] === undefined;
    if (x === undefined || y === undefined) { const v = x === undefined ? y : x; return !prima && b[p] === impronta(v) ? undefined : v; }
    const hx = impronta(x), hy = impronta(y); if (hx === hy) return x;
    if (!prima) { if (b[p] === hx) return y; if (b[p] === hy) return x; }
    if (x === null) return y; if (y === null) return x;
    if (INTERI.has(n)) return prima ? y : x;
    if (oggetto(x) && oggetto(y)) { const o = {}; for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const v = unisci(b, ha(x, k) ? x[k] : undefined, ha(y, k) ? y[k] : undefined, p + '|' + k, k); if (v !== undefined) o[k] = v; } return o; }
    if (Array.isArray(x) && Array.isArray(y)) {
      const g = genere(x, y); if (g === 'posti') return x.length === y.length ? x.map((v, i) => unisci(null, v, y[i], '', n)) : x.length > y.length ? x : y;
      const mx = voci(x, g), my = voci(y, g), l = []; for (const k of new Set([...mx.keys(), ...my.keys()])) { const v = unisci(b, mx.get(k), my.get(k), p + '|' + k, n + '[]'); if (v !== undefined) l.push(v); }
      const g0 = v => typeof v === 'string' ? v : Array.isArray(v) ? v[0] : oggetto(v) && v.id === undefined ? v.g : ''; return l.every(v => DATA.test(g0(v))) ? l.sort((a, c) => g0(a) < g0(c) ? -1 : g0(a) > g0(c) ? 1 : 0) : l;
    }
    if (typeof x !== typeof y) return prima ? y : x;
    if (SCELTE.has(n)) return prima ? y : x;
    if (typeof x === 'number') return Math.max(x, y);
    if (typeof x === 'boolean') return x || y;
    if (DATA.test(x) && DATA.test(y)) return x > y ? x : y;
    return prima ? y || x : x || y;
  }
  const leggero = v => Array.isArray(v) ? v.map(leggero) : oggetto(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !FUORI.has(k)).map(([k, x]) => [k, leggero(x)])) : v;
  function rimetti(u, mio) { // le cose pesanti tornano al loro posto, prese da questo dispositivo
    if (oggetto(u) && oggetto(mio)) { for (const k of Object.keys(mio)) if (FUORI.has(k)) u[k] = mio[k]; else if (ha(u, k)) rimetti(u[k], mio[k]); }
    else if (Array.isArray(u) && Array.isArray(mio) && conId(u) && conId(mio)) { const m = voci(mio, 'id'); u.forEach(x => rimetti(x, m.get(String(x.id)))); }
    return u;
  }

  /* ---------- invio e ricezione ---------- */
  const leggiJ = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, vuoto = v => oggetto(v) && !Object.keys(v).length;
  const segno = () => Conto.C.id + ' ' + impronta(Conto.C.k), rigaDi = k => k.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  const base = k => { const x = leggiJ(KB + k); return x && x.di === segno() ? x : null; }; // se cambia account o chiave le impronte vecchie non valgono più
  Conto.collega(c => { try { if (c) localStorage.setItem(K, JSON.stringify(c)); else localStorage.removeItem(K); } catch { } }, () => leggiJ(K));
  Conto.carica(leggiJ(K));
  const attivo = () => Conto.acceso && Conto.dentro;
  const ferma = () => Object.assign(new Error(), { codice: 'ferma' });
  async function giro(k, forza) {
    const chi = segno(), r = rigaDi(k);
    for (let i = 0; i < 5; i++) {
      const on = await Conto.leggi(r); if (!attivo() || segno() !== chi) throw ferma();
      const testo = localStorage.getItem(k), b = base(k); let mio = null; if (testo !== null) { mio = leggiJ(k); if (!oggetto(mio)) mio = null; } else if (b) mio = {}; // c'era e adesso manca: è stato azzerato qui
      const suo = on && on.dati; if (!mio && !suo) return false;
      const m = mio && leggero(mio), u = !suo ? m : !m ? suo : unisci(b && b.b, m, suo) || {}, cambia = !m || canone(u) !== canone(m);
      if (cambia && k !== DIARIO && k !== FACCIA && !forza && toccato) { barra(); return false; }
      if ((!suo || canone(u) !== canone(suo)) && !await Conto.scrivi(r, u, on ? on.giro : 0)) continue;
      if (!attivo() || segno() !== chi) throw ferma();
      if (localStorage.getItem(k) !== testo) continue; // l'app ha salvato intanto: rifaccio il conto
      if (cambia) { if (vuoto(u)) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(rimetti(JSON.parse(JSON.stringify(u)), mio))); }
      localStorage.setItem(KB + k, JSON.stringify({ di: chi, b: impronte(u) }));
      visto[k] = localStorage.getItem(k); if (k === FACCIA) { if (cambia) aggiornaFaccia(); return false; } return cambia && (k !== DIARIO || nome === 'OggiLab');
    }
    throw Object.assign(new Error('Un altro dispositivo sta salvando adesso: riprovo dopo.'), { codice: 'server' });
  }
  function sincronizza(forza) {
    if (!attivo()) return Promise.resolve(false);
    if (inCorso) { if (!forza) { ancora = true; return inCorso; } return inCorso.then(() => sincronizza(true)); }
    inCorso = (async () => { let nuovi = false; for (const k of chiavi) nuovi = await giro(k, forza) || nuovi; ultima = Date.now(); stato = ''; Conto.aggiorna({ quando: ultima }); if (nuovi) ricarica(forza); return true; })()
      .catch(e => { if (e.codice === 'ferma') return false; stato = e.codice ? e.message : e.name === 'QuotaExceededError' ? 'Lo spazio del browser è finito: non riesco a scaricare i dati.' : 'Non sono riuscito ad aggiornare. I dati sono salvi qui.'; if (!e.codice) console.error(e); return false; })
      .finally(() => { inCorso = null; aggiornaCarte(); if (ancora) { ancora = false; mosso = true; } });
    return inCorso;
  }
  function ricarica(forza) {
    let n = 0; try { const x = JSON.parse(sessionStorage.getItem('lab.conto.giri') || '[]').filter(t => Date.now() - t < 60000); n = x.length; sessionStorage.setItem('lab.conto.giri', JSON.stringify(x.concat(Date.now()))); } catch { }
    if (n >= 3 && !forza) return barra(); via = true; location.reload();
  }
  function controlla() {
    if (document.hidden || !attivo()) return; let nuovo = false;
    for (const k of chiavi) { const t = localStorage.getItem(k); if (t !== visto[k]) { visto[k] = t; nuovo = true; } }
    if (nuovo) mosso = true; else if (mosso) { mosso = false; sincronizza(); } // parte quando l'app sta ferma da qualche secondo
  }
  function segui(n, k) {
    if (nome || !n) return; nome = n; chiavi = (k ? [k] : PROPRIE[n] || []).concat(DIARIO, FACCIA); if (!Conto.acceso) return;
    for (const x of chiavi) visto[x] = localStorage.getItem(x);
    for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { toccato = true; }, { capture: true, passive: true });
    setInterval(controlla, 4000); addEventListener('online', () => sincronizza());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - ultima > 30000) sincronizza(); });
    sincronizza();
  }

  /* ---------- aspetto ---------- */
  function stile() {
    if (typeof Piu === 'object') Piu.stile(); if (document.getElementById('conto-css')) return; const s = document.createElement('style'); s.id = 'conto-css';
    s.textContent = '#conto-fin{border:0;padding:0;margin:auto;width:min(460px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);overflow:auto;background:#fffdf7;color:#1d1a16;border-radius:14px;box-shadow:0 20px 60px #0008;position:fixed;inset:0;height:fit-content;z-index:9998}#conto-fin::backdrop{background:#000a}.conto-lab,#conto-fin{color-scheme:light}#conto-fin .piu{border:0;margin:0;background:none}.conto-lab label{display:block;font-weight:700;font-size:1rem;color:inherit;margin:14px 0 4px;letter-spacing:0;text-transform:none}.conto-lab input[type=email],.conto-lab input[type=password],.conto-lab input[type=text]{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:17px;min-height:50px;padding:10px 12px;border:2px solid #8d8370;border-radius:8px;background:#fff;color:#1d1a16;margin:0}.conto-lab label.s{display:flex;gap:10px;align-items:flex-start;font-weight:400}.conto-lab input[type=checkbox]{appearance:auto;-webkit-appearance:checkbox;flex:none;width:24px;height:24px;min-height:0;margin:1px 0 0;accent-color:#1f5f3f}.conto-lab .no{color:#a3221b;font-weight:700;min-height:0;margin:10px 0}.conto-lab .no:empty{display:none}.conto-lab details{margin:14px 0;border:0;padding:0;background:none}.conto-lab summary{cursor:pointer;font-weight:700;min-height:44px;display:list-item;padding:10px 0;color:inherit;background:none;border:0}.conto-lab .d{overflow-wrap:anywhere}.conto-lab h2{text-transform:none!important;letter-spacing:0}.faccia{display:inline-grid;place-items:center;flex:none;border-radius:50%;overflow:hidden;background:#1f5f3f;color:#fff;font-weight:800;line-height:1;font-family:system-ui,"Segoe UI",sans-serif;box-shadow:0 0 0 2px #fff}.faccia img{width:100%;height:100%;object-fit:cover;display:block}.conto-lab .foto{display:flex;align-items:center;gap:14px;margin:14px 0}.conto-lab .foto .f{margin:0;flex:1}#conto-faccia{flex:none;width:44px;height:44px;min-height:0;padding:0;margin:0;border:0;background:none;display:grid;place-items:center;cursor:pointer;box-shadow:none}#conto-faccia[hidden]{display:none}#conto-faccia:focus-visible{outline:3px solid #f2b01e;outline-offset:-1px;border-radius:50%}.conto-lab .dis svg{display:block;width:100%;max-width:320px;height:auto;margin:0 auto 10px}.conto-lab button.largo+button.largo{margin-top:10px}.conto-lab button.largo{width:100%;justify-content:center}.conto-lab button.l{border-color:transparent;text-decoration:underline;padding:11px 4px}.conto-lab button[disabled]{opacity:.6}.conto-lab button.on{background:#1d1a16;color:#fff}.conto-lab button:focus-visible,.conto-lab input:focus-visible,.conto-lab summary:focus-visible{outline:3px solid #2f6fd0;outline-offset:2px}#conto-barra{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:9997;margin:0 auto;max-width:460px;box-shadow:0 8px 30px #0006}#conto-barra p{margin:0}#conto-barra .f{margin:10px 0 0}';
    document.head.append(s);
  }
  function E(t, a, ...f) { const e = document.createElement(t); for (const [k, v] of Object.entries(a || {})) { if (v === null || v === undefined || v === false) continue; if (k.startsWith('on')) e[k] = v; else if (k === 'c') e.className = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...f.flat(3).filter(x => x !== null && x !== undefined && x !== false)); return e; }
  const B = (t, fn, c) => E('button', { type: 'button', c, onclick: fn }, t), P = (t, c) => E('p', { c }, t);
  function detto(t) { stile(); const b = E('div', { c: 'piu conto-lab', id: 'conto-barra', role: 'status' }, P(t)); togliBarra(); document.body.append(b); setTimeout(() => b.remove(), 5000); }
  const togliBarra = () => { const v = document.getElementById('conto-barra'); if (v) v.remove(); };
  function barra() { stile(); togliBarra(); document.body.append(E('div', { c: 'piu conto-lab', id: 'conto-barra', role: 'status' }, P('Ci sono dati nuovi da un altro dispositivo.'), E('div', { c: 'f' }, B('Aggiorna', () => { togliBarra(); sincronizza(true); }, 'p'), B('Dopo', togliBarra)))); }
  /* foto profilo: ritagliata e rimpicciolita qui, senza posizione né altri dati dello scatto; online va cifrata come il resto */
  const leggiFoto = () => { const x = leggiJ(FACCIA), f = x && x.foto; return typeof f === 'string' && f.length < 120000 && /^data:image\/jpeg;base64,[\w+/=]+$/.test(f) ? f : ''; };
  function tondo(d) { const f = leggiFoto(), e = E('span', { c: 'faccia', style: 'width:' + d + 'px;height:' + d + 'px;font-size:' + Math.round(d * .46) + 'px', 'aria-hidden': 'true' }); if (f) { const i = E('img', { src: f, alt: '' }); e.append(i); } else e.append((Conto.C && Conto.C.email || '?')[0].toUpperCase()); return e; }
  let bottoneFaccia = null;
  function aggiornaFaccia() { if (!bottoneFaccia) return; bottoneFaccia.hidden = !attivo(); if (attivo()) bottoneFaccia.replaceChildren(tondo(32)); }
  function faccia() { if (!Conto.acceso) return null; stile(); bottoneFaccia = E('button', { type: 'button', id: 'conto-faccia', 'aria-label': 'Il tuo account', title: 'Il tuo account', onclick: () => apri('dentro') }); aggiornaFaccia(); return bottoneFaccia; }
  function salvaFoto(f) { try { localStorage.setItem(FACCIA, JSON.stringify({ foto: f })); } catch { no('Lo spazio del browser è finito: non riesco a salvare la foto.'); } aggiornaFaccia(); if (nome) sincronizza(); }
  async function rimpicciolisci(file) {
    if (!/^image\//.test(file.type) || file.size > 40e6) no('Scegli una foto, per esempio dalla galleria.'); let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { no('Non riesco ad aprire questa foto. Prova con un\'altra.'); }
    const l = Math.min(b.width, b.height), t = document.createElement('canvas'); t.width = t.height = 240; const g = t.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 240, 240); g.imageSmoothingQuality = 'high'; g.drawImage(b, (b.width - l) / 2, (b.height - l) / 2.6, l, l, 0, 0, 240, 240); b.close(); return t.toDataURL('image/jpeg', .84);
  }
  function campoFoto() {
    const err = E('p', { c: 'no', role: 'alert' }), i = E('input', { type: 'file', accept: 'image/*', id: 'cl-foto', 'aria-label': 'Scegli una foto' }), z = E('div', { c: 'foto' }); i.onclick = () => { err.textContent = ''; };
    const rifai = () => z.replaceChildren(tondo(76), E('div', { c: 'f' }, B(leggiFoto() ? 'Cambia foto' : 'Metti la tua foto', () => i.click()), leggiFoto() ? B('Togli', () => { salvaFoto(''); rifai(); }, 'l') : null));
    i.onchange = async () => { const f = i.files[0]; i.value = ''; if (!f) return; try { salvaFoto(await rimpicciolisci(f)); rifai(); } catch (x) { err.textContent = x.mio ? x.message : 'Non riesco a usare questa foto.'; } }; i.hidden = true; rifai(); return [z, i, err];
  }
  const scordaFoto = () => { localStorage.removeItem(FACCIA); localStorage.removeItem(KB + FACCIA); aggiornaFaccia(); };
  /* riquadro per «Altro» */
  function riquadro(vetrina) {
    const s = scheda(); if (vetrina) return s; const z = E('div', {}); if (s) z.append(s);
    let giri = 0; const menu = () => window.Info && Info.menuApp ? Info.arrivano.then(() => z.append(Info.menuApp(nome))) : giri++ < 40 && setTimeout(menu, 250); menu(); return z; // tutte le app, a scomparsa
  }
  function scheda() {
    if (!Conto.acceso) return null; stile(); const s = E('section', { c: 'piu conto-lab' }); carte = carte.filter(x => x.isConnected).concat(s); riempi(s); return s;
  }
  function riempi(s) {
    s.replaceChildren(...(attivo() ? [E('h2', {}, 'Dove sono i tuoi dati'), E('p', { c: 'd' }, 'Qui e online, chiusi con la tua password. Sei dentro con ', E('b', {}, Conto.C.email), '.'), stato ? P(stato, 'm') : null, E('div', { c: 'f' }, B('Gestisci l\'account', () => apri('dentro')))]
      : [E('h2', {}, 'Dove tieni i dati'), P('Adesso stanno solo su questo dispositivo, e va bene così se ne usi uno. Con un account li ritrovi anche sugli altri: è uno solo per tutte le app.'), stato ? P(stato, 'm') : null, E('div', { c: 'f' }, B('Crea un account', () => apri('crea'), 'p'), B('Ho già un account', () => apri('entra')))]).filter(Boolean));
  }
  const aggiornaCarte = () => { aggiornaFaccia(); carte = carte.filter(x => x.isConnected); carte.forEach(riempi); if (fin && fin.isConnected && fin.dataset.modo === 'dentro' && !fin.contains(document.activeElement && document.activeElement.closest('details'))) apri('dentro'); };

  const PRIVACY = [
    'Gestisce le app Antonio Muscarà. Per qualsiasi domanda sui tuoi dati: skilllllab@gmail.com.',
    'Online arrivano la tua email, le date di accesso, l\'indirizzo IP nei registri tecnici e i dati delle app che apri mentre sei dentro, già cifrati. Chi gestisce le app non ha la chiave e non può leggerli. Vede l\'email, quali app usi, quando salvi e quanto spazio occupi.',
    'Se in un\'app scrivi dati di altre persone, per esempio i clienti in PreventivoLab, anche quelli vanno online cifrati. Se metti la tua foto, va online cifrata anche quella e la vedi solo tu. Le chiavi per le AI di RouterLab e le copertine di VideoLab restano invece sul dispositivo.',
    'I dati servono solo a farti ritrovare le stesse cose su più dispositivi. Niente pubblicità, niente statistiche su di te, niente vendita.',
    'Li conserva Supabase, il servizio che fa da archivio, che può trattare alcuni dati anche fuori dall\'Unione Europea.',
    'Restano finché non elimini l\'account: lo fai da qui, quando vuoi. Puoi chiedere una copia, una correzione o la cancellazione, e fare reclamo al Garante privacy (garanteprivacy.it).'];
  const no = t => { throw Object.assign(new Error(t), { mio: true }); };
  const okEmail = t => /^\S+@\S+\.\S+$/.test(t.trim()) || no('Controlla l\'email: sembra scritta male.'), okPw = (a, b) => { if (a.length < 8) no('La password deve avere almeno 8 caratteri.'); if (a !== b) no('Le due password sono diverse.'); };
  const pw = (id, tipo) => E('input', { type: 'password', id, autocomplete: tipo, maxlength: 200 }), campo = (t, i) => [E('label', { for: i.id }, t), i];
  const vedi = (...c) => E('label', { c: 's' }, E('input', { type: 'checkbox', onchange: e => c.forEach(x => { x.type = e.target.checked ? 'text' : 'password'; }) }), 'Mostra la password');
  function modulo(campi, scritta, fai) {
    const err = E('p', { c: 'no', role: 'alert' }), b = E('button', { type: 'submit', c: 'p largo' }, scritta);
    return E('form', { novalidate: true, onsubmit: async e => {
      e.preventDefault(); e.stopPropagation(); if (b.disabled) return; err.textContent = ''; b.disabled = true; b.textContent = 'Un attimo…';
      try { await fai(); } catch (x) { err.textContent = x.codice || x.mio ? x.message : 'Non ci sono riuscito, riprova tra poco.'; if (!x.codice && !x.mio) console.error(x); }
      b.disabled = false; b.textContent = scritta;
    } }, campi, err, E('div', { c: 'f' }, b));
  }
  const privacy = () => E('details', {}, E('summary', {}, 'Che fine fanno i miei dati'), PRIVACY.map(t => P(t, 'm')));
  function chiudi() { if (!fin) return; const f = fin; fin = null; if (f.close && f.open) f.close(); f.remove(); }
  function apri(modo, avviso) {
    stile(); if (!fin) { fin = E('dialog', { id: 'conto-fin', 'aria-label': 'Account' }); fin.addEventListener('close', () => { if (fin) { fin.remove(); fin = null; } if (Conto.recupero) Conto.recupero = null; }); for (const t of ['keydown', 'keyup', 'keypress', 'input', 'change']) fin.addEventListener(t, e => e.stopPropagation()); document.body.append(fin); if (fin.showModal) fin.showModal(); else fin.setAttribute('open', ''); }
    fin.dataset.modo = modo; const c = SCHERMATE[modo](); fin.replaceChildren(E('div', { c: 'piu conto-lab' }, avviso ? E('p', { role: 'status' }, avviso) : null, c, B(modo === 'benvenuto' ? 'Continua senza account' : 'Chiudi', chiudi, 'l largo'))); fin.scrollTop = 0;
  }
  async function entrato(frase) { stato = ''; toccato = false; try { sessionStorage.setItem('lab.conto.detto', frase); } catch { } const ok = await sincronizza(true); if (via) return; try { sessionStorage.removeItem('lab.conto.detto'); } catch { } aggiornaCarte(); apri('dentro', ok ? frase : 'Sei dentro. I dati si aggiornano appena possibile.'); }
  async function entra(e, p) {
    try { await Conto.entra(e, p); }
    catch (x) {
      if (x.codice !== 'chiave') throw x;
      if (!confirm('Hai cambiato password con il link dell\'email. I dati online erano chiusi con quella vecchia e non si possono più aprire, neanche da chi gestisce le app.\n\nSe hai un altro dispositivo dove usavi già l\'account, premi Annulla. Vai lì, esci dall\'account e rientra con la password nuova: così si sistema tutto.\n\nVuoi ripartire con i dati che hai su questo dispositivo?')) { Conto.esci(); no('Sull\'altro dispositivo esci e rientra con la password nuova, poi riprova qui.'); }
      await Conto.ricomincia();
    }
  }
  const scegli = m => E('div', { c: 'f' }, [['crea', 'Crea account'], ['entra', 'Entra']].map(([k, t]) => E('button', { type: 'button', c: m === k ? 'on' : '', 'aria-pressed': String(m === k), onclick: () => { const i = fin.querySelector('#cl-email'); if (i) email = i.value; apri(k); } }, t)));
  const campoEmail = () => { const i = E('input', { type: 'email', id: 'cl-email', autocomplete: 'username', inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', maxlength: 200 }); i.value = email || (Conto.C && Conto.C.email) || ''; return i; };
  /* prima volta in ogni app: chiede il login e dice a cosa serve. Si può sempre andare avanti senza. */
  const KI = 'lab.conto.invito', DISEGNO = '<svg viewBox="0 0 300 120" aria-hidden="true"><path d="M92 74h26M182 74h26" stroke="#1f5f3f" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/><g fill="#fff" stroke="#1d1a16" stroke-width="3"><rect x="50" y="34" width="38" height="70" rx="7"/><rect x="122" y="24" width="56" height="80" rx="7"/><rect x="212" y="40" width="76" height="50" rx="5"/><path d="M203 100h94"/></g><g fill="#1f5f3f"><rect x="58" y="46" width="22" height="7" rx="3"/><rect x="58" y="59" width="15" height="7" rx="3"/><rect x="132" y="38" width="36" height="8" rx="3"/><rect x="132" y="53" width="25" height="8" rx="3"/><rect x="222" y="50" width="42" height="8" rx="3"/><rect x="222" y="65" width="29" height="8" rx="3"/></g><circle cx="150" cy="82" r="11" fill="#f2c14e"/><path d="m145 82 4 4 7-8" fill="none" stroke="#1d1a16" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const invitati = () => { const x = leggiJ(KI); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  function invita() {
    if (!Conto.acceso || attivo() || !nome || fin || invitati()[nome]) return;
    try { localStorage.setItem(KI, JSON.stringify({ ...invitati(), [nome]: 1 })); } catch { return; } apri('benvenuto');
  }
  const SCHERMATE = {
    benvenuto() {
      const d = E('div', { c: 'dis' }); d.innerHTML = DISEGNO;
      return [d, E('h2', {}, 'Entra e usa ' + nome + ' su tutti i tuoi dispositivi'), P('Con il login ritrovi le stesse cose sul telefono, sul tablet e sul computer. L\'account è uno solo e vale per tutte le app.'),
        B('Crea un account', () => apri('crea'), 'p largo'), B('Ho già un account', () => apri('entra'), 'largo'), P('Se vai avanti senza account funziona tutto lo stesso, ma i dati restano solo su questo dispositivo. Puoi entrare anche dopo, da «Altro».', 'm')];
    },
    crea() {
      const e = campoEmail(), a = pw('cl-pw', 'new-password'), b = pw('cl-pw2', 'new-password'), si = E('input', { type: 'checkbox', id: 'cl-si' });
      return [E('h2', {}, 'Account'), scegli('crea'), P('Non è obbligatorio. Quello che hai già scritto qui resta e si aggiunge all\'account.'), modulo([campo('Email', e), campo('Password (almeno 8 caratteri)', a), campo('Ripeti la password', b), vedi(a, b), privacy(), E('label', { c: 's' }, si, E('span', {}, 'Ho almeno 14 anni, ho letto come vengono trattati i miei dati e accetto che siano salvati online, cifrati.'))], 'Crea account', async () => {
        okEmail(e.value); okPw(a.value, b.value); if (!si.checked) no('Per creare l\'account serve la spunta qui sopra.'); email = e.value;
        if (await Conto.registra(e.value, a.value, { app: 'suite-lab', consenso: VERSIONE, quando: new Date().toISOString() })) return entrato('Account creato.');
        apri('entra', 'Ti ho mandato un\'email: apri il link per confermare, poi torna qui ed entra.');
      })];
    },
    entra() {
      const e = campoEmail(), a = pw('cl-pw', 'current-password');
      return [E('h2', {}, 'Account'), scegli('entra'), modulo([campo('Email', e), campo('Password', a), vedi(a)], 'Entra', async () => { okEmail(e.value); if (!a.value) no('Scrivi la password.'); email = e.value; await entra(e.value, a.value); await entrato('Sei dentro.'); }), B('Password dimenticata?', () => { email = e.value; apri('persa'); }, 'l')];
    },
    persa() {
      const e = campoEmail();
      return [E('h2', {}, 'Password dimenticata'), P('Scrivi la tua email: ti arriva un link per sceglierne una nuova.'), modulo([campo('Email', e), P('Apri il link da un dispositivo dove eri già dentro: lì i tuoi dati ci sono ancora. Se non ne hai uno, quelli online non si possono recuperare.', 'm')], 'Mandami il link', async () => { okEmail(e.value); email = e.value; await Conto.dimenticata(e.value); apri('entra', 'Se l\'email è giusta, tra poco ti arriva il link. Guarda anche nello spam.'); }), B('Indietro', () => apri('entra'), 'l')];
    },
    nuova() {
      const a = pw('cl-n1', 'new-password'), b = pw('cl-n2', 'new-password'), x = Conto.recupero;
      return [E('h2', {}, 'Scegli la password nuova'), x && x.email ? P(x.email, 'd') : null, modulo([campo('Password nuova (almeno 8 caratteri)', a), campo('Ripetila', b), vedi(a, b)], 'Salva la password', async () => { okPw(a.value, b.value); email = await Conto.nuovaPw(a.value); apri('entra', 'Password cambiata. Ora entra con quella nuova.'); })];
    },
    dentro() {
      if (!attivo()) return SCHERMATE.entra(); const v = pw('cl-v', 'current-password'), a = pw('cl-n1', 'new-password'), b = pw('cl-n2', 'new-password'), q = Conto.C.quando;
      return [E('h2', {}, 'Account'), E('p', { c: 'd' }, 'Sei dentro con ', E('b', {}, Conto.C.email), '. Vale per tutte le app aperte su questo dispositivo.'), campoFoto(),
        P(stato || (nome && q ? 'Dati aggiornati: ' + new Date(q).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.' : 'Ogni app aggiorna i suoi dati quando la apri.')), P('FocusLab ha un account a parte. In «O vinci o smetti» entri dalle sue impostazioni, con questa email e questa password.', 'm'),
        E('div', { c: 'f' }, nome ? B('Aggiorna adesso', async () => { const ok = await sincronizza(true); apri('dentro', ok ? 'Tutto aggiornato.' : stato || 'Riprova tra poco.'); }, 'p') : null, B('Esci', () => { if (!confirm('Esci dall\'account? I dati restano su questo dispositivo, ma non si aggiornano più.')) return; Conto.esci(); scordaFoto(); stato = ''; chiudi(); aggiornaCarte(); detto('Sei uscito. I dati restano qui.'); })),
        E('details', {}, E('summary', {}, 'Cambia password'), modulo([campo('Password di adesso', v), campo('Password nuova', a), campo('Ripeti la nuova', b), vedi(v, a, b)], 'Cambia', async () => { okPw(a.value, b.value); await Conto.cambiaPw(v.value, a.value); apri('dentro', 'Password cambiata.'); })), privacy(),
        E('details', {}, E('summary', {}, 'Elimina l\'account'), P('Cancella per sempre l\'email e tutto quello che c\'è online, per tutte le app. I dati su questo dispositivo restano.'), E('div', { c: 'f' }, B('Elimina l\'account', async () => {
          if (!confirm('Elimino l\'account e i dati online di tutte le app. Non si torna indietro. Continuo?')) return;
          try { await Conto.elimina(); Object.keys(localStorage).filter(k => k.startsWith(KB)).forEach(k => localStorage.removeItem(k)); scordaFoto(); stato = ''; chiudi(); aggiornaCarte(); detto('Account eliminato. I dati restano qui.'); } catch (e) { apri('dentro', e.codice ? e.message : 'Non ci sono riuscito, riprova tra poco.'); }
        })))];
    }
  };
  /* un'altra scheda è entrata, uscita o ha rinnovato l'accesso */
  addEventListener('storage', e => { if (e.key !== K) return; const prima = attivo(); Conto.carica(leggiJ(K)); if (prima !== attivo()) { aggiornaCarte(); if (attivo()) sincronizza(); } });
  const avvio = () => {
    if (!Conto.acceso) return; let d = null; try { d = sessionStorage.getItem('lab.conto.detto'); sessionStorage.removeItem('lab.conto.detto'); } catch { }
    if (Conto.recupero) apri('nuova'); else if (Conto.avviso) { apri('entra', Conto.avviso); Conto.avviso = ''; } else if (d) detto(d + ' I tuoi dati sono qui.'); else setTimeout(invita, 700);
  };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', avvio) : setTimeout(avvio);
  return { segui, faccia, riquadro, apri, sincronizza, dentro: attivo, unisci, impronte, dove: t => attivo() ? 'I dati sono su questo dispositivo e, cifrati, nel tuo account.' : t, anche: () => attivo() ? ' Sparisce anche dal tuo account e dagli altri dispositivi.' : '' };
})();
/* app con una cartella propria: il nome arriva dallo script che carica questo file */
(d => { if (!d || !d.app) return; const via = () => ContoLab.segui(d.app); document.body ? via() : addEventListener('DOMContentLoaded', via); })(document.currentScript && document.currentScript.dataset);
