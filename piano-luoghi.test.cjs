/* v161 · layout della scheda «Luoghi» del Piano: i segni della legenda della mappa (.lg-l/.lg-o/.lg-s/.lg-b) non devono colpire la scheda (riga grigia sopra ogni luogo, pillola «Dal programma» senza colore e sovrapposta al titolo) */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const src = f => fs.readFileSync(path.join(__dirname, f), "utf8");
test("v161 css: le classi della legenda della mappa sono usate solo dentro .sim-leg2, e non coincidono per sbaglio con quelle della scheda del Piano", () => {
  const css = src("app.css").replace(/\/\*[^]*?\*\//g, ""), app = src("app.js"), fl = src("fotoluce.js");
  const legenda = [...new Set([...fl.matchAll(/<i class="lg (lg-[a-z]+)"/g)].map(m => m[1]))].sort(); assert.deepEqual(legenda, ["lg-b", "lg-l", "lg-o", "lg-s"], "i quattro segni della legenda");
  const scheda = new Set([...app.matchAll(/class="(lg-[a-z0-9-]+)/g)].map(m => m[1])); assert.ok(scheda.has("lg-s") && scheda.has("lg-o"), "la scheda usa davvero lg-s (riga delle etichette) e lg-o (pillola)");
  for (const k of legenda) { const re = new RegExp("(?:^|\\})\\s*([^{}]*\\." + k + "(?![-\\w])[^{}]*)\\{([^}]*)\\}", "g"); let m; while ((m = re.exec(css))) { const sel = m[1].trim(), dec = m[2];
    if (/height:10px|background:#6B6760|background:#FF7A00|background:#CFE0F2|rgba\(27,27,27,\.36\)/.test(dec)) assert.ok(/^\.sim-leg2 /.test(sel), "regola della legenda non protetta: " + sel + "{" + dec.slice(0, 50) + "}"); } }
  for (const q of [".sim-leg2 .lg-l{", ".sim-leg2 .lg-o{", ".sim-leg2 .lg-s{", ".sim-leg2 .lg-b{"]) assert.ok(css.includes(q), "css: " + q);
  assert.ok(!/(^|\})\s*\.lg-s\{height:10px/.test(css), "nessun .lg-s{height:10px} nudo");
});
