const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const O = require("/mnt/data/app/oggi.js"), A = "/mnt/data/app/";
const P = JSON.parse(fs.readFileSync(A + "piano-dati.js", "utf8").split("=").slice(1).join("=").trim().replace(/;$/, ""));
test("oggi: il giorno si conta con la data dell'India, non con quella del telefono (mezzanotte indiana = 18:30 UTC)", () => {
  assert.equal(O.dataIst(Date.UTC(2026, 11, 25, 18, 29, 59)), "2026-12-25"); assert.equal(O.dataIst(Date.UTC(2026, 11, 25, 18, 30, 0)), "2026-12-26");
  assert.equal(O.info(Date.UTC(2026, 11, 25, 18, 29)).n, 1); assert.equal(O.info(Date.UTC(2026, 11, 25, 18, 30)).n, 2);
});
test("oggi: prima, durante e dopo il viaggio", () => {
  const prima = O.info(Date.UTC(2026, 11, 2, 9)); assert.equal(prima.fase, "prima"); assert.equal(prima.giorniAllaPartenza, 23); assert.equal(prima.riga, null);
  const sera = O.info(Date.UTC(2026, 11, 24, 17)); assert.equal(sera.fase, "prima"); assert.equal(sera.giorniAllaPartenza, 1);   // 24/12 22:30 in India: manca un giorno
  const notte = O.info(Date.UTC(2026, 11, 24, 20)); assert.equal(notte.fase, "viaggio"); assert.equal(notte.n, 1);          // 25/12 01:30 in India: e' gia' il giorno della partenza
  assert.equal(O.info(Date.UTC(2026, 11, 25, 6)).fase, "viaggio");
  const d17 = O.info(Date.UTC(2027, 0, 10, 6)); assert.equal(d17.fase, "viaggio"); assert.equal(d17.n, 17); assert.equal(d17.di, 17);
  assert.equal(O.info(Date.UTC(2027, 0, 10, 19)).fase, "dopo"); assert.equal(O.info(Date.UTC(2027, 0, 20)).fase, "dopo");
  assert.equal(O.info(NaN).fase !== undefined, true);
});
test("oggi: 17 giorni consecutivi dal 25/12 al 10/01, senza buchi", () => {
  assert.equal(O.GIORNI.length, 17); assert.equal(O.GIORNI[0].d, "2026-12-25"); assert.equal(O.GIORNI[16].d, "2027-01-10");
  for (let i = 1; i < O.GIORNI.length; i++) assert.equal(O.giorniTra(O.GIORNI[i - 1].d, O.GIORNI[i].d), 1, O.GIORNI[i].d);
});
test("oggi: ogni giorno con un id punta a un giorno del piano, e la data del piano coincide (gg.mm)", () => {
  const ids = new Map(); for (const t of P.tappe) for (const g of t.giorni) ids.set(g.id, g);
  for (const r of O.GIORNI) if (r.id) { const g = ids.get(r.id); assert.ok(g, r.id); const [y, m, d] = r.d.split("-"); assert.equal(g.data, d + "." + m, r.id); }
  assert.equal([...ids.keys()].filter(i => !O.GIORNI.some(r => r.id === i)).length, 0, "giorni del piano non coperti");
});
test("oggi: citta' di ogni giorno note, e la notte di un giorno e' la mattina del successivo (tranne notte in treno/aereo)", () => {
  for (const r of O.GIORNI) for (const c of [r.mattina, r.sera, r.notte]) assert.ok(c === null || O.CITTA[c], r.d + " " + c);
  for (let i = 1; i < O.GIORNI.length; i++) { const p = O.GIORNI[i - 1], g = O.GIORNI[i]; if (p.notte && g.mattina && !["2026-12-26", "2027-01-07"].includes(g.d)) assert.equal(p.notte, g.mattina, p.d + " -> " + g.d); }
});
test("oggi: citta' coerenti con quelle di Motore.CITTA (stesse coordinate)", () => {
  const M = require(A + "motore.js"); const m = Object.fromEntries(M.CITTA.map(([n, la, lo]) => [n, [la, lo]]));
  for (const [n, c] of Object.entries(O.CITTA)) assert.deepEqual(c, m[n], n);
});
test("oggi: luce del giorno - Taj all'alba (6/1) e barca sul Gange (8/1) con orari plausibili; giorni senza luce -> vuoto", () => {
  const taj = O.luceDiGiorno("2027-01-06"); assert.match(taj.alba, /^07:0\d$/); assert.match(taj.tramonto, /^17:[34]\d$/); assert.equal(taj.cittaAlba, "Agra");
  const varanasi = O.luceDiGiorno("2027-01-08"); assert.match(varanasi.alba, /^06:4\d$/);
  assert.equal(O.luceDiGiorno("2026-12-24"), null); assert.equal(O.luceDiGiorno("2027-02-01"), null);
  assert.ok(O.testoLuceId("day-0601").includes("alba 07:") && O.testoLuceId("day-0601").includes("tramonto 17:")); assert.equal(O.testoLuceId("day-9999"), "");
  assert.ok(O.testoLuce("2027-01-10").startsWith("alba ") && !O.testoLuce("2027-01-10").includes("tramonto"));   // il 10/01 si riparte nel pomeriggio: solo l'alba
});
test("oggi: niente dati riservati nel file (hotel, voli, telefoni, codici)", () => {
  const s = fs.readFileSync(A + "oggi.js", "utf8"); for (const no of ["Florence", "Fifu", "Ratan", "Karohi", "Harsoli", "Kaiser", "Taj Resort", "6E ", "AI2422", "AI137", "J236", "J257", "+91", "wa.me"]) assert.ok(!s.includes(no), no);
});
