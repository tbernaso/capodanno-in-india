/* v162 · India Gate e Toorji: orientamenti dal file degli azimut; i riferimenti sono calcolati a parte (Python, rilevamento sferico) dai punti A e B del file */
const test = require("node:test"), assert = require("node:assert/strict"), A_ = __dirname + "/";
globalThis.window = globalThis; globalThis.Astro = require(A_ + "astro.js"); const O = require(A_ + "oggi.js"); globalThis.Oggi = O; require(A_ + "guida-dati.js"); require(A_ + "pratico-dati.js"); require(A_ + "posti-dati.js"); globalThis.Modello3D = require(A_ + "modello3d.js"); require(A_ + "modelli3d-dati.js");
const F = require(A_ + "fotoluce.js"), FA = F.FACCIATE, ang = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
test("v162 facciate: India Gate e Toorji (valori del file, coerenti con i punti A e B)", () => {
  assert.equal(Object.keys(FA).length, 22);
  assert.deepEqual(FA["l-indiagate"].facce, [["Ovest", 272.2], ["Est", 92.2]]); assert.equal(FA["l-indiagate"].m, "osm"); assert.ok(/non ha nome/.test(FA["l-indiagate"].base) && /affidabilità bassa/.test(FA["l-indiagate"].base), "il dubbio e' scritto");
  assert.deepEqual(FA["l-toorji"].facce, [["Sud", 180.9]]); assert.equal(FA["l-toorji"].m, "utente"); assert.ok(/confermata da te/.test(FA["l-toorji"].base) && !/da confermare/.test(FA["l-toorji"].base), "v169: l'assegnazione e' confermata");
  assert.ok(ang(FA["l-toorji"].facce[0][1], 180.911) <= 0.05, "Toorji: rilevamento A-B " + 180.911); assert.ok(ang(FA["l-indiagate"].facce[0][1], 271.592) <= 0.7 && ang(FA["l-indiagate"].facce[1][1], 91.591) <= 0.7, "India Gate: rilevamenti dai punti A-B arrotondati a 5 decimali (" + 271.592 + ", " + 91.591 + ")");
  assert.ok(Math.abs(FA["l-indiagate"].facce[0][1] - FA["l-indiagate"].facce[1][1]) === 180, "le due facce sono opposte");
  assert.equal(F.notaOrientamento(FA["l-toorji"]), "Orientamento misurato da te sulla mappa (±3°)"); assert.equal(F.notaOrientamento(FA["l-indiagate"]), "Orientamento misurato sul contorno dell'edificio in OpenStreetMap (±4°)");
});
test("v162 facciate: la luce sulle due facciate si calcola e non produce valori sporchi", () => {
  for (const [id, d] of [["l-indiagate", "2026-12-27"], ["l-toorji", "2026-12-31"]]) {
    const L = F.doveScattare(d).find(x => x.id === id); assert.ok(L, id + " e' in programma il " + d); const s = F.simulazione(id, d, 600); assert.ok(s && s.facce.length === FA[id].facce.length, id); assert.ok(s.facce.every(x => ["frontale", "trequarti", "radente", "ombra", "basso", "buio"].includes(x.stato)), id);
    const h = F.htmlDoveLista(d, Date.UTC(2027, 0, 2, 5, 0), F.doveScattare(d).map(y => "dv:" + y.id), false); assert.ok(!/undefined|NaN|\bnull\b/.test(h), id);
    assert.ok(Array.isArray(F.finestreFaccia(id, d, 0)), id + ": le fasce di luce sulla faccia principale si calcolano"); }
  const c = F.simulazione("l-indiagate", "2026-12-27", 1030), e = F.simulazione("l-indiagate", "2026-12-27", 480); assert.ok(c.facce[0].stato !== "ombra" && e.facce[0].stato === "ombra", "India Gate: la faccia Ovest e' in luce al pomeriggio e in ombra la mattina presto");
});
