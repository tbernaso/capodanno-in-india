const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
test("v56 registro modifiche: testata fissa con i due filtri affiancati, righe a tre livelli (titolo, persona · tipo · data, dettagli)", () => {
  const sp = src("spese.js"), css = src("app.css"), i = sp.indexOf("function paginaRegistro"), f = sp.slice(i, sp.indexOf("async function condividi"));
  assert.ok(f.includes('class="pg-head"') && f.includes('class="rm-f"') && f.includes('topBar("Registro")') && !f.includes('class="campo sel"'), "filtri in testata, senza etichette sopra");
  assert.ok(sp.includes("const rigaRegistro") && sp.includes('class="rm-t"') && sp.includes('class="rm-m"') && sp.includes('class="rm-d"'));
  for (const re of [/\.rm-f\{[^}]*display:flex/, /\.rm-f select\{[^}]*flex:1 1 0/, /\.rm-r\{[^}]*flex-direction:column/, /\.rm-d\{[^}]*border-left/]) assert.match(css, re);
});
test("v56 impostazioni: via i comandi dei dati d'esempio e del modello d'esempio; resta «Rimuovi i dati d'esempio» solo se ce ne sono; sezioni numerate di seguito", () => {
  const sp = src("spese.js"), i = sp.indexOf("function paginaImpostazioni"), f = sp.slice(i, sp.indexOf("function paginaIdentita"));
  for (const no of ['data-az="demo"', 'data-az="demo-ric"', 'data-az="v3-prova"', "Inserisci spese d", "Inserisci ricordi d"]) assert.ok(!sp.includes(no), "c'e' ancora " + no);
  assert.ok(f.includes('${nDemo ? `<button type="button" class="btn s piu-b" data-az="demo-via">') && f.includes("D.rimuoviDemo()"));
  const ix = [...f.matchAll(/<span class="ix">(\d+)<\/span>/g)].map(m => +m[1]); assert.deepEqual(ix, ix.map((_, k) => k + 1), "numerazione continua: " + ix);
  for (const si of ["Chi sei", "Cambio e budget", "Sincronizzazione", "Esporta i dati in CSV", "Esporta il backup completo", "Importa un backup", "Registro delle modifiche", "Apri un modello dal telefono"]) assert.ok(f.includes(si), "manca " + si);
});
test("v56 visore «Dentro»: rotella dell'altezza al centro fra i joystick, rotella dell'obiettivo sopra il joystick di destra, icona del giroscopio nuova", () => {
  const ui = src("visore3d-ui.js"), css = src("app.css"), js = src("visore3d.js"), ix = src("index.html");
  assert.ok(ui.includes("data-v3-zoom") && ui.includes("v.zoom(") && ui.includes('ic("giro")') && ix.includes('id="i-giro"') && js.includes("zoom"), "rotella dell'obiettivo");
  assert.match(css, /\.v3-rot\{[^}]*left:50%/); assert.match(css, /\.v3-zoom\{[^}]*right:18px[^}]*width:var\(--v3-j\)/); assert.match(css, /\.v3-stage\{--v3-j:clamp\(/);
});
