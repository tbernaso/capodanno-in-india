const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A_ = "/mnt/data/app/", src = n => fs.readFileSync(A_ + n, "utf8");
globalThis.Astro = require(A_ + "astro.js"); globalThis.Oggi = require(A_ + "oggi.js"); const F = require(A_ + "fotoluce.js"), X = require(A_ + "fotoattrezzatura.js");
const MS = Date.UTC(2026, 11, 29, 3, 30), H = (v, o) => F.html(MS, n => "", "2027-01-02", v, Object.assign({ modo: "scatto", luogo: "Udaipur", ora: 18 * 60 + 25 }, o));
test("v113 cosa scatto: in «Il mio scatto» c'e' la scheda con 8 scenari, setup Z7 II/Telefono, 3 obiettivi, cavalletto e ND; in modo Giorno non c'e'", () => {
  const h = H("tommaso"), g = F.html(MS, n => "", "2027-01-02", "tommaso");
  assert.equal((h.match(/data-fc-sc="/g) || []).length, 8, "v132: 8 scenari"); assert.equal((h.match(/data-fc-set="/g) || []).length, 2); assert.equal((h.match(/data-fc-obi="/g) || []).length, 3); const hasND = s => /data-fc-nd(?![a-z])/.test(s); assert.ok(h.includes("data-fc-cav") && hasND(h) && hasND(H("tommaso", { scenario: "acqua" })) && !hasND(H("tommaso", { scenario: "stelle", ora: 22 * 60 })) && !hasND(H("tommaso", { scenario: "luna", ora: 22 * 60 })) && hasND(H("tommaso", { scenario: "lunga", ora: 600 })) && !hasND(H("tommaso", { scenario: "lunga", ora: 19 * 60 })) && h.includes("Cosa scatto"), "v133: il filtro ND e' in Attrezzatura per ritratto, paesaggio, architettura, strada e acqua; non per stelle, Luna e scie");
  assert.ok(!g.includes("data-fc"), "in modo Giorno non c'e'"); assert.equal((h.match(/data-fc-sc="\w+" aria-pressed="true"/g) || []).length, 1, "un solo scenario scelto");
  assert.ok(h.includes('data-fc-sc="paesaggio" aria-pressed="true"'), "alle 18:25 a Udaipur (ora blu) lo scenario di partenza e' «Paesaggio» (l'ora blu e' il contesto)"); assert.ok(h.includes('data-fc-set="z7" aria-pressed="true"') && h.includes('data-fc-obi="26" aria-pressed="true"'), "Tommaso: Z7 II e 26 mm consigliato");
});
test("v113 cosa scatto: scenario di partenza secondo il momento (notte con Luna alta = Luna, notte buia = stelle, dorata, blu, giorno = strada)", () => {
  const sp = (d, l, m) => F.scenarioPerMomento(F.scatto(d, l, m));
  assert.equal(sp("2027-01-07", "Varanasi", 22 * 60), "stelle", "Luna nuova"); assert.equal(sp("2026-12-26", "Delhi", 23 * 60), "luna", "Luna 90% alta"); assert.equal(sp("2027-01-02", "Udaipur", 17 * 60 + 45), "ritratto", "luce dorata: ritratto"); assert.equal(sp("2027-01-02", "Udaipur", 18 * 60 + 25), "paesaggio", "ora blu: paesaggio"); assert.equal(sp("2027-01-02", "Udaipur", 12 * 60), "strada"); assert.equal(F.scenarioPerMomento(null), "strada");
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
  for (const x of ['closest("[data-fc-sc]")', 'closest("[data-fc-set]")', 'closest("[data-fc-obi]")', 't.matches("[data-fc-cav]")', 't.matches("[data-fc-nd]")', "F.htmlCosaEPose(d, l, ora, { ...cosa, gps, aperti: [...aperti] }, versione(chiMem()))", "cosa = {};", "...cosa"]) assert.ok(ui.includes(x), "manca " + x);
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
  assert.equal((ris.match(/stop/g) || []).length, 1, "ND/stop una volta sola nel risultato: " + ris.replace(/<[^>]+>/g, " ")); assert.ok(/ND:<\/b> gira il filtro a circa ×\d/.test(ris) && /Monta:<\/b> 26 mm f\/2\.8 · cavalletto · ND/.test(ris));
  const senza = cosa(H3({ scenario: "acqua", nd: true, cavalletto: false })); assert.ok(/Monta:<\/b> 26 mm f\/2\.8 · ND</.test(senza) && !/Monta:<\/b>[^<]*cavalletto/.test(senza), "senza cavalletto non e' in «Monta»"); assert.ok(senza.includes("Serve il cavalletto"), "l'avviso resta");
  const st = cosa(H3({ scenario: "stelle", ora: 22 * 60, cavalletto: false })); assert.ok(!/Monta:<\/b>[^<]*cavalletto/.test(st) && st.includes("Senza cavalletto"), "stelle senza cavalletto");
  const st2 = cosa(H3({ scenario: "stelle", ora: 22 * 60, cavalletto: true })); assert.ok(/Monta:<\/b>[^<]*cavalletto/.test(st2), "stelle con cavalletto");
  assert.match(src("app.css"), /\.fc-s\{flex-wrap:wrap;overflow:visible;margin:0;padding:0\}/, "i 7 scenari vanno a capo");
});

test("v122 comandi ND: la scelta del tempo (1-30 s) compare solo con Acqua liscia e filtro acceso; ogni tasto e' da 44 px; il tocco aggiorna solo la scheda; il valore del filtro e' scritto una volta sola", () => {
  const A2 = (o) => H("tommaso", Object.assign({ scenario: "acqua", ora: 10 * 60 }, o)), cont = h => h.slice(h.indexOf("data-fc>"), h.indexOf("</section>", h.indexOf("data-fc>")));
  const on = cont(A2({ nd: true })), off = cont(A2({ nd: false })), altro = cont(H("tommaso", { scenario: "stelle", ora: 22 * 60, nd: true }));
  assert.equal((on.match(/data-fc-ndt="/g) || []).length, 6, "6 tempi"); for (const t of [1, 2, 4, 8, 15, 30]) assert.ok(on.includes(`data-fc-ndt="${t}" aria-pressed="${t === 2}"`), t + " s"); assert.ok(on.includes("Oppure scegli il tempo voluto") && on.includes("Valore montato (×2–×2000)") && on.includes("Filtro ND"), "v133: i valori del filtro e, per l'acqua, il tempo voluto");
  assert.ok(!off.includes("data-fc-ndt") && off.includes("data-fc-nd") && !altro.includes("data-fc-nd"), "il filtro ha senso solo per l'acqua; i tempi solo col filtro acceso");
  const otto = cont(A2({ nd: true, ndTempo: 8 })); assert.ok(otto.includes('data-fc-ndt="8" aria-pressed="true"') && (otto.match(/data-fc-ndt="\d+" aria-pressed="true"/g) || []).length === 1 && /<b>8 s<\/b>/.test(otto), "scelto 8 s: tasto acceso, tempo 8 s");
  assert.ok(/ND:<\/b> gira il filtro a circa ×\d+ \(\d+(\.\d)? stop\) · il tuo va da ×2 a ×2000/.test(on), "testo del filtro: " + on.replace(/<[^>]+>/g, " ").slice(0, 400)); assert.equal((on.slice(0, on.indexOf("fs-nota")).match(/stop/g) || []).length, 1, "gli stop del filtro sono scritti una volta sola"); assert.equal((on.slice(0, on.indexOf("fs-nota")).match(/<b>ND:<\/b>/g) || []).length, 1, "valore del filtro scritto una volta sola");
  for (const v of ["generica", "android"]) { const x = cont(H(v, { scenario: "acqua", ora: 10 * 60, nd: true, ndTempo: 8 })); assert.ok(!x.includes("data-fc-ndt") && !x.includes("data-fc-nd") && !/×/.test(x), v + ": il telefono non ha il filtro"); }
  const ui = src("foto-ui.js"); assert.ok(ui.includes('closest("[data-fc-ndt]")') && ui.includes("ndTempo: Number(nt.dataset.fcNdt)"), "tocco -> ndTempo -> solo la scheda (aggiornaScatto)"); assert.ok(/const nt = [^;]*; if \(nt\) \{ cosa = \{[^}]*\}; aggiornaScatto\(\); return; \}/.test(ui));
  const css = src("app.css"); assert.match(css, /\.fc-ndt\{display:grid;grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/, "sei tempi su una riga"); assert.match(css, /\.fc-ndt button\{min-width:0;padding:0 2px\}/); assert.ok(/\.fc button\{min-height:44px;/.test(css), "tasti da 44 px");
  assert.ok(F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 600, scenario: "acqua", nd: true, ndTempo: 4 }).includes('data-fc-ndt="4" aria-pressed="true"'), "ndTempo passa da html()");
  for (const bad of [0, -3, 99, NaN, "x", null]) { const x = cont(A2({ nd: true, ndTempo: bad })); assert.ok(x.includes('data-fc-ndt="2" aria-pressed="true"') && !/undefined|NaN/.test(x), "tempo " + bad + " -> 2 s"); }
});
