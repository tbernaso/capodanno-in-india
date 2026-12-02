
const test = require("node:test"); const assert = require("node:assert/strict");
const M = require("/mnt/data/app/motore.js");
const { allocate, buildExpense, buildSettlement, computeBalances, minimalTransfers, inrToEurCents, statistiche, IDS } = M;
const [T, G, D] = IDS; const sum = a => a.reduce((x, y) => x + y, 0); const eq = ps => ps.map(person => ({ person })); const code = c => e => e.code === c;
test("10 EUR in 3", () => { const r = allocate(1000, [1, 1, 1]); assert.equal(sum(r), 1000); assert.deepEqual([...r].sort(), [333, 333, 334]); });
test("pagata da uno, parti uguali", () => { const e = buildExpense({ id: "a", currency: "EUR", amount: 9000, payers: [{ person: G }], split: { mode: "equal", entries: eq(IDS) } }); assert.deepEqual(computeBalances([e]), { [T]: -3000, [G]: 6000, [D]: -3000 }); });
test("90 EUR, pagano Giuditta 60 + Tommaso 30", () => { const e = buildExpense({ id: "b", currency: "EUR", amount: 9000, payers: [{ person: G, amount: 6000 }, { person: T, amount: 3000 }], split: { mode: "equal", entries: eq(IDS) } }); assert.deepEqual(computeBalances([e]), { [T]: 0, [G]: 3000, [D]: -3000 }); });
test("solo due persone", () => { const e = buildExpense({ id: "c", currency: "EUR", amount: 1001, payers: [{ person: T }], split: { mode: "equal", entries: eq([T, D]) } }); assert.equal(sum(e.shares.map(s => s.eur)), 1001); assert.equal(computeBalances([e])[G], 0); });
test("percentuali", () => {
  const e = buildExpense({ id: "d", currency: "EUR", amount: 10000, payers: [{ person: T }], split: { mode: "percent", entries: [{ person: T, value: 5000 }, { person: G, value: 3000 }, { person: D, value: 2000 }] } });
  assert.deepEqual(e.shares.map(s => s.eur), [5000, 3000, 2000]);
  assert.throws(() => buildExpense({ id: "d2", currency: "EUR", amount: 10000, payers: [{ person: T }], split: { mode: "percent", entries: [{ person: T, value: 5000 }, { person: G, value: 3000 }] } }), code("PERCENT_SUM"));
});
test("quote 2/1/1", () => { const e = buildExpense({ id: "e", currency: "EUR", amount: 10000, payers: [{ person: D }], split: { mode: "shares", entries: [{ person: T, value: 2 }, { person: G, value: 1 }, { person: D, value: 1 }] } }); assert.deepEqual(e.shares.map(s => s.eur), [5000, 2500, 2500]); });
test("importi precisi sbagliati", () => { assert.throws(() => buildExpense({ id: "f", currency: "EUR", amount: 5000, payers: [{ person: T }], split: { mode: "exact", entries: [{ person: T, value: 2000 }, { person: G, value: 2000 }] } }), e => e.code === "EXACT_SUM" && /Mancano 10,00 €/.test(e.message)); });
test("pagato diverso dal totale", () => { assert.throws(() => buildExpense({ id: "g", currency: "EUR", amount: 5000, payers: [{ person: T, amount: 2000 }, { person: G, amount: 2000 }], split: { mode: "equal", entries: eq(IDS) } }), e => e.code === "PAID_MISMATCH" && /Mancano 10,00 €/.test(e.message)); });
test("rupie a cambio", () => { assert.equal(inrToEurCents(150000, 98.5), 1523); const e = buildExpense({ id: "h", currency: "INR", amount: 150000, rate: 98.5, payers: [{ person: T }], split: { mode: "equal", entries: eq(IDS) } }); assert.equal(e.amountOrig, 150000); assert.equal(e.amountEUR, 1523); assert.equal(sum(e.shares.map(s => s.eur)), 1523); });
test("rupie con cambio reale", () => { const e = buildExpense({ id: "i", currency: "INR", amount: 150000, amountEURoverride: 1640, payers: [{ person: G }], split: { mode: "equal", entries: eq(IDS) } }); assert.equal(e.amountEUR, 1640); assert.ok(Math.abs(e.rate - 91.4634) < 0.001); assert.equal(e.rateOverride, true); });
test("rupie con importi precisi", () => { const e = buildExpense({ id: "j", currency: "INR", amount: 100000, rate: 98.5, payers: [{ person: D }], split: { mode: "exact", entries: [{ person: T, value: 33333 }, { person: G, value: 33333 }, { person: D, value: 33334 }] } }); assert.equal(sum(e.shares.map(s => s.eur)), e.amountEUR); });
test("rimborsi e pagamenti minimi", () => {
  const e = buildExpense({ id: "k", currency: "EUR", amount: 9000, payers: [{ person: G }], split: { mode: "equal", entries: eq(IDS) } });
  assert.deepEqual(minimalTransfers(computeBalances([e])), [{ from: D, to: G, amountEUR: 3000 }, { from: T, to: G, amountEUR: 3000 }]);
  const s1 = buildSettlement({ id: "s1", from: T, to: G, currency: "EUR", amount: 3000 }), s2 = buildSettlement({ id: "s2", from: D, to: G, currency: "EUR", amount: 3000 });
  assert.deepEqual(computeBalances([e, s1, s2]), { [T]: 0, [G]: 0, [D]: 0 });
});
test("rimborso in rupie e persone uguali", () => { const s = buildSettlement({ id: "s3", from: T, to: D, currency: "INR", amount: 500000, rate: 100 }); assert.equal(s.amountEUR, 5000); assert.throws(() => buildSettlement({ id: "s4", from: T, to: T, currency: "EUR", amount: 100 }), code("SAME_PERSON")); });
test("spesa eliminata non conta", () => { const e = buildExpense({ id: "l", currency: "EUR", amount: 9000, payers: [{ person: G }], split: { mode: "equal", entries: eq(IDS) } }); e.deleted = true; assert.deepEqual(computeBalances([e]), { [T]: 0, [G]: 0, [D]: 0 }); });
test("equità dei centesimi", () => { const got = { [T]: 0, [G]: 0, [D]: 0 }; for (let i = 0; i < 300; i++) { const e = buildExpense({ id: "x" + i, currency: "EUR", amount: 1000, payers: [{ person: T }], split: { mode: "equal", entries: eq(IDS) } }); for (const s of e.shares) if (s.eur === 334) got[s.person]++; } for (const p of IDS) assert.ok(got[p] > 60, p + " " + got[p]); });
test("fuzz 5000 spese", () => {
  let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296; const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const voci = [];
  for (let i = 0; i < 5000; i++) {
    const cur = rnd() < .5 ? "EUR" : "INR", amount = ri(1, cur === "EUR" ? 500000 : 5000000), nPay = ri(1, 3); const payers = IDS.slice(0, nPay).map(p => ({ person: p }));
    if (nPay > 1) { const w = allocate(amount, payers.map(() => ri(1, 100))); if (w.some(x => x <= 0)) continue; payers.forEach((p, k) => p.amount = w[k]); }
    const parts = IDS.filter(() => rnd() < .7); if (!parts.length) parts.push(T);
    const mode = ["equal", "shares", "percent", "exact"][ri(0, 3)]; let entries;
    if (mode === "equal") entries = eq(parts); else if (mode === "shares") entries = parts.map(person => ({ person, value: ri(1, 5) }));
    else if (mode === "percent") { const w = allocate(10000, parts.map(() => ri(1, 100))); entries = parts.map((person, k) => ({ person, value: w[k] })); }
    else { const w = allocate(amount, parts.map(() => ri(1, 100))); entries = parts.map((person, k) => ({ person, value: w[k] })); }
    const e = buildExpense({ id: "f" + i, currency: cur, amount, rate: cur === "INR" ? 90 + rnd() * 15 : undefined, payers, split: { mode, entries } });
    assert.equal(sum(e.payers.map(p => p.eur)), e.amountEUR); assert.equal(sum(e.shares.map(s => s.eur)), e.amountEUR); voci.push(e);
  }
  const bal = computeBalances(voci); assert.equal(sum(Object.values(bal)), 0); const tr = minimalTransfers(bal); assert.ok(tr.length <= 2);
  const after = computeBalances([...voci, ...tr.map((t, i) => buildSettlement({ id: "r" + i, from: t.from, to: t.to, currency: "EUR", amount: t.amountEUR }))]); assert.deepEqual(Object.values(after), [0, 0, 0]);
});
test("lettura importi", () => {
  assert.equal(M.parseImporto("12,50"), 1250); assert.equal(M.parseImporto("12.5"), 1250); assert.equal(M.parseImporto(" 7 "), 700); assert.equal(M.parseImporto("0,05"), 5);
  for (const bad of ["", "abc", "12,555", "-3", "1,2,3", "12 €x", "1.500,00"]) assert.equal(M.parseImporto(bad), null, bad);
  assert.equal(M.parseTasso("98,5"), 98.5); assert.equal(M.parseTasso("0"), null); assert.equal(M.importoInput(1250), "12,50");
});
test("formato importi", () => { assert.equal(M.fmtEUR(123456), "1.234,56 €"); assert.equal(M.fmtEUR(-5), "−0,05 €"); assert.equal(M.fmtINR(150000), "1.500 ₹"); assert.equal(M.fmtINR(150050), "1.500,50 ₹"); assert.equal(M.fmtSegno(3000), "+30,00 €"); assert.equal(M.fmtSegno(0), "0,00 €"); assert.equal(M.fmtPerc(3333), "33,33%"); assert.equal(M.fmtPerc(5000), "50%"); });
test("orari e fusi", () => {
  const ms = Date.UTC(2026, 11, 31, 20, 30);
  assert.equal(M.giornoChiave(ms, 60), "2026-12-31"); assert.equal(M.giornoChiave(ms, 330), "2027-01-01"); assert.equal(M.fmtOra(ms, 330), "02:00");
  assert.equal(M.fmtFuso(330), "UTC+5:30"); assert.equal(M.fmtFuso(60), "UTC+1"); assert.equal(M.wallToMs("2027-01-01T02:00", 330), ms); assert.equal(M.msToWall(ms, 330), "2027-01-01T02:00"); assert.equal(M.giorniTra("2026-12-25", "2027-01-10"), 16);
});
test("luogo dalla posizione", () => { assert.equal(M.luogoDi({ lat: 28.61, lon: 77.2 }), "Delhi"); assert.equal(M.luogoDi({ lat: 26.9, lon: 75.8 }), "Jaipur"); assert.equal(M.luogoDi({ lat: 45.4, lon: 9.2 }), "Altrove"); assert.equal(M.luogoDi(null), "Senza posizione"); });
function mk(id, day, cur, amount, cat, payer, extra = {}) {
  const e = buildExpense({ id, currency: cur, amount, rate: cur === "INR" ? 100 : undefined, category: cat, payers: [{ person: payer }], split: { mode: "equal", entries: eq(IDS) } });
  return Object.assign(e, { when: Date.UTC(2026, 11, day, 9, 0), tzMin: 330, pos: { lat: 28.61, lon: 77.2, acc: 12 }, createdBy: payer, version: 1 }, extra);
}
test("statistiche", () => {
  const voci = [mk("1", 26, "EUR", 10000, "cibo", T), mk("2", 26, "INR", 500000, "trasporti", G), mk("3", 27, "EUR", 3000, "cibo", D)];
  const st = statistiche(voci, { oggi: "2026-12-27" });
  assert.equal(st.totalEUR, 18000); assert.equal(st.trascorsi, 3); assert.equal(st.base, "budget"); assert.equal(st.mediaGiorno, 4500); assert.equal(st.stima, 18000 + 4500 * 14 + 1500);   // 2 giorni finiti: ancora il budget
  assert.deepEqual(st.perCategoria.map(c => [c.key, c.total]), [["cibo", 13000], ["trasporti", 5000]]);
  assert.equal(st.inr.orig, 500000); assert.equal(st.inr.eur, 5000); assert.equal(st.inr.tassoMedio, 100); assert.equal(st.perLuogo[0].key, "Delhi"); assert.equal(st.top[0].id, "1");
  assert.equal(sum(IDS.map(p => st.perPersona[p].saldo)), 0); assert.equal(sum(IDS.map(p => st.perPersona[p].pagato)), st.totalEUR); assert.equal(sum(IDS.map(p => st.perPersona[p].dovuto)), st.totalEUR);
  assert.equal(statistiche([...voci, mk("4", 28, "EUR", 99900, "altro", T, { deleted: true })], { oggi: "2026-12-27" }).totalEUR, 18000);
});
test("statistiche senza dati o prima della partenza", () => { const st = statistiche([mk("1", 20, "EUR", 5000, "cibo", T)], { oggi: "2026-12-20" }); assert.ok(Number.isFinite(st.mediaGiorno)); assert.equal(st.stima, 5000 + 4500 * 17); const v = statistiche([], { oggi: "2026-12-28" }); assert.equal(v.totalEUR, 0); assert.equal(v.base, "budget"); assert.equal(v.stima, 4500 * 13 + 4500); });
test("CSV", () => {
  const e = mk("1", 26, "INR", 150000, "cibo", T, { description: 'Cena "da Mario"; con dolce' }); const out = M.csvSpese([e]).split("\r\n");
  assert.equal(out.length, 2); assert.ok(out[0].startsWith("id;data_ora_locale;fuso;descrizione;categoria;valuta")); assert.ok(out[1].includes('"Cena ""da Mario""; con dolce"')); assert.ok(out[1].includes("1500,00")); assert.ok(out[1].includes("UTC+5:30"));
  assert.equal(M.csvSaldi([e]).split("\r\n").length, 4); assert.equal(M.csvLog([{ at: Date.UTC(2026, 11, 26, 10), tzMin: 330, author: T, action: "crea", kind: "spesa", ref: "1", summary: "x" }]).split("\r\n").length, 2);
});
test("percentuali scritte a mano", () => { assert.equal(M.parsePerc("33,33"), 3333); assert.equal(M.parsePerc("50"), 5000); assert.equal(M.parsePerc("12,5%"), 1250); for (const b of ["", "101", "abc", "-1", "33,333", "100,01"]) assert.equal(M.parsePerc(b), null, b); assert.equal(M.percInput(3333), "33,33"); });
test("cronologia: cosa è cambiato", () => {
  const a = mk("1", 26, "EUR", 2000, "cibo", T, { description: "Cena" }), b = mk("1", 26, "EUR", 2500, "cibo", T, { description: "Cena" });
  const dm = M.descriviModifica(a, b); assert.equal(dm.length, 3); assert.equal(dm[0], "Importo 20,00 € → 25,00 €"); assert.equal(dm[1], "Chi ha pagato: Tommaso 20,00 € → Tommaso 25,00 €");
  assert.match(dm[2], /^Divisione \(parti uguali\): Tommaso [\d,]+ € \+ Giuditta [\d,]+ € \+ Davide [\d,]+ € → Tommaso [\d,]+ € \+ Giuditta [\d,]+ € \+ Davide [\d,]+ €$/);
  assert.deepEqual(M.descriviModifica(a, a), []);
  const out = M.descriviModifica(a, Object.assign({}, a, { description: "Cena a Delhi", category: "ristoranti", pos: null }), x => x.toUpperCase());
  assert.ok(out.includes("Descrizione «Cena» → «Cena a Delhi»")); assert.ok(out.includes("Categoria CIBO → RISTORANTI")); assert.ok(out.includes("Posizione rimossa"));
  const r1 = Object.assign(M.buildSettlement({ id: "r", from: T, to: G, currency: "INR", amount: 500000, rate: 100 }), { when: 1, tzMin: 0 }), r2 = Object.assign(M.buildSettlement({ id: "r", from: T, to: G, currency: "INR", amount: 500000, rate: 80 }), { when: 1, tzMin: 0 });
  assert.deepEqual(M.descriviModifica(r1, r2), ["Cambio 100 → 80", "Totale in euro 50,00 € → 62,50 €"]);
});
test("unione: vince la versione più alta", () => {
  const base = mk("1", 26, "EUR", 1000, "cibo", T, { version: 1, updatedAt: 100 }), alta = Object.assign({}, base, { version: 2, updatedAt: 200, description: "nuova" }), dopo = Object.assign({}, base, { version: 2, updatedAt: 300, description: "ultima" }), altra = mk("2", 27, "EUR", 500, "altro", G, { version: 1, updatedAt: 50 });
  let r = M.unisci([base], [alta, altra]); assert.equal(r.voci.length, 2); assert.equal(r.nuove, 1); assert.equal(r.aggiornate, 1); assert.equal(r.voci.find(v => v.id === "1").description, "nuova");
  r = M.unisci(r.voci, [dopo]); assert.equal(r.voci.find(v => v.id === "1").description, "ultima"); r = M.unisci(r.voci, [base, altra]); assert.equal(r.nuove, 0); assert.equal(r.aggiornate, 0);
  const l = M.unisciLog([{ id: "a", at: 2 }, { id: "b", at: 1 }], [{ id: "b", at: 1 }, { id: "c", at: 3 }]); assert.deepEqual(l.log.map(e => e.id), ["b", "a", "c"]); assert.equal(l.nuovi, 1);
});

