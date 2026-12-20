/* v160 · i posti (mercati, terrazze, negozi, panoramici, foto) sono GUIDA DEL VIAGGIO: stanno nel Piano, sotto ogni tappa; nella Foto non ci sono piu'. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), A_ = __dirname + "/";
globalThis.window = globalThis; globalThis.Astro = require(A_ + "astro.js"); const O = require(A_ + "oggi.js"); globalThis.Oggi = O; require(A_ + "guida-dati.js"); require(A_ + "pratico-dati.js"); require(A_ + "posti-dati.js"); const P = require(A_ + "posti.js");
const src = f => fs.readFileSync(path.join(__dirname, f), "utf8"), V = globalThis.POSTI.voci, per = id => V.find(v => v.id === id), tx = h => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const luoghi = {}; for (const t of Object.values(globalThis.GUIDA)) for (const l of t.luoghi) luoghi[l.id] = l; const I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
test("v160 posti: i dati sono completi e coerenti (fonte, coordinate in India, vicino_a vero, niente nomi di persona, niente giudizi, niente dati della cena)", () => {
  assert.equal(V.length, 59); assert.equal(new Set(V.map(v => v.id)).size, V.length, "id unici");
  const ACC = ["libero", "con biglietto", "a pagamento", "consumazione obbligatoria", "solo ospiti", "non so"], GG = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
  for (const v of V) { assert.ok(P.CAT[v.categoria], v.id + " categoria"); assert.ok(ACC.includes(v.accesso), v.id + " accesso"); assert.ok(v.fonte && v.fonte.length > 10, v.id + " fonte"); assert.ok(["alta", "media", "bassa"].includes(v.affidabilita));
    assert.ok(v.punto[0] > 6 && v.punto[0] < 36 && v.punto[1] > 68 && v.punto[1] < 98, v.id + " in India"); assert.ok(O.CITTA[v.citta] && P.tappaDi(v), v.id + " citta' e tappa"); assert.ok(v.chiuso.every(g => GG.includes(g)) && v.chiuso_forse.every(g => GG.includes(g)));
    if (v.vicino_a) { assert.ok(luoghi[v.vicino_a.id], v.id + " vicino_a esiste"); assert.ok(v.vicino_a.distanza_m > 0 && v.vicino_a.distanza_m <= 600); } }
  const blob = JSON.stringify(V); assert.ok(!/Giuditta|Tommaso|Davide|WhatsApp/.test(blob)); assert.ok(!/imperdibile|da non perdere|splendid|bellissim|fantastic|magnific|il migliore/i.test(blob), "nessun giudizio");
  assert.deepEqual(V.filter(v => /Stepwell|Makrana/.test(JSON.stringify(v))).map(v => v.id), ["p-jodhpur-001", "p-jodhpur-002"]); assert.ok(!/RAAS|Hitesh|Yadav|7\.500|Cena di Capodanno|referente/i.test(blob));
});
test("v160 posti: ogni posto sta in una tappa del Piano (Udaipur con Jodhpur, Agra con Jaipur) e il totale torna", () => {
  const n = t => P.nPosti(t); assert.deepEqual(["delhi", "jaisalmer", "jodhpur", "jaipur", "varanasi"].map(n), [14, 12, 14, 14, 5]); assert.equal(["delhi", "jaisalmer", "jodhpur", "jaipur", "varanasi"].reduce((s, t) => s + n(t), 0), 59);
  assert.deepEqual(P.postiTappa("jodhpur").map(c => [c.citta, c.n]), [["Jodhpur", 6], ["Udaipur", 8]]); assert.deepEqual(P.postiTappa("jaipur").map(c => [c.citta, c.n]), [["Jaipur", 11], ["Agra", 3]]); assert.deepEqual(P.postiTappa("jaisalmer")[0].gruppi.map(g => g.cat), ["mercato", "negozio", "terrazza", "panoramico", "foto"]); assert.deepEqual(P.postiTappa("atlantide"), []);
  const c = P.conteggi(); assert.equal(Object.values(c).reduce((a, b) => a + b, 0), 59);
});
test("v160 posti: le chiusure contro il calendario vero del viaggio (giorno della settimana e citta' in cui sei)", () => {
  assert.equal(P.giornoSett("2026-12-27"), "Dom"); assert.equal(P.giornoSett("2027-01-05"), "Mar"); assert.equal(P.giornoSett("boh"), null);
  assert.deepEqual(P.chiusureViaggio(per("p-delhi-001")), { chiuso: ["2026-12-27", "2027-01-10"], forse: [] }); assert.deepEqual(P.chiusureViaggio(per("p-jaipur-002")), { chiuso: ["2027-01-03"], forse: ["2027-01-05"] }); assert.deepEqual(P.chiusureViaggio(per("p-delhi-006")).chiuso, ["2026-12-26", "2026-12-28"]);
  assert.deepEqual(P.chiusureViaggio({ chiuso: ["Dom"], chiuso_forse: [], citta: "Atlantide" }), { chiuso: [], forse: [] });
  const h = P.htmlTappa("delhi", I), t = tx(h); assert.ok(/Dariba Kalan/.test(t) && /chiuso di domenica/.test(t), "il segno «chiuso di domenica» sta sulla riga"); assert.ok(/Secondo la fonte, chiuso nei giorni in cui sei qui: dom 27\/12, dom 10\/01/.test(t), "e il dettaglio nella scheda, attribuito alla fonte");
});
test("v160 posti: la sezione di una tappa e le schede (cosa e', fonte, affidabilita', cosa non si sa, legame col luogo)", () => {
  const h = P.htmlTappa("jaisalmer", I), t = tx(h); assert.ok(h.includes('id="posti-jaisalmer"') && /Posti da conoscere 12/.test(t) && /Verificati il 20\/12\/2026: orari e chiusure cambiano/.test(t) && /Mercati 3/.test(t) && /Terrazze 4/.test(t), t.slice(0, 400));
  assert.equal((h.match(/<details class="pst"/g) || []).length, 12); assert.ok(h.includes('data-luogo-vai="l-jsforte"') && /Vicino a Forte di Jaisalmer|Vicino a .*· \d+ m/.test(t), "dal posto al luogo");
  assert.ok(/Affidabilità (alta|media|bassa)/.test(t) && /Fonte/.test(t) && h.includes('href="guru://'), "affidabilita', fonte, indicazioni"); assert.ok(!/consigliat|da non perdere|imperdibile|il migliore/i.test(t), "nessun giudizio"); assert.ok(!/undefined|NaN|\bnull\b/.test(h));
  const j = tx(P.htmlTappa("jodhpur", I)); assert.ok(/Jodhpur 6/.test(j) && /Udaipur 8/.test(j), "tappa con due citta': due titoli"); assert.ok(/Affidabilità bassa: una sola fonte debole/.test(tx(P.schedaPosto(V.find(v => v.affidabilita === "bassa"), {}, I)))); assert.equal(P.htmlTappa("atlantide"), "");
  assert.ok(/stimat/i.test(tx(P.schedaPosto(V.find(v => /stimat/i.test(v.note || "")), {}, I))), "se il punto e' stimato, lo dice");
});
test("v160 posti: «Qui vicino» nella scheda del luogo, dal piu' vicino; niente se non ci sono posti", () => {
  const L = P.postiVicini("l-jsforte"); assert.ok(L.length >= 8); assert.deepEqual(L.map(v => v.vicino_a.distanza_m), L.map(v => v.vicino_a.distanza_m).slice().sort((a, b) => a - b));
  const h = P.htmlVicini("l-jsforte", I); assert.equal((h.match(/data-posto-vai="/g) || []).length, L.length); assert.ok(/Qui vicino/.test(tx(h)) && /a \d+ m/.test(tx(h))); assert.equal(P.htmlVicini("l-taj", I), ""); assert.equal(P.postiVicini("l-nonesiste").length, 0);
});
test("v160 posti: il collegamento con il resto dell'app e la Foto senza posti", () => {
  const a = src("app.js"), ix = src("index.html"), sw = src("sw.js"), css = src("app.css"), p = src("posti.js").replace(/\/\*[^]*?\*\//g, ""), ml = src("mappa-libera.js"), ui = src("foto-ui.js"), fl = src("fotoluce.js");
  for (const q of ["Posti.htmlTappa(t.id, ic)", "Posti.htmlVicini(l.id, ic)", "Posti.nPosti(t.id)", "function vaiAPosto(id)", "function vaiALuogoGuida(id)", "function vaiASezionePosti(tappa)", "[data-posto-vai]", "[data-luogo-vai]", "[data-posti-vai]"]) assert.ok(a.includes(q), "app.js: " + q);
  assert.ok(ix.includes('<script src="posti-dati.js"></script>\n<script src="posti.js"></script>') && ix.indexOf("posti.js") < ix.indexOf("app.js") && sw.includes('"posti.js"'), "in pagina e in cache");
  for (const q of [".pst-sez{", ".pst{", ".pst-ch.pst-no{", ".cap-pst{", ".pst-v{", "@keyframes pst-evid"]) assert.ok(css.includes(q), "css " + q);
  assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sessionStorage/.test(p), "nessuna rete e nessun salvataggio");
  for (const [n, s] of [["mappa-libera.js", ml.replace(/\/\*[^]*?\*\//g, "")], ["foto-ui.js", ui], ["fotoluce.js", fl]]) assert.ok(!/POSTI|postiVicini|data-mp-cat|data-mp-pin|data-sim-posto|htmlPostiVicini|apriPosto/.test(s), n + ": i posti non sono piu' nella Foto");
  assert.ok(!/\.mp-pin|\.mp-cats|\.mp-card|\.sim-pq/.test(css), "nessuna regola dei vecchi posti sulla mappa");
});
