const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), D = require(A + "utile-dati.js");
test("v84 salute: nessuna parola «medico» nella sezione (dati e schermata), niente domande al medico ne' antibiotico con nome, nessun dato privato", () => {
  const s = D.salute; assert.equal(s.consultato, "2026-12-16"); assert.equal(s.vaccini.length, 7); assert.ok(!("domande" in s) && !("avviso" in s));
  for (const v of s.vaccini) { assert.ok(v.nome && v.racc && v.tempo && v.fonte && ["alta", "media"].includes(v.conf), v.nome); assert.equal(typeof v.senso, "boolean"); }
  const tutto = JSON.stringify(s); assert.ok(!/medic/i.test(tutto), "«medic…» nei dati"); assert.ok(!/azitromicina|macrolid|chinolon|antibiotic/i.test(tutto), "nessun antibiotico");
  assert.ok(!/colera|polio|influenza/i.test(s.vaccini.map(v => v.nome).join(" ")), "voci a bassa confidenza escluse"); assert.ok(!/AI\d{3,4}|6E ?\d{3,4}|\+91|Amex|Platinum/i.test(tutto), "niente di privato");
  assert.match(s.stomaco.allarme, /assistenza sanitaria/);
});
test("v84 salute: la schermata non ripete la frase per ogni vaccino (due gruppi: in tempo / non in tempo), testi con esc()", () => {
  const u = src("utile.js"), h = u.slice(u.indexOf("function htmlSalute"), u.indexOf("function html() {"));
  assert.ok(!/medic/i.test(h) && !/Ha ancora senso|A pochi giorni dalla partenza non fa/.test(h), "frase doppia o «medico» nella schermata");
  assert.ok(h.includes("Vaccinazioni: sei ancora in tempo") && h.includes("Non fanno in tempo a proteggerti del tutto") && h.includes("filter(v => v.senso)") && h.includes("filter(v => !v.senso)"));
  assert.ok(!/\$\{(s|v|x)\.(nome|racc|tempo|nota|fonte|fonti|testo|allarme|mascherina)\}/.test(h), "interpolazione senza esc()");
  assert.ok(u.includes('sezione("salute", "croce", "Salute", "vaccini, stomaco, aria e morsi"') && u.indexOf('sezione("pianob"') < u.indexOf('sezione("salute"') && u.indexOf('sezione("salute"') < u.indexOf('sezione("prezzi"'));
});
test("v85 voli: tutti e sei con orari e terminal dalle prenotazioni (28/12 IndiGo 6E 6677 A321, 3/01 IndiGo 6E 7182, rientro con orario cambiato); nessuno «da confermare»; codici ancora nascosti", () => {
  const sql = fs.readFileSync("/mnt/data/supabase-voli.sql", "utf8"), j = JSON.parse(/\$j\$(\{.*?\})\$j\$/s.exec(sql)[1]), v = p => j.voci.find(x => x[0].startsWith(p));
  const aerei = j.voci.filter(x => x[2].i === "aereo"); assert.equal(aerei.length, 6, "andata (2) + interni (3) + rientro (1)");
  const d28 = v("Interno · lun 28/12"), d3 = v("Interno · dom 3/01"), r = v("Rientro · dom 10/01"), baku = v("Andata · ven 25/12 → sab 26/12");
  assert.match(d28[1], /IndiGo 6E 6677 \(Airbus A321\)/); assert.match(d28[1], /Delhi T1 13:15 → Jaisalmer 14:55/); assert.equal(d28[2].t, undefined);
  assert.match(d3[1], /IndiGo 6E 7182/); assert.match(d3[1], /Jaipur T2 16:35/); assert.match(d3[1], /classe SM/); assert.equal(d3[2].t, undefined);
  assert.match(baku[1], /J257[\s\S]*Baku T1 21:30 → Delhi T3 03:15/); assert.match(v("Scalo a Baku")[0], /3h 05m/);
  assert.match(r[1], /13:25 o 13:45/); assert.match(r[1], /19:15 o 19:25/); assert.equal(r[2].k, "av"); assert.ok(!/Durata/.test(r[1]));
  assert.equal(j.voci.filter(x => x[2].k === "cf").length, 0); assert.ok(sql.includes("'DA-INSERIRE'::text as azal"), "codici di prenotazione ancora da inserire");
});
test("v85 «Da chiudere»: 10 punti, l'ultimo e' l'orario del rientro; nei file pubblici nessun numero di volo ne' orario di volo", () => {
  const sb = { window: {} }; require("node:vm").createContext(sb); require("node:vm").runInContext(src("piano-dati.js"), sb); const k = sb.window.PIANO.kit.find(x => x.id === "k-aperti");
  assert.equal(k.voci.length, 10); assert.match(k.voci[9][0], /^10 · Orario del rientro/); assert.ok(!/Compagnia del volo|Orario del volo Baku/.test(JSON.stringify(k)));
  assert.ok(!/\b(J2|6E|AI)\s?\d{3,4}\b/.test(JSON.stringify(k)) && !/13:25|13:45|19:15|19:25/.test(JSON.stringify(k)));
});

test("v86 voli: QUATTRO prenotazioni (andata, Delhi-Jaisalmer, Udaipur-Jaipur, rientro con la notte a Delhi), un codice ciascuna; la catena di sostituzione le copre tutte", () => {
  const sql = fs.readFileSync("/mnt/data/supabase-voli.sql", "utf8"), blocchi = [...sql.matchAll(/\$j\$(.*?)\$j\$/gs)].map(m => m[1]), k = blocchi[0];
  const nel = [...new Set(k.match(/§\w+§/g))].sort(); assert.equal(JSON.stringify(nel), JSON.stringify(["§AI_RIE§", "§AZAL§", "§IG_JAI§", "§IG_JSA§"]));
  const colonne = [...sql.match(/with codici as \((.*?)\)\n/s)[1].matchAll(/ as (\w+)/g)].map(m => m[1]); assert.equal(JSON.stringify(colonne), JSON.stringify(["azal", "ig_jsa", "ig_jai", "ai_rie"]));
  for (const [ph, col] of [["§AZAL§", "azal"], ["§IG_JSA§", "ig_jsa"], ["§IG_JAI§", "ig_jai"], ["§AI_RIE§", "ai_rie"]]) assert.ok(sql.includes(`'${ph}', c.${col})`), ph + " non e' sostituito");
  assert.equal((sql.match(/replace\(/g) || []).length, 4, "quattro replace"); assert.equal(sql.split("DA-INSERIRE'::text").length - 1, 4);
  let p = k; for (const ph of nel) p = p.split(ph).join("XY12"); assert.ok(!/§/.test(p)); const j = JSON.parse(p), cod = j.voci.find(x => x[0].startsWith("Codici"))[1]; assert.equal(cod.split("\n").length, 4);
  const v = j.voci.find(x => x[0].startsWith("Rientro · sab 9/01")), r = j.voci.find(x => x[0].startsWith("Rientro · dom 10/01"));
  assert.ok(v && /Stessa prenotazione del volo di rientro del 10\/01/.test(v[1]) && /bagaglio va fino a Milano/.test(v[1]) && !/Prenotato da voi/.test(v[1])); assert.match(r[1], /Stessa prenotazione del volo di Varanasi del 9\/01/);
  assert.equal(j.valore, "6 voli · 4 prenotazioni"); assert.equal(j.voci.filter(x => x[2].i === "aereo").length, 6);
});