test("quote anche nella valuta originale", () => {
  const e = buildExpense({ id: "o1", currency: "INR", amount: 100000, rate: 100, payers: [{ person: T }], split: { mode: "exact", entries: [{ person: T, value: 33333 }, { person: G, value: 33333 }, { person: D, value: 33334 }] } });
  assert.deepEqual(e.shares.map(s => s.orig), [33333, 33333, 33334]);
  const q = buildExpense({ id: "o2", currency: "INR", amount: 100000, rate: 100, payers: [{ person: T }], split: { mode: "equal", entries: eq(IDS) } }); assert.equal(sum(q.shares.map(s => s.orig)), 100000);
  const eu = buildExpense({ id: "o3", currency: "EUR", amount: 1000, payers: [{ person: T }], split: { mode: "equal", entries: eq(IDS) } }); assert.deepEqual(eu.shares.map(s => s.orig), eu.shares.map(s => s.eur));
});

test("foto nella cronologia e nel CSV", () => {
  const a = mk("ph", 26, "EUR", 1000, "cibo", T), b = Object.assign({}, a, { photo: { id: "p1", w: 2000, h: 1500, bytes: 1 } }), c = Object.assign({}, b, { photo: { id: "p2", w: 1, h: 1, bytes: 1 } });
  assert.deepEqual(M.descriviModifica(a, b), ["Foto aggiunta"]); assert.deepEqual(M.descriviModifica(b, c), ["Foto sostituita"]); assert.deepEqual(M.descriviModifica(c, a), ["Foto rimossa"]); assert.deepEqual(M.descriviModifica(b, b), []);
  const righe = M.csvSpese([a, b]).split("\r\n"), col = righe[0].split(";").indexOf("foto"); assert.ok(col > 0); assert.equal(righe[1].split(";")[col], "no"); assert.equal(righe[2].split(";")[col], "sì");
});

