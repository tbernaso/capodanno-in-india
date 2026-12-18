const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A_ = "/mnt/data/app/", src = n => fs.readFileSync(A_ + n, "utf8");
globalThis.Astro = require(A_ + "astro.js"); globalThis.Oggi = require(A_ + "oggi.js"); const F = require(A_ + "fotoluce.js");
const MS = Date.UTC(2026, 11, 29, 3, 30);   // 09:00 in India
test("v110 schermata: interruttore Giorno | Il mio scatto; in modo scatto 8 luoghi, cursore a passi di 5 minuti, 5 scorciatoie, 16 giorni, un giorno scelto; l'ora di partenza e' quella attuale in India", () => {
  const g = F.html(MS, n => "", "2027-01-02", "tommaso"), s = F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto" });
  assert.ok(g.includes('data-fm="giorno" aria-pressed="true"') && g.includes('data-fm="scatto" aria-pressed="false"') && s.includes('data-fm="scatto" aria-pressed="true"') && s.includes('data-fm="giorno" aria-pressed="false"'), "interruttore");
  assert.ok(g.includes("Cosa fare") && !g.includes("data-fs-ris"), "modo Giorno invariato"); assert.ok(!s.includes("Cosa fare") && s.includes("data-fs-ris"), "modo scatto: niente consigli del giorno");
  assert.equal((s.match(/<option/g) || []).length, 8); assert.equal((s.match(/data-fs-sc="/g) || []).length, 5); assert.equal((s.match(/ data-fl="/g) || []).length, 16); assert.equal((s.match(/aria-selected="true"/g) || []).length, 1);
  assert.ok(/type="range" min="0" max="1435" step="5" value="540"/.test(s), "cursore 00:00-23:55 a passi di 5, partenza 09:00"); assert.ok(s.includes("data-fs-ora>09:00<") && s.includes("<option value=\"Udaipur\" selected>"), "ora e luogo iniziali");
  assert.ok(s.includes("fl-segno") && s.includes("mezzo grado"), "segno sulla barra e nota sulla rifrazione");
  assert.ok(!/undefined|NaN/.test(s), "testo sporco");
});
test("v110 schermata: luogo e ora scelti si vedono nel risultato (Varanasi alle 21:00 = notte); un'ora o un luogo non validi non rompono la pagina; le scorciatoie hanno aria-pressed", () => {
  const k = F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto", luogo: "Varanasi", ora: 1260 });
  assert.ok(k.includes('<option value="Varanasi" selected>') && k.includes("data-fs-ora>21:00<") && k.includes("Varanasi · 21:00") && k.includes(">notte<") && k.includes("sotto l&#39;orizzonte"), "Varanasi 21:00");
  for (const opz of [{ modo: "scatto", luogo: "Atlantide", ora: 600 }, { modo: "scatto", luogo: "Delhi", ora: 99999 }, { modo: "scatto", luogo: "Delhi", ora: -50 }, { modo: "scatto", ora: NaN }]) { const h = F.html(MS, n => "", "2027-01-02", "tommaso", opz); assert.ok(h.includes("data-fs-ris") && !/undefined|NaN/.test(h), JSON.stringify(opz)); }
  const sc = F.scorciatoie("2027-01-02", "Udaipur"), tram = sc.find(x => x.k === "tramonto").m, h = F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto", luogo: "Udaipur", ora: tram });
  assert.ok(h.includes(`data-fs-sc="${tram}" aria-pressed="true"`) && (h.match(/data-fs-sc="\d+" aria-pressed="true"/g) || []).length === 1, "la scorciatoia scelta e' l'unica evidenziata");
  assert.ok(F.htmlRisultatoScatto("2027-01-02", "Udaipur", 1065, n => "").includes("verso OSO (244°)"), "Sole al tramonto verso ovest-sud-ovest");
});
test("v110 foto-ui: i comandi cambiano modo, giorno, luogo, ora e scorciatoie; cursore e scorciatoie ridisegnano solo il risultato; entrando in Foto si riparte da «Giorno»; la versione per Giuditta e Davide non nomina l'attrezzatura", () => {
  const ui = src("foto-ui.js");
  for (const x of ['closest("[data-fm]")', 'closest("[data-fl]")', 'closest("[data-fs-sc]")', 't.matches("[data-fs=luogo]")', 't.matches("[data-fs=ora]")', "aggiornaScatto()", 'modo = "giorno"; luogo = null; ora = null; cosa = {};']) assert.ok(ui.includes(x), "manca " + x);
  assert.ok(/"input", ev =>/.test(ui) && /"change", ev =>/.test(ui), "il cursore usa «input» (si aggiorna mentre lo trascini)");
  const G = F.html(MS, n => "", "2027-01-02", "generica", { modo: "scatto" }); assert.ok(!/Le tue pose|26 mm|70-180|50 mm|Nikon|Z7|cavalletto|ND \d|ISO \d/.test(G), "generica: niente attrezzatura"); assert.ok(G.includes("data-fs-ris"), "la generica ha «Il mio scatto»");
  const css = src("app.css"); for (const x of [".fl-modo{", ".fs-c{", ".fs-sc button[aria-pressed=true]{", ".fl-segno{", ".fs-luce{"]) assert.ok(css.includes(x), "css " + x);
  assert.ok(src("foto-ui.js").includes("visibile = (chi, ospite) => !ospite"), "mai all'ospite");
});

test("v111 scatto: «Buio» porta sempre in «notte» (8 tappe x 16 giorni), le scorciatoie spostano anche la manopola del cursore, il segno e' dentro la barra e visibile", () => {
  let n = 0; for (const l of F.LUOGHI()) for (const g of F.TUTTI()) { const b = F.scorciatoie(g.data, l).find(x => x.k === "buio"); assert.ok(b.m % 5 === 0 && b.m < 1440, l + g.data); assert.equal(F.scatto(g.data, l, b.m).luce, "notte", l + " " + g.data + " " + b.m); n++; }
  assert.equal(n, 128);
  const ui = src("foto-ui.js"); assert.ok(ui.includes('const rg = el.querySelector("[data-fs=ora]"); if (rg && Number(rg.value) !== ora) rg.value = String(ora);'), "la manopola segue le scorciatoie");
  const css = src("app.css"); assert.match(css, /\.fl-segno\{top:0;bottom:0;width:6px;margin-left:-3px;/, "segno largo 6 px dentro la barra"); assert.match(css, /\.fl-modo\{margin-top:16px\}/, "aria sopra l'interruttore");
});
