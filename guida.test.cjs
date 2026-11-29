
const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(fs.readFileSync("/mnt/data/app/piano-dati.js", "utf8"), sb); vm.runInContext(fs.readFileSync("/mnt/data/app/guida-dati.js", "utf8"), sb);
const P = JSON.parse(JSON.stringify(sb.window.PIANO)), G = JSON.parse(JSON.stringify(sb.window.GUIDA));
const giorni = new Set(P.tappe.flatMap(t => t.giorni.map(g => g.id))), tappe = new Set(P.tappe.map(t => t.id));
test("guida: ogni tappa citata esiste e ha la struttura completa", () => {
  for (const [id, g] of Object.entries(G)) {
    assert.ok(tappe.has(id), id); assert.ok(g.avviso.length > 20); assert.ok(g.inBreve.length >= 3 && g.inBreve.every(x => x.length === 2 && x[0] && x[1])); assert.ok(g.luoghi.length >= 6);
    for (const l of g.luoghi) {
      for (const k of ["id", "livello", "nome", "uno", "perche", "q"]) assert.ok(typeof l[k] === "string" && l[k].length > 1, `${l.id || "?"}: manca ${k}`);
      assert.ok(l.durata === undefined || (typeof l.durata === "string" && l.durata.length > 1), l.id + ": durata");   // la durata e' facoltativa: non la scrivo se non la so verificare
      assert.ok(["top", "tempo", "locale"].includes(l.livello)); assert.ok(["programma", "idea"].includes(l.origine), l.id + ": origine"); if (l.livello === "locale") assert.equal(l.origine, "idea", l.id + ": un posto «locale» e' una nostra idea"); assert.ok(Array.isArray(l.sapere) && l.sapere.length >= 1 && l.sapere.every(s => s.length > 10), l.id);
      assert.ok(Array.isArray(l.giorni) && l.giorni.length >= 1 && l.giorni.every(([d, e]) => giorni.has(d) && e), `${l.id}: giorno non valido`);
    }
  }
});
test("guida: gli id sono unici e le schede 'da non perdere' ci sono", () => {
  const ids = Object.values(G).flatMap(g => g.luoghi.map(l => l.id)); assert.equal(new Set(ids).size, ids.length);
  for (const g of Object.values(G)) { assert.ok(g.luoghi.some(l => l.livello === "top")); assert.ok(g.luoghi.some(l => l.livello === "tempo")); }
});
test("guida: ogni luogo del programma (Vediamo) di Jaipur e Agra ha la sua scheda", () => {
  const nomi = G.jaipur.luoghi.map(l => l.nome.toLowerCase()), vedi = P.tappe.find(t => t.id === "jaipur").giorni.flatMap(g => g.vediamo.map(v => v.t.toLowerCase()));
  const manca = vedi.filter(v => !nomi.some(n => n.includes(v.split(" ")[0]) || v.includes(n.split(" ")[0]) || (v.includes("amber") && n.includes("amber")) || (v.includes("sheesh") && n.includes("amber")) || (v.includes("mercato") && n.includes("bazar"))));
  assert.deepEqual(manca, [], "luoghi del programma senza scheda: " + manca.join(", "));
});
test("guida: nessun prezzo e nessun orario scritto (cambiano e non li so verificare)", () => {
  const testo = JSON.stringify(G, (k, v) => k === "giorni" || k === "q" || k === "coord" || k === "foto" ? undefined : v);
  assert.ok(!/[€₹$]|rupie|\beuro\b|\bINR\b|\bRs\b/i.test(testo), "c'e' un prezzo");
  assert.ok(!/\b\d{1,2}[:.]\d{2}\b/.test(testo), "c'e' un orario"); assert.ok(!/\b(dalle|fino alle|alle)\s+\d{1,2}\b/i.test(testo), "c'e' un orario"); assert.ok(!/\+\s?\d{2}\s?\d|tel\.|telefono:/i.test(testo), "c'e' un numero di telefono");
});
test("guida: le cose da controllare sono segnate e il Taj chiuso il venerdi' e' coerente con le date del viaggio", () => {
  const taj = G.jaipur.luoghi.find(l => l.id === "l-taj"); assert.ok(taj.verifica.length > 10); assert.ok(taj.sapere.some(s => s.includes("venerdì")));   // il venerdi' e' confermato dal PDF: resta da verificare il resto
  const giorno = d => new Date(Date.UTC(2027, +d.slice(3, 5) - 1, +d.slice(0, 2))).getUTCDay();   // 0 domenica ... 5 venerdi'
  for (const d of taj.giorni.map(g => g[1].slice(0, 5))) assert.notEqual(giorno(d), 5, "il Taj e' chiuso il venerdi': " + d);
  assert.equal(giorno("05.01"), 2); assert.equal(giorno("06.01"), 3); assert.equal(giorno("03.01"), 0);
  const q = G.jaipur.luoghi.filter(l => l.verifica); assert.ok(q.length >= 8);
});

