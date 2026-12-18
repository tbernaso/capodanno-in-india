const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = require("/mnt/data/app/astro.js");
/* riferimento: PyEphem (libreria astronomica indipendente), senza rifrazione, ora locale dell'India. [citta', lat, lon, data, minuti, altezza Sole, direzione Sole, altezza Luna, direzione Luna] */
const RIF = [["Delhi", 28.6139, 77.209, "2026-12-29", 720, 37.864, 173.29, -11.828, 278.65], ["Jaisalmer", 26.9157, 70.9083, "2026-12-26", 390, -13.835, 109.46, 38.702, 276.25], ["Udaipur", 24.5854, 73.7125, "2027-01-02", 1065, 1.936, 243.65, -53.599, 267.73], ["Agra", 27.1767, 78.0081, "2027-01-06", 1260, -43.836, 264.11, -57.748, 261.2], ["Varanasi", 25.3176, 82.9739, "2027-01-08", 180, -49.911, 95.17, -51.859, 99.13]];
const dz = (a, b) => { const x = Math.abs(a - b) % 360; return x > 180 ? 360 - x : x; };
test("v105 momento: altezza e direzione di Sole e Luna coincidono con PyEphem (Sole entro 0,05 gradi, Luna entro 0,3)", () => {
  for (const [c, la, lo, d, m, sa, saz, lal, laz] of RIF) {
    const x = A.momento(la, lo, d, m); assert.ok(x, c);
    assert.ok(Math.abs(x.sole.alt - sa) < 0.05, `${c} ${d} Sole alt ${x.sole.alt.toFixed(3)} contro ${sa}`);
    if (sa > 0) assert.ok(dz(x.sole.az, saz) < 0.05, `${c} ${d} Sole az ${x.sole.az.toFixed(2)} contro ${saz}`);
    assert.ok(Math.abs(x.luna.alt - lal) < 0.3, `${c} ${d} Luna alt ${x.luna.alt.toFixed(3)} contro ${lal}`);
    if (lal > 0) assert.ok(dz(x.luna.az, laz) < 0.3, `${c} ${d} Luna az ${x.luna.az.toFixed(2)} contro ${laz}`);
  }
});
test("v105 momento: fasce di luce (giorno, dorata, blu, crepuscolo, notte), punti cardinali e luna sopra/sotto l'orizzonte", () => {
  assert.equal(A.fasciaLuce(40), "giorno"); assert.equal(A.fasciaLuce(6.1), "giorno"); assert.equal(A.fasciaLuce(6), "dorata"); assert.equal(A.fasciaLuce(0), "dorata"); assert.equal(A.fasciaLuce(-3.9), "dorata"); assert.equal(A.fasciaLuce(-4), "blu"); assert.equal(A.fasciaLuce(-7.9), "blu"); assert.equal(A.fasciaLuce(-8), "crepuscolo"); assert.equal(A.fasciaLuce(-17.9), "crepuscolo"); assert.equal(A.fasciaLuce(-18), "notte");
  assert.equal(A.puntoCardinale(0), "N"); assert.equal(A.puntoCardinale(90), "E"); assert.equal(A.puntoCardinale(180), "S"); assert.equal(A.puntoCardinale(270), "O"); assert.equal(A.puntoCardinale(359), "N"); assert.equal(A.puntoCardinale(112), "ESE"); assert.equal(A.puntoCardinale(-90), "O");
  const mezzogiorno = A.momento(28.6139, 77.209, "2026-12-29", 12 * 60), notte = A.momento(28.6139, 77.209, "2027-01-08", 3 * 60);
  assert.equal(mezzogiorno.luce, "giorno"); assert.equal(mezzogiorno.sole.punto, "S"); assert.equal(mezzogiorno.sole.sopra, true); assert.equal(notte.luce, "notte"); assert.equal(notte.sole.sopra, false);
  assert.equal(mezzogiorno.luna.sopra, false, "29/12 a mezzogiorno la Luna e' sotto l'orizzonte (ultimo quarto, tramonta alle 11:34)"); assert.equal(mezzogiorno.luceNome, "giorno pieno");
});
test("v105 momento: coerente con luce() (alba alle 07:13 di Delhi il 28/12 = Sole a circa -0,83 gradi) e con luna() (sorgere); dati non validi danno null senza errori", () => {
  const L = A.luce(28.6139, 77.209, "2026-12-28"), x = A.momento(28.6139, 77.209, "2026-12-28", Math.round(L.alba)); assert.ok(Math.abs(x.sole.alt + 0.833) < 0.35, "al minuto dell'alba il Sole e' al bordo: " + x.sole.alt.toFixed(3));
  const q = A.luna(28.6139, 77.209, "2026-12-28"), y = A.momento(28.6139, 77.209, "2026-12-28", Math.round(q.sorge)); assert.ok(Math.abs(y.luna.alt + 0.5667 + 0.2725 * 0.95) < 0.6 || Math.abs(y.luna.alt) < 1, "al sorgere la Luna e' sull'orizzonte: " + y.luna.alt.toFixed(3));
  for (const bad of [[NaN, 77, "2026-12-28", 60], [28, 77, "boh", 60], [28, 77, "2026-12-28", -1], [28, 77, "2026-12-28", 1440], [28, 77, "2026-12-28", NaN], [95, 77, "2026-12-28", 60], [28, 200, "2026-12-28", 60]]) assert.equal(A.momento(...bad), null, JSON.stringify(bad));
  assert.ok(!/ricevut|prenota|\u20ac|IndiGo|Air India|Amex|Allianz/i.test(fs.readFileSync("/mnt/data/app/astro.js", "utf8")), "dato privato in astro.js");
});
