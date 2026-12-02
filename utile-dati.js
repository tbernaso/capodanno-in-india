/* utile-dati.js · dati PUBBLICI per la scheda «Utile»: clima (P3), tariffe, prezzi equi e truffe (P6), piano B.
   Niente numeri di volo, orari dei voli, codici o numeri di telefono: voli e contatti restano in Supabase («riservato») e nelle pagine SOS e Kit.
   «conf: bassa» = la fonte non c'e' o non e' confermata: l'app scrive «Da verificare». Le temperature ci sono solo per Delhi (le altre citta' non le ha trovate nessuno).
   Correzione: auto rickshaw di Delhi 36-47 INR (calcolo sulla tariffa ufficiale), non 41-63 come nella ricerca. */
(function (root) {
"use strict";
const UTILE_DATI = {
 "consultato": "2026-12-02",
 "clima": [
  {
   "citta": "Delhi",
   "date": "26–27/12/2026 e 09/01/2027",
   "nebbia": "alta",
   "tmin": 9,
   "tmax": 24,
   "nota": "Strati: maglia termica leggera, felpa o pile e giacca antivento per mattina e sera; nei pomeriggi può bastare una camicia o t-shirt a maniche lunghe. Sciarpa utile contro freddo e smog.",
   "fonte": "Economic Times (articolo sull’inverno in corso, non una media storica)",
   "conf": "media"
  },
  {
   "citta": "Jaisalmer",
   "date": "28–30/12/2026",
   "nebbia": "bassa",
   "tmin": null,
   "tmax": null,
   "nota": "Deserto: forti escursioni termiche, notti fredde e giornate generalmente miti. Portare pile/giacca calda per sera e mattina, protezione solare e occhiali da sole per il giorno.",
   "fonte": "",
   "conf": "bassa"
  },
  {
   "citta": "Jodhpur",
   "date": "31/12/2026–01/01/2027",
   "nebbia": "bassa",
   "tmin": null,
   "tmax": null,
   "nota": "Inverno secco con notti fresche e giornate miti; strati leggeri, giacca per sera e protezione solare.",
   "fonte": "",
   "conf": "bassa"
  },
  {
   "citta": "Udaipur",
   "date": "01–02/01/2027",
   "nebbia": "bassa",
   "tmin": null,
   "tmax": null,
   "nota": "Notti fresche e giornate generalmente piacevoli; felpa o giacca leggera per mattina/sera, camicia per il pomeriggio.",
   "fonte": "",
   "conf": "bassa"
  },
  {
   "citta": "Jaipur",
   "date": "03–04/01/2027",
   "nebbia": "media",
   "tmin": null,
   "tmax": null,
   "nota": "Notti fredde e mattine possibili con foschia; giacca calda per alba/sera, strati leggeri per il giorno.",
   "fonte": "",
   "conf": "bassa"
  },
  {
   "citta": "Agra",
   "date": "05–06/01/2027",
   "nebbia": "alta",
   "tmin": null,
   "tmax": null,
   "nota": "Mattine molto fredde e possibili nebbie dense; giacca calda, sciarpa e strati; pomeriggi relativamente più miti.",
   "fonte": "IMD (India Meteorological Department)",
   "conf": "media"
  },
  {
   "citta": "Varanasi",
   "date": "07–09/01/2027",
   "nebbia": "alta",
   "tmin": null,
   "tmax": null,
   "nota": "Gennaio è il mese più freddo e umido della pianura gangetica: mattine molto fredde, nebbia frequente e possibili giornate grigie. Giacca calda, pile, sciarpa e strati; per l'alba sul Gange servono protezione dal freddo e dal vento sul fiume.",
   "fonte": "IMD (India Meteorological Department)",
   "conf": "media"
  }
 ],
 "nebbia": {
  "sintesi": "Tra fine dicembre e metà gennaio la nebbia fitta è un rischio concreto e ricorrente nell’India del nord, soprattutto su Delhi, Agra e Varanasi. Non c’è ogni giorno, ma negli ultimi inverni ha causato ritardi e cancellazioni di voli e ritardi di molte ore ai treni.",
  "ore": "Il momento peggiore va dalle 22 alle 10, con il picco tra le 5 e le 9. I voli del mattino sono i più esposti; quelli del pomeriggio meno, ma possono ereditare i ritardi a catena. I treni di notte e del mattino sono particolarmente vulnerabili.",
  "episodi": [
   {
    "data": "15.01.2024",
    "testo": "Delhi, nebbia fitta: l’aeroporto è rimasto fermo dalle 04 alle 10, con 463 ritardi e 87 cancellazioni in partenza.",
    "fonte": "Reuters"
   },
   {
    "data": "04.01.2025",
    "testo": "L’IMD segnala nebbia molto fitta su Delhi e parte dell’Uttar Pradesh, con visibilità zero anche ad Agra e Varanasi, e avverte di effetti su aeroporti e ferrovie.",
    "fonte": "IMD"
   },
   {
    "data": "28.12.2025",
    "testo": "Nebbia fitta nel nord: oltre 50 treni in ritardo; Delhi e Varanasi tra gli aeroporti a rischio.",
    "fonte": "DD News"
   },
   {
    "data": "29.12.2025",
    "testo": "Delhi: oltre 128 voli cancellati, 8 deviati e quasi 200 in ritardo; visibilità fino a 50 metri.",
    "fonte": "The Logical Indian"
   },
   {
    "data": "17.01.2026",
    "testo": "Delhi: nebbia fitta e ritardi a diversi voli.",
    "fonte": "Babushahi (fonte meno autorevole)"
   }
  ],
  "volo9": "Volo Varanasi → Delhi del 9 gennaio (nel pomeriggio): rischio moderato. Il pomeriggio è meno esposto del mattino, ma una nebbia al mattino a Varanasi o a Delhi può lasciare ritardi, cancellazioni o deviazioni. Controlla il volo dalla mattina.",
  "rientro10": "Rientro Delhi → Milano del 10 gennaio: rischio da moderato ad alto se c’è un episodio di nebbia fitta. Il volo parte dopo la finestra più critica del mattino, ma un volo internazionale può essere cancellato o in ritardo se l’aeroporto è stato fermo al mattino. Arriva con largo anticipo e tieni pronto un piano B con voli successivi."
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
    "Il rientro internazionale è il giorno dopo: chiedi subito alla compagnia cosa succede. Se le due prenotazioni sono separate (controlla in Kit → Voli), la compagnia NON vi protegge sul volo di rientro."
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
};
if (typeof module !== "undefined" && module.exports) module.exports = UTILE_DATI; else root.UTILE_DATI = UTILE_DATI;
})(typeof window !== "undefined" ? window : globalThis);
