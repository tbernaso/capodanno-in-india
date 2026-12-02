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
  assert.ok(ap.includes("Oggi.testoLuceId(g.id)") && ap.includes("Luce (calcolata)"));
  assert.ok(ap.includes("lg-o-verifica") && ap.includes("Da verificare</span>") && /l\.verifica \? `<span class="lg-o lg-o-verifica">/.test(ap));
  assert.match(css, /\.lg-o-verifica\{[^}]*background:#F9E3A3/);
});
test("v57 pagina di prova della voce: usa hi-IN, ha il rapporto e il ritorno all'app; il Vocabolario ci porta", () => {
  const h = src("prova-voce.html"); assert.ok(h.includes('u.lang = "hi-IN"') && h.includes('id="rapporto"') && h.includes('href="index.html"') && h.includes("Lekha"));
  assert.ok(src("vocabolario.js").includes('href="prova-voce.html"'));
  const frasi = JSON.parse(/const FRASI = (\[.*?\]);/s.exec(h)[1]); assert.equal(frasi.length, 10); for (const f of frasi) assert.ok(/[\u0900-\u097F]/.test(f[1]), f[0]);
});