test("grafici: serie dei giorni, fuori viaggio, raggruppaTop", () => {
  const voci = [mk("g1", 26, "EUR", 1000, "cibo", T), mk("g2", 26, "EUR", 500, "cibo", G), mk("g3", 28, "EUR", 2000, "altro", D)], s = M.serieGiorni(voci);
  assert.equal(s.length, 17); assert.deepEqual(s.slice(0, 5).map(x => x.total), [0, 1500, 0, 2000, 0]); assert.equal(s.at(-1).cum, 3500);
  assert.equal(M.serieGiorni([mk("p", 20, "EUR", 700, "cibo", T)]).length, 22); assert.ok(M.serieGiorni([mk("x", 26, "EUR", 900, "cibo", T, { when: Date.UTC(2020, 0, 5, 10) })]).length <= 18);
  const items = ["a", "b", "c", "d", "e", "f", "g"].map((key, i) => ({ key, total: (i + 1) * 100 })), g = M.raggruppaTop(items, 6); assert.equal(g.length, 6); assert.equal(g.at(-1).key, "__altre"); assert.equal(sum(g.map(x => x.total)), 2800);
});

/* ---- ricordi ---- */
const BASE = { id: "r1", when: Date.UTC(2026, 11, 27, 10, 0), tzMin: 330, pos: { lat: 26.9, lon: 70.9, acc: 10 } };
const PH = { id: "ph", w: 2000, h: 1500, bytes: 1000 }, AU = { id: "au", dur: 75, bytes: 9000, mime: "audio/mp4" };
test("ricordi: ognuna delle 15 combinazioni di titolo, testo, foto e audio è valida", () => {
  const parti = [["title", "Alba"], ["text", "Il fiume si sveglia"], ["photo", PH], ["audio", AU]], nomi = ["titolo", "testo", "foto", "audio"];
  for (let mask = 1; mask < 16; mask++) {
    const inp = { ...BASE }, attesi = [];
    parti.forEach(([k, v], i) => { if (mask & (1 << i)) { inp[k] = v; attesi.push(nomi[i]); } });
    const r = M.buildMemory(inp); assert.deepEqual(M.elementiRicordo(r), attesi, "combinazione " + mask); assert.equal(r.when, BASE.when); assert.equal(r.tzMin, 330); assert.equal(r.kind, "memory"); assert.equal(r.deleted, false);
  }
});
test("ricordi: vuoto, solo spazi, date e fusi non validi, testi troppo lunghi", () => {
  for (const bad of [{}, { title: "   " }, { text: "\n\t " }, { photo: {} }, { audio: null }, { photo: { id: "" } }]) assert.throws(() => M.buildMemory({ ...BASE, ...bad }), e => e.code === "EMPTY" && /titolo o un commento/.test(e.message), JSON.stringify(bad));
  assert.throws(() => M.buildMemory({ ...BASE, title: "x", when: "2026" }), code("BAD_WHEN")); assert.throws(() => M.buildMemory({ ...BASE, title: "x", when: 1.5 }), code("BAD_WHEN"));
  assert.throws(() => M.buildMemory({ ...BASE, title: "x", tzMin: 99999 }), code("BAD_TZ")); assert.throws(() => M.buildMemory({ ...BASE, title: "x", tzMin: undefined }), code("BAD_TZ")); assert.throws(() => M.buildMemory({ id: "", title: "x", when: 1, tzMin: 0 }), code("BAD_ID"));
  assert.throws(() => M.buildMemory({ ...BASE, title: "a".repeat(121) }), code("TITLE_LONG")); assert.equal(M.buildMemory({ ...BASE, title: "a".repeat(120) }).title.length, 120);
  assert.throws(() => M.buildMemory({ ...BASE, text: "a".repeat(20001) }), code("TEXT_LONG")); assert.equal(M.buildMemory({ ...BASE, text: "a".repeat(20000) }).text.length, 20000);
});
test("ricordi: titolo e testo ripuliti; senza posizione si accetta", () => { const r = M.buildMemory({ ...BASE, title: "  Alba  ", text: "\n Ciao \n", pos: undefined }); assert.equal(r.title, "Alba"); assert.equal(r.text, "Ciao"); assert.equal(r.pos, null); });
test("ricordi: anteprima e durata", () => {
  assert.equal(M.anteprimaRicordo(M.buildMemory({ ...BASE, title: "Alba", text: "x" })), "Alba"); assert.equal(M.anteprimaRicordo(M.buildMemory({ ...BASE, text: "Prima riga\nseconda   riga" })), "Prima riga seconda riga");
  const lungo = M.anteprimaRicordo(M.buildMemory({ ...BASE, text: "parola ".repeat(40) })); assert.ok(lungo.length <= 90 && lungo.endsWith("…"));
  assert.equal(M.anteprimaRicordo(M.buildMemory({ ...BASE, audio: AU })), "Nota vocale · 1:15"); assert.equal(M.anteprimaRicordo(M.buildMemory({ ...BASE, photo: PH })), "Foto");
  assert.equal(M.fmtDurata(75), "1:15"); assert.equal(M.fmtDurata(5), "0:05"); assert.equal(M.fmtDurata(-3), "0:00"); assert.equal(M.fmtDurata(undefined), "0:00");
});
test("ricordi: cronologia delle modifiche", () => {
  const a = M.buildMemory({ ...BASE, title: "Alba", text: "uno" }), b = M.buildMemory({ ...BASE, title: "Alba sul Gange", text: "due", photo: PH, audio: AU, when: BASE.when + 3600000, pos: null }), d = M.descriviModificaRicordo(a, b);
  for (const x of ["Titolo «Alba» → «Alba sul Gange»", "Testo modificato", "Foto aggiunta", "Audio aggiunto (1:15)", "Posizione rimossa"]) assert.ok(d.includes(x), x);
  assert.ok(d.some(x => x.startsWith("Data e ora"))); assert.deepEqual(M.descriviModificaRicordo(a, a), []); assert.ok(M.descriviModificaRicordo(b, a).includes("Foto rimossa")); assert.ok(M.descriviModificaRicordo(b, a).includes("Posizione aggiunta"));
});
test("ricordi: raggruppati per giorno locale, il fuso conta", () => {
  const ist = Date.UTC(2026, 11, 31, 20, 30), r1 = M.buildMemory({ id: "g1", title: "a", when: ist, tzMin: 330 }), r2 = M.buildMemory({ id: "g2", title: "b", when: ist, tzMin: 60 }), r3 = M.buildMemory({ id: "g3", title: "c", when: Date.UTC(2026, 11, 31, 8, 0), tzMin: 60 });
  const g = M.raggruppaPerGiorno([r3, r1, r2]); assert.deepEqual(g.map(x => x.key), ["2027-01-01", "2026-12-31"]); assert.deepEqual(g[1].items.map(x => x.id), ["g2", "g3"]); assert.deepEqual(M.raggruppaPerGiorno([]), []);
});
test("ricordi: CSV con testi a più righe e virgolette", () => {
  const r = Object.assign(M.buildMemory({ ...BASE, title: 'Il "Gange"; alba', text: 'Riga 1\nRiga 2', audio: AU }), { createdBy: T, version: 2 }), r2 = Object.assign(M.buildMemory({ ...BASE, id: "r2", photo: PH, pos: null }), { createdBy: G, version: 1 });
  const righe = M.csvRicordi([r, r2]).split("\r\n"); assert.equal(righe.length, 3); assert.ok(righe[0].startsWith("id;data_ora_locale;fuso;titolo;testo;foto;audio;durata_audio_s")); assert.ok(righe[1].includes('"Il ""Gange""; alba"')); assert.ok(righe[1].includes('"Riga 1\nRiga 2"')); assert.ok(righe[2].includes("Senza posizione"));
});

