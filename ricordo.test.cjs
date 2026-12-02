const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
test("v64 nuovo ricordo: 3 passi (racconto, quando e dove, allegati), allegati da 0 a 4 scelti con i tasti, Avanti/Indietro/Salva", () => {
  const d = src("diario.js");
  assert.ok(d.includes('["1", "1 Racconto"]') && d.includes('["2", "2 Quando"]') && d.includes('["3", "3 Allegati"]'));
  for (const k of ["f", "a", "v", "m"]) assert.ok(d.includes('data-al="' + k + '" hidden'), k);
  assert.ok(!/data-sc="[tfavm]"/.test(d), "niente piu' schede vecchie");
  for (const k of ['data-az="avanti-r"', 'data-az="indietro-r"', 'data-az="al-${k}"', 'b.dataset.az = ult ? "salva" : "avanti-r"', "Prima togli l"]) assert.ok(d.includes(k), k);
  assert.ok(d.includes('bloccoQuando("", tzMin, ms)') && d.indexOf('data-sc="2"') < d.indexOf('data-sc="3"'));
});
test("v64 piano: la data del giorno va a capo dopo il punto («06.» / «01»)", () => { const ap = src("app.js"); assert.ok(ap.includes('esc(g.data.split(".")[0])}.<br>${esc(g.data.split(".")[1])}')); });
