// Archivio cifrato nel browser: AES-GCM, chiave ricavata dalla password (PBKDF2).
// La password non viene salvata: senza, i dati non si recuperano.
//
//   Archivio.esiste('nome-app')
//   await Archivio.crea('nome-app', password, datiIniziali)
//   const dati = await Archivio.apri('nome-app', password)      // errore se sbagliata
//   await Archivio.salva(dati)
//   const testo = await Archivio.copia()                       // da scaricare, resta cifrato
//   Archivio.copiaFatta()                                      // dopo lo scaricamento
//   const dati = await Archivio.ripristina('nome-app', testo, password)  // sostituisce i dati
//   Archivio.serveCopia(7)                                     // true se è ora di fare la copia
//   Archivio.chiudi()
const Archivio = (() => {
  const GIRI = 600000;
  let nome = null, chiave = null, sale = null, coda = Promise.resolve();

  const inTesto = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
  const inByte = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));

  async function ricava(password, s) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: s, iterations: GIRI },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function cifra(dati, k, s) {
    const iv = crypto.getRandomValues(new Uint8Array(12)); // nuovo a ogni salvataggio
    const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(dati)));
    return JSON.stringify({ v: 1, sale: inTesto(s), iv: inTesto(iv), dati: inTesto(c) });
  }
  async function decifra(testo, password) {
    let p, s, iv, c;
    try {
      p = JSON.parse(testo);
      if (p.v !== 1) throw 0;
      s = inByte(p.sale); iv = inByte(p.iv); c = inByte(p.dati);
    } catch { throw new Error('Il file non è una copia valida.'); }
    const k = await ricava(password, s);
    let chiaro;
    try { chiaro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, c); }
    catch { throw new Error('Password sbagliata o dati rovinati.'); }
    return { dati: JSON.parse(new TextDecoder().decode(chiaro)), k, s };
  }
  const usa = (n, k, s) => { nome = n; chiave = k; sale = s; };
  const aperto = () => { if (!chiave) throw new Error('Archivio chiuso.'); };

  return {
    esiste: n => localStorage.getItem(n) !== null,
    async crea(n, password, dati) {
      if (!password) throw new Error('Serve una password.');
      if (localStorage.getItem(n) !== null) throw new Error('Esistono già dei dati.');
      const s = crypto.getRandomValues(new Uint8Array(16)), k = await ricava(password, s);
      const testo = await cifra(dati, k, s);
      if (localStorage.getItem(n) !== null) throw new Error('Esistono già dei dati.');
      localStorage.setItem(n, testo);
      localStorage.setItem(n + '-copia', String(Date.now())); // il conto dei giorni parte da qui
      usa(n, k, s);
      return dati;
    },
    async apri(n, password) {
      const testo = localStorage.getItem(n);
      if (testo === null) throw new Error('Nessun dato salvato.');
      const r = await decifra(testo, password);
      usa(n, r.k, r.s);
      return r.dati;
    },
    salva(dati) {
      aperto();
      const foto = JSON.parse(JSON.stringify(dati)), n = nome, k = chiave, s = sale;
      const lavoro = coda.then(async () => localStorage.setItem(n, await cifra(foto, k, s)));
      coda = lavoro.catch(() => {}); // un errore non blocca i salvataggi dopo; chi chiama lo riceve
      return lavoro;
    },
    async copia() { aperto(); await coda; return localStorage.getItem(nome); },
    copiaFatta() { aperto(); localStorage.setItem(nome + '-copia', String(Date.now())); },
    async ripristina(n, testo, password) {
      const r = await decifra(testo, password); // se fallisce, i dati attuali restano
      await coda;
      localStorage.setItem(n, testo);
      localStorage.setItem(n + '-copia', String(Date.now()));
      usa(n, r.k, r.s);
      return r.dati;
    },
    serveCopia(giorni) { aperto(); return Date.now() - Number(localStorage.getItem(nome + '-copia') || 0) > giorni * 864e5; },
    chiudi() { nome = chiave = sale = null; }
  };
})();
