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

const A120 = "/mnt/data/app/";
test("v120 tondo Diario: 84 px, sporge di 30 px sopra la barra, icona 28 px; le barre che stanno sopra la navigazione salgono di 8 px; la regola nuova viene DOPO quella vecchia", () => {
  const css = require("node:fs").readFileSync(A120 + "app.css", "utf8"), vecchia = css.indexOf(".nav .nav-c{position:absolute;left:50%;top:-22px;width:64px"), nuova = css.indexOf(".nav .nav-c{top:-30px;width:84px;height:84px;margin-left:-42px;gap:2px;font-size:12px}");
  assert.ok(vecchia > 0 && nuova > vecchia, "regola nuova dopo la vecchia (a parita' di forza vince l'ultima)");
  assert.ok(css.includes(".nav .nav-c .i{width:28px;height:28px}") && css.indexOf(".nav .nav-c .i{width:28px;height:28px}") > css.indexOf(".nav .nav-c .i{width:22px;height:22px}"), "icona piu' grande, dopo la vecchia");
  for (const [sel, v] of [[".annulla-bar", "100px"], [".ric-bar,.agg-bar", "20px"]]) assert.ok(css.includes(sel + "{bottom:calc(var(--nav-h,60px) + var(--safe-bottom,0px) + " + v + ")}") && css.lastIndexOf(sel + "{bottom") > css.indexOf("v120"), sel);
  assert.ok(css.includes(".sp .barra-btn{bottom:calc(var(--nav-h) + var(--safe-bottom) + 30px)}"), "barra dei pulsanti nelle pagine con barra");
  assert.ok(/\.nav \.nav-cta\{overflow:visible\}/.test(css), "il tondo puo' uscire dalla barra");
});

test("v120 schermi stretti: sotto i 340 px il tondo Diario scende a 72 px, dopo la regola da 84 px", () => {
  const css = require("node:fs").readFileSync(A120 + "app.css", "utf8"), m = css.indexOf("@media (max-width:340px){.nav .nav-c{top:-26px;width:72px;height:72px;margin-left:-36px}"); assert.ok(m > css.indexOf(".nav .nav-c{top:-30px;width:84px"), "media query dopo la regola larga"); assert.ok(css.includes(".nav .nav-c .i{width:24px;height:24px}}"), "icona 24 px");
});
