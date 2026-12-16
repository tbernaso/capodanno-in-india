/* utile-dati.js · dati PUBBLICI per la scheda «Utile»: clima e nebbia (ricerca P3bis: medie IMD 1991-2020), tariffe, prezzi equi e truffe (P6), piano B.
   Niente numeri di volo, orari dei voli, codici o numeri di telefono: voli e contatti restano in Supabase («riservato») e nelle pagine SOS e Kit.
   «conf: bassa» = la fonte manca o non e' confermata: l'app scrive «Da verificare». Le medie mensili (clima.mesi) sono lette dal testo della ricerca, non scritte a mano.
   Agra: nessun dato trovato, la stima e' copiata da Delhi (clima.stima) e l'app lo dice. Jodhpur, Udaipur e Jaipur vengono da un blog che riporta le medie IMD (fonte secondaria).
   Correzione: auto rickshaw di Delhi 36-47 INR (calcolo sulla tariffa ufficiale), non 41-63 come nella ricerca P6. */
(function (root) {
"use strict";
const UTILE_DATI = {
 "consultato": "2026-12-02",
 "clima": [
  {
   "citta": "Delhi",
   "date": "26–27/12/2026 e 09/01/2027",
   "nebbia": "alta",
   "mesi": {
    "dic": [
     8.4,
     22.8
    ],
    "gen": [
     7.5,
     20.1
    ]
   },
   "nota": "Strati caldi per mattina e sera: felpa o pile, giacca leggera imbottita o antivento, sciarpa; maglie leggere per il pomeriggio. A gennaio servono strati più caldi, soprattutto all'alba.",
   "fonte": "IMD, stazione di Safdarjung, medie 1991–2020",
   "conf": "alta",
   "giorniNebbia": {
    "dic": 19.2,
    "gen": 21.6
   }
  },
  {
   "citta": "Jaisalmer",
   "date": "28–30/12/2026",
   "nebbia": "bassa",
   "mesi": {
    "dic": [
     11.0,
     25.8
    ]
   },
   "nota": "Giacca calda per sera e notte, soprattutto nel deserto; strati rimovibili per le ore centrali. Protezione solare e occhiali di giorno.",
   "fonte": "IMD, Jaisalmer, medie 1991–2020",
   "conf": "alta",
   "giorniNebbia": {
    "dic": 1.0
   }
  },
  {
   "citta": "Jodhpur",
   "date": "31/12/2026–01/01/2027",
   "nebbia": "bassa",
   "mesi": {
    "dic": [
     11.2,
     26.9
    ],
    "gen": [
     9.6,
     24.5
    ]
   },
   "nota": "Felpa o pile e giacca leggera per mattina/sera; t-shirt o camicia leggera nelle ore centrali. Sciarpa utile nelle serate di Capodanno.",
   "fonte": "blog boutindia.com che riporta le medie IMD 1991–2020 (fonte secondaria)",
   "conf": "media"
  },
  {
   "citta": "Udaipur",
   "date": "01–02/01/2027",
   "nebbia": "bassa",
   "mesi": {
    "dic": [
     8.8,
     26.0
    ],
    "gen": [
     7.6,
     24.5
    ]
   },
   "nota": "Strati caldi per sera e prime ore del mattino; giacca leggera imbottita o antivento. Per il lago e le visite serali serve una sciarpa.",
   "fonte": "blog boutindia.com che riporta le medie IMD 1991–2020 (fonte secondaria)",
   "conf": "media"
  },
  {
   "citta": "Jaipur",
   "date": "03–04/01/2027",
   "nebbia": "media",
   "mesi": {
    "gen": [
     8.4,
     23.0
    ]
   },
   "nota": "Giacca calda per mattina e sera, felpa o pile, sciarpa; strati leggeri per il pomeriggio. Possibile foschia mattutina.",
   "fonte": "blog boutindia.com che riporta le medie IMD 1991–2020 (fonte secondaria)",
   "conf": "media"
  },
  {
   "citta": "Agra",
   "date": "05–06/01/2027",
   "nebbia": "alta",
   "mesi": {},
   "nota": "Strati caldi, giacca antivento, sciarpa e cappello leggero per l'alba; maglie traspiranti per il pomeriggio. Occhiali e mascherina FFP2 possono aiutare contro foschia e inquinamento.",
   "fonte": "nessuna: stima copiata da Delhi",
   "conf": "bassa",
   "stima": {
    "da": "Delhi",
    "tmin": 8,
    "tmax": 21
   }
  },
  {
   "citta": "Varanasi",
   "date": "07–09/01/2027",
   "nebbia": "alta",
   "mesi": {
    "dic": [
     10.2,
     24.4
    ],
    "gen": [
     8.9,
     22.2
    ]
   },
   "nota": "Giacca calda, pile e sciarpa indispensabili all'alba sul Gange; strati leggeri per mezzogiorno. Mascherina FFP2 consigliabile per foschia e inquinamento.",
   "fonte": "IMD, Varanasi Airport, medie 1991–2020",
   "conf": "alta",
   "giorniNebbia": {
    "dic": 22.1,
    "gen": 21.9
   }
  }
 ],
 "nebbia": {
  "sintesi": "Tra il 25 dicembre e il 10 gennaio la nebbia fitta è un rischio concreto a Delhi, Agra e soprattutto Varanasi. Secondo le medie IMD 1991–2020, a Delhi ci sono in media 19 giorni con nebbia a dicembre e 22 a gennaio; a Varanasi 22 e 22. Non vuol dire che i voli siano fermi tutti quei giorni: dipende da quanto è fitta. Ma negli ultimi inverni ci sono stati giorni con decine o più di cento voli ritardati, cancellazioni e deviazioni, e treni in ritardo di molte ore. Può durare più giorni di fila.",
  "ore": "Il momento peggiore va dalle 22 alle 11, con il picco tra le 5 e le 9. I voli del mattino sono i più esposti; pomeriggio e sera lo sono meno, ma possono ereditare i ritardi a catena. I treni di notte e del mattino sono particolarmente vulnerabili.",
  "episodi": [
   {
    "data": "19.12.2024",
    "testo": "Nebbia densa nell'India settentrionale: circa 50 voli ritardati a Delhi e 25 treni in ritardo fino a 5-6 ore.",
    "fonte": "newsonair.gov.in"
   },
   {
    "data": "15.01.2025",
    "testo": "Nebbia molto fitta a Delhi, visibilità all'aeroporto tra 0 e 100 m; oltre 40 treni ritardati nell'India settentrionale e ritardi aerei.",
    "fonte": "Reuters"
   },
   {
    "data": "28.12.2025",
    "testo": "Nebbia densa al mattino: decine di treni ritardati, alcuni di 4-9 ore; ritardi di voli in più città, incluso Delhi.",
    "fonte": "DD News"
   },
   {
    "data": "31.12.2025",
    "testo": "A Delhi oltre 100 voli e 27 treni ritardati per nebbia densa.",
    "fonte": "NDTV (pagina di argomento: fonte debole)"
   },
   {
    "data": "02.01.2026",
    "testo": "Nebbia densa a Delhi: decine di voli cancellati e oltre 80 treni in ritardo.",
    "fonte": "ETV Bharat"
   },
   {
    "data": "06-18.01.2026",
    "testo": "IMD registra nebbia densa a Delhi il 6, 8, 10, 15 e 16 gennaio e nebbia molto densa il 18 gennaio.",
    "fonte": "IMD"
   }
  ],
  "volo9": "Volo Varanasi → Delhi del 9 gennaio: rischio da medio ad alto se parte al mattino o a metà mattina, da basso a medio se parte nel pomeriggio. Varanasi ha molta nebbia e Delhi può avere poca visibilità nelle prime ore. Un volo pomeridiano riduce il rischio diretto, ma può avere ritardi per la rotazione dell’aereo o per la congestione lasciata dai voli del mattino. Controlla il volo dalla mattina e tieni almeno 4–6 ore di margine prima del volo internazionale.",
  "rientro10": "Rientro Delhi → Milano del 10 gennaio: rischio medio. L’orario è dopo la finestra più critica del mattino, ma un volo internazionale può avere ritardi a catena o cancellazioni se l’aeroporto di Delhi è stato fermo la mattina, o se il volo da Varanasi del 9 arriva tardi. La soluzione più prudente è un volo Varanasi → Delhi del primo pomeriggio del 9 e dormire a Delhi la notte del 9 (nel programma c’è già)."
 },
 "tariffe": [
  {
   "citta": "Delhi",
   "mezzo": "Auto rickshaw",
   "tratta": "Corsa breve 2-3 km",
   "min": 36,
   "max": 47,
   "conf": "alta",
   "fonte": "transport.delhi.gov.in",
   "regola": "Con il tassametro: 30 ₹ i primi 1,5 km, poi 11 ₹ al km (tariffa ufficiale di Delhi). Con bagagli o attese può costare di più. Se non vuole il tassametro, fissa il prezzo prima di salire.",
   "per": "corsa"
  },
  {
   "citta": "Delhi",
   "mezzo": "Taxi con tassametro",
   "tratta": "Corsa breve 2-3 km",
   "min": 57,
   "max": 80,
   "conf": "media",
   "fonte": "metercalculator.in",
   "regola": "Taxi non climatizzato: 40 INR per il primo km e 17 INR/km successivi; taxi climatizzato: 20 INR/km dopo il primo km. Uso del tassametro raccomandato.",
   "per": "corsa"
  },
  {
   "citta": "Delhi",
   "mezzo": "Uber/Ola",
   "tratta": "Aeroporto T3 -> centro (Connaught Place)",
   "min": 600,
   "max": 950,
   "conf": "alta",
   "fonte": "uber.com",
   "regola": "Il prezzo si vede nell’app prima di partire. Possibili pedaggi e commissioni aeroportuali.",
   "per": "corsa"
  },
  {
   "citta": "Delhi",
   "mezzo": "Taxi prepagato aeroportuale",
   "tratta": "Aeroporto T3 -> centro (Connaught Place)",
   "min": 300,
   "max": 500,
   "conf": "media",
   "fonte": "delhigpt.in",
   "regola": "Prezzo fisso concordato alla biglietteria prepagata prima della partenza; possono aggiungersi bagagli, servizio e supplemento notturno.",
   "per": "corsa"
  },
  {
   "citta": "Jaisalmer",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Stazione o centro -> hotel / Forte",
   "min": 100,
   "max": 250,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Jaisalmer",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Corsa breve 2-3 km",
   "min": 80,
   "max": 200,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Jodhpur",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Stazione o centro -> hotel / Forte Mehrangarh",
   "min": 100,
   "max": 300,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Jodhpur",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Corsa breve 2-3 km",
   "min": 80,
   "max": 200,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Udaipur",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Aeroporto -> centro / City Palace",
   "min": 500,
   "max": 900,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Udaipur",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Corsa breve 2-3 km",
   "min": 80,
   "max": 200,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Jaipur",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Aeroporto -> centro",
   "min": 350,
   "max": 700,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Jaipur",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Corsa breve 2-3 km",
   "min": 80,
   "max": 200,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Agra",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Stazione -> Taj Mahal / Fatehabad Road",
   "min": 150,
   "max": 350,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Agra",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Corsa breve 2-3 km",
   "min": 80,
   "max": 200,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Varanasi",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Aeroporto -> Cantt / zona ghat",
   "min": 400,
   "max": 900,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Varanasi",
   "mezzo": "Auto rickshaw / tuk-tuk",
   "tratta": "Corsa breve 2-3 km",
   "min": 80,
   "max": 200,
   "conf": "bassa",
   "fonte": "",
   "regola": "",
   "per": "corsa"
  },
  {
   "citta": "Varanasi",
   "mezzo": "Barca condivisa sul Gange",
   "tratta": "Alba, 30-60 minuti",
   "min": 250,
   "max": 500,
   "conf": "media",
   "fonte": "banarasbhraman.com",
   "regola": "Prezzo per persona; concordare durata, percorso e prezzo prima di salire. Le fonti indicano 250-500 INR a persona per la corsa condivisa all'alba.",
   "per": "persona"
  },
  {
   "citta": "Varanasi",
   "mezzo": "Barca privata a remi",
   "tratta": "Alba, circa 1 ora, intera barca",
   "min": 1200,
   "max": 2500,
   "conf": "media",
   "fonte": "banarasbhraman.com",
   "regola": "Prezzo per barca, non per persona; concordare durata, punto di partenza e ritorno prima della partenza.",
   "per": "barca"
  },
  {
   "citta": "Varanasi",
   "mezzo": "Barca privata a motore",
   "tratta": "Alba, 45-60 minuti, intera barca",
   "min": 3000,
   "max": 4000,
   "conf": "media",
   "fonte": "kashidhamtourstravel.com",
   "regola": "Prezzo per barca; per 3 persone può essere una scelta comoda ma più costosa della barca a remi.",
   "per": "barca"
  }
 ],
 "prezzi": [
  {
   "voce": "Chai",
   "min": 10,
   "max": 30
  },
  {
   "voce": "Pasto di strada semplice",
   "min": 50,
   "max": 150
  },
  {
   "voce": "Bottiglia d'acqua da 1 litro",
   "min": 20,
   "max": 40
  }
 ],
 "truffe": [
  {
   "citta": "Delhi",
   "cosa": "Autista o “guida” che dichiara che l'hotel, il museo o il negozio previsto è chiuso e propone una sosta in un emporio/tailor.",
   "come": "Non seguire la deviazione; verificare telefonicamente o in app l'apertura, insistere sulla destinazione e pagare solo la corsa concordata."
  },
  {
   "citta": "Delhi",
   "cosa": "Tuk-tuk senza tassametro che chiede una tariffa molto alta per una tratta breve.",
   "come": "Usare Uber/Ola quando possibile; altrimenti chiedere il prezzo prima, usare un tassametro o prendere un auto rickshaw dal prepaid booth."
  },
  {
   "citta": "Delhi",
   "cosa": "Falsi uffici turistici o agenti che chiedono di prepagare tour, biglietti o transfer.",
   "come": "Prenotare solo tramite operatori verificati, non pagare in contanti per servizi non confermati e conservare ricevute."
  },
  {
   "citta": "Jaisalmer",
   "cosa": "Safari nel deserto venduto con prezzo basso ma con supplementi per cammello, jeep, musica, cena o ritorno.",
   "come": "Chiedere l'elenco scritto di cosa è incluso, il prezzo totale finale e le condizioni di cancellazione prima di pagare."
  },
  {
   "citta": "Jaisalmer",
   "cosa": "“Guida” non richiesta che accompagna nei templi o nei negozi e chiede una commissione.",
   "come": "Dichiarare subito che non si desidera una guida e non entrare in negozi proposti dall'autista."
  },
  {
   "citta": "Jaisalmer",
   "cosa": "Prezzo della barca o dell'escursione cambiato al rientro.",
   "come": "Fissare il prezzo totale, la durata e il punto di rientro prima della partenza; pagare l'acconto solo a un operatore identificabile."
  },
  {
   "citta": "Jodhpur",
   "cosa": "Tuk-tuk che propone un “tour della città blu” e devia verso negozi di tessuti, spezie o tappeti.",
   "come": "Concordare itinerario e durata prima, rifiutare le soste commerciali e pagare solo al termine se il percorso è rispettato."
  },
  {
   "citta": "Jodhpur",
   "cosa": "Biglietti o “donazioni” richiesti per accedere a aree non ufficiali.",
   "come": "Acquistare solo biglietti presso biglietterie ufficiali e non pagare denaro non documentato."
  },
  {
   "citta": "Jodhpur",
   "cosa": "Prezzo dell'auto rickshaw aumentato dopo la corsa, soprattutto per tratte verso il forte o la stazione.",
   "come": "Fissare il prezzo totale prima, fotografare la targa o usare un'app quando disponibile."
  },
  {
   "citta": "Udaipur",
   "cosa": "Barca sul lago Pichola venduta come “privata” ma poi condivisa con altri turisti.",
   "come": "Concordare per iscritto o verbalmente il numero di passeggeri, la durata e il prezzo totale prima di salire."
  },
  {
   "citta": "Udaipur",
   "cosa": "Deviazione verso negozi di miniature, gioielli o tessuti durante il trasferimento.",
   "come": "Dire esplicitamente “no shopping” e non accettare soste non incluse nel prezzo."
  },
  {
   "citta": "Udaipur",
   "cosa": "Biglietti o transfer venduti come “ufficiali” presso la stazione o fuori dalle attrazioni.",
   "come": "Acquistare presso sportelli ufficiali o operatori verificati; non pagare in contanti senza ricevuta."
  },
  {
   "citta": "Jaipur",
   "cosa": "Tuk-tuk che propone un giro economico ma include soste obbligatorie in negozi.",
   "come": "Concordare itinerario, durata e assenza di soste commerciali prima della partenza."
  },
  {
   "citta": "Jaipur",
   "cosa": "Falsi biglietti o “guide” presso Amber Fort o Hawa Mahal.",
   "come": "Acquistare solo presso biglietterie ufficiali e non consegnare passaporto o denaro a sconosciuti."
  },
  {
   "citta": "Jaipur",
   "cosa": "Prezzo dell'auto rickshaw aumentato dopo la corsa.",
   "come": "Fissare il prezzo totale prima, usare il tassametro se disponibile o prenotare tramite app."
  },
  {
   "citta": "Agra",
   "cosa": "Autista che propone un “Taj view point” o un negozio di marmo prima del Taj Mahal.",
   "come": "Rifiutare le deviazioni e andare direttamente al cancello/parcheggio ufficiale; non pagare per punti di vista non richiesti."
  },
  {
   "citta": "Agra",
   "cosa": "Vendita di oggetti “antichi” o marmo con prezzi molto alti e sconti fasulli.",
   "come": "Non acquistare oggetti costosi senza fattura, certificato e possibilità di verifica."
  },
  {
   "citta": "Agra",
   "cosa": "Richiesta di commissioni extra per scarpe, copriscarpe o guida presso il Taj Mahal.",
   "come": "Usare solo servizi ufficiali e conservare i biglietti; chiedere sempre il prezzo prima."
  },
  {
   "citta": "Varanasi",
   "cosa": "Barcaiolo che aumenta il prezzo a metà corsa o chiede soldi per “riti” o benedizioni.",
   "come": "Fissare prezzo, durata e percorso prima; non accettare richieste di denaro aggiuntivo non concordate."
  },
  {
   "citta": "Varanasi",
   "cosa": "Falsi “pandit” o guide che chiedono denaro per cerimonie lungo i ghat.",
   "come": "Non partecipare a cerimonie non richieste e non consegnare denaro o oggetti personali."
  },
  {
   "citta": "Varanasi",
   "cosa": "Tuk-tuk che dichiara che l'hotel o il ghat è chiuso e devia verso un negozio.",
   "come": "Verificare telefonicamente l'hotel, insistere sulla destinazione e non seguire la deviazione."
  }
 ],
 "pianoB": [
  {
   "id": "volo-9-1",
   "titolo": "Il volo Varanasi → Delhi del 9 gennaio salta o ritarda molto",
   "passi": [
    "Chiama l’agenzia: ha prenotato l’auto e l’hotel di Delhi e può aiutarvi a riorganizzare.",
    "Apri l’app della compagnia: se c’è un altro volo Varanasi–Delhi lo stesso giorno, chiedi la riprotezione gratuita.",
    "Se non c’è, guarda i treni Varanasi–Delhi (Vande Bharat, Shatabdi, Rajdhani: circa 8–12 ore, da verificare). Si prenota su IRCTC; per i turisti stranieri esiste la «Foreign Tourist Quota» (serve il passaporto; la ricerca indica un sovrapprezzo e commissioni, da verificare).",
    "L’auto con autista (12–16 ore o più) è l’ultima scelta.",
    "Avvisa l’hotel di Delhi del ritardo.",
    "Il rientro internazionale è il giorno dopo: chiedi subito alla compagnia cosa succede. Il volo di Varanasi e quello per Milano sono nella stessa prenotazione (la trovi in Kit → Voli): se il primo salta o ritarda, al banco della compagnia chiedi subito di essere riprotetti anche sul rientro, e chiedi per iscritto cosa fanno per hotel e bagaglio."
   ],
   "costi": "Treno: tariffa normale più il sovrapprezzo per i turisti (da verificare). Auto privata: da chiedere all’agenzia; non ho una tariffa affidabile.",
   "fonte": "irctc.co.in",
   "conf": "media"
  },
  {
   "id": "treno-6-1",
   "titolo": "Il treno notturno Agra → Varanasi del 6 gennaio salta o ritarda molto",
   "passi": [
    "Chiama l’agenzia: il vagone l’ha prenotato lei e può chiedere un altro treno.",
    "Controlla subito lo stato del treno su IRCTC o Rail Connect.",
    "Un volo da Agra di solito non è un’opzione: la ricerca dice che Agra non ha voli di linea regolari (da verificare). Le alternative sono Delhi (circa 4–6 ore di auto, poi volo per Varanasi) oppure Lucknow.",
    "L’auto diretta Agra–Varanasi richiede 10–14 ore o più: solo con un autista affidabile e, se serve, una notte di sosta.",
    "Se il ritardo è contenuto, aspetta in hotel o in stazione e monitora il treno: non comprare alternative costose prima di sapere quanto è lungo il ritardo.",
    "Avvisa l’agenzia e l’hotel di Varanasi: la guida del 7 gennaio parte dall’arrivo."
   ],
   "costi": "Non ho tariffe affidabili per auto privata o voli alternativi: chiedi un preventivo scritto all’agenzia.",
   "fonte": "irctc.co.in",
   "conf": "media"
  },
  {
   "id": "rientro-10-1",
   "titolo": "Perdi il volo di rientro Delhi → Milano del 10 gennaio",
   "passi": [
    "Contatta subito Air India (numero sul biglietto o nell’app) o chi ha emesso il biglietto, se possibile prima dell’orario di partenza, e chiedi di essere messo sul primo volo disponibile.",
    "Se hai perso il volo per il ritardo di un volo precedente della stessa prenotazione, chiedi per iscritto la riprotezione e un documento che spieghi il ritardo.",
    "Se il motivo è la nebbia o una causa esterna, chiedi cambio, riprotezione o rimborso secondo la tariffa: il rimborso non è automatico.",
    "Poi chiama l’assicurazione (il numero è nella Scheda SOS) e conserva documenti, ricevute e referti delle spese in più.",
    "Se devi dormire, scegli un hotel con cancellazione gratuita e tieni la fattura."
   ],
   "costi": "Dipende dal biglietto e dalla causa: non ho una regola di rimborso verificata.",
   "fonte": "americanexpress.com",
   "conf": "media"
  }
 ]
,
 "salute": {
 "consultato": "2026-12-16",
 "fonti": "CDC (Travelers’ Health e Yellow Book)",
 "vaccini": [
  {
   "nome": "Epatite A",
   "racc": "consigliata",
   "tempo": "circa 2 settimane dopo la prima dose",
   "senso": true,
   "nota": "Anche una sola dose a pochi giorni dalla partenza dà una protezione parziale.",
   "fonte": "CDC",
   "conf": "alta"
  },
  {
   "nome": "Febbre tifoide",
   "racc": "consigliata",
   "tempo": "circa 1–2 settimane (iniezione)",
   "senso": true,
   "nota": "Consigliata anche per viaggi brevi.",
   "fonte": "CDC Yellow Book",
   "conf": "media"
  },
  {
   "nome": "Morbillo (MPR)",
   "racc": "consigliata",
   "tempo": "circa 2 settimane",
   "senso": true,
   "nota": "Per chi non è già coperto.",
   "fonte": "CDC",
   "conf": "alta"
  },
  {
   "nome": "Tetano-difterite-pertosse",
   "racc": "da aggiornare",
   "tempo": "circa 1 settimana per un richiamo",
   "senso": true,
   "nota": "È una vaccinazione di routine: basta che sia in regola.",
   "fonte": "CDC Yellow Book",
   "conf": "media"
  },
  {
   "nome": "Epatite B",
   "racc": "consigliata",
   "tempo": "il ciclo completo richiede settimane o mesi (esiste uno schema accelerato)",
   "senso": false,
   "nota": "Serve solo se non sei già vaccinato.",
   "fonte": "CDC Yellow Book",
   "conf": "media"
  },
  {
   "nome": "Rabbia",
   "racc": "da valutare",
   "tempo": "lo schema prima dell’esposizione richiede circa 1 settimana",
   "senso": false,
   "nota": "In un viaggio tra le città il rischio viene da cani e scimmie.",
   "fonte": "CDC Yellow Book",
   "conf": "media"
  },
  {
   "nome": "Covid-19",
   "racc": "consigliata",
   "tempo": "circa 1–2 settimane",
   "senso": false,
   "nota": "Per chi non ha il richiamo aggiornato.",
   "fonte": "CDC Yellow Book",
   "conf": "media"
  }
 ],
 "stomaco": {
  "portare": [
   "Sali per la reidratazione",
   "Loperamide (ferma la diarrea per qualche ora)",
   "Gel disinfettante per le mani"
  ],
  "regole": [
   "Solo acqua in bottiglia sigillata, anche per lavarsi i denti.",
   "Niente ghiaccio di cui non conosci l’origine.",
   "Frutta che sbucci tu.",
   "Cibo ben cotto e caldo; prudenza con il cibo di strada."
  ],
  "allarme": "Se hai febbre alta, sangue nelle feci o la diarrea dura più di due giorni, serve assistenza sanitaria: non aspettare."
 },
 "aria": {
  "testo": "A metà dicembre l’aria era molto cattiva: a Delhi l’indice AQI è stato circa 337 il 10/12 (con zone sopra 400) e circa 201 il 16/12; a Varanasi circa 182 il 16/12. Per Agra non ho trovato dati. Cambia di giorno in giorno.",
  "mascherina": "Una mascherina FFP2 o N95 ben aderente aiuta nei giorni peggiori.",
  "fonte": "Business Standard, AQI.in, IQAir",
  "conf": "media"
 },
 "morso": [
  "Lava subito la ferita con acqua e sapone, a lungo.",
  "Vai lo stesso giorno in una struttura sanitaria per la profilassi dopo il morso: non aspettare di tornare in Italia.",
  "Se hai un’assicurazione, chiama prima la sua centrale operativa, perché spesso senza quella telefonata le cure non vengono rimborsate.",
  "Non accarezzare né dare da mangiare a cani e scimmie."
 ],
 "farmaci": [
  "Portali nella confezione originale e nel bagaglio a mano.",
  "Tieni con te la ricetta o un certificato in inglese.",
  "Se contengono sostanze stupefacenti o psicotrope serve un permesso a parte: controlla il foglietto illustrativo."
 ]
}
};
if (typeof module !== "undefined" && module.exports) module.exports = UTILE_DATI; else root.UTILE_DATI = UTILE_DATI;
})(typeof window !== "undefined" ? window : globalThis);
