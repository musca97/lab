// Salvataggio, controllo dei dati, date del ripasso, copia di sicurezza.
'use strict';
const Dati = (() => {
  const CHIAVE = 'tecnichememoria.v1';
  const INTERVALLI = [1, 3, 7, 16, 35]; // giorni
  const PRONTE = ['link', 'chunking', 'palazzo', 'richiamo', 'dilazionata', 'fonetico', 'pioli', 'elaborazione', 'alternata', 'acronimi']; // ordine del corso
  const p2 = n => String(n).padStart(2, '0');

  // ---- date: sempre giorni del calendario di chi usa l'app, scritti AAAA-MM-GG
  const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  const utc = s => { const [a, m, g] = s.split('-').map(Number); return Date.UTC(a, m - 1, g); };
  const piu = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
  const tra = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);

  // ---- pulizia: qualunque cosa arrivi, esce un oggetto valido
  const oggetto = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  const intero = (v, min, max, base = min) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : base;
  const testo = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const data = v => {
    if (typeof v !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(v)) return null;
    const t = utc(v);
    return new Date(t).toISOString().slice(0, 10) === v ? v : null;
  };
  const passata = v => { const d = data(v); return d && d <= piu(oggi(), 1) ? d : null; };
  const risultato = v => {
    v = oggetto(v);
    if (!Number.isFinite(v.giuste) || !Number.isFinite(v.totale) || v.totale < 1 || v.totale > 50) return null;
    const totale = intero(v.totale, 1, 50);
    const giuste = intero(v.giuste, 0, totale);
    return { giuste, totale, ordine: intero(v.ordine, 0, giuste, 0), secondi: intero(v.secondi, 0, 36000, 0), data: passata(v.data) || oggi() };
  };
  const tecnicaPulita = v => {
    v = oggetto(v);
    const s = oggetto(v.stelle);
    let passo = intero(v.passo, 0, 6);
    let completata = passata(v.completata);
    if (completata) passo = 6;
    if (passo === 6 && !completata) completata = oggi();
    const pulita = {
      passo, completata,
      sfida: risultato(v.sfida), gioco: risultato(v.gioco), record: risultato(v.record),
      livello: intero(v.livello, 0, 2), visteSfida: intero(v.visteSfida, 0, 9999), visteGioco: intero(v.visteGioco, 0, 9999),
      stelle: { teoria: passata(s.teoria), gioco: passata(s.gioco), ripasso: passata(s.ripasso) },
      frasi: (Array.isArray(v.frasi) ? v.frasi : []).slice(0, 3).map(f => testo(f, 200)),
      miaLista: (Array.isArray(v.miaLista) ? v.miaLista : []).map(f => testo(f, 40)).filter(Boolean).slice(0, 10)
    };
    // presenti solo se qualcuno le ha scritte: stanze del palazzo, domande e risposte proprie
    const stanze = (Array.isArray(v.stanze) ? v.stanze : []).map(f => testo(f, 40)).filter(Boolean).slice(0, 10);
    const coppie = (Array.isArray(v.coppie) ? v.coppie : []).filter(Array.isArray).map(c => [testo(c[0], 80), testo(c[1], 40)]).filter(c => c[0] && c[1]).slice(0, 3);
    if (stanze.length) pulita.stanze = stanze;
    if (coppie.length) pulita.coppie = coppie;
    return pulita;
  };
  const cartaNuova = id => ({ id, livello: 0, prossimo: piu(oggi(), 1), ultimo: null, giuste: 0, sbagliate: 0 });

  function pulisci(v) {
    v = oggetto(v);
    const st = {
      v: 1, creato: passata(v.creato) || oggi(), punti: intero(v.punti, 0, 9999999),
      prova: risultato(v.prova), visteProva: intero(v.visteProva, 0, 9999), tecniche: {}, ripasso: [],
      giorni: [...new Set((Array.isArray(v.giorni) ? v.giorni : []).map(passata).filter(Boolean))].sort().slice(-3000),
      ultimaCopia: passata(v.ultimaCopia), copiaRimandata: passata(v.copiaRimandata), senzaTempo: v.senzaTempo === true
    };
    const t = oggetto(v.tecniche);
    PRONTE.forEach(id => { st.tecniche[id] = tecnicaPulita(t[id]); });
    // prova finale: presente solo se è stata fatta
    const fin = oggetto(v.finale), primo = risultato(fin.primo), migliore = risultato(fin.migliore);
    if (Number.isFinite(v.visteFinale) && v.visteFinale > 0) st.visteFinale = intero(v.visteFinale, 0, 9999);
    if (primo) st.finale = { primo, migliore: migliore && migliore.giuste > primo.giuste ? migliore : primo };
    const visti = new Set(), limite = piu(oggi(), INTERVALLI[4]);
    (Array.isArray(v.ripasso) ? v.ripasso : []).forEach(c => {
      c = oggetto(c);
      if (!Object.hasOwn(Lezioni.CARTE, c.id) || visti.has(c.id)) return;
      const tec = st.tecniche[Lezioni.CARTE[c.id].tecnica];
      const tipo = Lezioni.CARTE[c.id].tipo;
      if (!tec.completata || (tipo === 'mia' && tec.miaLista.length < 2) || (tipo === 'coppie' && !tec.coppie)) return;
      visti.add(c.id);
      let prossimo = data(c.prossimo) || oggi();
      if (prossimo > limite) prossimo = limite;
      st.ripasso.push({ id: c.id, livello: intero(c.livello, 0, 4), prossimo, ultimo: passata(c.ultimo), giuste: intero(c.giuste, 0, 99999), sbagliate: intero(c.sbagliate, 0, 99999) });
    });
    PRONTE.forEach(id => { if (st.tecniche[id].completata) aggiungiCarte(st, id); });
    return st;
  }

  function aggiungiCarte(st, tecnica) {
    Object.keys(Lezioni.CARTE).forEach(id => {
      const c = Lezioni.CARTE[id];
      if (c.tecnica === tecnica && c.tipo !== 'mia' && c.tipo !== 'coppie' && !st.ripasso.some(r => r.id === id)) st.ripasso.push(cartaNuova(id));
    });
  }

  // ---- lettura e scrittura
  let problema = null; // messaggio da mostrare
  let bloccato = false; // vero se i dati salvati sono di una versione più nuova
  function carica() {
    problema = null; bloccato = false;
    let grezzo = null;
    try { grezzo = localStorage.getItem(CHIAVE); } catch { problema = 'Questo browser non lascia salvare i progressi. Puoi usare il corso, ma chiudendo la pagina si perde tutto.'; }
    if (!grezzo) return pulisci({});
    let letto;
    try { letto = JSON.parse(grezzo); } catch { letto = null; }
    if (!letto || typeof letto !== 'object' || Array.isArray(letto)) {
      try { localStorage.setItem(CHIAVE + '.danneggiato', grezzo); } catch { /* spazio finito */ }
      problema = 'I progressi salvati erano rovinati e non si leggono. Se hai una copia di sicurezza, ricaricala da «Altro».';
      return pulisci({});
    }
    if (Number.isFinite(letto.v) && letto.v > 1) {
      bloccato = true;
      problema = 'Questi progressi vengono da una versione più nuova del corso. Per non rovinarli, qui non viene salvato niente. Ricarica la pagina quando sei collegato a internet.';
    }
    return pulisci(letto);
  }
  function salva(st) {
    if (bloccato) return false;
    try { localStorage.setItem(CHIAVE, JSON.stringify(st)); return true; }
    catch { problema = 'Non riesco a salvare i progressi: lo spazio del browser è pieno o bloccato. Scarica subito una copia da «Altro».'; return false; }
  }

  // ---- giorni di allenamento: un giorno saltato non spezza la serie
  function segnaGiorno(st) { const o = oggi(); if (!st.giorni.includes(o)) { st.giorni.push(o); st.giorni.sort(); } }
  function serie(st) {
    let conta = 0, migliore = 0, prima = null;
    st.giorni.forEach(g => { conta = prima && tra(prima, g) <= 2 ? conta + 1 : 1; migliore = Math.max(migliore, conta); prima = g; });
    return { attuale: prima && tra(prima, oggi()) <= 2 ? conta : 0, migliore, totale: st.giorni.length };
  }

  // ---- ripasso
  const daFare = st => st.ripasso.filter(c => c.prossimo <= oggi());
  const prossimaData = st => st.ripasso.map(c => c.prossimo).sort()[0] || null;
  function valuta(st, id, esito) { // 'bene', 'aiuto', 'male'
    const c = st.ripasso.find(r => r.id === id);
    if (!c) return null;
    if (esito === 'bene') c.livello = Math.min(4, c.livello + 1);
    if (esito === 'male') { c.livello = 0; c.sbagliate++; } else c.giuste++;
    c.ultimo = oggi(); c.prossimo = piu(oggi(), INTERVALLI[c.livello]);
    const tec = st.tecniche[Lezioni.CARTE[id].tecnica];
    let stella = false;
    if (esito !== 'male' && !tec.stelle.ripasso && tec.completata && tra(tec.completata, oggi()) >= 7) { tec.stelle.ripasso = oggi(); stella = true; }
    return { giorni: INTERVALLI[c.livello], stella };
  }

  // ---- copia di sicurezza
  const testoCopia = st => JSON.stringify({ app: 'tecnichememoria', formato: 1, esportato: oggi(), dati: st }, null, 1);
  function leggiCopia(t) {
    let x;
    try { x = JSON.parse(t); } catch { return { errore: 'Questo file non è una copia del corso. Cerca un file che si chiama «tecniche-di-memoria», seguito dalla data.' }; }
    if (!x || x.app !== 'tecnichememoria' || !x.dati || typeof x.dati !== 'object' || Array.isArray(x.dati)) return { errore: 'Questo file non è una copia di Tecniche di memoria. I tuoi progressi non sono cambiati.' };
    if (x.formato !== 1 || (Number.isFinite(x.dati.v) && x.dati.v > 1)) return { errore: 'Questa copia viene da una versione diversa del corso e qui non si può leggere. I tuoi progressi non sono cambiati.' };
    return { dati: pulisci(x.dati), esportato: passata(x.esportato) };
  }
  function copiaDaFare(st) {
    if (!st.punti || (st.copiaRimandata && st.copiaRimandata >= oggi())) return false;
    return tra(st.ultimaCopia || st.creato, oggi()) >= 7;
  }

  return { CHIAVE, INTERVALLI, PRONTE, oggi, piu, tra, pulisci, carica, salva, aggiungiCarte, cartaNuova, segnaGiorno, serie,
    daFare, prossimaData, valuta, testoCopia, leggiCopia, copiaDaFare, problema: () => problema };
})();