test("guida: tutte le tappe del Piano hanno la guida e ogni tappa ha un luogo «locale» e almeno 3 «dal programma»", () => {
  assert.deepEqual(Object.keys(G).sort(), [...tappe].sort());
  for (const [id, g] of Object.entries(G)) { assert.ok(g.luoghi.some(l => l.livello === "locale"), id + ": nessun luogo locale"); assert.ok(g.luoghi.filter(l => l.origine === "programma").length >= 3, id); }
});
test("guida: ogni luogo del programma (Vediamo) di ogni tappa ha una scheda", () => {
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const ALIAS = { "galtaji temple": "galtaji", "forte di amber": "amber", "fatehpur sikri": "fatehpur", "forte di agra": "agra", "tomba di itimad ud daulah": "itimad", "mehtab bagh": "mehtab", "jantar mantar": "jantar", "hawa mahal": "hawa", "jaswant thada": "jaswant", "raj ghat": "raj ghat", "india gate": "india gate", "forte di jaisalmer": "forte di jaisalmer", "deserto del thar": "deserto", "forte rosso": "forte rosso", "citta vecchia a piedi": "citta vecchia", "mercato di delhi": "mercato", "mercati e vicoli": "giorno libero", "il forte": "forte di jaisalmer", "deserto": "deserto", "dune al tramonto": "deserto", "spettacolo di danza": "giorno libero", "blue city": "citta blu",
    "lahapol la porta di ferro": "mehrangarh", "puja": "ghat", "fuochi delle cremazioni": "ghat", "ghat di varanasi": "ghat sul gange", "pomeriggio libero": null, "cena a delhi": null, "sheesh mahal": "amber", "taj mahal al tramonto": "taj", "taj mahal all alba": "taj", "mercato di jaipur": "mercato di jaipur",
    "giro in barca all alba": "barca", "lezione di yoga": "yoga", "ganga aarti": "aarti", "tomba di humayun": "humayun", "qutub minar": "qutub", "lotus temple": "lotus", "bangla sahib gurudwara": "bangla", "forte mehrangarh": "mehrangarh", "city palace": "city palace", "nathmal ji ki haveli": "haveli", "salim singh ki haveli": "haveli", "patwon ji ki haveli": "haveli", "gadi sagar": "gadi sagar", "tempio giainista di ranakpur": "ranakpur", "scuola di pittura in miniatura": "miniatura", "lago pichola": "pichola", "bagore ki haveli": "bagore", "tempio di jagdish": "jagdish", "sahelion ki bari": "sahelion" };
  const mancano = [];
  for (const t of P.tappe) for (const v of t.giorni.flatMap(g => g.vediamo.map(x => x.t))) {
    const k = norm(v), cerca = Object.prototype.hasOwnProperty.call(ALIAS, k) ? ALIAS[k] : k; if (cerca === null) continue;
    const nomi = G[t.id].luoghi.map(l => norm(l.nome + " " + l.uno)); if (!nomi.some(n => n.includes(cerca) || cerca.includes(n.split(" ")[0] + " " + (n.split(" ")[1] || "")))) mancano.push(t.id + ": " + v);
  }
  assert.deepEqual(mancano, [], "senza scheda: " + mancano.join(" | "));
});
test("guida: Amber si sale a piedi (cosi' dice il PDF) e la jeep c'e' solo nel deserto di Jaisalmer", () => {
  const jeep = Object.entries(G).flatMap(([t, g]) => g.luoghi.filter(l => /jeep/i.test(JSON.stringify(l))).map(l => t + "/" + l.id)); assert.deepEqual(jeep, ["jaisalmer/l-deserto"]);
  const amber = G.jaipur.luoghi.find(l => l.id === "l-amber"); assert.ok(/a piedi/.test(amber.perche + amber.uno)); assert.ok(!/jeep/i.test(JSON.stringify(P.tappe.find(t => t.id === "jaipur"))));
  const hawa = G.jaipur.luoghi.find(l => l.id === "l-hawa"); assert.ok(/sosta breve/.test(hawa.perche));
});
test("guida: le curiosita' hanno sempre una fonte e un'indicazione se sono verificate", () => {
  for (const g of Object.values(G)) for (const l of g.luoghi) for (const c of l.curiosita || []) { assert.ok(c.t && c.fonte && typeof c.verificata === "boolean", l.id); }
});

