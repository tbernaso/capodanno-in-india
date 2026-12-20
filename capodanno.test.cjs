const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const sb = { window: {}, console }; sb.globalThis = sb; vm.createContext(sb);
for (const f of ["piano-dati.js", "pratico-dati.js", "guida-dati.js"]) vm.runInContext(src(f), sb);
const M = require(A + "motore.js"); sb.window.Motore = M; globalThis.Motore = M; globalThis.Oggi = require(A + "oggi.js");
globalThis.PIANO = sb.window.PIANO; globalThis.GUIDA = sb.window.GUIDA; globalThis.PRATICO = sb.window.PRATICO;
const U = require(A + "oggi-ui.js"), P = sb.window.PIANO;
const sql = fs.readFileSync("/mnt/data/supabase-prenotazioni.sql", "utf8"), riga = JSON.parse(/\$j\$(\{.*\})\$j\$/s.exec(sql)[1]), ris = { "k-prenotazioni": riga };
globalThis.Sync = { riservato: () => ris, ospite: () => false };

test("v81 capodanno: lo script SQL e' valido (riga k-prenotazioni, cena del 31/12 da confermare, menu), rilanciabile", () => {
  assert.equal(riga.id, "k-prenotazioni"); assert.equal(riga.voci.length, 2); assert.match(sql, /on conflict \(id\) do update/);
  const [cena, menu] = riga.voci; assert.match(cena[0], /31\/12/); assert.equal(cena[2].k, undefined); assert.equal(cena[2].t, "Confermata e pagata"); assert.ok(M.ICONE_KIT.includes(cena[2].i));
  assert.match(cena[1], /7\.500 INR/); assert.match(cena[1], /confermata e già pagata/); assert.match(menu[1], /Antipasti/); assert.ok(!/31\/12/.test(menu[0]), "il menu non va in «Oggi»");
});
test("v81 capodanno: «Oggi» mostra la cena solo il 31/12, senza avviso «da confermare» e con 3 righe + «Tutti i dettagli»", () => {
  assert.equal(U.prenotazioniDi(ris, "2026-12-31").length, 1); assert.equal(U.prenotazioniDi(ris, "2026-12-30").length, 0); assert.equal(U.prenotazioniDi(ris, "2027-01-01").length, 0); assert.equal(U.prenotazioniDi({}, "2026-12-31").length, 0);
  const m = U.modello(Date.UTC(2026, 11, 31, 8, 0), ris, () => undefined); assert.equal(m.id, "day-3112"); assert.equal(m.prenotazioni.length, 1); assert.equal(m.prenotazioni[0].tipo, "Cena di Capodanno"); assert.equal(m.prenotazioni[0].luogo, "Jodhpur");
  assert.equal(U.modello(Date.UTC(2026, 11, 30, 8, 0), ris, () => undefined).prenotazioni.length, 0);
  const h = U.html(Date.UTC(2026, 11, 31, 8, 0)); assert.ok(h.includes("Stasera · Cena di Capodanno") && !h.includes("Orario e dettagli da confermare") && h.includes("Tutti i dettagli") && h.includes("#i-tazza"));
  assert.ok(h.indexOf("Oggi in programma") < h.indexOf("Stasera ·"), "dopo il programma del giorno"); assert.ok(!U.html(Date.UTC(2026, 11, 30, 8, 0)).includes("Stasera ·"));
});
test("v81 capodanno: il kit ha la sezione «Prenotazioni» (icona tazza); «Da chiudere» resta di 7 voci con la stessa chiave della spunta; la scheda del 31/12 non dice piu' «da organizzare»", () => {
  const k = P.kit.find(x => x.id === "k-prenotazioni"); assert.ok(k && !k.pubblico); assert.equal(P.kitIcone["k-prenotazioni"], "tazza"); assert.equal(P.kit.length, 11);
  const ch = P.kit.find(x => x.id === "k-aperti"); assert.equal(ch.voci.length, 10); assert.equal(ch.voci[2][0], "03 · Capodanno"); assert.match(ch.voci[2][1], /confermata e pagata/); assert.equal(M.chiaveChiuso(ch.voci[2][0]), M.chiaveChiuso("03 · Capodanno"));
  const g = P.tappe.flatMap(t => t.giorni).find(x => x.id === "day-3112"); assert.equal(g.dadecidere.tag, "Cena confermata"); assert.ok(g.chips.includes("Cena di Capodanno")); assert.ok(!JSON.stringify(g).includes("da organizzare"));
});
test("v81 capodanno: nome del ristorante, prezzo e referente NON stanno nei file pubblici dell'app (solo in Supabase)", () => {
  for (const f of fs.readdirSync(A).filter(x => /\.(js|html|css)$/.test(x) && x !== "visore3d.js")) { const t = src(f); for (const p of ["Stepwell", "7.500", "7500", "Hitesh", "RAAS", "Makrana"]) assert.ok((f === "posti-dati.js" && (p === "Stepwell" || p === "Makrana")) || (p === "7500" ? !/(?<![\d.])7500(?![\d])/.test(t) : !t.includes(p)), f + ": " + p); }   // v155: «7500» conta solo come numero a se' (nelle coordinate e' un pezzo di 78.037500)
});
