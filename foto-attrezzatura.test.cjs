const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
globalThis.Astro = require("/mnt/data/app/astro.js"); globalThis.Oggi = require("/mnt/data/app/oggi.js"); const X = require("/mnt/data/app/fotoattrezzatura.js"), src = n => fs.readFileSync("/mnt/data/app/" + n, "utf8");
test("v91 attrezzatura: i dati sono quelli dichiarati da Tommaso (Z7 II, 3 obiettivi, ND 2-2000, cavalletto)", () => {
  const a = X.ATTREZZATURA; assert.equal(a.corpo.nome, "Nikon Z7 II"); assert.deepEqual(a.obiettivi.map(o => o.nome), ["50 mm f/1.8", "26 mm f/2.8", "70-180 mm f/2.8"]);
  assert.equal(a.nd.fattoreMin, 2); assert.equal(a.nd.fattoreMax, 2000); assert.equal(a.cavalletto, true); assert.ok(a.corpo.verifica, "i dati della fotocamera sono da ricontrollare");
  assert.ok(Math.abs(a.corpo.sensoreMm / a.corpo.larghezzaPx * 1000 - a.corpo.passoMicron) < 0.02, "il passo del pixel torna con larghezza del sensore e pixel");
});
test("v91 stelle: NPF col 26 mm f/2.8 sulla Z7 II = (35 x 2,8 + 30 x 4,35) / 26 = 8,8 s; la regola del 500 darebbe 19 s (troppo)", () => {
  assert.ok(Math.abs(X.posaStelle(26, 2.8, 4.35) - 8.79) < 0.01); assert.ok(Math.abs(X.posa500(26) - 19.23) < 0.01);
  const t = X.stelleTabella(); assert.deepEqual(t.map(x => x.id), ["50", "26"]); assert.ok(Math.abs(t[1].npf - 8.79) < 0.01); assert.ok(t[0].npf < t[1].npf, "il 50 mm ha una posa piu' corta del 26 mm");
  assert.equal(X.posaStelle(0, 2.8), null); assert.equal(X.posaStelle(26, -1), null);
});
test("v91 ND: ND 2 = 1 stop, ND 2000 = circa 11 stop; il tempo si moltiplica; fuori da 2-2000 non inventa", () => {
  assert.equal(X.conND(1 / 125, 2), 2 / 125); assert.ok(Math.abs(X.conND(1 / 100, 2000) - 20) < 1e-9); assert.equal(X.stopND(2), 1); assert.ok(Math.abs(X.stopND(2000) - 10.97) < 0.01);
  assert.equal(X.conND(1, 1), null); assert.equal(X.conND(1, 3000), null); assert.equal(X.conND(0, 100), null);
});
test("v91 testi: i tempi si scrivono in modo leggibile; mano libera e Luna", () => {
  assert.equal(X.fmtPosa(0.0167), "1/60 s"); assert.equal(X.fmtPosa(8.79), "8,8 s"); assert.equal(X.fmtPosa(20), "20 s"); assert.equal(X.fmtPosa(125), "2 min 05 s"); assert.equal(X.fmtPosa(NaN), "");
  assert.equal(X.manoLibera(50), 1 / 100); assert.deepEqual(X.lunaEsposizione(100), { f: 11, tempoS: 0.01 }); assert.equal(X.lunaEsposizione(0), null);
  assert.ok(!/ricevut|prenota|IndiGo|Air India|Amex|Allianz|\u20ac/i.test(src("fotoattrezzatura.js")), "nessun dato privato");
});

const F2 = require("/mnt/data/app/fotoluce.js");
test("v91 consigli: dipendono da luna, luce, citta' e attrezzatura (26 mm = 8,8 s)", () => {
  const g28 = F2.giorno("2026-12-28"), c28 = F2.consigli(g28), k28 = c28.map(x => x.k);
  assert.ok(k28.includes("blu") && k28.includes("oro")); assert.ok(!k28.includes("nd"), "Delhi-Jaisalmer: niente acqua"); assert.ok(!k28.includes("luna"), "la Luna e' al 73%");
  const g7 = F2.giorno("2027-01-07"), c7 = F2.consigli(g7), st = c7.find(x => x.k === "stelle"); assert.ok(st, "7 gennaio: Luna nuova"); assert.ok(st.t.includes("Notte buona") && st.t.includes("Varanasi") && st.s.includes("8,8 s") && st.s.includes("26 mm"));
  assert.ok(c7.some(x => x.k === "nd" && x.s.includes("20 s") && x.t.includes("Gange")));
  const g2 = F2.giorno("2027-01-02"), cu = F2.consigli(g2); assert.ok(cu.some(x => x.k === "nd" && x.t.includes("Pichola")));
  const g26 = F2.giorno("2026-12-26"), c26 = F2.consigli(g26); assert.ok(c26.some(x => x.k === "luna" && x.s.includes("70-180") && x.s.includes("1/100")), "26/12: Luna al 90%");
  assert.ok(!c26.some(x => x.k === "stelle" && x.t.includes("Notte buona")), "26/12 non e' una notte da stelle");
  assert.deepEqual(F2.consigli(null), []);
  for (const g of F2.TUTTI()) for (const c of F2.consigli(g)) assert.ok(c.t && c.s && !/undefined|NaN|null/.test(c.t + c.s), g.data + " " + c.k);
});
