/* guida-dati.js · schede dei luoghi, tappa per tappa.
   "programma" = viene dal PDF dell'agenzia (affidabile); "idea" = aggiunta nostra, da controllare. Niente prezzi, orari o date non confermate.
   "curiosita": [{ t, fonte, verificata }]. fonte = la guida Lonely Planet "India del Nord" (edizione italiana, circa 2017).
   verificata = true: fatto storico riportato dal libro; false: leggenda, "si dice", o dato che puo' essere cambiato (locali, dune): l'app scrive «da verificare».
   Dove le fonti danno date diverse (Qutub Minar, Taj Mahal, Tomba di Humayun) si usano quelle della Lonely Planet; il dato dell'agenzia resta nel campo «verifica».
   "coord": [lat, lon] scritte a memoria, NON ancora controllate su una fonte (v144: Forte Rosso, City Palace di Udaipur e Itimad-ud-Daulah corrette con la ricerca sulle facciate: centro del contorno OpenStreetMap o del satellite, errore circa 10 m). "precisione": alta = monumento noto; media = punto da controllare; zona = un'area, non un punto.
   Il pulsante «Apri in Guru Maps» usa guru://show?place=lat,lon,zoom (zoom: 17 alta, 16 media, 14 zona; "zoom" sul luogo lo cambia). Da correggere con la verifica di Perplexity.
   "foto": {src, alt, autore, licenza, url} (o {src, alt, fonte, url} se autore e licenza non sono noti): foto da Wikimedia Commons, nella cartella dell'app; il credito si vede sotto la foto. */
