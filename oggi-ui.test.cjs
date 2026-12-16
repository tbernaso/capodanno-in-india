const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const sb = { window: {}, console }; sb.globalThis = sb; vm.createContext(sb);
for (const f of ["piano-dati.js", "pratico-dati.js", "guida-dati.js"]) vm.runInContext(src(f), sb);
const M = require(A + "motore.js"); sb.window.Motore = M; globalThis.Motore = M; globalThis.Oggi = require(A + "oggi.js");
globalThis.PIANO = sb.window.PIANO; globalThis.GUIDA = sb.window.GUIDA; globalThis.PRATICO = sb.window.PRATICO;
const U = require(A + "oggi-ui.js");
const ris = { "k-hotel": { voci: [["Delhi · Florence", "4 notti", { ind: "Hotel Florence, 2719 Bank Street", tel: "+91 11 35009388", hi: "x" }], ["Jaisalmer · Fifu", "3 notti", { ind: "Hotel Fifu, Pushkarana", tel: "+91 9413866033", hi: "y" }]] } };
test("Oggi: prima del viaggio mostra i giorni alla partenza e cosa resta da chiudere (le spunte tolgono le voci)", () => {
  const m = U.modello(Date.UTC(2026, 11, 3), {}, () => undefined); assert.equal(m.fase, "prima"); assert.equal(m.giorni, 22); assert.equal(m.daChiudere.length, 12);
  const m2 = U.modello(Date.UTC(2026, 11, 3), {}, k => k === M.chiaveChiuso("01 · Anticipo") ? true : undefined); assert.equal(m2.daChiudere.length, 11);
});
test("Oggi: il giorno e' quello dell'India (a cavallo della mezzanotte), con titolo, luce, hotel della notte, luoghi e il giorno dopo", () => {
  const m = U.modello(Date.UTC(2026, 11, 26, 19, 0), ris, () => undefined);        // 19:00 UTC del 26 = 00:30 del 27 in India
  assert.equal(m.fase, "viaggio"); assert.equal(m.data, "2026-12-27"); assert.equal(m.id, "day-2712"); assert.ok(m.luce.includes("alba 07:"));
  assert.equal(m.hotel.titolo, "Delhi · Florence"); assert.ok(m.luoghi.length >= 4 && m.luoghi.every(l => l.nome)); assert.equal(m.domani.dataIt, "28.12");
  const j = U.modello(Date.UTC(2026, 11, 28, 6), ris, () => undefined); assert.equal(j.mov, "Si vola"); assert.equal(j.hotel.titolo, "Jaisalmer · Fifu"); assert.equal(j.n, 4);
});
test("Oggi: la notte in treno non ha hotel; senza dati riservati l'hotel non c'e' ma non si rompe niente; dopo il viaggio c'e' «Casa»", () => {
  const t = U.modello(Date.UTC(2027, 0, 6, 6), ris, () => undefined); assert.equal(t.inTreno, true); assert.equal(t.hotel, null);
  const s = U.modello(Date.UTC(2026, 11, 28, 6), {}, () => undefined); assert.equal(s.hotel, null); assert.equal(s.notte, "Jaisalmer");
  assert.equal(U.modello(Date.UTC(2027, 0, 12), {}, () => undefined).fase, "dopo");
  const u = U.modello(Date.UTC(2026, 11, 25, 6), ris, () => undefined); assert.equal(u.titolo, "Si parte");
});
test("v70 cablaggio: oggi-ui.js dopo utile.js e prima di app.js, in cache; «Oggi» e' la prima scheda del Piano e non c'e' per l'ospite; nessun dato privato", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("oggi-ui.js") > p("utile.js") && p("app.js") > p("oggi-ui.js"));
  assert.ok(JSON.parse(/const FILES=(\[.*?\]);/s.exec(src("sw.js"))[1]).includes("oggi-ui.js"));
  const ap = src("app.js"); assert.ok(ap.includes('(ospiteOra() ? [] : [["oggi", "Oggi"]])') && ap.includes('state.tab === "oggi" ? (window.OggiUI'));
  assert.ok(ap.includes("piano.oggiGiorno"), "in viaggio ogni giorno si apre Oggi la prima volta");
  const ui = src("oggi-ui.js"); for (const p of ["35009388", "9413866033", "Bank Street", "Pushkarana"]) assert.ok(!ui.includes(p), p); assert.ok(!/\bfetch\(|XMLHttpRequest/.test(ui));
});
test("v70 testi lunghi: Kit, schede dei luoghi e «Da verificare» mostrano un riassunto e «Leggi tutto» (finestra «i»); regole, extra e note stanno in finestre", () => {
  const ap = src("app.js"); for (const k of ["const piuBtn", "const corto", "const paragrafi", "lungo ? piuBtn(t, paragrafi(d))", 'piuBtn("Note e avvisi"', 'piuBtn("Da verificare"', "Extra a pagamento · ", "Regole · ", "Avvisi e note · ", "Dato poco sicuro"]) assert.ok(ap.includes(k), k);
  const lg = ap.slice(ap.indexOf("function praticoHtml"), ap.indexOf("function luogoHtml")); assert.ok(!lg.includes("<ul class=\"lg-pr-r\">"), "le regole non sono piu' un elenco lungo nella scheda");
});