test("posizione: eta' del fix scritta in modo semplice", () => {
  assert.equal(M.fmtEta(0), "adesso"); assert.equal(M.fmtEta(3000), "adesso"); assert.equal(M.fmtEta(20000), "20 secondi fa"); assert.equal(M.fmtEta(60000), "1 minuto fa");
  assert.equal(M.fmtEta(5 * 60000), "5 minuti fa"); assert.equal(M.fmtEta(3600000), "1 ora fa"); assert.equal(M.fmtEta(-5), ""); assert.equal(M.fmtEta(null), ""); assert.equal(M.fmtEta(NaN), "");
});
test("posizione: fix fresco, fix vecchio e fix mancante", () => {
  const fresco = M.descriviPos({ lat: 26.9, lon: 75.8, acc: 12, age: 4000 }); assert.equal(fresco.stato, "ok"); assert.equal(fresco.riprova, false); assert.ok(fresco.testo.includes("adesso") && fresco.testo.includes("±12 m"));
  const venti = M.descriviPos({ lat: 26.9, lon: 75.8, acc: 14, age: 20000 }); assert.equal(venti.stato, "ok"); assert.ok(venti.testo.includes("20 secondi fa"));
  const vecchio = M.descriviPos({ lat: 26.9, lon: 75.8, acc: 9, age: 45000 }); assert.equal(vecchio.stato, "vecchia"); assert.equal(vecchio.vecchia, true); assert.equal(vecchio.riprova, true); assert.ok(vecchio.testo.includes("45 secondi fa") && vecchio.testo.includes("Riprova"));
  const limite = M.descriviPos({ lat: 1, lon: 1, acc: 5, age: M.SOGLIA_FIX }); assert.equal(limite.stato, "ok");
  const senza = M.descriviPos(null); assert.equal(senza.stato, "manca"); assert.equal(senza.riprova, true); assert.ok(senza.testo.includes("si salva comunque"));
  assert.equal(M.descriviPos(undefined).stato, "manca"); assert.equal(M.descriviPos({ lat: 1, lon: 1 }).stato, "ok");   // vecchi ricordi senza eta' e senza precisione: nessun errore
  assert.equal(M.descriviPos({ lat: 1, lon: 1 }, 1000).riprova, false);
});
test("posizione: un ricordo con fix vecchio e uno senza fix si salvano comunque", () => {
  const base = { when: Date.UTC(2026, 11, 28, 1, 0), tzMin: 330, title: "Alba" };
  const a = M.buildMemory({ ...base, id: "p1", pos: { lat: 25.3, lon: 83.0, acc: 8, age: 90000 } }), b = M.buildMemory({ ...base, id: "p2", pos: null });
  assert.equal(a.pos.age, 90000); assert.equal(M.descriviPos(a.pos).vecchia, true); assert.equal(b.pos, null); assert.equal(M.descriviPos(b.pos).stato, "manca");
  assert.ok(M.csvRicordi([a, b]).split("\r\n")[2].includes("Senza posizione"));
});

