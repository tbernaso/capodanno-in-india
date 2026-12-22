/* v130: tre fasce corrette perche' il PROGRAMMA fa fede sulla ricerca: Taj = tramonto il 5/1 e alba il 6/1; Mehrangarh = mattina del 1/1; Galtaji = dopo l'atterraggio del 3/1 (pomeriggio).
   pratico-dati.js · orari, chiusure, extra a pagamento e regole di tutti i luoghi, sulle date del programma.
   Fonte: ricerca del 2026-12-02 (P4) su siti ufficiali (ASI, Mehrangarh, ecc.) e Google Maps. «c» = confidenza (alta/media/bassa); «a» = false: nelle date del programma potrebbe non essere visitabile.
   «x» = extra a pagamento: [voce, prezzo in rupie o null se non trovato]. «n» = nota della ricerca. Dati da ricontrollare vicino alla partenza. */
window.PRATICO = {
 "l-jama": {
  "a": true,
  "c": "media",
  "o": "Circa 07:00-12:00 e 13:30-18:30; sospensione per la preghiera circa 12:15-13:45",
  "cp": "Chiuso ai visitatori durante le preghiere; verificare orari invernali",
  "p": "No",
  "m": "Mattina presto il sabato 26/12/2026, prima delle preghiere e della folla",
  "x": [
   [
    "Fotocamera professionale/video, se consentita e richiesta",
    300
   ]
  ],
  "r": [
   "Vestiti modesti, spalle e ginocchia coperte",
   "Scarpe da togliere all'ingresso",
   "Donne: abbigliamento sobrio; evitare accessi riservati",
   "Niente droni; attenzione a foto durante la preghiera"
  ],
  "n": "Orari soggetti a variazioni stagionali e liturgiche"
 },
 "l-cittavecchia": {
  "a": true,
  "c": "media",
  "o": "Zona pubblica, sempre accessibile; negozi in genere 10:00-20:00",
  "p": "No",
  "m": "Mattina, 09:00-11:00, per minor folla",
  "r": [
   "Vestirsi in modo conservativo",
   "Attenzione a traffico, folla e borse",
   "Niente droni senza autorizzazione"
  ],
  "n": "Sabato 26/12/2026: mercati e negozi generalmente attivi"
 },
 "l-forterosso": {
  "a": true,
  "c": "media",
  "o": "09:30-16:30; ultimo ingresso circa 16:00",
  "cs": "lunedì",
  "p": "Consigliato online per evitare code",
  "m": "Mattina, subito dopo l'apertura",
  "x": [
   [
    "Musei interni (se non inclusi nel biglietto base)",
    null
   ],
   [
    "Light & Sound show serale",
    null
   ]
  ],
  "r": [
   "Controlli di sicurezza all'ingresso",
   "Zaini grandi e oggetti vietati possono essere non ammessi",
   "Niente droni",
   "Alcune aree/musei possono richiedere biglietto separato"
  ],
  "n": "Una fonte indica apertura dall'alba al tramonto; la fonte più diffusa indica 09:30-16:30. L'ASI segnala sospensione di alcuni servizi/e-ticket dal 04/12/2026 al 21/03/2027 per la Biennale"
 },
 "l-rajghat": {
  "a": true,
  "c": "bassa",
  "o": "Circa 06:00-19:00",
  "cp": "Possibili restrizioni in occasioni commemorative",
  "p": "No",
  "m": "Mattina",
  "r": [
   "Comportamento rispettoso",
   "Niente droni",
   "Possibili controlli di sicurezza"
  ],
  "n": "Orari non confermati da fonte ufficiale trovata"
 },
 "l-lotus": {
  "a": true,
  "c": "media",
  "o": "Circa 09:00-17:30 in inverno",
  "cs": "lunedì",
  "p": "No",
  "m": "Mattina presto o tardo pomeriggio",
  "r": [
   "Silenzio all'interno",
   "Scarpe da lasciare all'ingresso",
   "Borse e oggetti possono essere controllati",
   "Niente droni"
  ],
  "n": "Il sabato 26/12/2026 è aperto"
 },
 "l-bangla": {
  "a": true,
  "c": "alta",
  "o": "24 ore; attività religiose e langar con orari propri",
  "p": "No",
  "m": "Mattina o tardo pomeriggio",
  "r": [
   "Coprire la testa con foulard fornito",
   "Togliere le scarpe",
   "Vestirsi in modo modesto",
   "Deposito scarpe/oggetti possibile"
  ],
  "n": "Il sabato 26/12/2026 è aperto"
 },
 "l-indiagate": {
  "a": true,
  "c": "alta",
  "o": "Area pubblica, sempre accessibile; illuminazione serale",
  "cp": "Possibili chiusure/restrizioni per eventi o sicurezza",
  "p": "No",
  "m": "Tardo pomeriggio/tramonto il 27/12/2026",
  "r": [
   "Niente droni senza autorizzazione",
   "Controlli di sicurezza possibili",
   "Evitare borse ingombranti"
  ],
  "n": "Domenica: molto affollata nel tardo pomeriggio"
 },
 "l-parlamento": {
  "a": false,
  "c": "media",
  "o": "Esterno visitabile; visite interne solo con prenotazione e autorizzazione",
  "cp": "Visite interne soggette a calendario parlamentare e sicurezza",
  "p": "Sì, con largo anticipo per visite interne",
  "m": "Mattina per foto esterne con minore traffico",
  "r": [
   "Documenti d'identità",
   "Controlli di sicurezza severi",
   "Niente droni",
   "Non avvicinarsi alle recinzioni istituzionali"
  ],
  "n": "Il Rashtrapati Bhavan richiede prenotazione online; il Parlamento non è normalmente visitabile liberamente"
 },
 "l-qutub": {
  "a": true,
  "c": "media",
  "o": "Dall'alba al tramonto, indicativamente 07:00-17:30 in inverno",
  "cp": "L'ASI indica sospensione di alcuni servizi/e-ticket dal 04/12/2026 al 21/03/2027 per la Biennale-2026",
  "p": "Consigliato se il canale e-ticket risulta attivo",
  "m": "Mattina presto il 27/12/2026",
  "x": [
   [
    "Audioguida, se disponibile",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Non salire sulle strutture",
   "Zaini grandi possono essere controllati",
   "Attenzione alle superfici irregolari"
  ],
  "n": "La segnalazione ASI riguarda la sospensione di servizi/e-ticket, non necessariamente la chiusura del monumento"
 },
 "l-humayun": {
  "a": true,
  "c": "media",
  "o": "Dall'alba al tramonto, indicativamente 08:00-18:00 in inverno",
  "p": "Consigliato online",
  "m": "Mattina per luce morbida e minor folla",
  "x": [
   [
    "Audioguida, se disponibile",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Rispettare aree protette",
   "Zaini possono essere controllati"
  ],
  "n": "Orario invernale indicativo"
 },
 "l-mercatodelhi": {
  "a": true,
  "c": "bassa",
  "o": "Variabile per mercato; in genere 10:00-20:00",
  "cs": "dipende dal mercato",
  "cp": "Alcuni mercati riducono l'attività la domenica",
  "p": "No",
  "m": "Tardo pomeriggio",
  "r": [
   "Contrattazione consuetudinaria",
   "Attenzione a folla e borse",
   "Niente droni"
  ],
  "n": "La domenica 27/12/2026 molti negozi di Chandni Chowk sono chiusi; scegliere mercati aperti la domenica"
 },
 "l-khari": {
  "a": false,
  "c": "media",
  "o": "In genere 06:00-18:00 nei giorni di mercato",
  "cs": "domenica",
  "p": "No",
  "m": "Mattina feriale",
  "r": [
   "Attenzione a folla e veicoli",
   "Contrattazione consuetudinaria",
   "Niente droni"
  ],
  "n": "La domenica 27/12/2026 l'attività è ridotta o assente"
 },
 "l-chandni": {
  "a": true,
  "c": "media",
  "o": "Negozi e food street in genere 10:00-23:00; variabile",
  "cs": "domenica per molti negozi",
  "p": "No",
  "m": "Tardo pomeriggio/sera del sabato 26/12/2026 per atmosfera e food street",
  "r": [
   "Vestirsi in modo conservativo",
   "Attenzione a folla, traffico e igiene alimentare",
   "Niente droni"
  ],
  "n": "Sabato: piena attività; scegliere cibo da locali molto frequentati"
 },
 "l-lodhi": {
  "a": true,
  "c": "media",
  "o": "Circa 06:00-20:00 in inverno",
  "p": "No",
  "m": "Mattina per luce e minor folla; tramonto per foto",
  "r": [
   "Niente droni",
   "Rispettare aree verdi e monumenti",
   "Possibili controlli di sicurezza"
  ],
  "n": "Orario invernale indicativo"
 },
 "l-dilli": {
  "a": true,
  "c": "bassa",
  "o": "Circa 10:30-22:00",
  "p": "No",
  "m": "Tardo pomeriggio/sera per atmosfera e illuminazioni",
  "x": [
   [
    "Ingresso al villaggio artigianale",
    30
   ]
  ],
  "r": [
   "Niente droni",
   "Controlli di sicurezza possibili",
   "Contrattazione nei banchi artigianali"
  ],
  "n": "Prezzo d'ingresso indicativo; verificare sul posto"
 },
 "l-jsforte": {
  "a": true,
  "c": "media",
  "o": "Circa 08:00-18:00; ultime entrate prima del tramonto",
  "p": "No per il forte; sì per guide o hotel tour",
  "m": "Mattina il 29/12/2026; tardo pomeriggio per luce dorata il 30/12/2026",
  "x": [
   [
    "Palazzo dentro il forte (a persona)",
    250
   ],
   [
    "Fotocamera nelle aree gestite (video 100 ₹)",
    50
   ]
  ],
  "r": [
   "Salite ripide e pavimenti irregolari",
   "Niente droni",
   "Rispettare zone residenziali dentro il forte",
   "Attenzione ai veicoli nei vicoli"
  ],
  "n": "Il forte è abitato: alcune strade e attività restano aperte oltre l'orario museale"
 },
 "l-haveli": {
  "a": true,
  "c": "media",
  "o": "Circa 08:00-18:00",
  "p": "No",
  "m": "Mattina o tardo pomeriggio per luce laterale",
  "x": [
   [
    "Haveli musealizzate, come Patwon ki Haveli (a persona)",
    100
   ],
   [
    "Fotocamera nei musei (video 100 ₹)",
    50
   ]
  ],
  "r": [
   "Niente droni",
   "Rispettare proprietà private",
   "Scala strette e terrazze: attenzione"
  ],
  "n": "Le haveli sono più di una; orari possono differire"
 },
 "l-gadi": {
  "a": true,
  "c": "media",
  "o": "Circa 08:00-18:00",
  "p": "No",
  "m": "Tardo pomeriggio per luce e uccelli",
  "x": [
   [
    "Giro in barca sul lago",
    null
   ],
   [
    "Fotocamera/video dove richiesto",
    null
   ]
  ],
  "r": [
   "Non dare cibo agli animali",
   "Niente droni senza autorizzazione",
   "Attenzione alle rive scivolose"
  ],
  "n": "Il 29/12/2026 è un martedì"
 },
 "l-deserto": {
  "a": true,
  "c": "media",
  "o": "Dipende dal tour: in genere partenza pomeriggio e rientro dopo il tramonto",
  "p": "Sì, in anticipo",
  "m": "Pomeriggio fino al tramonto del 28/12/2026 per luce e temperature più miti",
  "x": [
   [
    "Safari in jeep",
    null
   ],
   [
    "Giro su dromedario",
    null
   ],
   [
    "Cena/folklore/campeggio nel deserto",
    null
   ]
  ],
  "r": [
   "Usare protezione solare e abiti a strati",
   "Seguire le istruzioni della guida",
   "Non avvicinarsi troppo agli animali",
   "Niente droni senza autorizzazione"
  ],
  "n": "Prezzi e durata variano molto in base all'operatore"
 },
 "l-jsliberoo": {
  "a": true,
  "c": "bassa",
  "p": "Dipende dalle attività scelte",
  "m": "Mattina per visitare, tardo pomeriggio per terrazze e mercato",
  "r": [
   "Pianificare in base ai luoghi scelti"
  ],
  "n": "Giornata libera il 30/12/2026: nessuna regola unica"
 },
 "l-badabagh": {
  "a": true,
  "c": "media",
  "o": "Circa 08:00-18:00",
  "p": "No",
  "m": "Tramonto del 30/12/2026 per luce e vista sui cenotafi",
  "x": [
   [
    "Biglietto di accesso al complesso, se richiesto",
    null
   ]
  ],
  "r": [
   "Niente droni senza autorizzazione",
   "Rispettare i cenotafi",
   "Attenzione alla strada extraurbana"
  ],
  "n": "Ottimo per foto al tramonto"
 },
 "l-kuldhara": {
  "a": true,
  "c": "media",
  "o": "Circa 08:00-18:00",
  "p": "No",
  "m": "Tardo pomeriggio del 30/12/2026",
  "x": [
   [
    "Biglietto di accesso al sito",
    null
   ]
  ],
  "r": [
   "Niente droni senza autorizzazione",
   "Non allontanarsi dai sentieri",
   "Attenzione al sole e alla sabbia"
  ],
  "n": "Sito archeologico; portare acqua"
 },
 "l-ghat": {
  "a": true,
  "c": "alta",
  "o": "Sempre accessibili; attività religiose concentrate al mattino e alla sera",
  "p": "No",
  "m": "Alba del 07/01/2027 per luce e vita quotidiana; sera per l'Aarti",
  "x": [
   [
    "Barca privata, fino a 6 persone (a barca)",
    3500
   ],
   [
    "Pooja/rituali personali",
    null
   ]
  ],
  "r": [
   "Vestirsi in modo conservativo",
   "Togliere le scarpe dove richiesto",
   "Non fotografare cremazioni o famiglie in lutto",
   "Attenzione alle scale bagnate",
   "Niente droni senza autorizzazione"
  ],
  "n": "Rispetto assoluto per rituali e privacy"
 },
 "l-aarti": {
  "a": true,
  "c": "media",
  "o": "Ganga Aarti serale a Dashashwamedh Ghat, in genere 18:00-19:30 in inverno",
  "cp": "Possibili variazioni per festività o condizioni del fiume",
  "p": "Consigliato per barca o posto riservato",
  "m": "Arrivare 45-60 minuti prima dell'inizio il 07/01/2027",
  "x": [
   [
    "Barca per vedere l’aarti dall’acqua, fino a 6 persone (a barca)",
    3500
   ],
   [
    "Posto a sedere/podio organizzato",
    null
   ]
  ],
  "r": [
   "Arrivare in anticipo",
   "Non usare droni",
   "Rispettare cerimonie e sacerdoti",
   "Attenzione alle borse e alla folla"
  ],
  "n": "L'orario esatto può variare con il tramonto"
 },
 "l-barcavara": {
  "a": true,
  "c": "media",
  "o": "In genere 05:30-07:30 in inverno",
  "cp": "Possibili variazioni per nebbia o livello del Gange",
  "p": "Sì, la sera prima",
  "m": "Alba dell'08/01/2027",
  "x": [
   [
    "Barca privata o condivisa",
    null
   ]
  ],
  "r": [
   "Indossare il giubbotto salvagente se fornito",
   "Non gettare rifiuti nel fiume",
   "Niente droni senza autorizzazione"
  ],
  "n": "Concordare prezzo, durata e percorso prima della partenza"
 },
 "l-yoga": {
  "a": true,
  "c": "bassa",
  "o": "Dipende dalla scuola; in genere mattina o tardo pomeriggio",
  "cs": "dipende dalla scuola",
  "p": "Sì, soprattutto per lezioni private",
  "m": "Mattina dell'08/01/2027",
  "x": [
   [
    "Lezione privata o di gruppo",
    null
   ]
  ],
  "r": [
   "Abbigliamento comodo",
   "Tappetino personale se possibile",
   "Rispettare le regole della scuola"
  ],
  "n": "Orari e prezzi dipendono dall'operatore"
 },
 "l-assi": {
  "a": true,
  "c": "media",
  "o": "Sempre accessibile; Subah-e-Benares/Aarti mattutina in genere 05:30-06:30 in inverno",
  "p": "No",
  "m": "Alba dell'08/01/2027 o 09/01/2027 per l'Aarti mattutina",
  "x": [
   [
    "Barca",
    null
   ],
   [
    "Offerte rituali, facoltative",
    null
   ]
  ],
  "r": [
   "Vestirsi in modo conservativo",
   "Togliere le scarpe dove richiesto",
   "Niente droni senza autorizzazione",
   "Attenzione alle scale bagnate"
  ],
  "n": "L'orario della cerimonia varia con l'alba"
 },
 "l-vicolivara": {
  "a": true,
  "c": "alta",
  "o": "Sempre accessibili; negozi in genere 10:00-20:00",
  "p": "No",
  "m": "Mattina del 09/01/2027 per minor folla",
  "r": [
   "Vestirsi in modo conservativo",
   "Attenzione a moto, mucche e folla",
   "Niente droni",
   "Non fotografare persone senza permesso"
  ],
  "n": "Sabato: mercati e negozi attivi"
 },
 "l-sarnath": {
  "a": true,
  "c": "media",
  "o": "Museo 10:00-17:00, chiuso il venerdì; area archeologica in genere 09:00-17:00",
  "cs": "venerdì per il museo ASI; alcuni siti possono chiudere il venerdì",
  "p": "No",
  "m": "Mattina del 09/01/2027",
  "x": [
   [
    "Ingresso al sito archeologico (a persona)",
    250
   ],
   [
    "Museo archeologico (a persona)",
    5
   ]
  ],
  "r": [
   "Niente droni",
   "Rispettare aree monastiche e templi",
   "Abbigliamento modesto nei luoghi di culto",
   "Niente scarpe nei templi"
  ],
  "n": "Il 09/01/2027 è sabato: siti e museo normalmente aperti. Ingresso 250 ₹ online o con carta, 300 ₹ in contanti."
 },
 "l-mehran": {
  "a": true,
  "c": "alta",
  "o": "09:00-17:00",
  "cp": "Il sito ufficiale indica apertura tutti i giorni (verificato il 22.12.2026)",
  "p": "Consigliato online per biglietti e lift",
  "m": "Mattina del 01/01/2027, prima di Ranakpur e Udaipur",
  "x": [
   [
    "Ascensore fino al forte (solo andata, a persona)",
    50
   ],
   [
    "Fotocamera in alcune aree (video 200 ₹)",
    100
   ]
  ],
  "r": [
   "Salite e pavimenti irregolari",
   "Niente droni",
   "Zaini grandi possono essere controllati",
   "Rispettare le aree museali"
  ],
  "n": "Museo aperto tutti i giorni 09:00-17:00 secondo la FAQ ufficiale. L’audioguida per gli stranieri risulta già compresa nel biglietto (da verificare)."
 },
 "l-jaswant": {
  "a": true,
  "c": "alta",
  "o": "09:00-17:00",
  "p": "No",
  "m": "Tardo pomeriggio del 31/12/2026 per luce e vista sul Mehrangarh",
  "x": [
   [
    "Fotocamera/video, dove richiesto",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Comportamento rispettoso nel cenotafio",
   "Attenzione alle scale"
  ],
  "n": "Orario ufficiale 09:00-17:00"
 },
 "l-bluecity": {
  "a": true,
  "c": "alta",
  "o": "Zona pubblica, sempre accessibile",
  "p": "No; consigliata guida locale",
  "m": "Mattina del 31/12/2026 o tardo pomeriggio per luce laterale",
  "r": [
   "Vestirsi in modo conservativo",
   "Chiedere permesso prima di fotografare persone e cortili privati",
   "Attenzione a moto e vicoli stretti",
   "Niente droni senza autorizzazione"
  ],
  "n": "Molte case blu sono private"
 },
 "l-ranakpur": {
  "a": true,
  "c": "media",
  "o": "Per non giainisti: in genere 12:00-17:00",
  "cp": "Possibili chiusure o restrizioni in occasioni giainiste",
  "p": "No; coordinare l'orario con il trasferimento",
  "m": "Subito dopo le 12:00 del 01/01/2027 per avere tempo sufficiente",
  "x": [
   [
    "Fotocamera/video, se consentita e richiesta",
    null
   ]
  ],
  "r": [
   "Niente pelle: cinture, borse, scarpe in pelle possono essere vietate",
   "Togliere le scarpe",
   "Abbigliamento modesto",
   "Niente foto all'interno del santuario principale senza autorizzazione",
   "Niente droni"
  ],
  "n": "Accesso ai non giainisti indicato dalle 12:00; una fonte indica 11:00-18:00, verificate le regole del giorno"
 },
 "l-udcity": {
  "a": true,
  "c": "media",
  "o": "09:30-17:30 circa; alcune fonti indicano 09:00-21:00 per l'intero complesso",
  "p": "Consigliato online",
  "m": "Mattina del 02/01/2027 per minor folla",
  "x": [
   [
    "Crystal Gallery",
    null
   ],
   [
    "Fotocamera/video in alcune aree",
    null
   ],
   [
    "Audioguida",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Zaini grandi possono essere non ammessi",
   "Rispettare aree private della famiglia reale",
   "Attenzione alle scale"
  ],
  "n": "Discordanza: 09:00-21:00 contro 09:30-17:30 circa"
 },
 "l-jagdish": {
  "a": true,
  "c": "media",
  "o": "In genere 05:00-13:00 e 16:00-22:00; variabile con le puja",
  "p": "No",
  "m": "Mattina del 02/01/2027 per atmosfera e minor folla",
  "r": [
   "Togliere le scarpe",
   "Abbigliamento modesto",
   "Niente foto durante le puja senza permesso",
   "Niente droni"
  ],
  "n": "Ingresso gratuito secondo la fonte"
 },
 "l-sahelion": {
  "a": true,
  "c": "media",
  "o": "09:00-19:00",
  "p": "No",
  "m": "Mattina del 02/01/2027",
  "x": [
   [
    "Ingresso, se non incluso nel tour",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Rispettare giardini e fontane",
   "Attenzione ai pavimenti bagnati"
  ],
  "n": "Orario 09:00-19:00 indicato da due fonti"
 },
 "l-miniature": {
  "a": true,
  "c": "bassa",
  "o": "Dipende dalla scuola/atelier; in genere 10:00-18:00",
  "cs": "dipende dalla struttura",
  "p": "Sì, per demo o lezione",
  "m": "Pomeriggio del 02/01/2027",
  "x": [
   [
    "Lezione/demo di pittura miniatura",
    null
   ],
   [
    "Acquisti di opere o materiali",
    null
   ]
  ],
  "r": [
   "Chiedere prima di fotografare artisti e opere",
   "Non toccare i dipinti",
   "Niente droni"
  ],
  "n": "Attività privata: orari e prezzi variabili"
 },
 "l-pichola": {
  "a": true,
  "c": "media",
  "o": "In genere 10:00-18:00; giri al tramonto molto richiesti",
  "cp": "Possibili interruzioni per meteo o livello dell'acqua",
  "p": "Sì per il tramonto",
  "m": "Tramonto del 02/01/2027",
  "x": [
   [
    "Barca turistica pubblica o privata",
    null
   ],
   [
    "Traghetto per Jag Mandir, se incluso nel percorso scelto",
    null
   ]
  ],
  "r": [
   "Giubbotto salvagente se fornito",
   "Niente droni senza autorizzazione",
   "Non gettare rifiuti nel lago"
  ],
  "n": "Concordare durata, percorso e fermate prima"
 },
 "l-bagore": {
  "a": true,
  "c": "media",
  "o": "Museo in genere 10:00-19:00; spettacolo serale con orario proprio",
  "p": "Sì per lo spettacolo serale",
  "m": "Tardo pomeriggio del 02/01/2027, poi spettacolo",
  "x": [
   [
    "Ingresso al museo, se non incluso",
    null
   ],
   [
    "Spettacolo Dharohar",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Rispettare le aree museali",
   "Attenzione alle scale"
  ],
  "n": "Verificare orario e disponibilità dello spettacolo"
 },
 "l-sardar": {
  "a": true,
  "c": "media",
  "o": "In genere 09:00-21:00; negozi variabili",
  "p": "No",
  "m": "Tardo pomeriggio del 31/12/2026",
  "r": [
   "Contrattazione consuetudinaria",
   "Attenzione a folla e traffico",
   "Niente droni"
  ],
  "n": "Giovedì 31/12/2026: mercato attivo"
 },
 "l-toorji": {
  "a": true,
  "c": "alta",
  "o": "Area pubblica, sempre accessibile",
  "p": "No",
  "m": "Tardo pomeriggio del 31/12/2026 per luce",
  "r": [
   "Non scendere nell'acqua",
   "Niente droni",
   "Attenzione alle superfici scivolose"
  ],
  "n": "Ottimo per foto al tramonto"
 },
 "l-ambrai": {
  "a": true,
  "c": "alta",
  "o": "Sempre accessibile; migliore al tramonto",
  "p": "No",
  "m": "Tramonto del 02/01/2027 per City Palace e lago illuminato",
  "r": [
   "Niente droni senza autorizzazione",
   "Rispettare i residenti",
   "Attenzione alle scale e alle rive"
  ],
  "n": "Molto affollato al tramonto"
 },
 "l-fateh": {
  "a": true,
  "c": "media",
  "o": "Lungolago sempre accessibile; attività nautiche in genere 09:00-18:00",
  "p": "No",
  "m": "Tramonto del 02/01/2027",
  "x": [
   [
    "Barca/pedalò",
    null
   ]
  ],
  "r": [
   "Niente droni senza autorizzazione",
   "Non gettare rifiuti nel lago",
   "Attenzione alle rive"
  ],
  "n": "Buono per passeggiata e foto"
 },
 "l-amber": {
  "a": true,
  "c": "alta",
  "o": "08:00-17:30",
  "p": "Consigliato online",
  "m": "Mattina del 04/01/2027 per minor folla",
  "x": [
   [
    "Jeep o giungla per la salita, se non inclusa",
    null
   ],
   [
    "Spettacolo Light & Sound serale, in inglese (a persona)",
    200
   ],
   [
    "Fotocamera/video in alcune aree",
    null
   ]
  ],
  "r": [
   "Salite e pavimenti irregolari",
   "Niente droni",
   "Zaini possono essere controllati",
   "Non salire sulle strutture"
  ],
  "n": "Orario 08:00-17:30 confermato da più fonti"
 },
 "l-hawa": {
  "a": true,
  "c": "media",
  "o": "09:00-16:30 circa",
  "p": "No",
  "m": "Mattina del 04/01/2027 per luce frontale sulla facciata",
  "x": [
   [
    "Ingresso ai piani interni, se non incluso",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Scale strette e ripide",
   "Rispettare le aree museali"
  ],
  "n": "Una fonte indica 09:00-17:00, un'altra 09:00-16:30"
 },
 "l-citypalace": {
  "a": true,
  "c": "media",
  "o": "09:30-17:00 circa",
  "p": "Consigliato online",
  "m": "Mattina del 04/01/2027",
  "x": [
   [
    "Musei e aree premium, incluso Chandra Mahal",
    null
   ],
   [
    "Fotocamera/video in alcune aree",
    null
   ],
   [
    "Audioguida",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Zaini grandi possono essere non ammessi",
   "Rispettare le aree private",
   "Attenzione alle scale"
  ],
  "n": "Orari indicati 09:30-17:00; una fonte indica 09:30-18:00"
 },
 "l-jantar": {
  "a": true,
  "c": "media",
  "o": "09:00-17:00 circa",
  "cp": "Possibili chiusure in festività locali",
  "p": "No",
  "m": "Tardo mattino del 04/01/2027 per leggere meglio le ombre",
  "x": [
   [
    "Audioguida, se disponibile",
    null
   ]
  ],
  "r": [
   "Non salire sugli strumenti astronomici",
   "Niente droni",
   "Rispettare le superfici storiche"
  ],
  "n": "Orario 09:00-17:00 indicato da più fonti"
 },
 "l-fatehpur": {
  "a": true,
  "c": "media",
  "o": "Dall'alba al tramonto, indicativamente 06:00-18:00",
  "cp": "La Jama Masjid interna può chiudere durante le preghiere",
  "p": "No",
  "m": "Mattina del 05/01/2027 per minor folla",
  "x": [
   [
    "Fotocamera/video in alcune aree",
    null
   ]
  ],
  "r": [
   "Togliere le scarpe nella moschea",
   "Abbigliamento modesto",
   "Niente droni",
   "Attenzione alle superfici e alle scale"
  ],
  "n": "Il 05/01/2027 è martedì; orario ufficiale dall'alba al tramonto"
 },
 "l-taj": {
  "a": true,
  "c": "alta",
  "o": "05/01 e 06/01: apertura 30 minuti prima dell'alba e chiusura 30 minuti prima del tramonto",
  "cs": "venerdì per la visita ordinaria",
  "cp": "4–6 gennaio 2027: Urs di Shah Jahan, ingresso gratuito (il 4 e il 5 dalle 14, il 6 tutto il giorno) e folla molto alta. Il Taj è chiuso il venerdì. La visita notturna esiste solo nelle notti intorno alla luna piena (24/12/2026 e 22/01/2027): non cade nei giorni del viaggio.",
  "p": "Sì, biglietto online ASI consigliato",
  "m": "Tramonto del 05/01/2027 per luce calda; alba del 06/01/2027 per minor folla",
  "x": [
   [
    "Audioguida",
    null
   ],
   [
    "Scarpe/coprisole, se non inclusi",
    null
   ]
  ],
  "r": [
   "Solo borsa piccola trasparente, acqua, telefono e fotocamera compatta",
   "Niente treppiedi, droni, cibo, oggetti appuntiti o power bank non conformi",
   "Controlli di sicurezza a tutti i gate",
   "Non toccare le superfici in marmo"
  ],
  "n": "Orario ufficiale: apertura 30 minuti prima dell'alba, chiusura 30 minuti prima del tramonto; chiuso il venerdì. La visita notturna (20:00-23:59, 750 ₹) si fa solo nelle notti vicine alla luna piena, mai il venerdì né durante il Ramadan: il 6/01/2027 non è una di queste."
 },
 "l-agrafort": {
  "a": true,
  "c": "alta",
  "o": "06:00-18:00",
  "p": "Consigliato online",
  "m": "Mattina del 06/01/2027 per minor folla",
  "x": [
   [
    "Musei interni, se non inclusi",
    null
   ],
   [
    "Light & Sound show serale",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Zaini grandi possono essere controllati",
   "Rispettare le aree militari/istituzionali",
   "Attenzione alle superfici irregolari"
  ],
  "n": "Aperto tutti i giorni, a differenza del Taj"
 },
 "l-mercatojp": {
  "a": true,
  "c": "bassa",
  "o": "Variabile per mercato; in genere 10:00-20:00",
  "cs": "dipende dal mercato",
  "cp": "Alcuni negozi possono chiudere la domenica",
  "p": "No",
  "m": "Tardo pomeriggio del 03/01/2027",
  "r": [
   "Contrattazione consuetudinaria",
   "Attenzione a folla e traffico",
   "Niente droni"
  ],
  "n": "Domenica 03/01/2027: verificare il mercato specifico"
 },
 "l-galtaji": {
  "a": true,
  "c": "media",
  "o": "In genere 05:00-21:00; templi con orari di culto propri",
  "p": "No",
  "m": "Pomeriggio del 03/01/2027, dopo l'atterraggio",
  "r": [
   "Abbigliamento modesto",
   "Togliere le scarpe nei templi",
   "Attenzione alle scimmie: non portare cibo in mano",
   "Niente droni",
   "Superfici scivolose vicino ai kund"
  ],
  "n": "Il 03/01/2027 è domenica: possibile maggiore affluenza"
 },
 "l-itimad": {
  "a": true,
  "c": "media",
  "o": "Dall'alba al tramonto, indicativamente 06:00-18:00",
  "p": "No",
  "m": "Tardo pomeriggio del 06/01/2027 per luce morbida",
  "x": [
   [
    "Ingresso, se non incluso nel tour",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Rispettare il mausoleo",
   "Attenzione alle scale"
  ],
  "n": "Orario ufficiale dall'alba al tramonto"
 },
 "l-mehtab": {
  "a": true,
  "c": "alta",
  "o": "Dall'alba al tramonto, indicativamente 06:00-18:00",
  "p": "No",
  "m": "Tramonto del 06/01/2027 per vista sul Taj Mahal",
  "x": [
   [
    "Ingresso, se non incluso nel tour",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Non avvicinarsi al fiume",
   "Rispettare il giardino storico"
  ],
  "n": "Aperto anche il venerdì, a differenza del Taj"
 },
 "l-sadar": {
  "a": true,
  "c": "media",
  "o": "In genere 10:00-22:00; negozi variabili",
  "p": "No",
  "m": "Tardo pomeriggio/sera del 06/01/2027",
  "r": [
   "Contrattazione consuetudinaria",
   "Attenzione a folla e traffico",
   "Niente droni"
  ],
  "n": "Mercoledì 06/01/2027: mercato attivo"
 },
 "l-albert": {
  "a": true,
  "c": "bassa",
  "o": "In genere 09:00-17:00; caffè/area serale separata",
  "cp": "Possibili chiusure in festività",
  "p": "No",
  "m": "Mattina o tardo pomeriggio del 04/01/2027",
  "x": [
   [
    "Ingresso al museo, se non incluso",
    null
   ],
   [
    "Fotocamera/video in alcune aree",
    null
   ]
  ],
  "r": [
   "Niente droni",
   "Rispettare le sale museali",
   "Zaini possono essere depositati"
  ],
  "n": "Orario non confermato da fonte ufficiale trovata"
 },
 "l-panna": {
  "a": true,
  "c": "alta",
  "o": "Area pubblica, sempre accessibile; migliore di giorno",
  "p": "No",
  "m": "Mattina del 04/01/2027 per luce e minor folla",
  "r": [
   "Non scendere nell'acqua",
   "Niente droni",
   "Attenzione alle scale e alle superfici bagnate",
   "Rispettare i residenti"
  ],
  "n": "Sito fotografico molto frequentato"
 }
};
