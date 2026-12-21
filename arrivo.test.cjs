/* v164 · messaggio dell'agenzia: accoglienza in aeroporto (numero SOLO nei dati riservati), «Arrivo 26.12» risolto, tempi di autista e treno */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), A_ = __dirname + "/";
const src = f => fs.readFileSync(path.join(__dirname, f), "utf8");
globalThis.window = globalThis; globalThis.Astro = require(A_ + "astro.js"); const O = require(A_ + "oggi.js"); globalThis.Oggi = O; const M = require(A_ + "motore.js"); globalThis.Motore = M;
const S = require(A_ + "sos.js"), P = JSON.parse(src("piano-dati.js").split("=").slice(1).join("=").trim().replace(/;$/, ""));
const sql = fs.readFileSync("/mnt/data/supabase-contatti.sql", "utf8"), riga = JSON.parse(/\$j\$(\{.*\})\$j\$/s.exec(sql)[1]);
test("v164 contatti: lo SQL e' valido, accoglienza e referente hanno il numero (con WhatsApp), gli altri restano segnaposto (e quindi nascosti)", () => {
  assert.equal(riga.id, "k-contatti"); assert.equal(riga.voci.length, 6); assert.equal(riga.valore, "6 contatti"); assert.match(sql, /on conflict \(id\) do update/);
  assert.deepEqual(riga.voci.map(v => v[0]), ["Assistenza 24 ore", "Ajay · agenzia", "Accoglienza in aeroporto", "Guida", "Autista", "Agenzia · ufficio"]);
  const comp = riga.voci.filter(v => v[2].tel !== "DA-INSERIRE"); assert.equal(comp.length, 2); assert.deepEqual(comp.map(v => v[0]), ["Assistenza 24 ore", "Accoglienza in aeroporto"]); assert.equal(comp[0][2].tel.replace(/\s/g, ""), "+919693214663"); assert.equal(comp[1][2].tel.replace(/\s/g, ""), "+918233818776");
  for (const v of riga.voci) assert.ok(v[1].length <= 200 && v[1].length > 10, v[0] + ": descrizione"); assert.ok(/WhatsApp/.test(riga.voci[0][1]) && /un giorno prima/.test(riga.voci[4][1]));
  const c = S.contattiTour({ "k-contatti": riga }); assert.equal(c.length, 2, "i segnaposto non si vedono"); assert.equal(c[0].nome, "Assistenza 24 ore"); assert.equal(c[0].href, "tel:+919693214663"); assert.equal(c[0].wa, "https://wa.me/919693214663"); assert.equal(c[0].tel, "+91 96932 14663"); assert.equal(c[1].nome, "Accoglienza in aeroporto"); assert.equal(c[1].href, "tel:+918233818776"); assert.equal(c[1].wa, "https://wa.me/918233818776"); assert.equal(c[1].tel, "+91 82338 18776");
  const ctl = fs.readFileSync("/mnt/data/supabase-controllo.sql", "utf8"); assert.ok(ctl.includes("6 su 6 compilati") && ctl.includes("oggi 2 su 6"));
});
test("v164 privacy: il numero e i nomi delle persone dell'agenzia non stanno in nessun file pubblico dell'app", () => {
  for (const f of fs.readdirSync(A_).filter(x => /\.(js|html|css|json|webmanifest)$/.test(x) && x !== "visore3d.js")) { const t = src(f); assert.ok(!/82338|18776|96932|14663|Aaipal|Ajay|Azhar/i.test(t), f + ": dato riservato nel file pubblico"); }
  const blob = JSON.stringify(P); assert.ok(!/\+\s?\d{2}\s?\d|\btel\b/i.test(blob), "nessun numero di telefono nel piano");
});
test("v164 piano: «Arrivo 26.12» e' risolto ma resta in «Da chiudere» con la stessa chiave della spunta; la scheda del 26/12 spiega l'accoglienza e le copie cartacee; quella del 6/1 il tempo dei dettagli del treno", () => {
  const k = P.kit.find(x => x.id === "k-aperti"); assert.equal(k.voci.length, 10); assert.equal(k.valore, "10 punti"); assert.equal(k.voci[1][0], "02 · Arrivo 26.12"); assert.equal(M.chiaveChiuso(k.voci[1][0]), "chiuso:arrivo-26-12");
  assert.match(k.voci[1][1], /^Risolto: all’uscita dell’aeroporto/); assert.match(k.voci[1][1], /cartello con il tuo nome/); assert.match(k.voci[1][1], /SOS/); assert.match(k.voci[1][1], /25\/12/); assert.ok(!/Scegliere come gestire/.test(JSON.stringify(k)));
  const gg = P.tappe.flatMap(t => t.giorni), a = gg.find(x => x.id === "day-2612"), t = gg.find(x => x.id === "day-0601");
  assert.equal(a.dadecidere.tag, "Accoglienza"); for (const r of [/cartello con il tuo nome/, /copie cartacee/, /itinerario definitivo/, /voucher degli hotel/, /biglietti di voli e treno/, /fattura/, /SOS/]) assert.match(a.dadecidere.testo, r);
  assert.equal(t.dadecidere.tag, "In arrivo"); assert.match(t.dadecidere.testo, /uno o due giorni prima/); assert.match(t.dadecidere.testo, /stazione/);
  assert.ok(!/Punto ancora aperto/.test(JSON.stringify(a)), "il 26/12 non dice piu' «da decidere»"); assert.equal(gg.find(x => x.id === "day-3112").dadecidere.tag, "Cena confermata", "la cena di Capodanno non cambia");
});