test("guida: le curiosita' hanno la fonte, le leggende sono segnate «da verificare», niente prezzi o orari", () => {
  const tutte = Object.values(G).flatMap(g => g.luoghi.flatMap(l => (l.curiosita || []).map(c => ({ id: l.id, ...c }))));
  assert.ok(tutte.length >= 60, "poche curiosita': " + tutte.length);
  for (const c of tutte) {
    assert.ok(typeof c.t === "string" && c.t.length > 40, c.id + ": testo troppo corto"); assert.equal(c.fonte, "Lonely Planet", c.id); assert.equal(typeof c.verificata, "boolean", c.id);
    if (/\b(si dice|secondo la leggenda|pare che|avrebbe|forse)\b/i.test(c.t)) assert.equal(c.verificata, false, c.id + ": una leggenda va segnata da verificare: " + c.t.slice(0, 50));
    assert.ok(!/[€₹$]|rupie|\bINR\b/i.test(c.t), c.id + ": prezzo"); assert.ok(!/\b\d{1,2}[:.]\d{2}\b/.test(c.t), c.id + ": orario");
  }
  assert.ok(tutte.some(c => !c.verificata), "serve almeno una voce da verificare");
});
test("guida: dove le fonti non coincidono vale la Lonely Planet (Qutub 1193, Taj 1632-1653, Humayun metà Cinquecento)", () => {
  const l = id => Object.values(G).flatMap(g => g.luoghi).find(x => x.id === id);
  assert.match(l("l-qutub").perche, /1193/); assert.doesNotMatch(l("l-qutub").perche, /1199/); assert.match(l("l-qutub").verifica, /1199/);
  assert.match(l("l-taj").perche, /1632/); assert.match(l("l-taj").perche, /1653/); assert.doesNotMatch(l("l-taj").perche, /22 anni/);
  assert.match(l("l-humayun").perche, /metà del Cinquecento/); assert.doesNotMatch(l("l-humayun").perche, /1565/); assert.match(l("l-humayun").verifica, /1565/);
  assert.match(l("l-toorji").nome, /Tunwarji/);
});
test("kit: «Regole utili» e' pubblica (nel file, non nel database), senza prezzi ne' numeri di telefono", () => {
  const k = P.kit.find(x => x.id === "k-regole"); assert.ok(k, "manca"); assert.equal(k.pubblico, true); assert.ok(k.voci.length >= 10 && k.voci.every(([a, b]) => a.length > 2 && b.length > 30));
  const txt = JSON.stringify(k); assert.ok(!/[€₹$]|rupie|\bINR\b|\bUS\b/i.test(txt)); assert.ok(!/\+\s?\d{2}\s?\d|\btel\b/i.test(txt));
  assert.ok(P.kit.some(x => x.id === "k-aperti") && P.kit.length === 9);
});

