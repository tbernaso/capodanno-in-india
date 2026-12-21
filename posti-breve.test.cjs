/* v165 · righe «Momento» e «Costo» dei posti: brevi nella scheda, testo intero e fonte nel modale «Dettagli» (come gli orari) */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const A_ = __dirname + "/", sb = { window: {}, console }; sb.globalThis = sb; vm.createContext(sb); vm.runInContext(fs.readFileSync(A_ + "posti-dati.js", "utf8"), sb);
globalThis.window = globalThis; const P = require(A_ + "posti.js"), V = sb.window.POSTI.voci;
test("v165 momento: mai oltre 41 caratteri, senza fonte tra parentesi, e senza inventare parole", () => {
  assert.equal(V.length, 59);
  for (const v of V) { const m = P.momentoBreve(v.quando); assert.ok(m.breve.length <= 41, v.id + ": " + m.breve); if (m.breve) assert.ok(!/\(|Tripoto|Wanderlog|Zingbus|Culture Trip/.test(m.breve), v.id + ": fonte nella riga"); }
  assert.deepEqual(P.momentoBreve(null), { breve: "", dettagli: false });
  assert.deepEqual(P.momentoBreve("tramonto"), { breve: "tramonto", dettagli: false });
  assert.deepEqual(P.momentoBreve("tramonto (Zingbus, per i rooftop con vista sul forte in generale)"), { breve: "tramonto", dettagli: true });
  assert.equal(P.momentoBreve(V.find(v => v.id === "p-jaipur-006").quando).breve, "tramonto o prima serata");
});
test("v165 costo: «non so» da solo non si mostra; «gratuito» e «non confermato» si', il resto nel modale", () => {
  assert.deepEqual(P.costoBreve("non so"), { breve: "", dettagli: false }); assert.deepEqual(P.costoBreve(undefined), { breve: "", dettagli: false });
  assert.deepEqual(P.costoBreve("gratuito (Jaypee, 2026)"), { breve: "gratuito", dettagli: true });
  assert.equal(P.costoBreve(V.find(v => v.id === "p-jaipur-006").costo).breve, "non confermato");
  for (const v of V) assert.ok(P.costoBreve(v.costo).breve.length <= 41, v.id);
});
test("v165 scheda: la riga ha il bottone «Dettagli» col testo intero della fonte, e non lo ha se il testo e' gia' breve", () => {
  const ic = () => "", nomi = {}, h = id => P.schedaPosto(V.find(v => v.id === id), nomi, ic);
  const a = h("p-jaipur-006"); assert.ok(/Momento<\/dt><dd>tramonto o prima serata/.test(a)); assert.ok(a.includes("Momento · ") && a.includes("Wanderlog")); assert.ok(/Costo<\/dt><dd>non confermato/.test(a)); assert.ok(a.includes("200 INR"), "il costo intero e' nel modale");
  const b = h("p-jaisalmer-005"); assert.ok(/Momento<\/dt><dd>tramonto/.test(b));
  assert.ok(!/Costo<\/dt>/.test(h("p-jaisalmer-005")), "costo «non so»: nessuna riga");
});
