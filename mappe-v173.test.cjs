/* v173 · le 9 nuove piantine (Hawa Mahal, City Palace di Udaipur, Albert Hall, Bangla Sahib, Mehrangarh, Amber, Forte di Agra, Itimad-ud-Daulah, Jaswant Thada): dati OSM ritagliati, senza 3D, senza altezze */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs");
const A_ = __dirname + "/"; globalThis.window = globalThis; const Mp = require(A_ + "mappa.js"); require(A_ + "mappe-dati.js"); require(A_ + "guida-dati.js"); require(A_ + "modelli3d-dati.js");
const D = globalThis.MAPPE, NUOVE = ["l-hawa", "l-udcity", "l-albert", "l-bangla", "l-mehran", "l-amber", "l-agrafort", "l-itimad", "l-jaswant"], co = {}; for (const tp of Object.values(globalThis.GUIDA)) for (const l of tp.luoghi) co[l.id] = l.coord;
test("v173 mappe: 19 in tutto, le 9 nuove valide senza errori ne' avvisi, ognuna sotto 25 KB, nessuna altezza inventata", () => {
  assert.equal(Object.keys(D).length, 19); const v = Mp.valida({ mappe: Object.values(D) }); assert.ok(v.ok && v.mappe === 19 && v.avvisi.length === 0, v.errori.concat(v.avvisi).join(" | "));
  for (const id of NUOVE) { const m = D[id]; assert.ok(m, id); assert.ok(JSON.stringify(m).length < 25 * 1024, id + ": peso"); assert.ok(m.strade.length >= 10 && m.edifici.length >= 5 && m.punti_di_vista.length >= 1, id); assert.ok(m.avvertenze.length >= 1 && m.avvertenze.length <= 4, id + ": dichiara i suoi limiti"); assert.ok(m.edifici.every(e => e.height === null), id + ": nessuna altezza in OSM"); assert.ok(!(globalThis.MODELLI3D && globalThis.MODELLI3D[id]), id + ": niente 3D"); }
});
test("v173 mappe: ogni nuova piantina e' a meno di 60 m dal luogo nella guida (il centro e' stato spostato sul contorno OSM e dichiarato), i punti di vista sono dentro il raggio", () => {
  for (const id of NUOVE) { const m = D[id]; assert.ok(Math.hypot(...Mp.loc(m.centro, co[id])) < 60, id + ": centro lontano dal luogo"); for (const p of m.punti_di_vista) assert.ok(Math.hypot(...Mp.loc(p.punto, m.centro)) <= m.raggio_m * 1.1, id + ": punto di vista fuori raggio"); }
  for (const id of ["l-albert", "l-bangla", "l-amber", "l-agrafort", "l-jaswant"]) assert.ok(D[id].avvertenze.some(x => /spostato/.test(x)), id + ": lo spostamento del centro e' dichiarato");
  for (const id of ["l-hawa", "l-mehran"]) assert.equal(D[id].edifici.filter(e => e.principale).length, 0, id + ": contorno non verificato per nome, quindi nessun principale");
  for (const id of ["l-udcity", "l-albert", "l-bangla", "l-amber", "l-agrafort", "l-itimad", "l-jaswant"]) assert.equal(D[id].edifici.filter(e => e.principale).length, 1, id + ": un contorno principale (trovato per nome)");
});
test("v173 mappe: il disegno funziona per tutte e 19 (senza 3D si usa la pianta) e nei file pubblici non c'e' niente di riservato", () => {
  const F = require(A_ + "fotoluce.js"); const DD = "2026-12-28";
  for (const id of Object.keys(D)) { const mp = Mp.prepara(D[id], null); assert.ok(mp && !mp.generica, id + ": prepara"); }
  const s = fs.readFileSync(A_ + "mappe-dati.js", "utf8"); assert.ok(!/Aaipal|Azhar|Ajay|GeTS|Stepwell|82338|96932|7\.500/.test(s));
  const sw = fs.readFileSync(A_ + "sw.js", "utf8"), files = JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]), kb = files.filter(f => f !== "./" && !/\.(jpe?g|png|glb|mp3)$/i.test(f)).reduce((s, f) => s + fs.statSync(A_ + f).size, 0) / 1048576; assert.ok(kb < 2.5, "il codice in cache resta sotto 2,5 MB: " + kb.toFixed(2));
});
