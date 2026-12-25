/* PreventivoLab - dati: forma, controllo di tutto ciò che si carica, salvataggio nel browser. */
(function (g) {
  'use strict';
  const C = g.C || require('./calcoli.js');
  const CHIAVE = 'preventivolab.v1', ROVINATI = CHIAVE + '-rovinati';
  const UNITA = ['ora', 'pezzo', 'm²', 'giorno', 'a corpo'];
  const STATI = ['bozza', 'inviato', 'accettato', 'rifiutato'];
  const MAX = { qta: 99999999, prezzo: 99999999999, pct: 10000, logo: 210000, firma: 120000 };

  function vuoto() {
    return {
      app: 'preventivolab', v: 1,
      dati: { nome: '', indirizzo: '', telefono: '', email: '', rigaFiscale: '', logo: '', ivaModo: 'iva', ivaPredef: 2200, notaSenzaIva: '', validitaGiorni: 30 },
      clienti: [], listino: [], preventivi: [],
      calcolo: { spese: '', guadagno: '', quota: '', ore: '', oreLavoro: '', materiali: '', margine: '' }
    };
  }

  class Errore extends Error { }
  const serve = (ok, cosa) => { if (!ok) throw new Errore(cosa); };
  const ogg = (x, cosa) => (serve(x && typeof x === 'object' && !Array.isArray(x), cosa), x);
  const testo = (x, max = 2000) => { if (x == null) return ''; serve(typeof x === 'string' && x.length <= max, 'testo non valido'); return x; };
  const intero = (x, min, max) => (serve(Number.isInteger(x) && x >= min && x <= max, 'numero non valido'), x);
  const uno = (x, lista) => (serve(lista.includes(x), 'valore non previsto'), x);
  const ident = x => (serve(typeof x === 'string' && /^[\w-]{1,40}$/.test(x), 'codice non valido'), x);
  const data = (x, opz) => { if (opz && !x) return ''; serve(C.dataValida(x), 'data non valida'); return x; };
  const lista = (x, max = 20000) => (serve(Array.isArray(x) && x.length <= max, 'elenco non valido'), x);
  const logo = x => { const s = testo(x, MAX.logo); serve(!s || /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s), 'logo non valido'); return s; };
  const firma = x => { const s = testo(x, MAX.firma); serve(!s || /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s), 'firma non valida'); return s; };

  const controlla = {
    dati(x) {
      ogg(x, 'dati mancanti'); const v = vuoto().dati;
      return {
        nome: testo(x.nome, 120), indirizzo: testo(x.indirizzo, 200), telefono: testo(x.telefono, 60), email: testo(x.email, 120),
        rigaFiscale: testo(x.rigaFiscale, 200), logo: logo(x.logo), ivaModo: uno(x.ivaModo ?? v.ivaModo, ['iva', 'senza']),
        ivaPredef: intero(x.ivaPredef ?? v.ivaPredef, 0, MAX.pct), notaSenzaIva: testo(x.notaSenzaIva, 500),
        validitaGiorni: intero(x.validitaGiorni ?? v.validitaGiorni, 1, 365)
      };
    },
    cliente(x) {
      ogg(x, 'cliente');
      return { id: ident(x.id), nome: testo(x.nome, 120), telefono: testo(x.telefono, 60), email: testo(x.email, 120), indirizzo: testo(x.indirizzo, 200), note: testo(x.note), sconto: intero(x.sconto ?? 0, 0, MAX.pct), esempio: x.esempio === true };
    },
    voce(x) {
      ogg(x, 'voce');
      return { id: ident(x.id), nome: testo(x.nome, 300), unita: uno(x.unita, UNITA), prezzo: intero(x.prezzo, 0, MAX.prezzo), iva: intero(x.iva, 0, MAX.pct), esempio: x.esempio === true };
    },
    riga(x) {
      ogg(x, 'riga');
      return { desc: testo(x.desc, 500), unita: uno(x.unita, UNITA), qta: intero(x.qta, 0, MAX.qta), prezzo: intero(x.prezzo, 0, MAX.prezzo), sconto: intero(x.sconto, 0, MAX.pct), iva: intero(x.iva, 0, MAX.pct) };
    },
    preventivo(x) {
      ogg(x, 'preventivo'); const c = ogg(x.cliente, 'cliente del preventivo');
      return {
        id: ident(x.id), anno: intero(x.anno, 1900, 2099), num: intero(x.num, 1, 999999), data: data(x.data), validoFino: data(x.validoFino, true),
        stato: uno(x.stato, STATI), clienteId: x.clienteId ? ident(x.clienteId) : '',
        cliente: { nome: testo(c.nome, 120), telefono: testo(c.telefono, 60), email: testo(c.email, 120), indirizzo: testo(c.indirizzo, 200) },
        titolo: testo(x.titolo, 200), righe: lista(x.righe, 500).map(controlla.riga), sconto: intero(x.sconto, 0, MAX.pct), acconto: intero(x.acconto, 0, MAX.pct),
        ivaModo: uno(x.ivaModo, ['iva', 'senza']), notaIva: testo(x.notaIva, 500), note: testo(x.note, 3000),
        accettatoIl: data(x.accettatoIl, true), pagareEntro: data(x.pagareEntro, true),
        inviatoIl: data(x.inviatoIl, true), firma: firma(x.firma), firmatoIl: data(x.firmatoIl, true),
        pagamenti: lista(x.pagamenti, 500).map(p => (ogg(p, 'pagamento'), { id: ident(p.id), data: data(p.data), cents: intero(p.cents, 1, Number.MAX_SAFE_INTEGER), nota: testo(p.nota, 200) })),
        esempio: x.esempio === true
      };
    },
    calcolo(x) {
      const v = vuoto().calcolo; if (x == null) return v; ogg(x, 'calcolo');
      for (const k in v) v[k] = testo(x[k], 30);
      return v;
    }
  };

  /* stretto = true: al primo errore si rifiuta tutto (ripristino di una copia).
     stretto = false: si salva ciò che è leggibile e si conta quello scartato. */
  function leggi(obj, stretto) {
    ogg(obj, 'non è un file di PreventivoLab');
    serve(obj.app === 'preventivolab' && obj.v === 1, 'non è un file di PreventivoLab');
    const s = vuoto(); let scartati = 0;
    const prova = (f, alt) => { try { return f(); } catch (e) { if (stretto) throw e; scartati++; return alt; } };
    s.dati = prova(() => controlla.dati(obj.dati), s.dati);
    s.calcolo = prova(() => controlla.calcolo(obj.calcolo), s.calcolo);
    for (const [k, f] of [['clienti', controlla.cliente], ['listino', controlla.voce], ['preventivi', controlla.preventivo]]) {
      const visti = new Set();
      s[k] = prova(() => lista(obj[k]), []).map(x => prova(() => { const r = f(x); serve(!visti.has(r.id), 'codice ripetuto'); visti.add(r.id); return r; }, null)).filter(Boolean);
    }
    return { stato: s, scartati };
  }

  function carica(storage) {
    let grezzo = null;
    try { grezzo = storage.getItem(CHIAVE); } catch (e) { return { stato: vuoto(), avviso: 'Questo browser non lascia salvare i dati. Quello che scrivi si perde chiudendo la pagina.', blocco: true }; }
    if (grezzo == null) return { stato: vuoto(), avviso: '' };
    let esito = null;
    try { esito = leggi(JSON.parse(grezzo), false); } catch (e) { }
    if (esito && !esito.scartati) return { stato: esito.stato, avviso: '' };
    try {
      let k = ROVINATI;
      for (let i = 2; storage.getItem(k) != null && storage.getItem(k) !== grezzo; i++) k = ROVINATI + '-' + i;
      storage.setItem(k, grezzo);
    } catch (e) {
      return { stato: esito ? esito.stato : vuoto(), blocco: true, avviso: 'I dati salvati sono in parte illeggibili e non c’è spazio per metterli da parte. Per non perderli, ora non salvo niente.' };
    }
    return {
      stato: esito ? esito.stato : vuoto(),
      avviso: (esito ? 'Alcuni dati salvati non si leggevano (' + esito.scartati + '): il resto è al suo posto. ' : 'I dati salvati non si leggevano: riparto da zero. ') +
        'L’originale è messo da parte: lo puoi scaricare da Altro.'
    };
  }

  const D = { CHIAVE, ROVINATI, UNITA, STATI, MAX, vuoto, leggi, carica, controlla };
  if (typeof module !== 'undefined') module.exports = D; else g.D = D;
})(this);
