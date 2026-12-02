const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
globalThis.Motore = require("/mnt/data/app/motore.js");
const O = require("/mnt/data/app/oggi.js"), Me = require("/mnt/data/app/meteo.js"), U = require("/mnt/data/app/utile.js"), D = require("/mnt/data/app/utile-dati.js"), M = globalThis.Motore, A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const P3 = JSON.parse(fs.readFileSync("/mnt/data/p3bis-risposta.json", "utf8")), P6 = JSON.parse(fs.readFileSync("/mnt/data/p6-risposta.json", "utf8"));
const ms = (y, m, d, h = 12) => Date.UTC(y, m - 1, d, h) - 330 * 60000;   // ora indiana -> UTC

/* ---------- finto archivio e finto fetch ---------- */
const memoria = () => { const o = {}; return { getItem: k => k in o ? o[k] : null, setItem: (k, v) => { o[k] = String(v); }, _: o }; };
function rispostaMeteo(giorni, extra = {}) {
  return Me.CITTA.map((c, i) => ({ daily: { time: giorni, weather_code: giorni.map(() => 45), temperature_2m_max: giorni.map(() => 22 + i), temperature_2m_min: giorni.map(() => 8 + i), precipitation_probability_max: giorni.map(() => 10), ...extra } }));
}
const GG = ["2026-12-03", "2026-12-25", "2026-12-26", "2026-12-27", "2027-01-10", "2027-01-11"];
const fetchOk = (j, log) => async (u, o) => { log && log.push(u); return { ok: true, status: 200, json: async () => j }; };

