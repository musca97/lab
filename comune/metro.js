'use strict';
/* Metro, la mascotte della suite: un metro a nastro con la faccia. Si presenta la prima volta in ogni app, dice cosa ci guadagni,
   festeggia quando finisci qualcosa. Lo carica info.js. Non blocca mai la pagina e si può mandare via per sempre. */
const Metro = window.Metro = (() => {
  const K = 'lab.metro.v1', calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* per ogni app: cosa ci guadagni, tre righe */
  const VANTAGGI = {
    OggiLab: ['Impari una cosa ogni giorno in pochi minuti', 'Non devi scegliere tu da dove partire', 'Se salti un giorno non perdi niente'],
    FocusLab: ['La giornata tutta in una pagina', 'Sai sempre cosa viene dopo', 'Meno cose da tenere a mente'],
    LearnLab: ['Usi il computer senza chiedere aiuto ogni volta', 'Provi tutto qui dentro, senza rischi', 'Riconosci le email che vogliono fregarti'],
    PhoneLab: ['Chiami, scrivi e mandi foto da solo', 'Qui puoi sbagliare, non si rompe niente', 'Riconosci i messaggi truffa'],
    RouterLab: ['L\'AI capisce al primo colpo cosa vuoi', 'Meno tentativi e meno tempo perso', 'I prompt migliori li ritrovi quando servono'],
    CreatorLab: ['La camera smette di farti paura, un passo alla volta', 'Sai già cosa dire prima di premere registra', 'I primi video li fai senza comprare niente'],
    VideoLab: ['Titolo, copertina e copione pronti prima di girare', 'Vedi la copertina come la vedrà chi scorre', 'Non dimentichi niente prima di pubblicare'],
    PreventivoLab: ['Un preventivo ordinato mentre sei ancora dal cliente', 'I conti e l\'IVA li fa l\'app', 'Sai chi ti deve ancora rispondere'],
    MemoryLab: ['Ricordi nomi, numeri e liste con trucchi veri', 'Capisci perché funzionano', 'Li usi il giorno stesso, anche per la spesa'],
    EnglishLab: ['Le frasi giuste per bar, aeroporto e albergo', 'Le dici a voce alta, non le leggi e basta', 'Ti fa ripassare quelle che stai per scordare'],
    PianoLab: ['Suoni una canzone vera già oggi', 'Non serve saper leggere la musica', 'Sale di difficoltà quando sei pronto tu'],
    RimaLab: ['Trovi la rima quando ti manca', 'Scrivi e provi sulla base nello stesso posto', 'I testi restano tuoi, sul tuo telefono'],
    ParlaLab: ['Un gradino alla volta la paura si abbassa', 'Sai come iniziare e come chiudere', 'Senti da solo quanto migliori'],
    CodiceLab: ['Il primo programma lo scrivi tra cinque minuti', 'Gli errori te li spiega in italiano', 'Vedi il codice girare un passo alla volta'],
    TastieraLab: ['Scrivi senza cercare i tasti', 'Ti fa allenare proprio le lettere che sbagli', 'Bastano pochi minuti al giorno'],
    RipassoLab: ['Ripassi solo quello che stai per dimenticare', 'Studi meno tempo e ti resta di più', 'Le schede le crei in un attimo'],
    ViaggioLab: ['Valigia, giorni e spese in un posto solo', 'I conti tra amici li fa l\'app', 'Funziona anche dove non prende'],
    LibroLab: ['Finisci i libri che inizi', 'Ritrovi le frasi che ti sono piaciute', 'Vedi quando arrivi all\'ultima pagina'],
    RespiroLab: ['Ti calmi in due minuti, dove sei', 'Segui il sole e non pensi ad altro', 'Funziona anche senza internet'],
    'O vinci o smetti': ['Vedi quanto hai speso davvero', 'Conosci le probabilità vere, prima di giocare', 'Hai un piano per quando arriva la voglia'],
    CurriculumLab: ['Un curriculum pronto stasera, anche se hai fatto poco', 'Trasforma i lavoretti in frasi serie', 'Lo adatti a ogni annuncio'],
    SportLab: ['Ti alleni in casa senza attrezzi', 'Guardi la figura e fai uguale', 'Si adatta a come ti senti oggi'],
    SoldiLab: ['Sai quanto puoi spendere oggi', 'Vedi arrivare le bollette in tempo', 'Metti via qualcosa ogni mese'],
    BorsaLab: ['Capisci cosa compri prima di comprarlo', 'Fai pratica con soldi finti', 'Riconosci chi ti vuole vendere fumo'],
    TruffaLab: ['Riconosci una truffa prima di rispondere', 'Fai password buone e te le ricordi', 'Sai cosa fare se ci sei cascato'],
    NotizieLab: ['Leggi solo quello che ti interessa', 'Il giornale finisce: niente scorrere senza fine', 'Vedi la stessa notizia da più parti'],
    SpecchioLab: ['Vedi cosa c\'è nei tuoi giorni migliori', 'Provi una cosa piccola e guardi se funziona', 'Quello che scrivi resta qui, sul tuo dispositivo'],
    SonnoLab: ['Capisci cosa c\'è nelle notti buone', 'Lasci i pensieri fuori dal letto', 'Bastano tre tocchi la mattina'],
    RicordiLab: ['Le storie di famiglia non si perdono', 'Le domande sono già pronte', 'Alla fine hai un album con le loro voci'],
    LiberoLab: ['Hai qualcosa da fare quando arriva la voglia', 'Vedi i soldi e il tempo che tornano tuoi', 'Se ci ricaschi non riparti da zero'],
    PercorsoLab: ['Impari gratis, senza cercare per ore', 'Ogni video ha il suo esercizio', 'Alla fine hai le prove di cosa sai fare'],
    MeccanicoLab: ['Capisci perché il computer o il telefono è lento', 'Prima i rimedi gratis, poi i pezzi', 'Sai se vale la pena ripararlo']
  };
  const PRONTI = ['CodiceLab', 'CurriculumLab', 'EnglishLab', 'LearnLab', 'MemoryLab', 'O vinci o smetti', 'ParlaLab', 'PhoneLab', 'PianoLab', 'RimaLab', 'RipassoLab', 'RouterLab', 'TastieraLab', 'ViaggioLab']; // app con il video in comune/tutorial/
  const QUI = (document.currentScript || {}).src || '', leggi = () => { try { const d = JSON.parse(localStorage.getItem(K)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } }, salva = x => { try { localStorage.setItem(K, JSON.stringify({ ...leggi(), ...x })); } catch { } };
  const E = (t, a = {}, ...f) => { const n = document.createElement(t); for (const k in a) k.startsWith('on') ? n[k] = a[k] : a[k] === true ? n.setAttribute(k, '') : a[k] !== null && a[k] !== false && n.setAttribute(k, a[k]); n.append(...f.flat().filter(x => x !== null && x !== undefined && x !== false)); return n; };
  /* stato: ciao, parla, felice, indica */
  function disegno(stato = 'parla') {
    const n = E('div', { class: 'metro ' + stato, 'aria-hidden': 'true' }), O = '#1d1a16';
    n.innerHTML = `<svg viewBox="0 0 170 128"><ellipse cx="60" cy="122" rx="48" ry="5" fill="#000" opacity=".16"/><g class="corpo">
<g class="nastro"><rect x="62" y="86" width="86" height="13" fill="#fff4cf" stroke="${O}" stroke-width="3.5"/><path d="M112 87v6M120 87v8M128 87v6M136 87v8" stroke="${O}" stroke-width="2.5"/><path d="M148 82v22" stroke="${O}" stroke-width="6" stroke-linecap="round"/></g>
<g class="braccio"><path d="M18 70Q2 66 4 46" fill="none" stroke="${O}" stroke-width="6" stroke-linecap="round"/><circle cx="4" cy="42" r="8" fill="#ffc629" stroke="${O}" stroke-width="4"/></g>
<path d="M38 108v10M80 108v10" stroke="${O}" stroke-width="8" stroke-linecap="round"/><path d="M30 119h12M76 119h12" stroke="${O}" stroke-width="8" stroke-linecap="round"/>
<path d="M42 12h32a32 32 0 0 1 32 32v56a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V42a30 30 0 0 1 30-30z" fill="#ffc629" stroke="${O}" stroke-width="4.5"/><path d="M42 19h30" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><path d="M14 86h90v14a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z" fill="${O}"/><path d="M24 97h34" stroke="#ffc629" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>
<g class="occhi"><ellipse cx="43" cy="49" rx="7" ry="9.5" fill="${O}"/><ellipse cx="77" cy="49" rx="7" ry="9.5" fill="${O}"/><circle cx="45.500" cy="45" r="2.800" fill="#fff"/><circle cx="79.500" cy="45" r="2.800" fill="#fff"/></g><g class="ridono" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"><path d="M34 51q9-12 18 0M68 51q9-12 18 0"/></g>
<ellipse cx="31" cy="64" rx="6" ry="4" fill="#ff7a59" opacity=".8"/><ellipse cx="89" cy="64" rx="6" ry="4" fill="#ff7a59" opacity=".8"/><path class="bocca" d="M48 63q12 15 24 0z" fill="#7a1f1f" stroke="${O}" stroke-width="4" stroke-linejoin="round"/></g></svg>`; return n;
  }
  function stile() {
    if (document.getElementById('metro-css')) return;
    document.head.append(E('style', { id: 'metro-css' }, `.metro svg{display:block;width:100%;height:auto;overflow:visible}.metro .ridono{display:none}.metro.felice .occhi{display:none}.metro.felice .ridono{display:inline}.metro .nastro{transform:translateX(-46px)}.metro.indica .nastro,.metro.felice .nastro{transform:none}.metro .braccio,.metro .occhi,.metro .corpo,.metro .bocca{transform-box:fill-box}.metro .braccio{transform-origin:100% 100%}.metro .occhi,.metro .bocca{transform-origin:50% 50%}.metro .corpo{transform-origin:50% 100%}
#metro{position:fixed;z-index:45;left:50%;bottom:max(12px,env(safe-area-inset-bottom));width:min(560px,calc(100% - 20px));margin:0;transform:translateX(-50%);display:grid;grid-template-columns:128px minmax(0,1fr);gap:0 6px;align-items:end;box-sizing:border-box;padding:14px 14px 12px 8px;background:#fffdf7;color:#1d1a16;color-scheme:light;border:3px solid #1d1a16;border-radius:18px;box-shadow:0 14px 34px #0005;font:17px/1.4 system-ui,"Segoe UI",sans-serif;text-align:left;max-height:calc(100vh - 40px);overflow:auto}#metro .metro{align-self:center}#metro h2{font:800 1.22rem/1.2 system-ui,"Segoe UI",sans-serif;margin:0 0 4px;color:inherit;letter-spacing:-.01em;text-transform:none}#metro p{margin:0;color:inherit;font:inherit}#metro ul{list-style:none;margin:6px 0 0;padding:0}#metro li{position:relative;padding:3px 0 3px 26px;margin:0;color:inherit}#metro li::before{content:"";position:absolute;left:3px;top:.55em;width:12px;height:6px;border:solid #1f5f3f;border-width:0 0 4px 4px;transform:rotate(-45deg)}#metro .mt-tasti{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;padding-left:6px}#metro button{flex:1 1 auto;min-height:48px;margin:0;padding:8px 14px;border:2px solid #1d1a16;border-radius:10px;background:#fff;color:#1d1a16;font:700 16px/1.2 system-ui,"Segoe UI",sans-serif;cursor:pointer;box-shadow:none;text-transform:none;width:auto}#metro button.mt-si{background:#ffc629}#metro button:focus-visible{outline:3px solid #1f5f3f;outline-offset:2px}#metro video{grid-column:1/-1;width:100%;max-height:58vh;background:#1d1a16;border-radius:10px;margin-bottom:10px}
#metro.mt-svelto{grid-template-columns:84px minmax(0,1fr) auto;width:min(460px,calc(100% - 20px));padding:8px 8px 8px 6px;align-items:center}#metro.mt-svelto button{border:0;background:none;padding:0;width:48px;flex:none;font-size:24px}#metro .mt-piu{font-weight:800;color:#1f5f3f}.metro-coriandoli{position:fixed;inset:0;z-index:44;pointer-events:none;overflow:hidden}.metro-coriandoli i{position:absolute;bottom:90px;left:50%;width:10px;height:16px;border-radius:2px}
@media(max-width:400px){#metro{grid-template-columns:104px minmax(0,1fr);font-size:16px}#metro.mt-svelto{grid-template-columns:76px minmax(0,1fr) auto}}@media print{#metro,.metro-coriandoli{display:none!important}}
@media(prefers-reduced-motion:no-preference){#metro{animation:metro-su .45s cubic-bezier(.2,1.3,.4,1) both}.metro .nastro{transition:transform .5s cubic-bezier(.2,1.4,.4,1)}.metro .occhi{animation:metro-batti 4.2s infinite}.metro .corpo{animation:metro-respira 2.6s ease-in-out infinite}.metro.ciao .braccio{animation:metro-saluta .5s ease-in-out 6 alternate}.metro.parla .bocca,.metro.ciao .bocca{animation:metro-bocca .28s ease-in-out 9 alternate}.metro.felice .corpo{animation:metro-salta .5s cubic-bezier(.3,0,.5,1) 4}.metro-coriandoli i{animation:metro-vola 1.5s cubic-bezier(.15,.8,.4,1) both}#metro li{animation:metro-riga .4s both}#metro li:nth-child(2){animation-delay:.18s}#metro li:nth-child(3){animation-delay:.36s}
@keyframes metro-su{from{opacity:0;transform:translate(-50%,120%)}}@keyframes metro-batti{0%,94%,100%{transform:none}97%{transform:scaleY(.1)}}@keyframes metro-respira{50%{transform:scale(1.02,.975)}}@keyframes metro-saluta{from{transform:rotate(-14deg)}to{transform:rotate(26deg)}}@keyframes metro-bocca{to{transform:scaleY(.35)}}@keyframes metro-salta{0%,100%{transform:scale(1.06,.92)}50%{transform:translateY(-14px) scale(.96,1.05)}}@keyframes metro-riga{from{opacity:0;transform:translateX(18px)}}@keyframes metro-vola{0%{transform:none;opacity:1}60%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}}`));
  }
  let box = null, tempo;
  const via = () => { clearTimeout(tempo); if (box) box.remove(); box = null; };
  const occupato = () => box || document.hidden || [...document.querySelectorAll('#conto-fin,#info-fin,dialog[open],[aria-modal="true"]')].some(x => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden') || document.fullscreenElement;
  function mostra(cls, ...x) { stile(); via(); box = E('section', { id: 'metro', class: cls, 'aria-label': 'Metro, la guida' }, x); document.body.append(box); return box; }
  const T = (t, f, si) => E('button', { type: 'button', class: si ? 'mt-si' : '', onclick: f }, t);

  /* la presentazione: chi sono, cosa ci guadagni, da dove si parte */
  function presenta(app, passo = 0) {
    const segna = () => salva({ visti: [...new Set([...(leggi().visti || []), app || 'vetrina'])], conosciuto: true }), fine = () => { segna(); via(); }, primo = !leggi().conosciuto;
    if (!app) return passo ? mostra('', disegno('indica'), E('div', {}, E('h2', {}, 'Cosa ti serve adesso?'), E('p', {}, 'Scegli e ti faccio vedere solo le app giuste.')), E('div', { class: 'mt-tasti' }, [['Imparare', 'imparare'], ['Lavorare', 'lavoro'], ['Creare', 'creare'], ['Stare bene', 'bene']].map(([t]) => T(t, () => { fine(); const b = [...document.querySelectorAll('#filtri button')].find(x => x.textContent === t); if (b) { b.click(); b.scrollIntoView({ block: 'start', behavior: calmo ? 'auto' : 'smooth' }); } })), T('Guardo da solo', fine)))
      : mostra('', disegno('ciao'), E('div', {}, E('h2', {}, 'Ciao, sono Metro'), E('p', {}, 'Ti accompagno in tutte le app. Ognuna serve a una cosa sola e la fa bene.')), E('div', { class: 'mt-tasti' }, T('Aiutami a scegliere', () => presenta('', 1), true), T('Guardo da solo', fine)));
    const v = VANTAGGI[app], t = window.Info && Info.T[app]; if (!v) return;
    if (!passo) return mostra('', disegno('ciao'), E('div', {}, E('h2', {}, primo ? 'Ciao, sono Metro' : 'Rieccomi, sono Metro'), E('p', {}, primo ? 'Ti spiego ' + app + ' in due tocchi. Vuoi sapere cosa ci guadagni?' : 'Ti dico subito cosa ci guadagni con ' + app + '.')), E('div', { class: 'mt-tasti' }, T('Dimmi', () => presenta(app, 1), true), T('Faccio da solo', fine)));
    if (passo === 1) return mostra('', disegno('parla'), E('div', {}, E('h2', {}, 'Cosa ci guadagni'), E('ul', {}, v.map(x => E('li', {}, x)))), E('div', { class: 'mt-tasti' }, T('Da dove comincio?', () => presenta(app, 2), true), T('Chiudi', fine)));
    segna(); mostra('', disegno('indica'), E('div', {}, E('h2', {}, 'Si comincia così'), E('p', {}, t ? t[0] : 'Tocca il pulsante più grande e vai.')), E('div', { class: 'mt-tasti' }, T('Comincio', via, true), PRONTI.includes(app) ? T('Guarda il video', () => video(app)) : null));
  }
  function video(app) { mostra('', E('video', { src: QUI.replace(/metro\.js.*$/, 'tutorial/' + encodeURIComponent(app === 'O vinci o smetti' ? 'Ovinci' : app) + '.mp4'), controls: true, playsinline: true, autoplay: true }), E('div', { class: 'mt-tasti' }, T('Ho capito, comincio', via, true))); }

  /* frase corta che se ne va da sola */
  function frase(stato, testo, extra, ms = 6500) { mostra('mt-svelto', disegno(stato), E('p', { role: 'status' }, testo, extra ? E('span', { class: 'mt-piu' }, ' ' + extra) : null), E('button', { type: 'button', 'aria-label': 'Chiudi', onclick: via }, '×')); tempo = setTimeout(via, ms); }
  function festa() { if (calmo) return; const c = E('div', { class: 'metro-coriandoli', 'aria-hidden': 'true' }); for (let i = 0; i < 34; i++) { const p = document.createElement('i'), a = Math.random() * 2.4 + .37; p.style.cssText = `background:${['#ffc629', '#ff7a59', '#2fc0b0', '#5c4bd8', '#1f5f3f'][i % 5]};--x:${Math.cos(a) * (120 + Math.random() * 260) | 0}px;--y:${-Math.sin(a) * (160 + Math.random() * 360) | 0}px;--r:${Math.random() * 900 | 0}deg;animation-delay:${Math.random() * .15}s`; c.append(p); } document.body.append(c); setTimeout(() => c.remove(), 1900); }
  const BRAVO = ['Fatto! Un altro pezzo è tuo.', 'Così si fa. Avanti il prossimo?', 'Questa resta tua.', 'Ci stai prendendo la mano.', 'Un passo in più di ieri.', 'Bel colpo.'];

  /* ogni tanto guarda se è stato finito qualcosa di nuovo; mai in «O vinci o smetti» */
  function segui(app) {
    if (!window.Punti || !Punti.COSE[app]) return; const ora = () => Punti.tutti(); let p = ora(), io = p.app[app], quando = 0;
    setInterval(() => {
      if (document.hidden) return; const n = ora(), x = n.app[app]; if (x.fatte < io.fatte) { p = n; io = x; return; } const nuove = x.fatte - io.fatte, soglia = app === 'MemoryLab' ? 100 : 1;
      if (nuove < soglia || occupato()) return; const su = n.livello > p.livello, piu = x.daFatte - io.daFatte; p = n; io = x; if (nuove > 40 && app !== 'MemoryLab') return; /* copia ricaricata o account */
      if (leggi().zitto || !su && Date.now() - quando < 45000) return; quando = Date.now(); festa(); frase('felice', su ? 'Livello ' + n.livello + '! Hai ' + n.totale.toLocaleString('it-IT') + ' punti in tutto.' : BRAVO[Math.random() * BRAVO.length | 0], piu ? '+' + piu + (piu === 1 ? ' punto' : ' punti') : '');
    }, 2500);
  }
  function bentornato(app) {
    const g = new Date().toLocaleDateString('sv'), d = leggi(); if ((d.saluti || {})[app] === g) return; salva({ saluti: { ...(d.saluti || {}), [app]: g } });
    if (app === 'O vinci o smetti') return frase('parla', 'Bentornato. Anche solo guardare i numeri è un passo.');
    const p = window.Punti && Punti.tutti().app[app], l = p && Punti.livello(p.punti), v = VANTAGGI[app]; if (!v) return;
    p && p.fatte ? frase('ciao', 'Bentornato! Finora: ' + p.fatte.toLocaleString('it-IT') + ' ' + p.cosa + '.', 'Livello ' + (l.livello + 1) + ' tra ' + (l.a - p.punti).toLocaleString('it-IT') + ' punti.') : frase('ciao', 'Bentornato. Bastano cinque minuti: ' + v[0].charAt(0).toLowerCase() + v[0].slice(1) + '.');
  }
  function avvia(app) {
    stile(); segui(app); if (leggi().zitto) return; let giri = 0;
    /* appena la persona fa altro, Metro si toglie: si ritrova sempre nel pulsante «i» */
    const togliti = e => { if (!box || box.contains(e.target) || box.classList.contains('mt-svelto') && e.type === 'click') return; if (!box.classList.contains('mt-svelto')) salva({ visti: [...new Set([...(leggi().visti || []), app || 'vetrina'])], conosciuto: true }); via(); };
    document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input,textarea,select,[contenteditable]')) togliti(e); }); document.addEventListener('click', togliti, true);
    const prova = () => { if (occupato() || document.activeElement && document.activeElement.matches('input,textarea,select')) { if (giri++ < 400) setTimeout(prova, 1500); return; } (leggi().visti || []).includes(app || 'vetrina') ? app && bentornato(app) : presenta(app); }; setTimeout(prova, 1500);
  }
  return { via, avvia, presenta, frase, festa, disegno, video, stile, zitto: x => salva({ zitto: x }), eZitto: () => !!leggi().zitto, VANTAGGI, PRONTI };
})();
