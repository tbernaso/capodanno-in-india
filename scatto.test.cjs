const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A_ = "/mnt/data/app/", src = n => fs.readFileSync(A_ + n, "utf8");
globalThis.Astro = require(A_ + "astro.js"); globalThis.Oggi = require(A_ + "oggi.js"); const F = require(A_ + "fotoluce.js"), Astro = globalThis.Astro;
test("v109 scatto: i luoghi sono tutte e 8 le tappe; il luogo di partenza e' dove ci si trova al tramonto (in volo: dove ci si sveglia, e Delhi nei giorni senza tappa)", () => {
  assert.deepEqual(F.LUOGHI(), ["Delhi", "Jaisalmer", "Jodhpur", "Ranakpur", "Udaipur", "Jaipur", "Agra", "Varanasi"]);
  assert.equal(F.luogoDelGiorno("2026-12-28"), "Jaisalmer"); assert.equal(F.luogoDelGiorno("2027-01-02"), "Udaipur"); assert.equal(F.luogoDelGiorno("2027-01-06"), "Agra"); assert.equal(F.luogoDelGiorno("2027-01-10"), "Delhi"); assert.equal(F.luogoDelGiorno("2026-12-25"), "Delhi"); assert.equal(F.luogoDelGiorno("2030-01-01"), "Delhi");
  for (const d of F.TUTTI().map(g => g.data)) assert.ok(F.LUOGHI().includes(F.luogoDelGiorno(d)), d);
});
test("v109 scatto: l'ora di partenza e' SEMPRE l'ora attuale in India (fuso +5:30), a passi di 5 minuti, per qualsiasi giorno", () => {
  assert.equal(F.oraAttuale(Date.UTC(2026, 11, 29, 3, 30)), 540, "03:30 UTC = 09:00");
  assert.equal(F.oraAttuale(Date.UTC(2026, 11, 29, 3, 33)), 540, "09:03 -> 09:00"); assert.equal(F.oraAttuale(Date.UTC(2026, 11, 29, 3, 35)), 545);
  assert.equal(F.oraAttuale(Date.UTC(2026, 11, 29, 18, 29)), 1435, "23:59 -> 23:55"); assert.equal(F.oraAttuale(Date.UTC(2026, 11, 29, 18, 30)), 0, "00:00 del giorno dopo in India");
  assert.equal(F.oraAttuale(Date.UTC(2027, 0, 5, 20, 0)), 90, "01:30 del 6/1"); assert.ok(Number.isInteger(F.oraAttuale()) && F.oraAttuale() % 5 === 0, "senza argomento usa Date.now()");
});
test("v109 scatto: le cinque scorciatoie sono in ordine di orario e coincidono con la luce del giorno (tramonto = tramonto, buio = inizio buio vero)", () => {
  const c = Oggi.CITTA.Udaipur, L = Astro.luce(c[0], c[1], "2027-01-02", Oggi.TZ), s = F.scorciatoie("2027-01-02", "Udaipur");
  assert.deepEqual(s.map(x => x.k), ["alba", "dorata", "tramonto", "blu", "buio"]); assert.deepEqual(s.map(x => x.t), ["Alba", "Dorata", "Tramonto", "Blu", "Buio"]);
  for (let i = 1; i < s.length; i++) assert.ok(s[i].m > s[i - 1].m, "in ordine: " + s.map(x => x.m)); for (const x of s) assert.ok(x.m % 5 === 0 && x.m >= 0 && x.m < 1440, x.k);
  const per = k => s.find(x => x.k === k).m; assert.ok(Math.abs(per("alba") - L.alba) <= 2.5 && Math.abs(per("tramonto") - L.tramonto) <= 2.5 && Math.abs(per("buio") - L.notteInizio) <= 2.5, "orari delle scorciatoie");
  assert.ok(per("dorata") >= L.oroSera[0] - 2.5 && per("dorata") <= L.oroSera[1] + 2.5 && per("blu") >= L.bluSera[0] - 2.5 && per("blu") <= L.bluSera[1] + 2.5, "dorata e blu cadono dentro le loro fasce");
  assert.deepEqual(F.scorciatoie("2027-01-02", "Atlantide"), []); assert.deepEqual(F.scorciatoie("boh", "Udaipur"), []);
  for (const l of F.LUOGHI()) for (const g of F.TUTTI()) { const x = F.scorciatoie(g.data, l); assert.equal(x.length, 5, l + " " + g.data); }
});
test("v109 scatto: ogni scorciatoia porta nella fascia di luce giusta (dorata -> luce dorata, blu -> ora blu, buio -> crepuscolo o notte, alba/tramonto -> sole al bordo)", () => {
  const per = (k, l, d) => F.scorciatoie(d, l).find(x => x.k === k).m;
  for (const [l, d] of [["Delhi", "2026-12-27"], ["Jaisalmer", "2026-12-29"], ["Varanasi", "2027-01-08"], ["Jaipur", "2027-01-04"]]) {
    assert.equal(F.scatto(d, l, per("dorata", l, d)).luce, "dorata", l + " dorata"); assert.equal(F.scatto(d, l, per("blu", l, d)).luce, "blu", l + " blu");
    assert.ok(["crepuscolo", "notte"].includes(F.scatto(d, l, per("buio", l, d)).luce), l + " buio: " + F.scatto(d, l, per("buio", l, d)).luce);
    for (const k of ["alba", "tramonto"]) assert.ok(F.scatto(d, l, per(k, l, d)).luce === "dorata", l + " " + k);
  }
});
test("v109 scatto: testi in italiano per Sole e Luna (altezza, punto cardinale, gradi), fase della Luna, segno sulla barra; dati sbagliati danno null senza errori", () => {
  const x = F.scatto("2027-01-02", "Udaipur", 17 * 60 + 45);
  assert.equal(x.ora, "17:45"); assert.equal(x.luce, "dorata"); assert.equal(x.luceNome, "luce dorata"); assert.match(x.sole, /^\d+° sopra l'orizzonte · verso [NESO]{1,3} \(\d+°\)$/); assert.equal(x.sole, "2° sopra l'orizzonte · verso OSO (244°)");
  assert.equal(x.luna, "sotto l'orizzonte"); assert.equal(x.lunaFase, "Luna calante · 24%"); assert.equal(x.lunaDati.crescente, false); assert.equal(x.segno, 68.8, "17:45 sulla barra 04:00-24:00");
  const n = F.scatto("2027-01-07", "Varanasi", 3 * 60); assert.equal(n.luce, "notte"); assert.match(n.sole, /^sotto l'orizzonte \(\d+°\)$/); assert.equal(n.soleSopra, false);
  const l = F.scatto("2026-12-26", "Delhi", 23 * 60); assert.equal(l.lunaSopra, true); assert.match(l.luna, /^\d+° sopra l'orizzonte · verso [NESO]{1,3} \(\d+°\)$/, "26/12 alle 23: la Luna (90%) e' alta");
  assert.equal(F.scatto("2027-01-02", "Udaipur", 0).segno, 0); assert.equal(F.scatto("2027-01-02", "Udaipur", 1435).segno, 99.6, "23:55 sulla barra 04:00-24:00: il cursore si ferma a 23:55, non arriva al 100%");
  for (const bad of [["2027-01-02", "Atlantide", 600], ["2030-05-05", "Delhi", 600], ["2027-01-02", "Udaipur", 1440], ["2027-01-02", "Udaipur", -5], ["2027-01-02", "Udaipur", NaN], ["boh", "Delhi", 600], [undefined, undefined, undefined]]) assert.equal(F.scatto(...bad), null, JSON.stringify(bad));
  for (const l2 of F.LUOGHI()) for (let m = 0; m < 1440; m += 55) { const s = F.scatto("2026-12-30", l2, m); assert.ok(s && !/undefined|NaN|null/.test(JSON.stringify(s)), l2 + " " + m); }
  assert.match(F.NOTA_SCATTO, /mezzo grado/);
});
test("v109 scatto: nessun dato privato; in modo Giorno la pagina Foto non cambia", () => {
  assert.ok(!/ricevut|prenota|\u20ac|IndiGo|Air India|Amex|Allianz/i.test(src("fotoluce.js")), "dato privato in fotoluce.js");
  const h = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-02", "tommaso"); assert.ok(!/data-fs=/.test(h), "in modo Giorno i comandi di «Il mio scatto» non ci sono"); assert.equal((h.match(/ data-fl="/g) || []).length, 16);
});
