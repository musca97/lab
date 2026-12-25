'use strict';
/* Lab Più: prova gratuita, codici di sblocco, riquadro per comprare. Prezzi e scelte stanno in prezzi.js.
   Se prezzi.js manca o le vendite sono spente, tutto è aperto.
   Un codice è «dati.firma», dati = cosa|scadenza|numero|per chi (cosa = SUITE oppure una o più app divise da virgola). Si controlla anche senza internet.
   Se cosa comincia con SCONTO50: il codice non apre l'app, ma ne abbassa il prezzo. Chi incassa deve avere lo stesso sconto, con il codice LAB50.
   Chi riceve un buono lo può attivare anche a vendite spente: basta che la chiave pubblica sia online. */
const Piu = (() => {
  const P = typeof PREZZI === 'object' ? PREZZI : { attiva: false, app: {}, suite: {} }, K = 'lab.piu.v1', KP = 'lab.prova.v1'; let mie = [];
  const accesa = () => !!(P.attiva && P.chiave);
  const E = (t, c, x, ...f) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; e.append(...f.filter(Boolean)); return e; };
  const B = (t, fn, c) => { const b = E('button', c, t); b.type = 'button'; b.onclick = fn; return b; }, dataIt = g => g.split('-').reverse().join('/');
  const giorno = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), leggiK = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) || v; } catch { return v; } };
  async function leggi(codice) {
    const m = String(codice || '').trim().match(/([\w-]{8,600})\.([\w-]{80,100})$/); if (!m || !P.chiave) return { no: 'Questo codice non è completo. Copialo tutto, dall\'inizio alla fine.' };
    try {
      const k = await crypto.subtle.importKey('jwk', P.chiave, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']), d = b64(m[1]);
      if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, b64(m[2]), d)) return { no: 'Questo codice non è valido.' };
      const [tutto, fino, num, per = ''] = new TextDecoder().decode(d).split('|'), sc = tutto.match(/^SCONTO(\d\d?):(.+)$/), cosa = sc ? sc[2] : tutto, sconto = sc ? +sc[1] : 0;
      if ((P.annullati || []).includes(num)) return { no: 'Questo codice non è più attivo. Quello che hai scritto resta tuo.' };
      if (fino !== 'sempre' && fino < giorno()) return { no: 'Questo codice è scaduto il ' + dataIt(fino) + '. Quello che hai scritto resta tuo.' };
      return { cosa, fino, num, sconto, per: per.slice(0, 40), testo: m[0] };
    } catch { return { no: 'Non riesco a controllare il codice su questo browser.' }; }
  }
  async function attiva(codice) { const r = await leggi(codice); if (r.no) return r; mie = mie.filter(x => x.num !== r.num).concat(r); try { localStorage.setItem(K, JSON.stringify(mie.map(x => x.testo))); } catch { } return r; }
  /* il link ricevuto dopo l'acquisto finisce con #codice=…: si attiva da solo */
  let regalo = null;
  const pronto = (async () => {
    if (!P.chiave) return; const l = leggiK(K, []); for (const c of Array.isArray(l) ? l.slice(0, 30) : []) { const r = await leggi(c); if (!r.no) mie.push(r); }
    const h = location.hash.match(/^#codice=(.+)$/); if (h) { history.replaceState(history.state, '', location.pathname + location.search); let c = h[1]; try { c = decodeURIComponent(c); } catch { } regalo = await attiva(c); }
  })();
  const tipo = n => ((P.app || {})[n] || {}).tipo || 'gratis', mia = n => mie.find(x => !x.sconto && x.cosa === 'SUITE') || mie.find(x => n && !x.sconto && x.cosa.split(',').includes(n));
  /* lo sconto migliore per un'app; senza nome, quello che vale per tutte insieme */
  const scontoDi = n => mie.filter(x => x.sconto && (x.cosa === 'SUITE' || (n && x.cosa.split(',').includes(n)))).sort((a, b) => b.sconto - a.sconto)[0];
  const ridotto = (p, s) => { const v = parseFloat(String(p).replace(',', '.')); if (!s || !(v > 0)) return p; const q = Math.round(v * (100 - s.sconto)) / 100; return (Number.isInteger(q) ? q : q.toFixed(2).replace('.', ',')) + ' € invece di ' + p; };
  /* Stripe scrive da solo il codice dello sconto; negli altri casi lo scrive chi paga */
  const conSconto = (u, s) => s && /^https:\/\/buy\.stripe\.com\//.test(u || '') ? u + (u.includes('?') ? '&' : '?') + 'prefilled_promo_code=LAB' + s.sconto : u;
  const aperto = () => !accesa() || mie.some(x => !x.sconto && x.cosa === 'SUITE');
  const link = (u, t, c) => { if (!/^https:\/\//.test(u || '')) return null; const a = E('a', 'piu-b ' + (c || ''), t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
  /* giorni di prova usati, contati solo da quando le vendite sono accese */
  function usati(n, segna) { const o = leggiK(KP, {}), l = Array.isArray(o[n]) ? o[n] : []; if (segna && !l.includes(giorno())) { l.push(giorno()); o[n] = l.slice(0, 400); try { localStorage.setItem(KP, JSON.stringify(o)); } catch { } } return l.length; }
  const bloccata = n => accesa() && tipo(n) !== 'gratis' && !mia(n) && usati(n) > (P.prova || 7);
  function stile() { if (document.getElementById('piu-css')) return; const s = E('style'); s.id = 'piu-css'; s.textContent = '.piu{font:17px/1.5 system-ui,"Segoe UI",sans-serif;background:#fffdf7;color:#1d1a16;border:1px solid #cfc6b4;border-radius:10px;padding:20px;margin:0 0 14px;text-align:left}.piu h2{font-size:1.45rem;line-height:1.15;font-weight:800;font-family:inherit;margin:0 0 10px;color:inherit}.piu p{margin:0 0 12px;color:inherit}.piu ul{margin:0 0 14px;padding-left:20px}.piu .m{color:#5c5447;font-size:.94rem}.piu .f{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.piu-b,.piu button{font:inherit;font-weight:700;min-height:50px;padding:11px 18px;border-radius:8px;border:2px solid #1d1a16;background:none;color:#1d1a16;text-decoration:none;display:inline-flex;align-items:center;cursor:pointer;margin:0;box-shadow:none}.piu-b.p,.piu button.p{background:#1f5f3f;border-color:#1f5f3f;color:#fff}.piu input{font:inherit;width:100%;min-height:48px;border:1px solid #5c5447;border-radius:8px;padding:10px;background:#fff;color:#1d1a16}.piu label{display:block;font-weight:700;margin:10px 0 5px}.piu summary{padding:12px 0;font-weight:700;cursor:pointer}.piu .no{color:#a3231a;font-weight:700}.piu :focus-visible,.piu-b:focus-visible{outline:3px solid #1f5f3f;outline-offset:3px}#piu-muro{position:fixed;inset:0;z-index:2147483000;overflow:auto;background:rgba(24,20,14,.86);padding:max(20px,8vh) 14px}#piu-muro .piu{max-width:520px;margin:0 auto}@media print{.piu{display:none}}'; document.head.append(s); }
  /* il buono di Antonio: si incolla qui, in ogni app */
  function campoCodice(n, dopo, titolo, prezzi) {
    const i = E('input'), err = E('p', 'no'); i.id = 'piu-cod'; i.autocomplete = 'off'; err.setAttribute('role', 'alert'); const la = E('label', '', 'Incolla qui il codice'); la.htmlFor = 'piu-cod';
    return E('details', '', '', E('summary', '', titolo || 'Ho un buono regalo o un codice'), la, i, err, E('div', 'f', '', B('Attiva', async () => { const r = await attiva(i.value); if (r.no) err.textContent = r.no; else if (r.sconto) { const vale = r.cosa === 'SUITE' || (n && r.cosa.split(',').includes(n)); if (vale && prezzi) prezzi(); else err.textContent = 'Hai uno sconto del ' + r.sconto + '%' + (r.cosa === 'SUITE' ? '.' : ' su ' + r.cosa.replace(/,/g, ', ') + '.') + (accesa() ? ' Lo trovi lì, quando paghi.' : ' È salvato: adesso le app sono aperte a tutti.'); } else if (n && !mia(n)) err.textContent = 'Codice giusto, ma è per ' + r.cosa.replace(/,/g, ', ') + ': non apre ' + n + '. L\'ho attivato lì.'; else dopo(r); }, 'p')));
  }
  function comeSblocco(n, dopo) {
    const z = E('div'), disegna = () => {
      const a = (P.app || {})[n] || {}, s = P.suite || {}, x = scontoDi(n), y = scontoDi('');
      const vende = n && a.tipo !== 'gratis' ? link(conSconto(a.link, x), n + ', ' + ridotto(a.prezzo, x) + (a.tipo === 'mese' ? ' al mese' : ''), 'p') : null, f = E('div', 'f', '', vende, link(conSconto(s.annoLink, y), 'Tutte le app per un anno, ' + ridotto(s.anno, y), vende ? '' : 'p'), link(conSconto(s.sempreLink, y), 'Tutte le app per sempre, ' + ridotto(s.sempre, y)), link(s.regalaLink, 'Fai un regalo')), k = x || y;
      z.replaceChildren(...[k ? E('p', '', 'Hai uno sconto del ' + k.sconto + '%' + (k.fino === 'sempre' ? '' : ', fino al ' + dataIt(k.fino)) + '. Se quando paghi ti chiede un codice, scrivi LAB' + k.sconto + '.') : null, f, E('p', 'm', a.tipo === 'mese' ? 'Quello che hai scritto resta tuo anche se smetti.' : 'Non si rinnova da solo. Quello che hai scritto resta tuo anche se smetti.'),
        campoCodice(n, dopo, '', disegna)].filter(Boolean));
    };
    disegna(); return [z];
  }
  /* riquadro da mettere in «Altro» */
  const tuttoGratis = () => !accesa() && !P.chiave && !P.offri && Object.values(P.app || {}).every(a => a.tipo === 'gratis');
  function riquadro(n, dopo) {
    if (tuttoGratis()) return null; // nessuna app si paga: niente riquadro
    stile(); const r = E('section', 'piu'), x = mia(n), cosa = E('ul', '', '', ...['Tutte le app della suite, senza limiti', 'Quattro obiettivi al giorno in OggiLab', 'Dodici settimane di progressi', 'L\'attestato da stampare'].map(t => E('li', '', t)));
    if (x) r.append(E('h2', '', x.cosa === 'SUITE' ? 'Hai tutte le app' : n + ' è tua'), E('p', '', (x.per ? 'Buono di ' + x.per + ', vale ' : 'Vale ') + (x.fino === 'sempre' ? 'per sempre.' : 'fino al ' + dataIt(x.fino) + '.')));
    else if (!accesa()) r.append(E('h2', '', 'Lab Più'), E('p', '', 'Durante la prova è gratis per tutti. Comprende:'), cosa, ...(P.chiave ? [campoCodice(n, () => dopo && dopo())] : []));
    else r.append(E('h2', '', 'Lab Più'), cosa, ...comeSblocco(n, () => dopo && dopo()));
    const o = link(P.offri, 'Offrimi un caffè'); if (o) r.append(o); return r;
  }
  /* a prova finita copre l'app, ma lascia sempre scaricare i dati */
  async function cancello(n, chiavi = []) {
    await pronto; if (!accesa() || tipo(n) === 'gratis' || mia(n)) return false; usati(n, true); if (!bloccata(n)) return false; stile();
    const m = E('div'), g = P.prova || 7; m.id = 'piu-muro'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Prova finita');
    const dati = {}; for (const k of chiavi) { const v = leggiK(k, null); if (v) dati[k] = v; }
    const c = E('div', 'piu', '', E('h2', '', 'La prova di ' + n + ' è finita'), E('p', '', 'L\'hai usata per ' + g + ' giorni. Se ti è utile, puoi continuare così:'), ...comeSblocco(n, () => { document.documentElement.style.overflow = ''; m.remove(); }),
      E('div', 'f', '', Object.keys(dati).length ? B('Scarica i miei dati', () => { const a = E('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: n, dati: chiavi.length === 1 ? dati[chiavi[0]] : dati })], { type: 'application/json' })); a.download = n.toLowerCase() + '-' + giorno() + '.json'; a.click(); }) : null, (() => { const a = E('a', 'piu-b', 'Vedi le app gratis'); a.href = '/lab/'; return a; })()), E('p', 'm', 'Se non riesci a pagare o qualcosa non va, scrivi a ' + (P.scrivi || '') + '.'));
    m.append(c); document.documentElement.style.overflow = 'hidden'; document.body.append(m); (c.querySelector('a,button') || c).focus(); return true;
  }
  /* app con una pagina propria: una riga in fondo per chi ha un buono, solo se l'app si paga */
  async function invito(n) {
    await pronto; if (!P.chiave || tipo(n) === 'gratis' || mia(n)) return; stile();
    const s = E('section', 'piu'), c = campoCodice(n, () => { s.replaceChildren(E('h2', '', n + ' è tua'), E('p', '', 'Il buono è attivo su questo dispositivo.')); }); s.style.cssText = 'max-width:560px;margin:24px auto 110px;width:calc(100% - 28px);padding:4px 18px'; s.append(c); document.body.append(s);
  }
  return { stile, invito, scontoDi, leggi, attiva, regalo: () => regalo, mia: n => !!mia(n), pronto, aperto, riquadro, cancello, tipo, accesa, prezzi: P };
})();
/* Diario comune: quanti minuti al giorno in ogni app. Resta nel browser, serve a OggiLab. */
const Diario = {
  K: 'lab.diario.v1',
  tutto() { try { const x = JSON.parse(localStorage.getItem(this.K)) || {}, o = {}; for (const g of Object.keys(x).filter(g => /^\d{4}-\d\d-\d\d$/.test(g)).sort().slice(-400)) { o[g] = {}; for (const [a, m] of Object.entries(x[g] || {})) if (typeof m === 'number' && m > 0 && m < 1500 && a.length < 30) o[g][a] = m; } return o; } catch { return {}; } },
  aggiungi(app, min) { const n = new Date(), g = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'), d = this.tutto(); d[g] = d[g] || {}; d[g][app] = (d[g][app] || 0) + min; try { localStorage.setItem(this.K, JSON.stringify(d)); } catch { } },
  segui(app) { let t = Date.now(); for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, () => { t = Date.now(); }, { passive: true, capture: true }); setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - t < 90000) this.aggiungi(app, .5); }, 30000); }
};
/* app con una cartella propria: <script data-app="VideoLab" data-chiavi="videolab.v1"> */
(d => { if (!d || !d.app) return; const via = () => { Diario.segui(d.app); Piu.cancello(d.app, (d.chiavi || '').split(',').filter(Boolean)); Piu.invito(d.app); }; document.body ? via() : addEventListener('DOMContentLoaded', via); })(document.currentScript && document.currentScript.dataset);
