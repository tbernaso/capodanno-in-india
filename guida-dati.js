/* guida-dati.js · schede dei luoghi, tappa per tappa.
   "programma" = viene dal PDF dell'agenzia (affidabile); "idea" = aggiunta nostra, da controllare. Niente prezzi, orari o date non confermate.
   "curiosita": [{ t, fonte, verificata }] resta vuoto finche' non c'e' una fonte. */
window.GUIDA = {
 "delhi": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci.",
  "inBreve": [
   [
    "Arrivo",
    "Atterraggio all’alba del 26 dicembre: un rappresentante dell’agenzia accompagna in hotel, con check-in subito."
   ],
   [
    "Due Delhi",
    "La città vecchia, con viuzze trafficate ed edifici addossati, costruita dai Moghul; e i quartieri moderni, progettati da Sir Edwin Lutyens all’inizio del Novecento."
   ],
   [
    "Guida",
    "Guida in italiano per due giorni: città vecchia il 26, parte nuova il 27."
   ],
   [
    "Mercato",
    "Il 27, dopo le visite, un’ora di mercato con la guida e poi libero."
   ],
   [
    "Ritorno",
    "Si torna a Delhi il 9 gennaio sera e il 10 si riparte per l’aeroporto."
   ]
  ],
  "luoghi": [
   {
    "id": "l-jama",
    "livello": "top",
    "origine": "programma",
    "nome": "Jama Masjid",
    "uno": "Una delle moschee più grandi del paese.",
    "perche": "Apre la visita alla città vecchia il 26 dicembre: il programma la indica come una delle moschee più grandi del paese.",
    "sapere": [
     "Si entra senza scarpe e con spalle e ginocchia coperte: calzini nello zaino.",
     "La città vecchia è un labirinto di viuzze: resta vicino alla guida."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · Benvenuti nel rumore"
     ]
    ],
    "q": "Jama Masjid, Delhi",
    "curiosita": [],
    "verifica": "orari e regole di ingresso."
   },
   {
    "id": "l-cittavecchia",
    "livello": "top",
    "origine": "programma",
    "nome": "La città vecchia a piedi",
    "uno": "Viuzze, edifici addossati, la Delhi dei Moghul.",
    "perche": "Escursione a piedi nella parte vecchia, che secondo il programma «vi proietterà nell’India vera».",
    "sapere": [
     "Vicoli stretti e affollati: borsa davanti e niente oggetti in mano.",
     "Se ti invitano in bottega, è un invito, non un obbligo."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · Benvenuti nel rumore"
     ]
    ],
    "q": "Chandni Chowk, Delhi",
    "curiosita": []
   },
   {
    "id": "l-forterosso",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Forte Rosso",
    "uno": "Un giro panoramico, da fuori.",
    "perche": "Nel programma è un giro panoramico: si vede dall’esterno, senza visita all’interno.",
    "sapere": [
     "Per entrare, chiedi alla guida: la visita interna non è prevista."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · Benvenuti nel rumore"
     ]
    ],
    "q": "Red Fort, Delhi",
    "curiosita": []
   },
   {
    "id": "l-rajghat",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Raj Ghat",
    "uno": "Il luogo della cremazione di Gandhi.",
    "perche": "Il memoriale dove fu cremato il Mahatma Gandhi, nella visita del 26 dicembre.",
    "sapere": [
     "È un luogo di raccoglimento: voce bassa e telefono in tasca."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · Benvenuti nel rumore"
     ]
    ],
    "q": "Raj Ghat, Delhi",
    "curiosita": [],
    "verifica": "regole di ingresso."
   },
   {
    "id": "l-lotus",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Lotus Temple",
    "uno": "Il tempio a forma di fiore di loto.",
    "perche": "Una tappa della visita del 26 dicembre, insieme al Bangla Sahib.",
    "sapere": [
     "È un luogo di culto: dentro si sta in silenzio."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · Benvenuti nel rumore"
     ]
    ],
    "q": "Lotus Temple, Delhi",
    "curiosita": [],
    "verifica": "orari e regole di ingresso."
   },
   {
    "id": "l-bangla",
    "livello": "top",
    "origine": "programma",
    "nome": "Bangla Sahib Gurudwara",
    "uno": "Il tempio sikh.",
    "perche": "Un tempio sikh nella visita del 26 dicembre.",
    "sapere": [
     "Si entra a capo coperto e senza scarpe: la guida indica dove lasciarle e come coprirsi."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · Benvenuti nel rumore"
     ]
    ],
    "q": "Gurudwara Bangla Sahib, Delhi",
    "curiosita": [],
    "verifica": "regole di ingresso e se prestano un copricapo."
   },
   {
    "id": "l-indiagate",
    "livello": "tempo",
    "origine": "programma",
    "nome": "India Gate",
    "uno": "L’arco in ricordo dei soldati indiani.",
    "perche": "Un arco commemorativo dedicato ai soldati indiani, nella Delhi nuova del 27 dicembre.",
    "sapere": [
     "Sta in un grande viale: si vede bene da lontano."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · Viali e minareti"
     ]
    ],
    "q": "India Gate, Delhi",
    "curiosita": []
   },
   {
    "id": "l-parlamento",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Parlamento e casa del Presidente",
    "uno": "Giro panoramico, in stile britannico.",
    "perche": "I palazzi del Parlamento e la casa del Presidente dell’India, in perfetto stile britannico, nel quartiere progettato da Sir Edwin Lutyens.",
    "sapere": [
     "È un giro panoramico dall’auto, non una visita."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · Viali e minareti"
     ]
    ],
    "q": "Rashtrapati Bhavan, Delhi",
    "curiosita": []
   },
   {
    "id": "l-qutub",
    "livello": "top",
    "origine": "programma",
    "nome": "Qutub Minar",
    "uno": "Il minareto che fece scuola.",
    "perche": "La costruzione iniziò nel 1199 per celebrare la vittoria sull’ultimo regno hindu ed è il prototipo di tutti i minareti dell’India, secondo il programma.",
    "sapere": [
     "Guarda gli intagli lungo tutta la torre."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · Viali e minareti"
     ]
    ],
    "q": "Qutub Minar, Delhi",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-humayun",
    "livello": "top",
    "origine": "programma",
    "nome": "Tomba di Humayun",
    "uno": "Marmo, cupola e giardino.",
    "perche": "Costruita nel 1565 per ospitare le spoglie del secondo imperatore moghul: alta 50 metri, a pianta quadrangolare, sormontata da una cupola di marmo a forma di bulbo.",
    "sapere": [
     "Il programma la ricorda come uno dei primi esempi di quell’architettura: ritroverai lo stesso stile ad Agra."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · Viali e minareti"
     ]
    ],
    "q": "Humayun's Tomb, Delhi",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-mercatodelhi",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Il mercato",
    "uno": "Un’ora con la guida, poi libero.",
    "perche": "Dopo le visite del 27 dicembre un giro esteso nel mercato per circa un’ora con la guida, poi in autonomia.",
    "sapere": [
     "Per comprare, si contratta: un «no, grazie» sorridente basta."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · Viali e minareti"
     ]
    ],
    "q": "Chandni Chowk, Delhi",
    "curiosita": []
   },
   {
    "id": "l-khari",
    "livello": "locale",
    "origine": "idea",
    "nome": "Khari Baoli, il mercato delle spezie",
    "uno": "Sacchi, profumi e carretti nella Vecchia Delhi.",
    "perche": "Un mercato all’ingrosso di spezie, frutta secca e tè, nella parte vecchia della città: poco da turisti, molto da vedere.",
    "sapere": [
     "Nell’aria c’è polvere di spezie: una sciarpa sul viso aiuta.",
     "Se vuoi comprare, chiedi piccole quantità."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · dopo il mercato"
     ]
    ],
    "q": "Khari Baoli, Delhi",
    "curiosita": [],
    "verifica": "come arrivarci e a che ora conviene."
   },
   {
    "id": "l-chandni",
    "livello": "locale",
    "origine": "idea",
    "nome": "Chandni Chowk e il cibo di strada",
    "uno": "Il bazar della Vecchia Delhi, mangiando in piedi.",
    "perche": "La strada principale del bazar della città vecchia, dove si mangia in strada: dolci fritti, parathas e chai.",
    "sapere": [
     "Mangia dove c’è coda di gente del posto e si cucina davanti a te.",
     "Acqua solo in bottiglia sigillata."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · dopo la città vecchia"
     ]
    ],
    "q": "Paranthe Wali Gali, Delhi",
    "curiosita": [],
    "verifica": "indirizzi precisi e cosa è consigliabile mangiare."
   },
   {
    "id": "l-lodhi",
    "livello": "locale",
    "origine": "idea",
    "nome": "Lodhi Garden",
    "uno": "Il parco dove i delhiti vanno a passeggiare.",
    "perche": "Un grande parco con antiche tombe tra gli alberi, frequentato da chi vive a Delhi: una pausa dal traffico.",
    "sapere": [
     "Va bene per una sosta tranquilla tra una visita e l’altra."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · dopo il mercato"
     ]
    ],
    "q": "Lodhi Garden, Delhi",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-dilli",
    "livello": "locale",
    "origine": "idea",
    "nome": "Dilli Haat",
    "uno": "Un mercato artigianale con cucina di molte regioni.",
    "perche": "Un mercato di artigianato con bancarelle di molte parti dell’India e cibi regionali.",
    "sapere": [
     "È un posto per comprare e assaggiare con calma, più ordinato dei bazar."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · dopo il mercato"
     ]
    ],
    "q": "Dilli Haat, Delhi",
    "curiosita": [],
    "verifica": "orari e ingresso."
   }
  ]
 },
 "jaisalmer": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci.",
  "inBreve": [
   [
    "La città d’oro",
    "Si chiama così per il colore che assumono gli edifici al tramonto. Il programma la definisce probabilmente la meta più affascinante dell’intero viaggio."
   ],
   [
    "Il 28",
    "Volo da Delhi, check-in nel pomeriggio, poi deserto in jeep e dromedario (incluso). Serata libera in centro."
   ],
   [
    "Il 29",
    "Una giornata di visita guidata con il forte, i templi e gli haveli."
   ],
   [
    "Il 30",
    "Giornata libera con auto a disposizione, senza guida: mercati, forte, deserto o spettacolo di danza."
   ],
   [
    "Il 31",
    "Partenza per Jodhpur: circa 6 ore di strada."
   ]
  ],
  "luoghi": [
   {
    "id": "l-jsforte",
    "livello": "top",
    "origine": "programma",
    "nome": "Forte di Jaisalmer",
    "uno": "Una fortezza dentro la città d’oro.",
    "perche": "Il programma lo indica come fortezza del XIII secolo, nel cuore della «città d’oro».",
    "sapere": [
     "Dentro il forte vive ancora gente, con case e negozi: rispetta gli spazi privati."
    ],
    "giorni": [
     [
      "day-2912",
      "29.12 · La pietra che si accende"
     ],
     [
      "day-3012",
      "30.12 · La giornata bianca"
     ]
    ],
    "q": "Jaisalmer Fort",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-haveli",
    "livello": "top",
    "origine": "programma",
    "nome": "Gli haveli",
    "uno": "Tre case di mercanti, ricamate nella pietra.",
    "perche": "Nella giornata di visita guidata del 29 dicembre: Nathmal Ji Ki Haveli, Salim Singh Ki Haveli e Patwon Ji Ki Haveli.",
    "sapere": [
     "Alcuni haveli sono ancora abitati.",
     "Guarda i balconi e le facciate da vicino."
    ],
    "giorni": [
     [
      "day-2912",
      "29.12 · La pietra che si accende"
     ]
    ],
    "q": "Patwon Ki Haveli, Jaisalmer",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-gadi",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Gadi Sagar",
    "uno": "Il lago della città.",
    "perche": "Una tappa della visita guidata del 29 dicembre.",
    "sapere": [
     "Nel programma è una sosta della giornata di visite."
    ],
    "giorni": [
     [
      "day-2912",
      "29.12 · La pietra che si accende"
     ]
    ],
    "q": "Gadisar Lake, Jaisalmer",
    "curiosita": []
   },
   {
    "id": "l-deserto",
    "livello": "top",
    "origine": "programma",
    "nome": "Deserto del Thar, in jeep e dromedario",
    "uno": "Il pomeriggio del 28, incluso.",
    "perche": "Il pomeriggio del 28 dicembre: giro in jeep e a dorso di dromedario nel deserto, tutto incluso. La serata è libera in centro.",
    "sapere": [
     "Porta una sciarpa per la sabbia e una giacca per la sera.",
     "Gli occhiali da sole servono."
    ],
    "giorni": [
     [
      "day-2812",
      "28.12 · Dal volo alle dune"
     ]
    ],
    "q": "Sam Sand Dunes, Jaisalmer",
    "curiosita": [],
    "verifica": "dove si va e a che ora si parte."
   },
   {
    "id": "l-jsliberoo",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Il giorno libero",
    "uno": "Con auto a disposizione, senza guida.",
    "perche": "Il 30 dicembre: mercati di Jaisalmer, il forte, oppure il deserto o uno spettacolo di danza, a scelta.",
    "sapere": [
     "L’auto resta con voi circa 8 ore al giorno, entro un raggio di 80 km."
    ],
    "giorni": [
     [
      "day-3012",
      "30.12 · La giornata bianca"
     ]
    ],
    "q": "Jaisalmer",
    "curiosita": []
   },
   {
    "id": "l-badabagh",
    "livello": "locale",
    "origine": "idea",
    "nome": "Bada Bagh",
    "uno": "Le cupole dei cenotafi, fuori città.",
    "perche": "Un complesso di cenotafi fuori dalla città, con cupole di pietra.",
    "sapere": [
     "È fuori dal centro: va aggiunto al giorno libero con l’auto."
    ],
    "giorni": [
     [
      "day-3012",
      "30.12 · giorno libero"
     ]
    ],
    "q": "Bada Bagh, Jaisalmer",
    "curiosita": [],
    "verifica": "distanza e orari."
   },
   {
    "id": "l-kuldhara",
    "livello": "locale",
    "origine": "idea",
    "nome": "Kuldhara",
    "uno": "Un villaggio abbandonato nel deserto.",
    "perche": "Un villaggio di pietra abbandonato, fuori da Jaisalmer: case senza tetto in mezzo alla sabbia.",
    "sapere": [
     "Anche questo va aggiunto al giorno libero con l’auto."
    ],
    "giorni": [
     [
      "day-3012",
      "30.12 · giorno libero"
     ]
    ],
    "q": "Kuldhara, Jaisalmer",
    "curiosita": [],
    "verifica": "orari e distanza."
   }
  ]
 },
 "jodhpur": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci.",
  "inBreve": [
   [
    "Capodanno",
    "Il 31 si arriva a Jodhpur dopo circa 6 ore di strada da Jaisalmer. La sera, camminata guidata nella città blu (opzionale ma inclusa)."
   ],
   [
    "Il 1 gennaio",
    "Mattina al forte Mehrangarh, poi partenza verso Udaipur con sosta al tempio di Ranakpur (circa 6 ore di strada)."
   ],
   [
    "Il 2",
    "Giornata a Udaipur: palazzo della città, tempio di Jagdish, giardino, scuola di miniature, barca sul lago e spettacolo di danza la sera."
   ],
   [
    "Il 3",
    "Volo da Udaipur a Jaipur."
   ],
   [
    "Le guide",
    "Guida in italiano un giorno a Jodhpur e un giorno a Udaipur."
   ]
  ],
  "luoghi": [
   {
    "id": "l-mehran",
    "livello": "top",
    "origine": "programma",
    "nome": "Forte Mehrangarh",
    "uno": "La «cittadella del Sole».",
    "perche": "Il forte evoca lo spirito dei Rathore, il clan rajput locale: cortili e palazzi con fregi delicati e musei con i tesori della famiglia reale. È ancora gestito dal Maharaja di Jodhpur.",
    "sapere": [
     "Sulla parete accanto alla Lahapol, la «Porta di ferro», il programma segnala 15 impronte di mani: i segni sati delle vedove del maharaja Man Singh.",
     "È su una collina: scarpe comode."
    ],
    "giorni": [
     [
      "day-0101",
      "01.01 · Il primo giorno, dall’alto"
     ]
    ],
    "q": "Mehrangarh Fort, Jodhpur",
    "curiosita": [],
    "verifica": "orari e se si sale a piedi o in auto."
   },
   {
    "id": "l-jaswant",
    "livello": "top",
    "origine": "programma",
    "nome": "Jaswant Thada",
    "uno": "Un monumento di marmo con il panorama.",
    "perche": "A nord di Mehrangarh: un monumento di marmo dedicato al popolare governatore Jaswant Singh II. Dall’altopiano roccioso si gode un panorama meraviglioso: per il programma è un punto perfetto per le foto.",
    "sapere": [
     "Il programma lo mette il 31 dicembre, all’arrivo."
    ],
    "giorni": [
     [
      "day-3112",
      "31.12 · Capodanno nella città blu"
     ]
    ],
    "q": "Jaswant Thada, Jodhpur",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-bluecity",
    "livello": "top",
    "origine": "programma",
    "nome": "La città blu a piedi",
    "uno": "Vicoli con case sfumate di azzurro e blu.",
    "perche": "Una camminata guidata serale, «opzionale incluso» dal programma, nei vicoli con le case dalle sfumature di azzurro e blu.",
    "sapere": [
     "Chiedi alla guida se si fa e a che ora.",
     "Il 31 è sera di Capodanno: potrebbero esserci più persone."
    ],
    "giorni": [
     [
      "day-3112",
      "31.12 · Capodanno nella città blu"
     ]
    ],
    "q": "Jodhpur Blue City",
    "curiosita": [],
    "verifica": "se si fa e a che ora si parte."
   },
   {
    "id": "l-ranakpur",
    "livello": "top",
    "origine": "programma",
    "nome": "Tempio giainista di Ranakpur",
    "uno": "Pilastri a non finire, nella valle Aravalli.",
    "perche": "Il programma lo definisce un luogo davvero magico, nella valle Aravalli: il tempio ha 1.444 pilastri, in un’architettura affascinante. La visita è inclusa.",
    "sapere": [
     "Si entra senza scarpe: calzini nello zaino.",
     "Spalle e ginocchia coperte."
    ],
    "giorni": [
     [
      "day-0101",
      "01.01 · Il primo giorno, dall’alto"
     ]
    ],
    "q": "Ranakpur Jain Temple",
    "curiosita": [],
    "verifica": "orari e regole di ingresso."
   },
   {
    "id": "l-udcity",
    "livello": "top",
    "origine": "programma",
    "nome": "City Palace di Udaipur",
    "uno": "La maestosa fortezza bianca.",
    "perche": "Il palazzo della città, una maestosa fortezza bianca. L’ingresso principale è la Tripolia, una porta a tre archi costruita nel 1725; il Gokhada Suraj, il Balcone del Sole, è il punto da cui i maharana si presentavano al popolo nei momenti difficili.",
    "sapere": [
     "Cerca il Balcone del Sole: il programma lo definisce uno spettacolo affascinante."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "City Palace, Udaipur",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-jagdish",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Tempio di Jagdish",
    "uno": "Il tempio di Vishnu.",
    "perche": "Un tempio del XVI secolo dedicato a Vishnu: per il programma è il più grande e bello di Udaipur.",
    "sapere": [
     "Si entra senza scarpe."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "Jagdish Temple, Udaipur",
    "curiosita": []
   },
   {
    "id": "l-sahelion",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Sahelion-ki-Bari",
    "uno": "Il giardino delle damigelle d’onore.",
    "perche": "Un giardino con numerose fontane in quattro piscine, chioschi cesellati ed elefanti: mostra il modo di vivere delle donne reali, che un tempo vi passeggiavano.",
    "sapere": [
     "Una pausa tranquilla nella giornata di visite."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "Saheliyon Ki Bari, Udaipur",
    "curiosita": []
   },
   {
    "id": "l-miniature",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Scuola di pittura in miniatura",
    "uno": "Gli artigiani al lavoro.",
    "perche": "Nel pomeriggio del 2 gennaio, con la possibilità di parlare con gli artigiani e imparare qualcosa su quest’arte tradizionale.",
    "sapere": [
     "Chiedi sempre prima di fotografare chi lavora."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "Udaipur miniature painting",
    "curiosita": []
   },
   {
    "id": "l-pichola",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Barca sul lago Pichola",
    "uno": "Il giro in barca è incluso.",
    "perche": "Il giro in barca sul lago Pichola, a Udaipur, è incluso nel programma.",
    "sapere": [
     "Fa parte del 2 gennaio."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "Lake Pichola, Udaipur",
    "curiosita": []
   },
   {
    "id": "l-bagore",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Bagore Ki Haveli",
    "uno": "Lo spettacolo di danza.",
    "perche": "La sera del 2 gennaio lo spettacolo di danza tipica locale, incluso.",
    "sapere": [
     "Meglio arrivare in anticipo per sedersi bene."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "Bagore Ki Haveli, Udaipur",
    "curiosita": [],
    "verifica": "orario di inizio."
   },
   {
    "id": "l-sardar",
    "livello": "locale",
    "origine": "idea",
    "nome": "Sardar Market e la torre dell’orologio",
    "uno": "Il mercato di Jodhpur, tra spezie e tessuti.",
    "perche": "Un mercato accanto alla torre dell’orologio, nel cuore della città vecchia: spezie, tessuti e dolci, con più gente del posto che turisti.",
    "sapere": [
     "È vicino alla città blu: si può abbinare alla camminata serale."
    ],
    "giorni": [
     [
      "day-3112",
      "31.12 · serata"
     ]
    ],
    "q": "Sardar Market, Jodhpur",
    "curiosita": [],
    "verifica": "orari e se è aperto la sera di Capodanno."
   },
   {
    "id": "l-toorji",
    "livello": "locale",
    "origine": "idea",
    "nome": "Toorji ka Jhalra",
    "uno": "Il pozzo a gradini nel centro.",
    "perche": "Un grande pozzo a gradini nel centro di Jodhpur, vicino al mercato.",
    "sapere": [
     "È vicino al Sardar Market."
    ],
    "giorni": [
     [
      "day-3112",
      "31.12 · serata"
     ]
    ],
    "q": "Toorji Ka Jhalra, Jodhpur",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-ambrai",
    "livello": "locale",
    "origine": "idea",
    "nome": "Ambrai Ghat",
    "uno": "Il City Palace visto dall’altra parte del lago.",
    "perche": "Una scalinata sulla riva del lago Pichola, di fronte al City Palace.",
    "sapere": [
     "Si arriva a piedi dalla città vecchia."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "Ambrai Ghat, Udaipur",
    "curiosita": [],
    "verifica": "orari e come arrivarci."
   },
   {
    "id": "l-fateh",
    "livello": "locale",
    "origine": "idea",
    "nome": "Fateh Sagar",
    "uno": "Il secondo lago di Udaipur.",
    "perche": "Un lago più grande e meno famoso del Pichola, con la passeggiata lungo le sponde.",
    "sapere": [
     "È un’idea per un’ora di tempo libero."
    ],
    "giorni": [
     [
      "day-0201",
      "02.01 · Udaipur, a pennello"
     ]
    ],
    "q": "Fateh Sagar Lake, Udaipur",
    "curiosita": [],
    "verifica": "distanza dal centro."
   }
  ]
 },
 "jaipur": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci.",
  "inBreve": [
   [
    "Come ci si muove",
    "Il 3 gennaio volo da Udaipur a Jaipur, poi giornata libera con auto. Il 5 si va ad Agra (circa 235 km e 6 ore) con sosta a Fatehpur Sikri; la notte del 6 si dorme in treno."
   ],
   [
    "Taj Mahal",
    "È chiuso il venerdì: noi ci andiamo martedì 5 gennaio, al tramonto, e mercoledì 6, all’alba, con guida in italiano."
   ],
   [
    "Guide",
    "Un giorno a Jaipur, Fatehpur Sikri e un giorno ad Agra, tutte in italiano."
   ],
   [
    "L’auto",
    "È a disposizione circa 8 ore al giorno, entro 80 km. Meglio non tenere l’autista oltre 10 ore."
   ],
   [
    "Il treno",
    "Notte del 6: treno da Agra a Varanasi, scompartimento esclusivo a 4 posti con aria condizionata."
   ]
  ],
  "luoghi": [
   {
    "id": "l-amber",
    "livello": "top",
    "origine": "programma",
    "nome": "Forte di Amber",
    "uno": "La vecchia capitale, a piedi.",
    "perche": "Il 4 gennaio si sale al forte a piedi. Una volta in cima si passeggia nell’enorme complesso di cortili e sale: molte stanze hanno dipinti murali, pietre preziose e specchi intarsiati nelle pareti.",
    "sapere": [
     "Si sale a piedi: scarpe comode.",
     "Lo Sheesh Mahal, la sala degli specchi, è il pezzo forte: la luce si riflette in centinaia di specchi."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · Geometrie regali"
     ]
    ],
    "q": "Amber Fort, Jaipur",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-hawa",
    "livello": "top",
    "origine": "programma",
    "nome": "Hawa Mahal",
    "uno": "Il Palazzo dei Venti, sosta breve.",
    "perche": "Una facciata elaborata dietro cui le dame di corte si nascondevano e spiavano la vita in strada. È una sosta breve sulla strada per Amber.",
    "sapere": [
     "Si fotografa da fuori: il traffico è fitto, attraversa con la guida."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · Geometrie regali"
     ]
    ],
    "q": "Hawa Mahal, Jaipur",
    "curiosita": []
   },
   {
    "id": "l-citypalace",
    "livello": "top",
    "origine": "programma",
    "nome": "City Palace",
    "uno": "Palazzi, giardini e cortili.",
    "perche": "Un complesso enorme, con palazzi, giardini e cortili, arte decorativa e portoni scolpiti. Il museo ospita le collezioni del palazzo: rari manoscritti, armature, costumi, tappeti e dipinti in miniatura.",
    "sapere": [
     "Se ti interessano le miniature o le armature, chiedi alla guida di rallentare nel museo."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · Geometrie regali"
     ]
    ],
    "q": "City Palace, Jaipur",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-jantar",
    "livello": "top",
    "origine": "programma",
    "nome": "Jantar Mantar",
    "uno": "L’osservatorio di Sawai Jai Singh.",
    "perche": "Il più famoso dei cinque osservatori astronomici costruiti da Sawai Jai Singh, grande ammiratore della scienza, della tecnologia e soprattutto dell’astronomia.",
    "sapere": [
     "Una guida serve davvero: da soli sembrano sculture, spiegati diventano strumenti."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · Geometrie regali"
     ]
    ],
    "q": "Jantar Mantar, Jaipur",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-fatehpur",
    "livello": "top",
    "origine": "programma",
    "nome": "Fatehpur Sikri",
    "uno": "La capitale abbandonata, in arenaria rossa.",
    "perche": "Costruita dall’imperatore Akbar come capitale nel Cinquecento e lasciata subito, quando i pozzi si seccarono: è rimasta più o meno com’era. All’origine aveva palazzi e moschee ed era grande quanto Londra.",
    "sapere": [
     "Sosta di viaggio, con guida in italiano, sulla strada per Agra.",
     "Se entri in una moschea: calzini nello zaino."
    ],
    "giorni": [
     [
      "day-0501",
      "05.01 · Il Taj al tramonto"
     ]
    ],
    "q": "Fatehpur Sikri",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-taj",
    "livello": "top",
    "origine": "programma",
    "nome": "Taj Mahal",
    "uno": "Il marmo più famoso del mondo. Due volte.",
    "perche": "Costruito in 22 anni con 20.000 uomini: il marmo fu estratto a 200 miglia di distanza e portato da una flotta di mille elefanti. Lo fece costruire Shah Jahan per la moglie Mumtaz Mahal, nel Seicento. Il programma lo definisce «il più famoso monumento all’amore».",
    "sapere": [
     "È chiuso il venerdì: noi ci andiamo martedì e mercoledì.",
     "Guarda da vicino gli intarsi di marmo: è il dettaglio più bello, secondo il programma.",
     "All’alba la visita è guidata in italiano."
    ],
    "giorni": [
     [
      "day-0501",
      "05.01 · Il Taj al tramonto"
     ],
     [
      "day-0601",
      "06.01 · Il Taj all’alba"
     ]
    ],
    "q": "Taj Mahal, Agra",
    "curiosita": [],
    "verifica": "orari e cosa si può portare dentro."
   },
   {
    "id": "l-agrafort",
    "livello": "top",
    "origine": "programma",
    "nome": "Forte di Agra",
    "uno": "Una città dentro la città.",
    "perche": "Iniziato dall’imperatore Akbar nel 1565, comprende la Moti Masjid, il Diwan-i-Am, il Diwan-i-Khas, la Torre Ottagonale, il palazzo di Jahangir e molti altri monumenti.",
    "sapere": [
     "È una breve visita il 6 gennaio, dopo l’alba al Taj."
    ],
    "giorni": [
     [
      "day-0601",
      "06.01 · Il Taj all’alba"
     ]
    ],
    "q": "Agra Fort",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-mercatojp",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Il mercato di Jaipur",
    "uno": "Il pomeriggio libero del 3 gennaio.",
    "perche": "Il 3 gennaio, dopo il volo, la giornata è libera con auto a disposizione: il programma propone una visita al mercato e un’escursione a Galtaji.",
    "sapere": [
     "Si contratta: parti molto più in basso del primo prezzo.",
     "Chiedi all’autista quali bazar sono aperti: il 3 è domenica."
    ],
    "giorni": [
     [
      "day-0301",
      "03.01 · Atterraggio in rosa"
     ]
    ],
    "q": "Johari Bazaar, Jaipur",
    "curiosita": [],
    "verifica": "quali bazar sono aperti di domenica."
   },
   {
    "id": "l-galtaji",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Galtaji",
    "uno": "Il «tempio delle scimmie».",
    "perche": "Il 3 gennaio, dopo il volo: l’escursione al Galtaji Temple, il tempio delle scimmie.",
    "sapere": [
     "Le scimmie rubano cibo e occhiali: niente cibo in mano.",
     "Nei templi si entra senza scarpe."
    ],
    "giorni": [
     [
      "day-0301",
      "03.01 · Atterraggio in rosa"
     ]
    ],
    "q": "Galta Ji Temple, Jaipur",
    "curiosita": [],
    "verifica": "orari e come arrivarci."
   },
   {
    "id": "l-itimad",
    "livello": "tempo",
    "origine": "idea",
    "nome": "Tomba di Itimad-ud-Daulah",
    "uno": "La delicata tomba di Agra.",
    "perche": "Il programma la cita tra i monumenti di Agra, «l’arte delicata della tomba di Itimad-ud-Daulah»: un’idea per il pomeriggio libero del 6 gennaio.",
    "sapere": [
     "Non è nel programma ufficiale: è una scelta per il pomeriggio libero."
    ],
    "giorni": [
     [
      "day-0601",
      "06.01 · pomeriggio libero"
     ]
    ],
    "q": "Itimad-ud-Daulah, Agra",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-mehtab",
    "livello": "tempo",
    "origine": "idea",
    "nome": "Mehtab Bagh",
    "uno": "Il Taj visto dall’altra riva.",
    "perche": "Un giardino sulla riva opposta del fiume, con vista sul Taj: un’altra idea per il pomeriggio libero.",
    "sapere": [
     "Pensala come una pausa tranquilla."
    ],
    "giorni": [
     [
      "day-0601",
      "06.01 · pomeriggio libero"
     ]
    ],
    "q": "Mehtab Bagh, Agra",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-sadar",
    "livello": "locale",
    "origine": "idea",
    "nome": "Sadar Bazaar, Agra",
    "uno": "Il mercato di Agra, lontano dal Taj.",
    "perche": "Un mercato frequentato dalla gente del posto, nel pomeriggio libero: stoffe, scarpe, dolci.",
    "sapere": [
     "Chiedi all’autista di accompagnarti e di aspettare."
    ],
    "giorni": [
     [
      "day-0601",
      "06.01 · pomeriggio libero"
     ]
    ],
    "q": "Sadar Bazaar, Agra",
    "curiosita": [],
    "verifica": "orari e se è aperto."
   },
   {
    "id": "l-albert",
    "livello": "tempo",
    "origine": "idea",
    "nome": "Albert Hall Museum",
    "uno": "Il museo di Jaipur.",
    "perche": "Il museo della città, in un edificio storico nel parco di Ram Niwas Garden.",
    "sapere": [
     "Un’idea per la sera libera del 4 gennaio."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · sera libera"
     ]
    ],
    "q": "Albert Hall Museum, Jaipur",
    "curiosita": [],
    "verifica": "orari."
   },
   {
    "id": "l-panna",
    "livello": "locale",
    "origine": "idea",
    "nome": "Panna Meena ka Kund",
    "uno": "Il pozzo a gradini vicino ad Amber.",
    "perche": "Un pozzo a gradini vicino ad Amber, tra le colline.",
    "sapere": [
     "Si può abbinare ad Amber, se resta tempo."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · Geometrie regali"
     ]
    ],
    "q": "Panna Meena Ka Kund, Jaipur",
    "curiosita": [],
    "verifica": "orari e distanza da Amber."
   }
  ]
 },
 "varanasi": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci.",
  "inBreve": [
   [
    "Arrivo",
    "Il treno notturno arriva all’alba del 7 gennaio: check-in e tempo per riposare, poi visite."
   ],
   [
    "Guida",
    "Un giorno intero con guida in italiano, il 7; in serata l’aarti sulle sponde del Gange."
   ],
   [
    "L’8",
    "Giornata più libera: all’alba si può fare il giro in barca, nel pomeriggio tempo libero o una lezione di yoga."
   ],
   [
    "Il 9",
    "Mezza giornata libera, poi trasferimento all’aeroporto: il volo per Delhi lo prenotate voi."
   ],
   [
    "Rispetto",
    "I falò delle cremazioni sono lutto, non spettacolo: niente foto."
   ]
  ],
  "luoghi": [
   {
    "id": "l-ghat",
    "livello": "top",
    "origine": "programma",
    "nome": "I ghat sul Gange",
    "uno": "Gradoni, preghiere e vita sul fiume.",
    "perche": "I ghat sono lunghe scalinate che conducono al Gange: il programma ricorda i colori, le preghiere, i fedeli e le puja che qui si celebrano, tra le più suggestive di tutta l’India. Si vedono anche i falò delle cremazioni.",
    "sapere": [
     "Alle cremazioni non si fotografa e si sta a distanza.",
     "La sera si può fare un giro libero dei ghat con l’auto."
    ],
    "giorni": [
     [
      "day-0701",
      "07.01 · Il primo sguardo al Gange"
     ]
    ],
    "q": "Dashashwamedh Ghat, Varanasi",
    "curiosita": []
   },
   {
    "id": "l-aarti",
    "livello": "top",
    "origine": "programma",
    "nome": "Ganga Aarti",
    "uno": "La cerimonia serale sul Gange.",
    "perche": "In serata, il 7 gennaio, si assiste alla cerimonia aarti sulle sponde del Gange.",
    "sapere": [
     "Arriva con un po’ di anticipo per trovare posto.",
     "Silenzio e telefono in tasca durante i riti."
    ],
    "giorni": [
     [
      "day-0701",
      "07.01 · Il primo sguardo al Gange"
     ]
    ],
    "q": "Dashashwamedh Ghat, Varanasi",
    "curiosita": [],
    "verifica": "orario di inizio."
   },
   {
    "id": "l-barcavara",
    "livello": "top",
    "origine": "programma",
    "nome": "Giro in barca all’alba",
    "uno": "Il Gange in uno dei momenti più sacri.",
    "perche": "Il giro in barca, incluso, all’alba dell’8 gennaio: per il programma è uno dei momenti più importanti e sacri per gli induisti, molto suggestivo per chi visita.",
    "sapere": [
     "Porta un maglione: sull’acqua, all’alba, fa freddo.",
     "Lo si fa prima che il sole si alzi."
    ],
    "giorni": [
     [
      "day-0801",
      "08.01 · L’alba dalla barca"
     ]
    ],
    "q": "Varanasi ghats boat ride",
    "curiosita": []
   },
   {
    "id": "l-yoga",
    "livello": "tempo",
    "origine": "programma",
    "nome": "Lezione di yoga",
    "uno": "Una pratica antica, legata a Varanasi.",
    "perche": "Nel pomeriggio dell’8 gennaio, una lezione di yoga semplice, inclusa nel programma: una pratica religiosa antica, profondamente legata a Varanasi.",
    "sapere": [
     "Abiti comodi."
    ],
    "giorni": [
     [
      "day-0801",
      "08.01 · L’alba dalla barca"
     ]
    ],
    "q": "Varanasi yoga",
    "curiosita": []
   },
   {
    "id": "l-assi",
    "livello": "locale",
    "origine": "idea",
    "nome": "Assi Ghat",
    "uno": "Il ghat sud, con la gente di Varanasi.",
    "perche": "Il ghat più a sud, dove al mattino la gente del posto si ritrova: una scena meno turistica del Dashashwamedh.",
    "sapere": [
     "Può stare nella mattina libera dell’8 o del 9 gennaio."
    ],
    "giorni": [
     [
      "day-0801",
      "08.01 · mattina"
     ],
     [
      "day-0901",
      "09.01 · mattina libera"
     ]
    ],
    "q": "Assi Ghat, Varanasi",
    "curiosita": [],
    "verifica": "distanza dall’hotel e a che ora è più vivo."
   },
   {
    "id": "l-vicolivara",
    "livello": "locale",
    "origine": "idea",
    "nome": "I vicoli della città vecchia",
    "uno": "Un labirinto di botteghe, dolci e seta.",
    "perche": "Una rete di vicoli stretti dietro i ghat: botteghe di dolci, di spezie e di tessuti.",
    "sapere": [
     "Se cerchi la seta di Varanasi, chiedi alla guida un negozio sicuro."
    ],
    "giorni": [
     [
      "day-0901",
      "09.01 · mattina libera"
     ]
    ],
    "q": "Vishwanath Gali, Varanasi",
    "curiosita": [],
    "verifica": "orari e dove comprare in sicurezza."
   },
   {
    "id": "l-sarnath",
    "livello": "tempo",
    "origine": "idea",
    "nome": "Sarnath",
    "uno": "Dove il Buddha tenne il primo sermone.",
    "perche": "Un sito buddista a pochi chilometri da Varanasi, con il parco dove la tradizione colloca il primo insegnamento del Buddha: un posto calmo dopo i ghat.",
    "sapere": [
     "È fuori città: serve l’auto, che il 9 gennaio è a disposizione."
    ],
    "giorni": [
     [
      "day-0901",
      "09.01 · mattina libera"
     ]
    ],
    "q": "Sarnath",
    "curiosita": [],
    "verifica": "distanza, orari e tempi di viaggio."
   }
  ]
 }
};
