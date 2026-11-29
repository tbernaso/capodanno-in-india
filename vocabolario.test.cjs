
const test = require("node:test"); const assert = require("node:assert/strict");
const V = require("/mnt/data/app/vocabolario-dati.js");
const DEV = /[\u0900-\u097F]/;
test("vocabolario: ogni voce ha categoria valida, italiano, devanagari e pronuncia", () => {
  const cats = new Set(V.CATEGORIE.map(c => c[0])); assert.equal(cats.size, V.CATEGORIE.length);
  assert.ok(V.VOCI.length >= 120, "voci: " + V.VOCI.length);
  for (const v of V.VOCI) {
    assert.ok(cats.has(v.cat), "categoria " + v.cat + " per " + v.it);
    for (const k of ["it", "hi", "pr"]) { assert.ok(v[k] && v[k] === v[k].trim() && !/\s{2,}/.test(v[k]), k + " pulito: " + JSON.stringify(v)); }
    assert.ok(DEV.test(v.hi), "devanagari: " + v.it); assert.ok(!DEV.test(v.pr), "pronuncia senza devanagari: " + v.it); assert.ok(!DEV.test(v.it), "italiano senza devanagari: " + v.it);
    assert.ok(/[a-z]/.test(v.pr), "pronuncia: " + v.it);
  }
  for (const c of cats) assert.ok(V.VOCI.filter(v => v.cat === c).length >= 8, "categoria troppo corta: " + c);
});
test("vocabolario: nessun doppione e nessuna frase sbagliata di categoria", () => {
  const k = V.VOCI.map(v => v.it); assert.equal(new Set(k).size, k.length, "italiano doppio: " + k.filter((x, i) => k.indexOf(x) !== i));
  const h = V.VOCI.map(v => v.hi); assert.equal(new Set(h).size, h.length, "devanagari doppio: " + h.filter((x, i) => h.indexOf(x) !== i));
  assert.equal(V.VOCI.filter(v => v.cat === "num")[1].hi, "१ · एक");
});
test("vocabolario: ricerca senza accenti, per italiano, pronuncia e devanagari", () => {
  const it = q => V.cerca(q, "tutte").map(i => V.VOCI[i].it);
  assert.ok(it("grazie").includes("Grazie")); assert.ok(it("GRAZIE").includes("Grazie")); assert.ok(it("  grazie  ").includes("Grazie"));
  assert.ok(it("perche").includes("Perché?")); assert.ok(it("perché").includes("Perché?")); assert.ok(it("lunedi").includes("Lunedì"));
  assert.ok(it("dhanyavad").includes("Grazie")); assert.ok(it("dhanyavàd").includes("Grazie"));
  assert.ok(it("धन्यवाद").includes("Grazie")); assert.ok(it("नमस्ते").includes("Ciao / arrivederci"));
  assert.ok(it("quanto costa").includes("Quanto costa?")); assert.ok(it("costa quanto").includes("Quanto costa?"));
  assert.deepEqual(it("zzzzqq"), []); assert.equal(V.cerca("", "tutte").length, V.VOCI.length); assert.equal(V.cerca("   ", "tutte").length, V.VOCI.length);
});
test("vocabolario: filtro per categoria", () => {
  for (const [c] of V.CATEGORIE) { const ids = V.cerca("", c); assert.ok(ids.length > 0 && ids.every(i => V.VOCI[i].cat === c)); }
  assert.ok(V.cerca("acqua", "cibo").length >= 2); assert.equal(V.cerca("acqua", "num").length, 0);
  assert.equal(V.CATEGORIE.reduce((s, [c]) => s + V.cerca("", c).length, 0), V.VOCI.length);
});

test("vocabolario: categoria frasi utili, subito dopo i saluti, con almeno 25 frasi", () => {
  assert.deepEqual(V.CATEGORIE.map(c => c[0]).slice(0, 2), ["sal", "fra"]); const f = V.VOCI.filter(v => v.cat === "fra"); assert.ok(f.length >= 25, "frasi: " + f.length);
  assert.deepEqual([...new Set(V.VOCI.map(v => v.cat))].slice(0, 2), ["sal", "fra"]); assert.equal(V.cerca("non capisco", "fra").length, 0);   // «Non capisco» e' gia' nei Saluti: nessun doppione
  assert.ok(V.cerca("tavolo", "fra").length === 1);
});
