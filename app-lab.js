'use strict';
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...n) { while (this.lastChild) this.lastChild.remove(); this.append(...n); }; // browser vecchi
/* Elenco della suite. Si cambia solo qui.
   tipo: 'gratis' | 'una' (si paga una volta) | 'mese' (abbonamento)
   qui: file sul computer (relativo a questa cartella); online: indirizzo pubblico, solo se è già pubblicata; chiave: dati salvati, per dire «già iniziata» e per la copia unica (chiave2 se l'app ne ha due).
   Mai mettere qui le chiavi di RouterLab: fra i suoi dati c'è la chiave dell'AI, che non deve finire in una copia. */
const APP_LAB = [
  { n: 'OggiLab', i: 'oggi', t: 'Ti propone ogni giorno una cosa piccola da fare.', per: 'bene', tipo: 'gratis', chiave: 'oggilab.v1', chiave2: 'lab.diario.v1', qui: 'OggiLab/index.html' },
  { n: 'FocusLab', i: 'focus.png', t: 'Organizzi la giornata, le abitudini e il diario.', per: 'lavoro', tipo: 'gratis', online: 'https://musca97.github.io/focuslab/' },
  { n: 'LearnLab', i: 'computer', t: 'Impari a usare il computer, da zero ad avanzato.', per: 'imparare', tipo: 'gratis', online: 'https://musca97.github.io/learnlab/' },
  { n: 'PhoneLab', i: 'telefono', t: 'Impari a usare il telefono, un passo alla volta.', per: 'imparare', tipo: 'gratis', qui: '../App corso android ed apple/index.html', online: 'https://musca97.github.io/telefono-facile/' },
  { n: 'RouterLab', i: 'router', t: 'Scrive meglio le richieste per l\'AI e ti dice quale usare.', per: 'lavoro', tipo: 'gratis', online: 'https://musca97.github.io/Router-Lab/' },
  { n: 'CreatorLab', i: 'creator', t: 'Impari a parlare in video, a usare OBS e a pubblicare.', per: 'creare', tipo: 'gratis', chiave: 'creatorlab.v1', qui: 'CreatorLab/index.html' },
  { n: 'VideoLab', i: 'video', t: 'Prepari un video per YouTube, dall\'idea alla copertina.', per: 'creare', tipo: 'gratis', chiave: 'videolab.v1', qui: '../VideoLab/index.html', online: 'VideoLab/' },
  { n: 'PreventivoLab', i: 'preventivo', t: 'Fai preventivi e sai sempre chi deve ancora pagarti.', per: 'lavoro', tipo: 'gratis', chiave: 'preventivolab.v1', qui: '../PreventivoLab/index.html', online: 'PreventivoLab/' },
  { n: 'MemoryLab', i: 'memoria', t: 'Alleni la memoria con tecniche vere e giochi.', per: 'imparare', tipo: 'gratis', chiave: 'tecnichememoria.v1', qui: '../Tecniche di memoria/index.html', online: 'MemoryLab/' },
  { n: 'EnglishLab', i: 'english', t: 'Le frasi inglesi che servono, dette ad alta voce.', per: 'imparare', tipo: 'gratis', chiave: 'englishlab.v1', qui: 'EnglishLab/index.html' },
  { n: 'PianoLab', i: 'piano', t: 'Suoni canzoni famose seguendo i tasti accesi.', per: 'creare', tipo: 'gratis', chiave: 'pianolab.v1', qui: 'PianoLab/index.html' },
  { n: 'RimaLab', i: 'rima', t: 'Scrivi testi, le rime si colorano da sole e ti alleni nel freestyle.', per: 'creare', tipo: 'gratis', chiave: 'rimalab.v1', qui: 'RimaLab/index.html' },
  { n: 'ParlaLab', i: 'parla', t: 'Ti alleni a casa a parlare davanti agli altri.', per: 'bene', tipo: 'gratis', chiave: 'parlalab.v1', qui: 'ParlaLab/index.html' },
  { n: 'CodiceLab', i: 'codice', t: 'Scrivi i primi programmi anche se non l\'hai mai fatto.', per: 'imparare', tipo: 'gratis', chiave: 'codicelab.v1', qui: 'CodiceLab/index.html' },
  { n: 'TastieraLab', i: 'tastiera', t: 'Scrivi con dieci dita senza guardare i tasti.', per: 'imparare', tipo: 'gratis', chiave: 'tastieralab.v1', qui: 'TastieraLab/index.html' },
  { n: 'RipassoLab', i: 'ripasso', t: 'Ti dice quando ripassare quello che studi.', per: 'imparare', tipo: 'gratis', chiave: 'ripassolab.v1', qui: 'RipassoLab/index.html' },
  { n: 'ViaggioLab', i: 'viaggio', t: 'Prepari la valigia, i giorni e le spese di un viaggio.', per: 'bene', tipo: 'gratis', chiave: 'viaggiolab.v1', qui: 'ViaggioLab/index.html' },
  { n: 'LibroLab', i: 'libro', t: 'Ti aiuta a leggere qualche pagina al giorno e a ricordarla.', per: 'imparare', tipo: 'gratis', chiave: 'librolab.v1', qui: 'LibroLab/index.html' },
  { n: 'RespiroLab', i: 'respiro', t: 'Respiri con calma per qualche minuto, seguendo il sole.', per: 'bene', tipo: 'gratis', chiave: 'respirolab.v1', qui: 'RespiroLab/index.html' },
  { n: 'CurriculumLab', i: 'curriculum', t: 'Rispondi a poche domande e ti ritrovi il curriculum pronto.', per: 'lavoro', tipo: 'gratis', chiave: 'curriculumlab.v1', qui: 'CurriculumLab/index.html' },
  { n: 'NotizieLab', i: 'notizie', t: 'Un giornale fatto solo con i temi che scegli tu.', per: 'imparare', tipo: 'gratis', chiave: 'notizielab.v1', qui: 'NotizieLab/index.html' },
  { n: 'TruffaLab', i: 'truffa', t: 'Ti alleni a riconoscere le truffe prima che capitino davvero.', per: 'imparare', tipo: 'gratis', chiave: 'truffalab.v1', qui: 'TruffaLab/index.html' },
  { n: 'SoldiLab', i: 'soldi', t: 'Segni le spese e vedi fino a che giorno arrivi.', per: 'lavoro', tipo: 'gratis', chiave: 'soldilab.v1', qui: 'SoldiLab/index.html' },
  { n: 'SportLab', i: 'sport', t: 'Guardi la figura e fai uguale, in casa e senza attrezzi.', per: 'bene', tipo: 'gratis', chiave: 'sportlab.v1', qui: 'SportLab/index.html' },
  { n: 'O vinci o smetti', i: 'vinci', t: 'Vedi quanto ti costa davvero il gioco d\'azzardo.', per: 'bene', tipo: 'gratis', chiave: 'contochiaro-aperto', chiave2: 'contochiaro', qui: '../O vinci o smetti/index.html', online: 'OVinciOSmetti/' },
  { n: 'Assistente WhatsApp', i: 'chat', t: 'Risponde ai clienti e prende gli appuntamenti.', per: 'lavoro', tipo: 'mese' }];
/* gratis o a pagamento: decide «Cassa Lab», che scrive comune/prezzi.js */
if (typeof PREZZI === 'object') for (const a of APP_LAB) if (PREZZI.app[a.n]) Object.assign(a, { tipo: PREZZI.app[a.n].tipo, prezzo: PREZZI.app[a.n].prezzo });