test("mappa del Diario: dal GPS al disegno del Piano", () => {
  const fs = require("node:fs"), vm = require("node:vm"), sb = { window: {} }; vm.runInNewContext(fs.readFileSync("/mnt/data/app/piano-dati.js", "utf8"), sb);
  const pm = sb.window.PIANO.mappa, pts = pm.citta.map(c => { const g = M.CITTA.find(x => x[0] === c[0]); return { lat: g[1], lon: g[2], x: c[1], y: c[2] }; });
  assert.equal(pts.length, 8); const pr = M.adattaMappa(pts);
  for (const p of pts) { const q = pr(p.lat, p.lon); assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < 10, `${p.x},${p.y} -> ${q.x},${q.y}`); }   // errore massimo ~6 su 600
  const j = pr(26.9124, 75.7873), v = pr(25.3176, 82.9739); assert.ok(j.x < v.x && v.y > j.y);                                         // est e sud nel verso giusto
  assert.ok(pr(19.076, 72.877).y > 518); assert.ok(pr(45.46, 9.19).x < 10);                                                              // Mumbai e Milano finiscono fuori dal disegno
  assert.equal(M.adattaMappa([]), null); assert.equal(M.adattaMappa(pts.slice(0, 2)), null);
  assert.equal(M.adattaMappa([{ lat: 1, lon: 1, x: 0, y: 0 }, { lat: 2, lon: 2, x: 1, y: 1 }, { lat: 3, lon: 3, x: 2, y: 2 }]), null);      // punti allineati: niente trasformazione
});
test("mappa del Diario: raggruppare i pin vicini", () => {
  const g = M.raggruppaPunti([{ x: 0, y: 0, id: "a" }, { x: 5, y: 5, id: "b" }, { x: 100, y: 100, id: "c" }, { x: 3, y: 2, id: "d" }], 16);
  assert.deepEqual(g.map(x => x.items.map(i => i.id)), [["a", "b", "d"], ["c"]]); assert.ok(Math.abs(g[0].x - 8 / 3) < 1e-9); assert.deepEqual(M.raggruppaPunti([], 16), []);
});
test("mappa del Diario: i pin dello stesso punto si dispongono a cerchio senza toccarsi", () => {
  assert.deepEqual(M.ventaglio(1), [{ dx: 0, dy: 0 }]); assert.deepEqual(M.ventaglio(0), [{ dx: 0, dy: 0 }]);
  for (let n = 2; n <= 40; n++) {
    const v = M.ventaglio(n); assert.equal(v.length, n);
    for (let i = 0; i < n; i++) { assert.ok(Math.hypot(v[i].dx, v[i].dy) >= 19.9, `n=${n}: troppo vicino al numero al centro`); for (let j = i + 1; j < n; j++) assert.ok(Math.hypot(v[i].dx - v[j].dx, v[i].dy - v[j].dy) >= 22, `n=${n}: ${i} e ${j} si toccano`); }
  }
  assert.ok(M.ventaglio(3)[0].dy < 0 && Math.abs(M.ventaglio(3)[0].dx) < 1e-6);   // il primo sta in alto
});

