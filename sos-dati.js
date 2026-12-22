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
