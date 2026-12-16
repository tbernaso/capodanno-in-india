const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
globalThis.Motore = require("/mnt/data/app/motore.js"); require("/mnt/data/app/dati.js");
const M = globalThis.Motore, D = globalThis.Dati, R = require("/mnt/data/app/rapide.js"), A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const [T, G, Dv] = M.IDS, CAT = ["alloggio", "ristoranti", "street", "spesa", "voli", "treni", "taxi", "ingressi", "shopping", "salute", "sim", "mance", "commissioni", "tour", "altro"];
const NOW = Date.UTC(2026, 11, 28, 8, 0);

test("rapide: i tasti predefiniti sono validi, con importi di partenza in rupie e categorie esistenti", () => {
  assert.equal(R.PREDEFINITI.length, 6);
  assert.deepEqual(R.PREDEFINITI.map(t => [t.nome, t.inr]), [["Chai", 2000], ["Acqua", 2000], ["Mancia", 5000], ["Tuk-tuk", 15000], ["Ingresso", 50000], ["Street food", 15000]]);
  for (const t of R.PREDEFINITI) assert.equal(R.erroreTasto(t, CAT), "", t.nome);
  assert.equal(new Set(R.PREDEFINITI.map(t => t.id)).size, 6);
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
test("rapide: confronto con la media - conta solo oggi e solo le spese non fisse; testo chiaro", () => {
  const sp = (id, giorno, eur, cat = "street") => Object.assign(M.buildExpense({ id, currency: "EUR", amount: eur, category: cat, description: "x", payers: [{ person: T }], split: { mode: "equal", entries: M.IDS.map(person => ({ person })) } }), { when: Date.UTC(2026, 11, giorno, 6), tzMin: 330 });
  const voci = [sp("a", 28, 3000), sp("b", 28, 2000, "tour"), sp("c", 28, 1000, "voli"), sp("d", 27, 9000), Object.assign(sp("e", 28, 7000), { deleted: true })];
  assert.equal(R.speso(voci, "2026-12-28"), 3000, "tour, voli, eliminate e altri giorni non contano"); assert.equal(R.speso([], "2026-12-28"), 0); assert.equal(R.speso([{ kind: "settlement", amountEUR: 5, when: NOW, tzMin: 330 }], "2026-12-28"), 0);
  const c = R.confronto(voci, { oggi: "2026-12-28", media: 4500, base: "budget" }); assert.deepEqual([c.speso, c.sopra, c.base], [3000, false, "budget"]);
  assert.equal(R.confronto(voci, { oggi: "2026-12-28", media: 2000, base: "media" }).sopra, true); assert.equal(R.confronto(voci, { oggi: "2026-12-28", media: 3000, base: "media" }).sopra, false, "pari non e' sopra"); assert.equal(R.confronto(voci, { oggi: "2026-12-28", media: 0, base: "media" }).sopra, false);
  assert.match(R.testoConfronto(R.confronto(voci, { oggi: "2026-12-28", media: 2000, base: "media" })), /più della media di 20,00 € al giorno/); assert.match(R.testoConfronto(c), /budget 45,00 €/); assert.equal(R.testoConfronto(R.confronto([], { oggi: "2026-12-28", media: 4500, base: "budget" })), "");
});
test("rapide: il riferimento e' la media dei giorni passati; se e' zero (niente spese nei primi giorni) si usa il budget", () => {
  const voci = [Object.assign(M.buildExpense({ id: "q1", currency: "INR", amount: 500000, rate: 101.71, category: "street", description: "Q", payers: [{ person: G }], split: { mode: "equal", entries: M.IDS.map(person => ({ person })) } }), { when: NOW, tzMin: 330, deleted: false })], oggi = M.giornoChiave(NOW, 330);
  const st = M.statistiche(voci, { oggi, budget: 4500, tourTotale: 0 });
  assert.equal(st.base, "media"); assert.equal(st.mediaGiorno, 0, "caso reale: dopo 3 giorni senza spese la media e' 0");
  assert.deepEqual(R.riferimento(st), { media: 4500, base: "budget" }); const c = R.confronto(voci, Object.assign({ oggi }, R.riferimento(st)));
  assert.equal(c.speso, voci[0].amountEUR); assert.equal(c.riferimento, 4500); assert.equal(c.sopra, true); assert.match(R.testoConfronto(c), /più del budget di 45,00 €/);
  assert.deepEqual(R.riferimento({ base: "media", mediaGiorno: 3200, budget: 4500 }), { media: 3200, base: "media" }); assert.deepEqual(R.riferimento({ base: "budget", mediaGiorno: 4500, budget: 4500 }), { media: 4500, base: "budget" }); assert.deepEqual(R.riferimento(null), { media: 0, base: "budget" });
});

test("rapide: «preCompila» da' al modulo di spesa importo, descrizione e categoria del tasto (e nient'altro)", () => {
  assert.deepEqual(R.preCompila(R.PREDEFINITI[0]), { inr: 2000, descr: "Chai", cat: "street" }); assert.deepEqual(R.preCompila({ id: "r-x", nome: "Lassi", cat: "street", inr: 6000 }), { inr: 6000, descr: "Lassi", cat: "street" });
  for (const t of R.PREDEFINITI) { const p = R.preCompila(t); assert.deepEqual(Object.keys(p).sort(), ["cat", "descr", "inr"]); assert.ok(CAT.includes(p.cat) && p.inr >= 100 && p.descr); }
});
test("rapide: una spesa fatta partendo da un tasto e' una spesa normale (stessa costruzione del modulo) e si puo' cambiare l'importo con una «modifica»", async () => {
  await D.init(); const t = R.PREDEFINITI[3], p = R.preCompila(t);
  const mk = (id, inr) => M.buildExpense({ id, currency: "INR", amount: inr, rate: 101.71, category: p.cat, description: p.descr, payers: [{ person: G }], split: { mode: "equal", entries: M.IDS.map(person => ({ person })) } });
  await D.salva(Object.assign(mk("p1", p.inr), { when: NOW, tzMin: 330, pos: null, deleted: false }), "crea", G, "Nuova spesa", []);
  const v = D.voci().find(x => x.id === "p1"); assert.equal(v.amountOrig, 15000); assert.equal(v.description, "Tuk-tuk"); assert.equal(v.category, "taxi"); assert.equal(v.shares.length, 3); assert.equal(v.shares.reduce((a, x) => a + x.eur, 0), v.amountEUR);
  await D.salva(Object.assign(mk("p1", 20000), { when: NOW, tzMin: 330, pos: null, deleted: false }), "modifica", G, "m", []); assert.equal(D.voci().find(x => x.id === "p1").amountOrig, 20000); assert.equal(D.conti().filter(x => !x.deleted).length, 1);
  const nuovi = R.PREDEFINITI.map(x => x.id === "r-tuktuk" ? Object.assign({}, x, { inr: 20000 }) : x); await D.impostaK("rapide", nuovi, G, "Spese tipiche"); assert.equal(R.normalizza(D.imp("rapide"), CAT)[3].inr, 20000); assert.equal(D.log().at(-1).kind, "impostazione");
});
test("rapide: cablaggio - «Aggiungi spesa» apre prima la scelta; il modulo accetta una spesa precompilata e parte dal riepilogo; script dopo spese.js; in cache; l'ospite non vede niente", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("spese.js") > -1 && p("rapide.js") > p("spese.js") && p("diario.js") > p("rapide.js"));
  const sw = src("sw.js"); assert.ok(+/^const CODICE="india-v(\d+)"/.exec(sw)[1] >= 62); assert.ok(JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]).includes("rapide.js"));
  const sp = src("spese.js");
  assert.ok(sp.includes("function paginaSpesa(vecchio, pre) {") && sp.includes("pre ? inpVal(pre.inr) : \"\"") && sp.includes("pre ? pre.descr : \"\"") && sp.includes("pre ? pre.cat : \"ristoranti\""));
  assert.ok(sp.includes("el._ret = !nuovo || !!pre;") && sp.includes("el._p = nuovo && !pre ? 1 : 4;"), "precompilata: parte dal riepilogo e «Fatto» torna al riepilogo");
  assert.ok(sp.includes('case "nuova-spesa": if (window.Rapide && Rapide.scelta) Rapide.scelta(); else paginaSpesa(null); break;'), "senza rapide.js «Aggiungi spesa» funziona come prima");
  assert.ok(sp.includes("<div data-rapide hidden></div>") && sp.includes("Rapide.disegna(root)") && /window\.UIKit = \{ CATEGORIE, budget, tourTot, cambio, titoloVoce, catLabel,/.test(sp));
  const r = src("rapide.js"); assert.ok(r.includes("if (ospite()) return;") && r.includes('data-rp="zero"') && r.includes('data-rp="preset"') && r.includes("Da zero") && r.includes("D.impostaK(CH") && !r.includes('"crea"'), "la scelta non salva niente da sola");
  assert.ok(!/\$\{t\.nome\}|\$\{x\.nome\}/.test(r), "il nome del tasto passa sempre da esc()"); assert.match(src("app.css"), /\.ospite \.rp-av\{display:none\}/);
  assert.ok(!src("app.css").includes(".rp-bar") && !r.includes("rp-bar"), "la barra Salvata/Cambia/Annulla non c'e' piu'");
});
test("rapide: nel riepilogo di una spesa precompilata c'e' in cima «Cambia importo…» e tornando al passo 1 l'importo e' gia' selezionato (si scrive il nuovo senza cancellare)", () => {
  const sp = src("spese.js");
  assert.ok(sp.includes('${pre ? `<button type="button" class="btn s piu-b rp-cambia" data-az="vai" data-p="1">Cambia importo, descrizione o categoria</button>` : ""}'));
  assert.ok(sp.indexOf("rp-cambia") < sp.indexOf('<span class="ix">01</span>Riepilogo'), "il pulsante sta sopra il riepilogo");
  assert.ok(sp.includes('if (el._p === 1) { const i = $("[data-f=importo]", el); if (i) { i.focus(); i.select(); } }'));
});