test("meteo: l'indirizzo invia SOLO le coordinate delle 7 citta' del programma, in ordine, e chiede 16 giorni in ora dell'India", () => {
  const u = new URL(Me.urlPrevisioni()), la = u.searchParams.get("latitude").split(",").map(Number), lo = u.searchParams.get("longitude").split(",").map(Number);
  assert.equal(u.origin, "https://api.open-meteo.com"); assert.equal(la.length, 7); assert.equal(lo.length, 7);
  Me.CITTA.forEach((c, i) => { assert.equal(la[i], O.CITTA[c][0], c); assert.equal(lo[i], O.CITTA[c][1], c); });
  assert.deepEqual([...u.searchParams.keys()].sort(), ["daily", "forecast_days", "latitude", "longitude", "timezone"]); assert.equal(u.searchParams.get("forecast_days"), "16"); assert.equal(u.searchParams.get("timezone"), "Asia/Kolkata");
  assert.equal(Me.CITTA.length, 7); assert.ok(!Me.CITTA.includes("Ranakpur"));
});
test("meteo: la risposta tiene solo i giorni del viaggio e scarta i valori impossibili", () => {
  const r = Me.leggiRisposta(rispostaMeteo(GG)); assert.deepEqual(Object.keys(r.Delhi).sort(), ["2026-12-25", "2026-12-26", "2026-12-27", "2027-01-10"]);
  assert.deepEqual(r.Delhi["2026-12-26"], { tmin: 8, tmax: 22, code: 45, pioggia: 10 }); assert.equal(r.Varanasi["2026-12-26"].tmax, 28);
  const brutta = rispostaMeteo(["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29"], { temperature_2m_max: [25, 99, 5, null], temperature_2m_min: [10, 9, 12, 8] }); const b = Me.leggiRisposta(brutta).Delhi;
  assert.deepEqual(Object.keys(b), ["2026-12-26"], "99 gradi, massima < minima e null sono scartati");
  for (const no of [null, undefined, {}, [], [1, 2], "x", rispostaMeteo(GG).slice(0, 6), [...rispostaMeteo(GG).slice(0, 6), {}], [...rispostaMeteo(GG).slice(0, 6), { daily: { time: "x" } }]]) assert.equal(Me.leggiRisposta(no), null, String(JSON.stringify(no)).slice(0, 40));
});
test("meteo: i codici in parole - nebbia, pioggia, sereno; sconosciuti vuoti", () => {
  assert.equal(Me.etichetta(0).testo, "sereno"); assert.equal(Me.etichetta(45).testo, "nebbia"); assert.equal(Me.etichetta(48).nebbia, true); assert.equal(Me.etichetta(63).pioggia, true); assert.equal(Me.etichetta(95).testo, "temporale"); assert.equal(Me.etichetta(3).testo, "coperto");
  for (const no of [null, undefined, "x", 4, 10, 100, -1, 2.5]) assert.equal(Me.etichetta(no).testo, "", String(no));
  assert.equal(Me.testoGiorno({ tmin: 9, tmax: 22, code: 45, pioggia: 5 }), "9–22 °C · nebbia"); assert.equal(Me.testoGiorno({ tmin: 9, tmax: 22, code: 2, pioggia: 60 }), "9–22 °C · nuvoloso · pioggia 60%"); assert.equal(Me.testoGiorno({ tmin: 9, tmax: 22, code: 61, pioggia: 80 }), "9–22 °C · pioggia"); assert.equal(Me.testoGiorno(null), "");
});
test("meteo: aggiorna a ogni rete, salva sul telefono, e senza rete resta l'ultimo salvataggio", async () => {
  const ls = memoria(), log = []; let t = ms(2026, 12, 2, 10), rete = true;
  const m = Me.crea({ ls, fetch: (u, o) => rete ? fetchOk(rispostaMeteo(GG), log)(u, o) : Promise.reject(new Error("rete")), adesso: () => t, online: () => rete });
  assert.equal(m.dati(), null); assert.equal(m.testoPerData("2026-12-26"), ""); assert.deepEqual(await m.aggiorna(), { stato: "ok" }); assert.equal(log.length, 1);
  assert.equal(m.testoPerData("2026-12-26"), "8–22 °C · nebbia", "giorno in una sola citta': niente nome");
  assert.ok(ls.getItem("meteo.cache").includes("2026-12-26")); assert.equal(m.dati().ts, t);
  assert.deepEqual(await m.aggiorna(), { stato: "fresco" }, "entro 30 minuti non richiede"); assert.equal(log.length, 1);
  t += 31 * 60000; assert.equal((await m.aggiorna()).stato, "ok"); assert.equal(log.length, 2, "dopo 30 minuti si aggiorna da solo");
  rete = false; t += 60 * 60000; assert.deepEqual(await m.aggiorna(), { stato: "saltato" }); assert.ok(m.testoPerData("2026-12-26"), "senza rete si vede l'ultimo salvataggio");
  const riavvio = Me.crea({ ls, fetch: null, adesso: () => t, online: () => false }); assert.ok(riavvio.testoPerData("2026-12-26"), "dopo aver riaperto l'app il salvataggio c'e' ancora"); assert.equal(riavvio.vecchia(), false); assert.equal(Me.crea({ ls, adesso: () => t + 25 * 3600000 }).vecchia(), true);
});
test("meteo: un errore, una risposta strana o un timeout NON cancellano le previsioni buone; ritenta dopo 10 minuti", async () => {
  const ls = memoria(); let t = ms(2026, 12, 2, 10), modo = "ok", chiamate = 0;
  const m = Me.crea({ ls, adesso: () => t, fetch: async () => { chiamate++; if (modo === "ok") return { ok: true, json: async () => rispostaMeteo(GG) }; if (modo === "500") return { ok: false, status: 500, json: async () => ({}) }; if (modo === "strana") return { ok: true, json: async () => ({ errore: true }) }; if (modo === "json") return { ok: true, json: async () => { throw new Error("json rotto"); } }; throw new Error("timeout"); } });
  await m.aggiorna(); const buone = ls.getItem("meteo.cache"); assert.ok(buone);
  for (const x of ["500", "strana", "json", "rete"]) { modo = x; t += 31 * 60000; const r = await m.aggiorna(); assert.equal(r.stato, "errore", x); assert.ok(m.errore().length > 0); assert.equal(ls.getItem("meteo.cache"), buone, x + ": le previsioni buone restano"); assert.ok(m.testoPerData("2026-12-26")); }
  const n = chiamate; t += 3 * 60000; assert.equal((await m.aggiorna()).stato, "attesa"); assert.equal(chiamate, n, "dopo un errore aspetta 10 minuti"); t += 8 * 60000; modo = "ok"; assert.equal((await m.aggiorna()).stato, "ok"); assert.equal(m.errore(), "");
  assert.equal((await m.aggiorna({ forza: true })).stato, "ok", "«Aggiorna ora» salta l'attesa");
});
test("meteo: l'account ospite non scarica niente; due richieste insieme ne fanno una sola", async () => {
  const log = []; const o = Me.crea({ ls: memoria(), fetch: fetchOk(rispostaMeteo(GG), log), ospite: () => true }); assert.equal((await o.aggiorna()).stato, "saltato"); assert.equal(log.length, 0);
  let sblocca; const lento = Me.crea({ ls: memoria(), fetch: () => new Promise(r => { sblocca = () => r({ ok: true, json: async () => rispostaMeteo(GG) }); }), adesso: () => 1e12 }); const p1 = lento.aggiorna(); const r2 = await lento.aggiorna({ forza: true }); assert.equal(r2.stato, "saltato"); sblocca(); assert.equal((await p1).stato, "ok");
  assert.equal(Me.crea({ ls: { getItem: () => "{rotto", setItem() {} } }).dati(), null, "salvataggio rovinato: si riparte senza errori"); assert.equal(Me.crea({ ls: { getItem() { throw new Error("no"); }, setItem() { throw new Error("pieno"); } }, fetch: fetchOk(rispostaMeteo(GG)) }).dati(), null);
});
test("meteo: testo per una data usa la citta' di mattina e di sera (due citta' nei giorni di trasferimento)", async () => {
  const ls = memoria(); const m = Me.crea({ ls, fetch: fetchOk(rispostaMeteo(["2026-12-26", "2026-12-28", "2027-01-06"])), adesso: () => ms(2026, 12, 2, 10) }); await m.aggiorna();
  assert.equal(m.testoPerData("2026-12-26"), "8–22 °C · nebbia"); assert.equal(m.testoPerData("2026-12-28"), "Delhi 8–22 °C · nebbia · Jaisalmer 9–23 °C · nebbia"); assert.equal(m.testoPerData("2027-01-06"), "13–27 °C · nebbia"); assert.equal(m.testoPerData("2027-01-07"), ""); assert.equal(m.testoPerData("2030-01-01"), "");
  assert.deepEqual(m.perCitta("Delhi").map(x => x.d), ["2026-12-26", "2026-12-28", "2027-01-06"]); assert.deepEqual(m.perCitta("Roma"), []);
});
test("meteo: quando c'e' la previsione (16 giorni dalla data indiana di oggi)", () => {
  assert.equal(Me.disponibileDa("2026-12-26"), "11/12"); assert.equal(Me.disponibileDa("2027-01-09"), "25/12"); assert.equal(Me.disponibileDa("x"), "");
  const oggi = ms(2026, 12, 2); assert.equal(U.inFinestra("2026-12-02", oggi), true); assert.equal(U.inFinestra("2026-12-17", oggi), true); assert.equal(U.inFinestra("2026-12-18", oggi), false); assert.equal(U.inFinestra("2026-12-01", oggi), false);
  const finto = c => ({ testoPerData: () => c.t, dati: () => c.d, disponibileDa: Me.disponibileDa, quandoIst: Me.quandoIst });
  assert.equal(U.testoMeteoGiorno("2027-01-06", finto({ t: "" }), oggi), "previsione dal 22/12"); assert.equal(U.testoMeteoGiorno("2026-12-10", finto({ t: "" }), oggi), "non ancora scaricato: serve la rete"); assert.equal(U.testoMeteoGiorno("2026-12-01", finto({ t: "" }), oggi), "", "giorni passati: niente");
  assert.equal(U.testoMeteoGiorno("2026-12-10", finto({ t: "Delhi 9–22 °C" }), oggi), "Delhi 9–22 °C"); assert.match(U.testoMeteoGiorno("2026-12-10", finto({ t: "Delhi 9–22 °C", d: { ts: oggi - 30 * 3600000 } }), oggi), /· salvato il 01\.12 alle/);
});
test("utile: clima dalla P3bis (IMD) - dicembre e gennaio coincidono con le note della ricerca; Agra e' una stima da Delhi e lo dice; tariffe, truffe e piano B come in P6", () => {
  const cifre = s => +String(s).replace(",", "."); assert.equal(D.clima.length, 7);
  for (const t of P3.tappe) {
    const c = D.clima.find(x => x.citta === t.citta); assert.ok(c, t.citta); assert.equal(c.nebbia, t.nebbia); assert.equal(c.conf, t.confidenza); assert.equal(c.nota, t.nota_abbigliamento); assert.ok(c.fonte.length > 10, t.citta + ": etichetta della fonte");
    const attesi = {}; for (const m of t.nota.matchAll(/(dicembre|gennaio)\s+([\d,]+)\/([\d,]+)/g)) attesi[m[1] === "dicembre" ? "dic" : "gen"] = [cifre(m[2]), cifre(m[3])];
    assert.deepEqual(c.mesi, attesi, t.citta + ": medie mensili"); for (const [a, b] of Object.values(c.mesi)) assert.ok(a < b && a > 0 && b < 35, t.citta);
    if (t.citta === "Agra") { assert.deepEqual(c.mesi, {}); assert.equal(c.stima.da, "Delhi"); assert.equal(c.stima.tmin + "/" + c.stima.tmax, t.tmin_c + "/" + t.tmax_c); assert.equal(c.conf, "bassa"); assert.match(c.fonte, /stima/); } else assert.ok(!c.stima, t.citta);
  }
  assert.deepEqual(D.clima.filter(c => c.conf !== "alta").map(c => c.citta), ["Jodhpur", "Udaipur", "Jaipur", "Agra"]); assert.deepEqual(D.clima.filter(c => c.nebbia === "alta").map(c => c.citta), ["Delhi", "Agra", "Varanasi"]);
  const testi = JSON.stringify(P3);   // i giorni con nebbia nel clima devono stare nel testo della ricerca
  for (const c of D.clima) for (const v of Object.values(c.giorniNebbia || {})) assert.ok(testi.includes(String(v).replace(".", ",")), c.citta + ": " + v);
  assert.deepEqual(D.clima.filter(c => c.giorniNebbia).map(c => c.citta), ["Delhi", "Jaisalmer", "Varanasi"]);
  assert.equal(D.tariffe.length, P6.tariffe.length); assert.equal(D.truffe.length, P6.truffe.length); assert.equal(D.prezzi.length, 3); assert.equal(D.pianoB.length, 3);
  const ep = P3.nebbia_voli_treni.episodi_recenti; assert.equal(D.nebbia.episodi.length, ep.length); ep.forEach((e, i) => { assert.equal(D.nebbia.episodi[i].data, e.data.replace(/\//g, ".")); assert.equal(D.nebbia.episodi[i].testo, e.cosa); });
  assert.match(D.nebbia.episodi[3].fonte, /debole/, "la pagina di argomento NDTV non e' un articolo");
  P6.tariffe.forEach((t, i) => { const x = D.tariffe[i]; assert.equal(x.citta, t.citta); assert.equal(x.conf, t.confidenza); if (!(t.citta === "Delhi" && t.mezzo === "Auto rickshaw")) { assert.equal(x.min, t.inr_min); assert.equal(x.max, t.inr_max); } assert.ok(x.min > 0 && x.max >= x.min); if (t.fonte === "null") assert.equal(x.fonte, ""); if (t.confidenza === "bassa") assert.equal(x.regola, "", "regola senza fonte non mostrata"); });
  for (const c of U.CITTA) { assert.equal(U.truffeDi(c).length, 3, c); assert.ok(U.tariffeDi(c).length >= 1, c); }
});
test("utile: la scheda delle citta' mostra dicembre e gennaio arrotondati, la stima di Agra col badge, e i giorni con nebbia con la cautela", () => {
  const u = src("utile.js"); assert.ok(u.includes('"dicembre " + r(m.dic[0])') && u.includes('"gennaio " + r(m.gen[0])') && u.includes("Clima stimato:") && u.includes("copiato da") && u.includes("Non vuol dire che i voli siano fermi tutti quei giorni"));
  assert.ok(u.includes('cl.conf === "bassa" && !cl.stima'), "niente doppio badge su Agra"); assert.ok(!/\$\{cl\.(fonte|nota|date)\}/.test(u));
  const d = D.clima.find(c => c.citta === "Delhi"); assert.deepEqual(d.mesi.dic.map(Math.round), [8, 23]); assert.deepEqual(d.mesi.gen.map(Math.round), [8, 20]);
});
test("utile: correzione dell'auto rickshaw di Delhi - la ricerca diceva 41-63 INR ma la sua stessa tariffa ufficiale (30 per 1,5 km + 11 al km) fa 36-47", () => {
  const km = k => 30 + Math.max(0, k - 1.5) * 11; assert.equal(km(2), 35.5); assert.equal(km(3), 46.5); const r = D.tariffe.find(t => t.citta === "Delhi" && t.mezzo === "Auto rickshaw"); assert.deepEqual([r.min, r.max], [Math.round(km(2)), Math.round(km(3))]); assert.equal(r.conf, "alta"); assert.match(r.regola, /tassametro/);
  const taxi = D.tariffe.find(t => t.mezzo === "Taxi con tassametro"); assert.deepEqual([taxi.min, taxi.max], [40 + 17, 40 + 17 * 2 + 6], "57 per 2 km e' giusto; il massimo 80 e' compatibile con 3 km e A/C (40+20*2=80)");
});
test("utile: prezzi in rupie con l'equivalente in euro al cambio dell'app", () => {
  assert.equal(U.intervallo(36, 47), "36–47"); assert.equal(U.intervallo(20, 20), "20"); assert.equal(U.intervallo(1200, 2500), "1.200–2.500");
  assert.equal(U.eurIntervallo(1000, 1000, 100), "10,00 €"); assert.equal(U.eurIntervallo(1200, 2500, 101.71), "11,80–24,58 €");
  assert.equal(U.prezzoTesto({ min: 36, max: 47, per: "corsa" }, 101.71), "36–47 ₹ (≈ 0,35–0,46 €)"); assert.match(U.prezzoTesto({ min: 250, max: 500, per: "persona" }, 101.71), /^250–500 ₹ a persona \(≈ /); assert.match(U.prezzoTesto({ min: 3000, max: 4000, per: "barca" }, 0), / a barca \(≈ 29,\d\d–39,\d\d €\)$/, "cambio non valido -> cambio di base");
  assert.equal(D.tariffe.find(t => t.mezzo.startsWith("Barca condivisa")).per, "persona"); assert.equal(D.tariffe.find(t => t.mezzo.startsWith("Barca privata a remi")).per, "barca");
});
test("utile: nessun dato privato (voli, orari, telefoni, codici, hotel) nei file pubblici nuovi, e il piano B manda a Kit e SOS", () => {
  for (const f of ["utile-dati.js", "utile.js", "meteo.js"]) { const s = src(f); for (const no of ["Florence", "Fifu", "Ratan", "Karohi", "Harsoli", "Kaiser", "Taj Resort", "6E 7182", "AI2422", "AI137", "J236", "J257", "DA-INSERIRE", "+91", "+39", "wa.me", "18:00", "13:45", "19:35", "03:15"]) assert.ok(!s.includes(no), f + ": " + no); }
  const b = D.pianoB.map(p => p.passi.join(" ")).join(" "); assert.ok(b.includes("Kit → Voli") && b.includes("Scheda SOS") && b.includes("agenzia"));
  assert.ok(D.pianoB[0].passi.at(-1).includes("NON vi protegge"), "avviso sulle prenotazioni separate"); assert.ok(!/AI\d{3,4}|6E ?\d{3,4}/.test(JSON.stringify(D)));
});
test("utile: scheda e riga meteo cablate; l'ospite non le vede; script nell'ordine giusto; in cache; testi dall'utente solo da esc()", () => {
  const ap = src("app.js"), ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("sos.js") > -1 && p("utile-dati.js") > p("sos.js") && p("meteo.js") > p("utile-dati.js") && p("utile.js") > p("meteo.js") && p("diario.js") > p("utile.js") && p("app.js") > p("utile.js"));
  assert.ok(ap.includes('["utile", "Utile"], ["kit", "Il kit"]') && ap.includes('state.tab === "utile" ? (window.Utile ? Utile.html() : "")') && ap.includes("Utile.rigaMeteo(g.id)") && ap.includes('state.tab === "kit" || state.tab === "utile"'));
  const sw = src("sw.js"); assert.ok(+/^const CODICE="india-v(\d+)"/.exec(sw)[1] >= 61); const files = JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]); for (const f of ["utile.js", "utile-dati.js", "meteo.js"]) assert.ok(files.includes(f), f);
  const u = src("utile.js"); assert.ok(u.includes("if (!Met || ospite() || !O) return \"\"") && !/\$\{(x|e|p|t|cl|n|r)\.(cosa|come|testo|nota|regola|mezzo|tratta|titolo|fonte|sintesi|ore|volo9|rientro10|citta)\}/.test(u));
  assert.ok(u.includes("esc(x.cosa)") && u.includes("esc(x.come)") && u.includes("esc(p.titolo)") && u.includes("esc(s)"));
  assert.match(src("app.css"), /\.ut-c>summary em\.n-alta\{background:#F9D9D6/);
});
test("meteo: nel browser il fetch si legge al momento della richiesta (non si salva una copia al caricamento)", () => {
  const m = src("meteo.js"); assert.ok(m.includes("fetch: root.fetch ? (u, o) => root.fetch(u, o) : null") && !m.includes("root.fetch.bind(root)"));
});
test("meteo: quando le schermate vengono avvisate l'aggiornamento e' gia' finito (il testo di stato non resta su «Aggiorno…»)", async () => {
  const ls = memoria(); let modo = "ok"; const visto = [];
  const m = Me.crea({ ls, adesso: () => ms(2026, 12, 2, 10), fetch: async () => { if (modo === "ok") return { ok: true, json: async () => rispostaMeteo(GG) }; throw new Error("rete"); } });
  m.onCambia(() => visto.push([m.inCorso(), !!m.dati(), m.errore()]));
  await m.aggiorna(); assert.deepEqual(visto, [[false, true, ""]]);
  modo = "ko"; await m.aggiorna({ forza: true }); assert.equal(visto.length, 2); assert.equal(visto[1][0], false); assert.ok(visto[1][1], "le previsioni buone restano"); assert.ok(visto[1][2].length > 0);
});
test("sos: il tasto SOS e' nella barra in basso (quinta voce), non piu' un pulsante tondo che copre i comandi in alto", () => {
  const css = src("app.css"), ap = src("app.js"), js = src("sos.js");
  assert.ok(!/\.sos-fab|body:not\(\.ospite\) \.toast\{padding-right/.test(css) && !js.includes("sos-fab"), "il pulsante tondo e i suoi margini sono spariti");
  assert.match(css, /\.nav \.sos-nav\{color:var\(--err\)/); assert.ok(ap.includes('.nav button[data-sez]'), "solo i pulsanti con data-sez cambiano sezione");
  assert.ok(!/document\.querySelectorAll\("\.nav button"\)\.forEach\(b => b\.addEventListener/.test(ap));
});
test("importatore: P3 con temperature mancanti e' valido (e le segnala); temperature impossibili restano un errore", () => {
  const I = require("/mnt/data/importa-perplexity.cjs"), j = JSON.parse(fs.readFileSync("/mnt/data/p3-risposta.json", "utf8")), bis = JSON.parse(fs.readFileSync("/mnt/data/p3bis-risposta.json", "utf8"));
  const r = I.controlla(JSON.stringify(j), "P3"); assert.equal(r.ok, true); assert.ok(r.avvisi.some(a => a.includes("temperature mancanti per: Jaisalmer, Jodhpur, Udaipur, Jaipur, Agra, Varanasi")));
  const k = JSON.parse(JSON.stringify(j)); k.tappe[0].tmin_c = 40; k.tappe[0].tmax_c = 5; assert.equal(I.controlla(JSON.stringify(k), "P3").ok, false);
  assert.equal(I.controlla(JSON.stringify(JSON.parse(fs.readFileSync("/mnt/data/p6-risposta.json", "utf8"))), "P6").ok, true); const b = I.controlla(JSON.stringify(bis), "P3"); assert.equal(b.ok, true); assert.ok(!b.avvisi.some(a => a.includes("temperature mancanti")), "la P3bis ha le temperature di tutte le citta'");
});
test("utile: elenco «Prezzi giusti» con il margine; il testo di stato del meteo dice perche' l'ultimo aggiornamento e' fallito", () => {
  assert.match(src("app.css"), /\.ut-b>\.ut-l\{margin-left:var\(--m\);margin-right:var\(--m\)\}/);
  const u = src("utile.js"); assert.ok(u.includes("Ultimo tentativo non riuscito (") && u.includes("Met.errore()") && u.includes("const base = !d ?"));
});
test("utile: la nota sulle previsioni (Open-Meteo) ha il margine come il resto della scheda", () => { assert.match(src("app.css"), /\[data-meteo-sez\]>\.nota\{margin:8px var\(--m\) 0\}/); });
test("utile: la nota sulle previsioni (Open-Meteo) ha il margine come il resto della scheda", () => { assert.match(src("app.css"), /\[data-meteo-sez\]>\.nota\{margin:8px var\(--m\) 0\}/); });
