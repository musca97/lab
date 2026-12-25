'use strict';
/* Elenco della suite. Si cambia solo qui.
   tipo: 'gratis' | 'una' (si paga una volta) | 'mese' (abbonamento)
   qui: file sul computer (relativo a questa cartella); online: indirizzo pubblico, solo se è già pubblicata; chiave: dati salvati, per dire «già iniziata» e per la copia unica (chiave2 se l'app ne ha due).
   Mai mettere qui le chiavi di RouterLab: fra i suoi dati c'è la chiave dell'AI, che non deve finire in una copia. */
const APP_LAB = [
  { n: 'FocusLab', i: 'focus.png', t: 'Organizzi la giornata, le abitudini e il diario.', per: 'lavoro', tipo: 'mese', nota: 'Gratis su un dispositivo', online: 'https://musca97.github.io/focuslab/' },
  { n: 'LearnLab', i: 'computer', t: 'Impari a usare il computer, da zero ad avanzato.', per: 'imparare', tipo: 'gratis', online: 'https://musca97.github.io/learnlab/' },
  { n: 'PhoneLab', i: 'telefono', t: 'Impari a usare il telefono, un passo alla volta.', per: 'imparare', tipo: 'gratis', qui: '../App corso android ed apple/index.html', online: 'https://musca97.github.io/telefono-facile/' },
  { n: 'RouterLab', i: 'router', t: 'Scrive meglio le richieste per l\'AI e ti dice quale usare.', per: 'lavoro', tipo: 'gratis', online: 'https://musca97.github.io/Router-Lab/' },
  { n: 'VideoLab', i: 'video', t: 'Prepari un video per YouTube, dall\'idea alla copertina.', per: 'creare', tipo: 'una', chiave: 'videolab.v1', qui: '../VideoLab/index.html', online: 'VideoLab/' },
  { n: 'PreventivoLab', i: 'preventivo', t: 'Fai preventivi e sai sempre chi deve ancora pagarti.', per: 'lavoro', tipo: 'una', chiave: 'preventivolab.v1', qui: '../PreventivoLab/index.html', online: 'PreventivoLab/' },
  { n: 'MemoryLab', i: 'memoria', t: 'Alleni la memoria con tecniche vere e giochi.', per: 'imparare', tipo: 'una', chiave: 'tecnichememoria.v1', qui: '../Tecniche di memoria/index.html', online: 'MemoryLab/' },
  { n: 'EnglishLab', i: 'english', t: 'Le frasi inglesi che servono, dette ad alta voce.', per: 'imparare', tipo: 'una', chiave: 'englishlab.v1', qui: 'EnglishLab/index.html' },
  { n: 'PianoLab', i: 'piano', t: 'Suoni sei canzoni famose seguendo i tasti accesi.', per: 'creare', tipo: 'una', chiave: 'pianolab.v1', qui: 'PianoLab/index.html' },
  { n: 'RimaLab', i: 'rima', t: 'Scrivi testi, vedi le rime a colori, alleni il freestyle.', per: 'creare', tipo: 'una', chiave: 'rimalab.v1', qui: 'RimaLab/index.html' },
  { n: 'ParlaLab', i: 'parla', t: 'Vinci la paura di parlare davanti agli altri.', per: 'bene', tipo: 'gratis', chiave: 'parlalab.v1', qui: 'ParlaLab/index.html' },
  { n: 'CodiceLab', i: 'codice', t: 'Scrivi i primi programmi anche se non l\'hai mai fatto.', per: 'imparare', tipo: 'una', chiave: 'codicelab.v1', qui: 'CodiceLab/index.html' },
  { n: 'TastieraLab', i: 'tastiera', t: 'Scrivi con dieci dita senza guardare i tasti.', per: 'imparare', tipo: 'gratis', chiave: 'tastieralab.v1', qui: 'TastieraLab/index.html' },
  { n: 'RipassoLab', i: 'ripasso', t: 'Ricordi quello che studi, ripassando al momento giusto.', per: 'imparare', tipo: 'gratis', chiave: 'ripassolab.v1', qui: 'RipassoLab/index.html' },
  { n: 'ViaggioLab', i: 'viaggio', t: 'Valigia, giorni e spese divise, senza dimenticare niente.', per: 'bene', tipo: 'una', chiave: 'viaggiolab.v1', qui: 'ViaggioLab/index.html' },
  { n: 'LibroLab', i: 'libro', t: 'Leggi di più e ricordi quello che hai letto.', per: 'imparare', tipo: 'gratis', chiave: 'librolab.v1', qui: 'LibroLab/index.html' },
  { n: 'RespiroLab', i: 'respiro', t: 'Qualche minuto di calma, seguendo il sole.', per: 'bene', tipo: 'gratis', chiave: 'respirolab.v1', qui: 'RespiroLab/index.html' },
  { n: 'O vinci o smetti', i: 'vinci', t: 'Vedi quanto ti costa davvero il gioco d\'azzardo.', per: 'bene', tipo: 'gratis', chiave: 'contochiaro-aperto', chiave2: 'contochiaro', qui: '../O vinci o smetti/index.html', online: 'OVinciOSmetti/' },
  { n: 'Assistente WhatsApp', i: 'chat', t: 'Risponde ai clienti e prende gli appuntamenti.', per: 'lavoro', tipo: 'mese' }];
