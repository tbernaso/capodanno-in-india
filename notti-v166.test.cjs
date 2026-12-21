/* v166 · dal PDF dell'agenzia: 16 notti (la notte 25→26 e' in hotel: arrivo alle 03:15 e check-in subito), Delhi 4 notti, serata del 28/12, e-van, volo del 9/1 solo come rimando */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs");
const P = JSON.parse(fs.readFileSync(__dirname + "/piano-dati.js", "utf8").split("=").slice(1).join("=").trim().replace(/;$/, ""));
const gg = P.tappe.flatMap(t => t.giorni), g = id => gg.find(x => x.id === id);
test("v166 notti: 16 in tutto, e le tappe sommano a 16 (Delhi 4 + Jaisalmer 3 + Jodhpur/Udaipur 3 + Jaipur/Agra 3 + treno 1 + Varanasi 2)", () => {
  assert.deepEqual(P.stats[0], ["Notti in India", "16"]);
  const n = P.tappe.map(t => t.notti), somma = n.reduce((s, x) => s + parseInt(x, 10) + (/\+ (\d) in treno/.exec(x) ? +/\+ (\d) in treno/.exec(x)[1] : 0), 0);
  assert.equal(P.tappe[0].notti, "4 notti"); assert.equal(somma, 16);
  assert.ok(JSON.stringify(P.mappa).includes("26–27 dicembre e 9 gennaio · 4 notti") && !JSON.stringify(P).includes("· 3 notti\",\"Città vecchia"));
});
test("v166 programma: serata a Jaisalmer dalle 19:00 con cena verso le 20:30; van a batteria ad Agra senza inventare il giorno; il 9/1 rimanda al kit senza orari", () => {
  assert.ok(g("day-2812").fatti.some(f => f[0] === "Libero" && /19:00/.test(f[1]) && /20:30/.test(f[1])));
  const a = g("day-0501").fatti.find(f => f[0] === "Incluso"); assert.ok(a && /van a batteria/.test(a[1]) && /non dice in quale giorno/.test(a[1]));
  const v = g("day-0901").fatti.find(f => f[0] === "Volo"); assert.ok(v && /Varanasi–Delhi/.test(v[1]) && /kit/.test(v[1]) && !/\d{1,2}[:.]\d{2}/.test(v[1]), "nessun orario nei file pubblici");
  assert.equal(gg.length, 16, "26/12-10/1: il PDF conta 17 giorni perche' parte dal 25");
});
