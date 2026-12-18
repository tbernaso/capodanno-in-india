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

test("v122 nd: il filtro e' VARIABILE (x2-x2000): l'app dice a che valore girarlo per il tempo voluto (1, 2, 4, 8, 15, 30 s); fuori intervallo avvisa; vicino al limite lo dice; con luce scarsa non serve; f/16 solo se serve", () => {
  const nd = (m, o) => X.consiglio("acqua", ctx("2027-01-02", "Udaipur", m, Object.assign({ setup: "z7", obiettivo: "26", cavalletto: true, nd: true }, o)));
  assert.deepEqual(Array.from(X.TEMPI_ND), [1, 2, 4, 8, 15, 30]); assert.equal(X.TEMPO_ND_BASE, 2);
  assert.equal(X.fattoreTxt(512), "×510"); assert.equal(X.fattoreTxt(6.1), "×6.1"); assert.equal(X.fattoreTxt(1900.4), "×1900"); assert.equal(X.fattoreTxt(2000), "×2000");
  // stessa luce, tempi voluti diversi: il valore del filtro cresce e il tempo risultante e' quello voluto
  let prec = 0; for (const t of X.TEMPI_ND) { const r = nd(10 * 60, { ndTempo: t }); assert.ok(r.nd && r.nd.fattore >= 2 && r.nd.fattore <= 2000, t + " s: filtro nell'intervallo " + JSON.stringify(r.nd)); assert.equal(r.valori.t, X.fmtPosa(X.arrotondaTempo(t)).replace(/^1 s$/, "1 s"), t + " s: tempo voluto"); const eff = r.nd.fattore * Math.pow(Number(r.valori.f.replace("f/", "").replace(",", ".")) / 8, 2); assert.ok(eff >= prec - 1, t + " s: piu' tempo = piu' attenuazione totale (filtro x diaframma): " + eff + " >= " + prec); prec = eff; assert.equal(r.nd.tempoVoluto, t); assert.ok(r.montare.includes("ND")); }
  const luce = nd(10 * 60, { ndTempo: 2 }); assert.ok(luce.nd.fattore > 100, "di giorno pieno il filtro e' chiuso: " + luce.nd.fattore); assert.equal(luce.valori.f, "f/8", "f/8 se basta");
  const tardi = nd(18 * 60 + 10, { ndTempo: 2 }); assert.ok(tardi.nd.fattore < luce.nd.fattore && tardi.nd.fattore >= 2, "col Sole piu' basso il filtro e' piu' aperto: " + tardi.nd.fattore + " < " + luce.nd.fattore);
  const alMax = nd(10 * 60, { ndTempo: 30 }); assert.equal(alMax.valori.f, "f/16", "f/16 solo quando serve"); assert.equal(alMax.nd.esito, "al-limite"); assert.ok(alMax.righe.some(r => /vicino al massimo del filtro \(×2000\)/.test(r)));
  assert.equal(nd(10 * 60, { ndTempo: 1 }).nd.esito, "ok");
  // fuori intervallo: il filtro non puo' fare di piu' di x2000 -> avviso, tempo vero
  const fuori = X.consiglio("acqua", { setup: "z7", obiettivo: "26", cavalletto: true, nd: true, ndTempo: 30, sole: { alt: 60, az: 0 }, luna: { alt: -20, sopra: false, illum: 0.5, az: 0 } }); assert.equal(fuori.nd.esito === "troppo-luminoso" || fuori.nd.esito === "al-limite", true, JSON.stringify(fuori.nd));
  const molto = X.consiglio("acqua", { setup: "z7", obiettivo: "26", cavalletto: true, nd: true, ndTempo: 30, sole: { alt: 90, az: 0 }, luna: { alt: -20, sopra: false, illum: 0.5, az: 0 } }); if (molto.nd.esito === "troppo-luminoso") { assert.equal(molto.nd.fattore, 2000); assert.ok(molto.avvisi.some(a => /Troppo luminoso per 30 s/.test(a) && /×2000/.test(a)), "avviso con il tempo vero"); assert.ok(!/^30 s$/.test(molto.valori.t), "il tempo mostrato non e' quello irraggiungibile"); }
  // luce scarsa: senza filtro e' gia' piu' lungo del voluto o il filtro non arriva a x2
  const buio = nd(18 * 60 + 40, { ndTempo: 2 }); assert.ok(!buio.nd && !buio.montare.includes("ND"), "al buio niente filtro"); assert.ok(buio.righe.some(r => /Senza filtro il tempo è già 1,6 s/.test(r) && /parte da ×2/.test(r)), "dice che il filtro parte da x2: " + JSON.stringify(buio.righe));
  const lungo = nd(18 * 60 + 40, { ndTempo: 1 }); assert.ok(!lungo.nd && lungo.righe.some(r => /Non serve il filtro/.test(r)), "senza filtro e' gia' piu' del voluto");
  const senza = nd(10 * 60, { nd: false }); assert.ok(senza.avvisi.some(a => /Senza filtro ND/.test(a)) && !senza.nd, "filtro spento: avvisa come prima");
  const ndtBrutto = nd(10 * 60, { ndTempo: 7 }); assert.equal(ndtBrutto.nd.tempoVoluto, 2, "tempo non valido: torna a 2 s"); assert.equal(nd(10 * 60, { ndTempo: "boh" }).nd.tempoVoluto, 2);
  // 26 mm: banda scura a X con il filtro molto chiuso; con gli altri obiettivi no
  assert.ok(nd(10 * 60, { ndTempo: 2 }).righe.some(r => /banda scura a X/.test(r)), "26 mm, filtro chiuso: avviso"); assert.ok(!nd(18 * 60 + 10, { ndTempo: 2 }).righe.some(r => /banda scura/.test(r)), "filtro aperto: niente avviso"); assert.ok(!nd(10 * 60, { ndTempo: 2, obiettivo: "50" }).righe.some(r => /banda scura/.test(r)), "50 mm: niente avviso");
  // il telefono e gli altri scenari non cambiano
  for (const s of X.SCENARI.filter(s => s.id !== "acqua")) { const a = X.consiglio(s.id, ctx("2027-01-02", "Udaipur", 17 * 60, { setup: "z7", obiettivo: "26", cavalletto: true, nd: true, ndTempo: 30 })), b = X.consiglio(s.id, ctx("2027-01-02", "Udaipur", 17 * 60, { setup: "z7", obiettivo: "26", cavalletto: true, nd: true })); assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), s.id + ": ndTempo non cambia gli altri scenari"); }
  const tel = X.consiglio("acqua", ctx("2027-01-02", "Udaipur", 10 * 60, { setup: "tel", nd: true, ndTempo: 30 })); assert.equal(tel.valori, null); assert.ok(!tel.nd && !/×|ND/.test(tel.righe.join(" ")), "telefono: niente filtro");
  // il filtro non esce mai dall'intervallo, in tutte le combinazioni
  let n = 0; for (const l of F.LUOGHI()) for (const g of F.TUTTI()) for (const m of [300, 420, 600, 780, 960, 1040, 1080, 1110, 1140]) for (const t of X.TEMPI_ND) for (const o of ["26", "50", "70180"]) { const r = X.consiglio("acqua", ctx(g.data, l, m, { setup: "z7", obiettivo: o, cavalletto: true, nd: true, ndTempo: t })); if (r.nd) { assert.ok(r.nd.fattore >= 2 && r.nd.fattore <= 2000, [l, g.data, m, t, o, r.nd.fattore].join(" ")); assert.ok(r.valori.t && !/undefined|NaN/.test(JSON.stringify(r)), [l, g.data, m, t].join(" ")); n++; } } assert.ok(n > 1000, "combinazioni con il filtro: " + n);
});