window.GUIDA = {
 "delhi": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci. Le curiosità vengono dalla guida Lonely Planet «India del Nord», edizione italiana: dove le date non coincidono con altre fonti ho tenuto quelle della Lonely Planet.",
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
     "La città vecchia è un labirinto di viuzze: resta vicino alla guida.",
     "Il biglietto per la macchina fotografica si paga a parte, anche se non la usi; le donne possono salire sul minareto solo se accompagnate da un uomo (lo dice la Lonely Planet: chiedi all’ingresso)."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · Benvenuti nel rumore"
     ]
    ],
    "q": "Jama Masjid, Delhi",
    "curiosita": [
     {
      "t": "Fu l’ultima grande opera di Shah Jahan, costruita tra il 1644 e il 1658: fasce verticali di arenaria rossa e marmo bianco, due minareti e posto per circa 25.000 fedeli.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Dal minareto si vede un allineamento voluto da Lutyens per New Delhi: Jama Masjid, Connaught Place e Sansad Bhavan sono perfettamente in linea.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "orari e regole di ingresso.",
    "coord": [
     28.65083,
     77.23306
    ],
    "precisione": "alta",
    "foto": {
     "src": "jama-masjid.jpg",
     "alt": "Jama Masjid",
     "fonte": "Wikimedia Commons",
     "url": "https://commons.wikimedia.org/wiki/File:Jama_Masjid_inner_courtyard,_Delhi.jpg"
    }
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
    "curiosita": [
     {
      "t": "Le gare di piccioni (kabootar bazi) risalgono ai Moghul: oggi gli orari di volo sono regolati per evitare scontri tra stormi e ci vogliono più di vent’anni per diventare khalifa, maestro addestratore.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "coord": [
     28.656,
     77.231
    ],
    "precisione": "zona"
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
    "curiosita": [
     {
      "t": "Fu costruito tra il 1638 e il 1648 da Shah Jahan, pochi decenni prima della reggia di Versailles; le mura superano i 18 metri.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Nel 1857 l’ultimo imperatore moghul, Bahadur Shah Zafar, fu mandato in esilio in Birmania e gli inglesi rasero al suolo molti edifici interni per farne caserme.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "coord": [
     28.6559,
     77.23872
    ],
    "precisione": "alta",
    "foto": {
     "src": "forte-rosso.jpg",
     "alt": "Forte Rosso",
     "fonte": "Wikimedia Commons",
     "url": "https://commons.wikimedia.org/wiki/File:Lahore_Gate_-_Red_Fort,_Delhi.jpg"
    }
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
    "curiosita": [
     {
      "t": "Sulla lastra di marmo nero sono incise quelle che si ritiene siano le ultime parole di Gandhi: «Hai Ram» (Oh, Dio).",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "regole di ingresso.",
    "coord": [
     28.6405,
     77.24933
    ],
    "precisione": "alta"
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
    "verifica": "orari e regole di ingresso.",
    "coord": [
     28.55333,
     77.25846
    ],
    "precisione": "alta"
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
    "verifica": "regole di ingresso e se prestano un copricapo.",
    "coord": [
     28.6267,
     77.2089
    ],
    "precisione": "alta"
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
    "curiosita": [],
    "verifica": "il nome del grande viale (Rajpath nella Lonely Planet, oggi Kartavya Path).",
    "coord": [
     28.61286,
     77.22931
    ],
    "precisione": "alta"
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
    "curiosita": [
     {
      "t": "Il viale reale fu il fulcro del piano di Lutyens e Baker per New Delhi, costruita tra il 1914 e il 1931 per mostrare la potenza britannica: sedici anni dopo l’inaugurazione gli inglesi se ne andarono e i palazzi passarono ai politici indiani.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "il nome del viale (Rajpath nella Lonely Planet, oggi Kartavya Path) e gli edifici del Parlamento, che sono cambiati dopo l’edizione della guida.",
    "coord": [
     28.6143,
     77.19937
    ],
    "precisione": "alta"
   },
   {
    "id": "l-qutub",
    "livello": "top",
    "origine": "programma",
    "nome": "Qutub Minar",
    "uno": "Il minareto che fece scuola.",
    "perche": "La costruzione iniziò nel 1193 per celebrare la vittoria sull’ultimo regno hindu; il programma lo definisce il prototipo di tutti i minareti dell’India.",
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
    "curiosita": [
     {
      "t": "Il minareto è alto quasi 73 m e si restringe salendo: circa 15 m di diametro alla base, 2,5 m in cima. Una fascia con versetti del Corano lo circonda.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari; la data d’inizio: 1193 per la Lonely Planet, 1199 per il programma dell’agenzia.",
    "coord": [
     28.52436,
     77.18525
    ],
    "precisione": "alta",
    "foto": {
     "src": "qutub-minar.jpg",
     "alt": "Qutub Minar",
     "fonte": "Wikimedia Commons",
     "url": "https://commons.wikimedia.org/wiki/File:Qutub_Minar_at_sunset_in_August.jpg"
    }
   },
   {
    "id": "l-humayun",
    "livello": "top",
    "origine": "programma",
    "nome": "Tomba di Humayun",
    "uno": "Marmo, cupola e giardino.",
    "perche": "Costruita a metà del Cinquecento per il secondo imperatore moghul, per volere della moglie Haji Begum: mausoleo di arenaria rossa e marmo, con una cupola bianca e un giardino a quattro quadranti.",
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
    "curiosita": [
     {
      "t": "Haji Begum, la prima moglie persiana di Humayun, fece costruire il mausoleo. Sembra «fluttuare» sul giardino e unisce con grande sobrietà elementi persiani e moghul.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "La facciata alterna fasce di marmo bianco e arenaria rossa e tutta la geometria insiste sul numero otto.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Nel parco c’è la tomba del barbiere preferito dell’imperatore, segno della sua importanza a corte; nel 1857 vi cercò rifugio l’ultimo imperatore moghul, prima di essere catturato dagli inglesi.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Si dice che il mausoleo sia stato preso a modello per il Taj Mahal, costruito circa 60 anni dopo.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "orari; la data: «metà del XVI secolo» per la Lonely Planet, 1565 per il programma dell’agenzia.",
    "coord": [
     28.59326,
     77.2506
    ],
    "precisione": "alta",
    "foto": {
     "src": "tomba-di-humayun.jpg",
     "alt": "Tomba di Humayun",
     "fonte": "Wikimedia Commons",
     "url": "https://commons.wikimedia.org/wiki/File:Humayun's_Tomb,_seen_from_the_Char_Bagh_Garden..JPG"
    }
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
    "curiosita": [],
    "coord": [
     28.6563,
     77.2305
    ],
    "precisione": "zona"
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
    "verifica": "come arrivarci e a che ora conviene.",
    "coord": [
     28.65838,
     77.22004
    ],
    "precisione": "media"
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
     "Acqua solo in bottiglia sigillata.",
     "Per i bazar, il momento migliore è metà mattina, quando le vie sono meno affollate."
    ],
    "giorni": [
     [
      "day-2612",
      "26.12 · dopo la città vecchia"
     ]
    ],
    "q": "Paranthe Wali Gali, Delhi",
    "curiosita": [
     {
      "t": "Chandni Chowk significa «luogo del chiaro di luna»: ai tempi di Shah Jahan era un viale alberato con un canale al centro, dove di notte si rifletteva la luna.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Nei bazar ogni via ha la sua merce: Dariba Kalan per i gioielli d’argento, Kinari Bazaar per i ricami d’oro (zardozi), gli addobbi dei templi e i turbanti nuziali.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "indirizzi precisi e cosa è consigliabile mangiare.",
    "coord": [
     28.6558,
     77.2306
    ],
    "precisione": "media"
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
    "curiosita": [
     {
      "t": "Il parco nacque nel 1936 per volere di Lady Willingdon, moglie del viceré inglese, che fece demolire due villaggi: tra gli alberi restano tombe del Quattrocento come la Bara Gumbad.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     28.593,
     77.22
    ],
    "precisione": "alta",
    "foto": {
     "src": "lodhi-garden.jpg",
     "alt": "Lodhi Garden",
     "fonte": "Wikimedia Commons",
     "url": "https://commons.wikimedia.org/wiki/File:Shisha_Gumbad_at_Lodhi_Garden,_New_Delhi.jpg"
    }
   },
   {
    "id": "l-dilli",
    "livello": "locale",
    "origine": "idea",
    "nome": "Dilli Haat",
    "uno": "Un mercato artigianale con cucina di molte regioni.",
    "perche": "Un mercato di artigianato con bancarelle di molte parti dell’India e cibi regionali.",
    "sapere": [
     "È un posto per comprare e assaggiare con calma, più ordinato dei bazar.",
     "Le bancarelle di cucina regionale sono buone ed economiche: prova quelle del Nagaland o del Tamil Nadu."
    ],
    "giorni": [
     [
      "day-2712",
      "27.12 · dopo il mercato"
     ]
    ],
    "q": "Dilli Haat, Delhi",
    "curiosita": [],
    "verifica": "orari e ingresso.",
    "coord": [
     28.5732,
     77.2085
    ],
    "precisione": "alta"
   }
  ]
 },
 "jaisalmer": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci. Le curiosità vengono dalla guida Lonely Planet «India del Nord», edizione italiana: dove le date non coincidono con altre fonti ho tenuto quelle della Lonely Planet.",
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
     "Dentro il forte vive ancora gente, con case e negozi: rispetta gli spazi privati.",
     "Le strutture del forte soffrono per l’acqua usata dai turisti: meglio non sprecarla."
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
    "curiosita": [
     {
      "t": "Fu fondato nel 1156 dal capo rajput Jaisal, del clan dei Bhatti. Oggi dentro vivono circa 3000 persone, tra vicoli, case, templi, botteghe e guesthouse.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Si sale per quattro grandi portali fino al Dashera Chowk, il cortile centrale. Il forte soffre per l’acqua usata dai turisti, che mette in difficoltà le strutture.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     26.91272,
     70.9126
    ],
    "precisione": "alta",
    "foto": {
     "src": "forte-di-jaisalmer.jpg",
     "alt": "Forte di Jaisalmer",
     "fonte": "Wikimedia Commons",
     "url": "https://commons.wikimedia.org/wiki/File:Evening_view_of_Jaisalmer_Fort.jpg"
    }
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
    "curiosita": [
     {
      "t": "La Patwa-ki-Haveli (nel programma «Patwon Ji Ki Haveli») è la più grande di Jaisalmer: la costruirono tra il 1800 e il 1860 cinque fratelli giainisti arricchiti con broccati e gioielli. La facciata sembra un merletto color miele.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "La Nathmal-ki-Haveli fu la casa di un primo ministro. Le due ali sono opera di due fratelli, probabilmente in gara: sono simili ma non identiche. Al primo piano i dipinti usano un chilo e mezzo di foglia d’oro, e due elefanti di arenaria fanno la guardia all’ingresso.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     26.91619,
     70.91474
    ],
    "precisione": "alta",
    "foto": {
     "src": "haveli-di-jaisalmer.jpg",
     "alt": "Gli haveli",
     "autore": "Gerd Eichmann",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Jaisalmer-Patwon_Ki_Haveli-06-2018-gje.jpg"
    }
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
    "curiosita": [],
    "coord": [
     26.90789,
     70.92134
    ],
    "precisione": "alta",
    "foto": {
     "src": "gadi-sagar.jpg",
     "alt": "Gadi Sagar",
     "autore": "Clément Bardot",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Gadisar_Lake,_Jaisalmer.jpg"
    }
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
    "curiosita": [
     {
      "t": "Il Thar non è fatto solo di dune: è soprattutto una distesa arida di sterpaglie con villaggi, campi di miglio e pale eoliche, e qualche duna qua e là.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Le dune di Sam sono a circa 41 km da Jaisalmer, lunghe circa 2 km e famose per il tramonto. Nel pomeriggio c’è molta gente: per un tramonto in solitudine la Lonely Planet consiglia di evitarle.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "dove si va e a che ora si parte.",
    "coord": [
     26.8286,
     70.5147
    ],
    "precisione": "media",
    "foto": {
     "src": "deserto-del-thar.jpg",
     "alt": "Deserto del Thar, in jeep e dromedario",
     "autore": "Vijay.dhankahr28",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Jaisalmer_Sam_Sand_Dunes.jpg"
    },
    "zoom": 14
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
    "curiosita": [],
    "coord": [
     26.9157,
     70.9083
    ],
    "precisione": "zona"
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
    "verifica": "distanza e orari.",
    "coord": [
     26.9624,
     70.88023
    ],
    "precisione": "media",
    "foto": {
     "src": "bada-bagh.jpg",
     "alt": "Bada Bagh",
     "autore": "Suryansh Singh (DarkUnix)",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Bada_Bagh_Jaisalmer.jpg"
    }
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
    "verifica": "orari e distanza.",
    "coord": [
     26.8223,
     70.793
    ],
    "precisione": "media",
    "foto": {
     "src": "kuldhara.jpg",
     "alt": "Kuldhara",
     "autore": "Dinesh Valke from Thane, India",
     "licenza": "CC BY-SA 2.0",
     "url": "https://commons.wikimedia.org/wiki/File:Kuldhara,_an_abandoned_village_(30738706687).jpg"
    }
   }
  ]
 },
 "jodhpur": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci. Le curiosità vengono dalla guida Lonely Planet «India del Nord», edizione italiana: dove le date non coincidono con altre fonti ho tenuto quelle della Lonely Planet.",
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
    "curiosita": [
     {
      "t": "Il forte sembra spuntare dalla roccia perché i materiali furono ricavati dalla stessa altura: sta a 120 m sopra la città e i bastioni vanno da 6 a 36 m.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "La Dodh Kangra Pol, del Cinquecento, porta ancora i segni delle cannonate del 1808, l’anno in cui il maharaja Man Singh costruì la Jai Pol dopo la vittoria su Jaipur.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Il forte è ancora gestito dai discendenti della famiglia reale di Jodhpur.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari e se si sale a piedi o in auto.",
    "coord": [
     26.29806,
     73.01889
    ],
    "precisione": "alta",
    "foto": {
     "src": "forte-mehrangarh.jpg",
     "alt": "Forte Mehrangarh",
     "autore": "Alvin Antony 910",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:The_Mehrangarh_Fort,_Jodhpur,_Rajasthan.jpg"
    }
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
    "curiosita": [
     {
      "t": "Il cenotafio è del 1899, in marmo bianco, con belle jali; dentro ci sono i ritratti dei sovrani Rathore dal XIII secolo. Nel complesso c’è anche un monumento a un pavone che si sarebbe gettato in una pira funeraria.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     26.30389,
     73.02528
    ],
    "precisione": "media"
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
    "curiosita": [
     {
      "t": "Dai pantaloni da cavallerizzo prendono il nome i «jodhpur»: pare che li abbia ideati sir Pratap Singh per la sua squadra di polo, che li portò in Inghilterra nel 1897.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "se si fa e a che ora si parte.",
    "coord": [
     26.296,
     73.0225
    ],
    "precisione": "zona",
    "foto": {
     "src": "citta-blu-a-piedi.jpg",
     "alt": "La città blu a piedi",
     "autore": "Room for thought",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Blue_city_of_Jodhpur.jpg"
    }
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
     "Spalle e ginocchia coperte.",
     "Nei templi giainisti si chiede di togliere gli oggetti di pelle (cinture, borse, portafogli): lasciali in albergo."
    ],
    "giorni": [
     [
      "day-0101",
      "01.01 · Il primo giorno, dall’alto"
     ]
    ],
    "q": "Ranakpur Jain Temple",
    "curiosita": [
     {
      "t": "Il tempio principale, il Chaumukha Mandir («Tempio a Quattro Facce»), è del XV secolo, in marmo bianco, dedicato ad Adinath, il primo tirthankar giainista. Ha 29 sale, 80 cupole e 1444 pilastri, ognuno scolpito in modo diverso.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari e regole di ingresso.",
    "coord": [
     25.11574,
     73.47283
    ],
    "precisione": "alta"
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
    "curiosita": [
     {
      "t": "È il palazzo più grande del Rajasthan: la facciata è lunga 244 m e alta oltre 30, e il complesso riunisce undici palazzi più piccoli.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Entrando dalla Badi Pol, a sinistra ci sono otto arcate che ricordano le otto volte in cui i maharaja furono pesati e distribuirono alla gente oro o argento dello stesso peso.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     24.57603,
     73.68349
    ],
    "precisione": "alta",
    "foto": {
     "src": "city-palace-di-udaipur.jpg",
     "alt": "City Palace di Udaipur",
     "autore": "Vishal0soni at English Wikipedia",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:UdaipurCityPalacePicholaSide.jpg"
    }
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
    "curiosita": [
     {
      "t": "Fu costruito nel 1651 dal maharaja Jagat Singh. Dentro c’è Vishnu come Jagannath in pietra nera, e nel santuario di fronte un Garuda di ottone, metà uomo e metà uccello.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "coord": [
     24.57983,
     73.68386
    ],
    "precisione": "alta"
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
    "curiosita": [],
    "coord": [
     24.60278,
     73.68528
    ],
    "precisione": "alta",
    "foto": {
     "src": "sahelion-ki-bari.jpg",
     "alt": "Sahelion-ki-Bari",
     "autore": "Prof Ranga Sai",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Saheliyon_ki_Bari_Udaipur.jpg"
    }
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
    "curiosita": [],
    "coord": [
     24.578,
     73.683
    ],
    "precisione": "zona"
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
    "curiosita": [
     {
      "t": "Udaipur fu fondata nel 1568 dal maharaja Udai Singh II. Nel 1829 il colonnello James Tod la definì «il luogo più romantico del continente indiano».",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "coord": [
     24.575,
     73.676
    ],
    "precisione": "zona",
    "foto": {
     "src": "lago-pichola-e-giro-in-barca.jpg",
     "alt": "Barca sul lago Pichola",
     "autore": "UnpetitproleX",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Lake_Pichola_at_sunset,_Udaipur,_Rajasthan,_India.jpg"
    }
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
    "curiosita": [
     {
      "t": "Fu costruita nel Settecento da un primo ministro del Mewar sulla riva del lago: ha 138 stanze e, tra le curiosità, il turbante più grande del mondo.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orario di inizio.",
    "coord": [
     24.57967,
     73.68004
    ],
    "precisione": "alta",
    "foto": {
     "src": "bagore-ki-haveli.jpg",
     "alt": "Bagore Ki Haveli",
     "autore": "Kshitiz Sikka",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Backside_view_of_Bagore_ki_Haveli_(Udaipur).jpg"
    }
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
    "curiosita": [
     {
      "t": "La Lonely Planet cita i makhania lassi dello Shri Mishrilal Hotel, all’uscita sud del mercato, come i più cremosi della città.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "orari e se è aperto la sera di Capodanno.",
    "coord": [
     26.2939,
     73.0244
    ],
    "precisione": "media",
    "foto": {
     "src": "sardar-market-e-torre-dell-orologio.jpg",
     "alt": "Sardar Market e la torre dell’orologio",
     "autore": "Theanshulvyas",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Clock_tower_Sardar_market_jodhpur.jpg"
    }
   },
   {
    "id": "l-toorji",
    "livello": "locale",
    "origine": "idea",
    "nome": "Tunwarji ka Jhalra (Toorji)",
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
    "curiosita": [
     {
      "t": "Il pozzo (chiamato anche baori o wav) fu restaurato dopo decenni di incuria. Ha linee geometriche pulite, acqua limpida con dentro dei pesci e un caffè accanto.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     26.2931,
     73.0236
    ],
    "precisione": "media",
    "foto": {
     "src": "toorji-ka-jhalra.jpg",
     "alt": "Tunwarji ka Jhalra (Toorji)",
     "autore": "Dr. Raju Kasambe",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Toorji_Ka_Jhalra_Toorji's_Step_Well_Jodhpur_DSCN0671_(1)_06.jpg"
    }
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
    "verifica": "orari e come arrivarci.",
    "coord": [
     24.57751,
     73.67788
    ],
    "precisione": "alta",
    "foto": {
     "src": "ambrai-ghat.jpg",
     "alt": "Ambrai Ghat",
     "autore": "Professor108",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Ambrai_ghat_at_evening.jpg"
    }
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
    "verifica": "distanza dal centro.",
    "coord": [
     24.6,
     73.67
    ],
    "precisione": "zona"
   }
  ]
 },
 "jaipur": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci. Le curiosità vengono dalla guida Lonely Planet «India del Nord», edizione italiana: dove le date non coincidono con altre fonti ho tenuto quelle della Lonely Planet.",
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
     "Lo Sheesh Mahal, la sala degli specchi, è il pezzo forte: la luce si riflette in centinaia di specchi.",
     "A piedi dalla strada ci vogliono circa dieci minuti; i gruppi animalisti criticano il giro a dorso di elefante."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · Geometrie regali"
     ]
    ],
    "q": "Amber Fort, Jaipur",
    "curiosita": [
     {
      "t": "Si entra dalla Suraj Pol, la Porta del Sole, nel Jaleb Chowk: il cortile dove gli eserciti di ritorno dalla guerra mostravano il bottino, mentre le donne guardavano dalle finestre con le jali.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Il forte è in arenaria giallo pallido e rosa e in marmo bianco, diviso in quattro settori, ognuno con il suo cortile.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     26.9859,
     75.8507
    ],
    "precisione": "alta",
    "foto": {
     "src": "forte-di-amber.jpg",
     "alt": "Forte di Amber",
     "autore": "Hiroki Ogawa",
     "licenza": "CC BY 3.0",
     "url": "https://commons.wikimedia.org/wiki/File:Amber_Fort_Maotha_Lake_Jaipur_India_-_panoramio.jpg"
    }
   },
   {
    "id": "l-hawa",
    "livello": "top",
    "origine": "programma",
    "nome": "Hawa Mahal",
    "uno": "Il Palazzo dei Venti, sosta breve.",
    "perche": "Una facciata elaborata dietro cui le dame di corte si nascondevano e spiavano la vita in strada. È una sosta breve sulla strada per Amber.",
    "sapere": [
     "Si fotografa da fuori: il traffico è fitto, attraversa con la guida.",
     "Dentro i corridoi sono stretti e spesso affollati; l’ingresso è sul retro, non sulla facciata famosa."
    ],
    "giorni": [
     [
      "day-0401",
      "04.01 · Geometrie regali"
     ]
    ],
    "q": "Hawa Mahal, Jaipur",
    "curiosita": [
     {
      "t": "Fu costruito nel 1799 dal maharaja Sawai Pratap Singh, perché le donne di corte potessero guardare le processioni senza essere viste. Ha cinque piani a nido d’ape.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari, e se il biglietto di Amber include ancora l’ingresso all’Hawa Mahal (lo diceva la Lonely Planet).",
    "coord": [
     26.9239,
     75.8267
    ],
    "precisione": "alta",
    "foto": {
     "src": "hawa-mahal.jpg",
     "alt": "Hawa Mahal",
     "autore": "Piyush shah",
     "licenza": "CC BY-SA 3.0",
     "url": "https://commons.wikimedia.org/wiki/File:Hawa_Mahal_Jaipur,_Rajasthan.jpg"
    }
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
    "verifica": "orari.",
    "coord": [
     26.9255,
     75.8236
    ],
    "precisione": "alta",
    "foto": {
     "src": "city-palace-di-jaipur.jpg",
     "alt": "City Palace",
     "autore": "McKay Savage from London, UK",
     "licenza": "CC BY 2.0",
     "url": "https://commons.wikimedia.org/wiki/File:Chandra_Mahal,_Jaipur,_Rajasthan_(India).jpg"
    }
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
    "curiosita": [
     {
      "t": "L’osservatorio fu voluto da Jai Singh II nel 1728. Il nome viene dal sanscrito «yantra mantra», strumento di calcolo; è Patrimonio UNESCO dal 2010.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     26.92472,
     75.82444
    ],
    "precisione": "alta",
    "foto": {
     "src": "jantar-mantar.jpg",
     "alt": "Jantar Mantar",
     "autore": "Arian Zwegers from Brussels, Belgium",
     "licenza": "CC BY 2.0",
     "url": "https://commons.wikimedia.org/wiki/File:Jaipur,_Jantar_Mantar,_Brihat_Samrat_Yantra_(9713595658).jpg"
    }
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
    "curiosita": [
     {
      "t": "Fu capitale dell’impero moghul solo dal 1571 al 1585. Akbar la fondò dopo che il santo sufi Salim Chishti gli predisse la nascita di un erede; fu abbandonata presto, in gran parte per la mancanza d’acqua.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "La Buland Darwaza, la Porta della Vittoria, è alta 54 m e celebra la vittoria di Akbar in Gujarat.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "La tomba del santo Salim Chishti è di marmo bianco, finita nel 1581: le donne che sperano in un figlio vi legano un filo alle jali, come fece Akbar, che qui cercò un erede.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Il Panch Mahal ha cinque piani digradanti: il più basso ha 84 colonne tutte diverse, in tutto sono 176.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Nel Khwabgah, la Casa dei Sogni, c’è un letto gigante di pietra: oggi ci dormono solo i pipistrelli.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Si dice che il disegno intarsiato dei portali della moschea abbia ispirato gli artisti che 82 anni dopo costruirono il Taj Mahal.",
      "fonte": "Lonely Planet",
      "verificata": false
     },
     {
      "t": "Akbar avrebbe fatto costruire tre palazzi per le sue mogli preferite, una hindu, una musulmana e una cristiana: gli abitanti hindu di Sikri contestano alcune di queste affermazioni.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "orari.",
    "coord": [
     27.09502,
     77.66885
    ],
    "precisione": "alta",
    "foto": {
     "src": "fatehpur-sikri.jpg",
     "alt": "Fatehpur Sikri",
     "autore": "Rupeshsarkar",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Buland_Darwaza_-_Fatehpur_Sikri_-_Uttar_Pradesh_-_001.jpg"
    }
   },
   {
    "id": "l-taj",
    "livello": "top",
    "origine": "programma",
    "nome": "Taj Mahal",
    "uno": "Il marmo più famoso del mondo. Due volte.",
    "perche": "Costruito tra il 1632 e il 1653 con circa 20.000 uomini: secondo il programma, il marmo arrivò da lontano portato da una flotta di mille elefanti. Lo fece costruire Shah Jahan per la moglie Mumtaz Mahal. Il programma lo definisce «il più famoso monumento all’amore».",
    "sapere": [
     "È chiuso il venerdì: noi ci andiamo martedì e mercoledì.",
     "Guarda da vicino gli intarsi di marmo: è il dettaglio più bello, secondo il programma.",
     "All’alba la visita è guidata in italiano.",
     "Una piccola torcia aiuta a vedere gli intarsi nella camera centrale, che è buia (controlla prima cosa si può portare dentro)."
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
    "curiosita": [
     {
      "t": "Mumtaz Mahal morì nel 1631 dando alla luce il 14° figlio; il cantiere partì l’anno dopo e il complesso fu finito nel 1653. Lavorarono circa 20.000 persone, anche artigiani arrivati dall’Europa e dall’Asia centrale.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Il poeta Rabindranath Tagore lo definì «una lacrima di marmo sospesa sulla guancia del tempo».",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Secondo la leggenda, i capelli di Shah Jahan diventarono grigi da un giorno all’altro per il dolore.",
      "fonte": "Lonely Planet",
      "verificata": false
     },
     {
      "t": "I quattro minareti, alti 40 m, non sono perfettamente dritti: forse sono inclinati di proposito, perché in caso di terremoto non cadessero sul mausoleo.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "orari e cosa si può portare dentro. La Lonely Planet diceva che i biglietti si comprano il giorno prima: chiedi alla guida.",
    "coord": [
     27.1751,
     78.0421
    ],
    "precisione": "alta",
    "foto": {
     "src": "taj-mahal.jpg",
     "alt": "Taj Mahal",
     "autore": "Nelson C Simon",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Reflection_of_the_Taj_Mahal.jpg"
    }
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
    "curiosita": [
     {
      "t": "Fu iniziato da Akbar nel 1565 e ampliato dal nipote Shah Jahan, che lo trasformò in palazzo con il suo materiale preferito, il marmo bianco.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Dopo essere stato deposto dal figlio Aurangzeb nel 1658, Shah Jahan vi rimase prigioniero otto anni: secondo la tradizione guardava il Taj Mahal dalle finestre.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Le doppie mura superano i 20 m di altezza e girano per oltre 2,5 km: dentro c’è una città nella città.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     27.1795,
     78.0211
    ],
    "precisione": "alta",
    "foto": {
     "src": "forte-di-agra.jpg",
     "alt": "Forte di Agra",
     "autore": "Diego Delso",
     "licenza": "CC BY-SA 3.0",
     "url": "https://commons.wikimedia.org/wiki/File:Agra_Fort_walls.jpg"
    }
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
    "curiosita": [
     {
      "t": "Il Johari Bazaar è il mercato dei gioielli: orafi e artigiani lavorano il meenakari, gli smalti colorati tipici di Jaipur.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "quali bazar sono aperti di domenica.",
    "coord": [
     26.9205,
     75.8275
    ],
    "precisione": "media"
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
    "curiosita": [
     {
      "t": "Si dice che l’acqua delle vasche arrivi da una sorgente che esce dalla bocca di una mucca scolpita, e che sia profonda come tanti elefanti.",
      "fonte": "Lonely Planet",
      "verificata": false
     },
     {
      "t": "In una sala vicino alla vasca bassa ci sono affreschi in discrete condizioni: atleti, un maharaja che gioca a polo e Krishna con le gopi.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari e come arrivarci.",
    "coord": [
     26.91706,
     75.85822
    ],
    "precisione": "media",
    "foto": {
     "src": "galtaji.jpg",
     "alt": "Galtaji",
     "autore": "Chainwit.",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Galta_Ji_Mandir_(14-07-2022)_img_01.jpg"
    }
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
    "curiosita": [
     {
      "t": "Il «piccolo Taj» fu costruito tra il 1622 e il 1628 da Nur Jahan, moglie di Jahangir, per suo padre Mirza Ghiyas Beg, nonno di Mumtaz Mahal e primo ministro dell’imperatore.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Fu il primo edificio moghul interamente di marmo, con jali lavorate con grande maestria.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     27.19287,
     78.03102
    ],
    "precisione": "alta"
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
    "curiosita": [
     {
      "t": "È un giardino moghul del XVI secolo da cui si vede il retro del Taj Mahal, con il fiume in mezzo. Dal sentiero che scende al fiume, accanto al parco, la vista è la stessa e gratuita, ma più stretta.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orari.",
    "coord": [
     27.17972,
     78.04194
    ],
    "precisione": "alta",
    "foto": {
     "src": "mehtab-bagh.jpg",
     "alt": "Mehtab Bagh",
     "autore": "Adithya0376",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:MEHTAB_BAGH_-_TAJ_MAHAL.jpg"
    }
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
    "verifica": "orari e se è aperto.",
    "coord": [
     27.1666,
     78.0116
    ],
    "precisione": "media"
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
    "verifica": "orari.",
    "coord": [
     26.9117,
     75.819
    ],
    "precisione": "alta",
    "foto": {
     "src": "albert-hall-museum.jpg",
     "alt": "Albert Hall Museum",
     "autore": "Abhishek Choudhary",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Albert_Hall_Museum_,Jaipur.jpg"
    }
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
    "verifica": "orari e distanza da Amber.",
    "coord": [
     26.9865,
     75.8525
    ],
    "precisione": "media",
    "foto": {
     "src": "panna-meena-ka-kund.jpg",
     "alt": "Panna Meena ka Kund",
     "autore": "sha",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:PANNA_MEENA_KA_KUND-JAIPUR-RAJASTHAN-DSC002.jpg"
    }
   }
  ]
 },
 "varanasi": {
  "avviso": "«Dal programma» viene dal PDF dell’agenzia, ed è la parte più affidabile. «Idea» l’ho aggiunta io: i luoghi esistono, ma non ho orari, prezzi o conferme, quindi controllali prima di andarci. Le curiosità vengono dalla guida Lonely Planet «India del Nord», edizione italiana: dove le date non coincidono con altre fonti ho tenuto quelle della Lonely Planet.",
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
     "La sera si può fare un giro libero dei ghat con l’auto.",
     "Non seguire chi ti offre «un panorama migliore» sui ghat delle cremazioni: poi chiede soldi con insistenza."
    ],
    "giorni": [
     [
      "day-0701",
      "07.01 · Il primo sguardo al Gange"
     ]
    ],
    "q": "Dashashwamedh Ghat, Varanasi",
    "curiosita": [
     {
      "t": "Varanasi è una delle città abitate da più tempo al mondo; per gli hindu morire qui dà il moksha, la liberazione dal ciclo delle reincarnazioni.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Quasi nessun edificio ha più di due secoli: Aurangzeb distrusse la maggior parte dei templi, e i palazzi sui ghat furono costruiti da raja e famiglie ricche di tutta l’India per stare vicino al fiume.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Il Dashashwamedh Ghat deve il nome al sacrificio di dieci cavalli (das = dieci, aswa = cavallo) che, secondo le leggende hindu, Brahma vi compì.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "coord": [
     25.30717,
     83.01034
    ],
    "precisione": "alta",
    "foto": {
     "src": "i-ghat-sul-gange.jpg",
     "alt": "I ghat sul Gange",
     "autore": "Rickard Törnblad",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Boats_on_the_Ganges_river_at_Munshi_Ghat,_Varanasi,_India_-_October_2014.jpg"
    }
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
    "curiosita": [
     {
      "t": "L’aarti si fa ogni sera al Dashashwamedh Ghat, con puja, falò e danze; anche il Kedar Ghat ha la sua cerimonia serale.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "orario di inizio.",
    "coord": [
     25.30717,
     83.01034
    ],
    "precisione": "alta",
    "foto": {
     "src": "ganga-aarti.jpg",
     "alt": "Ganga Aarti",
     "autore": "Sujay25",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:Ganga_Aarti_in_evening_at_Dashashwamedh_ghat,_Varanasi_02.jpg"
    }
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
     "Lo si fa prima che il sole si alzi.",
     "Se prendi una barca per conto tuo, concorda prezzo e valuta prima di salire: c’è chi dice «100!» e alla fine intende dollari."
    ],
    "giorni": [
     [
      "day-0801",
      "08.01 · L’alba dalla barca"
     ]
    ],
    "q": "Varanasi ghats boat ride",
    "curiosita": [],
    "coord": [
     25.30717,
     83.01034
    ],
    "precisione": "zona",
    "foto": {
     "src": "giro-in-barca-all-alba.jpg",
     "alt": "Giro in barca all’alba",
     "autore": "Penyulap",
     "licenza": "CC BY-SA 3.0",
     "url": "https://commons.wikimedia.org/wiki/File:Boat_ride_at_sunrise,_on_the_Ganges,_Varanasi.jpg"
    }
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
    "curiosita": [],
    "coord": [
     25.28865,
     83.00676
    ],
    "precisione": "media"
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
    "curiosita": [
     {
      "t": "È il ghat più a sud, vicino alla confluenza del piccolo fiume Assi con il Gange: i pellegrini vengono a venerare un lingam di Shiva sotto un albero di pipal. All’alba si ascoltano musica e si fa yoga; la sera il ghat si riempie di venditori e artisti di strada.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "distanza dall’hotel e a che ora è più vivo.",
    "coord": [
     25.28865,
     83.00676
    ],
    "precisione": "alta"
   },
   {
    "id": "l-vicolivara",
    "livello": "locale",
    "origine": "idea",
    "nome": "I vicoli della città vecchia",
    "uno": "Un labirinto di botteghe, dolci e seta.",
    "perche": "Una rete di vicoli stretti dietro i ghat: botteghe di dolci, di spezie e di tessuti.",
    "sapere": [
     "Se cerchi la seta di Varanasi, chiedi alla guida un negozio sicuro.",
     "Non entrare nei negozi con la guida o l’autista: le commissioni alzano i prezzi del 40-60%. Esistono negozi fasulli con nomi quasi uguali a quelli famosi: chiedi un biglietto da visita."
    ],
    "giorni": [
     [
      "day-0901",
      "09.01 · mattina libera"
     ]
    ],
    "q": "Vishwanath Gali, Varanasi",
    "curiosita": [
     {
      "t": "La Lonely Planet indica il Blue Lassi, aperto dal 1925 e con più di 80 gusti, come il miglior lassi di Varanasi.",
      "fonte": "Lonely Planet",
      "verificata": false
     }
    ],
    "verifica": "orari e dove comprare in sicurezza.",
    "coord": [
     25.3109,
     83.0107
    ],
    "precisione": "zona"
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
    "curiosita": [
     {
      "t": "Il Dhamekh Stupa è alto 34 m e segna il punto in cui il Buddha pronunciò il primo sermone. Le incisioni floreali e geometriche risalgono al V secolo d.C., alcune parti in mattoni a circa il 200 a.C.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Vicino c’è una colonna di Ashoka del III secolo a.C. con un editto inciso: era alta 15 m e sormontata dal celebre capitello dei quattro leoni, oggi nel museo. Della colonna restano solo i frammenti della base.",
      "fonte": "Lonely Planet",
      "verificata": true
     },
     {
      "t": "Il sito fu saccheggiato nel XII secolo e dimenticato fino al 1835, quando lo «riscoprirono» gli archeologi inglesi.",
      "fonte": "Lonely Planet",
      "verificata": true
     }
    ],
    "verifica": "distanza, orari e tempi di viaggio.",
    "coord": [
     25.3808,
     83.0245
    ],
    "precisione": "alta",
    "foto": {
     "src": "sarnath.jpg",
     "alt": "Sarnath",
     "autore": "Preeti Prajapati",
     "licenza": "CC BY-SA 4.0",
     "url": "https://commons.wikimedia.org/wiki/File:14._Dhamek_Stupa,_Sarnath.jpg"
    }
   }
  ]
 }
};
