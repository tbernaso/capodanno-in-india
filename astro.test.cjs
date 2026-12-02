const test = require("node:test"); const assert = require("node:assert/strict");
const A = require("/mnt/data/app/astro.js");
/* valori di riferimento: libreria astronomica indipendente (PyEphem, rifrazione standard), in minuti dalla mezzanotte, ora dell'India */
const RIF = [["Delhi", 28.6139, 77.209, "2026-12-27", 432.15, 1052.05], ["Jaisalmer", 26.9157, 70.9083, "2026-12-29", 454.35, 1082.25], ["Udaipur", 24.5854, 73.7125, "2027-01-02", 439.47, 1078.53], ["Agra", 27.1767, 78.0081, "2027-01-06", 428.55, 1058.77], ["Varanasi", 25.3176, 82.9739, "2027-01-08", 405.17, 1044.15], ["Delhi", 28.6139, 77.209, "2027-01-10", 435.17, 1061.98]];
test("astro: alba e tramonto delle tappe coincidono con una fonte indipendente (entro 1,5 minuti)", () => {
  for (const [c, la, lo, d, alba, tram] of RIF) {
    const s = A.sole(la, lo, d); assert.ok(s, c + " " + d);
    assert.ok(Math.abs(s.alba - alba) <= 1.5, `${c} ${d} alba ${A.fmt(s.alba)} contro ${A.fmt(alba)}`);
    assert.ok(Math.abs(s.tramonto - tram) <= 1.5, `${c} ${d} tramonto ${A.fmt(s.tramonto)} contro ${A.fmt(tram)}`);
  }
});
test("astro: ordine sensato (alba civile < alba < mezzogiorno < tramonto < buio) e giorno corto d'inverno", () => {
  const s = A.sole(27.1767, 78.0081, "2027-01-06");
  assert.ok(s.albaCivile < s.alba && s.alba < s.mezzogiorno && s.mezzogiorno < s.tramonto && s.tramonto < s.buio);
  const ore = (s.tramonto - s.alba) / 60; assert.ok(ore > 10 && ore < 11, "ore di luce: " + ore);
  assert.ok(s.alba > 6 * 60 + 30 && s.alba < 7 * 60 + 30, "alba di Agra: " + A.fmt(s.alba));
});
test("astro: il fuso cambia solo l'ora scritta, non il momento", () => {
  const ist = A.sole(28.6, 77.2, "2027-01-03", 330), utc = A.sole(28.6, 77.2, "2027-01-03", 0);
  assert.ok(Math.abs((ist.alba - utc.alba) - 330) < 0.001 && Math.abs((ist.tramonto - utc.tramonto) - 330) < 0.001);
});
test("astro: dati non validi -> null, mai un'eccezione; notte polare -> null", () => {
  for (const x of [["x", 1, "2027-01-01"], [NaN, 1, "2027-01-01"], [10, NaN, "2027-01-01"], [10, 10, "2027-02-30"], [10, 10, "2027-1-1"], [10, 10, ""], [95, 10, "2027-01-01"], [10, 200, "2027-01-01"]]) assert.equal(A.sole(...x), null, JSON.stringify(x));
  const p = A.sole(80, 10, "2027-06-21"); assert.equal(p.alba, null); assert.equal(p.tramonto, null);
  assert.equal(A.fmt(null), ""); assert.equal(A.fmt(NaN), ""); assert.equal(A.fmt(0), "00:00");
});
test("astro: fmt arrotonda al minuto e non sfora le 24 ore", () => {
  assert.equal(A.fmt(427.4), "07:07"); assert.equal(A.fmt(427.6), "07:08"); assert.equal(A.fmt(1439.7), "00:00"); assert.equal(A.fmt(61), "01:01");
});