test("mappe: ogni luogo ha le coordinate, nel posto giusto (nessuna latitudine/longitudine scambiata) e una precisione dichiarata", () => {
  const M = require("/mnt/data/app/motore.js"), CIT = Object.fromEntries(M.CITTA.map(([n, la, lo]) => [n, [la, lo]]));
  const CITTA_DI = { l_fatehpur: "Agra", l_sarnath: "Varanasi", l_ranakpur: "Ranakpur", l_agrafort: "Agra", l_deserto: "Jaisalmer" };
  const MAXKM = { l_fatehpur: 45, l_deserto: 50, l_kuldhara: 25, l_ranakpur: 3 };
  const luoghi = Object.values(G).flatMap(g => g.luoghi); assert.equal(luoghi.length, 57);
  for (const l of luoghi) {
    const id = l.id.replace("-", "_"); assert.ok(Array.isArray(l.coord) && l.coord.length === 2 && l.coord.every(Number.isFinite), l.id + ": coord"); assert.ok(["alta", "media", "zona"].includes(l.precisione), l.id + ": precisione");
    assert.match(M.linkMappa(l.coord[0], l.coord[1], M.zoomLuogo(l)), /^guru:\/\/show\?place=-?\d+(\.\d+)?,-?\d+(\.\d+)?,1[2-8]$/, l.id);
    const citta = CITTA_DI[id] || Object.keys(CIT).find(n => l.q.includes(n)); assert.ok(citta, l.id + ": citta' non riconosciuta da «" + l.q + "»");
    const d = M.distKm(l.coord[0], l.coord[1], CIT[citta][0], CIT[citta][1]); assert.ok(d <= (MAXKM[id] || 15), `${l.id}: a ${d.toFixed(1)} km da ${citta}`);
  }
  const quanti = p => luoghi.filter(l => l.precisione === p).length; assert.ok(quanti("alta") >= 25 && quanti("media") >= 10 && quanti("zona") >= 5);
  const doppie = new Set(); for (const l of luoghi) { const k = l.coord.join(","); if (doppie.has(k) && !["l-ghat", "l-aarti", "l-barcavara", "l-yoga", "l-assi"].includes(l.id)) assert.fail(l.id + ": stesse coordinate di un altro luogo"); doppie.add(k); }
});
test("kit: «Da chiudere» ricorda le mappe offline", () => { const k = P.kit.find(x => x.id === "k-aperti"); assert.equal(k.voci.length, 5); assert.match(k.voci[3][1], /Guru Maps/); assert.match(k.voci[4][0], /hotel/i); assert.equal(k.valore, "5 punti"); assert.ok(!/Florence|Fifu|Ratan|Karohi|Harsoli|Taj Resort|Surya/.test(JSON.stringify(k)), "nomi di hotel nel file pubblico"); });

test("foto dei luoghi: il file c'e', e' leggero, e' in cache offline, e c'e' il credito (autore e licenza, o almeno il link alla pagina d'origine)", () => {
  const sw = fs.readFileSync("/mnt/data/app/sw.js", "utf8"), luoghi = Object.values(G).flatMap(g => g.luoghi), conFoto = luoghi.filter(l => l.foto);
  assert.ok(conFoto.length >= 30, "poche foto: " + conFoto.length);
  for (const l of conFoto) {
    const f = l.foto, p = "/mnt/data/app/" + f.src; assert.match(f.src, /^[a-z0-9-]+\.jpg$/, l.id + ": nome file"); assert.ok(fs.existsSync(p), l.id + ": manca " + f.src);
    const b = fs.readFileSync(p); assert.ok(b.length > 20000 && b.length < 260000, `${l.id}: peso ${b.length}`); assert.ok(b[0] === 0xff && b[1] === 0xd8, l.id + ": non e' un JPEG"); assert.ok(sw.includes('"' + f.src + '"'), l.id + ": non e' nella cache offline");
    assert.ok(f.alt && f.url && f.url.startsWith("https://commons.wikimedia.org/wiki/File:"), l.id + ": link alla pagina d'origine");
    assert.ok((f.autore && f.licenza) || f.fonte === "Wikimedia Commons", l.id + ": credito");
    assert.ok(!b.includes(Buffer.from("GPS")) && !b.includes(Buffer.from("Exif")), l.id + ": dati nascosti (EXIF/GPS) ancora nel file");
  }
  assert.equal(new Set(conFoto.map(l => l.foto.src)).size, conFoto.length, "due luoghi con la stessa foto");
});
test("sito privato: la pagina chiede ai motori di ricerca di non indicizzarla", () => {
  const h = fs.readFileSync("/mnt/data/app/index.html", "utf8"); assert.match(h, /<meta name="robots" content="[^"]*noindex[^"]*">/);
});