test("luogo senza rete: citta' vicina, distanza dalla citta' piu' vicina, oppure fuori itinerario", () => {
  assert.equal(M.luogoVicino({ lat: 26.9124, lon: 75.7873 }), "Jaipur"); assert.equal(M.luogoVicino({ lat: 26.95, lon: 75.8 }), "Jaipur");
  assert.match(M.luogoVicino({ lat: 26.4899, lon: 74.5511 }), /^a 1\d0 km da Jaipur$/);          // Pushkar: circa 130 km
  assert.match(M.luogoVicino({ lat: 27.5, lon: 75.8 }), /^a \d\d km da Jaipur$/);                  // meno di 100 km: numero preciso
  assert.equal(M.luogoVicino({ lat: 45.4642, lon: 9.19 }), "Fuori itinerario"); assert.equal(M.luogoVicino({ lat: 19.076, lon: 72.877 }), "Fuori itinerario");
  assert.equal(M.luogoVicino(null), "Senza posizione"); assert.equal(M.luogoVicino({ lat: null, lon: 1 }), "Senza posizione");
  assert.equal(M.luogoDi({ lat: 45.4642, lon: 9.19 }), "Altrove");                                  // il raggruppamento dei grafici e il CSV non cambiano
});

test("zona di un ricordo = tappa del Piano; grigio (null) se lontano da ogni citta'", () => {
  const z = (la, lo) => M.zonaDi({ lat: la, lon: lo });
  assert.equal(z(28.6507, 77.2334), "delhi"); assert.equal(z(26.9124, 70.9126), "jaisalmer"); assert.equal(z(26.2976, 73.0187), "jodhpur");
  assert.equal(z(25.1186, 73.4709), "jodhpur"); assert.equal(z(24.57, 73.68), "jodhpur");            // Ranakpur e Udaipur: tappa di Jodhpur
  assert.equal(z(26.9239, 75.8267), "jaipur"); assert.equal(z(27.1751, 78.0421), "jaipur");          // Agra: tappa di Jaipur
  assert.equal(z(25.307, 83.0104), "varanasi");
  assert.equal(z(26.4899, 74.5511), null); assert.equal(z(45.63, 8.72), null); assert.equal(z(19.076, 72.877), null);   // Pushkar, Malpensa, Mumbai: fuori zona
  assert.equal(M.zonaDi(null), null); assert.equal(M.zonaDi({ lat: null, lon: null }), null);
  assert.deepEqual(M.ZONE.map(x => x[0]), ["delhi", "jaisalmer", "jodhpur", "jaipur", "varanasi"]);
});

test("stima del totale: budget nei primi giorni, poi la media reale; il tour conta nel totale ma non nella media", () => {
  const sp = (id, euro, g, cat = "cibo") => Object.assign(buildExpense({ id, currency: "EUR", amount: euro, category: cat, payers: [{ person: G }], split: { mode: "equal", entries: eq(IDS) } }), { when: Date.UTC(2026, 11, g, 12, 0), tzMin: 0 });
  const S = (v, oggi, budget) => statistiche(v, { oggi, budget });
  let s = S([], "2026-12-20"); assert.equal(s.base, "budget"); assert.equal(s.stima, 4500 * 17); assert.equal(s.rimanenti, 17);                    // prima della partenza: tutto budget
  s = S([sp("a", 3000, 25)], "2026-12-25"); assert.equal(s.stima, 3000 + 4500 * 16 + 1500); assert.equal(s.rimanenti, 16);                           // primo giorno: oggi vale il budget, non una media di un giorno
  s = S([sp("a", 3000, 25), sp("b", 3000, 26), sp("c", 1000, 27)], "2026-12-27"); assert.equal(s.base, "budget"); assert.equal(s.completi, 2);      // al terzo giorno i giorni finiti sono 2: ancora budget
  const v4 = [sp("a", 3000, 25), sp("b", 3000, 26), sp("c", 1000, 27), sp("d", 2000, 28)];
  s = S(v4, "2026-12-28"); assert.equal(s.base, "media"); assert.equal(s.completi, 3); assert.equal(s.mediaGiorno, 2333); assert.equal(s.rimanenti, 13); assert.equal(s.stima, 9000 + 2333 * 13 + 333);   // dopo 3 giorni finiti: media dei 3
  const t = S([...v4, sp("t", 100000, 20, "tour")], "2026-12-28"); assert.equal(t.totalEUR, 109000); assert.equal(t.mediaGiorno, 2333); assert.equal(t.stima, s.stima + 100000);       // il tour sale nel totale, non nella media
  assert.equal(S(v4, "2026-12-28", 6000).mediaGiorno, 2333); assert.equal(S([], "2026-12-20", 6000).stima, 6000 * 17); assert.equal(S([], "2026-12-20", 0).stima, 4500 * 17);            // il budget si cambia; valori non validi tornano al predefinito
  s = S([sp("a", 5000, 26)], "2027-01-12"); assert.equal(s.stima, 5000); assert.equal(s.rimanenti, 0);                                                                       // viaggio finito: il totale
  s = S([sp("a", 5000, 26)], "2027-01-10"); assert.equal(s.rimanenti, 0); assert.equal(s.completi, 16);                                                                      // ultimo giorno
  s = S([sp("t", 100000, 20, "tour")], "2026-12-30"); assert.equal(s.base, "budget");                                                                                          // solo tour pagato: la media non esiste, si usa il budget
  assert.ok(Object.values(S(v4, "2026-12-28")).every(x => x !== undefined)); assert.equal(M.BUDGET_GIORNO, 4500);
  assert.equal(M.serieGiorni([...v4, sp("t", 100000, 20, "tour")]).reduce((a, x) => a + x.total, 0), 9000);                                                                     // il tour non sporca il grafico dei giorni
});

