const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const src = n => fs.readFileSync("/mnt/data/app/" + n, "utf8");
test("v108 barra: «Diario» e' un cerchio arancione che sporge (testo dentro), diventa scuro con testo arancione quando e' selezionato, e i pulsanti fissi salgono per non finirci sotto", () => {
  const ix = src("index.html"), css = src("app.css");
  assert.ok(/<button type="button" data-sez="diario" class="nav-cta"><span class="nav-c"><svg class="i"><use href="#i-libro"\/><\/svg>Diario<\/span><\/button>/.test(ix), "markup: icona e testo dentro il cerchio");
  assert.equal((ix.match(/data-sez="/g) || []).length, 5, "sempre 5 voci nella barra"); assert.ok(ix.indexOf('data-sez="spese"') < ix.indexOf('data-sez="diario"') && ix.indexOf('data-sez="diario"') < ix.indexOf('data-sez="vocabolario"'), "Diario resta tra Spese e Vocabolario");
  assert.match(css, /\.nav \.nav-c\{position:absolute;left:50%;top:-22px;width:64px;height:64px;margin-left:-32px;border-radius:50%;[^}]*background:var\(--saffron\)/, "cerchio arancione di 64 px che sporge");
  assert.match(css, /\.nav \.nav-cta\[aria-current=page\] \.nav-c\{background:var\(--ink\);color:var\(--saffron\)\}/, "selezionato: scuro con testo arancione");
  assert.match(css, /\.nav \.nav-cta::before\{display:none!important\}/, "niente barra arancione sopra la voce");
  assert.match(css, /\.sp \.barra-btn\{bottom:calc\(var\(--nav-h\) \+ var\(--safe-bottom\) \+ 22px\)\}/, "i pulsanti fissi salgono di 22 px");
  assert.ok(src("app.js").includes('.nav button[data-sez]'), "il tocco usa ancora data-sez: il Diario si apre come prima");
});