test("v127 fuoco: iperfocale e profondita' di campo (formule esatte, verificate con il cerchio di sfocatura), per scenario, distanza, focale e nitidezza; stelle, Luna e telefono non hanno il blocco", () => {
  const sfoc = (f, N, s, x) => f * f / N * Math.abs(x - s) / (x * (s - f));
  // formule: ai due limiti il cerchio di sfocatura e' esattamente c
  for (const [f, N, s, c] of [[50, 8, 3000, 0.025], [26, 8, 3000, 0.025], [135, 5.6, 5000, 0.025], [180, 2.8, 2000, 0.025], [50, 1.8, 500, 0.0087], [70, 11, 10000, 0.025]]) { const p = X.profondita(f, N, s, c); assert.ok(Math.abs(sfoc(f, N, s, p.vicino) - c) < 1e-9, [f, N, s, "vicino"].join(" ")); if (p.lontano !== Infinity) assert.ok(Math.abs(sfoc(f, N, s, p.lontano) - c) < 1e-9, [f, N, s, "lontano"].join(" ")); assert.ok(p.vicino < s && p.lontano > s, "il soggetto sta dentro la zona nitida"); }
  assert.equal(Math.round(X.iperfocale(50, 8, 0.025)), 12550); assert.equal(Math.round(X.iperfocale(26, 8, 0.025)), 3406); assert.ok(Math.abs(X.cocPixel() - 0.0087) < 1e-9, "al 100% = 2 pixel = 0,0087 mm");
  const H = X.iperfocale(26, 8, 0.025), pH = X.profondita(26, 8, H, 0.025); assert.equal(pH.lontano, Infinity, "a fuoco sull'iperfocale: fino all'infinito"); assert.ok(Math.abs(pH.vicino - H / 2) < 1e-6, "a fuoco sull'iperfocale il limite vicino e' esattamente H/2");
  assert.equal(X.profondita(50, 8, 40, 0.025), null, "soggetto piu' vicino della focale: niente"); assert.equal(X.profondita(0, 8, 3000, 0.025), null); assert.equal(X.profondita(50, 0, 3000, 0.025), null); assert.equal(X.iperfocale(50, 8, 0), null);
  // piu' chiuso = piu' profondita'; piu' lungo = meno; piu' vicino = meno
  assert.ok(X.profondita(50, 11, 3000, .025).dof > X.profondita(50, 4, 3000, .025).dof); assert.ok(X.profondita(135, 5.6, 5000, .025).dof < X.profondita(70, 5.6, 5000, .025).dof); assert.ok(X.profondita(50, 4, 1000, .025).dof < X.profondita(50, 4, 3000, .025).dof); assert.ok(X.profondita(50, 4, 3000, X.cocPixel()).dof < X.profondita(50, 4, 3000, .025).dof, "al 100% la zona e' piu' corta");
  // testo
  assert.deepEqual([300, 450, 999, 1000, 2400, 10000, 12550, 150000, 1330000, Infinity].map(a => X.fmtDist(a)), ["30 cm", "45 cm", "1 m", "1 m", "2,4 m", "10 m", "13 m", "150 m", "1,3 km", "all'infinito"]); assert.equal(X.fmtDist(1970, true), "197 cm"); assert.equal(X.fmtDist(-1), ""); assert.equal(X.fmtDist(NaN), "");
  const F5 = (sc, o, n, d, c, fo) => X.fuoco(sc, o, n, d, c, fo);
  const a = F5("dorata", "70180", "f/5,6", 5, "norm", 135); assert.equal(a.testa, "70-180 mm a 135 mm · f/5,6"); assert.equal(a.riga, "A 5 m: nitido da 4,8 m a 5,2 m (zona nitida 37 cm)."); assert.ok(a.iper.includes("130 m") && a.iper.includes("65 m all'infinito")); assert.equal(a.zoom, true);
  assert.equal(F5("dorata", "70180", "f/5,6", 5, "norm", 70).focale, 70); assert.equal(F5("dorata", "70180", "f/5,6", 5, "norm", 999).focale, 135, "focale non valida: quella di riferimento dello scenario"); assert.equal(F5("strada", "50", "f/4", 3, "norm", 180).focale, 50, "il 50 mm e' fisso: la focale scelta non conta");
  const s = F5("strada", "50", "f/4", 3, "norm"); assert.equal(s.testa, "50 mm · f/4"); assert.equal(s.zoom, false); assert.ok(s.riga.startsWith("A 3 m: nitido da 2,7 m a 3,4 m")); const pix = F5("strada", "50", "f/4", 3, "pix"); assert.ok(pix.dof < s.dof && /Al 100%/.test(pix.nota) && /2 pixel/.test(pix.nota) && s.nota.includes("0,025"));
  const a26 = F5("architettura", "26", "f/8", 10, "norm"); assert.equal(a26.riga, "A 10 m: nitido da 2,5 m all'infinito."); assert.equal(a26.lontano, Infinity); assert.ok(!a26.riga.includes("zona nitida"), "con l'infinito niente «zona nitida»");
  assert.ok(/soli \d+ mm/.test(F5("strada", "50", "f/1,8", 0.5, "norm").riga) && /\d+ cm a \d+ cm/.test(F5("dorata", "70180", "f/5,6", 2, "norm", 135).riga) && F5("dorata", "70180", "f/5,6", 5, "norm", 180).riga.includes("490 cm a 511 cm") && F5("strada", "50", "f/4", 3, "norm").riga.includes("2,7 m a 3,4 m"), "zone sotto i 30 cm: cm o mm, mai «2 m a 2 m»; sopra: metri con un decimale");
  assert.ok(F5("acqua", "26", "f/16", 10, "norm").diffr.includes("diffrazione") && F5("acqua", "26", "f/11", 10, "norm").diffr.includes("diffrazione") && F5("acqua", "26", "f/8", 10, "norm").diffr === "", "f/11 e oltre: avviso sulla diffrazione");
  assert.equal(X.DIST_SCENARIO.strada, 3); assert.equal(F5("dorata", "70180", "f/5,6", undefined, "norm", 135).dist, 5, "distanza di partenza per scenario"); assert.equal(F5("dorata", "70180", "f/5,6", 7, "norm", 135).dist, 5, "distanza non in lista: quella di partenza");
  for (const sc of ["stelle", "luna", "inesistente"]) assert.equal(F5(sc, "26", "f/2,8", 3, "norm"), null, sc + ": all'infinito, niente blocco"); for (const n of ["boh", "", null, undefined, "f/0", "f/-2"]) assert.equal(F5("strada", "50", n, 3, "norm"), null, "diaframma " + n);
  assert.ok(F5("strada", "boh", "f/4", 3, "norm").testa.startsWith("50 mm"), "obiettivo sconosciuto: quello consigliato dallo scenario");
  // schermata
  const IST = (d, h, m) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m) - 330 * 60000, MSf = IST("2027-01-02", 17, 25);
  const H2 = (v, o) => F.html(MSf, n => "", null, v, Object.assign({ modo: "scatto", luogo: "Udaipur", ora: 1045 }, o)), blocco = h => { const i = h.indexOf(">Messa a fuoco<"); return i < 0 ? "" : h.slice(i, h.indexOf("</div></div>", h.indexOf("fc-coc", i)) + 12); }, pos = (h, q) => h.indexOf(q);
  const d = H2("tommaso", { scenario: "dorata" }); assert.ok(pos(d, ">Scenario<") < pos(d, ">Messa a fuoco<") && pos(d, ">Messa a fuoco<") < pos(d, ">Attrezzatura<") && pos(d, ">Attrezzatura<") < pos(d, ">Consigli<"), "ordine: Scenario, Messa a fuoco, Attrezzatura, Consigli");
  assert.equal((d.match(/data-fc-dist="/g) || []).length, 7); assert.ok(d.includes('data-fc-dist="5" aria-pressed="true"') && d.includes('data-fc-coc="norm" aria-pressed="true"') && d.includes('data-fc-foc="135" aria-pressed="true"'), "partenza: 5 m, normale, 135 mm"); assert.equal((d.match(/data-fc-foc="/g) || []).length, 4);
  assert.ok(!H2("tommaso", { scenario: "strada" }).includes("data-fc-foc"), "il 50 mm non ha la scelta della focale"); assert.ok(H2("tommaso", { scenario: "strada", obiettivo: "70180" }).includes("data-fc-foc"), "il 70-180 si'");
  for (const sc of ["stelle", "luna"]) assert.ok(!H2("tommaso", { scenario: sc, ora: sc === "stelle" ? 1260 : 1320 }).includes(">Messa a fuoco<"), sc + ": niente blocco"); assert.ok(!H2("tommaso", { scenario: "dorata", setup: "tel" }).includes(">Messa a fuoco<"), "telefono: niente blocco");
  for (const v of ["generica", "android"]) assert.ok(!H2(v, { scenario: "dorata" }).includes("data-fc-dist"), v + ": niente blocco"); assert.ok(!F.html(MSf, n => "", null, "tommaso").includes("data-fc-dist"), "pagina Giorno: niente");
  const ap = H2("tommaso", { scenario: "dorata", distanza: 2, coc: "pix", focale: 180 }); assert.ok(ap.includes('data-fc-dist="2" aria-pressed="true"') && ap.includes('data-fc-coc="pix" aria-pressed="true"') && ap.includes('data-fc-foc="180" aria-pressed="true"') && ap.includes("70-180 mm a 180 mm"), "le scelte arrivano alla scheda");
  for (const bad of [{ distanza: 7 }, { distanza: "x" }, { coc: "boh" }, { focale: 99 }, { focale: NaN }]) { const h = H2("tommaso", Object.assign({ scenario: "dorata" }, bad)); assert.ok(h.includes("data-fc-dist") && !/undefined|NaN/.test(h), JSON.stringify(bad)); }
  // il blocco non rompe nessuno scenario, utente, ora
  let n = 0; for (const v of ["tommaso", "generica", "android"]) for (const sc of X.SCENARI.map(s => s.id)) for (const ora of [180, 420, 600, 1000, 1060, 1100, 1260]) for (const dist of [undefined, 0.5, 20]) { const h = H2(v, { scenario: sc, ora, distanza: dist, nd: ora % 2 === 0 }); assert.ok(!/undefined|NaN|Infinity/.test(h.replace(/data-[a-z-]*="undefined"/g, "")), [v, sc, ora].join(" ")); assert.equal((h.match(/data-fc-dist="[\d.]+" aria-pressed="true"/g) || []).length, h.includes("data-fc-dist") ? 1 : 0); n++; } assert.equal(n, 441);
  const ui = src("foto-ui.js"); for (const q of ['closest("[data-fc-dist]")', 'closest("[data-fc-coc]")', 'closest("[data-fc-foc]")', "distanza: Number(di.dataset.fcDist)", 'coc: co.dataset.fcCoc === "pix" ? "pix" : "norm"', "focale: Number(fo.dataset.fcFoc)", "obiettivo: undefined, distanza: undefined, focale: undefined", "obiettivo: ob.dataset.fcObi, focale: undefined"]) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"); for (const q of [".fc-dist{display:grid;grid-template-columns:repeat(7,minmax(0,1fr))", ".fc-coc{display:grid;grid-template-columns:1fr 1fr", ".fc-foc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))", ".fc-fu-r{margin:0;font-size:var(--t-body)"]) assert.ok(css.includes(q), "css: " + q);
});

