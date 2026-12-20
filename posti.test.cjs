/* v160 · i posti (mercati, terrazze, negozi, panoramici, foto) sono GUIDA DEL VIAGGIO: stanno nel Piano, sotto ogni tappa; nella Foto non ci sono piu'. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), A_ = __dirname + "/";
globalThis.window = globalThis; globalThis.Astro = require(A_ + "astro.js"); const O = require(A_ + "oggi.js"); globalThis.Oggi = O; require(A_ + "guida-dati.js"); require(A_ + "pratico-dati.js"); require(A_ + "posti-dati.js"); const P = require(A_ + "posti.js");
const src = f => fs.readFileSync(path.join(__dirname, f), "utf8"), V = globalThis.POSTI.voci, per = id => V.find(v => v.id === id), tx = h => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const luoghi = {}; for (const t of Object.values(globalThis.GUIDA)) for (const l of t.luoghi) luoghi[l.id] = l; const I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
const INFO = h => [...h.matchAll(/data-info="([^"]*)"/g)].map(m => JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")));
const HAS = (L, k, rx) => L.some(d => d.p.some(x => Array.isArray(x) && x[0] === k && rx.test(x[1])));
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
  const h = P.htmlTappa("delhi", I), t = tx(h); assert.ok(/Dariba Kalan/.test(t) && /chiuso di domenica/.test(t), "il segno «chiuso di domenica» sta sulla riga"); assert.ok(/Chiuso dom 27\/12, dom 10\/01 · secondo la fonte/.test(t), "e il dettaglio nella scheda, attribuito alla fonte");
});
test("v160 posti: la sezione di una tappa e le schede (cosa e', fonte, affidabilita', cosa non si sa, legame col luogo)", () => {
  const h = P.htmlTappa("jaisalmer", I), t = tx(h); assert.ok(h.includes('id="posti-jaisalmer"') && /Posti da conoscere 12/.test(t) && /Verificati il 20\/12\/2026: orari e chiusure cambiano/.test(t) && /Mercati 3/.test(t) && /Terrazze 4/.test(t), t.slice(0, 400));
  assert.equal((h.match(/<details class="pst"/g) || []).length, 12); assert.ok(h.includes('data-luogo-vai="l-jsforte"') && /Vicino a Forte di Jaisalmer|Vicino a .*· \d+ m/.test(t), "dal posto al luogo");
  assert.ok(HAS(INFO(h), "Affidabilità: ", /^(alta|media|bassa)/) && HAS(INFO(h), "Fonte: ", /\S/) && h.includes('href="guru://'), "affidabilita', fonte, indicazioni"); assert.ok(!/consigliat|da non perdere|imperdibile|il migliore/i.test(t), "nessun giudizio"); assert.ok(!/undefined|NaN|\bnull\b/.test(h));
  const j = tx(P.htmlTappa("jodhpur", I)); assert.ok(/Jodhpur 6/.test(j) && /Udaipur 8/.test(j), "tappa con due citta': due titoli"); assert.ok((s => HAS(INFO(s), "Affidabilità: ", /^bassa/) && /dato poco sicuro/.test(tx(s)))(P.schedaPosto(V.find(v => v.affidabilita === "bassa"), {}, I))); assert.equal(P.htmlTappa("atlantide"), "");
  assert.ok(/stimat/i.test(JSON.stringify(INFO(P.schedaPosto(V.find(v => /stimat/i.test(v.note || "")), {}, I)))), "se il punto e' stimato, lo dice");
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

test("v162 posti: gli orari nella scheda sono brevi (solo orari scritti nel testo della fonte); il testo intero e le fonti stanno nel modale «Dettagli»", () => {
  const B = s => P.orariBreve(s).breve;
  assert.equal(B("Dato in contrasto: 10:00-19:00 (Rajasthan Tour Planner, aperto tutti i giorni), 10:00-23:00 (Zingbus, Curly Tales, iTokri)."), "10:00–19:00 o 10:00–23:00 · fonti discordi");
  assert.equal(B("Fonti in conflitto: 07:00-18:00 (YoMetro), lun-sab 09:00-18:00 e domenica chiuso (trek.zone)"), "07:00–18:00 o 09:00–18:00 · fonti discordi");
  assert.equal(B("LBB: 11:00-19:00, chiuso la domenica"), "11:00–19:00"); assert.equal(B("Dato in contrasto: 8:30-20:00 (Tripoto) o 8:00-23:00 (altra pagina Tripoto)"), "08:30–20:00 o 08:00–23:00 · fonti discordi"); assert.equal(B("Time Out: All Arts aperto tutti i giorni 11:00-20:00; altri negozi non indicati"), "11:00–20:00");
  assert.equal(B("dalle 11:00 in poi, tutti i giorni (Veena World, TravelTriangle)"), "Dalle 11:00"); assert.equal(B("Zingbus: la maggior parte dei negozi chiude la domenica; apertura 10:00 per il mercato"), "Dalle 10:00"); assert.equal(B("Indian Holiday: aperto tutto il giorno; orari precisi non indicati"), "Aperto tutto il giorno"); assert.equal(B("Solo la domenica; orari non indicati dalle fonti"), "Solo la domenica");
  assert.equal(B("Fodor's: aperto più tardi della maggior parte dei locali del forte (orari esatti non dati)"), "Orari non precisi"); assert.equal(B("non so (Tripoto: controllare l'orario stagionale)"), "Orari non precisi"); assert.equal(B("non so"), ""); assert.equal(B(""), ""); assert.equal(B(null), "");
  assert.deepEqual(P.orariBreve("09:00-18:00"), { breve: "09:00–18:00", dettagli: false }, "un orario pulito non ha bisogno del modale"); assert.equal(P.orariBreve("LBB: 11:00-19:00, chiuso la domenica").dettagli, true);
  for (const v of V) { const o = P.orariBreve(v.orari); assert.ok(o.breve.length <= 52, v.id + ": " + o.breve); assert.ok(!/Dato in contrasto|Fonti in conflitto|Tripoto|Zingbus|\(/.test(o.breve), v.id + ": niente fonti nella riga: " + o.breve);
    for (const m of o.breve.matchAll(/\d\d:\d\d/g)) assert.ok(String(v.orari).replace(/\b(\d):/g, "0$1:").includes(m[0]), v.id + ": orario non presente nella fonte: " + m[0]); }
  const h = P.schedaPosto(per("p-jaipur-001"), {}, I), t = tx(h), IN = INFO(h); assert.ok(/Orari 10:00–19:00 o 10:00–23:00 · fonti discordi Dettagli/.test(t) && !/Dato in contrasto/.test(t) && !/Rajasthan Tour Planner/.test(t), "nella scheda niente fonti ne' frasi: " + t.slice(0, 400));
  assert.ok(IN.length === 2 && IN[0].t === "Orari · " + per("p-jaipur-001").nome && HAS(IN, "Secondo le fonti: ", /Dato in contrasto: 10:00-19:00 \(Rajasthan Tour Planner/) && IN[0].p.some(x => /controlla sul posto/.test(x)), "il modale degli orari ha il testo intero");
  assert.ok(IN[1].t === per("p-jaipur-001").nome && HAS(IN, "Fonte: ", /\S/) && HAS(IN, "Affidabilità: ", /\S/), "il modale «dettagli e fonte»");
  const lungo = V.find(v => (v.avvertenze || "").length > 150), sl = P.schedaPosto(lungo, {}, I); assert.ok(/Avvertenze e fonte/.test(tx(sl)) && HAS(INFO(sl), "Attenzione: ", /\S{3}/) && !tx(sl).includes(lungo.avvertenze.slice(0, 40)), "le avvertenze stanno nel modale, non nella scheda");
  assert.ok(/Dettagli e fonte/.test(tx(P.schedaPosto(V.find(v => !v.avvertenze), {}, I))));
  const tutte = V.map(v => P.schedaPosto(v, {}, I)).join(""); assert.ok(!/undefined|NaN/.test(tutte)); assert.equal((tutte.match(/<details class="pst"/g) || []).length, V.length); assert.ok(!/<details class="pst-fo"|class="pst-av"|class="pst-aff"/.test(tutte), "niente piu' blocchi lunghi nella scheda");
});
test("v162 posti: la pillola «posti da conoscere» ha lo stesso corpo di «x di x visti»", () => {
  const css = src("app.css").replace(/\/\*[^]*?\*\//g, ""), pst = /\.cap-pst\{([^}]*)\}/.exec(css)[1], vis = /\.cap-v\{([^}]*)\}/.exec(css)[1];
  assert.ok(/padding:6px 14px/.test(pst) && /padding:6px 14px/.test(vis), "stesso riempimento"); assert.ok(/font-size:16px/.test(pst) && /font-size:16px/.test(vis) && /font-weight:700/.test(pst) && /font-weight:700/.test(vis), "stesso carattere"); assert.ok(/\.cap-pills\{[^}]*display:flex[^}]*flex-wrap:wrap[^}]*gap:8px/.test(css) && /\.cap-pills \.cap-v\{margin-top:0\}/.test(css) && /margin:0;/.test(pst), "le due pillole stanno in una riga e vanno a capo insieme"); assert.ok(src("app.js").includes('<div class="cap-pills"><div class="cap-v" data-capv='), "nella testata");
  assert.ok(/@media \(max-width:359px\)\{\.cap-pst-x\{display:none\}\}/.test(css) && src("app.js").includes('<span class="cap-pst-t">${Posti.nPosti(t.id)} posti<span class="cap-pst-x"> da conoscere</span></span>') && /aria-label="\$\{Posti\.nPosti\(t\.id\)\} posti da conoscere"/.test(src("app.js")), "sotto i 360 px «14 posti», ma il nome completo resta per lo screen reader");
  assert.ok(/@media \(max-width:389px\)\{\.cap-pst \.i\{display:none\}\}/.test(css), "sotto i 390 px l'icona sparisce e le due pillole restano su una riga");
  assert.ok(/\.cap-pst::after\{[^}]*inset:-6px -4px/.test(css), "l'area da toccare resta di almeno 44 px"); assert.ok(/background:rgba\(255,255,255,\.55\)/.test(pst) && /background:rgba\(255,255,255,\.55\)/.test(vis));
});

test("v163 posti: link a Google Maps per recensioni e foto (ricerca per nome e citta', nessun dato personale, si apre solo al tocco)", () => {
  const GM = "https://www.google.com/maps/search/?api=1&query=";
  assert.equal(V.filter(v => v.ricerca).length, 59, "ogni posto ha la sua ricerca");
  for (const v of V) { const u = P.linkRecensioni(v); assert.ok(u && u.startsWith(GM), v.id); const q = decodeURIComponent(u.slice(GM.length)); assert.equal(q, v.ricerca, v.id);
    assert.ok(q.includes(v.citta), v.id + ": la citta' e' nella ricerca (" + q + ")"); assert.ok(!/\(|\)/.test(q) && !/\d+\.\d{3,}/.test(q) && q.length <= 70, v.id + ": ricerca pulita, senza coordinate: " + q); assert.ok(!/RAAS|Hitesh|Yadav|Capodanno|prenot/i.test(q), v.id + ": niente dati della cena"); }
  assert.equal(P.linkRecensioni({ nome: "Prova (con parentesi)", citta: "Delhi" }), GM + encodeURIComponent("Prova, Delhi"), "senza «ricerca»: nome senza parentesi e citta'"); assert.equal(P.linkRecensioni({}), null); assert.equal(P.linkRecensioni(null), null);
  assert.equal(decodeURIComponent(P.linkRecensioni(per("p-udaipur-004")).slice(GM.length)), "Jheel's Ginger Coffee Bar & Bakery, Udaipur"); assert.ok(P.linkRecensioni(per("p-udaipur-004")).includes("%26"), "la «&» nel nome non rompe l'indirizzo");
  assert.equal(per("p-jaipur-010").luogo_vero, "Amer"); assert.ok(/Amer/.test(per("p-jaipur-010").ricerca) && /Jaipur/.test(per("p-jaipur-010").ricerca), "Anokhi: Amer, Jaipur");
  const h = P.schedaPosto(per("p-jaipur-006"), {}, I), a = h.match(/<a class="btn s lg-m pst-gm"[^>]*>/); assert.ok(a, "il bottone c'e'"); assert.ok(a[0].includes('href="' + GM.replace(/&/g, "&amp;")) && a[0].includes('target="_blank"') && a[0].includes('rel="noopener"'), "si apre fuori dall'app, senza passare il riferimento (nell'HTML la & e' &amp;)"); assert.ok(/aria-label="Recensioni e foto su Google Maps/.test(a[0]), "il nome completo resta per lo screen reader");
  assert.ok(/Recensioni e foto/.test(tx(h)) && !/Recensioni e foto su/.test(tx(h)) && /Apri in Guru Maps/.test(tx(h)), "etichetta corta (una riga) e restano tutti e due i collegamenti"); assert.ok(h.indexOf("Recensioni e foto") < h.indexOf("Apri in Guru Maps"), "prima recensioni, poi indicazioni");
  const tutte = V.map(v => P.schedaPosto(v, {}, I)).join(""); assert.equal((tutte.match(/class="btn s lg-m pst-gm"/g) || []).length, 59); assert.ok(!/undefined|NaN/.test(tutte));
  const css = src("app.css").replace(/\/\*[^]*?\*\//g, ""); for (const q of [".pst-az>.btn.lg-m{", ".pst-az>.pst-gm{"]) assert.ok(css.includes(q), "css " + q);
  const p = src("posti.js").replace(/\/\*[^]*?\*\//g, ""); assert.ok(!/fetch\(|XMLHttpRequest|localStorage|sendBeacon/.test(p), "il link non manda niente: e' solo un indirizzo");
});
