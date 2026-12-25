/* PreventivoLab - calcoli. Tutti gli importi sono CENTESIMI interi.
   Regole di arrotondamento ("mezzo centesimo per eccesso"):
   1. riga lorda = quantità × prezzo, arrotondata al centesimo
   2. sconto riga = riga lorda × %, arrotondato; netto = lorda − sconto
   3. sconto sul totale: calcolato una volta sulla somma dei netti, poi diviso tra le
      aliquote IVA col metodo dei resti maggiori (le quote sommano esattamente allo sconto)
   4. IVA calcolata e arrotondata una volta per aliquota, sull'imponibile di quell'aliquota
   5. totale = imponibile + IVA; saldo = totale − acconto
   Quantità in millesimi (1,5 = 1500). Percentuali in centesimi di punto (22% = 2200). */
(function (g) {
  'use strict';
  // (a*b)/d arrotondato per eccesso al mezzo; BigInt per non perdere precisione
  function mulDiv(a, b, d) {
    const n = BigInt(a) * BigInt(b), D = BigInt(d);
    return Number((n * 2n + D) / (D * 2n));
  }
  function totali(q) {
    const conIva = q.ivaModo !== 'senza';
    const righe = q.righe.map(r => {
      const lordo = mulDiv(r.qta, r.prezzo, 1000);
      const sconto = mulDiv(lordo, r.sconto || 0, 10000);
      return { lordo, sconto, netto: lordo - sconto, iva: conIva ? r.iva : 0 };
    });
    const subtotale = righe.reduce((s, r) => s + r.netto, 0);
    const sconto = mulDiv(subtotale, q.sconto || 0, 10000);
    const mappa = new Map();
    for (const r of righe) mappa.set(r.iva, (mappa.get(r.iva) || 0) + r.netto);
    const gruppi = [...mappa].sort((a, b) => b[0] - a[0]).map(([aliquota, netto]) => {
      const prodotto = BigInt(sconto) * BigInt(netto), base = BigInt(subtotale || 1);
      return { aliquota, netto, quota: Number(prodotto / base), resto: Number(prodotto % base) };
    });
    let avanzo = sconto - gruppi.reduce((s, x) => s + x.quota, 0);
    for (const x of [...gruppi].sort((a, b) => b.resto - a.resto)) {
      if (avanzo <= 0) break;
      x.quota++; avanzo--;
    }
    const iva = gruppi.map(x => {
      const imponibile = x.netto - x.quota;
      return { aliquota: x.aliquota, imponibile, imposta: mulDiv(imponibile, x.aliquota, 10000) };
    });
    const imponibile = iva.reduce((s, x) => s + x.imponibile, 0);
    const imposta = iva.reduce((s, x) => s + x.imposta, 0);
    const totale = imponibile + imposta;
    const acconto = mulDiv(totale, q.acconto || 0, 10000);
    return { righe, subtotale, sconto, iva, imponibile, imposta, totale, acconto, saldo: totale - acconto };
  }

  /* Numeri scritti all'italiana: "1.234,50", "12,5", "12.5", "1.200".
     Restituisce un intero in unità 10^-decimali, oppure null se non si capisce. */
  function leggiNumero(testo, decimali) {
    let s = String(testo == null ? '' : testo).replace(/[\s€%]/g, '');
    if (s.includes(',')) {
      if (!/^(\d+|\d{1,3}(\.\d{3})+),\d*$|^,\d+$/.test(s)) return null;
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s) && !/^0\./.test(s)) s = s.replace(/\./g, '');
    const m = /^(\d*)(?:\.(\d*))?$/.exec(s);
    if (!m || (!m[1] && !m[2])) return null;
    const fraz = (m[2] || '').replace(/0+$/, '');
    if (fraz.length > decimali) return null;
    const n = Number((m[1] || '0') + fraz.padEnd(decimali, '0'));
    return Number.isSafeInteger(n) ? n : null;
  }
  function gruppiMigliaia(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function euro(c) {
    const a = Math.abs(c);
    return (c < 0 ? '-' : '') + gruppiMigliaia(String(Math.floor(a / 100))) + ',' + String(a % 100).padStart(2, '0') + ' €';
  }
  // numero senza zeri inutili, per i campi e le quantità
  function numero(n, decimali) {
    const k = 10 ** decimali, f = String(n % k).padStart(decimali, '0').replace(/0+$/, '');
    return String(Math.floor(n / k)) + (f ? ',' + f : '');
  }

  function oggi(d = new Date()) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function piuGiorni(iso, n) { const [a, m, d] = iso.split('-').map(Number); return oggi(new Date(a, m - 1, d + n, 12)); }
  function dataValida(s) {
    return typeof s === 'string' && /^(19|20)\d\d-\d\d-\d\d$/.test(s) && piuGiorni(s, 0) === s;
  }
  function dataIt(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }

  const statoVisto = (q, giorno) => q.stato === 'inviato' && q.validoFino && q.validoFino < giorno ? 'scaduto' : q.stato;

  function incasso(q, giorno) {
    const t = totali(q);
    const ricevuto = q.pagamenti.reduce((s, p) => s + p.cents, 0);
    const residuo = t.totale - ricevuto;
    const accettato = q.stato === 'accettato';
    return {
      totale: t.totale, acconto: t.acconto, ricevuto, residuo,
      daIncassare: accettato && residuo > 0,
      accontoMancante: accettato ? Math.max(0, t.acconto - ricevuto) : 0,
      inRitardo: accettato && residuo > 0 && !!q.pagareEntro && q.pagareEntro < giorno
    };
  }

  // prossimo numero libero nell'anno (gli esempi non contano)
  function prossimoNumero(lista, anno) {
    return lista.reduce((m, q) => !q.esempio && q.anno === anno ? Math.max(m, q.num) : m, 0) + 1;
  }
  function doppione(lista, q) {
    return lista.some(x => x.id !== q.id && !x.esempio && x.anno === q.anno && x.num === q.num);
  }

  /* Prezzo giusto. Importi in centesimi, ore in centesimi di ora, percentuali come sopra.
     costo orario = (spese + guadagno / (1 − quota da parte)) / ore vendibili
     prezzo lavoro = (ore × costo orario + materiali) × (1 + margine) */
  function prezzoGiusto(v) {
    if (!(v.ore > 0) || v.quota >= 10000) return null;
    const lordo = mulDiv(v.guadagno, 10000, 10000 - v.quota);
    const mensile = v.spese + lordo;
    const orario = mulDiv(mensile, 100, v.ore);
    const manodopera = mulDiv(orario, v.oreLavoro, 100);
    const costo = manodopera + v.materiali;
    const margine = mulDiv(costo, v.margine, 10000);
    return { lordo, mensile, orario, manodopera, costo, margine, prezzo: costo + margine };
  }

  // CSV per Excel italiano. Le celle che sembrano formule ricevono un apostrofo davanti.
  function cellaCsv(v) {
    let s = String(v == null ? '' : v);
    if (!/^-?\d+(,\d+)?$/.test(s) && /^[=+\-@\t\r|%]/.test(s.replace(/^[ \n]+/, ''))) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  const csv = righe => '\uFEFF' + righe.map(r => r.map(cellaCsv).join(';')).join('\r\n') + '\r\n';

  const C = { mulDiv, totali, leggiNumero, euro, numero, oggi, piuGiorni, dataValida, dataIt, statoVisto, incasso, prossimoNumero, doppione, prezzoGiusto, cellaCsv, csv };
  if (typeof module !== 'undefined') module.exports = C; else g.C = C;
})(this);
