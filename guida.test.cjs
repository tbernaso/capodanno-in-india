
const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(fs.readFileSync("/mnt/data/app/piano-dati.js", "utf8"), sb); vm.runInContext(fs.readFileSync("/mnt/data/app/guida-dati.js", "utf8"), sb);
const P = JSON.parse(JSON.stringify(sb.window.PIANO)), G = JSON.parse(JSON.stringify(sb.window.GUIDA));
const giorni = new Set(P.tappe.flatMap(t => t.giorni.map(g => g.id))), tappe = new Set(P.tappe.map(t => t.id));
test("guida: ogni tappa citata esiste e ha la struttura completa", () => {
  for (const [id, g] of Object.entries(G)) {
    assert.ok(tappe.has(id), id); assert.ok(g.avviso.length > 20); assert.ok(g.inBreve.length >= 3 && g.inBreve.every(x => x.length === 2 && x[0] && x[1])); assert.ok(g.luoghi.length >= 5);
    for (const l of g.luoghi) {
      for (const k of ["id", "livello", "nome", "uno", "durata", "perche", "q"]) assert.ok(typeof l[k] === "string" && l[k].length > 1, `${l.id || "?"}: manca ${k}`);
      assert.ok(["top", "tempo"].includes(l.livello)); assert.ok(Array.isArray(l.sapere) && l.sapere.length >= 2 && l.sapere.every(s => s.length > 10), l.id);
      assert.ok(Array.isArray(l.giorni) && l.giorni.length >= 1 && l.giorni.every(([d, e]) => giorni.has(d) && e), `${l.id}: giorno non valido`);
    }
  }
});
test("guida: gli id sono unici e le schede 'da non perdere' ci sono", () => {
  const ids = Object.values(G).flatMap(g => g.luoghi.map(l => l.id)); assert.equal(new Set(ids).size, ids.length);
  for (const g of Object.values(G)) { assert.ok(g.luoghi.some(l => l.livello === "top")); assert.ok(g.luoghi.some(l => l.livello === "tempo")); }
});
test("guida: ogni luogo del programma (Vediamo) di Jaipur e Agra ha la sua scheda", () => {
  const nomi = G.jaipur.luoghi.map(l => l.nome.toLowerCase()), vedi = P.tappe.find(t => t.id === "jaipur").giorni.flatMap(g => g.vediamo.map(v => v.t.toLowerCase()));
  const manca = vedi.filter(v => !nomi.some(n => n.includes(v.split(" ")[0]) || v.includes(n.split(" ")[0]) || (v.includes("amber") && n.includes("amber")) || (v.includes("sheesh") && n.includes("amber")) || (v.includes("mercato") && n.includes("bazar"))));
  assert.deepEqual(manca, [], "luoghi del programma senza scheda: " + manca.join(", "));
});
test("guida: nessun prezzo e nessun orario scritto (cambiano e non li so verificare)", () => {
  const testo = JSON.stringify(G, (k, v) => k === "giorni" || k === "q" ? undefined : v);
  assert.ok(!/[€₹$]|rupie|\beuro\b|\bINR\b|\bRs\b/i.test(testo), "c'e' un prezzo");
  assert.ok(!/\b\d{1,2}[:.]\d{2}\b/.test(testo), "c'e' un orario"); assert.ok(!/\b(dalle|fino alle|alle)\s+\d{1,2}\b/i.test(testo), "c'e' un orario"); assert.ok(!/\+\s?\d{2}\s?\d|tel\.|telefono:/i.test(testo), "c'e' un numero di telefono");
});
test("guida: le cose da controllare sono segnate e il Taj chiuso il venerdi' e' coerente con le date del viaggio", () => {
  const taj = G.jaipur.luoghi.find(l => l.id === "l-taj"); assert.ok(taj.verifica.includes("chiusura")); assert.ok(taj.sapere.some(s => s.includes("venerdì")));
  const giorno = d => new Date(Date.UTC(2027, +d.slice(3, 5) - 1, +d.slice(0, 2))).getUTCDay();   // 0 domenica ... 5 venerdi'
  for (const d of taj.giorni.map(g => g[1].slice(0, 5))) assert.notEqual(giorno(d), 5, "il Taj e' chiuso il venerdi': " + d);
  assert.equal(giorno("05.01"), 2); assert.equal(giorno("06.01"), 3); assert.equal(giorno("03.01"), 0);
  const q = G.jaipur.luoghi.filter(l => l.verifica); assert.ok(q.length >= 8);
});
