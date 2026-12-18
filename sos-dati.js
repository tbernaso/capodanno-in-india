/* sos-dati.js · numeri di emergenza, Ambasciata e ospedali. Sono dati PUBBLICI (nessun dato personale: quelli stanno nell'impostazione «sos:<persona>», solo sui telefoni dei tre viaggiatori).
   Fonte: ricerche del 2026-12-02 (P2 e P2b) su siti ufficiali (Incredible India, India.gov.in, Ambasciata d'Italia, Viaggiare Sicuri, siti degli ospedali). «verif» = non confermato: l'app lo scrive «Da verificare».
   Ospedali: i numeri vengono dal file p2b-risposta.json, non sono ricopiati a mano. Per Jaisalmer c'e' solo una pista (ospedale pubblico, senza telefono). */
(function (root) {
"use strict";
const SOS_DATI = {
 "consultato": "2026-12-02",
 "citta": [
  "Delhi",
  "Jaisalmer",
  "Jodhpur",
  "Udaipur",
  "Jaipur",
  "Agra",
  "Varanasi"
 ],
 "numeri": [
  {
   "n": "112",
   "nome": "Emergenza (numero unico)",
   "nota": "Polizia, ambulanza e vigili del fuoco. Funziona anche dai telefoni stranieri collegati alla rete indiana."
  },
  {
   "n": "100",
   "nome": "Polizia",
   "nota": "Il 112 è comunque il numero unico."
  },
  {
   "n": "101",
   "nome": "Vigili del fuoco",
   "nota": "Il 112 è comunque il numero unico."
  },
  {
   "n": "102",
   "nome": "Ambulanza",
   "nota": "Servizio nazionale di ambulanze. Il 112 è comunque il numero unico."
  },
  {
   "n": "1363",
   "nome": "Linea per i turisti",
   "nota": "Attiva 24 ore su 24, in 12 lingue tra cui l’italiano (fonte: Ministero del Turismo indiano). Da un telefono straniero prova prima 1363; se non parte usa il numero lungo.",
   "alt": "1800111363"
  },
  {
   "n": "1091",
   "nome": "Donne in difficoltà",
   "nota": "Per un pericolo immediato chiama comunque il 112."
  },
  {
   "n": "1073",
   "nome": "Incidenti stradali",
   "nota": "Segnalazione di incidenti sulle strade. Per un'urgenza chiama il 112."
  }
 ],
 "ambasciata": {
  "nome": "Ambasciata d’Italia a New Delhi",
  "indirizzo": "50-E Chandragupta Marg, Chanakyapuri, New Delhi 110021, India",
  "tel": "+91 11 26114355",
  "telEmergenza": "+91 9810158737",
  "email": "ambasciata.newdelhi@esteri.it",
  "sito": "https://ambnewdelhi.esteri.it/it/",
  "nota": "Segue anche Rajasthan e Uttar Pradesh, quindi tutte le tappe. Il numero fuori orario è per emergenze vere (arresto, incidente grave, minaccia alla sicurezza): per il resto, orario d’ufficio."
 },
 "assicurazione": {
 "fonte": "Estratto delle condizioni di polizza della Carta Platino American Express, versione 01/2025",
 "stato": "Tommaso ha chiamato American Express ed è coperto. Con la Carta è pagato il volo di andata.",
 "chi_nota": "Giuditta e Davide non hanno la carta: Giuditta ha una polizza sua (sotto), Davide ne farà una.",
 "tel": "+39 06 72282",
 "sinistri": "https://www.americanexpress.it/sinistri",
 "passi": [
  "Chiama American Express al +39 06 72282 appena succede, prima di prenotare cure o trasferimenti: i costi di assistenza e spese mediche devono essere approvati prima dall’assicurazione.",
  "Se è un’emergenza grave chiama prima il 112; poi avvisa l’assicurazione appena puoi.",
  "Tieni pronti il numero della Carta Platino e i documenti che provano il viaggio (biglietti, prenotazioni).",
  "Conserva fatture, referti e biglietti non usati. L’assicurazione può chiedere il nome del tuo medico in Italia e la storia clinica dei 12 mesi prima della prenotazione.",
  "Furto o smarrimento: denuncia alla polizia, al vettore o all’hotel e fatti dare il verbale scritto entro 48 ore. Se avevi lasciato le cose incustodite, non pagano.",
  "Ritardo o cancellazione: chiedi al vettore un documento che dica il ritardo e la causa, e tieni le ricevute.",
  "Valigia che non arriva: fatti fare il verbale in aeroporto (Property Irregularity Report).",
  "Ogni denuncia va presentata entro 30 giorni, anche online su americanexpress.it/sinistri."
 ],
 "chi": [
  "Chi ha la Carta Platino (o Platinum Credit) in corso di validità.",
  "I suoi familiari: il coniuge o partner che vive con lui e i figli sotto i 25 anni a suo carico.",
  "I titolari di una carta supplementare e i loro familiari.",
  "Un amico o compagno di viaggio che non rientra in queste categorie non è coperto."
 ],
 "condizioni": [
  "Il viaggio (trasporto e/o alloggio) deve essere stato pagato con la Carta; vale anche pagare con i punti Membership Rewards.",
  "Per questo viaggio: con la Carta è pagato il volo di andata (conta come trasporto). Voli interni, tour e alloggi no: annullamento e interruzione rimborsano quindi solo il volo di andata.",
  "Annullamento e interruzione rimborsano le spese del viaggio pagate con la Carta e non rimborsabili.",
  "Le spese durante il viaggio (ritardi, bagaglio) vanno pagate con la carta Amex; chi non è titolare può usare un altro mezzo di pagamento.",
  "La carta deve essere in regola con i pagamenti quando succede il fatto.",
  "È un’assicurazione «a secondo rischio»: paga solo ciò che non è già coperto da altre assicurazioni o previdenze pubbliche o private.",
  "Nessuna franchigia. Per le cure mediche l’assicurato deve avere meno di 80 anni."
 ],
 "coperture": [
  [
   "Spese mediche",
   "Fino a 5.000.000 € per cure, operazioni e ricovero. Compresi trasferimento in ospedale, rimpatrio dopo le cure e rientro di chi viaggia con te. Cure dentistiche d’urgenza fino a 1.500 €. Ricerca e soccorso fino a 150.000 €."
  ],
  [
   "Annullamento e interruzione",
   "Fino a 10.000 € a persona per viaggio, alloggio e attività pagati e non rimborsabili, se devi rinunciare o interrompere per malattia, infortunio o morte tua o di un parente stretto. Vale anche un ritardo di oltre 12 ore alla partenza dell’andata (sciopero, maltempo, guasto)."
  ],
  [
   "Ritardi e coincidenze",
   "Fino a 200 € a persona per trasporti, pasti e hotel se volo o treno sono in ritardo, cancellati o in overbooking, o se perdi una coincidenza, e non ti danno un’alternativa entro 4 ore. Non vale se rifiuti l’alternativa offerta o se non c’era tempo sufficiente per la coincidenza."
  ],
  [
   "Bagaglio in ritardo",
   "400 € se la valigia non arriva entro 4 ore, altri 400 € dopo 48 ore: solo per cose di prima necessità. Non vale sull’ultima tratta del volo di ritorno."
  ],
  [
   "Furto e smarrimento",
   "Fino a 3.000 € per viaggio, 750 € per oggetto e 750 € per denaro e documenti di viaggio."
  ],
  [
   "Infortuni",
   "75.000 € per morte o invalidità permanente; 425.000 € se l’infortunio avviene su una nave, un treno o un aereo (i taxi e i tuk-tuk non contano). Non vale su veicoli noleggiati privatamente."
  ],
  [
   "Responsabilità civile e tutela legale",
   "Fino a 1.000.000 € se causi un danno involontario a terzi; fino a 25.000 € all’anno per le spese legali se subisci un torto."
  ]
 ],
 "attivita": {
  "coperte": [
   "Giro in cammello",
   "Camminate, escursioni e trekking (escursioni fino a 4.000 m senza attrezzatura da arrampicata)",
   "Bicicletta (non in gara)",
   "Nuoto (non in acque libere)",
   "Canoa e remi (non in gara)",
   "Danza, cricket, corsa"
  ],
  "escluse": [
   "Giro o trekking in elefante",
   "Mongolfiera",
   "Sandboarding, dune surfing, dune buggy e quad",
   "Safari trekking organizzato",
   "Motoscafi",
   "Parapendio",
   "Rafting"
  ],
  "chiedere": [
   "Giro in jeep nel deserto: non è nell’elenco, ma «safari trekking organizzato» è tra gli esclusi.",
   "Barca a motore sul lago: i motoscafi sono esclusi.",
   "L’auto con autista dell’agenzia: gli infortuni sono esclusi sui «veicoli noleggiati privatamente»."
  ]
 },
 "esclusioni": [
  "Malattie o cure già note prima del viaggio, per esempio se negli ultimi 12 mesi sei stato ricoverato, se hai iniziato o cambiato una cura negli ultimi 3 mesi, se aspetti esami o interventi o hai controlli ogni 12 mesi o più spesso.",
  "Incidenti per alcol o droghe sopra i limiti del paese, partire contro il parere di un medico, non seguire le istruzioni dell’assicurazione.",
  "Stress, ansia e depressione senza il certificato di uno specialista; paura di volare.",
  "Viaggi in paesi dichiarati non sicuri dall’autorità governativa competente.",
  "Guerra e terrorismo (il terrorismo è coperto solo a bordo di un mezzo pubblico)."
 ]
},
 "assicurazioneGiuditta": {
  "titolo": "Assicurazione · Giuditta",
  "fonte": "Condizioni generali di assicurazione, edizione 05/2026",
  "stato": "Giuditta ha una polizza viaggio sua, valida dal 25/12/2026 all’11/01/2027.",
  "chi_nota": "Il numero di polizza e i nomi degli assicurati stanno nel frontespizio, che qui non c’è: salva il numero nella scheda di Giuditta. Davide non è coperto da questa polizza: ne farà una sua. Se anche Tommaso è tra gli assicurati lo dice il frontespizio.",
  "tel": "+39 02 23695862",
  "passi": [
   "Emergenza grave: prima il 112.",
   "Per qualsiasi cura medica chiama prima la Centrale Operativa al +39 02 23695862, aperta 24 ore su 24. Se non chiami, il rimborso arriva al massimo a 500 € (e al 70% se la spesa è sotto i 500 €), salvo che tu non fossi in grado di farlo per motivi gravi e documentabili.",
   "Tieni pronti numero di polizza, dati anagrafici, codice fiscale e recapito.",
   "L’ospedale viene pagato direttamente solo se accetta; altrimenti anticipa tu e conserva ricevute e referti in originale.",
   "Furto o danno al bagaglio: denuncia alla polizia del posto e rapporto al vettore, all’hotel o all’agenzia entro 24 ore da quando te ne accorgi. Tieni la copia, con elenco e valore delle cose.",
   "Valigia che non arriva: fatti fare in aeroporto il verbale (Property Irregularity Report) e tieni gli scontrini originali.",
   "Telefono rubato o perso: avvisa l’operatore e fallo bloccare.",
   "Rimborso delle spese mediche: richiesta scritta entro 10 giorni dal rientro (cioè entro il 20/01). Bagaglio: avviso entro 30 giorni dal rientro."
  ],
  "chi": [
   "Chi è nominato nel frontespizio della polizza: Giuditta.",
   "Davide non è coperto da questa polizza. Per Tommaso guarda il frontespizio: la sua copertura sicura è l’Amex.",
   "Un compagno di viaggio conta solo per alcune prestazioni (per esempio l’interruzione del viaggio se si ammala), non è un assicurato."
  ],
  "condizioni": [
   "Vale per gli eventi tra 25/12/2026 e 11/01/2027; il viaggio finisce il 10/01. Le cure sono coperte anche se spese entro 30 giorni dal rientro (fino a 500 €).",
   "Nessuna franchigia.",
   "Spese mediche solo per malattia o infortunio improvvisi durante il viaggio e per cure urgenti. Non sono coperti controlli di routine, estetica, fisioterapia, allergie non pericolose per la vita.",
   "Se hai più polizze per lo stesso rischio, in caso di sinistro devi avvisare tutte le compagnie e dire a ciascuna il nome delle altre.",
   "Le ricevute servono: senza, il bagaglio si rimborsa al massimo al 50%.",
   "Per l’interruzione del viaggio per malattia serve una visita medica prima di interrompere."
  ],
  "coperture": [
   [
    "Spese mediche",
    "Fino a 1.000.000 € per malattia o infortunio. Cure dentistiche d’urgenza fino a 500 €. Cure entro 30 giorni dal rientro fino a 500 €."
   ],
   [
    "Assistenza e rientro",
    "Rimpatrio sanitario a costo effettivo. Ricerca e soccorso fino a 25.000 €. Biglietto di un familiare se il ricovero supera 72 ore, con alloggio fino a 150 € a notte per 5 notti. Rientro della salma."
   ],
   [
    "Bagaglio",
    "Fino a 2.000 € per danno, smarrimento o furto; per gli oggetti di alto valore (telefono, computer, macchina fotografica, orologio) al massimo 1.000 € in tutto. Soldi, carte, biglietti e passaporto non sono compresi."
   ],
   [
    "Bagaglio in ritardo",
    "Se arriva dopo almeno 6 ore: 200 € con le ricevute, 100 € senza. Non vale sul viaggio di ritorno."
   ],
   [
    "Interruzione del viaggio",
    "Rientro a casa, proseguimento del viaggio e alloggio in più, fino a 2.250 € (150 € a notte per 15 notti al massimo), se tu o chi viaggia con te vi ammalate gravemente, o per quarantena, o per malattia grave o morte di un familiare."
   ],
   [
    "Documenti",
    "Fino a 100 € per sostituire un documento rubato o perso (deve valere ancora almeno 6 mesi); 100 € anche per le chiavi."
   ],
   [
    "Servizi 24 ore",
    "Solo informazioni: medico o ospedale vicino, interprete, avvocato, aiuto per rifare i documenti, messaggi urgenti, aiuto a ricevere denaro da casa."
   ]
  ],
  "esclusioni": [
   "Non c’è l’annullamento del viaggio e non ci sono i ritardi: nessun rimborso se il volo salta, ritarda o perdi una coincidenza. Per il volo di andata vale solo l’Amex di Tommaso.",
   "Malattie o condizioni già note o prevedibili quando si è fatta la polizza.",
   "Incidenti per alcol o droghe (non i farmaci prescritti).",
   "Sport estremi e «attività ad alto rischio in generale», gare, quote sopra i 4.500 m. Cammello, elefante, jeep nel deserto, barca a motore e mongolfiera non sono nominati: chiedi alla compagnia prima di farli.",
   "Inquinamento dell’aria: è tra le esclusioni generali. Non so come lo applichino a un problema respiratorio causato dall’aria di Delhi: chiedilo.",
   "Viaggio contro lo sconsiglio del governo; guerra, disordini civili, rischio politico. Terrorismo e calamità naturali restano coperti solo per spese mediche e assistenza.",
   "Cose perse o dimenticate mentre le avevi con te; occhiali, lenti, apparecchi acustici e medicinali."
  ]
 },
 "unitaCrisi": {
  "nome": "Farnesina · Unità di Crisi",
  "tel": "+39 06 36225",
  "email": "unita.crisi@esteri.it",
  "nota": "Numero pubblicato da Viaggiare Sicuri per il Ministero degli Esteri e l’Unità di Crisi. Non risulta una linea diretta separata. In India usa anche il numero emergenze dell’Ambasciata e l’app «Dove siamo nel mondo»."
 },
 "ospedali": [
  {
   "citta": "Delhi",
   "nome": "Indraprastha Apollo Hospitals",
   "indirizzo": "Sarita Vihar, Delhi-Mathura Road, New Delhi 110076, India",
   "tel": "+91 11 26825555",
   "centralino": "+91 11 26925858",
   "altri": [
    [
     "Ambulanza",
     "+91 9958290198"
    ]
   ],
   "nota": "Pronto soccorso e centro trauma dichiarati attivi 24 ore su 24. Ha un servizio per i pazienti internazionali.",
   "verif": false
  },
  {
   "citta": "Delhi",
   "nome": "Max Super Speciality Hospital, Saket",
   "indirizzo": "1-2, Press Enclave Marg, Saket Institutional Area, Saket, New Delhi 110017, India",
   "tel": "+91 11 40632004",
   "centralino": "+91 11 26515050",
   "altri": [
    [
     "24 ore",
     "+91 9268880303"
    ]
   ],
   "nota": "Pronto soccorso 24 ore su 24 dichiarato. Ha servizi per i pazienti internazionali.",
   "verif": false
  },
  {
   "citta": "Delhi",
   "nome": "Sir Ganga Ram Hospital",
   "indirizzo": "Sir Ganga Ram Hospital Marg, Rajinder Nagar, New Delhi 110060, India",
   "tel": "+91 11 42251097",
   "centralino": "+91 11 42254000",
   "altri": [
    [
     "Ambulanza",
     "+91 11 42253030"
    ]
   ],
   "nota": "Pronto soccorso e helpline 24 ore su 24 dichiarati.",
   "verif": false
  },
  {
   "citta": "Jaisalmer",
   "nome": "Jawahar Hospital (pubblico)",
   "indirizzo": "",
   "tel": "",
   "centralino": "",
   "altri": [],
   "nota": "Ospedale pubblico, non verificato per i turisti: non ho trovato il telefono. Chiedi all’hotel o alla guida la clinica più vicina e chiama il 112.",
   "verif": true
  },
  {
   "citta": "Jodhpur",
   "nome": "Medipulse Hospital",
   "indirizzo": "E4, MIA, Basni II Phase, opposite AIIMS Link Road, Jodhpur, Rajasthan 342005, India",
   "tel": "+91 8239345630",
   "centralino": "+91 8239345635",
   "altri": [],
   "nota": "Pronto soccorso, terapia intensiva e trauma 24 ore su 24 dichiarati.",
   "verif": false
  },
  {
   "citta": "Jodhpur",
   "nome": "Suncity Hospital",
   "indirizzo": "Plot No. 306-309, Paota Main Road, Jodhpur, Rajasthan 342010, India",
   "tel": "+91 291 2545455",
   "centralino": "",
   "altri": [],
   "nota": "Pronto soccorso dichiarato 24 ore su 24 (fonte meno sicura delle altre).",
   "verif": true
  },
  {
   "citta": "Udaipur",
   "nome": "Geetanjali Medical College & Hospital",
   "indirizzo": "Hiranmagri Extension, Manwakhera, NH-8 Bypass, near Eklingpura Chouraha, Udaipur, Rajasthan 313002, India",
   "tel": "+91 8003098718",
   "centralino": "+91 294 2500000",
   "altri": [],
   "nota": "Grande ospedale. Il numero di emergenza è diverso dal centralino. Le coordinate trovate sono discordanti: usa «Cerca su Maps» e controlla la posizione del pronto soccorso.",
   "verif": false
  },
  {
   "citta": "Jaipur",
   "nome": "Raghuraj Hospital",
   "indirizzo": "C-26, Vande Mataram Road, opposite ISKCON Temple Road, near Hotel Hyatt Regency, Krishna Sagar Colony, Mansarovar, Jaipur, Rajasthan 302020, India",
   "tel": "+91 9602427900",
   "centralino": "+91 141 4373772",
   "altri": [],
   "nota": "Pronto soccorso 24 ore su 24 dichiarato, quartiere Mansarovar. Il numero indicato come pronto soccorso è il contatto principale: da verificare. Per un trauma grave chiama il 112.",
   "verif": true
  },
  {
   "citta": "Agra",
   "nome": "Pushpanjali Hospital & Research Centre",
   "indirizzo": "Pushpanjali Palace, Delhi Gate Road, Hariparwat, Professors Colony, Civil Lines, Agra, Uttar Pradesh 282002, India",
   "tel": "+91 7505400400",
   "centralino": "+91 562 4024000",
   "altri": [],
   "nota": "Pronto soccorso e trauma 24 ore su 24 dichiarati. Sta in zona Delhi Gate / Civil Lines, non vicino al Taj Mahal.",
   "verif": false
  },
  {
   "citta": "Varanasi",
   "nome": "Heritage Hospitals",
   "indirizzo": "Heritage Hospitals, Lanka, Varanasi 221005, Uttar Pradesh, India",
   "tel": "+91 9984948016",
   "centralino": "+91 542 7181911",
   "altri": [
    [
     "Ambulanza",
     "+91 542 7181934"
    ]
   ],
   "nota": "Pronto soccorso e terapia intensiva 24 ore su 24 dichiarati. Zona Lanka, verso i ghat meridionali.",
   "verif": false
  },
  {
   "citta": "Varanasi",
   "nome": "Heritage IMS Hospital",
   "indirizzo": "NH-2, GT Road Bypass, Bhadwar, Varanasi 221311, Uttar Pradesh, India",
   "tel": "+91 7408602222",
   "centralino": "",
   "altri": [],
   "nota": "Pronto soccorso 24 ore su 24 dichiarato; ha una pagina per i pazienti internazionali. Sta sulla tangenziale (GT Road bypass), lontano dai ghat.",
   "verif": false
  }
 ]
};
if (typeof module !== "undefined" && module.exports) module.exports = SOS_DATI; else root.SOS_DATI = SOS_DATI;
})(typeof window !== "undefined" ? window : globalThis);