test("v72 voli del giorno: «Oggi» mostra il volo con la data nel titolo (28/12, 3/01, 9/01, 10/01), mai i codici di prenotazione", () => {
  const ris = { "k-voli": { voci: [["Interno · lun 28/12 · Delhi → Jaisalmer", "Delhi T1 13:15 → Jaisalmer 14:55\nDurata 1h 40m", { i: "aereo", k: "cf" }], ["Interno · dom 3/01 · Udaipur → Jaipur", "IndiGo 6E 7182", { i: "aereo" }], ["Scalo a Baku · 3h 05m", "x", { i: "tazza" }], ["Codici prenotazione", "Andata: ABC123", { i: "etichetta" }]] } };
  assert.equal(U.voliDi(ris, "2026-12-28").length, 1); assert.equal(U.voliDi(ris, "2026-12-28")[0].conferma, true); assert.equal(U.voliDi(ris, "2027-01-03").length, 1);
  assert.equal(U.voliDi(ris, "2026-12-29").length, 0); assert.equal(U.voliDi({}, "2026-12-28").length, 0);
  assert.ok(!JSON.stringify(U.voliDi(ris, "2026-12-28")).includes("ABC123"));
});
test("v72 tab «Oggi» in evidenza (pillola con icona) e scheda delle parole a pagina piena", () => {
  const ap = src("app.js"), css = src("app.css"); assert.ok(ap.includes('class="tab-oggi"') && /\.tabs-p label\.tab-oggi\{[^}]*background:var\(--accent\)/.test(css));
  assert.ok(ap.includes('pg.classList.add("pg-voc")') && src("vocabolario.js").includes('classList.add("pg-voc")') && css.includes(".pagina.pg-voc .voc-hi{"));
  const u = src("utile.js"); assert.ok(u.includes('class="ut-s"') && u.includes('sezione("nebbia"') && u.includes('sezione("prezzi"'));
});

test("v73 meteo: la card della citta' mostra minima-massima anche chiusa; «Oggi» usa il clima di solito finche' mancano le previsioni; «Rischio alto» senza maiuscola in mezzo", () => {
  const u = src("utile.js"), css = src("app.css"), oo = src("oggi-ui.js");
  for (const k of ["function tempVisita", 'class="ut-c mc"', "mc-t", "mc-g", "mc-x", "Cosa mettere"]) assert.ok(u.includes(k), k);
  assert.ok(oo.includes("function climaGiorno") && oo.includes('"Temperature"') && /previsione dal\|non ancora/.test(oo));
  assert.ok(css.includes(".mc-x b::first-letter") && !/\.mc-x b\{[^}]*capitalize/.test(css));
});
