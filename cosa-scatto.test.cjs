const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A_ = "/mnt/data/app/", src = n => fs.readFileSync(A_ + n, "utf8");
globalThis.Astro = require(A_ + "astro.js"); globalThis.Oggi = require(A_ + "oggi.js"); const F = require(A_ + "fotoluce.js"), X = require(A_ + "fotoattrezzatura.js");
const MS = Date.UTC(2026, 11, 29, 3, 30), H = (v, o) => F.html(MS, n => "", "2027-01-02", v, Object.assign({ modo: "scatto", luogo: "Udaipur", ora: 18 * 60 + 25 }, o));
test("v113 cosa scatto: in «Il mio scatto» c'e' la scheda con 7 scenari, setup Z7 II/Telefono, 3 obiettivi, cavalletto e ND; in modo Giorno non c'e'", () => {
  const h = H("tommaso"), g = F.html(MS, n => "", "2027-01-02", "tommaso");
  assert.equal((h.match(/data-fc-sc="/g) || []).length, 7); assert.equal((h.match(/data-fc-set="/g) || []).length, 2); assert.equal((h.match(/data-fc-obi="/g) || []).length, 3); assert.ok(h.includes("data-fc-cav") && h.includes("data-fc-nd") && h.includes("Cosa scatto"));
  assert.ok(!g.includes("data-fc"), "in modo Giorno non c'e'"); assert.equal((h.match(/data-fc-sc="\w+" aria-pressed="true"/g) || []).length, 1, "un solo scenario scelto");
  assert.ok(h.includes('data-fc-sc="blu" aria-pressed="true"'), "alle 18:25 a Udaipur (ora blu) lo scenario di partenza e' «Ora blu»"); assert.ok(h.includes('data-fc-set="z7" aria-pressed="true"') && h.includes('data-fc-obi="26" aria-pressed="true"'), "Tommaso: Z7 II e 26 mm consigliato");
});
test("v113 cosa scatto: scenario di partenza secondo il momento (notte con Luna alta = Luna, notte buia = stelle, dorata, blu, giorno = strada)", () => {
  const sp = (d, l, m) => F.scenarioPerMomento(F.scatto(d, l, m));
  assert.equal(sp("2027-01-07", "Varanasi", 22 * 60), "stelle", "Luna nuova"); assert.equal(sp("2026-12-26", "Delhi", 23 * 60), "luna", "Luna 90% alta"); assert.equal(sp("2027-01-02", "Udaipur", 17 * 60 + 45), "dorata"); assert.equal(sp("2027-01-02", "Udaipur", 18 * 60 + 25), "blu"); assert.equal(sp("2027-01-02", "Udaipur", 12 * 60), "strada"); assert.equal(F.scenarioPerMomento(null), "strada");
});
test("v113 cosa scatto: valori in tre caselle grandi (diaframma, tempo, ISO) con i numeri del consiglio; scenari fuori momento mostrano un avviso e nessun numero", () => {
  const h = H("tommaso", { scenario: "blu" }); assert.ok(/<small>Diaframma<\/small><b>f\/8<\/b>/.test(h) && /<small>ISO<\/small><b>64<\/b>/.test(h) && /<small>Tempo<\/small><b>0,[23] s<\/b>/.test(h), "ora blu a Udaipur: f/8, ISO 64");
  const st = H("tommaso", { scenario: "stelle", ora: 12 * 60 }); assert.ok(!st.includes("fc-v") && st.includes("Non è abbastanza buio"), "stelle a mezzogiorno: solo l'avviso");
  const ac = H("tommaso", { scenario: "acqua", ora: 10 * 60, nd: true }); assert.ok(ac.includes("<b>2 s</b>") && ac.includes("ND:") && ac.includes("Monta:") && ac.includes("data-fc-nd checked"), "acqua con ND: 2 s");
  const sen = H("tommaso", { scenario: "acqua", ora: 10 * 60, nd: false }); assert.ok(sen.includes("Senza filtro ND"), "senza ND avvisa"); assert.ok(h.includes("circa 2 stop"), "nota sulla stima");
});
test("v113 cosa scatto: il telefono (e la versione per Giuditta e Davide) non mostra obiettivi, ND, cavalletto, numeri o la nota sull'esposimetro", () => {
  for (const [v, o] of [["tommaso", { setup: "tel" }], ["generica", {}], ["generica", { setup: "z7" }]]) {
    const h = H(v, o), c = h.slice(h.indexOf("data-fc>")), e = c.slice(0, c.indexOf("</section>")).replace(/<div class="fc-set"[\s\S]*?<\/div>/, ""); assert.ok(!/Z7|Nikon|26 mm|50 mm|70-180|data-fc-obi|data-fc-cav|data-fc-nd|fc-v|ISO \d|1\/\d|Monta:|esposimetro/.test(e), v + " " + JSON.stringify(o) + ": " + e.replace(/<[^>]+>/g, " ").slice(0, 160)); assert.ok(e.includes("fc-r") && e.includes("data-fc-sc"), "righe e scenari ci sono");
  }
  const g = H("generica", {}); assert.ok(!g.includes("data-fc-set"), "Giuditta e Davide non scelgono l'attrezzatura"); assert.ok(H("tommaso", {}).includes("data-fc-set"), "Tommaso si");
});
test("v113 foto-ui: i comandi della scheda (scenario, setup, obiettivo, cavalletto, ND) ridisegnano solo la scheda; il cursore aggiorna anche «Cosa scatto»; la scelta si azzera uscendo da Foto", () => {
  const ui = src("foto-ui.js");
  for (const x of ['closest("[data-fc-sc]")', 'closest("[data-fc-set]")', 'closest("[data-fc-obi]")', 't.matches("[data-fc-cav]")', 't.matches("[data-fc-nd]")', "F.htmlCosaScatto(d, l, ora, cosa, versione(chiMem()))", "cosa = {};", "...cosa"]) assert.ok(ui.includes(x), "manca " + x);
  const css = src("app.css"); for (const x of [".fc{", ".fc-v{", ".fc-a{", ".fc-s{", ".fc button[aria-pressed=true]{"]) assert.ok(css.includes(x), "css " + x);
});
test("v113 cosa scatto: nessun errore ne' NaN in tutte le combinazioni di giorno, luogo, ora, scenario e setup (versione Tommaso e generica)", () => {
  let n = 0; for (const v of ["tommaso", "generica"]) for (const l of F.LUOGHI()) for (const m of [120, 420, 780, 1070, 1105, 1260]) for (const s of X.SCENARI) for (const d of ["2026-12-27", "2027-01-07"]) {
    const h = F.html(MS, n2 => "", d, v, { modo: "scatto", luogo: l, ora: m, scenario: s.id, nd: m % 2 === 0, cavalletto: m % 3 !== 0 }); assert.ok(h.includes("data-fc") && !/undefined|NaN/.test(h), [v, l, m, s.id, d].join(" ")); n++; }
  assert.ok(n >= 1000, "casi: " + n);
});

test("v113 acqua liscia: di notte (tempi lunghi) senza ND l'app NON dice che l'acqua non si liscia; di giorno si', con l'avviso", () => {
  const H2 = (m, nd) => F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto", luogo: "Jaisalmer", ora: m, scenario: "acqua", nd });
  const notte = H2(19 * 60 + 30, false); assert.ok(!notte.includes("Senza filtro ND") && notte.includes("si liscia anche senza filtro"), "notte: nessun falso avviso");
  const giorno = H2(10 * 60, false); assert.ok(giorno.includes("Senza filtro ND") && !giorno.includes("si liscia anche senza filtro"), "giorno: l'avviso c'e'");
});

test("v114 cosa scatto: obiettivi in ordine di focale (26, 50, 70-180); il filtro ND e' scritto una volta sola nel risultato; il cavalletto sta in «Monta» solo se acceso (ma l'avviso resta)", () => {
  const H3 = o => F.html(MS, n => "", "2027-01-02", "tommaso", Object.assign({ modo: "scatto", luogo: "Udaipur", ora: 10 * 60 }, o)), cosa = h => h.slice(h.indexOf("data-fc>"));
  assert.deepEqual([...cosa(H3({})).matchAll(/data-fc-obi="(\w+)"/g)].map(m => m[1]), ["26", "50", "70180"]);
  const nd = cosa(H3({ scenario: "acqua", nd: true, cavalletto: true })), ris = nd.slice(nd.indexOf("fc-ris"), nd.indexOf("fs-nota"));
  assert.equal((ris.match(/stop/g) || []).length, 1, "ND/stop una volta sola nel risultato: " + ris.replace(/<[^>]+>/g, " ")); assert.ok(/ND:<\/b> circa \d/.test(ris) && /Monta:<\/b> 26 mm f\/2\.8 · cavalletto · ND/.test(ris));
  const senza = cosa(H3({ scenario: "acqua", nd: true, cavalletto: false })); assert.ok(/Monta:<\/b> 26 mm f\/2\.8 · ND</.test(senza) && !/Monta:<\/b>[^<]*cavalletto/.test(senza), "senza cavalletto non e' in «Monta»"); assert.ok(senza.includes("Serve il cavalletto"), "l'avviso resta");
  const st = cosa(H3({ scenario: "stelle", ora: 22 * 60, cavalletto: false })); assert.ok(!/Monta:<\/b>[^<]*cavalletto/.test(st) && st.includes("Senza cavalletto"), "stelle senza cavalletto");
  const st2 = cosa(H3({ scenario: "stelle", ora: 22 * 60, cavalletto: true })); assert.ok(/Monta:<\/b>[^<]*cavalletto/.test(st2), "stelle con cavalletto");
  assert.match(src("app.css"), /\.fc-s\{flex-wrap:wrap;overflow:visible;margin:0;padding:0\}/, "i 7 scenari vanno a capo");
});