test("stima: voli e tour sono costi fissi (nel totale, fuori dalla media e dal grafico dei giorni)", () => {
  const sp = (id, euro, g, cat) => Object.assign(buildExpense({ id, currency: "EUR", amount: euro, category: cat, payers: [{ person: G }], split: { mode: "equal", entries: eq(IDS) } }), { when: Date.UTC(2026, 11, g, 12, 0), tzMin: 0 });
  const base = [sp("a", 3000, 25, "cibo"), sp("b", 3000, 26, "cibo"), sp("c", 1000, 27, "cibo"), sp("d", 2000, 28, "cibo")];
  const ref = statistiche(base, { oggi: "2026-12-28" }), con = statistiche([...base, sp("v", 60000, 20, "voli"), sp("t", 100000, 20, "tour"), sp("v2", 9000, 28, "voli")], { oggi: "2026-12-28" });
  assert.deepEqual([...M.CATEGORIE_FISSE].sort(), ["tour", "voli"]); assert.equal(con.mediaGiorno, ref.mediaGiorno); assert.equal(con.base, "media");
  assert.equal(con.totalEUR, ref.totalEUR + 169000); assert.equal(con.stima, ref.stima + 169000);
  assert.equal(M.serieGiorni([...base, sp("v", 60000, 20, "voli")]).reduce((a, x) => a + x.total, 0), 9000);
  assert.equal(statistiche([sp("v", 60000, 28, "voli")], { oggi: "2026-12-29" }).base, "budget");
});

test("link mappe: guru://show?place=lat,lon,zoom (Guru Maps), punto decimale e senza spazi; il ripiego web ha le stesse coordinate", () => {
  assert.equal(M.linkMappa(26.9239, 75.8267), "guru://show?place=26.9239,75.8267,17"); assert.equal(M.linkMappa("27.1751", "78.0421", 14), "guru://show?place=27.1751,78.0421,14");
  assert.equal(M.linkMappa(-33.8, -70.5, 16.4), "guru://show?place=-33.8,-70.5,16"); assert.equal(M.linkMappa(28.123456789, 77.1, 17), "guru://show?place=28.123457,77.1,17");
  for (const z of [0, 21, NaN, "x", null, undefined, ""]) assert.equal(M.linkMappa(1, 2, z), "guru://show?place=1,2,17", "zoom " + z);
  for (const [a, b] of [[null, 1], [1, null], [undefined, undefined], ["x", 5], [NaN, 5], [91, 0], [0, 181], [Infinity, 0], ["", ""]]) { assert.equal(M.linkMappa(a, b, 15), null, String([a, b])); assert.equal(M.linkMappaWeb(a, b), null, String([a, b])); }
  assert.equal(M.linkMappaWeb(26.9239, 75.8267), "https://maps.apple.com/?ll=26.9239,75.8267"); assert.equal(M.linkMappaWeb(26.9239, 75.8267, "Hawa Mahal, Jaipur"), "https://maps.apple.com/?ll=26.9239,75.8267&q=Hawa%20Mahal%2C%20Jaipur");
  assert.equal(M.zoomLuogo({ precisione: "alta" }), 17); assert.equal(M.zoomLuogo({ precisione: "media" }), 16); assert.equal(M.zoomLuogo({ precisione: "zona" }), 14); assert.equal(M.zoomLuogo({ precisione: "zona", zoom: 13 }), 13); assert.equal(M.zoomLuogo({}), 16);
  assert.equal(M.zoomPos(8), 17); assert.equal(M.zoomPos(150), 16); assert.equal(M.zoomPos(900), 14); assert.equal(M.zoomPos(null), 17);
});
test("a testa e per persona: il totale diviso per tre; le quote delle tre persone sommano al totale di ogni spesa", () => {
  assert.equal(M.aTesta(30000), 10000); assert.equal(M.aTesta(10000), 3333); assert.equal(M.aTesta(0), 0);
  const e1 = buildExpense({ id: "q1", currency: "EUR", amount: 10000, category: "ristoranti", description: "Cena", payers: [{ person: T }], split: { mode: "equal", entries: eq(IDS) } });
  const e2 = buildExpense({ id: "q2", currency: "EUR", amount: 9000, category: "taxi", description: "Taxi", payers: [{ person: G }], split: { mode: "exact", entries: [{ person: T, value: 2000 }, { person: G, value: 7000 }] } });
  const del = Object.assign({}, e1, { id: "q3", deleted: true }), voci = [e1, e2, del];
  for (const v of [e1, e2]) assert.equal(sum(IDS.map(p => M.vociDiPersona([v], p)[0].amountEUR)), v.amountEUR);
  assert.equal(M.vociDiPersona(voci, D)[1].amountEUR, 0); assert.equal(M.vociDiPersona(voci, G)[1].amountEUR, 7000); assert.equal(M.vociDiPersona(voci, T)[2].amountEUR, del.amountEUR);   // l'eliminata non si tocca
  const tot = p => statistiche(M.vociDiPersona(voci, p), { oggi: "2026-12-27" }).totalEUR; assert.equal(sum(IDS.map(tot)), 19000); assert.equal(e1.amountEUR, 10000);
  assert.equal(voci[0].amountEUR, 10000);   // l'originale non cambia
});

test("ricordo di un luogo: porta l'id del luogo e la posizione del luogo; senza luogo il ricordo resta com'era", () => {
  const base = { id: "r1", title: "Taj Mahal", when: Date.UTC(2026, 11, 28, 1, 0), tzMin: 330 };
  const a = M.buildMemory({ ...base, luogo: "l-taj", pos: { lat: 27.1751, lon: 78.0421, acc: null, fonte: "luogo" } }); assert.equal(a.luogo, "l-taj"); assert.equal(a.pos.fonte, "luogo"); assert.equal(a.pos.acc, null);
  const b = M.buildMemory(base); assert.ok(!("luogo" in b)); for (const x of ["", null, undefined, 5]) assert.ok(!("luogo" in M.buildMemory({ ...base, luogo: x })), String(x));
});

