/* v157 · la «Mappa» libera: proiezione, gesti (logica), luce di qualunque punto, ricerca, pagina. I valori di riferimento sono calcolati a parte (Python, formule di Mercator e di haversine), non con il codice dell'app. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), A_ = __dirname + "/";
globalThis.window = globalThis; const Astro = require(A_ + "astro.js"); globalThis.Astro = Astro; const O = require(A_ + "oggi.js"); globalThis.Oggi = O; const ML = require(A_ + "mappa-libera.js");
const src = f => fs.readFileSync(path.join(__dirname, f), "utf8"), vicino = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, (m || "") + " ottenuto " + a + " atteso " + b);
test("v157 mappa libera: la proiezione coincide con i valori calcolati a parte, e andata e ritorno tornano", () => {
  for (const [la, lo, z, x, y] of [[27.1751, 78.0421, 17, 93950.2615, 55248.5603], [51.4779, -0.0015, 10, 511.9957, 340.6409], [0, 0, 1, 1, 1], [25.3176, 82.9739, 12, 2992.0586, 1750.0827]]) { const w = ML.mondo(la, lo, z); vicino(w.x / 256, x, 2e-3, "x " + la); vicino(w.y / 256, y, 2e-3, "y " + la); }
  for (const [la, lo, z] of [[27.1751, 78.0421, 17], [-33.86, 151.2, 5], [60, -120, 9], [0, 179.9, 12]]) { const m = ML.mondo(la, lo, z), b = ML.daMondo(m.x, m.y, z); vicino(b.lat, la, 1e-7); vicino(b.lon, lo, 1e-7); }
  vicino(ML.metriPerPixel(27.1751, 17), 1.06249, 1e-4); vicino(ML.metriPerPixel(0, 0), 156543.03392, 1e-3);
  const sc = ML.scalaMetri(27.1751, 17, 80); assert.ok(sc.m === 100 && Math.abs(sc.px - 100 / 1.06249) < 0.01 && sc.testo === "100 m"); assert.equal(ML.scalaMetri(27, 5, 80).testo.slice(-2), "km");
});
test("v157 mappa libera: distanze e direzioni (haversine) come i riferimenti a parte", () => {
  const D = { lat: 28.6139, lon: 77.209 }, AG = { lat: 27.1767, lon: 78.0081 }, T = { lat: 27.1751, lon: 78.0421 };
  vicino(ML.distanza(D, AG), 178060.8, 1); vicino(ML.rotta(D, AG), 153.642, 0.01); vicino(ML.rotta(T, D), 333.093, 0.01); vicino(ML.distanza(T, D), 179718.0, 2); vicino(ML.distanza(T, { lat: T.lat + 0.0009, lon: T.lon }), 100.08, 0.05); vicino(ML.distanza({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }), 111195.1, 1); vicino(ML.rotta({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }), 90, 1e-6);
  assert.equal(ML.fmtDist(80), "80 m"); assert.equal(ML.fmtDist(1500), "1,5 km"); assert.equal(ML.fmtDist(178060), "178 km");
});
test("v157 mappa libera: il punto sotto un pixel, lo zoom che lo tiene fermo, il trascinamento", () => {
  const c = { lat: 27.1751, lon: 78.0421 }, k = ML.mondo(c.lat, c.lon, 15), g = ML.geoSotto(c, 15, { x: 200, y: 100 }, 340, 340), q = ML.mondo(g.lat, g.lon, 15); vicino(q.x - k.x, 30, 1e-6); vicino(q.y - k.y, -70, 1e-6);
  const c2 = ML.centroTenendo(g, 16, { x: 200, y: 100 }, 340, 340), g2 = ML.geoSotto(c2, 16, { x: 200, y: 100 }, 340, 340); vicino(g2.lat, g.lat, 1e-7); vicino(g2.lon, g.lon, 1e-7);
  const c3 = ML.centroDopoPan(c, 15, -50, 30), m3 = ML.mondo(c3.lat, c3.lon, 15); vicino(m3.x - k.x, 50, 1e-6, "trascino a sinistra: il centro va a destra"); vicino(m3.y - k.y, -30, 1e-6);
});
test("v157 mappa libera: le tessere coprono la cornice, con i numeri giusti, senza uscire dal mondo", () => {
  const c = { lat: 27.1751, lon: 78.0421 }, t = ML.tessere(c, 340, 340, 17, 1); assert.ok(t.length >= 9 && t.length <= 25, "numero " + t.length); assert.ok(t[0].url.startsWith("https://tile.openstreetmap.org/17/") && t[0].url.endsWith(".png"));
  const k = ML.mondo(c.lat, c.lon, 17), cen = t.find(x => x.x === 93950 && x.y === 55248); assert.ok(cen, "la tessera del centro"); vicino(cen.left, 93950 * 256 - (k.x - 170), 1e-6); vicino(cen.top, 55248 * 256 - (k.y - 170), 1e-6);
  assert.ok(Math.min(...t.map(x => x.left)) <= 0 && Math.max(...t.map(x => x.left + 256)) >= 340 && Math.min(...t.map(x => x.top)) <= 0 && Math.max(...t.map(x => x.top + 256)) >= 340, "coprono tutta la cornice");
  assert.ok(ML.tessere({ lat: 0, lon: 179.9 }, 340, 340, 3, 1).every(x => x.x >= 0 && x.x < 8), "oltre l'antimeridiano i numeri tornano dentro"); assert.ok(ML.tessere({ lat: 60, lon: 10 }, 340, 340, 4, 1).every(x => x.y >= 0 && x.y < 16));
  assert.equal(ML.tessere(c, 340, 340, 2, 1).length, 0); assert.equal(ML.tessere(c, 340, 340, 19, 1).length, 0); assert.equal(ML.tessere({ lat: 89, lon: 0 }, 340, 340, 10, 1).length, 0); assert.equal(ML.tessere(null, 340, 340, 10, 1).length, 0); assert.equal(ML.tessere(c, 0, 340, 10, 1).length, 0); assert.ok(ML.tessere(c, 4000, 4000, 18, 1).length <= 65, "un tetto alle richieste");
});
test("v157 mappa libera: fuso, data e ora locali, date impossibili", () => {
  assert.deepEqual([ML.fuso(27, 78).min, ML.fuso(27, 78).india, ML.fuso(51.5, 0).min, ML.fuso(51.5, 0).india, ML.fuso(40.7, -74).min], [330, true, 0, false, -300]); assert.ok(/stimata dal meridiano/.test(ML.fuso(40.7, -74).etichetta) && /indiana/.test(ML.fuso(27, 78).etichetta));
  const ms = Date.UTC(2027, 0, 5, 20, 0, 0); assert.equal(ML.dataLocale(ms, 330), "2027-01-06"); assert.equal(ML.oraLocale(ms, 330), 90); assert.equal(ML.dataLocale(ms, -300), "2027-01-05"); assert.equal(ML.oraLocale(ms, -300), 900);
  assert.ok(ML.dataOk("2027-01-05") && !ML.dataOk("2027-13-45") && !ML.dataOk("2027-1-5") && !ML.dataOk("1999-01-01") && !ML.dataOk("2101-01-01") && !ML.dataOk(null)); assert.equal(ML.sposta("2027-01-31", 1), "2027-02-01"); assert.equal(ML.sposta("2027-03-01", -1), "2027-02-28"); assert.equal(ML.sposta("2027-12-31", 1), "2028-01-01"); assert.equal(ML.sposta("boh", 1), "boh");
});
test("v157 mappa libera: la luce di un punto usa gli stessi numeri di astro.js (non ne inventa), alba a est e tramonto a ovest, fuori dall'India si dichiara il fuso", () => {
  const I = ML.luceAlPunto(27.1751, 78.0421, "2027-01-05", 570), R = Astro.momento(27.1751, 78.0421, "2027-01-05", 570, 330); assert.equal(I.sole.az, R.sole.az); assert.equal(I.sole.alt, R.sole.alt); assert.equal(I.luce.alba, Astro.luce(27.1751, 78.0421, "2027-01-05", 330).alba); vicino(I.ombra.az, (R.sole.az + 180) % 360, 1e-9); vicino(I.ombra.rapporto, 1 / Math.tan(R.sole.alt * Math.PI / 180), 1e-9);
  assert.ok(I.azAlba > 100 && I.azAlba < 130 && I.azTramonto > 230 && I.azTramonto < 260, "inverno a nord del tropico: alba a ESE, tramonto a OSO: " + I.azAlba + " / " + I.azTramonto);
  const NY = ML.luceAlPunto(40.7128, -74.006, "2027-01-05", 720); assert.ok(NY.sole.alt > 20 && NY.sole.alt < 35 && Math.abs(NY.sole.az - 180) < 8 && !NY.fuso.india, "New York a mezzogiorno: Sole a sud, circa 27 gradi");
  assert.equal(ML.luceAlPunto(89.5, 0, "2027-01-05", 600), null); assert.equal(ML.luceAlPunto(27, 78, "2027-13-45", 600), null); assert.equal(ML.luceAlPunto(NaN, 78, "2027-01-05", 600), null); assert.equal(ML.luceAlPunto(27, 78, "2027-01-05", NaN), null); assert.equal(ML.luceAlPunto(27, 78, "2027-01-05", 2000), null);
  assert.equal(ML.luceAlPunto(27.1751, 78.0421, "2027-01-05", 60).ombra, null, "di notte niente ombra");
});
test("v157 mappa libera: il Sole davanti, dietro, di lato (stesse soglie dei punti di vista)", () => {
  const S = (az, alt) => ({ az, alt }), R = ML.relazioneSole; assert.deepEqual([R(0, S(0, 30)), R(0, S(180, 30)), R(0, S(90, 30)), R(0, S(270, 30)), R(350, S(20, 30)), R(0, S(90, 1)), R(0, S(90, -10)), R(0, S(45, 30)), R(0, S(46, 30)), R(0, S(135, 30)), R(0, S(134, 30))], ["contro", "spalle", "destra", "sinistra", "contro", "basso", "buio", "contro", "destra", "spalle", "destra"]); assert.ok(Object.keys(ML.TESTO_REL).length === 6);
});
test("v157 mappa libera: la ricerca invia solo il testo, controlla la risposta e scarta il resto", () => {
  const u = ML.urlRicerca("  Taj   Mahal, Agra "); assert.ok(u.startsWith("https://nominatim.openstreetmap.org/search?") && u.includes("q=Taj%20Mahal%2C%20Agra") && u.includes("limit=6")); assert.equal(ML.urlRicerca("a"), null); assert.equal(ML.urlRicerca(""), null); assert.equal(ML.urlRicerca(null), null); assert.ok(ML.urlRicerca("x".repeat(500)).length < 400);
  const rr = ML.leggiRisultati([{ lat: "27.1751", lon: "78.0421", display_name: "Taj Mahal, Tajganj, Agra, Uttar Pradesh, 282001, India", place_rank: 30 }, { lat: "27.17510", lon: "78.04210", display_name: "doppione" }, { lat: "abc", lon: "1", display_name: "x" }, { lat: "99", lon: "1", display_name: "fuori" }, { lat: "", lon: "", display_name: "vuoto" }, null, "boh", { lat: "10", lon: "10" }, { lat: "10.5", lon: "10.5", display_name: "<b>x</b>, Y" }]);
  assert.equal(rr.length, 2); assert.equal(rr[0].nome, "Taj Mahal, Tajganj, Agra"); assert.equal(rr[0].z, 17); assert.equal(ML.leggiRisultati(null).length, 0); assert.equal(ML.leggiRisultati({}).length, 0); assert.equal(ML.leggiRisultati(Array.from({ length: 30 }, (_, i) => ({ lat: String(10 + i * 0.1), lon: "20", display_name: "p" + i }))).length, 6);
  assert.deepEqual([ML.zoomDaRango(30), ML.zoomDaRango(22), ML.zoomDaRango(16), ML.zoomDaRango(12), ML.zoomDaRango(4), ML.zoomDaRango(undefined)], [17, 15, 13, 10, 7, 14]);
});
test("v157 mappa libera: il disegno sopra la mappa ha tutti i segni, e la linea del bersaglio e' lunga quanto la distanza", () => {
  const st = { c: { lat: 27.1751, lon: 78.0421 }, z: 15, P: { lat: 27.1751, lon: 78.0421 }, T: { lat: 27.1851, lon: 78.0421 }, me: null }; st.info = ML.luceAlPunto(27.1751, 78.0421, "2027-01-05", 570); const sv = ML.svgOverlay(st, 340, 340);
  for (const c of ["mp-r-alba", "mp-r-tram", "mp-r-ombra", "mp-r-sole", "mp-r-bers", "mp-r-pt", "mp-r-nord", "mp-r-sc"]) assert.ok(sv.includes(c), "manca " + c);
  st.info = ML.luceAlPunto(27.1751, 78.0421, "2027-01-05", 60); const nt = ML.svgOverlay(st, 340, 340); assert.ok(!nt.includes("mp-r-sole") && !nt.includes("mp-r-ombra") && nt.includes("mp-r-alba"), "di notte: niente Sole ne' ombra, restano alba e tramonto");
  const mpp = ML.metriPerPixel(27.1751, 15), s3 = ML.svgOverlay({ ...st, info: null, T: { lat: 27.1751 + 1100 / 111195, lon: 78.0421 } }, 340, 340), m = /class="mp-r-bers"><path d="M(-?[\d.]+),(-?[\d.]+)L(-?[\d.]+),(-?[\d.]+)"/.exec(s3); assert.ok(m); vicino(Number(m[2]) - Number(m[4]), 1100 / mpp, 1.5, "1100 m a nord in pixel"); vicino(Number(m[1]), Number(m[3]), 0.5);
  const sv4 = ML.svgOverlay({ ...st, info: null, me: { lat: 27.1751, lon: 78.0421 }, T: null }, 340, 340); assert.ok(sv4.includes("#2B7BFF") && !sv4.includes("mp-r-bers"), "la mia posizione e' un punto blu");
});
test("v157 mappa libera: la pagina (4 modi, comandi, numeri) e il collegamento con il resto dell'app", () => {
  ML.azzera(); const F = require(A_ + "fotoluce.js"); globalThis.MappaLibera = ML;
  try {
    const h = F.html(Date.UTC(2027, 0, 4, 3, 30), null, null, "tommaso", { modo: "mappa" }), tx = x => x.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
    for (const q of ['data-fm="giorno" aria-pressed="false"', 'data-fm="luoghi" aria-pressed="false"', 'data-fm="mappa" aria-pressed="true"', 'data-fm="scatto" aria-pressed="false"']) assert.ok(h.includes(q), "tasti dei modi: " + q);
    for (const q of ["data-mp-form", "data-mp-q", "data-mp-gps", 'data-mp-vai="Jaipur"', 'data-mp-vai="Varanasi"', "data-mp-mappa", 'data-mp-z="piu"', 'data-mp-z="meno"', "data-mp-centro", "data-mp-mira", "data-mp-torna", "data-mp-data", 'data-mp-g="-1"', 'data-mp-g="1"', "data-mp-oggi", "data-mp-ora-r", 'data-mp-passo="-60"', 'data-mp-ev="alba"', 'data-mp-ev="tramonto"', 'data-mp-ev="adesso"', "© OpenStreetMap"]) assert.ok(h.includes(q), "manca " + q);
    const t = tx(h); assert.ok(/Alba 0\d:\d\d/.test(t) && /Tramonto 1\d:\d\d/.test(t) && /Ora d'oro/.test(t) && /Ora blu/.test(t) && /Luna:/.test(t) && /Orari in ora indiana/.test(t), t.slice(0, 600)); assert.ok(!/data-fl-corpo|fl-dash/.test(h), "niente pagina del Giorno"); assert.ok(/va a Nominatim/.test(t) && /Posizione e punti restano sul telefono/.test(t), "la nota dice cosa esce dal telefono");
    assert.ok(F.html(Date.UTC(2027, 0, 4, 3, 30), null, null, "tommaso", { modo: "giorno" }).includes('data-fm="giorno" aria-pressed="true"') && F.html(Date.UTC(2027, 0, 4, 3, 30), null, null, "tommaso", { modo: "scatto" }).includes('data-fm="scatto" aria-pressed="true"'), "gli altri modi come prima");
    const s = ML.stato(); assert.equal(s.z, 13); assert.ok(s.P.lat === s.c.lat && Math.abs(s.P.lat - 28.6139) < 0.01 || s.P.lat > 24, "parte da una citta' del viaggio: " + JSON.stringify(s.P));
  } finally { delete globalThis.MappaLibera; ML.azzera(); }
  const ui = src("foto-ui.js"), ix = src("index.html"), sw = src("sw.js"), css = src("app.css"), ml = src("mappa-libera.js");
  for (const q of ['m.dataset.fm === "mappa" ? "mappa"', "root.MappaLibera.ridisegna(el)", "root.MappaLibera.collega(el)"]) assert.ok(ui.includes(q), "foto-ui: manca " + q);
  assert.ok(ix.includes('<script src="mappa-libera.js"></script>') && ix.indexOf("mappa-libera.js") > ix.indexOf("mappa-zoom.js") && ix.indexOf("mappa-libera.js") < ix.indexOf("foto-ui.js"), "ordine degli script"); assert.ok(sw.includes('"mappa-libera.js"'), "in cache");
  for (const q of [".mp{", ".mp-fr{", ".mp-t{", ".mp-ov{", ".mp-lista", ".mp-bers", ".fl-modo{grid-template-columns:repeat(4", "@media (max-width:389px){.fl-modo{grid-template-columns:1fr 1fr 1fr 1.7fr}"]) assert.ok(css.includes(q), "css " + q);
  const senzaCommenti = ml.replace(/\/\*[^]*?\*\//g, ""); assert.equal((senzaCommenti.match(/\bfetch\(/g) || []).length, 1, "una sola richiesta di rete: la ricerca"); assert.equal((senzaCommenti.match(/XMLHttpRequest/g) || []).length, 0);
  assert.deepEqual([...new Set(senzaCommenti.match(/https:\/\/[a-z.]+\.openstreetmap\.org\//g))].sort(), ["https://nominatim.openstreetmap.org/", "https://tile.openstreetmap.org/"], "gli unici indirizzi esterni"); assert.ok(!/localStorage|sessionStorage|indexedDB/.test(senzaCommenti), "niente salvataggi: i punti restano in memoria");
  for (const f of ["modello3d.js", "mappa.js", "mappa-libera.js", "fotoluce.js", "foto-ui.js"]) for (const l of src(f).split("\n")) { const s = l.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, '""'), k = s.indexOf("//"); if (k < 0) continue; assert.ok(!/(\bpx\[o4\]|\bel\.addEventListener\(|\breturn [{\w(]|\bconst \w+ =)/.test(s.slice(k + 2)), f + ": codice dopo un commento -> " + l.trim().slice(0, 110)); }
});
test("v157 mappa libera: logica dei gesti — il doppio tocco ingrandisce senza spostare il punto, il pizzico va a numeri interi, il bersaglio vicino non da' direzioni", () => {
  const ml = src("mappa-libera.js"); assert.ok(ml.includes("prima = { P: { ...stato.P }"), "il doppio tocco ricorda il punto di prima"); assert.ok(ml.includes("Math.round(stato.z + Math.log2(gg.s))"), "il pizzico a zoom intero"); assert.ok(ml.includes("distanza(S.P, S.T) < 5"), "bersaglio quasi sul punto");
  ML.azzera(); ML.imposta({ P: { lat: 27, lon: 78 }, T: { lat: 27.00001, lon: 78 }, d: "2027-01-05", m: 600, c: { lat: 27, lon: 78 }, z: 13 }); const h = ML.html(Date.now()), t = h.replace(/<[^>]+>/g, " "); assert.ok(/quasi nello stesso punto/.test(t) && !/azimut 0°, a 0 m/.test(t), "niente «0 m»"); ML.azzera();
  ML.imposta({ P: { lat: 27, lon: 78 }, T: { lat: 27.05, lon: 78 }, d: "2027-01-05", m: 600, c: { lat: 27, lon: 78 }, z: 13 }); const h2 = ML.html(Date.now()).replace(/<[^>]+>/g, " "); assert.ok(/Direzione N \(azimut 0°\), a 5,6 km/.test(h2) && /Sole (sulla|di|alle)/.test(h2), h2.slice(h2.indexOf("Se guardi"), h2.indexOf("Se guardi") + 160)); ML.azzera();
  ML.imposta({ P: { lat: 27, lon: 78 }, d: "2027-13-45", m: 600, c: { lat: 27, lon: 78 }, z: 13 }); assert.ok(/non si calcola/.test(ML.html(Date.now())), "data impossibile: lo dice"); ML.azzera();
});
