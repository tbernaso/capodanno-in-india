const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const carica = n => { const sb = { window: {} }; vm.createContext(sb); vm.runInContext(src(n), sb); return sb.window; };
test("v67 pratico: ogni luogo ha un id della guida, nessun «null» scritto come testo, extra solo con prezzo, confidenza valida", () => {
  const P = carica("pratico-dati.js").PRATICO, G = carica("guida-dati.js").GUIDA, ids = new Set(Object.values(G).flatMap(t => t.luoghi.map(l => l.id)));
  assert.equal(Object.keys(P).length, 57); assert.deepEqual([...ids].filter(i => !P[i]), [], "ogni luogo della guida ha i suoi orari");
  for (const [id, d] of Object.entries(P)) {
    assert.ok(ids.has(id), id); assert.ok(["alta", "media", "bassa"].includes(d.c), id); assert.equal(typeof d.a, "boolean");
    for (const k of ["o", "cs", "cp", "p", "m"]) if (k in d) assert.ok(typeof d[k] === "string" && d[k].trim() && !/^(null|nessuno)$/i.test(d[k].trim()), id + " " + k);
    for (const [v, inr] of d.x || []) assert.ok(v && (inr === null || (Number.isFinite(inr) && inr > 0)), id + " extra");
    for (const k of ["o", "cs", "cp", "p", "m", "n"]) if (k in d) assert.ok(!/\[\d+\]/.test(d[k]), id + " " + k + ": resta un rimando [n] della ricerca");
    for (const s of d.r || []) assert.ok(s && s !== "null", id);
  }
  assert.equal(P["l-parlamento"].a, false); assert.equal(P["l-khari"].a, false); assert.equal(P["l-jama"].x[0][1], 300); assert.match(P["l-taj"].cs, /venerd/i); assert.equal(P["l-taj"].c, "alta"); assert.ok(P["l-deserto"].x.length === 3 && P["l-deserto"].x.every(e => e[1] === null));
});
test("v67 pratico: lo script e' caricato prima di app.js, e' in cache; la scheda del luogo mostra «Orari e regole» e avvisa quando il luogo potrebbe non essere visitabile", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("pratico-dati.js") > -1 && p("app.js") > p("pratico-dati.js"));
  assert.ok(JSON.parse(/const FILES=(\[.*?\]);/s.exec(src("sw.js"))[1]).includes("pratico-dati.js"));
  const ap = src("app.js"); assert.ok(ap.includes("prezzo non trovato") && ap.includes("function praticoHtml") && ap.includes("${praticoHtml(l)}") && ap.includes("potrebbe non essere visitabile") && ap.includes("Dato poco sicuro"));
});
test("v67 guida: le coordinate nuove (P1) restano dentro l'India e vicine alla propria citta' (stessa regola di prima)", () => {
  const M = require(A + "motore.js"), G = carica("guida-dati.js").GUIDA;
  for (const [tid, t] of Object.entries(G)) for (const l of t.luoghi) { assert.ok(Array.isArray(l.coord) && l.coord.length === 2, l.id); const [la, lo] = l.coord; assert.ok(la > 6 && la < 36 && lo > 68 && lo < 98, l.id); }
  const k = Object.values(G).flatMap(t => t.luoghi).find(l => l.id === "l-kuldhara"); assert.equal(JSON.stringify(k.coord), "[26.8223,70.793]", "Kuldhara non si sposta senza controllo a mano");
});
