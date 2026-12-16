const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");      // testo vero: «image/*» negli accept non e' l'inizio di un commento
const sp = src("spese.js"), css = fs.readFileSync(A + "app.css", "utf8");

test("v79 spese: «a suo carico» al posto di «spese sostenute» (grafico, legenda, saldi, titolo); nessuna traccia della vecchia scritta", () => {
  assert.ok(!/sostenut/i.test(sp), "resta «sostenut…»");
  for (const si of ['riga("d", "A suo carico"', "a suo carico (la sua parte di ogni spesa", '"Pagato e a carico di ciascuno"', '["A suo carico"', "«A suo carico» è la parte di"]) assert.ok(sp.includes(si), "manca: " + si);
});
test("v79 spese: il blocco in alto ha il numero e UNA riga; previsione, base di calcolo, tour e rupie stanno in un riquadro che si apre", () => {
  const hero = sp.slice(sp.indexOf('<section class="hero"><div class="kk"><span>02 / Spese'), sp.indexOf('<div data-rapide>'));
  assert.ok(hero.includes("<small>spesa a persona</small>") && hero.includes('accordion("hero", "Prevista a fine viaggio"'));
  assert.ok(!hero.includes('class="prev"') && !hero.includes("hero-s"), "restano le righe sciolte sotto il numero");
  const dentro = hero.slice(hero.indexOf("accordion(")); for (const x of ["baseTxt", "tourResto", "al cambio attuale"]) assert.ok(dentro.includes(x), "nel riquadro manca: " + x);
  assert.ok(hero.indexOf("<small>") < hero.indexOf("accordion("));
});
test("v79 spese: «In sintesi» mostra 3 dati; gli altri (tour, numero spese, totale di tutti e tre, nota) sono in «Altri dati»", () => {
  const t = sp.slice(sp.indexOf('if (sel === "sintesi")'), sp.indexOf('if (st.inr.count)'));
  const fuori = t.slice(t.indexOf('let h = sez("In sintesi"'));
  assert.ok(fuori.includes('"Spesa a persona"') && fuori.includes("etMedia") && fuori.includes('"Prevista a fine viaggio (a persona)"') && fuori.includes('accordion("sint", "Altri dati"'));
  for (const x of ["Spese registrate", "Totale speso (tutti e tre)", "Tour ancora da pagare (a persona)", "La previsione non comprende"]) { assert.ok(t.indexOf(x) < t.indexOf('let h = sez("In sintesi"'), x + " deve stare in «Altri dati»"); assert.ok(!fuori.includes(x), x + " e' ancora in vista"); }
});
test("v79 spese: nella scheda di una spesa restano in vista descrizione, categoria, chi ha pagato e foto; «come si divide», «quando e dove», «inserimento e modifiche» (con cronologia) sono riquadri", () => {
  const t = sp.slice(sp.indexOf("function apriDettaglio"), sp.indexOf("/* ================= FILTRI"));
  assert.ok(t.includes("<h2>Chi ha pagato</h2>") && t.includes('"Descrizione"') && t.includes('"Categoria"') && t.includes("<h2>Foto</h2>"));
  for (const x of ['"Come si divide"', '"Quando e dove"', '"Inserimento e modifiche"', "cronologiaHtml(id)", 'class="accs"']) assert.ok(t.includes(x), "manca: " + x);
  assert.ok(!t.includes("<h2>Come si divide") && !t.includes("<h2>Quando e dove") && !t.includes("<h2>Chi l’ha inserita"), "titoli sciolti rimasti");
  assert.ok(t.indexOf("<h2>Chi ha pagato</h2>") < t.indexOf('class="accs"') && t.indexOf("<h2>Foto</h2>") < t.indexOf('class="accs"'), "i dati principali vengono prima");
  assert.ok(t.includes("${id}") && /accordion\(`d:\$\{id\}:/.test(t), "chiavi per spesa: ogni scheda ricorda i suoi riquadri");
});
test("v79 spese: i riquadri sono <details> accessibili, ricordano se erano aperti (la pagina si ridisegna a ogni modifica), il rimborso non ha «come si divide»", () => {
  const f = sp.slice(sp.indexOf("const ACC = {}"), sp.indexOf("const ACC = {}") + 900);
  assert.ok(f.includes('addEventListener("toggle"') && f.includes("true);"), "«toggle» non risale: serve la fase di cattura");
  assert.ok(f.includes("<details") && f.includes("<summary>") && f.includes('${ACC[chiave] ? " open" : ""}'));
  assert.ok(/const modo = s \? "" :/.test(sp) && sp.includes('(s ? "" : accordion(`d:${id}:div`'));
  assert.match(css, /\.acc>summary\{[^}]*min-height:var\(--h-tap\)/); assert.match(css, /\.acc>summary::after\{content:"\+"/); assert.match(css, /\.acc\[open\]>summary::after\{content:"–"\}/);
  assert.match(css, /\.acc-hero>summary\{/);
});
test("v79 spese: margine sopra i pulsanti dei filtri", () => {
  assert.match(css, /#v-spese \.barra-filtri\{margin-top:\d+px\}/); assert.ok(sp.includes('<div class="barra-filtri">'));
});
