/* v168 · mappa dei posti: ogni posto ha il suo segnaposto, tutti stanno nella cornice, niente dati riservati, collegata a index.html e alla cache */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), vm = require("node:vm");
const A_ = __dirname + "/", sb = { window: {}, console }; sb.globalThis = sb; vm.createContext(sb); vm.runInContext(fs.readFileSync(A_ + "posti-dati.js", "utf8"), sb);
globalThis.window = globalThis; globalThis.POSTI = sb.window.POSTI;
const P = require(A_ + "posti.js"), M = require(A_ + "mappa-posti.js"), ML = require(A_ + "mappa-libera.js"), TAPPE = ["delhi", "jaisalmer", "jodhpur", "jaipur", "varanasi"];
test("v168 punti: 59 segnaposto in tutto, uno per posto, ciascuno con coordinate valide; il conteggio coincide con quello della sezione", () => {
  let tot = 0; for (const t of TAPPE) { const p = M.punti(t); assert.equal(p.length, P.nPosti(t), t); tot += p.length; for (const q of p) assert.ok(Math.abs(q.lat) < 90 && Math.abs(q.lon) < 180, q.id); }
  assert.equal(tot, 59); assert.equal(new Set(TAPPE.flatMap(t => M.punti(t).map(p => p.id))).size, 59);
  assert.deepEqual(M.citta("jodhpur"), ["Jodhpur", "Udaipur"]); assert.deepEqual(M.citta("jaipur"), ["Jaipur", "Agra"]);
});
test("v168 adatta: per ogni citta' e per ogni cornice (320, 360, 520 px) tutti i segnaposto stanno dentro, e lo zoom e' quello piu' grande che ci riesce", () => {
  for (const t of TAPPE) for (const c of M.citta(t)) for (const w of [320, 360, 520]) {
    const pts = M.punti(t, c), r = M.adatta(pts, w, w); assert.ok(r && r.z >= ML.ZMIN && r.z <= 17, c);
    const pos = M.posizioni(pts, r.c, r.z, w, w); for (const p of pos) assert.ok(M.dentro(p, w, w), c + " " + w + ": " + p.id + " fuori (" + p.x.toFixed(0) + "," + p.y.toFixed(0) + ")");
    if (r.z < 17) { const pos2 = M.posizioni(pts, M.adatta(pts, w, w).c, r.z + 1, w, w); assert.ok(pos2.some(p => p.x < M.PAD - 1 || p.x > w - M.PAD + 1 || p.y < M.PAD - 1 || p.y > w - M.PAD + 1), c + ": zoom non massimo"); }
  }
  assert.equal(M.adatta([], 300, 300), null);
});
test("v168 html: il blocco compare nella sezione dei posti di ogni tappa; segnaposto e didascalia sono accessibili e senza HTML libero", () => {
  globalThis.MappaPosti = M; for (const t of TAPPE) { const h = P.htmlTappa(t, n => ""); assert.ok(h.includes('data-pm="' + t + '"') && h.includes("Mappa dei posti") && h.includes(">" + P.nPosti(t) + "<"), t); }
  const pts = M.punti("delhi"), pos = M.posizioni(pts, M.adatta(pts, 340, 340).c, 12, 340, 340), h = M.htmlPins(pos, pts[0].id);
  const nPin = (h.match(/data-pm-pin=/g) || []).length, nCl = [...h.matchAll(/data-pm-cl="([^"]+)"/g)].reduce((s, m) => s + m[1].split(",").length, 0); assert.equal(nPin + nCl, 14, "ogni posto e' un segnaposto o sta in un cerchio"); assert.ok(h.includes('aria-pressed="true"') && /aria-label="[^"]+"/.test(h) && !/<script|onerror/i.test(h));
  assert.match(M.htmlCap({ id: "x", nome: "A <b>&", cat: "mercato", citta: "Delhi" }), /A &lt;b&gt;&amp;.*Apri scheda/s);
});
test("v168 cablaggio e privacy: script in index.html dopo mappa-libera e posti, nella cache, nessun dato riservato; sw.js non e' piu' indietro", () => {
  const ih = fs.readFileSync(A_ + "index.html", "utf8"), sw = fs.readFileSync(A_ + "sw.js", "utf8"), i = n => ih.indexOf('<script src="' + n + '"');
  assert.ok(i("mappa-posti.js") > i("mappa-libera.js") && i("mappa-libera.js") > i("posti.js") && i("posti.js") > 0); assert.ok(sw.includes('"mappa-posti.js"'));
  const s = fs.readFileSync(A_ + "mappa-posti.js", "utf8"); assert.ok(!/Stepwell|82338|96932|Aaipal|Azhar|7\.500/.test(s));
});

