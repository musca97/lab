'use strict';
/* Parole italiane comuni, divise per rima. Le usano RimaLab e TastieraLab. */
const FAMIGLIE = `amore cuore dolore colore rumore calore sapore onore errore fiore motore attore sudore migliore signore terrore ore
notte lotte botte rotte interrotte dirotte cotte
vita ferita partita salita infinita uscita matita sbiadita invita sparita finita dita smarrita gita
strada spada rugiada contrada cada accada bada
mano piano lontano strano umano invano sano divano grano vulcano
mare amare parlare ballare sognare cantare restare lottare volare pagare pensare tornare guardare bruciare affare
sole parole viole gole scuole vuole suole duole
vento cemento momento spavento talento lamento argento contento sento lento mento
testa festa tempesta resta foresta protesta onesta desta arresta
fuoco gioco poco roco loco invoco
luna fortuna duna nessuna cuna laguna alcuna
cielo gelo velo melo pelo svelo stelo
sera vera galera bandiera frontiera miniera cera primavera carriera preghiera leggera intera
gente mente niente corrente presente assente potente serpente ambiente differente silente perdente
manette vendette sigarette strette fette magliette
promesse scommesse stesse fesse commesse
terra guerra serra afferra sotterra
rabbia sabbia gabbia abbia scabbia
passo sasso basso chiasso incasso spasso compasso collasso
bene catene pene scene vene viene conviene
insieme seme freme geme
male reale ospedale temporale speciale normale finale scale sale vale locale banale
nome come cognome chiome
tutto brutto lutto frutto distrutto asciutto
stanza distanza speranza danza abbastanza arroganza mancanza vacanza
pelle stelle ribelle belle sorelle caramelle novelle
giro respiro tiro sospiro ritiro vampiro miro
muro futuro sicuro duro scuro puro giuro spergiuro
sangue langue esangue
gloria storia vittoria memoria boria baldoria
ombra ingombra sgombra
fame rame lame letame legame esame
fine confine cantine rovine mattine cartoline crine
mondo fondo secondo profondo nascondo rispondo biondo girotondo
verità città libertà realtà metà età felicità povertà volontà già qua
più giù tu laggiù virtù
perché caffè me te sé re tre
sogno bisogno vergogno
occhi ginocchi tocchi rintocchi sciocchi
faccia caccia minaccia traccia abbraccia braccia ghiaccia
gatto matto contratto ricatto fatto scatto atto patto
penna antenna tentenna
quaderno inverno inferno eterno moderno interno governo
nero vero pensiero mistero intero sincero straniero leggero sentiero zero spero
canzone ragione stagione prigione emozione illusione rivoluzione confusione padrone lezione soluzione passione
casa rasa invasa pervasa evasa
finestra destra maestra orchestra palestra
pioggia foggia poggia sfoggia alloggia
via mia follia poesia bugia magia allegria nostalgia fantasia compagnia malinconia euforia
io dio mio addio oblio brusio
corsa morsa borsa scorsa risorsa
denti lenti venti momenti tormenti pavimenti
treno freno veleno sereno almeno pieno terreno meno seno`.split('\n').map(r => r.split(' ')), PAROLE = [...new Set(FAMIGLIE.flat())];