test("Kit: icone, link degli hotel (Google Maps) e chiavi delle spunte «Da chiudere»", () => {
  assert.equal(M.chiaveChiuso("01 · Anticipo"), "chiuso:anticipo"); assert.equal(M.chiaveChiuso("02 · Arrivo 26.12"), "chiuso:arrivo-26-12"); assert.equal(M.chiaveChiuso("04 · Mappe offline"), "chiuso:mappe-offline");
  assert.equal(M.chiaveChiuso("Città è"), "chiuso:citta-e"); assert.equal(M.chiaveChiuso("  "), "chiuso:voce"); assert.equal(M.chiaveChiuso(null), "chiuso:voce");
  const g = "https://www.google.com/maps/search/?api=1&query=";
  assert.equal(M.linkHotel("Delhi · Florence"), g + "hotel%20Florence%2C%20Delhi"); assert.equal(M.linkHotel("Varanasi · Surya Kaiser Palace"), g + "hotel%20Surya%20Kaiser%20Palace%2C%20Varanasi");
  assert.equal(M.linkHotel("Agra → Varanasi"), null); assert.equal(M.linkHotel(null), null); assert.equal(M.linkHotel(""), null);
  assert.equal(M.linkHotel("Delhi · Florence", { u: "https://maps.app.goo.gl/abc123" }), "https://maps.app.goo.gl/abc123");
  for (const u of ["javascript:alert(1)", "http://x.it", "https://", "https://a b", 5, null]) assert.ok(M.linkHotel("Delhi · Florence", { u }).startsWith(g), String(u));
  const I = (s, t, e, f) => M.kitIcona(s, t, e, f);
  assert.equal(I("k-voli", "Delhi → Jaisalmer"), "aereo"); assert.equal(I("k-voli", "Arrivo a Delhi"), "aereo"); assert.equal(I("k-voli", "Volo internazionale"), "aereo");
  assert.equal(I("k-hotel", "Delhi · Florence"), "letto"); assert.equal(I("k-hotel", "Agra → Varanasi"), "treno"); assert.equal(I("k-incluso", "Treno notturno"), "treno"); assert.equal(I("k-incluso", "Auto"), "auto");
  assert.equal(I("k-pratico", "Bagaglio"), "valigia"); assert.equal(I("k-pagamenti", "Per prenotare"), "calendario"); assert.equal(I("k-pagamenti", "Dopo la conferma"), "spunta"); assert.equal(I("k-escluso", "Pranzi e cene"), "tazza"); assert.equal(I("k-escluso", "Assicurazioni"), "croce");
  assert.equal(I("k-condizioni", "Disdetta"), "chiudi"); assert.equal(I("k-condizioni", "Imprevisti"), "avviso");
  assert.equal(I("k-escluso", "Tutto il resto", null, "chiudi"), "chiudi"); assert.equal(I("k-x", "???", null, "boh"), "info");
  assert.equal(I("k-regole", "Foto", { i: "camera" }), "camera"); assert.equal(I("k-regole", "Foto", { i: "inesistente" }, "persone"), "persone");
  for (const n of M.ICONE_KIT) assert.match(n, /^[a-z]+$/);
});

test("Kit: l'icona di una voce si mostra solo se diversa da quella della sezione (altrimenti c'e' la linea)", () => {
  assert.equal(M.kitSegno("aereo", "aereo"), null); assert.equal(M.kitSegno("letto", "treno"), "treno"); assert.equal(M.kitSegno("letto", ""), null); assert.equal(M.kitSegno("letto", null), null); assert.equal(M.kitSegno(undefined, "treno"), "treno");
});

test("stima con il tour: il resto da pagare (prezzo meno quanto gia' registrato come «tour») entra nella previsione; senza prezzo non cambia niente", () => {
  const sp = (id, euro, g, cat = "cibo", extra = {}) => Object.assign(buildExpense({ id, currency: "EUR", amount: euro, category: cat, payers: [{ person: G }], split: { mode: "equal", entries: eq(IDS) } }), { when: Date.UTC(2026, 11, g, 12, 0), tzMin: 0 }, extra);
  const v = [sp("a", 3000, 25), sp("t1", 100000, 20, "tour")], S = (vv, o) => statistiche(vv, Object.assign({ oggi: "2026-12-26" }, o));
  const base = S(v), con = S(v, { tourTotale: 327000 });
  assert.equal(base.tourResto, 0); assert.equal(base.tourTotale, 0); assert.equal(con.tourPagato, 100000); assert.equal(con.tourResto, 227000); assert.equal(con.stima, base.stima + 227000); assert.equal(con.totalEUR, base.totalEUR);   // il totale speso non cambia: il resto e' solo previsione
  assert.equal(con.mediaGiorno, base.mediaGiorno);                                                                                                                                                       // e non entra nella media al giorno
  const piu = S([...v, sp("t2", 227000, 21, "tour")], { tourTotale: 327000 }); assert.equal(piu.tourResto, 0); assert.equal(piu.stima, S([...v, sp("t2", 227000, 21, "tour")]).stima);   // tutto pagato: nessuna aggiunta
  assert.equal(S([...v, sp("t3", 400000, 21, "tour")], { tourTotale: 327000 }).tourResto, 0);                                                                                          // pagato piu' del prezzo: mai negativo
  assert.equal(S([...v, sp("t4", 50000, 21, "tour", { deleted: true })], { tourTotale: 327000 }).tourResto, 227000);                                                                   // una voce eliminata non conta
  assert.equal(S([...v, sp("v1", 60000, 21, "voli")], { tourTotale: 327000 }).tourResto, 227000);                                                                                       // i voli non sono tour
  for (const x of [0, -5, 1.5, "3270", null, undefined, NaN]) assert.equal(S(v, { tourTotale: x }).tourResto, 0, String(x));
  assert.equal(S(v, { tourTotale: 327000, oggi: "2027-01-12" }).stima, S(v, { oggi: "2027-01-12" }).stima + 227000);                                                                    // a viaggio finito il resto non pagato resta nel totale previsto
});
