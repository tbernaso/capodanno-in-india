const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const sp = src("spese.js"), css = src("app.css");
test("v80 spese: «a suo carico» al posto di «spese sostenute»", () => {
  assert.ok(!/sostenut/i.test(sp), "resta «sostenut…»");
  for (const si of ['riga("d", "A suo carico"', "a suo carico (la sua parte di ogni spesa", '"Pagato e a carico di ciascuno"', '["A suo carico"', "«A suo carico» è la parte di"]) assert.ok(sp.includes(si), "manca: " + si);
});
test("v80 spese: sotto il numero c'e' solo la pillola «Scopri di più» con la freccia; previsione, tour, rupie e «Oggi» stanno dentro", () => {
  const hero = sp.slice(sp.indexOf('<section class="hero"><div class="kk"><span>02 / Spese'), sp.indexOf('<div class="tabs tabs-s"'));
  assert.ok(hero.includes("<small>spesa a persona</small>") && hero.includes('accordion("hero", `Scopri di più'));
  assert.ok(!hero.includes('class="prev"') && !hero.includes("hero-s"), "righe sciolte sotto il numero");
  const dentro = hero.slice(hero.indexOf("accordion(")); for (const x of ["Prevista a fine viaggio", "baseTxt", "tourResto", "al cambio attuale", "oggiRiga(voci, st)", '"acc-pill"']) assert.ok(dentro.includes(x), "manca nella pillola: " + x);
  assert.ok(sp.includes('ic("giu", "i acc-ch")'), "freccia");
});
test("v80 spese: l'avviso «oggi sei sopra…» non sta sulla pagina: e' nella finestra «i» della riga «Oggi»", () => {
  assert.ok(sp.includes("function oggiRiga") && sp.includes("infoBtn(t, [o.txt])"));
  assert.ok(!sp.includes("rp-av"), "avviso sulla pagina");
  assert.ok(sp.includes('<div data-rapide hidden></div>'), "il contenitore delle spese rapide e' nascosto");
});
test("v80 spese: «In sintesi» ha 3 dati; il resto e' in «Altri dati» (pillola)", () => {
  const t = sp.slice(sp.indexOf('if (sel === "sintesi")'), sp.indexOf('if (st.inr.count)')), fuori = t.slice(t.indexOf('let h = sez("In sintesi"'));
  assert.ok(fuori.includes('"Spesa a persona"') && fuori.includes("etMedia") && fuori.includes('"Prevista a fine viaggio (a persona)"') && fuori.includes('accordion("sint", "Altri dati", "", altri, "acc-pill")'));
  for (const x of ["Spese registrate", "Totale speso (tutti e tre)", "Tour ancora da pagare (a persona)", "La previsione non comprende"]) { assert.ok(t.indexOf(x) < t.indexOf('let h = sez("In sintesi"'), x); assert.ok(!fuori.includes(x), x + " in vista"); }
});
test("v80 spese: scheda di una spesa = dati principali in vista + tre schede che si aprono (ricordano lo stato), il rimborso non ha «Come si divide»", () => {
  const t = sp.slice(sp.indexOf("function apriDettaglio"), sp.indexOf("/* ================= FILTRI"));
  assert.ok(t.includes("<h2>Chi ha pagato</h2>") && t.includes('"Descrizione"') && t.includes('"Categoria"') && t.includes("<h2>Foto</h2>"));
  for (const x of ['"Come si divide"', '"Quando e dove"', '"Inserimento e modifiche"', "cronologiaHtml(id)", 'class="accs"']) assert.ok(t.includes(x), x);
  assert.equal(t.split('"acc-card"').length - 1, 3); assert.ok(!t.includes("<h2>Come si divide") && !t.includes("<h2>Chi l’ha inserita"));
  assert.ok(t.indexOf("<h2>Foto</h2>") < t.indexOf('class="accs"') && /accordion\(`d:\$\{id\}:/.test(t) && t.includes('(s ? "" : accordion(`d:${id}:div`'));
  const f = sp.slice(sp.indexOf("const ACC = {}"), sp.indexOf("const ACC = {}") + 900); assert.ok(f.includes('addEventListener("toggle"') && f.includes("true);") && f.includes('${ACC[chiave] ? " open" : ""}'));
});
test("v80 spese: stili (pillola, scheda, freccia che ruota, card senza foto piu' strette, margine sopra i filtri, data del giorno su una riga)", () => {
  for (const r of [/\.acc-pill>summary\{[^}]*border-radius:999px/, /\.acc\[open\]>summary \.acc-ch\{rotate:180deg\}/, /\.acc-card>summary\{[^}]*min-height:56px/, /#v-spese \.riga:not\(:has\(>\.mini\)\)\{grid-template-columns:52px/, /#v-spese \.barra-filtri\{margin-top:20px\}/, /#v-spese \.gh>span:first-child\{[^}]*white-space:nowrap/]) assert.match(css, r);
});
