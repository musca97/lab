// Testi, liste ed esercizi. Nessuna logica: qui si corregge solo il contenuto.
'use strict';
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function (...n) { while (this.lastChild) this.lastChild.remove(); this.append(...n); }; // browser vecchi
const Lezioni = (() => {

  // ordine del corso; "stima" è un'opinione, non un dato: l'app lo scrive sempre
  const TECNICHE = [
    { id: 'link', nome: 'Link Method', breve: 'Unisci le parole in una storia di immagini.', stima: 75, pronta: true,
      prove: 'Studi a favore sulle storie per ricordare liste di parole. Per lo studio in generale le prove sono poche.' },
    { id: 'chunking', nome: 'Chunking', breve: 'Dividi le cose lunghe in piccoli blocchi.', stima: 70, pronta: true,
      prove: 'Buone prove che i blocchi già conosciuti alleggeriscono la memoria a breve termine.' },
    { id: 'palazzo', nome: 'Palazzo della memoria', breve: 'Metti le immagini in luoghi che conosci.', stima: 90, pronta: true,
      prove: 'Effetto da medio a grande sulle liste, ma studi di qualità bassa.' },
    { id: 'richiamo', nome: 'Richiamo attivo', breve: 'Interrògati, invece di rileggere.', stima: 95, pronta: true, prove: 'Prove forti.' },
    { id: 'dilazionata', nome: 'Ripetizione dilazionata', breve: 'Ripassa a intervalli sempre più lunghi.', stima: 95, pronta: true, prove: 'Prove forti.' },
    { id: 'fonetico', nome: 'Sistema fonetico', breve: 'Trasforma i numeri in parole.', stima: 85, pronta: true, prove: 'Non abbiamo ancora letto studi su questo sistema.' },
    { id: 'pioli', nome: 'Sistema dei pioli', breve: 'Aggancia le cose a una lista fissa di immagini.', stima: 80, pronta: true, prove: 'Non abbiamo letto studi. Wikipedia ne cita uno del 1986 a favore.' },
    { id: 'elaborazione', nome: 'Elaborazione', breve: 'Spiega con parole tue e chiediti perché.', stima: 70, pronta: true, prove: 'Utilità media nella rassegna del 2013.' },
    { id: 'alternata', nome: 'Pratica alternata', breve: 'Mescola argomenti diversi.', stima: 75, pronta: true, prove: 'Utilità media nella rassegna del 2013.' },
    { id: 'acronimi', nome: 'Acronimi e frasi', breve: 'Usa le lettere iniziali.', stima: 55, pronta: true, prove: 'Prove poche e miste (ricerca breve).' }
  ];

  const PASSI = ['Cos’è', 'Come si fa', 'Insieme', 'Gioco', 'Risultato', 'Usala oggi'];

  // Le due liste hanno gli stessi 12 tipi di parola, nello stesso ordine.
  // La seconda serve solo se si esce a metà dopo aver visto la prima.
  const PROVA = [
    ['chiave', 'limone', 'treno', 'cappello', 'candela', 'gatto', 'ombrello', 'pane', 'martello', 'luna', 'scarpa', 'tamburo'],
    ['moneta', 'arancia', 'autobus', 'maglione', 'lampada', 'cane', 'bastone', 'pasta', 'trapano', 'sole', 'stivale', 'campana']
  ];

  // Sfida (prima) e livello 3 (dopo): parole diverse, ma sempre gli stessi dieci tipi:
  // animale, mobile o parte di casa, mestiere, cibo, strumento, luogo, contenitore, animale, attrezzo, piatto.
  const LINK_SFIDA = [
    ['farfalla', 'sedia', 'pompiere', 'uovo', 'chitarra', 'fiume', 'bottiglia', 'leone', 'forbici', 'torta'],
    ['panda', 'armadio', 'postino', 'riso', 'flauto', 'isola', 'secchio', 'tigre', 'pennello', 'frittata']
  ];
  const LINK_GIOCO = [
    [ // livello 1: cinque parole con le figure
      [['rana', '🐸'], ['libro', '📖'], ['ciliegia', '🍒'], ['trattore', '🚜'], ['stella', '⭐']],
      [['ape', '🐝'], ['lampadina', '💡'], ['carota', '🥕'], ['barca', '⛵'], ['guanto', '🧤']],
      [['gufo', '🦉'], ['matita', '✏️'], ['fungo', '🍄'], ['camion', '🚚'], ['anello', '💍']]
    ],
    [ // livello 2: otto parole con le figure
      [['delfino', '🐬'], ['pallone', '⚽'], ['regalo', '🎁'], ['castello', '🏰'], ['fragola', '🍓'], ['robot', '🤖'], ['vulcano', '🌋'], ['aereo', '✈️']],
      [['scimmia', '🐒'], ['microfono', '🎤'], ['ananas', '🍍'], ['semaforo', '🚦'], ['tenda', '⛺'], ['polpo', '🐙'], ['bandiera', '🚩'], ['sapone', '🧼']],
      [['coniglio', '🐇'], ['televisore', '📺'], ['cactus', '🌵'], ['lente', '🔍'], ['arcobaleno', '🌈'], ['maiale', '🐖'], ['palma', '🌴'], ['calzino', '🧦']]
    ],
    [ // livello 3: dieci parole senza figure, come nella sfida
      ['elefante', 'scala', 'medico', 'burro', 'tromba', 'ponte', 'valigia', 'cavallo', 'cucchiaio', 'pizza'],
      ['tartaruga', 'letto', 'marinaio', 'formaggio', 'arpa', 'spiaggia', 'zaino', 'lupo', 'coltello', 'gelato'],
      ['pinguino', 'porta', 'cuoco', 'miele', 'violino', 'montagna', 'borsa', 'mucca', 'forchetta', 'insalata']
    ]
  ];

  const AZIONI = ['inghiotte', 'cavalca', 'lancia in aria', 'abbraccia forte', 'si trasforma in', 'esplode, e dentro c’è', 'balla con', 'si siede sopra', 'dipinge di rosso'];

  const FONTI = {
    storie: { testo: 'Reysen e Fischer, 2026. Quattro esperimenti sulle storie; descrive anche lo studio di Bower e Clark del 1969', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12881306' },
    dunlosky: { testo: 'Dunlosky e altri, 2013. Confronto tra dieci tecniche di studio', url: 'https://scholars.duke.edu/publication/954654' },
    chunk: { testo: 'Thalmann, Souza e Oberauer, 2019. Come aiutano i blocchi', url: 'https://doi.org/10.1037/xlm0000578' },
    cowan: { testo: 'Cowan, 2001. Quanti blocchi teniamo a mente', url: 'https://doi.org/10.1017/S0140525X01003922' },
    loci2025: { testo: 'Rassegna del 2025 sul metodo dei luoghi', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12514325/' },
    lociStoria: { testo: 'La storia del poeta Simonide, raccontata da Cicerone (voce in inglese)', url: 'https://en.wikipedia.org/wiki/Method_of_loci' },
    fonWiki: { testo: 'Wikipedia, «Conversione fonetica»: la tabella in italiano', url: 'https://it.wikipedia.org/wiki/Conversione_fonetica' },
    fonMemovia: { testo: 'Memovia, «Conversione fonetica»: tabella ed esempi', url: 'https://www.memovia.it/conversione-fonetica/' },
    testing: { testo: 'Roediger e Karpicke, 2006. Lo studio del testo, nel riassunto della loro università (in inglese)', url: 'https://source.washu.edu/2006/03/repeated-testtaking-better-for-retention-than-repeated-studying/' },
    cepeda: { testo: 'Cepeda e altri, 2006. Rassegna sullo studio distribuito', url: 'https://digitalcommons.usf.edu/psy_facpub/1771/' },
    pioli: { testo: 'Wikipedia, «Mnemonic peg system» (in inglese)', url: 'https://en.wikipedia.org/wiki/Mnemonic_peg_system' },
    radovic: { testo: 'Radović e Manzey, 2019. Una sigla per imparare una procedura (in inglese)', url: 'https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.02522/full' }
  };

  const link = {
    inizio: { titolo: 'Link Method: cos’è', cosa: 'In italiano vuol dire «metodo della catena». Unisci le parole due alla volta con una scena buffa, così la prima ti fa venire in mente la seconda, la seconda la terza, e così via.', quando: 'La spesa, le cose da fare, le cose da mettere in valigia. Va bene per tutte le liste da ricordare in ordine.' },
    passo: { caso: 'Devi ricordare pane, ombrello, cane e chiavi.', mosse: [
      'Pane e ombrello: apri l’ombrello e ti cadono addosso dei panini.',
      'Ombrello e cane: un cane ti ruba l’ombrello e scappa.',
      'Cane e chiavi: il cane si ferma e sputa un mazzo di chiavi.',
      'Per ricordare parti dal pane. I panini cadono dall’ombrello, l’ombrello ce l’ha il cane, il cane sputa le chiavi. Hai detto tutta la lista.'] },
    sfida: { titolo: 'Dieci parole, senza trucchi', testo: 'Leggi dieci parole e prova a ricordarle a modo tuo. Alla fine della lezione ci riprovi con la tecnica, su parole diverse.' },
    teoria: {
      titolo: 'Una catena di immagini',
      esempio: [['gallina', '🐔'], ['missile', '🚀'], ['divano', '🛋️']],
      didascalia: 'Una gallina guida un missile. Il missile cade dritto sul divano, che rimbalza fino al soffitto.',
      punti: [
        ['Unisci due parole alla volta.', 'Prima gallina e missile. Poi missile e divano. Ogni parola ti porta alla prossima.'],
        ['Fai succedere qualcosa.', 'Le due cose devono toccarsi, mangiarsi, trasformarsi. Se stanno solo vicine non basta.'],
        ['Rendila strana e tua.', 'Falla gigante, rumorosa, buffa. Guardala un attimo nella mente, come un cartone animato.']
      ],
      studi: [
        'In uno studio del 1969, alcune persone hanno imparato 12 liste di 10 parole. Chi inventava una storia ne ha ricordate alla fine circa 93 su 100, gli altri circa 13 su 100. Era un esperimento in laboratorio: non aspettarti sempre questa differenza.',
        'Quattro esperimenti pubblicati nel 2026 confermano che usare le parole in una storia aiuta a ricordarle.',
        'Attenzione: per studiare e capire un argomento, le tecniche con le immagini da sole servono a poco. Vanno bene per liste e cose in ordine.'
      ],
      fonti: ['storie', 'dunlosky'],
      domanda: {
        testo: 'Devi unire «gatto» e «pentola». Quale immagine è più forte?',
        opzioni: [
          { testo: 'Un gatto vicino a una pentola.', perche: 'Qui non succede niente. Due cose vicine si staccano facilmente: serve un’azione.' },
          { testo: 'Un gatto enorme che suona la pentola come un tamburo.', ok: true, perche: 'Giusto: c’è un’azione, è strana e fa rumore.' },
          { testo: 'La parola «gatto» e la parola «pentola» scritte su un foglio.', perche: 'Qui vedi solo due parole scritte. Devi immaginare la scena.' }
        ]
      }
    },
    guidato: {
      lista: [['pesce', '🐟'], ['bicicletta', '🚲'], ['orologio', '⏰'], ['albero', '🌳'], ['telefono', '☎️'], ['corona', '👑']],
      scelte: [
        { testo: 'Quale scena unisce meglio pesce e bicicletta?', opzioni: [
          { testo: 'Un pesce pedala velocissimo e schizza acqua dappertutto.', ok: true, perche: 'Sì. Il pesce fa qualcosa con la bicicletta, e la scena è buffa.' },
          { testo: 'Un pesce e una bicicletta sulla spiaggia.', perche: 'Sono solo vicini. Prova a farli agire insieme.' },
          { testo: 'Ripeto dieci volte: pesce, bicicletta.', perche: 'Così stai solo ripetendo. Cerca la scena.' }] },
        { testo: 'Ora unisci bicicletta e orologio.', opzioni: [
          { testo: 'Il pesce guarda l’orologio.', perche: 'Bella scena, ma manca la bicicletta. Ogni anello unisce la parola di prima con quella dopo.' },
          { testo: 'La bicicletta ha due orologi al posto delle ruote, e suonano a ogni giro.', ok: true, perche: 'Sì. Hai unito proprio le due parole giuste, con un suono.' },
          { testo: 'Una bicicletta parcheggiata sotto un orologio.', perche: 'Non succede niente. Falle diventare una cosa sola.' }] }
      ],
      idee: ['Dall’orologio spunta un albero che cresce fino al soffitto.', 'Sull’albero crescono telefoni al posto delle mele, e squillano tutti.', 'Il telefono porta una corona e pretende di essere chiamato «Maestà».']
    },
    usala: { titolo: 'La tua lista vera', testo: 'Pensa a una lista che ti serve oggi: la spesa, le cose da fare, le cose da mettere in borsa.' }
  };

  const chunking = {
    inizio: { titolo: 'Chunking: cos’è', cosa: 'In italiano vuol dire «dividere in blocchi». Una cosa lunga la spezzi in pochi pezzi, e a ogni pezzo dai un significato.', quando: 'Numeri di telefono, codici non segreti, date, liste lunghe della spesa.' },
    passo: { caso: 'Devi ricordare 3471985630.', mosse: [
      'Lo spezzi in tre: 347, 1985, 630.',
      'Cerchi qualcosa che conosci. 347 sembra l’inizio di un cellulare, 1985 è un anno, 630 sono le sei e mezza.',
      'Lo dici con le pause: trecentoquarantasette, poi 1985, poi sei e mezza.',
      'Le cifre sono dieci, ma tu devi ricordare solo tre cose.'] },
    sfida: { titolo: 'Dodici cifre, senza trucchi', testo: 'Guarda un numero di dodici cifre e prova a ricordarlo a modo tuo. Alla fine ci riprovi con la tecnica, su un altro numero.' },
    teoria: {
      titolo: 'Pochi blocchi al posto di tante cifre',
      punti: [
        ['Dividi.', 'Un numero lungo si spezza in blocchi da 2, 3 o 4 cifre. Anche i numeri di telefono si dicono così.'],
        ['Dai un senso al blocco.', 'Può essere un anno, un’età, un prezzo, un autobus. Quello che conosci già si ricorda meglio.'],
        ['Ripeti con il ritmo.', 'Leggi un blocco, fai una piccola pausa, poi il prossimo. Funziona anche con le liste: raggruppa per tipo.']
      ],
      studi: [
        'Una rassegna del 2001 stima che riusciamo a tenere a mente circa 4 blocchi alla volta.',
        'Quattro esperimenti del 2019 mostrano che i blocchi già conosciuti alleggeriscono la memoria a breve termine, e lasciano posto per altre cose.',
        'Attenzione: dividere non basta sempre. Aiuta di più se il blocco ti dice qualcosa. E per ricordare a lungo bisogna ripassare.'
      ],
      fonti: ['chunk', 'cowan'],
      domanda: {
        testo: 'Come divideresti 3 9 2 7 1 5 8 0 4?',
        opzioni: [
          { testo: '3 · 9 · 2 · 7 · 1 · 5 · 8 · 0 · 4', perche: 'Così hai ancora nove pezzi da ricordare. Prova con pezzi più grandi.' },
          { testo: '392715 · 804', perche: 'Il primo blocco ha sei cifre: è troppo lungo per vederlo in un colpo.' },
          { testo: '392 · 715 · 804', ok: true, perche: 'Giusto: tre blocchi corti, tutti uguali, con un bel ritmo.' }
        ]
      }
    },
    guidato: {
      numero: '186119461492',
      significati: [
        { blocco: '1861', testo: 'Che cosa ti può ricordare 1861?', opzioni: [
          { testo: 'L’anno dell’Unità d’Italia', ok: true, perche: 'Sì. Quattro cifre sono diventate una cosa sola.' },
          { testo: 'Niente, sono quattro cifre a caso', perche: 'Guardalo come un anno: nel 1861 nasce il Regno d’Italia.' }] },
        { blocco: '1946', testo: 'E 1946?', opzioni: [
          { testo: 'La fine della Prima guerra mondiale', perche: 'Quella finì nel 1918. Nel 1946 gli italiani scelsero la Repubblica.' },
          { testo: 'L’anno in cui l’Italia scelse la Repubblica', ok: true, perche: 'Sì, con il voto del 2 giugno 1946.' }] },
        { blocco: '1492', testo: 'E 1492?', opzioni: [
          { testo: 'L’arrivo di Colombo in America', ok: true, perche: 'Sì. Tre date, e hai dodici cifre.' },
          { testo: 'La nascita di Giulio Cesare', perche: 'No, Cesare visse molti secoli prima. Nel 1492 Colombo arrivò in America.' }] }
      ],
      gruppi: ['Frutta', 'Colazione', 'Bagno'],
      spesa: [['mele', '🍎', 0], ['caffè', '☕', 1], ['spugna', '🧽', 2], ['biscotti', '🍪', 1], ['uva', '🍇', 0], ['sapone', '🧼', 2], ['pere', '🍐', 0], ['latte', '🥛', 1], ['carta igienica', '🧻', 2]]
    },
    usala: { titolo: 'Un numero della tua giornata', testo: 'Scegline uno e dividilo in blocchi, a mente o su un foglio.',
      idee: ['La targa di un’auto che vedi spesso', 'Un numero di telefono utile, per esempio quello del medico', 'La lista della spesa, divisa per reparto'] }
  };

  // ---- Palazzo della memoria: la casa è disegnata in corsi.js, i posti sono nello stesso ordine
  const LUOGHI = ['porta di casa', 'attaccapanni', 'divano', 'televisore', 'tavolo', 'frigorifero', 'fornelli', 'lavandino', 'vasca', 'letto'];
  const palazzo = {
    inizio: { titolo: 'Palazzo della memoria: cos’è', cosa: 'Il palazzo è un posto che conosci bene, per esempio casa tua. Con la mente ci lasci dentro le cose da ricordare, una per ogni punto. Poi rifai il giro e le ritrovi.', quando: 'Discorsi, liste lunghe, argomenti da studiare in ordine.' },
    passo: { caso: 'Devi comprare pane, uova e sapone.', mosse: [
      'Scegli tre punti di casa nell’ordine in cui li incontri: la porta, il divano, il letto.',
      'Alla porta c’è un pane così grande che non riesci a entrare.',
      'Sul divano le uova saltano e si rompono tutte.',
      'Il letto è pieno di sapone e dalle coperte escono le bolle.',
      'Al supermercato rientri in casa con la mente. Porta, divano, letto: pane, uova, sapone.'] },
    sfida: { titolo: 'Dieci parole, senza trucchi', testo: 'Leggi dieci parole e prova a ricordarle a modo tuo. Alla fine della lezione ci riprovi con la tecnica, su parole diverse.' },
    // le due liste hanno gli stessi dieci tipi di parola
    liste: [
      ['zebra', 'banana', 'bicicletta', 'sciarpa', 'trombone', 'nuvola', 'specchio', 'gallo', 'sega', 'minestra'],
      ['canguro', 'melone', 'motorino', 'giacca', 'fisarmonica', 'cascata', 'cuscino', 'oca', 'pinza', 'polenta']
    ],
    teoria: {
      titolo: 'Una casa piena di ricordi',
      didascalia: 'Percorri la casa sempre nello stesso ordine. In ogni posto lasci una cosa, con una scena strana: alla porta una mucca suona il campanello.',
      punti: [
        ['Scegli un posto che conosci bene.', 'La tua casa va benissimo. Decidi il giro, e non cambiarlo mai.'],
        ['Metti una cosa in ogni posto.', 'Falla muovere, rompere, cantare. L’importante è che succeda qualcosa proprio lì.'],
        ['Per ricordare, rifai il giro.', 'Entra con la mente e guarda un posto dopo l’altro. Le cose sono dove le hai lasciate.']
      ],
      studi: [
        'È una tecnica antica. Cicerone, nell’antica Roma, racconta di un poeta che ricordò dove era seduto ogni invitato di un banchetto.',
        'Una rassegna di studi del 2025 ha trovato che, per ricordare subito liste in ordine, i luoghi aiutano più del ripetere.',
        'Attenzione: la stessa rassegna dice che gli studi sono di qualità bassa. Quanto aiuti davvero non è sicuro, e può cambiare da persona a persona.'
      ],
      fonti: ['loci2025', 'lociStoria'],
      domanda: {
        testo: 'Devi lasciare un «ombrello» sul divano. Che cosa funziona meglio?',
        opzioni: [
          { testo: 'L’ombrello è appoggiato sul divano.', perche: 'Qui non succede niente, e una cosa appoggiata si dimentica. Falle fare qualcosa.' },
          { testo: 'L’ombrello si apre di colpo e fa saltare via tutti i cuscini.', ok: true, perche: 'Giusto: succede qualcosa proprio in quel posto.' },
          { testo: 'Ripeto «ombrello, divano» tante volte.', perche: 'Così stai solo ripetendo. Devi vedere la scena nel posto.' }
        ]
      }
    },
    guidato: {
      cose: [['mucca', '🐄'], ['chitarra', '🎸'], ['anguria', '🍉'], ['pallone', '⚽'], ['gallo', '🐓']],
      scelte: [
        { testo: 'Alla porta di casa lasci la mucca. Quale scena?', opzioni: [
          { testo: 'La mucca è disegnata su un foglio vicino alla porta.', perche: 'Un foglio fermo non colpisce. Fai entrare la mucca vera.' },
          { testo: 'La mucca resta incastrata nella porta e muggisce fortissimo.', ok: true, perche: 'Sì: rumore, azione, e proprio sulla porta.' },
          { testo: 'La mucca pascola in un prato lontano.', perche: 'Qui la porta non c’è più. La scena deve stare nel posto.' }] },
        { testo: 'All’attaccapanni lasci la chitarra. Quale scena?', opzioni: [
          { testo: 'La chitarra indossa il tuo cappotto e suona da sola.', ok: true, perche: 'Sì: la chitarra fa qualcosa con l’attaccapanni.' },
          { testo: 'La chitarra è in camera tua.', perche: 'Il posto è l’attaccapanni: la scena deve succedere lì.' },
          { testo: 'La mucca suona la chitarra.', perche: 'La mucca sta alla porta. Ogni posto ha la sua scena.' }] }
      ],
      idee: ['L’anguria esplode sul divano e schizza semi dappertutto.', 'Il pallone rompe lo schermo del televisore ed entra nella partita.', 'Il gallo sale sul tavolo e canta dentro la zuppiera.']
    },
    gioco: [
      [ // livello 1: cinque posti, con le figure
        [['rana', '🐸'], ['torta', '🎂'], ['ombrello', '☂️'], ['trattore', '🚜'], ['ape', '🐝']],
        [['gufo', '🦉'], ['pizza', '🍕'], ['chiave', '🔑'], ['barca', '⛵'], ['maiale', '🐖']],
        [['polpo', '🐙'], ['carota', '🥕'], ['corona', '👑'], ['treno', '🚆'], ['gatto', '🐈']]
      ],
      [ // livello 2: otto posti
        [['delfino', '🐬'], ['fragola', '🍓'], ['robot', '🤖'], ['cactus', '🌵'], ['campana', '🔔'], ['coniglio', '🐇'], ['razzo', '🚀'], ['libro', '📖']],
        [['scimmia', '🐒'], ['limone', '🍋'], ['tamburo', '🥁'], ['palma', '🌴'], ['martello', '🔨'], ['pinguino', '🐧'], ['aereo', '✈️'], ['regalo', '🎁']],
        [['cavallo', '🐎'], ['ananas', '🍍'], ['microfono', '🎤'], ['fungo', '🍄'], ['forbici', '✂️'], ['tartaruga', '🐢'], ['camion', '🚚'], ['pallone', '⚽']]
      ],
      [ // livello 3: dieci posti, solo parole
        ['tigre', 'pera', 'autobus', 'guanto', 'tromba', 'vulcano', 'scatola', 'lupo', 'trapano', 'gelato'],
        ['orso', 'uva', 'taxi', 'cappello', 'violino', 'montagna', 'valigia', 'volpe', 'pennello', 'frittata'],
        ['leone', 'ciliegia', 'nave', 'stivale', 'flauto', 'arcobaleno', 'secchio', 'papera', 'rastrello', 'risotto']
      ]
    ],
    usala: { titolo: 'Il tuo palazzo', testo: 'Scegli dove mettere le cose che ti servono oggi: nella casa del corso, o nelle stanze di casa tua.' }
  };

  // ---- Sistema fonetico. Tabella controllata sulla versione italiana (vedi FONTI)
  const SUONI = [
    { cifra: 0, lettere: 'S, Z', gancio: 'Zero comincia con la Z.', esempio: 'zoo' },
    { cifra: 1, lettere: 'T, D', gancio: 'La T ha una gamba sola, come l’1.', esempio: 'tè' },
    { cifra: 2, lettere: 'N', gancio: 'La n ha due gambe.', esempio: 'Noè' },
    { cifra: 3, lettere: 'M', gancio: 'La m ha tre gambe.', esempio: 'amo' },
    { cifra: 4, lettere: 'R', gancio: 'L’ultima consonante di «quattRo» è la R.', esempio: 're' },
    { cifra: 5, lettere: 'L', gancio: 'La mano aperta, cinque dita, fa una L.', esempio: 'ala' },
    { cifra: 6, lettere: 'C e G dolci (ciao, gelo)', gancio: 'Alle sei si prepara la cena, con la C dolce.', esempio: 'ciao' },
    { cifra: 7, lettere: 'C e G dure, K, Q (casa, gatto)', gancio: 'Il 7 somiglia a una K.', esempio: 'oca' },
    { cifra: 8, lettere: 'F, V', gancio: 'La f in corsivo ha due occhielli, come l’8.', esempio: 'ufo' },
    { cifra: 9, lettere: 'P, B', gancio: 'La P è un 9 visto allo specchio.', esempio: 'ape' }
  ];
  // una parola nostra per ogni numero da 00 a 99
  const PAROLE_NUMERI = ('sasso sedia suono seme siero sole saggio sacco sofà zappa ' +
    'tazza tetto tana timo toro tela doccia tacco tuffo tubo ' +
    'naso nido nonno nome nuora anello noce nuca neve nube ' +
    'muso moto mano mamma mare mela micio mucca muffa mappa ' +
    'riso ruota rana remo orario rullo roccia riga riva rapa ' +
    'lazo latte luna lama lira lillà luce lago lava lupo ' +
    'gesso gita cena gemma cero cielo cece giacca ciuffo cibo ' +
    'casa gatto cane gomma carro collo cacio cuoco caffè coppa ' +
    'vaso foto vino fumo faro filo faccia fuoco fava fibbia ' +
    'pizza botte pane puma pera palla pace buco baffo pipa').split(' ');
  const fonetico = {
    inizio: { titolo: 'Sistema fonetico: cos’è', cosa: 'Ogni cifra diventa un suono, e con i suoni fai una parola. Una parola si vede nella mente, un numero no.', quando: 'Numeri civici, autobus, anni, date.' },
    passo: { caso: 'Devi ricordare l’autobus 14.', mosse: [
      'Guardi la tabella: 1 è la T, 4 è la R.',
      'Ci metti le vocali che vuoi, tanto non contano. T e R possono diventare «toro».',
      'Immagini un toro che guida l’autobus.',
      'Alla fermata pensi al toro. T vale 1, R vale 4: è il 14.'] },
    sfida: { titolo: 'Dieci cifre, senza trucchi', testo: 'Guarda un numero di dieci cifre e prova a ricordarlo a modo tuo. Alla fine della lezione ci riprovi con la tecnica, su un altro numero.' },
    teoria: {
      titolo: 'I numeri diventano parole',
      esempio: { numero: '3495', pezzi: [['34', 'mare'], ['95', 'palla']], didascalia: '3495 è difficile. «Il mare lancia una palla» si vede subito.' },
      punti: [
        ['Ogni cifra ha i suoi suoni.', 'Contano solo le consonanti. Le vocali e la H non valgono niente.'],
        ['Conta il suono, non la scrittura.', 'Le doppie valgono una volta: «palla» è 95. «Gnomo» comincia con il 2, «aglio» ha il 5. «Sci» per noi vale 0: alcuni lo contano come 6, l’importante è non cambiare.'],
        ['Scegli parole che si vedono.', 'Un oggetto o un animale. Poi uniscili in una storia, come nel Link Method.']
      ],
      studi: [
        'Il sistema si usa da secoli. La tabella di questa lezione è quella usata in italiano.',
        'Non abbiamo ancora letto studi che dicano quanto aiuta. La percentuale qui sopra è solo una nostra opinione.',
        'Attenzione: all’inizio è lento. Serve pratica per ricordare la tabella senza guardarla.'
      ],
      fonti: ['fonWiki', 'fonMemovia'],
      domanda: {
        testo: 'Che numero nasconde la parola «latte»?',
        opzioni: [
          { testo: '511', perche: 'Le doppie valgono una volta sola: le due T sono un 1.' },
          { testo: '51', ok: true, perche: 'Giusto: L è 5, TT è 1. Le vocali non contano.' },
          { testo: '15', perche: 'Le cifre seguono l’ordine dei suoni: prima la L, poi la T.' }
        ]
      }
    },
    guidato: {
      leggi: [['nave', '28', ['28', '82', '18']], ['gatto', '71', ['61', '71', '711']], ['cena', '62', ['72', '62', '26']]],
      scrivi: [['34', 'mare'], ['92', 'pane'], ['15', 'tela']]
    },
    usala: { titolo: 'Un numero che vedi spesso', testo: 'Scegli un numero non segreto: un autobus, un numero civico, un anno. Trasformalo in una parola.' }
  };

  // ---- Richiamo attivo: parole di un'isola inventata
  const richiamo = {
    inizio: { titolo: 'Richiamo attivo: cos’è', cosa: 'Vuol dire farsi le domande da soli. Copri la risposta, provi a dirla e poi controlli. Rileggere sembra più comodo, però ricordi meno.', quando: 'Per studiare, per imparare parole straniere, per ricordare i nomi.' },
    passo: { caso: 'Devi ricordare che la capitale dell’Australia è Canberra.', mosse: [
      'Prendi un foglietto. Davanti scrivi «Capitale dell’Australia?» e dietro «Canberra».',
      'Fai altro per qualche minuto. Poi leggi solo la domanda e prova a rispondere.',
      'Giri il foglietto e controlli. Se hai sbagliato, lo rimetti nel mazzo e ci riprovi dopo.',
      'Domani rifai la domanda, sempre senza guardare prima la risposta.'] },
    sfida: { titolo: 'Dieci parole di un’isola', testo: 'Sull’isola inventata si parla una lingua nuova. Impara dieci parole rileggendole, poi ti interrogo.' },
    liste: [
      [['zuki', 'gatto'], ['pelma', 'pane'], ['tovo', 'mare'], ['rindo', 'chiave'], ['faleno', 'libro'], ['mupa', 'sole'], ['cresto', 'sedia'], ['lobu', 'latte'], ['vantu', 'porta'], ['nerpa', 'fiore']],
      [['dako', 'cane'], ['mirta', 'riso'], ['pofo', 'lago'], ['sulbo', 'penna'], ['gerano', 'tavolo'], ['tika', 'luna'], ['brunco', 'letto'], ['fema', 'miele'], ['zaldo', 'ponte'], ['olvi', 'nave']]
    ],
    teoria: {
      titolo: 'Interrògati invece di rileggere',
      punti: [
        ['Copri la risposta.', 'Con un foglio, con la mano, o chiudendo il libro.'],
        ['Prova a dirla.', 'Anche se fai fatica. Anzi, è proprio quella che ti fa ricordare.'],
        ['Controlla subito.', 'Se hai sbagliato, guarda la risposta giusta e riprova più tardi.']
      ],
      studi: [
        'In uno studio del 2006, dopo una settimana chi aveva studiato un testo e poi si era interrogato ne ricordava circa 61 su 100. Chi lo aveva solo riletto, circa 40.',
        'Nello stesso studio, dopo soli cinque minuti era andato meglio chi rileggeva. Il vantaggio di interrogarsi si vede dopo giorni.',
        'Una rassegna del 2013 su dieci tecniche di studio mette l’interrogarsi tra le più utili.'
      ],
      fonti: ['testing', 'dunlosky'],
      domanda: {
        testo: 'Domani hai una piccola presentazione. Che cosa conviene fare stasera?',
        opzioni: [
          { testo: 'Rileggere gli appunti tre volte.', perche: 'Ti sembra di saperli perché li riconosci, ma domani non avrai il foglio davanti.' },
          { testo: 'Chiudere gli appunti e ripetere a voce quello che ricordi, poi controllare.', ok: true, perche: 'Giusto: tiri fuori il ricordo, e scopri che cosa manca.' },
          { testo: 'Sottolineare le frasi importanti con tre colori.', perche: 'Guardare i colori non ti aiuta a ricordare. Chiudi e prova a ripetere.' }
        ]
      }
    },
    guidato: {
      frasi: [
        { testo: 'Devi ricordare: «La biblioteca chiude alle 19». Quale domanda ti allena meglio?', opzioni: [
          { testo: 'La biblioteca chiude alle 19, vero?', perche: 'La risposta è già dentro: non devi cercarla.' },
          { testo: 'A che ora chiude la biblioteca?', ok: true, perche: 'Sì: la risposta la devi tirare fuori tu.' },
          { testo: 'Esiste la biblioteca?', perche: 'Basta dire sì. La cosa da ricordare è l’orario.' }] },
        { testo: 'Devi ricordare: «Le chiavi di riserva sono nel cassetto blu». Quale domanda?', opzioni: [
          { testo: 'Dove sono le chiavi di riserva?', ok: true, perche: 'Sì: una domanda, una risposta da cercare.' },
          { testo: 'Le chiavi sono nel cassetto blu o no?', perche: 'Con sì o no puoi indovinare. Meglio chiedere «dove».' },
          { testo: 'Che colore è il blu?', perche: 'Non chiede la cosa importante.' }] }
      ],
      coppie: [['bimo', 'uovo'], ['sarpa', 'strada'], ['cuvo', 'treno'], ['lenda', 'finestra']]
    },
    gioco: [
      [[['pito', 'uva'], ['mabo', 're'], ['selco', 'mano'], ['durna', 'casa']], [['fiko', 'ape'], ['lumo', 'neve'], ['tarlu', 'bosco'], ['vipo', 'occhio']], [['goma', 'vela'], ['rulo', 'topo'], ['nabi', 'isola'], ['pesko', 'zaino']]],
      [
        [['aldu', 'pera'], ['brivo', 'campo'], ['cilo', 'fuoco'], ['dema', 'nido'], ['efo', 'piatto'], ['gulo', 'vento'], ['ibra', 'scala']],
        [['kuma', 'foglia'], ['lirpo', 'sale'], ['mondu', 'barca'], ['nefa', 'gallo'], ['orpi', 'muro'], ['puno', 'sapone'], ['ruga', 'collina']],
        [['sivo', 'fragola'], ['tulma', 'orso'], ['urgu', 'tetto'], ['vabo', 'acqua'], ['zimo', 'campana'], ['foltu', 'limone'], ['gimba', 'cuore']]
      ],
      [
        [['arko', 'volpe'], ['benu', 'farina'], ['cormi', 'stella'], ['dilfa', 'martello'], ['eruno', 'spiaggia'], ['fupo', 'cucchiaio'], ['galta', 'pioggia'], ['ilmo', 'scarpa'], ['lofra', 'castello'], ['meku', 'formica']],
        [['nilpo', 'tromba'], ['oska', 'burro'], ['palu', 'giardino'], ['quoro', 'coltello'], ['rembo', 'nuvola'], ['solbi', 'maiale'], ['trumi', 'valigia'], ['uvo', 'candela'], ['verko', 'fiume'], ['zimma', 'camicia']],
        [['ampu', 'tigre'], ['bolvo', 'insalata'], ['cunda', 'ombrello'], ['derpo', 'mulino'], ['fasdo', 'pecora'], ['grolo', 'bottiglia'], ['pilfo', 'cappello'], ['loppo', 'pesce'], ['mirzo', 'orologio'], ['sbaro', 'torre']]
      ]
    ],
    usala: { titolo: 'La tua domanda di oggi', testo: 'Scegli tre cose che vuoi ricordare e trasformale in domande.' }
  };

  // ---- Ripetizione dilazionata: chi porta che cosa alla festa
  const dilazionata = {
    inizio: { titolo: 'Ripetizione dilazionata: cos’è', cosa: 'Vuol dire ripassare poche volte, lasciando passare sempre più giorni tra una volta e l’altra.', quando: 'Le cose da ricordare per mesi, come una lingua, un esame o le regole della patente.' },
    passo: { caso: 'Lunedì impari cinque parole d’inglese.', mosse: [
      'Martedì, dopo un giorno, provi a dirle senza guardare.',
      'Venerdì, dopo altri tre giorni, ci riprovi.',
      'Il venerdì dopo passa una settimana intera, e le ripeti di nuovo.',
      'Se una la sbagli, la ripassi già il giorno dopo. Le altre vanno avanti.'] },
    sfida: { titolo: 'Dieci amici alla festa', testo: 'Ognuno porta una cosa. Vedi ogni coppia tre volte di fila, come quando si ripete tutto subito. Poi ti interrogo.' },
    liste: [
      [['Ada', 'pane'], ['Bruno', 'vino'], ['Carla', 'torta'], ['Dino', 'sedie'], ['Elsa', 'fiori'], ['Fabio', 'ghiaccio'], ['Gina', 'olive'], ['Ivo', 'piatti'], ['Lina', 'candele'], ['Marco', 'formaggio']],
      [['Nora', 'salame'], ['Oreste', 'acqua'], ['Pia', 'biscotti'], ['Rino', 'tovaglia'], ['Sara', 'musica'], ['Tito', 'bicchieri'], ['Ugo', 'frutta'], ['Vera', 'gelato'], ['Zeno', 'forchette'], ['Alma', 'riso']]
    ],
    teoria: {
      titolo: 'Poco, ma più volte',
      esempio: ['Oggi', 'dopo 1 giorno', 'dopo 3 giorni', 'dopo 7 giorni'],
      punti: [
        ['Non tutto in una sera.', 'Meglio poco per più giorni che tanto in una volta.'],
        ['Allunga le distanze.', 'Domani, poi tra qualche giorno, poi tra settimane. Il ripasso di questo corso fa proprio così.'],
        ['Se ti serve tra tanto tempo, lascia più giorni in mezzo.', 'Per un esame tra una settimana bastano distanze corte. Per ricordare mesi servono distanze lunghe.']
      ],
      studi: [
        'Una rassegna del 2006 ha raccolto 317 esperimenti: distribuire lo studio nel tempo conta, e la distanza migliore cresce se vuoi ricordare più a lungo.',
        'Una rassegna del 2013 su dieci tecniche di studio mette lo studio distribuito tra le più utili.',
        'Attenzione: non esiste un calendario perfetto. I giorni che proponiamo sono una scelta nostra.'
      ],
      fonti: ['cepeda', 'dunlosky'],
      domanda: {
        testo: 'Hai tre ore per imparare una cosa, e un mese di tempo. Che cosa scegli?',
        opzioni: [
          { testo: 'Tre ore di fila l’ultima sera.', perche: 'La mattina dopo qualcosa resta, ma si perde in fretta.' },
          { testo: 'Mezz’ora per sei volte, a giorni distanti.', ok: true, perche: 'Giusto: stesso tempo, ma distribuito.' },
          { testo: 'Tre ore di fila il primo giorno, e poi basta.', perche: 'Se non ci torni più, in un mese ne dimentichi una buona parte.' }
        ]
      }
    },
    guidato: {
      piani: [
        { testo: 'Vuoi ricordare un discorso per la festa di sabato. Oggi è lunedì.', opzioni: [
          { testo: 'Lo leggo dieci volte venerdì sera.', perche: 'Tutto insieme e all’ultimo. Distribuiscilo nella settimana.' },
          { testo: 'Lo ripasso lunedì, martedì, giovedì e venerdì.', ok: true, perche: 'Sì: poche volte, in giorni diversi.' },
          { testo: 'Lo leggo oggi e non ci torno più.', perche: 'Entro sabato ne avrai dimenticato una buona parte.' }] },
        { testo: 'Al ripasso del terzo giorno non ricordi una parte. Che cosa fai?', opzioni: [
          { testo: 'Lascio perdere quella parte.', perche: 'È proprio quella che devi ripassare.' },
          { testo: 'La riguardo e domani me la chiedo di nuovo.', ok: true, perche: 'Giusto: la distanza torna corta, poi cresce di nuovo.' },
          { testo: 'Aspetto un mese prima di riguardarla.', perche: 'Troppo tardi: ripartirai quasi da zero.' }] }
      ],
      giorni: [1, 3, 7, 16]
    },
    gioco: [
      [[['Anna', 'pizza'], ['Beppe', 'birra'], ['Cora', 'sale'], ['Delio', 'torta']], [['Emma', 'riso'], ['Franco', 'uva'], ['Greta', 'miele'], ['Iole', 'noci']], [['Livio', 'sedie'], ['Mara', 'fiori'], ['Nino', 'pane'], ['Olga', 'latte']]],
      [
        [['Piero', 'mele'], ['Rita', 'carte'], ['Sandro', 'corda'], ['Tina', 'sapone'], ['Ubaldo', 'sedie'], ['Vito', 'lampada'], ['Zita', 'tazze']],
        [['Aldo', 'pesce'], ['Bice', 'limoni'], ['Ciro', 'coperte'], ['Dora', 'cuscini'], ['Ennio', 'chitarra'], ['Flora', 'palloni'], ['Gianni', 'insalata']],
        [['Ines', 'cioccolato'], ['Lele', 'tavoli'], ['Milva', 'focaccia'], ['Nello', 'bandiere'], ['Orsola', 'fragole'], ['Pino', 'cucchiai'], ['Remo', 'candele']]
      ],
      [
        [['Ada', 'olio'], ['Berto', 'pentole'], ['Cleo', 'ciliegie'], ['Dario', 'birra'], ['Edda', 'tovaglioli'], ['Fosco', 'legna'], ['Gemma', 'crostata'], ['Ilio', 'ombrelli'], ['Lara', 'palloncini'], ['Mino', 'polpette']],
        [['Nella', 'aranciata'], ['Otello', 'panche'], ['Palma', 'lasagne'], ['Rocco', 'carbone'], ['Silvia', 'pesche'], ['Tullio', 'tamburo'], ['Ursula', 'merenda'], ['Valerio', 'coltelli'], ['Wanda', 'girasoli'], ['Zaira', 'sorbetto']],
        [['Amos', 'prosciutto'], ['Bruna', 'vassoi'], ['Cesare', 'anguria'], ['Delia', 'frittelle'], ['Elio', 'fisarmonica'], ['Fulvia', 'margherite'], ['Guido', 'ghiaccio'], ['Irma', 'castagne'], ['Luca', 'secchio'], ['Marta', 'pasticcini']]
      ]
    ],
    usala: { titolo: 'Il tuo calendario', testo: 'Pensa a una cosa da non dimenticare. Segna su un foglio o sul calendario i giorni in cui ripassarla.' }
  };

  // ---- Sistema dei pioli: dieci oggetti fissi, scelti per la forma del numero (disegni in corsi.js)
  const PIOLI = [
    ['candela', 'È dritta come un 1.'],
    ['cigno', 'Il collo disegna un 2.'],
    ['tridente', 'Ha tre punte.'],
    ['sedia', 'Ha quattro gambe.'],
    ['mano', 'Ha cinque dita.'],
    ['ciliegia', 'Con il gambo curvo sembra un 6.'],
    ['lampione', 'Il braccio e il palo fanno un 7.'],
    ['pupazzo di neve', 'Due palle una sull’altra: un 8.'],
    ['palloncino', 'Con il filo sembra un 9.'],
    ['piatto con forchetta', 'La forchetta è l’1, il piatto è lo 0.']
  ];
  const pioli = {
    inizio: { titolo: 'Sistema dei pioli: cos’è', cosa: 'I pioli sono dieci oggetti che impari una volta sola, uno per ogni numero. Sono come dei ganci: ci appendi le cose da ricordare con una scena buffa.', quando: 'Le liste numerate, quando vuoi sapere subito qual era la terza cosa.' },
    passo: { caso: 'Devi ricordare 1 latte e 2 giornale.', mosse: [
      'Il piolo dell’1 è la candela, perché è dritta. Immagini una candela che si scioglie dentro il latte.',
      'Il piolo del 2 è il cigno, per la forma del collo. Immagini un cigno che legge il giornale.',
      'Ti chiedono la numero 2. Pensi al cigno e vedi il giornale.'] },
    sfida: { titolo: 'Dieci cose numerate', testo: 'Ogni cosa ha un numero. Prova a ricordarle a modo tuo: poi ti chiedo i numeri in ordine sparso.' },
    liste: [
      ['tromba', 'ananas', 'martello', 'cavallo', 'ombrello', 'torta', 'razzo', 'gufo', 'valigia', 'sapone'],
      ['chitarra', 'anguria', 'trapano', 'maiale', 'cappello', 'gelato', 'treno', 'rana', 'scatola', 'spugna']
    ],
    teoria: {
      titolo: 'Dieci ganci sempre pronti',
      didascalia: 'Dieci oggetti fissi, uno per numero. Imparali una volta, poi appendici quello che vuoi.',
      punti: [
        ['Impara i pioli.', 'Ogni numero ha il suo oggetto, scelto per la forma. Non si cambia mai.'],
        ['Aggancia la cosa al piolo.', 'Una scena strana: la tromba che suona dentro la candela accesa.'],
        ['Chiedi un numero.', 'Pensi al piolo e vedi che cosa c’è attaccato. Senza ripetere tutta la lista.']
      ],
      studi: [
        'Il metodo è antico e usato nelle scuole di memoria. La nostra lista di dieci oggetti è una scelta nostra.',
        'Abbiamo fatto solo una ricerca breve. La voce di Wikipedia cita uno studio del 1986 con risultati a favore: non l’abbiamo letto.',
        'Quando saprai le 100 parole del sistema fonetico, avrai 100 pioli al posto di 10.'
      ],
      fonti: ['pioli'],
      domanda: {
        testo: 'Al numero 3 (tridente) devi agganciare «pane». Che cosa funziona meglio?',
        opzioni: [
          { testo: 'Il tridente infilza tre pagnotte che saltano e urlano.', ok: true, perche: 'Giusto: piolo e cosa fanno qualcosa insieme.' },
          { testo: 'Il pane è al numero 3.', perche: 'È solo una frase, non c’è niente da immaginare.' },
          { testo: 'Una pagnotta su un tavolo.', perche: 'Qui il tridente non c’è, quindi il 3 non ti fa pensare al pane.' }
        ]
      }
    },
    guidato: {
      scelte: [
        { n: 0, cosa: 'libro', opzioni: [
          { testo: 'La fiamma della candela scrive parole di fuoco sul libro, che strilla.', ok: true, perche: 'Sì: candela e libro fanno qualcosa insieme.' },
          { testo: 'Il libro è in biblioteca.', perche: 'La candela è sparita. La scena deve stare sul piolo.' },
          { testo: 'Ripeto: uno, libro. Uno, libro.', perche: 'Così stai solo ripetendo.' }] },
        { n: 1, cosa: 'bicicletta', opzioni: [
          { testo: 'C’è un cigno. C’è anche una bicicletta.', perche: 'Sono solo vicini. Falli agire.' },
          { testo: 'Il cigno pedala in bicicletta sull’acqua e fa la linguaccia.', ok: true, perche: 'Sì: strana, in movimento e legata al piolo.' },
          { testo: 'La candela pedala in bicicletta.', perche: 'La candela è il numero 1. Qui serve il cigno.' }] }
      ],
      cose: ['libro', 'bicicletta', 'gelato', 'fiume', 'cane'],
      idee: ['Il tridente infilza un gelato gigante che cola.', 'La sedia galleggia nel fiume con te sopra.', 'La mano accarezza un cane grande come un armadio.']
    },
    gioco: [
      [ // livello 1: cinque pioli, con le figure
        [['rana', '🐸'], ['torta', '🎂'], ['chiave', '🔑'], ['barca', '⛵'], ['ape', '🐝']],
        [['gufo', '🦉'], ['pizza', '🍕'], ['razzo', '🚀'], ['libro', '📖'], ['maiale', '🐖']]
      ],
      [ // livello 2: dieci pioli, con le figure
        [['delfino', '🐬'], ['fragola', '🍓'], ['robot', '🤖'], ['cactus', '🌵'], ['campana', '🔔'], ['coniglio', '🐇'], ['aereo', '✈️'], ['fungo', '🍄'], ['tamburo', '🥁'], ['palma', '🌴']],
        [['scimmia', '🐒'], ['limone', '🍋'], ['camion', '🚚'], ['regalo', '🎁'], ['martello', '🔨'], ['pinguino', '🐧'], ['polpo', '🐙'], ['carota', '🥕'], ['corona', '👑'], ['treno', '🚆']]
      ],
      [ // livello 3: dieci pioli, solo parole
        ['tigre', 'pera', 'autobus', 'guanto', 'tromba', 'vulcano', 'scatola', 'lupo', 'trapano', 'gelato'],
        ['orso', 'uva', 'taxi', 'cappello', 'violino', 'montagna', 'valigia', 'volpe', 'pennello', 'frittata']
      ]
    ],
    usala: { titolo: 'La tua lista sui pioli', testo: 'Pensa a cose da ricordare oggi, anche in ordine: commissioni, punti di un discorso, spesa.' }
  };

  // ---- Elaborazione: fatti veri, ognuno con il suo perché
  // [frase, domanda, risposte accettate separate da |, perché, perché sbagliato 1, perché sbagliato 2]
  const elaborazione = {
    inizio: { titolo: 'Elaborazione: cos’è', cosa: 'Vuol dire fermarsi e chiedersi perché una cosa è così. Se la sai spiegare con parole tue, la ricordi meglio.', quando: 'Per studiare e per ricordare le cose che leggi.' },
    passo: { caso: 'Leggi che in inverno i vetri di casa si appannano dalla parte di dentro.', mosse: [
      'Ti chiedi perché. L’aria di casa è umida, e quando tocca il vetro freddo l’umidità diventa goccioline.',
      'Lo leghi a una cosa che conosci: succede anche allo specchio del bagno dopo la doccia.',
      'Lo spieghi a voce, come se lo raccontassi a un amico.',
      'Controlli su un libro o su un sito serio di averlo detto giusto.'] },
    sfida: { titolo: 'Dieci fatti, senza trucchi', testo: 'Leggi dieci fatti veri e prova a ricordarli a modo tuo. Alla fine ti faccio una domanda per ognuno.' },
    liste: [
      [
        ['Il polpo ha tre cuori.', 'Quanti cuori ha il polpo?', 'tre|3', 'Due spingono il sangue nelle branchie, il terzo lo manda al resto del corpo.'],
        ['La giraffa ha sette ossa nel collo, come noi.', 'Quante ossa ha il collo della giraffa?', 'sette|7', 'Quasi tutti i mammiferi ne hanno sette: nella giraffa sono solo molto più lunghe.'],
        ['In alta montagna l’acqua bolle sotto i 100 gradi.', 'In alta montagna l’acqua bolle a una temperatura più alta o più bassa?', 'bassa|piu bassa|minore|inferiore', 'Lassù l’aria preme meno, e l’acqua diventa vapore già a una temperatura più bassa.'],
        ['La Torre Eiffel è un po’ più alta d’estate.', 'In quale stagione la Torre Eiffel è più alta?', 'estate', 'Il ferro con il caldo si allunga.'],
        ['Il sangue del polpo è blu.', 'Quale metallo rende blu il sangue del polpo?', 'rame', 'Porta l’ossigeno con una sostanza che contiene rame, non ferro.'],
        ['Il pianeta più caldo è Venere, non Mercurio.', 'Qual è il pianeta più caldo?', 'venere', 'Venere ha un’atmosfera spessa di anidride carbonica che trattiene il calore.'],
        ['Le gobbe del cammello sono piene di grasso.', 'Che cosa c’è nelle gobbe del cammello?', 'grasso|grassi', 'È una scorta di energia per quando il cibo manca. Non è acqua, come si dice spesso.'],
        ['I fenicotteri diventano rosa per quello che mangiano.', 'Da che cosa viene il rosa del fenicottero?', 'cibo|alimentazione|quello che mangia|dieta|da quello che mangia', 'Gamberetti e alghe contengono pigmenti che finiscono nelle piume.'],
        ['Diamante e grafite sono fatti dello stesso elemento.', 'Di quale elemento sono fatti diamante e grafite?', 'carbonio', 'Cambia solo il modo in cui gli atomi sono legati: per questo uno è durissimo e l’altra si sfalda.'],
        ['Un lago ghiaccia a partire dall’alto.', 'Il lago comincia a ghiacciare in alto o sul fondo?', 'alto|in alto|sopra|in cima|in superficie|superficie', 'L’acqua è più pesante a circa 4 gradi: quella va sul fondo, quella più fredda resta sopra.']
      ],
      [
        ['Gli astronauti in orbita diventano un po’ più alti.', 'In orbita la statura aumenta o diminuisce?', 'aumenta|cresce|si allunga|piu alta', 'Senza il peso, i dischi della schiena si distendono.'],
        ['Su Marte il tramonto appare blu.', 'Di che colore appare il tramonto su Marte?', 'blu|azzurro|bluastro', 'La polvere fine dell’aria di Marte lascia passare meglio la luce blu intorno al Sole.'],
        ['La mela tagliata diventa scura.', 'Quale gas dell’aria fa scurire la mela tagliata?', 'ossigeno', 'Il taglio rompe le cellule, e le loro sostanze reagiscono con l’ossigeno.'],
        ['L’impasto del pane si gonfia con il lievito.', 'Quale gas fa gonfiare l’impasto del pane?', 'anidride carbonica|co2|biossido di carbonio', 'Il lievito mangia gli zuccheri e libera anidride carbonica, che resta intrappolata.'],
        ['Le balene devono salire a respirare.', 'Con quali organi respira la balena?', 'polmoni|polmone|i polmoni', 'Sono mammiferi: non hanno branchie, hanno polmoni.'],
        ['Il suono corre più veloce nell’acqua che nell’aria.', 'Il suono è più veloce nell’aria o nell’acqua?', 'acqua|nell acqua', 'Nell’acqua le particelle si passano la spinta molto più in fretta.'],
        ['La Luna ci mostra sempre la stessa faccia.', 'Quante volte la Luna gira su sé stessa mentre fa un giro intorno alla Terra?', 'una|1|una volta|una sola|uno', 'Ruota su sé stessa nello stesso tempo in cui gira intorno a noi.'],
        ['Il latte lasciato fuori diventa acido.', 'Come si chiama lo zucchero del latte?', 'lattosio', 'I batteri trasformano il lattosio in acido lattico.'],
        ['Il sudore rinfresca la pelle.', 'Che cosa deve fare il sudore per rinfrescarti?', 'evaporare|evapora|asciugarsi|asciugare', 'Per diventare vapore prende calore dalla pelle.'],
        ['Il chicco di mais scoppia e diventa popcorn.', 'Che cosa, dentro il chicco, diventa vapore e lo fa scoppiare?', 'acqua|l acqua', 'L’acqua scaldata diventa vapore, preme sulla buccia dura e la rompe.']
      ]
    ],
    // per i livelli 1 e 2: con due perché sbagliati per il livello 1
    pratica: [
      ['Sul Mar Morto si galleggia facilmente.', 'Che cosa c’è in grande quantità nel Mar Morto?', 'sale|sali', 'L’acqua è molto salata, quindi più densa, e ti spinge di più in su.', 'Perché l’acqua è molto calda.', 'Perché è poco profondo.'],
      ['Il manico di legno di un mestolo non scotta subito.', 'Di che materiale è il manico che scotta poco?', 'legno', 'Il legno trasmette poco il calore.', 'Il legno produce freddo.', 'Il legno è più pesante del metallo.'],
      ['I cactus hanno spine al posto delle foglie.', 'Che cosa hanno i cactus al posto delle foglie?', 'spine|le spine', 'Con meno superficie la pianta perde meno acqua.', 'Le spine servono a bere la luce della Luna.', 'Le foglie farebbero troppa ombra alle radici.'],
      ['I pipistrelli cacciano anche al buio completo.', 'Che cosa mandano i pipistrelli per orientarsi?', 'ultrasuoni|suoni|ultrasuono', 'Mandano suoni molto acuti e ascoltano l’eco.', 'Fanno luce con gli occhi.', 'Ricordano a memoria ogni insetto.'],
      ['Le stelle sembrano tremolare.', 'Che cosa, intorno alla Terra, fa tremolare le stelle?', 'atmosfera|aria|l atmosfera|l aria', 'La loro luce attraversa strati d’aria che si muovono e la piegano un po’.', 'Le stelle si accendono e spengono ogni secondo.', 'La Luna le copre a intervalli.'],
      ['Il mare profondo appare blu.', 'Quale colore della luce l’acqua assorbe di più, il rosso o il blu?', 'rosso|il rosso', 'L’acqua assorbe prima il rosso: resta soprattutto il blu.', 'Il sale è blu.', 'I pesci colorano l’acqua.'],
      ['Il ferro lasciato sotto la pioggia arrugginisce.', 'Insieme all’ossigeno, che cosa serve perché il ferro arrugginisca?', 'acqua|l acqua|umidita', 'Ferro, ossigeno e acqua reagiscono e formano la ruggine.', 'Il ferro invecchia anche nel vuoto.', 'La pioggia consuma il colore.'],
      ['Le foglie sono quasi sempre verdi.', 'Come si chiama la sostanza verde delle foglie?', 'clorofilla', 'La clorofilla usa soprattutto luce rossa e blu, e rimanda il verde.', 'Le foglie bevono acqua verde.', 'Il verde tiene lontano il sole.'],
      ['Con le mani unte l’acqua da sola non basta: serve il sapone.', 'Che cosa serve, con l’acqua, per togliere l’unto?', 'sapone|detersivo', 'Una parte delle sue molecole si lega al grasso e l’altra all’acqua.', 'Il sapone scalda l’acqua.', 'Il sapone trasforma il grasso in aria.'],
      ['Sui ponti ci sono piccole fessure tra un pezzo e l’altro.', 'Con il caldo i materiali del ponte si allungano o si accorciano?', 'allungano|si allungano|dilatano|si dilatano|allunga', 'Lasciano spazio ai materiali che con il caldo si allungano.', 'Servono a far passare l’aria alle auto.', 'Servono a contare i metri.']
    ],
    teoria: {
      titolo: 'Chiediti perché',
      didascalia: '«La Torre Eiffel d’estate è più alta.» Perché? Il ferro con il caldo si allunga. Se sai il perché, te lo ricordi meglio.',
      punti: [
        ['Fermati sul fatto.', 'Dopo averlo letto, chiediti: perché è così? Che cosa conosco di simile?'],
        ['Spiegalo con parole tue.', 'Come a un amico. Bastano poche parole, senza copiare la frase.'],
        ['Controlla.', 'Cerca la risposta su un libro o su un sito serio. Se la tua spiegazione è sbagliata te la ricordi bene lo stesso, quindi va corretta.']
      ],
      studi: [
        'Una rassegna del 2013 ha confrontato dieci tecniche di studio: chiedersi il perché e spiegarsi le cose risultano di utilità media.',
        'La stessa rassegna dice che servono più prove a scuola e con materiali diversi.',
        'Attenzione: funziona meglio se sai già qualcosa dell’argomento. Qui il programma non legge la tua spiegazione: la controlli tu.'
      ],
      fonti: ['dunlosky'],
      domanda: {
        testo: 'Leggi: «La mela tagliata diventa scura». Qual è il modo migliore per ricordarselo?',
        opzioni: [
          { testo: 'Rileggere la frase cinque volte.', perche: 'Se ripeti e basta, non lo colleghi a niente.' },
          { testo: 'Chiedermi perché, rispondere con parole mie e controllare.', ok: true, perche: 'Giusto: se sai il perché, il fatto lo ricordi più facilmente.' },
          { testo: 'Copiarla in bella calligrafia.', perche: 'Si può copiare senza pensare.' }
        ]
      }
    },
    usala: { titolo: 'Un tuo perché', testo: 'Pensa a una cosa che hai letto o sentito di recente. Scrivila come domanda «Perché…?» e rispondi in poche parole, dopo aver controllato.' }
  };

  // ---- Pratica alternata: riconoscere quale calcolo serve. {a} e {b} sono numeri scelti a caso
  const alternata = {
    inizio: { titolo: 'Pratica alternata: cos’è', cosa: 'Vuol dire mescolare esercizi diversi, invece di farne tanti uguali di fila. Così ogni volta devi capire quale regola serve.', quando: 'Matematica, grammatica, musica, sport.' },
    passo: { caso: 'Devi ripassare il presente, il passato e il futuro dei verbi inglesi.', mosse: [
      'Fai un paio di frasi per ogni tempo, giusto per capire come funziona.',
      'Poi le mescoli: una al passato, una al futuro, una al presente, un’altra al passato.',
      'Prima di scrivere ti chiedi: quando succede questa cosa?',
      'Se sbagli tempo riguardi solo quella regola, poi continui a mescolare.'] },
    sfida: { titolo: 'Dieci problemi mescolati', testo: 'Non devi fare i conti: devi solo dire quale calcolo serve.' },
    regole: [
      { nome: 'Perimetro', uso: 'la lunghezza del bordo, tutto intorno', forma: '(a + b) × 2' },
      { nome: 'Area', uso: 'quanta superficie c’è dentro', forma: 'a × b' },
      { nome: 'Percentuale', uso: 'una parte su 100', forma: 'a × b ÷ 100' },
      { nome: 'Media', uso: 'il valore di mezzo tra due', forma: '(a + b) ÷ 2' }
    ],
    problemi: [
      [ // perimetro
        'Un orto è lungo {a} metri e largo {b}. Quanta rete serve per recintarlo?',
        'Una cornice va messa intorno a un quadro di {a} per {b} centimetri. Quanto legno serve?',
        'Fai un giro completo di un campo di {a} per {b} metri. Quanta strada fai?',
        'Vuoi cucire un nastro sul bordo di una tovaglia di {a} per {b} decimetri. Quanto nastro?',
        'Una stanza è {a} per {b} metri. Quanto battiscopa serve lungo i muri, porte comprese?'
      ],
      [ // area
        'Un pavimento è lungo {a} metri e largo {b}. Quanti metri quadrati di piastrelle servono?',
        'Un muro è {a} per {b} metri. Quanta superficie devi pitturare?',
        'Una tovaglia deve coprire un piano di {a} per {b} decimetri. Quanta stoffa copre il piano?',
        'Un prato di {a} per {b} metri va seminato tutto. Su quanta superficie spargi i semi?',
        'Un foglio è {a} per {b} centimetri. Quanti quadretti da un centimetro ci stanno?'
      ],
      [ // percentuale: a è lo sconto o la parte, b il totale
        'Una maglia costa {b} euro. Lo sconto è di {a} euro ogni 100. Quanto risparmi?',
        'In una scuola di {b} alunni, {a} su 100 vanno a piedi. Quanti vanno a piedi?',
        'Su un conto di {b} euro lasci una mancia di {a} euro ogni 100. Quanto lasci?',
        'Un pacco da {b} grammi contiene {a} grammi di zucchero ogni 100. Quanto zucchero c’è?',
        'Di {b} posti, ne sono occupati {a} ogni 100. Quanti sono occupati?'
      ],
      [ // media
        'Hai preso {a} e {b} in due verifiche. Quale voto sta a metà?',
        'Ieri hai camminato {a} chilometri, oggi {b}. Quanti al giorno, in media?',
        'Due sacchi pesano {a} e {b} chili. Quanto peserebbero se fossero uguali, con lo stesso totale?',
        'La mattina c’erano {a} gradi, il pomeriggio {b}. Qual è la temperatura di mezzo?',
        'Due amici hanno {a} e {b} figurine. Se le dividono in parti uguali, quante a testa?'
      ]
    ],
    teoria: {
      titolo: 'Mescola gli esercizi',
      punti: [
        ['Prima capisci ogni regola.', 'Qualche esercizio uguale di fila serve per cominciare.'],
        ['Poi mescola.', 'Ogni volta devi chiederti: quale regola serve qui? Se fai tanti esercizi uguali di fila, questa domanda non te la fai mai.'],
        ['Se fai fatica è normale.', 'Mescolando sbagli di più durante l’esercizio. Non vuol dire che impari di meno.']
      ],
      studi: [
        'Una rassegna del 2013 ha confrontato dieci tecniche di studio: la pratica alternata risulta di utilità media.',
        'La stessa rassegna dice che le ricerche erano ancora agli inizi e che non va bene per tutte le materie.',
        'Attenzione: aiuta soprattutto quando gli argomenti si possono confondere tra loro, come regole simili.'
      ],
      fonti: ['dunlosky'],
      domanda: {
        testo: 'Devi ripassare perimetro, area e percentuale. Che cosa scegli, dopo averli capiti?',
        opzioni: [
          { testo: 'Venti perimetri, poi venti aree, poi venti percentuali.', perche: 'Così sai già quale regola usare, senza pensarci.' },
          { testo: 'Gli stessi esercizi mescolati, uno di un tipo e uno di un altro.', ok: true, perche: 'Giusto: ogni volta devi riconoscere il tipo.' },
          { testo: 'Solo il tipo che ti riesce meglio.', perche: 'Non alleni quello che non sai.' }
        ]
      }
    },
    guidato: {
      scelte: [
        { testo: 'Devi mettere una siepe intorno al giardino. Che cosa ti serve?', opzioni: [
          { testo: 'Il perimetro', ok: true, perche: 'Sì: la siepe segue il bordo.' },
          { testo: 'L’area', perche: 'L’area riempie l’interno. La siepe sta solo sul bordo.' },
          { testo: 'La media', perche: 'La media serve tra due valori, non per un bordo.' }] },
        { testo: 'Devi stendere il prato finto in tutto il giardino. Che cosa ti serve?', opzioni: [
          { testo: 'Il perimetro', perche: 'Il prato copre tutto l’interno, non solo il bordo.' },
          { testo: 'L’area', ok: true, perche: 'Sì: devi coprire una superficie.' },
          { testo: 'La percentuale', perche: 'Non c’è nessuna parte su 100.' }] },
        { testo: 'La parola «metri» compare in tutti e due i problemi di prima. Che cosa ti fa scegliere?', opzioni: [
          { testo: 'Se la cosa sta sul bordo o copre l’interno', ok: true, perche: 'Giusto: guarda che cosa chiede, non le parole che si ripetono.' },
          { testo: 'Il numero più grande', perche: 'I numeri non dicono quale regola serve.' },
          { testo: 'La regola usata nell’esercizio prima', perche: 'Va bene solo se gli esercizi sono tutti uguali di fila. Se sono mescolati ti fa sbagliare.' }] }
      ]
    },
    usala: { titolo: 'Mescola il tuo studio', testo: 'La prossima volta che ripassi, alterna due o tre cose che si somigliano.',
      idee: ['In una lingua: passato, presente e futuro nelle stesse frasi', 'In cucina: pesi, volumi e tempi', 'Nello sport: tre gesti diversi a giro, non cento volte lo stesso'] }
  };

  // ---- Acronimi e frasi
  const acronimi = {
    inizio: { titolo: 'Acronimi e frasi: cos’è', cosa: 'Prendi la prima lettera di ogni cosa da ricordare e ci fai una parola, oppure una frase.', quando: 'Le liste corte che conosci già, ma di cui dimentichi sempre un pezzo.' },
    passo: { caso: 'Devi comprare riso, sale, tonno e miele.', mosse: [
      'Le iniziali sono R, S, T, M. Una parola non viene.',
      'Allora fai una frase con le stesse iniziali: «Rita Suona Troppa Musica».',
      'Al supermercato dici la frase. Rita è il riso, Suona è il sale, Troppa è il tonno, Musica è il miele.'] },
    sfida: { titolo: 'Dieci cose, senza trucchi', testo: 'Leggi dieci cose in ordine e prova a ricordarle a modo tuo. Alla fine ci riprovi con la tecnica.' },
    liste: [
      ['forbici', 'spago', 'colla', 'nastro', 'busta', 'pomodori', 'basilico', 'pasta', 'formaggio', 'vino'],
      ['asciugamano', 'spazzola', 'pettine', 'crema', 'rasoio', 'giornale', 'francobolli', 'medicine', 'pile', 'lampadina']
    ],
    teoria: {
      titolo: 'Le iniziali fanno una parola',
      didascalia: 'Latte, Uova, Pane, Olio: le iniziali fanno LUPO.',
      punti: [
        ['Prendi le iniziali.', 'Se formano una parola, sei a posto. Se puoi cambiare l’ordine, cercane uno che aiuta.'],
        ['Oppure fai una frase.', 'Ogni parola della frase comincia con la lettera giusta, nello stesso ordine.'],
        ['Ripassa parola e lista insieme.', 'La lettera ti aiuta solo se la cosa la conosci già.']
      ],
      studi: [
        'Abbiamo fatto solo una ricerca breve. Le prove sono poche e non tutte uguali.',
        'In un esperimento del 2019 con un compito a otto passi, chi aveva la sigla ha imparato la sequenza più in fretta. Sugli errori, però, non c’è stata una differenza chiara.',
        'Attenzione: ricordare la sigla non vuol dire aver capito le cose.'
      ],
      fonti: ['radovic'],
      domanda: {
        testo: 'La lista è: chiavi, ombrello, scarpe. Quale frase va bene?',
        opzioni: [
          { testo: 'Carlo Ora Salta.', ok: true, perche: 'Giusto: C, O, S, nello stesso ordine.' },
          { testo: 'Oggi Salta Carlo.', perche: 'Le lettere ci sono, ma in un altro ordine.' },
          { testo: 'La chiave apre la porta.', perche: 'Le iniziali non sono C, O, S.' }
        ]
      }
    },
    guidato: {
      parola: { lista: ['biglietto', 'ombrello', 'chiavi', 'cappello', 'acqua'], sigla: 'BOCCA' },
      frase: { lista: ['burro', 'latte', 'patate', 'cipolle'], idea: 'Bruno Legge Per Carla' }
    },
    // ogni gruppo: cose e una frase di esempio con le stesse iniziali
    gioco: [
      [
        [[['latte', 'uova', 'pane', 'olio'], 'Lupo']],
        [[['mele', 'aglio', 'riso', 'erbe'], 'Mare']],
        [[['carta', 'acqua', 'sapone', 'aceto'], 'Casa']]
      ],
      [
        [[['pane', 'olio', 'miele', 'arance', 'noci', 'tonno'], 'Poi Oggi Mangio A Napoli, Tranquillo']],
        [[['farina', 'uova', 'biscotti', 'sale', 'latte', 'carote'], 'Fuori Un Bambino Salta La Corda']],
        [[['sapone', 'chiavi', 'ombrello', 'libro', 'torcia', 'acqua'], 'Sono Contento: Oggi La Torta Arriva']]
      ],
      [
        [[['penna', 'agenda', 'chiavi', 'occhiali', 'telefono'], 'Papà Arriva Con Otto Torte'], [['banana', 'riso', 'uva', 'miele', 'sedano'], 'Buongiorno Rosa, Usciamo Ma Subito']],
        [[['tovaglia', 'forchette', 'bicchieri', 'piatti', 'candele'], 'Tre Fate Ballano Per Casa'], [['pennello', 'vernice', 'scala', 'martello', 'chiodi'], 'Poi Vado Solo Ma Contento']],
        [[['limoni', 'noci', 'carote', 'pere', 'zucchine'], 'La Nonna Cucina Per Zio'], [['calzini', 'maglione', 'sciarpa', 'guanti', 'berretto'], 'Carlo Mangia Sempre Gelato Buono']]
      ]
    ],
    usala: { titolo: 'La tua sigla', testo: 'Scegli una lista vera e breve: cose da fare, da portare, punti di un discorso.' }
  };

  // ---- Prova finale: dodici parole degli stessi tipi della prova iniziale, nello stesso ordine
  const FINALE = [
    ['anello', 'pesca', 'nave', 'guanto', 'torcia', 'coniglio', 'ventaglio', 'riso', 'pinza', 'stella', 'sandalo', 'flauto'],
    ['bottone', 'banana', 'tram', 'cintura', 'lanterna', 'cavallo', 'borsa', 'burro', 'sega', 'nuvola', 'ciabatta', 'tromba'],
    ['spilla', 'pera', 'barca', 'sciarpa', 'faro', 'pecora', 'zaino', 'miele', 'cacciavite', 'cometa', 'scarpone', 'violino']
  ];

  // Carte del ripasso. Si aggiungono quando la lezione è finita.
  const CARTE = {
    'link-immagine': { tecnica: 'link', tipo: 'scelta', domanda: 'Link Method: come deve essere la scena che unisce due parole?', opzioni: [
      { testo: 'Normale e tranquilla', perche: 'Le scene normali si confondono tra loro. Meglio strana e con un’azione.' },
      { testo: 'Strana, con le due cose che fanno qualcosa insieme', ok: true, perche: 'Giusto: azione e stranezza tengono unito l’anello.' },
      { testo: 'Con tutte le parole della lista insieme', perche: 'Troppa roba. Si uniscono due parole alla volta.' }] },
    'link-storia': { tecnica: 'link', tipo: 'lista', parole: ['bicicletta', 'orologio', 'albero', 'telefono', 'corona'], domanda: 'La storia comincia con il pesce. Quali sono le altre cinque parole?', aiuto: 'Il pesce pedala. Le ruote suonano. Qualcosa cresce, squilla e comanda.' },
    'link-rotto': { tecnica: 'link', tipo: 'scelta', domanda: 'Arrivi a «valigia» e poi non ricordi più niente. Che cosa conviene fare?', opzioni: [
      { testo: 'Rifare quella scena, più strana di prima', ok: true, perche: 'Giusto: si è rotto un solo anello, ripari solo quello.' },
      { testo: 'Ripetere tutta la lista venti volte', perche: 'Fai tanta fatica e l’anello resta rotto. Cambia la scena.' },
      { testo: 'Togliere «valigia» dalla lista', perche: 'La parola va bene. Cambia la scena, che era troppo normale.' }] },
    'link-mia': { tecnica: 'link', tipo: 'mia', domanda: 'La tua lista: che cosa c’era?' },
    'chunking-perche': { tecnica: 'chunking', tipo: 'scelta', domanda: 'Chunking: quando un blocco aiuta di più?', opzioni: [
      { testo: 'Quando è il più lungo possibile', perche: 'Un blocco lungo torna a essere difficile. Meglio 2, 3 o 4 cifre.' },
      { testo: 'Quando è corto e mi ricorda qualcosa che so già', ok: true, perche: 'Giusto: quello che conosci già si ricorda meglio.' },
      { testo: 'Quando contiene una cifra sola', perche: 'Così non hai raggruppato niente.' }] },
    'chunking-numero': { tecnica: 'chunking', tipo: 'numero', blocchi: ['1861', '1946', '1492'], domanda: 'Scrivi il numero di dodici cifre della lezione. Erano tre date.', numero: '186119461492', aiuto: 'Unità d’Italia, scelta della Repubblica, Colombo in America.' },
    'chunking-spesa': { tecnica: 'chunking', tipo: 'scelta', domanda: 'Hai dodici cose da comprare. Come usi il chunking?', opzioni: [
      { testo: 'Le metto in ordine alfabetico', perche: 'Restano dodici cose separate. Prova a raggrupparle per tipo.' },
      { testo: 'Le divido in tre o quattro gruppi, per reparto', ok: true, perche: 'Giusto: ricordi pochi gruppi, e ogni gruppo ti riporta le sue cose.' },
      { testo: 'Ne tolgo otto', perche: 'Più facile, ma la spesa resta a metà.' }] },
    'palazzo-scena': { tecnica: 'palazzo', tipo: 'scelta', domanda: 'Palazzo della memoria: in che ordine si visitano i posti?', opzioni: [
      { testo: 'Ogni volta in un ordine diverso', perche: 'Così rischi di saltare un posto. Il giro non si cambia.' },
      { testo: 'Sempre nello stesso ordine', ok: true, perche: 'Giusto: il giro fisso ti porta da una cosa all’altra.' },
      { testo: 'Solo nei posti più belli', perche: 'Tutti i posti del giro contano, nello stesso ordine.' }] },
    'palazzo-giro': { tecnica: 'palazzo', tipo: 'lista', parole: ['mucca', 'chitarra', 'anguria', 'pallone', 'gallo'], domanda: 'Rifai il giro: porta, attaccapanni, divano, televisore, tavolo. Che cosa avevi lasciato?', aiuto: 'Uno muggisce, uno suona, uno esplode, uno rompe lo schermo, uno canta.' },
    'palazzo-riuso': { tecnica: 'palazzo', tipo: 'scelta', domanda: 'In un posto del palazzo c’è ancora la cosa di ieri e devi metterne una nuova. Che cosa fai?', opzioni: [
      { testo: 'Faccio una scena nuova e più forte, o uso un altro giro', ok: true, perche: 'Giusto: scene nuove e vivaci, o un secondo percorso.' },
      { testo: 'Butto via il palazzo per sempre', perche: 'Non serve: il palazzo si riusa.' },
      { testo: 'Metto venti cose tutte sulla porta', perche: 'Si confondono. Una cosa per posto.' }] },
    'palazzo-mia': { tecnica: 'palazzo', tipo: 'mia', domanda: 'La tua lista nel palazzo: che cosa c’era?' },
    'fonetico-tre': { tecnica: 'fonetico', tipo: 'scelta', domanda: 'Sistema fonetico: quale suono vale 3?', opzioni: [
      { testo: 'M', ok: true, perche: 'Giusto: la m ha tre gambe.' },
      { testo: 'N', perche: 'La N vale 2: ha due gambe.' },
      { testo: 'R', perche: 'La R vale 4.' }] },
    'fonetico-leggi': { tecnica: 'fonetico', tipo: 'numero', numero: '52', domanda: 'Che numero nasconde la parola «luna»?' },
    'fonetico-parola': { tecnica: 'fonetico', tipo: 'parola', numero: '94', domanda: 'Scrivi una parola per il numero 94.', aiuto: 'Prima il suono P o B, poi la R. È un frutto, per esempio.' },
    'fonetico-vocali': { tecnica: 'fonetico', tipo: 'scelta', domanda: 'Nel sistema fonetico, quanto valgono le vocali?', opzioni: [
      { testo: 'Niente', ok: true, perche: 'Giusto: servono solo a formare le parole.' },
      { testo: 'Uno ciascuna', perche: 'Le vocali non contano: contano le consonanti.' },
      { testo: 'Zero, cioè la cifra 0', perche: 'Lo 0 è il suono S o Z. Le vocali non valgono nessuna cifra.' }] },
    'richiamo-come': { tecnica: 'richiamo', tipo: 'scelta', domanda: 'Richiamo attivo: che cosa vuol dire?', opzioni: [
      { testo: 'Rileggere molte volte', perche: 'Rileggendo riconosci le cose, ma senza il foglio non ti vengono in mente.' },
      { testo: 'Provare a ricordare prima di guardare la risposta', ok: true, perche: 'Giusto: tiri fuori il ricordo con la tua testa.' },
      { testo: 'Farsi leggere il testo da qualcuno', perche: 'Ascolti soltanto. Prova tu a dire la risposta.' }] },
    'richiamo-isola': { tecnica: 'richiamo', tipo: 'lista', parole: ['uovo', 'strada', 'treno', 'finestra'], domanda: 'Lingua dell’isola: che cosa vogliono dire bimo, sarpa, cuvo e lenda?', aiuto: 'Si mangia; ci si cammina; va sui binari; ci si affaccia.' },
    'richiamo-errore': { tecnica: 'richiamo', tipo: 'scelta', domanda: 'Ti interroghi e sbagli. Che cosa significa?', opzioni: [
      { testo: 'Che il metodo non funziona per me', perche: 'Sbagliare è normale e ti dice dove lavorare.' },
      { testo: 'Che adesso so che cosa ripassare', ok: true, perche: 'Giusto: controlla la risposta e riprova più tardi.' },
      { testo: 'Che conviene solo rileggere', perche: 'Se rileggi e basta non ti accorgi di cosa ti manca. Controlla, poi rifatti la domanda.' }] },
    'richiamo-mie': { tecnica: 'richiamo', tipo: 'coppie', domanda: 'Le tue domande' },
    'dilazionata-quando': { tecnica: 'dilazionata', tipo: 'scelta', domanda: 'Ripetizione dilazionata: come si mettono i ripassi?', opzioni: [
      { testo: 'Tutti lo stesso giorno', perche: 'Così è tutto insieme: si dimentica in fretta.' },
      { testo: 'In giorni diversi, sempre più distanti', ok: true, perche: 'Giusto: domani, poi tra qualche giorno, poi tra settimane.' },
      { testo: 'Solo quando hai già dimenticato tutto', perche: 'Meglio tornarci prima, quando un po’ ricordi ancora.' }] },
    'dilazionata-sbaglio': { tecnica: 'dilazionata', tipo: 'scelta', domanda: 'Al ripasso non ricordi una cosa. Quando la rivedi?', opzioni: [
      { testo: 'Presto, per esempio domani', ok: true, perche: 'Giusto: la distanza torna corta.' },
      { testo: 'Tra due mesi', perche: 'È troppo tardi, se già adesso non te la ricordi.' },
      { testo: 'Mai', perche: 'Allora va persa. Rivedila presto.' }] },
    'dilazionata-meta': { tecnica: 'dilazionata', tipo: 'scelta', domanda: 'Vuoi ricordare una cosa per un anno. I ripassi saranno…', opzioni: [
      { testo: 'Più distanti che per un esame tra una settimana', ok: true, perche: 'Giusto: se ti serve a lungo, i ripassi sono più distanti.' },
      { testo: 'Tutti nella prima settimana', perche: 'Poi per mesi non la rivedi, e la dimentichi.' },
      { testo: 'Uno solo, alla fine dell’anno', perche: 'Arriva troppo tardi.' }] },
    'dilazionata-mie': { tecnica: 'dilazionata', tipo: 'coppie', domanda: 'Le tue domande da non dimenticare' },
    'pioli-forma': { tecnica: 'pioli', tipo: 'scelta', domanda: 'Pioli: quale oggetto è il numero 7?', opzioni: [
      { testo: 'Il lampione', ok: true, perche: 'Giusto: il braccio e il palo fanno un 7.' },
      { testo: 'Il palloncino', perche: 'Il palloncino è il 9.' },
      { testo: 'La ciliegia', perche: 'La ciliegia è il 6.' }] },
    'pioli-cinque': { tecnica: 'pioli', tipo: 'lista', parole: ['candela', 'cigno', 'tridente', 'sedia', 'mano'], domanda: 'Quali sono i pioli dei numeri da 1 a 5?', aiuto: 'Uno fa luce, uno nuota, uno ha punte, uno ha gambe, uno ha dita.' },
    'pioli-cento': { tecnica: 'pioli', tipo: 'scelta', domanda: 'Come si passa da 10 pioli a 100?', opzioni: [
      { testo: 'Con le 100 parole del sistema fonetico', ok: true, perche: 'Giusto: ogni numero ha già la sua parola.' },
      { testo: 'Ripetendo dieci volte gli stessi dieci', perche: 'Si confonderebbero: serve un oggetto diverso per ogni numero.' },
      { testo: 'Non si può', perche: 'Si può: basta una lista fissa di 100 parole.' }] },
    'pioli-mia': { tecnica: 'pioli', tipo: 'mia', domanda: 'La tua lista sui pioli: che cosa c’era?' },
    'elaborazione-come': { tecnica: 'elaborazione', tipo: 'scelta', domanda: 'Elaborazione: che cosa fai dopo aver letto un fatto?', opzioni: [
      { testo: 'Lo rileggo finché mi stanco', perche: 'Rileggere non lo collega a niente.' },
      { testo: 'Mi chiedo perché e lo spiego con parole mie', ok: true, perche: 'Giusto: se sai il perché, il fatto lo ricordi più facilmente.' },
      { testo: 'Lo sottolineo', perche: 'Sottolineare da solo non fa pensare.' }] },
    'elaborazione-controllo': { tecnica: 'elaborazione', tipo: 'scelta', domanda: 'Ti è venuto in mente un «perché». Che cosa fai?', opzioni: [
      { testo: 'Lo controllo su un libro o su un sito serio', ok: true, perche: 'Giusto: una spiegazione sbagliata si ricorda bene lo stesso.' },
      { testo: 'Lo tengo così: l’ho pensato io', perche: 'Potrebbe essere sbagliato. Meglio controllare.' },
      { testo: 'Lo dimentico e rileggo il fatto', perche: 'La spiegazione aiuta, se è giusta.' }] },
    'elaborazione-mie': { tecnica: 'elaborazione', tipo: 'coppie', domanda: 'I tuoi «perché»' },
    'alternata-come': { tecnica: 'alternata', tipo: 'scelta', domanda: 'Pratica alternata: come metti gli esercizi?', opzioni: [
      { testo: 'Mescolati, dopo aver capito ogni tipo', ok: true, perche: 'Giusto: ogni volta devi scegliere la regola.' },
      { testo: 'Tutti uguali di fila, sempre', perche: 'Così non ti alleni a riconoscere il tipo.' },
      { testo: 'A caso, senza aver visto le regole', perche: 'Prima serve capire ogni regola.' }] },
    'alternata-bordo': { tecnica: 'alternata', tipo: 'scelta', domanda: 'Quanta rete serve per chiudere un campo di 6 per 4 metri?', opzioni: [
      { testo: '(6 + 4) × 2', ok: true, perche: 'Giusto: è il bordo, cioè il perimetro.' },
      { testo: '6 × 4', perche: 'Quella è l’area: la superficie dentro.' },
      { testo: '(6 + 4) ÷ 2', perche: 'Quella è la media.' }] },
    'alternata-errori': { tecnica: 'alternata', tipo: 'scelta', domanda: 'Mescolando gli esercizi sbagli un po’ di più. Che cosa vuol dire?', opzioni: [
      { testo: 'È normale: la scelta della regola costa fatica', ok: true, perche: 'Giusto: controlla e continua.' },
      { testo: 'Che conviene fare solo un tipo', perche: 'Così sembra più facile, ma non impari a scegliere.' },
      { testo: 'Che non puoi impararle insieme', perche: 'Si può: serve pratica.' }] },
    'acronimi-come': { tecnica: 'acronimi', tipo: 'scelta', domanda: 'Acronimi: che cosa devono rispettare le parole della frase?', opzioni: [
      { testo: 'Le iniziali della lista, nello stesso ordine', ok: true, perche: 'Giusto: ogni parola è un indizio.' },
      { testo: 'La rima', perche: 'La rima può piacere, ma contano le iniziali.' },
      { testo: 'La stessa lunghezza', perche: 'La lunghezza non conta.' }] },
    'acronimi-bocca': { tecnica: 'acronimi', tipo: 'lista', parole: ['biglietto', 'ombrello', 'chiavi', 'cappello', 'acqua'], domanda: 'La parola era BOCCA. Quali cinque cose portavi?', aiuto: 'Per salire sul treno, per la pioggia, per la porta, per la testa, per la sete.' },
    'acronimi-limite': { tecnica: 'acronimi', tipo: 'scelta', domanda: 'Quando la sigla aiuta poco?', opzioni: [
      { testo: 'Quando non conosco già le cose della lista', ok: true, perche: 'Giusto: l’iniziale è solo un indizio.' },
      { testo: 'Quando è corta', perche: 'Una sigla corta si ricorda meglio.' },
      { testo: 'Quando fa ridere', perche: 'Una frase buffa di solito resta di più.' }] },
    'acronimi-mia': { tecnica: 'acronimi', tipo: 'mia', domanda: 'La tua sigla: che cosa c’era nella lista?' }
  };

  return { TECNICHE, PASSI, PROVA, LINK_SFIDA, LINK_GIOCO, AZIONI, FONTI, CARTE, link, chunking, palazzo, fonetico, richiamo, dilazionata, pioli, elaborazione, alternata, acronimi, PIOLI, FINALE, LUOGHI, SUONI, PAROLE_NUMERI,
    tecnica: id => TECNICHE.find(t => t.id === id) };
})();
