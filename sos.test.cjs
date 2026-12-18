const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
globalThis.Motore = require("/mnt/data/app/motore.js"); require("/mnt/data/app/dati.js");
const M = globalThis.Motore, D = globalThis.Dati, S = require("/mnt/data/app/sos.js"), DATI = require("/mnt/data/app/sos-dati.js"), A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const [T, G, Dv] = M.IDS;

test("sos: telHref accetta numeri veri (Italia, India, brevi) e rifiuta tutto il resto", () => {
  assert.equal(S.telHref("112"), "tel:112"); assert.equal(S.telHref("1363"), "tel:1363"); assert.equal(S.telHref("1800111363"), "tel:1800111363");
  assert.equal(S.telHref("+91 11 26114355"), "tel:+911126114355"); assert.equal(S.telHref(" +39 (02) 123-4567 "), "tel:+39021234567"); assert.equal(S.telHref("+91 8003098718"), "tel:+918003098718");
  for (const no of ["", "  ", "DA-INSERIRE", "12", "+", "javascript:alert(1)", "tel:112", "11 22 abc", "+1234567890123456", "1+1234", null, undefined, 112, "112; rm", "+91 11 26114355 int. 5"]) assert.equal(S.telHref(no), null, JSON.stringify(no));
});
test("sos: WhatsApp solo con prefisso internazionale", () => {
  assert.equal(S.waHref("+91 98765 43210"), "https://wa.me/919876543210"); assert.equal(S.waHref("98765 43210"), null); assert.equal(S.waHref("112"), null); assert.equal(S.waHref("DA-INSERIRE"), null);
});
test("sos: i dati pubblici corrispondono alle ricerche P2 e P2b (numeri, Ambasciata, ospedali) e non inventano niente", () => {
  const P2 = JSON.parse(fs.readFileSync("/mnt/data/p2-risposta.json", "utf8")), P2b = JSON.parse(fs.readFileSync("/mnt/data/p2b-risposta.json", "utf8")), cifre = s => String(s || "").replace(/\D/g, "");
  for (const n of ["112", "100", "101", "102", "1363", "1091", "1073"]) assert.ok(DATI.numeri.some(x => x.n === n), n);
  assert.equal(DATI.numeri.length, P2.numeri.length); assert.equal(DATI.numeri[0].n, "112");
  assert.equal(DATI.ambasciata.tel, P2.ambasciata.telefoni[0]); assert.equal(DATI.ambasciata.telEmergenza, P2.ambasciata.emergenza_fuori_orario); assert.equal(DATI.ambasciata.email, P2.ambasciata.email); assert.equal(DATI.ambasciata.indirizzo, P2.ambasciata.indirizzo);
  assert.equal(DATI.unitaCrisi.tel, P2.unita_crisi.numero); assert.equal(DATI.unitaCrisi.tel, P2b.unita_crisi.centralino); assert.ok(!DATI.unitaCrisi.verif, "numero confermato dalla fonte ufficiale: niente badge");
  for (const n of DATI.numeri) assert.ok(S.telHref(n.n), "numero chiamabile: " + n.n);
  for (const x of [DATI.ambasciata.tel, DATI.ambasciata.telEmergenza, DATI.unitaCrisi.tel]) assert.ok(S.telHref(x), x);
  const trovati = P2b.ospedali.filter(o => o.nome), reali = DATI.ospedali.filter(o => !/pubblico/.test(o.nome));
  assert.equal(reali.length, trovati.length); assert.equal(trovati.length, 10);
  for (const f of trovati) {
    const o = DATI.ospedali.find(x => x.nome === f.nome); assert.ok(o, f.nome); assert.equal(o.citta, f.citta); assert.equal(cifre(o.tel), cifre(f.telefono_pronto_soccorso || f.telefono), f.nome + ": pronto soccorso");
    assert.ok(S.telHref(o.tel), f.nome + ": telefono chiamabile"); if (o.centralino) { assert.equal(cifre(o.centralino), cifre(f.telefono)); assert.ok(S.telHref(o.centralino)); assert.notEqual(cifre(o.centralino), cifre(o.tel)); }
    for (const [lab, n] of o.altri) { assert.ok(lab && S.telHref(n), f.nome + ": " + lab); assert.ok(cifre(f.nota).includes(cifre(n)), f.nome + ": " + n + " non e' nella risposta di Perplexity"); }
    assert.equal(o.verif, f.confidenza !== "alta" || f.nome === "Raghuraj Hospital", f.nome + ": badge"); assert.ok(o.nota.length > 20);
  }
  const lead = DATI.ospedali.find(o => /pubblico/.test(o.nome)); assert.equal(lead.citta, "Jaisalmer"); assert.equal(lead.tel, ""); assert.equal(lead.verif, true); assert.equal(P2b.ospedali.find(o => o.citta === "Jaisalmer").nome, null, "P2b non ha trovato nulla a Jaisalmer: resta solo una pista");
  for (const c of DATI.citta) assert.ok(S.ospedaliDi(c).length >= 1, c + ": almeno una voce");
  assert.deepEqual(DATI.citta.map(c => S.ospedaliDi(c).length), [3, 1, 2, 1, 1, 1, 2]);
  const j = JSON.stringify(DATI); assert.ok(!/(?<![A-Za-zàèéìòù])null(?![A-Za-zàèéìòù])/.test(j) && !j.includes("undefined") && !j.includes("DA-INSERIRE"), "null, undefined o DA-INSERIRE nei dati");
});
test("sos: la linea turisti ha il numero lungo di riserva, e dice di provare prima il 1363", () => {
  const t = DATI.numeri.find(x => x.n === "1363"); assert.equal(t.alt, "1800111363"); assert.ok(S.telHref(t.alt)); assert.match(t.nota, /prova prima 1363/); assert.ok(!t.verif);
});
test("sos: la scheda sanitaria si normalizza, taglia i testi lunghi e toglie i caratteri di controllo", () => {
  assert.deepEqual(S.normalizza(undefined), S.schedaVuota()); assert.deepEqual(S.normalizza("x"), S.schedaVuota()); assert.deepEqual(S.normalizza([]), S.schedaVuota());
  const s = S.normalizza({ gs: "A+", allergie: "  penicillina\u0000 \n\n\n\n e noci ", farmaci: "x".repeat(900), note: 5, assic: { compagnia: "Amex", polizza: "P1", tel: "+39 02 1", extra: 1 }, contatto: { nome: "Mamma", tel: "+39 333 1234567" }, altro: "no" });
  assert.equal(s.gs, "A+"); assert.equal(s.allergie, "penicillina\n\ne noci"); assert.equal(s.farmaci.length, 400); assert.equal(s.note, ""); assert.equal(s.assic.compagnia, "Amex"); assert.ok(!("altro" in s) && !("extra" in s.assic));
  assert.equal(S.normalizza({ gs: "C+" }).gs, "", "gruppo non valido -> vuoto"); for (const g of ["", "0+", "0-", "A+", "A-", "B+", "B-", "AB+", "AB-"]) assert.equal(S.normalizza({ gs: g }).gs, g);
});
test("sos: telefoni sbagliati nella scheda bloccano il salvataggio con un messaggio chiaro; vuoti vanno bene", () => {
  assert.equal(S.erroreScheda(S.normalizza({})), ""); assert.equal(S.erroreScheda(S.normalizza({ assic: { tel: "+39 02 1234567" }, contatto: { tel: "+39 333 1234567" } })), "");
  assert.match(S.erroreScheda(S.normalizza({ assic: { tel: "boh" } })), /assicurazione/); assert.match(S.erroreScheda(S.normalizza({ contatto: { tel: "12" } })), /contatto/);
});
test("sos: stato della scheda - cosa manca", () => {
  assert.deepEqual(S.stato(S.schedaVuota()), { compilata: false, mancano: ["gruppo sanguigno", "assicurazione", "contatto in Italia"] });
  assert.equal(S.stato(S.normalizza({ gs: "0+", assic: { polizza: "123" }, contatto: { tel: "+39 333 1234567" } })).compilata, true);
  assert.deepEqual(S.stato(S.normalizza({ gs: "0+", assic: { tel: "+39 02 1234567" } })).mancano, ["contatto in Italia"]);
});
test("sos: testo della posizione - con e senza GPS, ora dell'India, link a Maps", () => {
  const ms = Date.UTC(2026, 11, 28, 8, 0), pos = { lat: 26.9157123, lon: 70.9083, acc: 18.4 };
  assert.equal(S.quandoIst(ms), "28.12 13:30");
  const t = S.testoPosizione({ nome: "Giuditta", pos, ms, citta: "Jaisalmer" });
  assert.ok(t.includes("Posizione di Giuditta (28.12 13:30, ora dell’India)") && t.includes("https://maps.google.com/?q=26.915712,70.908300") && t.includes("Precisione ±18 m") && t.includes("Da programma: Jaisalmer"));
  const n = S.testoPosizione({ nome: "", pos: null, ms, citta: null }); assert.ok(n.includes("non riesco a trovarla") && !n.includes("http") && n.startsWith("Posizione di Io")); assert.ok(S.testoPosizione({ nome: "G", pos: { lat: "x", lon: 1 }, ms }).includes("non riesco"));
});
test("sos: in che citta' si e' da programma (ora dell'India: mattina fino alle 13, poi sera)", () => {
  const u = (g, h, m = 0) => Date.UTC(2026, 11, g, h, m) - 330 * 60000;
  assert.equal(S.cittaOra(u(28, 9)), "Delhi"); assert.equal(S.cittaOra(u(28, 18)), "Jaisalmer"); assert.equal(S.cittaOra(u(28, 12, 59)), "Delhi"); assert.equal(S.cittaOra(u(28, 13)), "Jaisalmer");
  assert.equal(S.cittaOra(u(31, 8)), "Jaisalmer"); assert.equal(S.cittaOra(u(31, 20)), "Jodhpur");
  assert.equal(S.cittaOra(Date.UTC(2027, 0, 6, 2)), "Agra"); assert.equal(S.cittaOra(Date.UTC(2027, 0, 9, 3)), "Varanasi");
  assert.equal(S.cittaOra(Date.UTC(2027, 0, 10, 15)), "Delhi", "il 10/01 la sera non c'e': resta Delhi");
  assert.equal(S.cittaOra(Date.UTC(2026, 11, 2)), null); assert.equal(S.cittaOra(Date.UTC(2027, 1, 5)), null); assert.equal(S.cittaOra(u(25, 10)), null, "25/12: ancora in Italia/volo");
});
test("sos: contatti del tour dalla riga riservata - solo quelli con telefono valido, mai i segnaposto", () => {
  assert.deepEqual(S.contattiTour(undefined), []); assert.deepEqual(S.contattiTour({}), []); assert.deepEqual(S.contattiTour({ "k-contatti": { voci: "x" } }), []);
  const ris = { "k-contatti": { voci: [["Assistenza 24 ore", "GeTS Holidays", { tel: "+91 98765 43210" }], ["Autista Delhi", "", { tel: "DA-INSERIRE" }], ["Guida", "italiano", { tel: "+91 99999 11111", wa: "+91 99999 11111" }], ["Senza extra"], 5, ["Hotel", "x", { tel: "0141 123456" }]] } };
  const c = S.contattiTour(ris); assert.deepEqual(c.map(x => x.nome), ["Assistenza 24 ore", "Guida", "Hotel"]);
  assert.equal(c[0].href, "tel:+919876543210"); assert.equal(c[0].wa, "https://wa.me/919876543210"); assert.equal(c[2].wa, null, "senza prefisso niente WhatsApp");
});
test("sos: flusso sull'archivio - la scheda si salva come impostazione «sos:<persona>», si rilegge, e il riassunto non contiene dati sanitari", async () => {
  await D.init(); const scheda = S.normalizza({ gs: "0-", allergie: "penicillina", farmaci: "Eutirox 50", assic: { compagnia: "Amex Platinum", polizza: "POL-99887", tel: "+39 02 7777" }, contatto: { nome: "Anna", tel: "+39 333 1234567" } });
  await D.impostaK(S.chiave(G), scheda, G, "Scheda SOS di Giuditta aggiornata");
  assert.deepEqual(S.normalizza(D.imp("sos:giuditta")), scheda); assert.equal(S.normalizza(D.imp("sos:tommaso")).gs, "", "le altre restano vuote");
  const riga = D.log().at(-1); assert.equal(riga.kind, "impostazione"); assert.equal(riga.ref, "sos:giuditta"); assert.equal(riga.summary, "Scheda SOS di Giuditta aggiornata");
  for (const dato of ["penicillina", "Eutirox", "POL-99887", "Anna", "0-", "333"]) assert.ok(!riga.summary.includes(dato), "nel riassunto: " + dato);
  assert.equal(M.csvLog(D.log()).includes("penicillina"), false, "il CSV del registro non contiene i dati sanitari");
});
test("sos: privacy e ospite - chiave fuori da «visto:», pulsante nascosto all'ospite, nessun dato personale nei file pubblici", () => {
  assert.ok(!"sos:giuditta".startsWith("visto:")); assert.ok(/impostazioni_leggi[\s\S]*k like 'visto:%'/.test(fs.readFileSync("/mnt/data/supabase-setup-v2.sql", "utf8")));
  const js = src("sos.js"); assert.ok(js.includes("if (ospite() || !sbloccata())") && js.includes("fab.remove()") && js.includes('fab.className = "sos-tondo"') && js.includes("doc.body.appendChild(fab)")); assert.match(src("app.css"), /\.ospite \.sos-tondo,body\.bloccata \.sos-tondo\{display:none\}/);
  assert.ok(js.includes('"Scheda SOS di " + M.nome(id) + " aggiornata"') && !/summary.*(allergie|farmaci|polizza)/i.test(js.replace(/\/\*[\s\S]*?\*\//g, "")));
  for (const f of ["sos.js", "sos-dati.js"]) for (const no of ["Florence", "Fifu", "Ratan", "Karohi", "Harsoli", "Kaiser", "Taj Resort", "6E 7182", "AI2422", "AI137", "J236", "J257", "DA-INSERIRE"]) assert.ok(!src(f).includes(no), f + ": " + no);
});
test("sos: cablaggio - script dopo rapide.js, in cache, versione 59, tutti i testi dell'utente passano da esc()", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("rapide.js") > -1 && p("sos-dati.js") > p("rapide.js") && p("sos.js") > p("sos-dati.js") && p("diario.js") > p("sos.js") && p("app.js") > p("sos.js"));
  const sw = src("sw.js"); assert.ok(+/^const CODICE="india-v(\d+)"/.exec(sw)[1] >= 59); const files = JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]); for (const f of ["sos.js", "sos-dati.js"]) assert.ok(files.includes(f), f);
  const js = src("sos.js"); for (const k of ["s.allergie", "s.farmaci", "s.note", "s.assic.compagnia", "s.contatto.nome", "x.nome", "x.descr", "o.nome"]) assert.ok(!new RegExp("\\$\\{" + k.replace(/\./g, "\\.") + "\\}").test(js), "senza esc: " + k);
  assert.ok(js.includes("multi(s.allergie)") && js.includes("esc(s.gs)") && js.includes("esc(M.nome(id))"));
});
test("sos: i tre numeri rapidi non si spezzano, la posizione non aspetta piu' di 8 secondi e ripiega sul GPS gia' noto", () => {
  const js = src("sos.js"), css = src("app.css"); assert.equal(S.ATTESA_POS, 8000);
  assert.ok(js.includes('class="sos-tel q"') && js.includes("<b>${esc(x.n)}</b><span>") && /\.sos-tel\.q\{[^}]*overflow-wrap:normal/.test(css));
  assert.ok(js.includes("Promise.race([K.posizione({ forza: true }), new Promise(r => setTimeout(() => r(null), ATTESA_POS))])") && js.includes("K.gps.ultima()") && js.includes("Non trovo il GPS"));
  assert.ok(js.includes("Invia la mia posizione") && !js.includes("Trova e invia"));
});
test("sos: i collegamenti WhatsApp non sono sottolineati; la nota sul GPS parla di «da programma» solo se c'e' una tappa", () => {
  assert.match(src("app.css"), /\.sos a\.btn\{text-decoration:none\}/); assert.ok(src("sos.js").includes('${cittaOra(ms) ? " Il messaggio dice comunque dove dovreste essere da programma." : ""}'));
});
test("sos: linea 1363 in 12 lingue con l'italiano (P2b); Unita' di Crisi senza linea diretta; ospedali con piu' numeri e avviso sull'anticipo", () => {
  const P2b = JSON.parse(fs.readFileSync("/mnt/data/p2b-risposta.json", "utf8")), t = DATI.numeri.find(x => x.n === "1363");
  assert.equal(P2b.linea_1363.italiano, true); assert.equal(P2b.linea_1363.lingue.length, 12); assert.ok(t.nota.includes("12 lingue") && t.nota.includes("italiano") && /telefono straniero/.test(t.nota) && !/possono non funzionare/.test(t.nota));
  assert.equal(P2b.unita_crisi.linea_diretta_h24, null); assert.match(DATI.unitaCrisi.nota, /Non risulta una linea diretta separata/);
  const js = src("sos.js"), css = src("app.css"); assert.ok(js.includes('"Pronto soccorso"') && js.includes('"Centralino"') && js.includes("(o.altri || [])") && js.includes("conserva tutte le ricevute"));
  assert.match(css, /\.sos-tel\.n\{[^}]*justify-content:flex-start/); assert.ok(!/\$\{o\.nome\}|\$\{o\.nota\}|\$\{o\.tel\}/.test(js), "testi sempre da esc()");
  assert.ok(+/^const CODICE="india-v(\d+)"/.exec(src("sw.js"))[1] >= 60);
});
test("sos: numeri dell'Ambasciata e dell'Unita' di Crisi su due righe (numero intero + etichetta), «Da chiudere» con il punto sull'assicurazione", () => {
  const js = src("sos.js"); assert.ok(js.includes('num(telHref(a.tel), a.tel, "Ufficio")') && js.includes('"Emergenze fuori orario"') && js.includes('num(telHref(u.tel), u.tel, "Centralino")') && !js.includes('"Ufficio " + a.tel'));
  const P = JSON.parse(src("piano-dati.js").split("=").slice(1).join("=").trim().replace(/;$/, "")), k = P.kit.find(x => x.id === "k-aperti");
  assert.equal(k.valore, "10 punti"); assert.equal(k.voci.length, 10); assert.match(k.voci[5][0], /^06 · Assicurazione/); assert.match(k.voci[5][1], /Amex Platinum/); assert.match(k.voci[5][1], /confermato per telefono/); assert.ok(!/vaccinazioni|tropicali/.test(k.voci[5][1]), "il documento Amex non parla di vaccinazioni");
  assert.equal(M.chiaveChiuso(k.voci[5][0]), "chiuso:assicurazione-dei-tre");
  for (const no of ["Chubb", "42115311", "954 476", "POL-"]) assert.ok(!src("piano-dati.js").includes(no), "dato assicurativo non verificato nel file pubblico: " + no);
});
