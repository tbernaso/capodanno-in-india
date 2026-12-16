const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), car = n => { const sb = { window: {} }; vm.createContext(sb); vm.runInContext(src(n), sb); return sb.window; };
const P = car("pratico-dati.js").PRATICO, PI = car("piano-dati.js").PIANO;
test("v82 prezzi degli extra: 13 voci con prezzo (2 gia' presenti + 11 nuove, solo confidenza media/alta), l'unita' e' scritta nel testo, nessun prezzo senza voce", () => {
  const con = Object.entries(P).flatMap(([id, d]) => (d.x || []).filter(x => x[1] !== null).map(x => [id, ...x])); assert.equal(con.length, 13, con.map(c => c[0] + ":" + c[2]).join(" "));
  assert.equal(JSON.stringify(P["l-jsforte"].x.map(x => x[1])), "[250,50]"); assert.equal(JSON.stringify(P["l-ghat"].x[0]), JSON.stringify(["Barca privata, fino a 6 persone (a barca)", 3500])); assert.equal(P["l-sarnath"].x[1][1], 5);
  for (const [id, v, inr] of con) assert.ok(v.length > 8 && !/null/.test(v) && Number.isFinite(inr) && inr > 0, id);
  assert.ok(!P["l-mehran"].x.some(x => /Audioguida/.test(x[0])) && /audioguida/i.test(P["l-mehran"].n), "audioguida del Mehrangarh: compresa");
  assert.ok(P["l-citypalace"].x.every(x => x[1] === null) && P["l-udcity"].x.every(x => x[1] === null), "i prezzi a bassa confidenza non sono stati importati");
});
test("v82 Taj: la visita notturna non e' piu' tra gli extra e il testo dice che il 6/01 non e' una notte ammessa (pleniluni 24/12/2026 e 22/01/2027)", () => {
  const t = P["l-taj"]; assert.ok(!t.x.some(x => /nottur/i.test(x[0]))); assert.match(t.cp, /24\/12\/2026 e 22\/01\/2027/); assert.match(t.n, /6\/01\/2027 non è una di queste/); assert.ok(!/nottur/i.test(t.p)); assert.equal(t.c, "alta");
});
test("v82 «Da chiudere»: 12 punti; i primi 7 non cambiano posto; i nuovi (visto, modulo, orario del volo, bagaglio) senza numeri di volo ne' codici", () => {
  const k = PI.kit.find(x => x.id === "k-aperti"); assert.equal(k.voci.length, 12); assert.equal(k.valore, "12 punti"); assert.match(k.voci[6][0], /^07 · Assicurazione/);
  assert.equal(JSON.stringify(k.voci.slice(7).map(v => v[0].replace(/^\d+ · /, ""))), JSON.stringify(["Visto elettronico", "Modulo di arrivo", "Orario del volo Baku → Delhi", "Bagaglio in stiva all’andata", "Orario del rientro del 10/01"]));
  const nuovi = JSON.stringify(k.voci.slice(7)); assert.match(nuovi, /22\/12/); assert.match(nuovi, /indianvisaonline\.gov\.in/); assert.ok(!/\b(J2|6E|AI)\s?\d{3,4}\b/.test(nuovi), "numeri di volo nei file pubblici");
});