test("v129 distanze: sette numeri in metri su una riga (la parola «metri» una volta sopra), ognuno con il nome completo per chi usa la voce; il tocco e la scelta non cambiano", () => {
  const IST = (d, h, m) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m) - 330 * 60000, MSf = IST("2027-01-02", 17, 25);
  const h = F.html(MSf, n => "", null, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 1045, scenario: "dorata" }), blocco = h.slice(h.indexOf("fc-dist-c"), h.indexOf("</div>", h.indexOf('class="fc-dist"')));
  assert.ok(blocco.startsWith('fc-dist-c">Distanza del soggetto, in metri</small>'), "etichetta sopra");
  assert.deepEqual([...blocco.matchAll(/data-fc-dist="([\d.]+)"[^>]*aria-label="([^"]+)">([^<]+)<\/button>/g)].map(m => [m[1], m[2], m[3]]), [["0.5", "50 cm", "0,5"], ["1", "1 m", "1"], ["2", "2 m", "2"], ["3", "3 m", "3"], ["5", "5 m", "5"], ["10", "10 m", "10"], ["20", "20 m", "20"]]);
  assert.ok(blocco.includes('data-fc-dist="5" aria-pressed="true"') && (blocco.match(/aria-pressed="true"/g) || []).length === 1, "una sola distanza scelta (5 m)");
  assert.ok(!/ m<\/button>|cm<\/button>/.test(blocco), "i tasti hanno solo il numero");
  const css = src("app.css"); assert.ok(css.includes(".fc-dist{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}"), "regola nuova"); assert.ok(css.lastIndexOf(".fc-dist{display:grid") > css.indexOf(".fc-dist{display:flex;flex-wrap:wrap"), "la regola a griglia viene dopo quella vecchia a capo (a parita' di forza vince l'ultima)"); assert.ok(css.indexOf("v129: le sette distanze") > css.indexOf(".fc button{min-height:44px;padding:0 14px"), "dopo la regola generale dei tasti: vince quella nuova");
});
