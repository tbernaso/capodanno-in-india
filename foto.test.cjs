const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const Astro = require(A + "astro.js"); globalThis.Astro = Astro; const O = require(A + "oggi.js"); globalThis.Oggi = O; const F = require(A + "fotoluce.js");
/* riferimento: PyEphem (libreria astronomica indipendente) - minuti dalla mezzanotte locale dell'India. Sole: ora blu/dorata/crepuscolo astronomico. Luna: sorgere e tramonto (bordo superiore, rifrazione standard), illuminazione alle 21:00 */
const RIF = [
  ["Delhi", 28.6139, 77.209, "2026-12-26", 1210.1, 560.7, 0.9022, 395.9, 1087.3, 415.8, 1067.4, 467.2, 1016.0, 347.5, 1135.7],
  ["Jaisalmer", 26.9157, 70.9083, "2026-12-29", null, null, null, null, null, null, null, null, null, null, null]
];
test("v89 luce: ora blu, luce dorata e crepuscolo astronomico coincidono con PyEphem (entro 1,5 minuti)", () => {
  const r = RIF[0], L = Astro.luce(r[1], r[2], r[3]);
  const p = [[L.bluMattina[0], r[7]], [L.bluSera[1], r[8]], [L.bluMattina[1], r[9]], [L.oroSera[1], r[10]], [L.oroMattina[1], r[11]], [L.oroSera[0], r[12]], [L.notteFine, r[13]], [L.notteInizio, r[14]]];
  for (const [x, y] of p) assert.ok(Math.abs(x - y) <= 1.5, x + " contro " + y);
  assert.ok(L.bluMattina[0] < L.bluMattina[1] && L.bluMattina[1] === L.oroMattina[0] && L.oroMattina[1] < L.alba + 60 && L.oroSera[0] < L.tramonto && L.tramonto < L.oroSera[1] && L.bluSera[1] < L.notteInizio && L.notteFine < L.bluMattina[0], "ordine delle fasce");
});
test("v89 luna: fase e illuminazione sensate (luna nuova 18/12/2026 e piena 3/01/2027 circa: date da PyEphem), sorgere e tramonto entro 6 minuti", () => {
  const q = Astro.luna(28.6139, 77.209, "2026-12-26"); assert.ok(Math.abs(q.illum - 0.9022) < 0.01, "illuminazione " + q.illum); assert.ok(Math.abs(q.sorge - 1210.1) <= 6 && Math.abs(q.tramonta - 560.7) <= 6, `sorge ${q.sorge} tramonta ${q.tramonta}`);
  assert.equal(q.crescente, false); assert.equal(q.nome, "Gibbosa calante");
  const n = Astro.luna(25.3176, 82.9739, "2027-01-07"); assert.ok(n.illum < 0.01 && n.nome === "Luna nuova");
  assert.equal(Astro.luna(28, 77, "boh"), null); assert.equal(Astro.luce(NaN, 77, "2027-01-01"), null);
});
test("v89 luna: i giorni senza sorgere o senza tramonto restano null (non inventa un orario) e le fasce non sono mai NaN", () => {
  const q = Astro.luna(26.9157, 70.9083, "2026-12-30"); assert.equal(q.sorge, null); assert.ok(q.tramonta > 0);
  for (const g of F.TUTTI()) { for (const v of [g.luna && g.luna.illum, g.luna && g.luna.sorge, g.luna && g.luna.tramonta]) assert.ok(v === null || Number.isFinite(v), g.data); }
});
test("v89 foto: 16 giorni del viaggio (non il 25/12 di solo volo), citta' dal programma, Luna e cielo; stelle solo se la sera e' in una citta'", () => {
  const t = F.TUTTI(); assert.equal(t.length, 16); assert.equal(t[0].data, "2026-12-26"); assert.equal(t[t.length - 1].data, "2027-01-10");
  const g28 = F.giorno("2026-12-28"); assert.equal(g28.cittaMattina, "Delhi"); assert.equal(g28.cittaSera, "Jaisalmer"); assert.ok(g28.stelle);
  const g10 = F.giorno("2027-01-10"); assert.equal(g10.cittaSera, null); assert.equal(g10.sera, null); assert.equal(g10.stelle, null); assert.ok(g10.mattina);
  assert.equal(F.giorno("2026-12-25"), null); assert.equal(F.giorno("2030-01-01"), null);
  const r = F.riepilogo(); assert.equal(r.nuova.data, "2027-01-07"); assert.equal(r.piena.data, "2026-12-26");
});
test("v89 foto: testi in italiano senza 'undefined' o NaN; la pagina Foto e' una voce della barra in basso (non in «Utile»), offline (in cache), e il Diario ha i link alle app", () => {
  const h = F.html(Date.UTC(2026, 11, 29, 3)); assert.ok(!/undefined|NaN|null/.test(h), "testo sporco"); assert.equal((h.match(/data-fl="/g) || []).length, 16, "selettore: 16 giorni"); assert.ok(h.includes('aria-selected="true"'), "un giorno scelto");  
  assert.ok(!src("utile.js").includes("FotoLuce"), "v90: la Foto non e' piu' dentro Utile");
  assert.ok(/"fotoluce\.js","foto-ui\.js"/.test(src("sw.js")) && src("index.html").indexOf("fotoluce.js") > src("index.html").indexOf("meteo.js") && src("index.html").indexOf("fotoluce.js") < src("index.html").indexOf("utile.js") && src("index.html").indexOf("foto-ui.js") > src("index.html").indexOf("fotoluce.js"));
  const d = src("diario.js"); const bl = d.slice(d.indexOf("const APPS"), d.indexOf("const BLOCCHI")); assert.ok(bl.includes("360-panorama-maker/id6828757341") && bl.includes("kiriengine.app/"), "indirizzi delle due app"); assert.ok(bl.includes("noopener") && bl.includes("esc(u)") && bl.includes("esc(t)") && bl.includes("esc(n)"), "CTA con esc()"); assert.ok(d.includes("${APP_CTA()}") && !d.includes("APP_LINK"), "le CTA stanno sotto la scelta del media"); assert.match(src("app.css"), /\.btn\.cta\{background:var\(--accent\)/);
  for (const f of ["fotoluce.js", "astro.js"]) assert.ok(!/ricevut|prenota|\u20ac|IndiGo|Air India|Amex|Allianz/i.test(src(f)), "dato privato in " + f);
});

test("v90 foto: la pagina Foto si vede solo se su questo telefono hai scelto Tommaso e non sei l'ospite; SOS e' un tondo fisso in alto a destra, non piu' nella barra", () => {
  const U = require(A + "foto-ui.js"); assert.equal(U.visibile("tommaso", false), true); assert.equal(U.visibile("giuditta", false), false); assert.equal(U.visibile("davide", false), false); assert.equal(U.visibile("", false), false); assert.equal(U.visibile(null, false), false); assert.equal(U.visibile("tommaso", true), false);
  const h = src("index.html"), ap = src("app.js"), css = src("app.css"), sos = src("sos.js");
  assert.ok(/data-sez="foto" hidden/.test(h) && h.includes('id="v-foto" hidden'), "voce nascosta di default");
  assert.ok(ap.includes('if (sez === "foto" && !fotoVisibile()) sez = "piano"') && ap.includes("FotoUI.visibile(chiMemorizzato(), ospiteOra())") && ap.includes('"chi-cambiato"'), "vai() non apre Foto a chi non puo'");
  assert.ok(src("spese.js").includes('new CustomEvent("chi-cambiato")'), "cambiare «chi sei» aggiorna la barra");
  assert.match(css, /\.ospite \.nav \[data-sez=foto\]\{display:none\}/); assert.ok(!/sos-nav/.test(css + sos + ap), "nessuna traccia del vecchio tasto SOS nella barra");
  assert.ok(sos.includes('fab.className = "sos-tondo"') && sos.includes("doc.body.appendChild(fab)") && /\.sos-tondo\{position:fixed;z-index:9;/.test(css) && /\.pagina\{position:fixed;inset:0;z-index:20/.test(css), "tondo sotto le pagine che si aprono sopra (z 9 contro 20)");
  assert.ok(/\.sp \.top\{padding-right:calc\(var\(--m\) \+ var\(--h-tap\)/.test(css), "spazio a destra per il tondo");
});
test("v90 app per i ricordi: 360 Panorama Maker per la foto 360 e Kiri Engine per il modello 3D (link con esc(), che si aprono fuori dall'app)", () => {
  const d = src("diario.js"), ap = d.slice(d.indexOf("const APPS"), d.indexOf("const APP_CTA")); assert.ok(ap.includes("360 Panorama Maker") && ap.includes("Kiri Engine") && !/Scaniverse|Street View/.test(ap));
});
