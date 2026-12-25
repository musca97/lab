'use strict';
/* Account facoltativo, uguale per tutte le app della suite. Questo file sta in «Suite Lab/comune» e, identico, in «O vinci o smetti»: se cambia uno, copialo nell'altro.
   Qui c'è solo il collegamento: aspetto e unione dei dati stanno in conto-lab.js (suite) e account.js (O vinci o smetti).
   Finché SERVER è vuoto l'account è spento e l'app non lo mostra.
   La chiave da mettere qui è quella pubblica («publishable»). Mai quella «secret» o «service_role»: aprirebbe i dati a chiunque.

   Cosa arriva al server: email, un codice ricavato dalla password (non la password) e i dati già cifrati.
   password + email --PBKDF2--> radice --HKDF--> «accesso» (fa da password per il server) e «apri» (resta qui)
   I dati sono chiusi con una chiave a caso, che online sta solo chiusa con «apri». Così cambiare password non obbliga a rifare tutto. */
const SERVER = { url: '', key: '' };

const Conto = (() => {
  const GIRI = 600000, B = s => new TextEncoder().encode(s), S = () => crypto.subtle;
  const b64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const da64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let C = null, ricorda = () => {}, rileggi = () => null, rinnovo = null, sospesa = null;

  /* ---------- cifratura ---------- */
  const hkdf = async (seme, uso) => new Uint8Array(await S().deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: B('suite-lab'), info: B(uso) }, await S().importKey('raw', seme, 'HKDF', false, ['deriveBits']), 256));
  const aes = k => S().importKey('raw', k, 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function deriva(email, pw) {
    const base = await S().importKey('raw', B(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
    const r = new Uint8Array(await S().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: B('suite-lab:' + email.trim().toLowerCase()), iterations: GIRI }, base, 256));
    return { accesso: 'Lb1!' + b64(await hkdf(r, 'accesso')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), apri: await hkdf(r, 'apri') };
  }
  async function chiudi(k, testo, legato) { const n = crypto.getRandomValues(new Uint8Array(12)); return { v: 1, n: b64(n), x: b64(await S().encrypt({ name: 'AES-GCM', iv: n, additionalData: B(legato) }, await aes(k), B(testo))) }; }
  const apri = async (k, b, legato) => new TextDecoder().decode(await S().decrypt({ name: 'AES-GCM', iv: da64(b.n), additionalData: B(legato) }, await aes(k), da64(b.x)));
  const avvolgi = (k, conCosa) => chiudi(conCosa, b64(k), 'chiave');
  const svolgi = async (b, conCosa) => { try { return da64(await apri(conCosa, b, 'chiave')); } catch { return null; } };

  /* ---------- server ---------- */
  const errore = (codice, testo, stato) => Object.assign(new Error(testo), { codice, stato });
  const scaduto = () => { if (C) { C = { ...C, access: '', refresh: '', exp: 0 }; ricorda(C); } return errore('scaduto', 'Devi rientrare con la password.'); };
  const FRASI = [[/invalid.*(login|credentials)/i, 'Email o password sbagliata.'], [/not confirmed/i, 'Prima apri il link che ti è arrivato per email.'], [/already (registered|exists)/i, 'Hai già un account con questa email: tocca «Entra».'],
    [/different from the old/i, 'La password nuova deve essere diversa da quella vecchia.'], [/security purposes|rate limit/i, 'Troppi tentativi: aspetta qualche minuto e riprova.'], [/password/i, 'Password troppo debole: usa almeno 8 caratteri.'],
    [/signups? not allowed|signup.*disabled/i, 'Per ora non si possono creare account nuovi.'], [/email.*invalid|validate email/i, 'Controlla l\'email: sembra scritta male.']];
  async function manda(via, opzioni) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
    try { return await fetch(SERVER.url + via, { ...opzioni, signal: stop.signal, headers: { apikey: SERVER.key, 'Content-Type': 'application/json', ...opzioni.headers } }); }
    catch { throw errore('rete', 'Non riesco a collegarmi: controlla internet e riprova.'); } finally { clearTimeout(t); }
  }
  async function auth(via, corpo, gettone) {
    const r = await manda('/auth/v1/' + via, { method: gettone ? 'PUT' : 'POST', headers: gettone ? { Authorization: 'Bearer ' + gettone } : {}, body: JSON.stringify(corpo) }), j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    const m = String(j.msg || j.error_description || j.message || ''), f = FRASI.find(([x]) => x.test(m));
    throw errore('auth', f ? f[1] : 'Non ci sono riuscito, riprova tra poco.', r.status);
  }
  function tieni(j) {
    const id = j.user.id, stesso = C && C.id === id;
    C = { ...(stesso ? C : {}), access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, email: j.user.email, id };
    ricorda(C); return C;
  }
  async function gettone() {
    if (!C || !C.refresh) throw scaduto();
    if (C.exp - Date.now() > 60000) return C.access;
    const vecchio = C.refresh;
    rinnovo = rinnovo || auth('token?grant_type=refresh_token', { refresh_token: vecchio }).then(tieni).catch(e => {
      const altra = rileggi(); if (altra && altra.refresh && altra.refresh !== vecchio) { C = altra; return C; } // l'ha già rinnovato un'altra scheda
      throw e.stato >= 400 && e.stato < 500 && e.stato !== 429 ? scaduto() : e;
    }).finally(() => { rinnovo = null; });
    return (await rinnovo).access;
  }
  async function tab(q, o = {}) {
    const r = await manda('/rest/v1/' + q, { ...o, headers: { Authorization: 'Bearer ' + await gettone(), Prefer: 'return=representation', ...o.headers } });
    if (r.status === 401) throw scaduto();
    if (!r.ok && r.status !== 409) throw errore('server', 'L\'archivio online non risponde bene (errore ' + r.status + ').', r.status);
    return r;
  }
  const riga = async app => (await (await tab('salvataggi?select=dati,giro&app=eq.' + app)).json())[0] || null;
  // giro: quante volte è stata scritta la riga. Se nel frattempo ha scritto un altro dispositivo, il numero non torna e si riprova
  async function scriviRiga(app, dati, giro) {
    if (!giro) { const r = await tab('salvataggi', { method: 'POST', body: JSON.stringify({ app, dati, giro: 1 }) }); return r.status === 409 ? 0 : 1; }
    const l = await (await tab('salvataggi?app=eq.' + app + '&giro=eq.' + giro, { method: 'PATCH', body: JSON.stringify({ dati, giro: giro + 1 }) })).json();
    return l.length ? giro + 1 : 0;
  }

  /* ---------- la chiave dei dati ---------- */
  const usaChiave = k => { const x = b64(k); if (C.k !== x) C = { ...C, k: x, base: null }; ricorda(C); };
  async function apriChiave(conCosa) {
    for (let i = 0; i < 3; i++) {
      const on = await riga('chiave');
      if (!on) { const k = C.k ? da64(C.k) : crypto.getRandomValues(new Uint8Array(32)); if (await scriviRiga('chiave', { pw: await avvolgi(k, conCosa) }, 0)) return usaChiave(k); continue; }
      const k = await svolgi(on.dati.pw, conCosa) || (on.dati.pw2 && await svolgi(on.dati.pw2, conCosa)); if (k) return usaChiave(k);
      // password rifatta dal link dell'email: questo dispositivo ha ancora la chiave, la richiudo con la password nuova
      if (C.k) { if (await scriviRiga('chiave', { pw: await avvolgi(da64(C.k), conCosa) }, on.giro)) return; continue; }
      sospesa = conCosa; throw errore('chiave', 'I dati online sono chiusi con la password vecchia.');
    }
    throw errore('server', 'Non ci sono riuscito, riprova tra poco.');
  }

  return {
    get acceso() { return !!(SERVER.url && SERVER.key); },
    get dentro() { return !!(C && C.refresh && C.k); },
    get C() { return C; },
    recupero: null,
    collega(salva, leggi) { ricorda = salva; rileggi = leggi; },
    carica(x) { C = x && typeof x === 'object' && typeof x.id === 'string' ? x : null; sospesa = null; },
    aggiorna(x) { if (C) { C = { ...C, ...x }; ricorda(C); } },
    /** false: account creato, ma prima di entrare va confermata l'email */
    async registra(email, pw, consenso) { const d = await deriva(email, pw), j = await auth('signup?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email: email.trim(), password: d.accesso, data: consenso }); if (!j.access_token) return false; tieni(j); await apriChiave(d.apri); return true; },
    async entra(email, pw) { const d = await deriva(email, pw); tieni(await auth('token?grant_type=password', { email: email.trim(), password: d.accesso })); await apriChiave(d.apri); },
    /** chiave persa: quello che c'è online non si apre più. Lo si toglie e si riparte con una chiave nuova */
    async ricomincia() { if (!sospesa) throw scaduto(); await tab('salvataggi?app=neq.chiave', { method: 'DELETE' }); const on = await riga('chiave'), k = crypto.getRandomValues(new Uint8Array(32)); if (!await scriviRiga('chiave', { pw: await avvolgi(k, sospesa) }, on ? on.giro : 0)) throw errore('server', 'Riprova tra poco.'); sospesa = null; usaChiave(k); },
    dimenticata: email => auth('recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), { email: email.trim() }),
    async nuovaPw(pw) { const x = this.recupero; if (!x || !x.email) throw errore('auth', 'Il link è scaduto: chiedine un altro.'); await auth('user', { password: (await deriva(x.email, pw)).accesso }, x.gettone); this.recupero = null; return x.email; },
    async cambiaPw(vecchia, nuova) {
      const v = await deriva(C.email, vecchia), n = await deriva(C.email, nuova); if (v.accesso === n.accesso) throw errore('auth', 'La password nuova deve essere diversa da quella vecchia.');
      tieni(await auth('token?grant_type=password', { email: C.email, password: v.accesso }));
      // prima metto online la chiave chiusa in tutti e due i modi: se qualcosa si ferma a metà, una delle due password apre sempre
      const k = da64(C.k), pw = await avvolgi(k, v.apri), pn = await avvolgi(k, n.apri), on = await riga('chiave'), g = on && await scriviRiga('chiave', { pw, pw2: pn }, on.giro); if (!g) throw errore('server', 'Riprova tra poco.');
      await auth('user', { password: n.accesso }, C.access); await scriviRiga('chiave', { pw: pn }, g).catch(() => {});
    },
    esci() { const g = C && C.access; if (g) manda('/auth/v1/logout?scope=local', { method: 'POST', headers: { Authorization: 'Bearer ' + g } }).catch(() => {}); if (C) { C = { ...C, access: '', refresh: '', exp: 0 }; ricorda(C); } },
    /** toglie dati online ed email. Quello che c'è sul dispositivo resta */
    async elimina() { await tab('salvataggi?app=neq.', { method: 'DELETE' }); await tab('rpc/elimina_account', { method: 'POST', body: '{}' }); C = null; ricorda(null); },
    async leggi(app) { const r = await riga(app); if (!r) return null; let t; try { t = await apri(da64(C.k), r.dati, C.id + ' ' + app); } catch { throw scaduto(); } return { dati: JSON.parse(t), giro: r.giro }; },
    async scrivi(app, dati, giro) { const t = JSON.stringify(dati); if (t.length > 1300000) throw errore('pieno', 'I dati sono troppi per l\'archivio online.'); return scriviRiga(app, await chiudi(da64(C.k), t, C.id + ' ' + app), giro); }
  };
})();
// i link delle email tornano qui con un permesso nell'indirizzo: lo tolgo subito. Serve solo quello della password dimenticata
if (/access_token=|error=|error_code=/.test(location.hash)) {
  const h = new URLSearchParams(location.hash.slice(1)), g = h.get('access_token');
  if (g && h.get('type') === 'recovery') { let email = ''; try { const p = g.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); email = JSON.parse(atob(p)).email || ''; } catch { } Conto.recupero = { gettone: g, email }; }
  else if (g) Conto.avviso = 'Email confermata. Ora puoi entrare.';
  else Conto.avviso = 'Il link è scaduto o è già stato usato. Chiedine un altro.';
  history.replaceState(null, '', location.pathname + location.search);
}
