const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A_ = "/mnt/data/app/", src = n => fs.readFileSync(A_ + n, "utf8");
globalThis.Astro = require(A_ + "astro.js"); globalThis.Oggi = require(A_ + "oggi.js"); const X = require(A_ + "fotoattrezzatura.js"), F = require(A_ + "fotoluce.js"), Astro = globalThis.Astro, Oggi = globalThis.Oggi;
const ctx = (d, l, m, extra) => { const c = Oggi.CITTA[l], mo = Astro.momento(c[0], c[1], d, m, Oggi.TZ); return Object.assign({ sole: mo.sole, luna: mo.luna }, extra); };
test("v112 esposizione: Sunny 16 (EV 15 = f/16 a 1/ISO), il tempo si dimezza a ogni stop, i tempi si arrotondano a valori da fotocamera", () => {
  assert.ok(Math.abs(X.tempoDa(15, 16, 100) - 1 / 128) < 1e-9, "f/16 a ISO 100 con EV 15 = 1/128"); assert.ok(Math.abs(X.tempoDa(15, 8, 100) / X.tempoDa(15, 16, 100) - 0.25) < 1e-9, "due stop di diaframma = un quarto del tempo"); assert.ok(Math.abs(X.tempoDa(14, 16, 100) / X.tempoDa(15, 16, 100) - 2) < 1e-9, "un EV in meno = doppio tempo");
  assert.equal(X.arrotondaTempo(1 / 128), 1 / 125); assert.equal(X.arrotondaTempo(0.28), 0.3); assert.equal(X.arrotondaTempo(2.1), 2); assert.equal(X.arrotondaTempo(0), null);
  assert.equal(X.evDaAltezza(50), 15); assert.equal(X.evDaAltezza(90), 15); assert.equal(X.evDaAltezza(0), 12); assert.equal(X.evDaAltezza(-30), 0); assert.equal(X.evDaAltezza(NaN), null);
  let prec = -1; for (let h = -20; h <= 60; h += 2) { const e = X.evDaAltezza(h); assert.ok(e >= prec, "la luce cresce con l'altezza del Sole"); prec = e; }
  assert.deepEqual(X.ISO_LISTA, [64, 100, 200, 400, 800, 1600, 3200, 6400]); assert.equal(X.ISO_MAX, 6400);
});
test("v112 esposizione: si parte dall'ISO minimo (64) e si sale solo se il tempo e' troppo lento; mai oltre 6400; se non basta, ok = false", () => {
  const luce = X.trovaEsposizione(15, { N: 4, tLento: 1 / 125, Nmin: 1.8 }); assert.equal(luce.iso, 64); assert.equal(luce.ok, true);
  const dorata = X.trovaEsposizione(12.3, { N: 5.6, tLento: 1 / 125, Nmin: 2.8 }); assert.equal(dorata.iso, 100, "ISO 64 darebbe 1/100: troppo lento, sale a 100");
  const limite = X.trovaEsposizione(2, { N: 2.8, tLento: 1 / 30, Nmin: 2.8 }); assert.equal(limite.ok, true); assert.equal(limite.iso, 6400, "EV 2: serve ISO 6400 e il tempo e' 1/33 s, appena abbastanza veloce");
  const buio = X.trovaEsposizione(1, { N: 2.8, tLento: 1 / 30, Nmin: 2.8 }); assert.equal(buio.ok, false); assert.equal(buio.iso, 6400, "EV 1: neanche ISO 6400 basta");
  for (let ev = 0; ev <= 15; ev += 0.5) { const r = X.trovaEsposizione(ev, { N: 5.6, tLento: 1 / 60, Nmin: 2.8 }); assert.ok(r.iso <= 6400 && X.ISO_LISTA.includes(r.iso) && r.N >= 2.8 && Number.isFinite(r.t), "ev " + ev); }
});
test("v112 mano libera: stabilizzatore 5 stop dichiarati da Tommaso a circa 50 mm, ne usiamo 4 (un margine in meno per i 45 MP)", () => {
  assert.equal(X.STOP_STAB_DICHIARATI, 5); assert.equal(X.STOP_STAB_USATI, 4); assert.ok(Math.abs(X.manoLiberaStab(50) - 16 / 100) < 1e-9, "50 mm: 1/100 x 16 = 0,16 s"); assert.ok(X.manoLiberaStab(180) < X.manoLiberaStab(26), "piu' lungo e' l'obiettivo, piu' veloce deve essere il tempo"); assert.equal(X.manoLiberaStab(0), null);
});
test("v112 scenari: 7, con l'obiettivo consigliato e i valori attesi nei momenti tipici (Z7 II)", () => {
  assert.deepEqual(X.SCENARI.map(s => s.id), ["stelle", "blu", "dorata", "architettura", "strada", "acqua", "luna"]); for (const s of X.SCENARI) assert.ok(X.CONSIGLIATO[s.id], s.id);
  const st = X.consiglio("stelle", ctx("2027-01-07", "Varanasi", 22 * 60, { setup: "z7", obiettivo: "26", cavalletto: true })); assert.equal(st.adatto, true); assert.deepEqual(st.valori, { f: "f/2,8", t: "8,8 s", iso: "ISO 3200" }); assert.ok(st.montare.includes("cavalletto"));
  const strada = X.consiglio("strada", ctx("2026-12-27", "Delhi", 10 * 60, { setup: "z7", obiettivo: "50", cavalletto: false })); assert.equal(strada.valori.iso, "ISO 64"); assert.equal(strada.valori.f, "f/4"); assert.match(strada.valori.t, /^1\/(800|1000|1250) s$/);
  const arch = X.consiglio("architettura", ctx("2027-01-06", "Agra", 7 * 60 + 30, { setup: "z7", obiettivo: "26", cavalletto: true })); assert.equal(arch.valori.f, "f/8"); assert.equal(arch.valori.iso, "ISO 64"); assert.ok(arch.montare.includes("cavalletto"));
  const blu = X.consiglio("blu", ctx("2027-01-02", "Udaipur", 18 * 60 + 25, { setup: "z7", obiettivo: "26", cavalletto: true })); assert.equal(blu.adatto, true); assert.equal(blu.valori.f, "f/8"); assert.match(blu.valori.t, /^0,[23] s$/);
  const lun = X.consiglio("luna", ctx("2026-12-26", "Delhi", 23 * 60, { setup: "z7", obiettivo: "70180", cavalletto: true })); assert.equal(lun.valori.f, "f/11"); assert.equal(lun.valori.t, "1/60 s"); assert.equal(lun.valori.iso, "ISO 64");
});
test("v112 acqua liscia: serve il cavalletto e il filtro ND; il tempo punta a 2 s; senza ND avvisa; con luce scarsa non serve il filtro", () => {
  const nd = X.consiglio("acqua", ctx("2027-01-02", "Udaipur", 10 * 60, { setup: "z7", obiettivo: "26", cavalletto: true, nd: true })); assert.equal(nd.valori.t, "2 s"); assert.ok(nd.montare.includes("ND") && nd.montare.includes("cavalletto")); assert.ok(nd.nd.fattore >= 2 && nd.nd.fattore <= 2000 && nd.nd.stop > 5, "ND tra 2 e 2000: " + JSON.stringify(nd.nd));
  const senza = X.consiglio("acqua", ctx("2027-01-02", "Udaipur", 10 * 60, { setup: "z7", obiettivo: "26", cavalletto: true, nd: false })); assert.ok(senza.avvisi.some(a => /Senza filtro ND/.test(a)) && !senza.montare.includes("ND"));
  const nocav = X.consiglio("acqua", ctx("2027-01-02", "Udaipur", 10 * 60, { setup: "z7", obiettivo: "26", cavalletto: false, nd: true })); assert.ok(nocav.avvisi.some(a => /cavalletto/.test(a)));
  const ombra = X.consiglio("acqua", ctx("2027-01-02", "Udaipur", 18 * 60 + 40, { setup: "z7", obiettivo: "26", cavalletto: true, nd: true })); assert.ok(!ombra.montare.includes("ND"), "al buio il filtro non serve");
});
test("v112 adatto o no: stelle col Sole alto, Luna sotto l'orizzonte, ora blu e luce dorata fuori fascia danno un avviso chiaro e niente valori inventati", () => {
  const s = X.consiglio("stelle", ctx("2027-01-07", "Varanasi", 12 * 60, { setup: "z7", cavalletto: true })); assert.equal(s.adatto, false); assert.equal(s.valori, null); assert.match(s.avvisi[0], /Non è abbastanza buio.*42° sopra l'orizzonte/);
  const l = X.consiglio("luna", ctx("2026-12-26", "Delhi", 12 * 60, { setup: "z7", cavalletto: true })); assert.equal(l.adatto, false); assert.equal(l.valori, null); assert.match(l.avvisi[0], /sotto l'orizzonte/);
  const b = X.consiglio("blu", ctx("2027-01-02", "Udaipur", 12 * 60, { setup: "z7", cavalletto: true })); assert.equal(b.adatto, false); assert.match(b.avvisi[0], /tra 4° e 8° sotto/);
  const d = X.consiglio("dorata", ctx("2027-01-02", "Udaipur", 12 * 60, { setup: "z7" })); assert.equal(d.adatto, false); assert.match(d.avvisi[0], /tra 4° sotto e 6° sopra/);
  const piena = X.consiglio("stelle", ctx("2026-12-26", "Delhi", 21 * 60, { setup: "z7", cavalletto: true })); assert.ok(piena.avvisi.some(a => /Luna alta/.test(a)) && piena.valori.iso === "ISO 1600", "Luna piena alta: meno ISO e avviso");
});
test("v112 setup telefono (Giuditta, Davide): niente numeri, niente obiettivi, ND o cavalletto; frasi corte; vale per ogni scenario", () => {
  for (const s of X.SCENARI) { const r = X.consiglio(s.id, ctx("2027-01-02", "Udaipur", 18 * 60 + 25, { setup: "tel" })); assert.ok(r.righe.length >= 1 && r.valori === null && r.montare.length === 0, s.id); const t = r.righe.join(" ") + r.avvisi.join(" "); assert.ok(!/Nikon|Z7|26 mm|50 mm|70-180|ND \d|ISO \d|cavalletto|f\/\d|1\/\d/.test(t), s.id + ": " + t); for (const x of r.righe) assert.ok(x.length <= 130, s.id + ": " + x); }
});
test("v112 robustezza: tutti gli scenari x 8 luoghi x 16 giorni x 8 ore x 2 setup x obiettivi, senza NaN, undefined o ISO oltre 6400; dati sbagliati danno null", () => {
  let n = 0; for (const s of X.SCENARI) for (const l of F.LUOGHI()) for (const g of F.TUTTI()) for (const m of [180, 420, 600, 840, 1030, 1110, 1200, 1380]) for (const setup of ["z7", "tel"]) for (const o of ["26", "50", "70180"]) {
    if (setup === "tel" && o !== "26") continue; const r = X.consiglio(s.id, ctx(g.data, l, m, { setup, obiettivo: o, cavalletto: m % 2 === 0, nd: m % 3 === 0 })); assert.ok(r, [s.id, l, g.data, m].join(" ")); const j = JSON.stringify(r); assert.ok(!/undefined|NaN|null,"f"/.test(j.replace(/"valori":null/g, "")), [s.id, l, g.data, m, j.slice(0, 120)].join(" "));
    if (r.valori) { const iso = Number(r.valori.iso.replace("ISO ", "")); assert.ok(iso <= 6400 && X.ISO_LISTA.includes(iso), r.valori.iso); } n++; }
  assert.ok(n > 7000, "casi provati: " + n); assert.equal(X.consiglio("boh", {}), null); assert.equal(X.consiglio("stelle", {}), null); assert.equal(X.consiglio("stelle", { sole: { alt: NaN } }), null);
  assert.match(X.NOTA_ESPOSIZIONE, /circa 2 stop/); assert.ok(!/ricevut|prenota|\u20ac|IndiGo|Air India|Amex|Allianz/i.test(src("fotoattrezzatura.js")), "dato privato");
});

test("v115 Luna bassa: sotto i 10 gradi di altezza (appena sorta) c'e' l'avviso «aspetta che salga»; piu' in alto no; sotto l'orizzonte niente numeri; la soglia e' la stessa che abbassa l'esposizione", () => {
  assert.equal(X.LUNA_BASSA, 10);
  const L = (alt, sopra, illum) => ({ setup: "z7", obiettivo: "70180", cavalletto: true, sole: { alt: -40, az: 0 }, luna: { alt, sopra, illum: illum === undefined ? 0.8 : illum, az: 100 } });
  const bassa = X.consiglio("luna", L(3, true)); assert.ok(bassa.avvisi.some(a => /appena sopra l'orizzonte \(3°\).*Aspetta che salga/.test(a)), "3°: avviso " + JSON.stringify(bassa.avvisi)); assert.ok(bassa.valori, "i numeri ci sono comunque");
  const limite = X.consiglio("luna", L(9.9, true)); assert.ok(limite.avvisi.some(a => /appena sopra/.test(a)), "9,9°: avviso"); const sopra = X.consiglio("luna", L(10, true)); assert.ok(!sopra.avvisi.some(a => /appena sopra/.test(a)), "10°: niente avviso");
  const alta = X.consiglio("luna", L(45, true)); assert.ok(!alta.avvisi.some(a => /appena sopra/.test(a)), "45°: niente avviso"); const sotto = X.consiglio("luna", L(-5, false)); assert.equal(sotto.valori, null); assert.ok(sotto.avvisi.some(a => /sotto l'orizzonte/.test(a)) && !sotto.avvisi.some(a => /appena sopra/.test(a)), "sotto l'orizzonte: l'altro avviso");
  const zero = X.consiglio("luna", L(-0.4, true)); assert.ok(zero.avvisi.some(a => /\(0°\)/.test(a)), "altezza leggermente negativa ma Luna visibile: mostra 0°, mai -0");
  const tel = X.consiglio("luna", Object.assign(L(3, true), { setup: "tel" })); assert.ok(!/appena sopra/.test(tel.avvisi.join(" ")), "il telefono ha le sue frasi: nessun avviso con numeri");
  const gg = (d, l, m) => { const c = Oggi.CITTA[l], mo = Astro.momento(c[0], c[1], d, m, 330); return X.consiglio("luna", { setup: "z7", obiettivo: "70180", cavalletto: true, sole: mo.sole, luna: mo.luna }); };
  assert.ok(gg("2026-12-29", "Jaisalmer", 1435).avvisi.some(a => /appena sopra/.test(a)), "29/12 23:55: la Luna e' appena sorta"); assert.ok(!gg("2026-12-29", "Jaisalmer", 180).avvisi.some(a => /appena sopra/.test(a)), "29/12 03:00: la Luna e' alta");
});
