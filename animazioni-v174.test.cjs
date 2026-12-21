/* v174 · animazioni: feedback alla pressione per gli elementi che non ne avevano, apertura della mappa dei posti, evidenza della scheda; «riduci movimento» le spegne tutte */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs");
const css = fs.readFileSync(__dirname + "/app.css", "utf8"), js = fs.readFileSync(__dirname + "/mappa-posti.js", "utf8"), v174 = css.slice(css.indexOf("/* v174"));
test("v174 pressione: ogni famiglia di elementi toccabili che non reagiva ora ha :active e una transizione di «scale»", () => {
  for (const s of [".info-b.kit-piu", ".lg-gg", ".apri-tutto", ".doc-fb", ".tabs-p label", ".pstm>summary", ".pst>summary", ".pm-tutti", ".pm-apri", ".ch-scene"]) { assert.ok(v174.split("{")[1].includes(s), s + ": transizione"); assert.ok(new RegExp(s.replace(/[.>]/g, m => "\\" + m) + ":active").test(v174), s + ": :active"); }
  assert.ok(/\.pm-pin:active\{scale:\.9\}\.pm-pin\.sel:active\{scale:1\.08\}/.test(v174), "il segnaposto scelto (scala 1,2) non si ingrandisce di colpo quando lo si preme");
  assert.ok(/\.lg-ck:active i\{scale:\.86\}/.test(v174) && /\.lg-ck i\{transition:background \.25s,border-color \.25s,color \.25s,transform \.35s cubic-bezier\(\.3,1\.6,\.5,1\),scale \.15s var\(--ease\)\}/.test(v174), "la spunta «visto» mantiene la sua transizione di prima e ci aggiunge la scala");
  assert.ok(/\.mappa \.pt:active \.dot\{scale:\.85\}/.test(v174));
});
test("v174 apertura: la mappa dei posti si apre con la stessa animazione delle schede, «Apri scheda» evidenzia la scheda e non muove niente con «riduci movimento»", () => {
  assert.ok(v174.includes(".pstm[open]>.pstm-c{animation:pst-apri .3s var(--ease) both}") && css.includes("@keyframes pst-apri"));
  assert.ok(js.includes('d.classList.add("evid")') && js.includes("if (!ridotto)") && js.includes('ridotto ? "auto" : "smooth"') && css.includes(".pst.evid,.luogo.evid{animation:pst-evid"));
  const base = fs.readFileSync(__dirname + "/base.css", "utf8"); assert.ok(base.includes("@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}"), "la regola globale (base.css, con !important: vale anche se caricata prima) spegne tutto, quindi anche le animazioni v174");
  assert.ok(!/transition:\s*all/.test(v174), "niente «transition: all»");
});

test("v174 difetto corretto: una scheda-posto con «evid» tiene sia l'entrata sia l'evidenza (prima .pst-sez .pst batteva .pst.evid e l'evidenza non partiva mai)", () => {
  assert.ok(/\.pst-sez \.pst\.evid\{animation:fl-voce \.4s var\(--ease\) both,pst-evid 1\.5s ease-out\}/.test(v174));
  const i = css.indexOf(".pst-sez .pst{animation:fl-voce"), k = css.indexOf(".pst-sez .pst.evid{"); assert.ok(i > 0 && k > i, "la regola con «evid» viene dopo e ha piu' specificita'");
  assert.ok(css.includes("@keyframes pst-evid") && css.includes("@keyframes fl-voce"));
});
