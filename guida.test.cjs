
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
  assert.ok(P.kit.some(x => x.id === "k-aperti") && P.kit.length === 10);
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
test("kit: «Da chiudere» ricorda le mappe offline", () => { const k = P.kit.find(x => x.id === "k-aperti"); assert.equal(k.voci.length, 6); assert.match(k.voci[3][1], /Guru Maps/); assert.match(k.voci[4][0], /hotel/i); assert.match(k.voci[5][0], /Delhi → Jaisalmer/); assert.equal(k.valore, "6 punti"); assert.ok(!/Florence|Fifu|Ratan|Karohi|Harsoli|Taj Resort|Surya/.test(JSON.stringify(k)), "nomi di hotel nel file pubblico"); });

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
test("spese: «a persona» al posto di «Media» per la quota di un terzo; «Media» resta solo nel filtro e nelle medie vere; nessuna scritta «a testa»", () => {
  const s = fs.readFileSync("/mnt/data/app/spese.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  assert.ok(!/a testa/i.test(s), "c'e' ancora «a testa»");
  for (const no of ['"Spesa media"', "Media prevista", "<small>spesa media</small>", " (media)", "<span class=\"sec\">Media $", '"Media";']) assert.ok(!s.includes(no), "resta: " + no);
  for (const si of ['"Spesa a persona"', "Prevista a fine viaggio (a persona)", "<small>spesa a persona</small>", "Tour ancora da pagare (a persona)", "Speso in rupie (a persona)", "A persona ${M.fmtEUR(M.aTesta(perGiorno", '[["", "Media"]', "Media al giorno (reale)", "Budget medio al giorno (stima)", "Cambio medio", "Linea tratteggiata: media"]) assert.ok(s.includes(si), "manca: " + si);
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

test("elimina per sempre: il pulsante c'e' solo per Tommaso, solo nel dettaglio di una voce eliminata, con conferma; l'ospite non lo vede", () => {
  for (const f of ["spese.js", "diario.js"]) { const x = fs.readFileSync("/mnt/data/app/" + f, "utf8"); assert.ok(x.includes('data-az="elimina-sempre"') && x.includes('chi() === "tommaso"') && x.includes("PER SEMPRE") && x.includes('D.eliminaPerSempre(id, "tommaso")'), f);
    const i = x.indexOf("Ripristina quest"), j = x.indexOf("Elimina quest", i); assert.ok(i > 0 && x.slice(i, i + 400).includes("elimina-sempre") && x.slice(i, i + 400).indexOf("elimina-sempre") < (j > 0 ? j - i : 9999), f + ": il pulsante deve stare nel ramo «eliminata»"); }
  assert.ok(fs.readFileSync("/mnt/data/app/app.css", "utf8").includes(".ospite .pagina [data-az=elimina-sempre]"));
});

test("posizione di ricordi e spese: solo il pulsante «Apri in Guru Maps» (nessun link ad Apple Mappe); cifre senza andare a capo", () => {
  const s = fs.readFileSync("/mnt/data/app/spese.js", "utf8"), i = s.indexOf("function posHtml"), f = s.slice(i, s.indexOf("\nfunction apriDettaglio", i));
  assert.ok(f.includes("Apri in Guru Maps") && f.includes('class="btn s piu-b"')); for (const no of ["maps.apple", "Apple", "linkMappaWeb", 'class="lnk"']) assert.ok(!f.includes(no), no);
  const css = fs.readFileSync("/mnt/data/app/app.css", "utf8"); assert.match(css, /\.dato>b:has\(\.dop,\.v-eur,\.v-inr\)\{[^}]*flex:none[^}]*white-space:nowrap/); assert.match(css, /\.v-eur,\.v-inr,\.dop\{white-space:nowrap\}/);
});

test("note informative: l'avviso delle tappe e le note delle Impostazioni stanno in un'icona con finestra (nessun testo perso); gli avvisi che chiedono un'azione restano visibili", () => {
  const app = fs.readFileSync("/mnt/data/app/app.js", "utf8"), s = fs.readFileSync("/mnt/data/app/spese.js", "utf8"), css = fs.readFileSync("/mnt/data/app/app.css", "utf8");
  const i = app.indexOf("function luoghiCorpo"), f = app.slice(i, app.indexOf("\nfunction luoghi()", i)); assert.ok(f.includes("UIKit.infoBtn") && f.includes("g.avviso") && !f.includes('class="avv-p"'));
  assert.ok(!/\(\?<[=!]/.test(app + s), "lookbehind nelle espressioni regolari: non funziona sugli iPhone piu' vecchi");
  const j = s.indexOf("function paginaImpostazioni"), imp = s.slice(j, s.indexOf("apri(html, el => {", j));
  assert.ok(!imp.includes('class="nota nota-m"') && !imp.includes('class="avv-p"')); assert.ok((imp.match(/infoBtn\(/g) || []).length >= 5);
  for (const k of ["Ogni modifica porta il nome", "È il cambio unico", "Serve per la stima del totale", "Serve alla previsione", "Quando c’è la rete", "I dati restano sempre su questo telefono", "Servono per provare l’app"]) assert.ok(imp.includes(k), k + ": testo perso");
  assert.ok(s.includes("Questo telefono non permette di salvare i dati") && /const avv = D\.persistente \? "" : `<p class="avv-p">/.test(s), "l'avviso di salvataggio non attivo deve restare visibile");
  for (const k of [".info-b{", ".modale{", ".modale-c{", ".modale-b{", "body.blocca-m{"]) assert.ok(css.includes(k), k);
  assert.match(css, /\.info-b\{[^}]*width:44px;height:44px/); assert.ok(s.includes("chiudiInfo(true); }") && s.includes('key === "Escape"') && s.includes('aria-modal') && s.includes("apriInfo(d, b)") && s.includes("modaleFuoco = da || document.activeElement"));
});

test("voli (Kit riservato): dati giusti nello script SQL, niente di tutto questo nei file pubblici dell'app", () => {
  const q = fs.readFileSync("/mnt/data/supabase-voli.sql", "utf8"), js = [...q.matchAll(/\$j\$(.*?)\$j\$/gs)].map(m => JSON.parse(m[1]));
  assert.equal(js.length, 2); const [v, r] = js, tutto = JSON.stringify(js);
  assert.equal(v.id, "k-voli"); assert.equal(r.id, "k-voli-regole"); assert.match(q, /'DA-INSERIRE'::text as azal.*ai_int.*ai_rie/);
  const ic = new Set(["aereo","letto","treno","auto","valigia","casa","spunta","chiudi","euro","documento","info","campana","persona","persone","edificio","avviso","messaggio","camera","lucchetto","tazza","croce","sacchetto","ricevuta","calendario","carta","modifica","etichetta","stella","aiuto","telefono","link","posizione","scarica"]);
  for (const x of [...v.voci, ...r.voci]) { assert.ok(x[0] && x[1] && ic.has(x[2].i), x[0]); if (x[2].t) assert.ok(["cf", "av"].includes(x[2].k), x[0]); }
  const d = k => v.voci.find(x => x[0].includes(k))[1];
  assert.match(d("Milano → Baku"), /J236[\s\S]*Malpensa T1 10:45 → Baku T1 18:25/); assert.match(d("Baku → Nuova Delhi"), /J257[\s\S]*Baku T1 21:30 → Delhi T3 03:15/);
  assert.match(d("Varanasi → Delhi"), /AI2422[\s\S]*Varanasi \(terminal unico\) 18:00 → Delhi T3 19:35/); assert.match(d("Delhi → Milano"), /AI137[\s\S]*Delhi T3 13:45 → Malpensa T1 19:15/);
  assert.equal(v.voci.filter(x => x[2].t === "Da confermare").length, 1); assert.ok(!/booked by self/i.test(tutto));
  assert.match(d("Codici"), /§AZAL§/); assert.ok(q.includes("§AZAL§") && q.includes("§AI_INT§") && q.includes("§AI_RIE§"));
  for (const f of fs.readdirSync("/mnt/data/app").filter(f => /\.(js|html|json|webmanifest|css)$/.test(f))) { const s = fs.readFileSync("/mnt/data/app/" + f, "utf8"); for (const no of ["J236", "J257", "AI2422", "AI137", "Azerbaijan", "Heydar", "IndiGo", "7182"]) assert.ok(!s.includes(no), f + " contiene " + no); }
  assert.ok(!/k-voli'/.test(fs.readFileSync("/mnt/data/supabase-kit.sql", "utf8")));
  assert.ok(P.kit.some(k => k.id === "k-voli-regole") && P.kitIcone["k-voli-regole"] === "documento");
  const ap = fs.readFileSync("/mnt/data/app/app.js", "utf8"), css = fs.readFileSync("/mnt/data/app/app.css", "utf8"); assert.ok(ap.includes('class="kit-et') && /\.kit-c li span\{white-space:pre-line/.test(css));
});

test("voli: nessun posto a sedere scritto (ne' nell'app ne' nello script); bagaglio: andata senza stiva, ritorno con 1 collo; azione «Ricevere dettaglio voli interni» in «Da chiudere»", () => {
  const q = fs.readFileSync("/mnt/data/supabase-voli.sql", "utf8"), js = [...q.matchAll(/\$j\$(.*?)\$j\$/gs)].map(m => JSON.parse(m[1])), tutto = JSON.stringify(js);
  assert.ok(!/\b\d{1,2}[A-K]\b/.test(tutto.replace(/\b(?:(?:AI|J)\d+|6E)\b/g, "")) && !/\bposto\b|\bseat\b/i.test(tutto), "c'e' un posto scritto");
  assert.ok(js[0].voci.some(x => /lun 28\/12/.test(x[0])) && !/sab 28\/12/.test(tutto));
  const b = js[1].voci.filter(x => x[0].startsWith("Bagaglio")); assert.equal(b.length, 2);
  assert.match(b[0][1], /NON incluso/); assert.equal(b[0][2].k, "av"); assert.match(b[1][0], /ritorno/); assert.match(b[1][1], /1 collo incluso \(1PC\)/); assert.match(b[1][1], /AI137/);
  const k = P.kit.find(x => x.id === "k-aperti"), v = k.voci.find(x => /Compagnia del volo Delhi → Jaisalmer/.test(x[0])); assert.ok(v && /Jaisalmer/.test(v[1]));
  assert.ok(!/J236|J257|AI2422|AI137|Azerbaijan|Air India|IndiGo|7182/.test(JSON.stringify(k)));
});

test("voli interni: Udaipur → Jaipur completo (IndiGo 6E 7182, T2, 7 kg a mano e 15 in stiva); Delhi → Jaisalmer con orari e T1 ma compagnia ancora da confermare", () => {
  const q = fs.readFileSync("/mnt/data/supabase-voli.sql", "utf8"), v = JSON.parse([...q.matchAll(/\$j\$(.*?)\$j\$/gs)][0][1]);
  const jai = v.voci.find(x => /Udaipur → Jaipur/.test(x[0])), jsa = v.voci.find(x => /Delhi → Jaisalmer/.test(x[0]));
  assert.match(jai[1], /IndiGo 6E 7182[\s\S]*Udaipur 15:30 → Jaipur T2 16:35[\s\S]*7 kg a mano, 15 kg in stiva/); assert.ok(!jai[2].t);
  assert.match(jsa[1], /Delhi T1 13:15 → Jaisalmer 14:55[\s\S]*7 kg a mano, 15 kg in stiva/); assert.equal(jsa[2].t, "Da confermare");
  assert.ok(!/IndiGo/.test(jsa[1]), "compagnia non indicata nei dati: non va inventata");
});

test("documenti (schermate): script nell'ordine giusto e in cache offline, scheda nel Kit dopo «Regole dei voli», nascosta all'ospite, icone esistenti, nessun file di documenti nell'app", () => {
  const ix = fs.readFileSync("/mnt/data/app/index.html", "utf8"), sw = fs.readFileSync("/mnt/data/app/sw.js", "utf8"), ap = fs.readFileSync("/mnt/data/app/app.js", "utf8"), ui = fs.readFileSync("/mnt/data/app/documenti-ui.js", "utf8"), css = fs.readFileSync("/mnt/data/app/app.css", "utf8");
  assert.ok(/<script src="documenti\.js"><\/script>[\s\S]*<script src="sync-ui\.js"><\/script>\s*<script src="documenti-ui\.js"><\/script>\s*<script src="guida-dati\.js">/.test(ix)); assert.ok(/"documenti\.js","documenti-ui\.js"/.test(sw));
  assert.ok(/k\.id === "k-voli-regole" && window\.DocumentiUI \? DocumentiUI\.html\(\)/.test(ap) && /DocumentiUI\.aggancia\(pc\)/.test(ap));
  assert.match(ui, /function html\(\) \{\s*if \(ospite\(\)\) return ""/); assert.match(ui, /Doc\.aggiungi\(Object\.assign\(dati, \{ mime: scelto\.mime, buf/); assert.ok(!/fetch\(|XMLHttp|\/rest\/v1|\/storage\/v1/.test(ui), "le schermate non parlano con la rete: lo fa il motore");
  const simboli = new Set([...ix.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map(x => x[1])); for (const n of [...ui.matchAll(/ic\("([a-z]+)"\)/g)].map(x => x[1])) assert.ok(simboli.has(n), "manca l'icona " + n);
  for (const s of [".doc-fb", ".doc-i", ".doc-r", ".doc-m", ".doc-add-r", ".doc-modale", ".doc-form"]) assert.ok(css.includes(s), s);
  assert.ok(!fs.readdirSync("/mnt/data/app").some(f => /\.(pdf|heic)$/i.test(f)));
});

test("documenti (modifica ed elimina): «Modifica» per tutti, «Elimina» solo se si e' scelto Tommaso, con conferma; icone esistenti", () => {
  const ui = fs.readFileSync("/mnt/data/app/documenti-ui.js", "utf8"), ix = fs.readFileSync("/mnt/data/app/index.html", "utf8"), simboli = new Set([...ix.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map(x => x[1]));
  assert.match(ui, /data-doc-mo="modifica"/); assert.match(ui, /K\.chi\(\) === "tommaso" \? `<button[^`]*data-doc-mo="elimina"/);
  const f = ui.slice(ui.indexOf("async function azElimina"), ui.indexOf("function aggancia"));
  assert.match(f, /if \(K\.chi\(\) !== "tommaso"\)[\s\S]*if \(!confirm\([\s\S]*Doc\.elimina\(id, "tommaso"\)/); assert.ok(f.indexOf("confirm(") < f.indexOf("Doc.elimina("), "prima la conferma");
  for (const n of [...ui.matchAll(/ic\("([a-z]+)"\)/g)].map(x => x[1])) assert.ok(simboli.has(n), "manca l'icona " + n);
  assert.ok(/mod \? "Salva le modifiche"/.test(ui) && /Doc\.modifica\(vec\.id, dati\)/.test(ui));
});

test("documenti (riga e finestra): una riga = un documento che si apre al tocco; azioni nella finestra dal tasto in fondo alla riga; «Aggiungi» e' l'ultima riga; nessun tecnicismo sotto l'elenco", () => {
  const ui = fs.readFileSync("/mnt/data/app/documenti-ui.js", "utf8"), v = ui.slice(ui.indexOf("function voce("), ui.indexOf("function valore()")), c = ui.slice(ui.indexOf("function corpo()"), ui.indexOf("function html()"));
  assert.match(v, /class="doc-r" data-doc-az="apri"[\s\S]*doc-n[\s\S]*doc-d[\s\S]*doc-p/); assert.match(v, /class="doc-m" data-doc-az="menu"[\s\S]*ic\("altro"\)/);
  assert.ok(!/data-doc-az="(?:modifica|elimina|condividi)"/.test(v), "le azioni non stanno nella riga");
  assert.ok(c.indexOf("vis.map(voce)") < c.indexOf("${aggiungi}"), "«Aggiungi documento» dopo la lista"); assert.match(c, /class="doc-add-r" data-doc-az="nuovo"/);
  assert.ok(!/GitHub|mai su Supabase|stanno su Supabase|Una volta scaricati si aprono/.test(ui), "tecnicismi");
  const m = ui.slice(ui.indexOf("function apriMenu("), ui.indexOf("function aggancia("));
  for (const az of ["apri", "condividi", "modifica", "elimina"]) assert.ok(m.includes(`data-doc-mo="${az}"`), az); assert.match(m, /Escape|tastiMenu/); assert.match(m, /e\.target === el/);
});

test("spese: «Doveva» non c'e' piu': si dice «Spese sostenute»; la legenda della torta ha nome e percentuale su due righe; i bottoni della dashboard non vanno a capo", () => {
  const s = fs.readFileSync("/mnt/data/app/spese.js", "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, ""), css = fs.readFileSync("/mnt/data/app/app.css", "utf8");
  assert.ok(!/doveva/i.test(s), "c'e' ancora «doveva»"); assert.ok(!/sw-d"><\/span> dovuto/.test(s), "legenda con «dovuto»");
  for (const si of ['riga("d", "Spese sostenute"', '<span class="sw sw-d"></span> spese sostenute', '"Pagato e spese sostenute"', '["Spese sostenute"']) assert.ok(s.includes(si), "manca: " + si);
  assert.match(css, /\.leg small\.bl\{display:block/); assert.match(css, /\.dsub-b\{white-space:nowrap/); assert.match(css, /\.pd\{grid-template-columns:118px/);
});

test("torta: ogni fetta e ogni riga della legenda si tocca (seleziona/deseleziona), il centro la toglie; il centro mostra nome e importo; il dettaglio sotto si evidenzia", () => {
  const s = fs.readFileSync("/mnt/data/app/spese.js", "utf8"), css = fs.readFileSync("/mnt/data/app/app.css", "utf8"), c = s.slice(s.indexOf("function ciambella"), s.indexOf("// serie nel tempo"));
  assert.match(c, /class="seg"[^`]*data-az="seg" data-i="\$\{i\}"[^`]*tabindex="0" role="button" aria-pressed="false"/); assert.match(c, /class="leg" role="button" tabindex="0" aria-pressed="false" data-az="seg" data-i="\$\{i\}"/);
  assert.match(c, /class="foro"[^>]*data-az="seg-off"/); assert.match(c, /class="dc1"[^>]*data-az="seg-off"/); assert.match(c, /role="group"/); assert.ok(!/role="img"/.test(c.slice(c.indexOf("const svg"), c.indexOf("const leg"))));
  const f = c.slice(c.indexOf("function selFetta")); assert.match(f, /i === segs\.findIndex\(x => x\.classList\.contains\("sel"\)\)\) i = -1/); assert.match(f, /t1\.textContent = i >= 0 \? segs\[i\]\.dataset\.e/); assert.match(f, /toggleAttribute\("data-sel"/);
  assert.match(s, /case "seg": selFetta\(b\.closest\("\.dsez"\), \+b\.dataset\.i, !!b\.closest\("svg"\)\)/); assert.match(s, /case "seg-off": selFetta\(b\.closest\("\.dsez"\), -1\)/); assert.match(s, /matches\("\[data-az=seg\]"\)\) \{ e\.preventDefault\(\); azione\("seg"/);
  for (const r of [/\.donut\[data-sel\] \.seg\{opacity:\.28\}/, /\.donut\[data-sel\] \.seg\.sel\{opacity:1;stroke-width:7\.6\}/, /\.dsez\.tsel>\.leg:not\(\.sel\)\{opacity:\.55\}/, /\.dsez>\.leg\.sel\{background:var\(--fill\)[^}]*margin-left:6px;margin-right:6px;padding-left:10px;padding-right:10px/]) assert.match(css, r);
});

test("saldi: riga corta (nome, deve dare/ricevere, importo in euro) con tasto «i»; i dettagli (ha pagato, spese sostenute, rimborsi, rupie) stanno nella finestra; «Doveva» non c'e'", () => {
  const s = fs.readFileSync("/mnt/data/app/spese.js", "utf8"), css = fs.readFileSync("/mnt/data/app/app.css", "utf8"), t = s.slice(s.indexOf("function tabSaldi"), s.indexOf("function barre"));
  assert.match(t, /class="dato saldo"><span>\$\{esc\(nome\(id\)\)\}<small class="sec bl">\$\{et\}<\/small><\/span><b>/); assert.match(t, /infoBtn\("Saldo di " \+ nome\(id\), par\)/);
  const riga = t.slice(t.indexOf('class="dato saldo"'), t.indexOf("infoBtn(")); assert.ok(!/ha pagato|spese sostenute|dopSegno|v-inr/i.test(riga), "troppi dati nella riga");
  for (const x of ['["Ha pagato"', '["Spese sostenute"', '["Rimborsi già registrati"', '["Saldo"', "≈ "]) assert.ok(t.includes(x), "manca nella finestra: " + x);
  assert.ok(t.indexOf("<h2>Saldi</h2>") < t.indexOf("<h2>Per pareggiare</h2>") && t.indexOf("<h2>Per pareggiare</h2>") < t.indexOf("nuovo-rimborso"));
  assert.match(css, /\.dato\.saldo\{display:flex/); assert.ok(!/doveva/i.test(t));
});

test("luoghi: carosello dei ricordi nella scheda (si scorre col dito, puntini sulla foto, tasto tondo per aprire il ricordo); la foto della guida sparisce quando c'e' una foto nostra; foto lette solo per la diapositiva visibile e le vicine", () => {
  const app = fs.readFileSync("/mnt/data/app/app.js", "utf8"), css = fs.readFileSync("/mnt/data/app/app.css", "utf8");
  for (const k of ["function caroselloHtml", "function diapositivaHtml", "function attivaVicine", "function vaiACar", "function altezzaCar", "data-foto-l", "ArrowRight", "ArrowLeft", "aria-roledescription", 'class="lg-pt"', 'class="lg-apri"']) assert.ok(app.includes(k), "manca " + k);
  for (const no of ['data-lr="prec"', 'data-lr="succ"', "lg-fr", "lg-ct", "lg-cn", "Apri il ricordo nel Diario</button>"]) assert.ok(!app.includes(no) && !css.includes(no), "c'e' ancora " + no);
  const j = app.indexOf("function ricordoLuogoHtml"), r = app.slice(j, app.indexOf("\n}\n", j));
  assert.ok(r.includes("!lista.some(r => r.photo)") && r.includes("l.foto.src"), "la foto della guida si vede solo senza foto nostre"); assert.ok(!r.includes("figcaption"));
  assert.ok(r.includes("Aggiungi un altro ricordo") && r.includes("!ospiteOra()"), "aggiungere un altro ricordo, non per l'ospite");
  assert.ok(app.includes("ricordiDi(id).some(r => r.createdBy === chiSono())"), "l'invito dopo la spunta si fa solo a chi non ha ancora un suo ricordo");
  for (const re of [/\.lg-car\{[^}]*scroll-snap-type:x mandatory/, /\.lg-sl\{[^}]*flex:0 0 100%/, /\.lg-apri\{[^}]*width:44px;height:44px[^}]*border-radius:50%/, /\.lg-apri\{[^}]*top:10px;right:10px/, /\.lg-pt\{[^}]*position:absolute/, /\.lg-car\{[^}]*align-items:flex-start/, /prefers-reduced-motion:reduce\)\{\.lg-car\{transition:none\}/]) assert.match(css, re);
  assert.ok(!/<img[^>]*data-foto="\$\{esc\(r\.photo\.id\)\}"[^>]*lg-sl/.test(app), "le foto del carosello non partono tutte insieme");
});