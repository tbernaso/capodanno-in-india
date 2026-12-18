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
test("v92 foto: pannello del giorno corto (cifre, fascia di luce, Luna), senza muro di testo; 16 giorni scelti con i tasti; offline (in cache)", () => {
  const h = F.html(Date.UTC(2026, 11, 29, 3)); assert.ok(!/undefined|NaN|null/.test(h), "testo sporco");
  assert.equal((h.match(/class="fl-chip"/g) || []).length, 16, "un tasto per ogni giorno"); assert.equal((h.match(/aria-pressed="true"/g) || []).length, 1); assert.ok(h.includes('data-fl-g="2026-12-29" aria-pressed="true"'), "all'apertura e' scelto il giorno di oggi");
  for (const x of ["Alba", "Tramonto", "fl-bar", "fl-luna", "Stelle", "La mia attrezzatura"]) assert.ok(h.includes(x), "manca " + x);
  const visibile = h.replace(/ data-info="[^"]*"/g, ""); assert.ok(!visibile.includes("Via Lattea") && h.includes("Via Lattea") && !h.includes("<details") && !/<p class="nota/.test(h), "i testi lunghi stanno solo dentro il tasto «i»");
  const testo = visibile.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " "); assert.ok(testo.length < 1300, "pagina corta: " + testo.length + " caratteri");
  assert.ok(F.html(Date.UTC(2026, 11, 1, 3)).includes('data-fl-g="2026-12-26" aria-pressed="true"'), "prima del viaggio parte dal primo giorno");
  assert.ok(F.html(Date.UTC(2026, 11, 29, 3), "2027-01-07").includes('data-fl-g="2027-01-07" aria-pressed="true"') && F.html(0, "2027-01-07").includes("Notte buona"), "il 7 gennaio e' una notte buona per le stelle");
  assert.ok(!src("utile.js").includes("FotoLuce"), "la Foto non e' dentro Utile");
  assert.ok(/"fotoluce\.js","foto-ui\.js"/.test(src("sw.js")) && src("index.html").indexOf("fotoluce.js") < src("index.html").indexOf("utile.js"));
  for (const f of ["fotoluce.js", "astro.js"]) assert.ok(!/ricevut|prenota|\u20ac|IndiGo|Air India|Amex|Allianz/i.test(src(f)), "dato privato in " + f);
});
test("v92 foto: la Luna e' disegnata (piena, nuova, calante e crescente cambiano lato); i consigli hanno titolo e valore corti, il testo lungo nella finestra «i»", () => {
  const piena = F.lunaSvg({ illum: 1, crescente: true, nome: "Luna piena" }), nuova = F.lunaSvg({ illum: 0, crescente: true, nome: "Luna nuova" }), cal = F.lunaSvg({ illum: 0.5, crescente: false, nome: "Ultimo quarto" }), cre = F.lunaSvg({ illum: 0.5, crescente: true, nome: "Primo quarto" });
  assert.ok(piena.includes("#FFE9B0") && !nuova.includes("#FFE9B0") && cal.includes("scale(-1 1)") && !cre.includes("scale(-1 1)"));
  const g = F.giorno("2027-01-07"), cons = F.consigli(g); assert.ok(cons.length >= 3);
  for (const c of cons) { assert.ok(c.h && c.v && c.t && c.s, c.k); assert.ok(c.h.length <= 30 && c.v.length <= 40, c.k + ": " + c.h + " / " + c.v); }
  assert.ok(F.pannello(g, 0).includes("data-info="), "ogni consiglio ha il tasto i"); assert.ok(F.INFO_CALCOLO.length >= 3 && F.infoAttrezzatura().p.some(x => x.includes("8,8 s")));
  const c = F.cielo(F.giorno("2027-01-07")); assert.equal(c.c, "ok"); assert.equal(F.cielo(F.giorno("2026-12-26")).c, "mid");
  assert.equal(F.cielo(F.giorno("2027-01-10")).c, "no", "ultimo giorno: niente cielo");
});
test("v92 foto: nel Diario i due tasti per le app sono tasti principali (stile .btn, non .btn.s bianco) sotto la scelta dei media, con gli indirizzi dati da Tommaso", () => {
  const d = src("diario.js"), css = src("app.css"); assert.ok(d.includes("${APP_CTA()}") && !d.includes("APP_LINK"), "elenchi vecchi tolti");
  const cta = d.slice(d.indexOf("const APP_CTA"), d.indexOf("const BLOCCHI")); assert.ok(cta.includes('class="btn"') && !cta.includes("btn s") && cta.includes("noopener") && cta.includes("esc(u)") && cta.includes("esc(l)"), "CTA .btn con esc()");
  assert.ok(d.includes("https://www.kiriengine.app/") && d.includes("https://apps.apple.com/it/app/360-panorama-maker/id6828757341"));
  assert.ok(d.indexOf("al-ch") < d.indexOf("${APP_CTA()}"), "dopo la scelta dei media"); assert.ok(/\.app-cta\{/.test(css));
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
