'use strict';
/* Da un'app all'altra, quando c'entra, e i modi per mandarla a qualcuno. Lo carica info.js, che disegna le finestre. */
const Legami = window.Legami = (() => {
  const WEB = 'https://musca97.github.io/', FUORI = { FocusLab: WEB + 'focuslab/', LearnLab: WEB + 'learnlab/', PhoneLab: WEB + 'telefono-facile/', RouterLab: WEB + 'Router-Lab/' };
  const PROPRIE = { VideoLab: '../../VideoLab/index.html', PreventivoLab: '../../PreventivoLab/index.html', MemoryLab: '../../Tecniche di memoria/index.html', PhoneLab: '../../App corso android ed apple/index.html', LearnLab: '../../App corso pc da zero/index.html', RouterLab: '../../Routerlab/index.html', 'O vinci o smetti': '../../O vinci o smetti/index.html' };
  /* da dove: [dove, perché] */
  const VERSO = {
    OggiLab: [['FocusLab', 'Metti le cose di oggi in ordine di orario'], ['RespiroLab', 'Due minuti di calma prima di cominciare']],
    FocusLab: [['RespiroLab', 'Una pausa vera tra un lavoro e l\'altro'], ['OggiLab', 'Una cosa piccola da imparare oggi']],
    LearnLab: [['TastieraLab', 'Ora impara a scrivere senza guardare i tasti'], ['CodiceLab', 'Il passo dopo: il tuo primo programma']],
    PhoneLab: [['LearnLab', 'Dopo il telefono, prova il computer'], ['EnglishLab', 'Capisci le parole inglesi che trovi in giro']],
    RouterLab: [['VideoLab', 'Usa i tuoi prompt per preparare un video'], ['CodiceLab', 'Capisci il codice che ti scrive l\'AI']],
    CreatorLab: [['VideoLab', 'Hai l\'idea? Prepara titolo, copertina e copione'], ['ParlaLab', 'Allenati a parlare prima di registrare']],
    VideoLab: [['CreatorLab', 'Impara a stare davanti alla camera'], ['RimaLab', 'Scrivi la sigla del tuo canale']],
    PreventivoLab: [['ParlaLab', 'Prepara cosa dire al cliente'], ['FocusLab', 'Metti in agenda i lavori accettati']],
    MemoryLab: [['RipassoLab', 'Quello che hai imparato, tienilo a mente'], ['LibroLab', 'Usa le tecniche per ricordare un libro']],
    EnglishLab: [['ViaggioLab', 'Parti? Prepara valigia, giorni e spese'], ['RipassoLab', 'Fatti un mazzo con le parole difficili']],
    PianoLab: [['RimaLab', 'Hai la melodia: scrivi le parole'], ['RespiroLab', 'Sciogli spalle e mani per due minuti']],
    RimaLab: [['PianoLab', 'Trova gli accordi per il tuo testo'], ['ParlaLab', 'Togliti la paura di dirlo davanti a tutti']],
    ParlaLab: [['RespiroLab', 'Calma il respiro prima di cominciare'], ['CreatorLab', 'Porta la tua voce in un video']],
    CodiceLab: [['TastieraLab', 'Scrivi il codice più in fretta'], ['RouterLab', 'Fatti aiutare dall\'AI con la richiesta giusta']],
    TastieraLab: [['CodiceLab', 'Usa le dita per il tuo primo programma'], ['LibroLab', 'Scrivi le frasi belle dei libri che leggi']],
    RipassoLab: [['MemoryLab', 'Impara trucchi veri per ricordare'], ['LibroLab', 'Studia sui libri, dieci minuti al giorno']],
    ViaggioLab: [['EnglishLab', 'Le frasi che servono in aeroporto e in albergo'], ['VideoLab', 'Racconta il viaggio in un video']],
    LibroLab: [['RipassoLab', 'Fai diventare schede le cose da ricordare'], ['MemoryLab', 'Ricorda quello che leggi']],
    RespiroLab: [['ParlaLab', 'Adesso che sei calmo, prova a parlare'], ['OggiLab', 'Scegli una cosa piccola da fare oggi']],
    CurriculumLab: [['ParlaLab', 'Preparati a rispondere al colloquio'], ['EnglishLab', 'Le frasi inglesi da usare al lavoro']],
    SportLab: [['RespiroLab', 'Due minuti per tornare calmo dopo l\'allenamento'], ['OggiLab', 'Metti l\'allenamento tra le cose di oggi']],
    SoldiLab: [['BorsaLab', 'Hai messo via qualcosa? Capisci come funziona investire'], ['TruffaLab', 'Proteggi i soldi da chi ci prova']],
    BorsaLab: [['SoldiLab', 'Prima di tutto, sapere quanto ti resta'], ['TruffaLab', 'Riconosci i guadagni facili che non esistono']],
    TruffaLab: [['MemoryLab', 'Ricorda le password nuove con le immagini'], ['PhoneLab', 'Usa il telefono con più sicurezza']],
    NotizieLab: [['TruffaLab', 'Allenati a riconoscere i messaggi falsi'], ['LibroLab', 'Finite le notizie, dieci pagine di un libro']],
    SpecchioLab: [['RespiroLab', 'Due minuti di calma, adesso'], ['SportLab', 'Muoviti un po\': bastano cinque minuti']],
    SonnoLab: [['RespiroLab', 'Respira piano prima di dormire'], ['SpecchioLab', 'Guarda come il sonno cambia le giornate']],
    RicordiLab: [['PhoneLab', 'Impara a mandare foto e messaggi vocali'], ['ParlaLab', 'Racconta una storia senza imbarazzo']],
    LiberoLab: [['RespiroLab', 'La voglia passa: due minuti di respiro'], ['SoldiLab', 'Metti da parte quello che non spendi più']],
    PercorsoLab: [['RipassoLab', 'Tieni a mente quello che studi'], ['LibroLab', 'Aggiungi un libro al percorso']],
    MeccanicoLab: [['LearnLab', 'Impara a usare meglio il computer'], ['TruffaLab', 'Tieni lontani virus e finti tecnici']],
    'O vinci o smetti': [['RespiroLab', 'La voglia passa: respira due minuti'], ['LibroLab', 'Riempi quel tempo con dieci pagine']]
  };
  const COSA = { OggiLab: 'ti propone ogni giorno una cosa piccola da fare', FocusLab: 'per organizzare la giornata', LearnLab: 'per imparare a usare il computer da zero', PhoneLab: 'per imparare a usare il telefono con calma', RouterLab: 'per chiedere meglio le cose all\'AI', CreatorLab: 'per imparare a stare davanti alla camera', VideoLab: 'per preparare un video di YouTube', PreventivoLab: 'per fare preventivi dal telefono', MemoryLab: 'per allenare la memoria', EnglishLab: 'per imparare le frasi inglesi che servono davvero', PianoLab: 'per suonare canzoni vere anche se parti da zero', RimaLab: 'per scrivere canzoni e fare freestyle', ParlaLab: 'per farsi passare la paura di parlare in pubblico', CodiceLab: 'per scrivere il primo programma', TastieraLab: 'per scrivere veloce con dieci dita', RipassoLab: 'per ricordarsi quello che si studia', ViaggioLab: 'per preparare valigia, giorni e spese di un viaggio', LibroLab: 'per leggere un po\' ogni giorno', RespiroLab: 'per calmarsi in due minuti', 'O vinci o smetti': 'per vedere quanto costa davvero il gioco', CurriculumLab: 'per fare un curriculum rispondendo a domande', SportLab: 'per allenarsi in casa con le figure', SoldiLab: 'per capire dove vanno i soldi', BorsaLab: 'per imparare come funziona investire, con soldi finti', TruffaLab: 'per imparare a riconoscere le truffe', NotizieLab: 'per leggere solo le notizie che ti interessano', SpecchioLab: 'per vedere come stai e cosa migliorare', MeccanicoLab: 'per rimettere in forma computer e telefono', SonnoLab: 'per dormire meglio', RicordiLab: 'per registrare i racconti della famiglia', LiberoLab: 'per togliersi un vizio', PercorsoLab: 'per imparare gratis quello che vuoi, un passo alla volta' };
  const ICONA = { OggiLab: 'oggi', FocusLab: 'focus.png', LearnLab: 'computer', PhoneLab: 'telefono', RouterLab: 'router', CreatorLab: 'creator', VideoLab: 'video', PreventivoLab: 'preventivo', MemoryLab: 'memoria', EnglishLab: 'english', PianoLab: 'piano', RimaLab: 'rima', ParlaLab: 'parla', CodiceLab: 'codice', TastieraLab: 'tastiera', RipassoLab: 'ripasso', ViaggioLab: 'viaggio', LibroLab: 'libro', RespiroLab: 'respiro', 'O vinci o smetti': 'vinci', CurriculumLab: 'curriculum', SportLab: 'sport', SoldiLab: 'soldi', BorsaLab: 'borsa', TruffaLab: 'truffa', NotizieLab: 'notizie', SpecchioLab: 'specchio', MeccanicoLab: 'meccanico', SonnoLab: 'sonno', RicordiLab: 'ricordi', LiberoLab: 'libero', PercorsoLab: 'percorso' };
  /* le app nuove entrano nei collegamenti solo quando sono finite */
  const IN_ARRIVO = ['SportLab', 'BorsaLab', 'SpecchioLab', 'MeccanicoLab', 'SonnoLab', 'RicordiLab', 'LiberoLab', 'PercorsoLab'];
  const online = () => /github\.io$/.test(location.hostname), cartella = n => n === 'O vinci o smetti' ? 'OVinciOSmetti' : n;
  /* l'indirizzo da mandare è sempre quello pubblico; quello da aprire, sul computer di Antonio, è il file */
  const pubblico = n => !n ? WEB + 'lab/' : FUORI[n] || WEB + 'lab/' + cartella(n) + '/';
  const apri = (n, qui) => online() || !qui || n === 'FocusLab' ? pubblico(n) : window.PROVA_CASSA ? new URL(pubblico(n)).pathname : new URL(PROPRIE[n] || '../' + n + '/index.html', qui).href;
  const testo = (n, punti) => n ? n + (n === 'O vinci o smetti' ? ', un\'app ' : ' è un\'app ') + (n === 'OggiLab' ? 'che ' : '') + COSA[n] + '. È gratis.' + (punti ? ' Io ho fatto ' + punti.toLocaleString('it-IT') + (punti === 1 ? ' punto' : ' punti') + ': mi superi?' : '') : 'Suite Lab: tante app per imparare, lavorare e stare bene. Sono gratis.' + (punti ? ' Io ho fatto ' + punti.toLocaleString('it-IT') + (punti === 1 ? ' punto' : ' punti') + ': mi superi?' : '');

  /* codice QR versione 3, correzione L: basta per indirizzi fino a 53 caratteri */
  function qr(t, m = 0) {
    const N = 29, B = [...new TextEncoder().encode(t)]; if (B.length > 53) return null;
    const bit = [], metti = (v, n) => { for (let i = n - 1; i >= 0; i--) bit.push(v >> i & 1); }; metti(4, 4); metti(B.length, 8); B.forEach(b => metti(b, 8)); metti(0, Math.min(4, 440 - bit.length)); while (bit.length % 8) bit.push(0);
    const d = []; for (let i = 0; i < bit.length; i += 8) d.push(parseInt(bit.slice(i, i + 8).join(''), 2)); for (let i = 0; d.length < 55; i++) d.push(i % 2 ? 17 : 236);
    const E = [], G = []; for (let i = 0, x = 1; i < 255; i++) { E[i] = x; G[x] = i; x = x << 1 ^ (x & 128 ? 285 : 0); } const per = (a, b) => a && b ? E[(G[a] + G[b]) % 255] : 0;
    let g = [1]; for (let i = 0; i < 15; i++) { const n = Array(g.length + 1).fill(0); g.forEach((c, j) => { n[j] ^= c; n[j + 1] ^= per(c, E[i]); }); g = n; } const r = d.concat(Array(15).fill(0)); for (let i = 0; i < 55; i++) { const c = r[i]; if (c) g.forEach((x, j) => { r[i + j] ^= per(x, c); }); }
    const tutti = d.concat(r.slice(55)), M = Array.from({ length: N }, () => Array(N).fill(null)), set = (y, x, v) => { if (y >= 0 && x >= 0 && y < N && x < N) M[y][x] = v ? 1 : 0; };
    for (const [y, x] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) set(y + i, x + j, i >= 0 && i < 7 && j >= 0 && j < 7 && (i % 6 === 0 || j % 6 === 0 || (i > 1 && i < 5 && j > 1 && j < 5)));
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(22 + i, 22 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1); for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    let f = (1 << 3 | m) << 10; for (let i = 14; i >= 10; i--) if (f >> i & 1) f ^= 1335 << i - 10; f = ((1 << 3 | m) << 10 | f) ^ 21522; const F = i => f >> i & 1;
    for (let i = 0; i < 15; i++) { if (i < 6) set(i, 8, F(i)); else if (i < 8) set(i + 1, 8, F(i)); else set(N - 15 + i, 8, F(i)); if (i < 8) set(8, N - 1 - i, F(i)); else if (i < 9) set(8, 7, F(i)); else set(8, 14 - i, F(i)); } set(N - 8, 8, 1);
    const R = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + (x / 3 | 0)) % 2, (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2][m]; let k = 0;
    for (let x = N - 1, su = true; x > 0; x -= 2, su = !su) { if (x === 6) x--; for (let i = 0; i < N; i++) { const y = su ? N - 1 - i : i; for (const c of [x, x - 1]) if (M[y][c] === null) { const v = k < 560 ? tutti[k >> 3] >> 7 - k % 8 & 1 : 0; k++; M[y][c] = v ^ (R(y, c) === 0 ? 1 : 0); } } }
    return M;
  }
  function disegnoQr(t) { const M = qr(t, 2); if (!M) return null; let d = ''; M.forEach((r, y) => r.forEach((v, x) => { if (v) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; })); const s = document.createElement('div'); s.innerHTML = '<svg viewBox="0 0 37 37" role="img" aria-label="Codice da inquadrare con la fotocamera" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h37v37H0z"/><path fill="#1d1a16" d="' + d + '"/></svg>'; return s.firstChild; }
  /* terza via: con le app nuove pronte, alcune vecchie portano anche lì */
  const ANCHE = { MemoryLab: ['TruffaLab', 'Fai password buone e ricordale'], PhoneLab: ['TruffaLab', 'Impara a non cascarci'], LearnLab: ['MeccanicoLab', 'Computer lento? Rimettilo in forma'], RespiroLab: ['SpecchioLab', 'Guarda come stai nel tempo'], 'O vinci o smetti': ['SoldiLab', 'Guarda dove potevano andare quei soldi'], ParlaLab: ['CurriculumLab', 'Prepara il curriculum'], FocusLab: ['SportLab', 'Dieci minuti per muoverti'], PreventivoLab: ['SoldiLab', 'Tieni d\'occhio entrate e spese'], EnglishLab: ['CurriculumLab', 'Metti l\'inglese nel curriculum'], LibroLab: ['NotizieLab', 'Le notizie che ti interessano, e poi basta'] };
  for (const [a, l] of Object.entries(ANCHE)) VERSO[a].push(l); for (const a of Object.keys(VERSO)) VERSO[a] = VERSO[a].filter(([n]) => !IN_ARRIVO.includes(n));
  const tutte = () => Object.keys(ICONA).filter(n => !IN_ARRIVO.includes(n));
  return { tutte, ICONA, VERSO, COSA, pubblico, apri, testo, qr, disegnoQr };
})();