test("v171 mappa dei posti: segnaposto da 28 px con area di tocco estesa; «+» e «−» tengono al centro il posto scelto; la citta' attiva ha uno stile (non solo aria-pressed)", () => {
  const js = fs.readFileSync(A_ + "mappa-posti.js", "utf8"), css = fs.readFileSync(A_ + "app.css", "utf8");
  assert.ok(/data-pm-z\]"\)\)\) \{ const sel = st\.sel && punti\(sec\.dataset\.pm\)\.find\(q => q\.id === st\.sel\); if \(sel\) st\.c = \{ lat: sel\.lat, lon: sel\.lon \}/.test(js), "zoom centrato sul posto scelto");
  assert.ok(/\.pm-pin\{position:absolute;width:28px;height:28px;margin:-14px 0 0 -14px/.test(css) && /\.pm-pin::after\{content:"";position:absolute;inset:-4px\}/.test(css), "28 px + 4 px di area di tocco per lato = 36 px");
  assert.ok(/\.pstm \.mp-chips button\[aria-pressed=true\]\{background:var\(--ink\);color:var\(--saffron\)\}/.test(css), "citta' attiva visibile");
});

test("v172 raggruppa: nessuna coppia di elementi sotto soglia, nessun posto perso ne' duplicato, il posto scelto resta da solo, risultato indipendente dall'ordine", () => {
  for (const tp of TAPPE) for (const c of M.citta(tp)) for (const w of [320, 520]) for (const dz of [0, 1, 2, 3]) {
    const pts = M.punti(tp, c), r = M.adatta(pts, w, w), pos = M.posizioni(pts, r.c, Math.min(r.z + dz, 18), w, w), sel = pts[0].id, g = M.raggruppa(pos, sel);
    assert.equal(g.reduce((s, e) => s + e.m.length, 0), pts.length); assert.deepEqual(g.flatMap(e => e.m.map(q => q.id)).sort(), pts.map(q => q.id).sort());
    const senzaSel = g.filter(e => !(e.m.length === 1 && e.m[0].id === sel)); for (let i = 0; i < senzaSel.length; i++) for (let j = i + 1; j < senzaSel.length; j++) assert.ok(Math.hypot(senzaSel[i].x - senzaSel[j].x, senzaSel[i].y - senzaSel[j].y) >= M.SOGLIA - 1e-9, c + " z" + (r.z + dz) + ": due elementi si coprono");
    assert.ok(g.some(e => e.m.length === 1 && e.m[0].id === sel), "il posto scelto non e' in un cerchio");
  }
  const pts = M.punti("delhi"), r = M.adatta(pts, 280, 280), pos = M.posizioni(pts, r.c, r.z, 280, 280), a = M.raggruppa(pos, null), b = M.raggruppa([...pos].reverse(), null);
  assert.ok(a.length < pts.length, "a Delhi, alla vista iniziale, qualche posto si unisce"); assert.equal(a.length, b.length);
  assert.equal(M.raggruppa(pos.map(q => ({ ...q, x: q.x * 100, y: q.y * 100 })), null).length, pts.length, "con segnaposto lontani non si unisce niente");
  assert.deepEqual(M.raggruppa([], null), []);
});
test("v172 cerchio: html accessibile, stile, tocco che ingrandisce di almeno un livello", () => {
  const js = fs.readFileSync(A_ + "mappa-posti.js", "utf8"), css = fs.readFileSync(A_ + "app.css", "utf8"), pts = M.punti("delhi"), r = M.adatta(pts, 280, 280), h = M.htmlPins(M.posizioni(pts, r.c, r.z, 280, 280), null);
  assert.match(h, /<button type="button" class="pm-cl" data-pm-cl="p-delhi-\d+(,p-delhi-\d+)+"[^>]*aria-label="\d+ posti vicini: tocca per ingrandire">\d+<\/button>/);
  assert.ok(/\.pm-cl\{position:absolute;width:36px;height:36px/.test(css)); assert.ok(js.includes("st.z + 1, M.ZMAX") && js.includes("[data-pm-cl]"));
});
