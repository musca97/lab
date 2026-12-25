'use strict';
/* Punti della suite. Non salvano niente di nuovo: si calcolano dal diario dei minuti (lab.diario.v1) e dai progressi che ogni app tiene già.
   Un minuto vale 1 punto (al massimo 30 al giorno per app), un giorno in cui la usi 5, più i punti delle cose finite.
   «O vinci o smetti» resta fuori: lì non si premia l'uso. */
const Punti = window.Punti = (() => {
  const L = v => Array.isArray(v) ? v : [], O = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, N = v => typeof v === 'number' && v > 0 && isFinite(v) ? v : 0, V = v => Object.values(O(v));
  /* app: chiave dei dati, una cosa finita, tante, quanto vale, come si contano */
  const COSE = {
    PianoLab: ['pianolab.v1', 'canzone suonata', 'canzoni suonate', 15, d => V(d.fatti).filter(N).length],
    MemoryLab: ['tecnichememoria.v1', 'punto della lezione', 'punti delle lezioni', .5, d => N(d.punti)],
    PhoneLab: ['telefonofacile.v1', 'esercizio fatto', 'esercizi fatti', 5, d => L(d.presi).length],
    LearnLab: ['learnlab.profile.v1', 'lezione finita', 'lezioni finite', 20, d => L(d.completed).length],
    RouterLab: ['routerlab_state_v2', 'prompt salvato', 'prompt salvati', 5, d => Math.min(40, L(d.archive).length)],
    CreatorLab: ['creatorlab.v1', 'passo fatto', 'passi fatti', 20, d => L(d.fatti).length],
    VideoLab: ['videolab.v1', 'video preparato', 'video preparati', 15, d => L(d.video).filter(v => !O(v).esempio).length],
    PreventivoLab: ['preventivolab.v1', 'preventivo fatto', 'preventivi fatti', 10, d => L(d.preventivi).filter(v => !O(v).esempio).length],
    EnglishLab: ['englishlab.v1', 'frase allenata', 'frasi allenate', 4, d => V(d.s).filter(x => O(x).g > 0).length],
    RimaLab: ['rimalab.v1', 'testo scritto', 'testi scritti', 10, d => L(d.testi).filter(t => String(O(t).x || '').trim().length > 40).length],
    ParlaLab: ['parlalab.v1', 'prova a voce alta', 'prove a voce alta', 10, d => L(d.volte).length + L(d.pub).length],
    CodiceLab: ['codicelab.v1', 'esercizio risolto', 'esercizi risolti', 20, d => V(d.l).filter(x => O(x).ok).length],
    TastieraLab: ['tastieralab.v1', 'prova finita', 'prove finite', 5, d => L(d.st).length + L(d.prove).length],
    RipassoLab: ['ripassolab.v1', 'scheda ripassata', 'schede ripassate', 3, d => L(d.carte).filter(c => O(c).g > 0).length],
    ViaggioLab: ['viaggiolab.v1', 'viaggio preparato', 'viaggi preparati', 20, d => L(d.viaggi).length],
    LibroLab: ['librolab.v1', 'volta che hai letto', 'volte che hai letto', 5, d => L(d.libri).reduce((s, l) => s + L(O(l).sessioni).length, 0)],
    RespiroLab: ['respirolab.v1', 'pausa per respirare', 'pause per respirare', 5, d => L(d.v).length],
    CurriculumLab: ['curriculumlab.v1', 'pezzo del curriculum', 'pezzi del curriculum', 8, d => L(d.esp).length + L(d.studi).length + L(d.comp).length + L(d.lettere).length],
    NotizieLab: ['notizielab.v1', 'notizia letta', 'notizie lette', 1, d => Math.min(400, L(d.lette).length)],
    TruffaLab: ['truffalab.v1', 'prova superata', 'prove superate', 4, d => Object.keys(O(d.scene)).length + Object.keys(O(d.vf)).length],
    SoldiLab: ['soldilab.v1', 'spesa segnata', 'spese segnate', 1, d => Math.min(500, L(d.mov).filter(x => !O(x).fissa).length)],
    SportLab: ['sportlab.v1', 'allenamento finito', 'allenamenti finiti', 15, d => L(d.v).length],
    OggiLab: ['oggilab.v1', 'giorno con una cosa fatta', 'giorni con una cosa fatta', 10, d => V(d.giorni).filter(g => L(O(g).f).length || O(g).t).length]
  };
  const leggi = k => { try { return O(JSON.parse(localStorage.getItem(k))); } catch { return {}; } };
  function tutti() {
    const diario = leggi('lab.diario.v1'), app = {}; let totale = 0;
    for (const n of Object.keys(COSE)) {
      const [k, una, tante, vale, conta] = COSE[n]; let minuti = 0, contati = 0, giorni = 0, fatte = 0; for (const g of Object.keys(diario)) { const m = Math.min(1440, N(O(diario[g])[n])); if (m) { minuti += m; contati += Math.min(30, m); giorni++; } }
      try { fatte = Math.min(5000, Math.floor(conta(leggi(k)))) || 0; } catch { } const punti = Math.round(contati + giorni * 5 + fatte * vale); app[n] = { punti, minuti: Math.round(minuti), giorni, fatte, cosa: fatte === 1 ? una : tante, daFatte: Math.round(fatte * vale), daMinuti: Math.round(contati), daGiorni: giorni * 5 }; totale += punti;
    }
    return { totale, app, ...livello(totale) };
  }
  /* servono 100 punti per il livello 2, altri 200 per il 3, altri 300 per il 4… */
  const soglia = l => 50 * l * (l - 1);
  function livello(p) { let l = 1; while (p >= soglia(l + 1)) l++; return { livello: l, da: soglia(l), a: soglia(l + 1) }; }
  return { tutti, livello, COSE };
})();
