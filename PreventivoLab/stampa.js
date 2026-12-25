/* Il foglio A4 e il testo per WhatsApp. Il testo dell'utente entra solo con textContent. */
(function (g) {
  'use strict';
  const pct = bp => C.numero(bp, 2) + '%';
  const numeroDi = q => q.num + '/' + q.anno;
  const PLURALI = { ora: 'ore', pezzo: 'pezzi', giorno: 'giorni' };
  const quanto = r => C.numero(r.qta, 3) + ' ' + (r.qta === 1000 ? r.unita : PLURALI[r.unita] || r.unita);
  const AVVISO = 'Preventivo, non è una fattura.';

  function foglio(q, dati) {
    const t = C.totali(q), iva = q.ivaModo !== 'senza', conSconto = q.righe.some(r => r.sconto);
    const righeTxt = s => String(s || '').split('\n').filter(Boolean);
    const testa = el('header', { class: 'f-testa' },
      el('div', {}, dati.logo ? el('img', { src: dati.logo, alt: '', class: 'f-logo' }) : null,
        el('p', { class: 'f-ditta' }, dati.nome || 'Nome della tua attività'),
        [dati.indirizzo, dati.telefono, dati.email, dati.rigaFiscale].filter(Boolean).map(x => el('p', {}, x))),
      el('div', { class: 'f-titolo' }, el('h1', {}, 'PREVENTIVO'), el('p', { class: 'f-num' }, 'n. ' + numeroDi(q)),
        el('p', {}, 'Data: ' + C.dataIt(q.data)), q.validoFino ? el('p', {}, 'Valido fino al ' + C.dataIt(q.validoFino)) : null));
    const c = q.cliente;
    const per = el('section', { class: 'f-per' }, el('p', { class: 'f-piccolo' }, 'Per'),
      el('p', { class: 'f-nome' }, c.nome || 'Cliente'), [c.indirizzo, c.telefono, c.email].filter(Boolean).map(x => el('p', {}, x)));
    const intest = ['Descrizione', 'Q.tà', 'Prezzo', conSconto ? 'Sconto' : null, iva ? 'IVA' : null, 'Importo'].filter(Boolean);
    const tabella = el('table', { class: 'f-tab' },
      el('thead', {}, el('tr', {}, intest.map((x, i) => el('th', { class: i ? 'n' : '' }, x)))),
      el('tbody', {}, q.righe.map((r, i) => el('tr', {},
        el('td', {}, r.desc),
        el('td', { class: 'n' }, quanto(r)),
        el('td', { class: 'n' }, C.euro(r.prezzo)),
        conSconto ? el('td', { class: 'n' }, r.sconto ? pct(r.sconto) : '') : null,
        iva ? el('td', { class: 'n' }, pct(r.iva)) : null,
        el('td', { class: 'n' }, C.euro(t.righe[i].netto))))));
    const rigaTot = (a, b, cls) => el('div', { class: cls || '' }, el('span', {}, a), el('span', {}, b));
    const tot = el('section', { class: 'f-tot' },
      t.sconto ? [rigaTot('Somma righe', C.euro(t.subtotale)), rigaTot('Sconto ' + pct(q.sconto), '− ' + C.euro(t.sconto))] : null,
      iva ? [rigaTot('Imponibile', C.euro(t.imponibile)), t.iva.map(x => rigaTot('IVA ' + pct(x.aliquota) + ' su ' + C.euro(x.imponibile), C.euro(x.imposta)))] : null,
      rigaTot('TOTALE', C.euro(t.totale), 'f-grande'),
      q.acconto ? [rigaTot('Acconto ' + pct(q.acconto), C.euro(t.acconto)), rigaTot('Saldo', C.euro(t.saldo))] : null);
    const note = el('section', { class: 'f-note' },
      !iva && q.notaIva ? righeTxt(q.notaIva).map(x => el('p', {}, x)) : null,
      q.note ? [el('p', { class: 'f-piccolo' }, 'Note'), righeTxt(q.note).map(x => el('p', {}, x))] : null);
    const firma = el('section', { class: 'f-firma' }, el('p', {}, 'Data e firma per accettazione'),
      q.firma ? el('img', { class: 'f-firma-img', src: q.firma, alt: 'Firma del cliente' }) : null,
      el('p', { class: 'f-linea' }), q.firmatoIl ? el('p', { class: 'f-piccolo' }, 'Firmato il ' + C.dataIt(q.firmatoIl)) : null);
    return el('div', { class: 'foglio' }, q.esempio ? el('p', { class: 'f-esempio' }, 'ESEMPIO: DATI INVENTATI') : null,
      testa, per, q.titolo ? el('p', { class: 'f-oggetto' }, q.titolo) : null, tabella,
      el('div', { class: 'f-chiusa' }, tot, note, firma, el('p', { class: 'f-avviso' }, AVVISO)));
  }

  function testo(q, dati) {
    const t = C.totali(q), iva = q.ivaModo !== 'senza';
    const r = [];
    if (q.esempio) r.push('(ESEMPIO: dati inventati)');
    r.push('*Preventivo n. ' + numeroDi(q) + '*' + (dati.nome ? ' - ' + dati.nome : ''));
    r.push('Data ' + C.dataIt(q.data) + (q.validoFino ? ', valido fino al ' + C.dataIt(q.validoFino) : ''));
    if (q.cliente.nome) r.push('Per: ' + q.cliente.nome);
    if (q.titolo) r.push(q.titolo);
    r.push('');
    q.righe.forEach((x, i) => r.push('• ' + x.desc + ': ' + quanto(x) + ' × ' + C.euro(x.prezzo) +
      (x.sconto ? ' (sconto ' + pct(x.sconto) + ')' : '') + ' = ' + C.euro(t.righe[i].netto) + (iva ? ' + IVA ' + pct(x.iva) : '')));
    r.push('');
    if (t.sconto) r.push('Sconto ' + pct(q.sconto) + ': − ' + C.euro(t.sconto));
    if (iva) { r.push('Imponibile: ' + C.euro(t.imponibile)); t.iva.forEach(x => r.push('IVA ' + pct(x.aliquota) + ': ' + C.euro(x.imposta))); }
    r.push('*TOTALE: ' + C.euro(t.totale) + '*');
    if (q.acconto) r.push('Acconto ' + pct(q.acconto) + ': ' + C.euro(t.acconto) + ', saldo ' + C.euro(t.saldo));
    if (!iva && q.notaIva) r.push('', q.notaIva);
    if (q.note) r.push('', q.note);
    r.push('', AVVISO);
    const contatti = [dati.telefono, dati.email].filter(Boolean).join(' - ');
    if (contatti) r.push(contatti);
    return r.join('\n');
  }

  function sollecito(q, dati, inc) {
    return 'Buongiorno' + (q.cliente.nome ? ' ' + q.cliente.nome : '') + ',\n' +
      'le scrivo per ricordarle un pagamento: per il preventivo n. ' + numeroDi(q) + (q.titolo ? ' (' + q.titolo + ')' : '') +
      ' resta da saldare ' + C.euro(inc.residuo) + (q.pagareEntro ? ', con scadenza ' + C.dataIt(q.pagareEntro) : '') + '.\n' +
      'Se ha già pagato, non tenga conto di questo messaggio.\nGrazie e buona giornata.' + (dati.nome ? '\n' + dati.nome : '');
  }

  g.Stampa = { foglio, testo, sollecito, numeroDi, pct, AVVISO };
})(this);
