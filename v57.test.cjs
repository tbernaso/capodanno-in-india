const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
test("v57 indice: astro.js e oggi.js si caricano dopo motore.js e prima di app.js; sono in cache", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>');
  assert.ok(p("motore.js") > -1 && p("astro.js") > p("motore.js") && p("oggi.js") > p("astro.js") && p("app.js") > p("oggi.js"));
  const sw = src("sw.js"); assert.ok(+/^const CODICE="india-v(\d+)"/.exec(sw)[1] >= 57, "versione dal 57 in poi"); const files = JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]);
  for (const f of ["astro.js", "oggi.js", "prova-voce.html"]) assert.ok(files.includes(f), f);
});
test("v57 piano: ogni giorno mostra «Luce (calcolata)» e la scheda chiusa del luogo il badge «Da verificare»", () => {
  const ap = src("app.js"), css = src("app.css");
  assert.ok(ap.includes("Oggi.testoLuceId(g.id)") && ap.includes('["Luce", luce]'));
  assert.ok(ap.includes("Da verificare: ") && !/l\.verifica \? `<span class="lg-o lg-o-verifica">/.test(ap), "v64: niente badge giallo sulla scheda chiusa, resta la riga dentro la scheda aperta");
  assert.match(css, /\.lg-o-verifica\{[^}]*background:#F9E3A3/);
});
test("v57 pagina di prova della voce: usa hi-IN, ha il rapporto e il ritorno all'app; il Vocabolario ci porta", () => {
  const h = src("prova-voce.html"); assert.ok(h.includes('u.lang = "hi-IN"') && h.includes('id="rapporto"') && h.includes('href="index.html"') && h.includes("Lekha"));
  assert.ok(src("vocabolario.js").includes('href="prova-voce.html"'));
  const frasi = JSON.parse(/const FRASI = (\[.*?\]);/s.exec(h)[1]); assert.equal(frasi.length, 10); for (const f of frasi) assert.ok(/[\u0900-\u097F]/.test(f[1]), f[0]);
});
test("v62 pagina di prova dei video: sceglie un video, mostra cosa sa fare il telefono, comprime «in tempo reale» con un canvas, non salva e non invia niente, rapporto copiabile; linkata dal Vocabolario e in cache", () => {
  const h = src("prova-video.html"), sw = src("sw.js"); assert.ok(h.includes('type="file" accept="video/*"') && h.includes("MediaRecorder") && h.includes("captureStream") && h.includes('id="rapporto"') && h.includes('href="index.html"') && h.includes("Copia rapporto"));
  assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|indexedDB|localStorage/.test(h.split("<script>")[1]), "la pagina di prova non invia ne' salva niente");
  assert.ok(src("vocabolario.js").includes('href="prova-video.html"')); assert.ok(JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]).includes("prova-video.html"));
  assert.ok(h.includes("QUALITA") && h.includes("alta") && h.includes("bassa") && h.includes("window.__prova"));
});
test("v62 il tasto SOS e' la quinta voce della barra e non un pulsante tondo in alto", () => {
  const css = src("app.css"), js = src("sos.js"); assert.match(css, /\.nav \.sos-nav\{color:var\(--err\)/); assert.ok(js.includes('fab.className = "sos-nav"') && js.includes("nav.appendChild(fab)") && !js.includes("sos-fab"));
});