test("schede dei luoghi: «Apri in Guru Maps» senza coordinate, avvisi o link ad Apple Maps sotto; foto della guida senza didascalia (i crediti stanno in fondo alla pagina)", () => {
  const app = fs.readFileSync("/mnt/data/app/app.js", "utf8"), i = app.indexOf("function mappaLuogo"), f = app.slice(i, app.indexOf("\n}\n", i));
  assert.ok(f.includes("Apri in Guru Maps")); for (const no of ["maps.apple", "lg-co", "lg-w", "controllala", "linkMappaWeb", "toFixed"]) assert.ok(!f.includes(no), no);
  const j = app.indexOf("function ricordoLuogoHtml"), r = app.slice(j, app.indexOf("\n}\n", j)); assert.ok(!r.includes("figcaption")); assert.ok(app.includes("lg-cred") && app.includes("function creditiHtml"));
});
test("spese: nessuna scritta «a testa» (si dice «Media»)", () => {
  const s = fs.readFileSync("/mnt/data/app/spese.js", "utf8"); assert.ok(!/a testa/i.test(s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "")), "c'e' ancora «a testa»"); assert.ok(s.includes("Media prevista a fine viaggio") && s.includes("spesa media"));
});

test("Kit: ogni sezione e ogni regola ha un'icona che esiste davvero; le icone nuove sono nella pagina", () => {
  const M = require("/mnt/data/app/motore.js"), html = fs.readFileSync("/mnt/data/app/index.html", "utf8"), simboli = new Set([...html.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map(x => x[1]));
  for (const n of ["aereo", "letto", "treno", "auto"]) assert.ok(simboli.has(n), "manca l'icona " + n);
  for (const n of M.ICONE_KIT) assert.ok(simboli.has(n), "icona non disegnata: " + n);
  for (const k of P.kit) { assert.ok(P.kitIcone[k.id] && M.ICONE_KIT.includes(P.kitIcone[k.id]), k.id + ": icona della sezione"); }
  const reg = P.kit.find(x => x.id === "k-regole"); for (const v of reg.voci) assert.ok(v[2] && M.ICONE_KIT.includes(v[2].i), v[0] + ": icona");
  assert.equal(new Set(reg.voci.map(v => v[2].i)).size >= 9, true, "icone troppo ripetute");
});
test("Kit: nel codice, le spunte «Da chiudere» passano dal database (condivise) e l'hotel ha il link a Google Maps", () => {
  const a = fs.readFileSync("/mnt/data/app/app.js", "utf8"), i = a.indexOf("function agganciaContenuto"), f = a.slice(i, a.indexOf("\nfunction vaiAGiorno", i));
  assert.ok(f.includes("cambiaChiuso(") && !f.includes('store.set("piano.chiusi"')); assert.ok(a.includes("Dati.impostaK(k, nuovo") && a.includes("Apri su Google Maps") && a.includes("Motore.linkHotel"));
});

test("Kit: icona della sezione senza cerchio (solo contorno), voci con linea a sinistra o icona sottile, niente colori per sezione", () => {
  const css = fs.readFileSync("/mnt/data/app/app.css", "utf8"), app = fs.readFileSync("/mnt/data/app/app.js", "utf8");
  const rule = sel => { const m = css.match(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}", "g")); return m ? m.join(" ") : ""; };
  const ic = rule(".kit-ic"); assert.ok(ic.length > 10 && !/background|border-radius|box-shadow/.test(ic), "l'icona della sezione non deve avere un cerchio: " + ic);
  assert.match(rule(".kit-bar"), /width:3px/); assert.match(rule(".kit-v"), /color:var\(--sec-dk\)/); assert.ok(!/background/.test(rule(".kit-v")));
  assert.ok(app.includes("kit-bar") && app.includes("Motore.kitSegno")); assert.ok(!/\.kit-i\[data-k=/.test(css));
});

test("prezzo del tour: il numero sta solo nel database (mai nei file pubblici)", () => {
  for (const f of ["app.js", "spese.js", "motore.js", "piano-dati.js", "guida-dati.js", "index.html", "sw.js"]) { const x = fs.readFileSync("/mnt/data/app/" + f, "utf8"); assert.ok(!/\b(3270|3\.270|327000|1090|1\.090|109000)\b/.test(x), f + ": c'e' il prezzo del tour"); }
  const sp = fs.readFileSync("/mnt/data/app/spese.js", "utf8"); assert.ok(sp.includes('data-f=tour') && sp.includes('D.impostaK("tour"') && sp.includes("tourTotale: tourTot()"));
});
