/* Dati finti, tutti segnati con esempio:true: si tolgono con un tocco. */
(function (g) {
  'use strict';
  g.creaEsempio = function (oggi) {
    const d = n => C.piuGiorni(oggi, n), anno = Number(oggi.slice(0, 4));
    const cli = (id, nome, telefono, indirizzo) => ({ id, nome, telefono, email: '', indirizzo, note: 'Cliente inventato', esempio: true });
    const voce = (id, nome, unita, prezzo, iva) => ({ id, nome, unita, prezzo, iva, esempio: true });
    const riga = (desc, unita, qta, prezzo, sconto = 0, iva = 2200) => ({ desc, unita, qta, prezzo, sconto, iva });
    const clienti = [cli('es-c1', 'Cliente di prova Anna', '000 0000001', 'Via Inventata 1'), cli('es-c2', 'Bar di prova', '000 0000002', 'Piazza Finta 2')];
    const listino = [
      voce('es-v1', 'Manodopera', 'ora', 3500, 2200), voce('es-v2', 'Tinteggiatura pareti', 'm²', 900, 2200),
      voce('es-v3', 'Uscita e sopralluogo', 'a corpo', 4000, 2200), voce('es-v4', 'Punto luce', 'pezzo', 4500, 1000)
    ];
    const prev = (id, num, c, extra) => Object.assign({
      id, anno, num, data: d(-3), validoFino: d(27), stato: 'bozza', clienteId: c.id,
      cliente: { nome: c.nome, telefono: c.telefono, email: '', indirizzo: c.indirizzo },
      titolo: '', righe: [], sconto: 0, acconto: 3000, ivaModo: 'iva', notaIva: '', note: '', accettatoIl: '', pagareEntro: '', pagamenti: [], esempio: true
    }, extra);
    return {
      clienti, listino, preventivi: [
        prev('es-p1', 901, clienti[0], { titolo: 'Rinfresco soggiorno (esempio)', righe: [riga('Tinteggiatura pareti', 'm²', 62000, 900), riga('Uscita e sopralluogo', 'a corpo', 1000, 4000, 10000)] }),
        prev('es-p2', 902, clienti[1], { titolo: 'Nuove luci al banco (esempio)', stato: 'inviato', data: d(-26), validoFino: d(4), righe: [riga('Punto luce', 'pezzo', 6000, 4500, 0, 1000), riga('Manodopera', 'ora', 5500, 3500)] }),
        prev('es-p3', 903, clienti[0], { titolo: 'Riparazione bagno (esempio)', stato: 'accettato', data: d(-40), validoFino: d(-10), accettatoIl: d(-35), pagareEntro: d(-5), righe: [riga('Manodopera', 'ora', 8000, 3500)], pagamenti: [{ id: 'es-g1', data: d(-34), cents: 10000, nota: 'acconto' }] })
      ]
    };
  };
})(this);
