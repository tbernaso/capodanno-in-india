const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
test("v68 hotel: nessun indirizzo ne' telefono degli hotel nei file pubblici dell'app (stanno in Supabase, riga riservata k-hotel)", () => {
  const privati = ["35009388", "9413866033", "2614418", "9680181111", "9828284646", "7300815001", "2508465", "2719 Bank Street", "Pushkarana Bera", "Loco Shed Road", "Vaishali Nagar", "Taj East Gate Road", "Mall Road"];
  for (const f of fs.readdirSync(A).filter(x => /\.(js|html|css)$/.test(x))) { const t = src(f); for (const p of privati) assert.ok(!t.includes(p), f + ": " + p); }
});
test("v68 hotel: il Kit mostra indirizzo, «Chiama» e «Mostra all'autista» solo se i dati ci sono; la pagina per l'autista usa il testo hindi", () => {
  const ap = src("app.js"); for (const k of ["const hotelHtml", "kit-ind", "Mostra all’autista", "data-kit-hi", "Sos.telHref", "${sez === \"k-hotel\" ? hotelHtml(ex) : \"\"}"]) assert.ok(ap.includes(k), k);
  assert.ok(ap.includes('if (!ex || !ex.ind) return "";'), "senza dati (non ancora scaricati) non si mostra niente di piu'");
  const sos = src("sos.js"); assert.ok(/API = \{[^}]*telHref/.test(sos));
});
test("v68 hotel: lo script SQL ha i 7 hotel con i campi giusti, un numero con +91, il testo hindi; non cancella niente", () => {
  const q = fs.readFileSync("/mnt/data/supabase-hotel.sql", "utf8"), j = JSON.parse(/\$j\$(.*?)\$j\$/s.exec(q)[1]);
  assert.equal(j.id, "k-hotel"); const con = j.voci.filter(v => v[2]); assert.equal(con.length, 7); assert.equal(j.voci.length, 8);
  for (const v of con) { assert.ok(/^\+91/.test(v[2].tel) && /^https:\/\/www\.google\.com\/maps\//.test(v[2].u) && /[\u0900-\u097F]/.test(v[2].hi) && v[2].ind.length > 20, v[0]); }
  assert.ok(/on conflict \(id\) do update/.test(q) && !/delete from|drop table|truncate/i.test(q));
});
