const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
globalThis.Motore = require("/mnt/data/app/motore.js"); require("/mnt/data/app/dati.js");
const M = globalThis.Motore, D = globalThis.Dati, R = require("/mnt/data/app/rapide.js"), A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const [T, G, Dv] = M.IDS, CAT = ["alloggio", "ristoranti", "street", "spesa", "voli", "treni", "taxi", "ingressi", "shopping", "salute", "sim", "mance", "commissioni", "tour", "altro"];
const NOW = Date.UTC(2026, 11, 28, 8, 0), base = (o = {}) => Object.assign({ id: "x1", me: G, rate: 101.71, now: NOW, tzMin: 330, pos: null }, o);

test("rapide: i tasti predefiniti sono validi, con importi di partenza in rupie e categorie esistenti", () => {
  assert.equal(R.PREDEFINITI.length, 6);
  assert.deepEqual(R.PREDEFINITI.map(t => [t.nome, t.inr]), [["Chai", 2000], ["Acqua", 2000], ["Mancia", 5000], ["Tuk-tuk", 15000], ["Ingresso", 50000], ["Street food", 15000]]);
  for (const t of R.PREDEFINITI) assert.equal(R.erroreTasto(t, CAT), "", t.nome);
  assert.equal(new Set(R.PREDEFINITI.map(t => t.id)).size, 6);
});
test("rapide: una spesa di un tocco e' in rupie, pagata da chi sei, divisa in parti uguali, con data e luogo", () => {
  const t = R.PREDEFINITI[0], s = R.costruisci(t, base({ pos: { lat: 26.9, lon: 70.9, acc: 20 } }));
  assert.equal(s.kind, "expense"); assert.equal(s.currency, "INR"); assert.equal(s.amountOrig, 2000); assert.equal(s.category, "street"); assert.equal(s.description, "Chai");
  assert.deepEqual(s.payers.map(p => [p.person, p.orig]), [[G, 2000]]); assert.deepEqual(s.shares.map(x => x.person).sort(), [...M.IDS].sort());
  assert.equal(s.shares.reduce((a, x) => a + x.orig, 0), 2000); assert.equal(s.shares.reduce((a, x) => a + x.eur, 0), s.amountEUR); assert.equal(s.amountEUR, 20); // 20 rupie = 0,20 € al cambio 101,71
  assert.equal(s.when, NOW); assert.equal(s.tzMin, 330); assert.equal(s.deleted, false); assert.deepEqual(s.pos, { lat: 26.9, lon: 70.9, acc: 20 }); assert.equal(R.costruisci(t, base()).pos, null);
  assert.equal(s.rate, 101.71);
});
test("rapide: i centesimi non si perdono (3 persone, importi che non si dividono)", () => {
  for (const inr of [100, 1001, 5555, 99999, 9999900]) { const s = R.costruisci({ id: "r-a", nome: "A", cat: "altro", inr }, base()); assert.equal(s.shares.reduce((a, x) => a + x.orig, 0), inr); assert.equal(s.shares.reduce((a, x) => a + x.eur, 0), s.amountEUR); }
});
test("rapide: tasti nuovi e non validi (nome, importo, categoria, id, limiti)", () => {
  const ok = { id: "r-x1", nome: "Lassi", cat: "street", inr: 6000 }; assert.equal(R.erroreTasto(ok, CAT), "");
  for (const [mod, re] of [[{ nome: "  " }, /nome/], [{ nome: "x".repeat(19) }, /lungo/], [{ id: "chai" }, /identificativo/], [{ id: "R-X" }, /identificativo/], [{ inr: 99 }, /importo/i], [{ inr: 9999901 }, /importo/i], [{ inr: 12.5 }, /importo/i], [{ inr: "20" }, /importo/i], [{ cat: "boh" }, /Categoria/]]) assert.match(R.erroreTasto(Object.assign({}, ok, mod), CAT), re, JSON.stringify(mod));
  assert.notEqual(R.erroreTasto(null, CAT), ""); assert.notEqual(R.erroreTasto("x", CAT), "");
});
test("rapide: normalizza accetta solo tasti buoni, toglie i doppioni, si ferma a 8, e senza impostazione usa i predefiniti", () => {
  assert.deepEqual(R.normalizza(undefined, CAT), R.PREDEFINITI); assert.deepEqual(R.normalizza(null, CAT), R.PREDEFINITI); assert.deepEqual(R.normalizza("x", CAT), R.PREDEFINITI); assert.deepEqual(R.normalizza([], CAT), R.PREDEFINITI);
  assert.deepEqual(R.normalizza([{ id: "r-z", nome: "x", cat: "boh", inr: 100 }], CAT), R.PREDEFINITI, "se non resta niente di buono, predefiniti");
  const mix = [{ id: "r-a", nome: " Lassi ", cat: "street", inr: 6000, extra: 1 }, { id: "r-a", nome: "Doppio", cat: "street", inr: 100 }, { id: "r-b", nome: "", cat: "street", inr: 100 }, { id: "r-c", nome: "Bus", cat: "treni", inr: 4000 }];
  assert.deepEqual(R.normalizza(mix, CAT), [{ id: "r-a", nome: "Lassi", cat: "street", inr: 6000 }, { id: "r-c", nome: "Bus", cat: "treni", inr: 4000 }]);
  const nove = Array.from({ length: 12 }, (_, i) => ({ id: "r-t" + i, nome: "T" + i, cat: "altro", inr: 1000 + i })); assert.equal(R.normalizza(nove, CAT).length, 8);
  const orig = R.PREDEFINITI[0].inr; R.normalizza(undefined, CAT)[0].inr = 1; assert.equal(R.PREDEFINITI[0].inr, orig, "i predefiniti non si sporcano");
});
test("rapide: «Cambia» tiene data, luogo, cambio, descrizione e categoria; ricalcola i conti; puo' passare a «solo chi ha pagato»", () => {
  const v = R.costruisci(R.PREDEFINITI[3], base({ id: "v1", pos: { lat: 1, lon: 2, acc: 5 } })), n = R.modifica(v, { inr: 35000, solo: false, me: Dv, rate: 150 });
  assert.equal(n.id, "v1"); assert.equal(n.amountOrig, 35000); assert.equal(n.when, NOW); assert.equal(n.tzMin, 330); assert.deepEqual(n.pos, v.pos); assert.equal(n.rate, 101.71, "il cambio della spesa resta quello di allora"); assert.equal(n.description, "Tuk-tuk"); assert.equal(n.category, "taxi");
  assert.deepEqual(n.payers.map(p => p.person), [G], "paga ancora chi aveva pagato"); assert.equal(n.shares.length, 3); assert.equal(n.shares.reduce((a, x) => a + x.eur, 0), n.amountEUR);
  const solo = R.modifica(v, { inr: 15000, solo: true, me: Dv, rate: 101.71 }); assert.equal(solo.shares.length, 1); assert.equal(solo.shares[0].person, G); assert.ok(R.eSolo(solo) && !R.eSolo(v));
  assert.ok(M.descriviModifica(v, n, x => x).length >= 1, "la cronologia vede la modifica");
});
test("rapide: confronto con la media - conta solo oggi e solo le spese non fisse; testo chiaro", () => {
  const sp = (id, giorno, eur, cat = "street") => M.buildExpense({ id, currency: "EUR", amount: eur, category: cat, description: "x", payers: [{ person: T }], split: { mode: "equal", entries: M.IDS.map(person => ({ person })) } }) && Object.assign(M.buildExpense({ id, currency: "EUR", amount: eur, category: cat, description: "x", payers: [{ person: T }], split: { mode: "equal", entries: M.IDS.map(person => ({ person })) } }), { when: Date.UTC(2026, 11, giorno, 6), tzMin: 330 });
  const voci = [sp("a", 28, 3000), sp("b", 28, 2000, "tour"), sp("c", 28, 1000, "voli"), sp("d", 27, 9000), Object.assign(sp("e", 28, 7000), { deleted: true })];
  assert.equal(R.speso(voci, "2026-12-28"), 3000, "tour, voli, eliminate e altri giorni non contano"); assert.equal(R.speso([], "2026-12-28"), 0); assert.equal(R.speso([{ kind: "settlement", amountEUR: 5, when: NOW, tzMin: 330 }], "2026-12-28"), 0);
  const c = R.confronto(voci, { oggi: "2026-12-28", media: 4500, base: "budget" }); assert.deepEqual([c.speso, c.sopra, c.base], [3000, false, "budget"]);
  assert.equal(R.confronto(voci, { oggi: "2026-12-28", media: 2000, base: "media" }).sopra, true); assert.equal(R.confronto(voci, { oggi: "2026-12-28", media: 3000, base: "media" }).sopra, false, "pari non e' sopra"); assert.equal(R.confronto(voci, { oggi: "2026-12-28", media: 0, base: "media" }).sopra, false);
  assert.match(R.testoConfronto(R.confronto(voci, { oggi: "2026-12-28", media: 2000, base: "media" })), /più della media di 20,00 € al giorno/); assert.match(R.testoConfronto(c), /budget 45,00 €/); assert.equal(R.testoConfronto(R.confronto([], { oggi: "2026-12-28", media: 4500, base: "budget" })), "");
});
test("rapide: il riferimento e' la media dei giorni passati; se e' zero (niente spese nei primi giorni) si usa il budget", () => {
  const voci = [R.costruisci({ id: "r-q", nome: "Q", cat: "street", inr: 500000 }, base({ id: "q1" }))], oggi = M.giornoChiave(NOW, 330);
  const st = M.statistiche(voci, { oggi, budget: 4500, tourTotale: 0 });
  assert.equal(st.base, "media"); assert.equal(st.mediaGiorno, 0, "caso reale: dopo 3 giorni senza spese la media e' 0");
  assert.deepEqual(R.riferimento(st), { media: 4500, base: "budget" }); const c = R.confronto(voci, Object.assign({ oggi }, R.riferimento(st)));
  assert.equal(c.speso, voci[0].amountEUR); assert.equal(c.riferimento, 4500); assert.equal(c.sopra, true); assert.match(R.testoConfronto(c), /più del budget di 45,00 €/);
  assert.deepEqual(R.riferimento({ base: "media", mediaGiorno: 3200, budget: 4500 }), { media: 3200, base: "media" }); assert.deepEqual(R.riferimento({ base: "budget", mediaGiorno: 4500, budget: 4500 }), { media: 4500, base: "budget" }); assert.deepEqual(R.riferimento(null), { media: 0, base: "budget" });
});
test("rapide: flusso completo sull'archivio - tocco, annulla, cambia, tasti sincronizzati come impostazione", async () => {
  await D.init(); const t = R.PREDEFINITI[0];
  const s = R.costruisci(t, base({ id: "u1" })); await D.salva(s, "crea", G, "Nuova spesa", []);
  assert.equal(D.conti().filter(v => !v.deleted).length, 1); assert.equal(M.computeBalances(D.voci())[G] > 0, true, "chi ha pagato e' in credito");
  const att = D.voci().find(x => x.id === "u1"); await D.salva(Object.assign({}, att, { deleted: true }), "elimina", G, "x", []);
  assert.deepEqual(Object.values(M.computeBalances(D.voci())), [0, 0, 0], "annullata: i conti tornano a zero");
  const n = R.modifica(D.voci().find(x => x.id === "u1"), { inr: 3500, solo: false, me: G, rate: 101.71 }); await D.salva(n, "modifica", G, "m", M.descriviModifica(D.voci().find(x => x.id === "u1"), n));
  assert.equal(D.voci().find(x => x.id === "u1").amountOrig, 3500);
  const nuovi = R.PREDEFINITI.map(x => x.id === "r-chai" ? Object.assign({}, x, { inr: 3000 }) : x); await D.impostaK("rapide", nuovi, G, "Tasti rapidi");
  assert.equal(R.normalizza(D.imp("rapide"), CAT)[0].inr, 3000); assert.equal(D.impInfo("rapide").by, G); assert.equal(D.log().at(-1).kind, "impostazione");
  const att2 = D.voci().find(x => x.id === "u1"); await D.salva(Object.assign({}, att2, { deleted: false }), "ripristina", G, "r", []);
  assert.equal(D.conti().filter(v => !v.deleted).length, 1);
});
test("rapide: cablaggio - script dopo spese.js, in cache, versione 58, UIKit espone cio' che serve, nessun comando d'ospite", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("spese.js") > -1 && p("rapide.js") > p("spese.js") && p("diario.js") > p("rapide.js"));
  const sw = src("sw.js"); assert.ok(+/^const CODICE="india-v(\d+)"/.exec(sw)[1] >= 58, "versione dal 58 in poi"); assert.ok(JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]).includes("rapide.js"));
  const sp = src("spese.js"); assert.ok(sp.includes("<div data-rapide></div>") && sp.includes("Rapide.disegna(root)") && /window\.UIKit = \{ CATEGORIE, budget, tourTot, cambio, titoloVoce, catLabel,/.test(sp));
  assert.match(src("app.css"), /\.ospite \.rp,\.ospite \.rp-bar\{display:none\}/);
  const r = src("rapide.js"); assert.ok(r.includes("if (ospite() || !D.pronto)") && r.includes('"crea"') && r.includes('"modifica"') && r.includes('"elimina"') && r.includes("D.impostaK(CH"));
  assert.ok(!/\bdata\.push|innerHTML = .*\$\{t\.nome\}/.test(r), "il nome del tasto passa sempre da esc()");
});
