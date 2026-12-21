const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A_ = "/mnt/data/app/", src = n => fs.readFileSync(A_ + n, "utf8");
globalThis.window = globalThis; globalThis.Astro = require(A_ + "astro.js"); globalThis.Oggi = require(A_ + "oggi.js"); const M = require(A_ + "modello3d.js"); require(A_ + "guida-dati.js"); require(A_ + "pratico-dati.js");
const C = [27.17508, 78.04218], dl = (e, n) => [C[0] + n / 110574, C[1] + e / (111320 * Math.cos(C[0] * Math.PI / 180))], sq = (cx, cy, h) => [[cx - h, cy - h], [cx + h, cy - h], [cx + h, cy + h], [cx - h, cy + h]].map(p => dl(p[0], p[1]));
const cubo = (extra) => ({ id: "l-prova", nome: "Prova", centro: C, ingresso_azimut: { gradi: 180 }, corpi: [{ nome: "Cubo", forma: "prisma", vertici: sq(0, 0, 5), min_height: 0, height: 10, affidabilita: "misurato" }].concat(extra || []) });
test("v147 modello3d: lettura e controllo del JSON (valori sbagliati si dicono, non si indovinano)", () => {
  // height e' l'altezza del corpo, la cima e' min_height + height (esempio del prompt: cupola da 35 m, alta 17 -> cima 52)
  assert.deepEqual(M.quote({ min_height: 35, height: 17 }), { z0: 35, z1: 52, avviso: "" }); assert.deepEqual(M.quote({ height: 7 }), { z0: 0, z1: 7, avviso: "" }); assert.ok(M.quote({ height: null }).salta && M.quote({ height: -3 }).salta && M.quote({}).salta, "altezza non nota: saltato");
  const ok = M.valida({ versione: 1, monumenti: [cubo()] }); assert.equal(ok.ok, true); assert.equal(ok.modelli, 1);
  const male = M.valida({ monumenti: [{ id: "a", centro: [999, 0], corpi: [] }, { id: "b", centro: C, corpi: [] }, { id: "b", centro: C, corpi: [{ nome: "x", forma: "boh", height: 3 }] }, { centro: C, corpi: [] }] }); assert.equal(male.ok, false); assert.ok(male.errori.some(e => /a: centro non valido/.test(e)) && male.errori.some(e => /b: nessun corpo$/.test(e)) && male.errori.some(e => /b: id doppio/.test(e)) && male.errori.some(e => /senza id/.test(e)), male.errori.join(" | "));
  assert.equal(M.valida(null).ok, false); assert.equal(M.valida({}).ok, false);
  const av = M.valida({ monumenti: [cubo([{ nome: "Lontano", forma: "prisma", vertici: sq(5000, 0, 5), height: 5 }, { nome: "Senza altezza", forma: "prisma", vertici: sq(20, 0, 3), height: null }, { nome: "Strano", forma: "cilindro", height: 5 }, { nome: "Non so", forma: "prisma", vertici: sq(20, 20, 3), height: 5, affidabilita: "non so" }, { nome: "Coordinate rotte", forma: "prisma", vertici: [[1, 2], [3, "x"], [5, 6]], height: 4 }]) ] });
  assert.equal(av.ok, true); const t = av.avvisi.join(" | "); for (const q of ["Lontano: saltato (a piu' di 700 m", "Senza altezza: saltato (altezza non nota)", "Strano: saltato (cilindro senza centro e raggio)", "Non so: affidabilita «non so»", "Coordinate rotte: saltato (vertice con coordinate non valide)"]) assert.ok(t.includes(q), "manca: " + q + "  /  " + t);
  assert.deepEqual(Object.keys(M.indice({ monumenti: [cubo(), { id: "x", centro: C, corpi: [{ forma: "prisma", height: 4 }] }] })), ["l-prova"], "indice: solo i monumenti con almeno un corpo utilizzabile");
});
test("v147 modello3d: costruzione dei volumi (coordinate -> metri, cupola sopra, miniatura sul disco di terreno, niente valori sporchi)", () => {
  const m = M.costruisci(cubo([{ nome: "Cupola", forma: "cupola", centro: dl(0, 0), raggio: 3, min_height: 10, height: 4 }, { nome: "Torre", forma: "cilindro", centro: dl(12, 0), raggio: 1.5, height: 20 }])); assert.equal(m.nCorpi, 3); assert.ok(Math.abs(m.altezza - 20) < 1e-6, "la torre e' il punto piu' alto: " + m.altezza);
  const xs = []; for (const t of m.tris.slice(0, 12)) for (const p of t.p) xs.push(p[0]); assert.ok(Math.abs(Math.min(...xs) + 5) < 0.1 && Math.abs(Math.max(...xs) - 5) < 0.1, "il cubo di ±5 m: " + Math.min(...xs) + " .. " + Math.max(...xs));
  const cup = m.corpi.find(c => c.nome === "Cupola"); const zc = []; for (let i = cup.tris[0]; i < cup.tris[1]; i++) for (const p of m.tris[i].p) zc.push(p[2]); assert.ok(Math.abs(Math.min(...zc) - 10) < 1e-6 && Math.abs(Math.max(...zc) - 14) < 1e-6, "cupola da 10 a 14 m");
  for (const t of m.tris) { for (const p of t.p) assert.ok(p.every(Number.isFinite)); for (const n of t.n) assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6, "normali di lunghezza 1"); }
  assert.ok(M.costruisci({ id: "x", centro: C, corpi: [{ forma: "prisma", height: null, vertici: sq(0, 0, 3) }] }) === null, "nessun corpo utilizzabile: nessun modello"); assert.equal(M.costruisci(null), null); assert.equal(M.costruisci({ centro: [1000, 0], corpi: [] }), null);
  // poligono non convesso (una L): i triangoli coprono la sua area, nemmeno un metro quadro in piu'
  const L = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]], tr = M.triangola(L), ar = tr.reduce((s, [a, b, c]) => s + Math.abs((L[b][0] - L[a][0]) * (L[c][1] - L[a][1]) - (L[b][1] - L[a][1]) * (L[c][0] - L[a][0])) / 2, 0); assert.ok(Math.abs(ar - 64) < 1e-6, "area della L = 64, trovato " + ar);
});
test("v147 modello3d: la luce e' fisica (ombra dalla parte opposta al Sole, lunga come l'altezza con il Sole a 45 gradi; faccia verso il Sole accesa, quella opposta spenta; di notte tutto scuro; il Sole piu' alto accorcia l'ombra)", () => {
  const m = M.costruisci(cubo()), g = M.prepara(m, { w: 360, h: 360, yaw: 200, pitch: 60, zoom: 0.4 });
  // per ogni pixel di terreno si ricava il punto del mondo e la luminosita'
  const lum = (sole) => { const img = M.ombreggia(g, sole), out = []; const gb = m.tris[m.tris.length - 1].b; for (let i = 0; i < g.W * g.H; i++) { const id = g.ids[i]; if (id < 0) continue; const t = m.tris[id]; if (t.b !== gb) continue; const w0 = g.b0[i], w1 = g.b1[i], w2 = 1 - w0 - w1; out.push({ x: w0 * t.p[0][0] + w1 * t.p[1][0] + w2 * t.p[2][0], y: w0 * t.p[0][1] + w1 * t.p[1][1] + w2 * t.p[2][1], v: img.data[i * 4] + img.data[i * 4 + 1] + img.data[i * 4 + 2] }); } return out; };
  const media = (L, f) => { const s = L.filter(f); return s.reduce((a, p) => a + p.v, 0) / Math.max(1, s.length); }, n = (L, f) => L.filter(f).length;
  const est = lum({ az: 90, alt: 45 });   // Sole a Est, 45 gradi: ombra a Ovest, lunga 10 m (da x=-5 a x=-15)
  assert.ok(n(est, p => p.x < -6 && p.x > -14 && Math.abs(p.y) < 3) > 30 && n(est, p => p.x > 6 && p.x < 14 && Math.abs(p.y) < 3) > 30, "il terreno si vede da entrambe le parti");
  const ombra = media(est, p => p.x < -6 && p.x > -14 && Math.abs(p.y) < 3), luce = media(est, p => p.x > 6 && p.x < 14 && Math.abs(p.y) < 3); assert.ok(luce > ombra * 1.7, "luce " + luce.toFixed(0) + " contro ombra " + ombra.toFixed(0));
  assert.ok(media(est, p => p.x < -17 && p.x > -24 && Math.abs(p.y) < 3) > ombra * 1.5, "oltre i 10 m l'ombra finisce"); assert.ok(media(est, p => Math.abs(p.x) > 8 && Math.abs(p.y) > 8 && p.x > 0) > ombra * 1.5, "fuori dalla striscia d'ombra il terreno e' acceso");
  const alto = lum({ az: 90, alt: 70 }), ombraAlta = n(alto, p => p.x < -11 && p.x > -14 && Math.abs(p.y) < 3 && p.v < media(alto, q => q.x > 6) * .7); assert.ok(ombraAlta < 5, "col Sole a 70 gradi l'ombra a 6-9 m dalla parete non c'e' piu' (" + ombraAlta + " pixel)");
  const ovest = lum({ az: 270, alt: 45 }); assert.ok(media(ovest, p => p.x > 6 && p.x < 14 && Math.abs(p.y) < 3) < media(ovest, p => p.x < -6 && p.x > -14 && Math.abs(p.y) < 3) * .6, "Sole a Ovest: l'ombra passa a Est");
  const nottte = lum({ az: 0, alt: -20 }); assert.ok(Math.max(...nottte.map(p => p.v)) < Math.min(...est.filter(p => p.x > 6 && p.x < 14).map(p => p.v)) * .7, "di notte piu' scuro che al sole");
  // il corpo: la faccia Est e' accesa col Sole a Est, quella Ovest no (si guarda dall'alto, di lato)
  const gl = M.prepara(m, { w: 360, h: 360, yaw: 90, pitch: 20 }), im = M.ombreggia(gl, { az: 90, alt: 30 }); let acc = 0, spe = 0; for (let i = 0; i < gl.W * gl.H; i++) { const id = gl.ids[i]; if (id < 0 || id >= m.nTriBody) continue; const t = m.tris[id]; if (Math.abs(t.n[0][0] - 1) < 1e-6) acc = Math.max(acc, im.data[i * 4]); } const gl2 = M.prepara(m, { w: 360, h: 360, yaw: 270, pitch: 20 }), im2 = M.ombreggia(gl2, { az: 90, alt: 30 }); for (let i = 0; i < gl2.W * gl2.H; i++) { const id = gl2.ids[i]; if (id < 0 || id >= m.nTriBody) continue; const t = m.tris[id]; if (Math.abs(t.n[0][0] + 1) < 1e-6) spe = Math.max(spe, im2.data[i * 4]); } assert.ok(acc > spe * 2, "faccia verso il Sole " + acc + " contro faccia opposta " + spe);
  // sempre valori validi e riproducibili
  const a = M.render(m, { w: 120, h: 96, yaw: 10, pitch: 35, sole: { az: 130, alt: 12 } }), b = M.render(m, { w: 120, h: 96, yaw: 10, pitch: 35, sole: { az: 130, alt: 12 } }); assert.deepEqual(Buffer.from(a.data), Buffer.from(b.data), "stessi dati, stessa immagine"); assert.ok(a.data.every(v => Number.isFinite(v)));
  const z = M.render(m, { w: 120, h: 96, yaw: 10, pitch: 35, sole: null }); assert.equal(z.data.length, 120 * 96 * 4);
});
test("v147 modello3d: il terreno e' largo almeno 3 volte l'altezza (le ombre lunghe del mattino non vengono tagliate)", () => {
  const m = M.costruisci(cubo([{ nome: "Torre", forma: "cilindro", centro: dl(0, 20), raggio: 2, height: 50 }])); assert.ok(m.disco >= 150 - 1e-6, "terreno " + m.disco + " m per una torre di 50 m"); const c2 = M.costruisci(cubo()); assert.ok(c2.disco >= 30 - 1e-6 && c2.disco >= c2.R * 1.28 - 1e-6);
});
test("v147 modello3d: integrazione (nessun modello: l'app resta com'e'; con un modello compare Pianta | Modello 3D, il disegno e il giro; file in cache, in pagina e con le funzioni per la schermata)", () => {
  const F = require(A_ + "fotoluce.js"); const MS = Date.UTC(2027, 0, 5, 4, 0);
  delete globalThis.MODELLI3D; assert.equal(F.ha3D("l-taj"), false); let h = F.htmlSimulazione("l-taj", "2027-01-05", 600, false, "3d"); assert.ok(!h.includes("sim-vista") && !h.includes("data-sim-cv") && h.includes('class="sim-svg"'), "senza modello: solo la pianta, anche se si chiede il 3D");
  globalThis.MODELLI3D = { "l-taj": cubo() }; try {
    assert.equal(F.ha3D("l-taj"), true); assert.equal(F.ha3D("l-hawa"), false); h = F.htmlSimulazione("l-taj", "2027-01-05", 600, false, "pianta");
    assert.ok(h.includes('data-sim-vista="pianta" aria-pressed="true"') && h.includes('data-sim-vista="3d" aria-pressed="false"') && h.includes('class="sim-svg"') && !h.includes("data-sim-cv"), "pianta: tasto acceso e disegno SVG");
    const h3 = F.htmlSimulazione("l-taj", "2027-01-05", 600, false, "3d"); assert.ok(h3.includes('data-sim-vista="3d" aria-pressed="true"') && h3.includes("data-sim-cv") && h3.includes('data-sim-gira="-30"') && h3.includes('data-sim-gira="30"') && h3.includes("Trascina per girare") && !h3.includes('class="sim-svg"') && /aria-label="Modello 3D di Taj Mahal, con il Sole e le ombre alle 10:00"/.test(h3), "3D: canvas, tasti di giro, testo per chi non vede");
    assert.ok(F.htmlSimOra("l-taj", "2027-01-05", 1050).includes("17:30") && F.htmlSimFig("l-taj", "2027-01-05", 600, "3d").includes("data-sim-ora"), "l'ora sotto il disegno si aggiorna da sola"); assert.ok(!/undefined|NaN|\bnull\b/.test(h3));
  } finally { delete globalThis.MODELLI3D; }
  const ui = src("foto-ui.js"); for (const q of ["function disegna3d()", "const simM = () =>", "M3.costruisci(sim.scena.dati, { discoMin: sim.scena.discoMin })", "M3.prepara(sim.mod", "M3.ombreggia(sim.cam.g, S.sole, { terreno: sim.scena && sim.scena.terreno })", 'data-sim-vista', 'data-sim-gira', '"pointerdown"', '"pointermove"', 'setPointerCapture', "const era = drag; drag = null; if (era && sim) disegna3d();", 'if (sim && sim.v === "3d") disegna3d();']) assert.ok(ui.includes(q), "foto-ui: manca " + q);
  assert.ok(ui.indexOf("function disegna3d()") < ui.indexOf("function disegna(anima)") && ui.indexOf("const simM = () =>") < ui.indexOf("function disegna(anima)"), "disegna3d e simM stanno allo stesso livello di disegna (chiamate da piu' punti)");
  const css = src("app.css"), i = css.indexOf("/* ===== v147"); assert.ok(i > 0); for (const q of [".sim-vista{", ".sim-cv{", "touch-action:none", "border-radius:18px", ".sim-gira{"]) assert.ok(css.slice(i).includes(q), "css " + q);
  const sw = src("sw.js"), ix = src("index.html"); for (const f of ["modello3d.js", "modelli3d-dati.js"]) { assert.ok(sw.includes('"' + f + '"'), f + " in cache"); assert.ok(ix.includes('<script src="' + f + '"></script>'), f + " in pagina"); assert.ok(fs.existsSync(A_ + f)); }
  assert.ok(ix.indexOf("modello3d.js") > ix.indexOf("fotoluce.js") && ix.indexOf("modello3d.js") < ix.indexOf("foto-ui.js"), "ordine degli script"); const dati = src("modelli3d-dati.js"); assert.ok(dati.includes("root.MODELLI3D = Object.assign(root.MODELLI3D || {},"), "contenitore dei modelli (unisce, non sovrascrive)");
  assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(src("modello3d.js").replace(/\/\*[^]*?\*\//g, "")), "nessuna rete");
});

test("v149 coordinate: dal file «Azimut facciate» una sola correzione e' sopra la soglia dei 100 m (Fatehpur Sikri: il punto era 600 m a est della Jama Masjid e del Buland Darwaza); le altre restano com'erano (regola della v144: si sposta solo oltre 100 m e se la correzione e' verificata)", () => {
  const G = (() => { const o = {}; for (const t of Object.values(globalThis.GUIDA)) for (const l of t.luoghi) o[l.id] = l.coord; return o; })(), F = require(A_ + "fotoluce.js");
  assert.deepEqual(G["l-fatehpur"], [27.095, 77.66278], "Jama Masjid / Buland Darwaza: Wikipedia e centro OSM della relazione 6761058 (27.09479, 77.66283) coincidono entro 25 m");
  const m = (a, b) => { const R = 6371000, p = Math.PI / 180, x = Math.sin((b[0] - a[0]) * p / 2) ** 2 + Math.cos(a[0] * p) * Math.cos(b[0] * p) * Math.sin((b[1] - a[1]) * p / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  assert.ok(m(G["l-fatehpur"], [27.09398, 77.66286]) < 130, "ora il luogo sta a ~110 m dal punto A misurato sul Buland Darwaza (prima 640 m)"); assert.ok(m(G["l-fatehpur"], [27.09479, 77.66283]) < 30);
  // gli altri non si toccano: sotto i 100 m dal punto della ricerca
  const resta = { "l-albert": [26.9117, 75.819], "l-bangla": [28.6267, 77.2089], "l-jaswant": [26.30389, 73.02528], "l-hawa": [26.9239, 75.8267], "l-citypalace": [26.9255, 75.8236], "l-taj": [27.1751, 78.0421] };
  for (const [id, c] of Object.entries(resta)) assert.deepEqual(G[id], c, id + ": spostamento sotto i 100 m, non si tocca");
  // il luogo resta nella sua citta' e la sua fascia/luce non cambia
  const x = F.doveScattare("2027-01-05").find(y => y.id === "l-fatehpur"); assert.ok(x && x.citta === "Agra" && x.finestre[0].da === 480, "sempre il 5/1 da Agra, 08:00");
  assert.equal(F.FACCIATE["l-fatehpur"].facce[0][1], 181, "l'azimut del Buland Darwaza (Street View, media) resta com'e'");
});

test("v152 dati 3D: Taj Mahal completo (73 m, cupola a cipolla dal profilo misurato), Tomba di Humayun, Forte Rosso, Fatehpur Sikri, Jama Masjid e Tempio di Jagdish (questi due con corpi marcati «stima»); centri e azimut coerenti con l'app; ogni corpo con fonte; Hawa Mahal, City Palace, Mehrangarh e Forte di Agra restano alla sola pianta", () => {
  delete require.cache[require.resolve(A_ + "modelli3d-dati.js")]; delete globalThis.MODELLI3D; require(A_ + "modelli3d-dati.js"); const D = globalThis.MODELLI3D, F = require(A_ + "fotoluce.js");
  try {
    assert.deepEqual(Object.keys(D).sort(), ["l-fatehpur", "l-forterosso", "l-humayun", "l-jagdish", "l-jama", "l-taj"]);
    const v = M.valida({ versione: 1, monumenti: Object.values(D) }); assert.equal(v.ok, true, v.errori.join(" | ")); assert.equal(v.modelli, 6);
    const attesi = { "l-taj": [15, 73, 0], "l-humayun": [7, 47, 0], "l-forterosso": [7, 30, 0], "l-fatehpur": [8, 48, 0], "l-jama": [7, 51, 6], "l-jagdish": [2, 24, 2] };   // corpi disegnati, altezza massima, corpi «stima»
    for (const [id, [n, h, st]] of Object.entries(attesi)) { const m = M.costruisci(D[id]); assert.equal(m.nCorpi, n, id + ": corpi"); assert.ok(Math.abs(m.altezza - h) < 0.6, id + ": altezza " + m.altezza); assert.equal(m.corpi.filter(c => c.stimato).length, st, id + ": corpi stimati"); assert.ok(m.core && m.core.length >= 1, id + ": inquadratura sul nucleo"); }
    assert.ok(M.costruisci(D["l-taj"]).tris.length > 3000 && M.costruisci(D["l-jama"]).tris.length > 1500);
    // Taj: moschea e jawab ora hanno altezza; nessun corpo dichiarato «senza altezza»
    assert.ok(!D["l-taj"].lasciato_fuori.some(x => /altezza non nota/.test(x))); const taj = D["l-taj"].corpi, top = n => { const c = taj.find(x => x.nome === n); return +(c.min_height + c.height).toFixed(1); };
    assert.equal(top("Piattaforma (plinto del mausoleo)"), 6); assert.equal(top("Mausoleo (corpo quadrato smussato)"), 28.4); assert.equal(top("Tamburo"), 40.4); assert.equal(top("Cupola principale"), 68.1); assert.equal(top("Pinnacolo (finale)"), 73); assert.equal(top("Moschea (lato ovest)"), 20.3); assert.equal(top("Jawab (lato est)"), 20.3);
    // centri = guida-dati (entro 30 m); azimut dell'ingresso = quello gia' misurato in FACCIATE
    const G = {}; for (const t of Object.values(globalThis.GUIDA)) for (const l of t.luoghi) G[l.id] = l.coord;
    const m_ = (a, b) => { const R = 6371000, p = Math.PI / 180, x = Math.sin((b[0] - a[0]) * p / 2) ** 2 + Math.cos(a[0] * p) * Math.cos(b[0] * p) * Math.sin((b[1] - a[1]) * p / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
    for (const id of Object.keys(attesi)) { assert.ok(m_(D[id].centro, G[id]) < 30, id + ": centro a " + Math.round(m_(D[id].centro, G[id])) + " m"); assert.equal(D[id].ingresso_azimut.gradi, F.FACCIATE[id].facce[0][1], id + ": azimut come in FACCIATE"); }
    // ogni corpo dichiara la fonte; i corpi «stima» sono marcati nei dati; nessun valore sporco (i null sono le altezze dichiarate mancanti)
    for (const m of Object.values(D)) for (const c of m.corpi) assert.ok(c.fonte, m.id + " · " + c.nome); assert.ok(!/undefined|NaN/.test(JSON.stringify(D)));
    assert.ok(D["l-jama"].corpi.filter(c => c.stima === true).map(c => c.nome).sort().join("|") === ["Cupola centrale", "Cupola nord", "Cupola sud", "Minareto nord", "Minareto sud", "Sala di preghiera"].sort().join("|"));
    assert.deepEqual(D["l-jama"].lasciato_fuori.slice(0, 2), ["Porta est (altezza non nota)", "portici del cortile (nessuna altezza)"]);
    // la tabella dei tasti: «Modello 3D» per i 6, pianta per gli altri
    for (const id of Object.keys(attesi)) assert.equal(F.ha3D(id), true, id); for (const id of ["l-udcity", "l-hawa", "l-mehran", "l-agrafort", "l-ghat", "l-albert"]) assert.equal(F.ha3D(id), false, id + ": senza dati resta la pianta");
    assert.ok(F.htmlSimulazione("l-jama", "2026-12-26", 600, false, "pianta").includes('data-sim-vista="3d"') && !F.htmlSimulazione("l-hawa", "2027-01-04", 600, false, "pianta").includes("data-sim-vista"));
  } finally { delete globalThis.MODELLI3D; }
});
test("v150 motore: altezza di riferimento = stima dichiarata (colore diverso), poligoni con auto-intersezioni scartati, inquadratura sui corpi vicini al centro", () => {
  // height null NON e' zero: con un'altezza di riferimento il corpo si disegna come stima; senza, si salta
  const stima = cubo([{ nome: "Stima", forma: "prisma", vertici: sq(30, 0, 4), min_height: 0, height: null, altezza_riferimento: 15, affidabilita: "stimato da fonte scritta" }, { nome: "Niente", forma: "prisma", vertici: sq(-30, 0, 4), min_height: 0, height: null, affidabilita: "non so" }]);
  const m = M.costruisci(stima), cs = m.corpi.find(c => c.nome === "Stima"); assert.ok(cs && cs.stimato === true && cs.z1 === 15, "stima a 15 m"); assert.ok(!m.corpi.some(c => c.nome === "Niente"), "senza altezza non si disegna"); assert.equal(m.corpi.find(c => c.nome === "Cubo").stimato, false);
  const cStima = m.tris[cs.tris[0]].col, cNorm = m.tris[m.corpi.find(c => c.nome === "Cubo").tris[0]].col; assert.notDeepEqual(cStima, cNorm, "i corpi stimati hanno un altro colore");
  assert.ok(M.valida({ monumenti: [stima] }).avvisi.some(a => /Stima: altezza stimata \(15 m/.test(a)) && M.valida({ monumenti: [stima] }).avvisi.some(a => /Niente: saltato \(altezza non nota\)/.test(a)));
  assert.equal(M.quote({ height: null, altezza_riferimento: 15 }).salta, "altezza non nota", "quote() da sola non usa il riferimento: lo decide corpo()");
  // «farfalla»: un poligono che si incrocia da solo si scarta e lo si dice; un quadrato no
  const farf = cubo([{ nome: "Farfalla", forma: "prisma", vertici: [dl(20, 0), dl(30, 0), dl(30, 10), dl(25, -5), dl(20, 10)], height: 8 }, { nome: "Quadrato", forma: "prisma", vertici: sq(40, 0, 3), height: 8 }]);
  assert.ok(M.valida({ monumenti: [farf] }).avvisi.some(a => /Farfalla: saltato \(poligono con auto-intersezioni\)/.test(a))); const mf = M.costruisci(farf); assert.ok(!mf.corpi.some(c => c.nome === "Farfalla") && mf.corpi.some(c => c.nome === "Quadrato"));
  // inquadratura: solo i corpi entro 150 m dal centro decidono lo zoom; quello a 185 m si disegna ma non rimpicciolisce il resto
  const lontano = cubo([{ nome: "Porta lontana", forma: "prisma", vertici: sq(185, 0, 5), height: 10 }]), ml = M.costruisci(lontano); assert.equal(ml.nCorpi, 2); assert.equal(ml.core.length, 1, "un solo corpo nel nucleo"); assert.equal(M.costruisci(cubo()).core.length, 1);
  const vicino = M.prepara(M.costruisci(cubo()), { w: 340, h: 272, yaw: 180, pitch: 30 }), con = M.prepara(ml, { w: 340, h: 272, yaw: 180, pitch: 30 }); assert.ok(Math.abs(vicino.sc - con.sc) < 1e-6, "stesso zoom con o senza il corpo lontano: " + vicino.sc + " / " + con.sc);
  assert.ok(src("modello3d.js").includes("const autoInt = P =>") && src("modello3d.js").includes("core: core.length ? core : null"), "il codice c'e'");
});

test("v152 cupola del Taj: profilo misurato (Current Science 2016): tamburo r 15,96 m, cupola a cipolla con raggio massimo 16,8 m, cima a 68,1 m, finale fino a 73 m; il 9,5 m della v151 era sbagliato (18-20 m e' il diametro INTERNO); il motore disegna il profilo e scarta quelli non validi", () => {
  delete require.cache[require.resolve(A_ + "modelli3d-dati.js")]; delete globalThis.MODELLI3D; require(A_ + "modelli3d-dati.js"); const D = globalThis.MODELLI3D;
  try {
    const c = D["l-taj"].corpi, tam = c.find(x => x.nome === "Tamburo"), cup = c.find(x => x.nome === "Cupola principale");
    assert.equal(tam.raggio, 15.96); assert.equal(cup.raggio, 16.8); assert.deepEqual(tam.centro, cup.centro, "stesso asse"); assert.equal(cup.min_height, 40.4); assert.equal(tam.min_height + tam.height, 40.4, "la cupola poggia sul tamburo");
    assert.equal(cup.profilo.length, 19); assert.deepEqual(cup.profilo[0], [0, 15.955]); assert.ok(cup.profilo.every((p, i) => i === 0 || p[0] > cup.profilo[i - 1][0]), "quote crescenti"); assert.equal(Math.max(...cup.profilo.map(p => p[1])), 16.81, "il punto piu' largo, da diametro 33,62 m");
    // la cupola a cipolla e' larga circa il 60% del lato del mausoleo (come dice la ricerca)
    const m = M.costruisci(D["l-taj"]), cm = m.corpi.find(x => /^Mausoleo/.test(x.nome)); let x0 = 1e9, x1 = -1e9; for (let i = cm.tris[0]; i < cm.tris[1]; i++) for (const p of m.tris[i].p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
    const lato = x1 - x0, rap = 2 * cup.raggio / lato; assert.ok(rap > 0.55 && rap < 0.68, "diametro cupola / lato mausoleo = " + rap.toFixed(2));
    // il disegno segue il profilo: 18 anelli (il profilo e' tagliato all'altezza del corpo, 27,7 m), 28 spicchi, piu' il coperchio
    const mc = m.corpi.find(x => x.nome === "Cupola principale"); assert.equal(mc.tris[1] - mc.tris[0], 17 * 28 * 2 + 28, "triangoli della cupola"); assert.ok(Math.abs(mc.z1 - 68.1) < 1e-9);
    let rmax = 0, zr = 0; for (let i = mc.tris[0]; i < mc.tris[1]; i++) for (const p of m.tris[i].p) { const r = Math.hypot(p[0] - 0, p[1] - 0); } for (let i = mc.tris[0]; i < mc.tris[1]; i++) for (const p of m.tris[i].p) { const cx = (D["l-taj"].corpi.find(x => x.nome === "Cupola principale").centro); const rr = Math.hypot(p[0] - M.loc(cx, D["l-taj"].centro)[0], p[1] - M.loc(cx, D["l-taj"].centro)[1]); if (rr > rmax) { rmax = rr; zr = p[2]; } }
    assert.ok(Math.abs(rmax - 16.81) < 0.05, "raggio massimo disegnato " + rmax); assert.ok(Math.abs(zr - (40.4 + 9.24)) < 0.7 || Math.abs(zr - (40.4 + 10.88)) < 0.7, "il punto piu' largo sta a ~9-11 m sopra il tamburo: " + zr);
    // altezze e resto del Taj
    assert.equal(m.nCorpi, 15); assert.ok(Math.abs(m.altezza - 73) < 0.01); for (const x of c.filter(y => /Minareto .* \(fusto\)/.test(y.nome))) { assert.equal(x.raggio, 3.4); assert.equal(x.min_height, 6); assert.equal(x.min_height + x.height, 36.6); }
  } finally { delete globalThis.MODELLI3D; }
  // motore: un profilo non valido (quote non crescenti, meno di 3 punti, raggi nulli) si scarta e si disegna la semisfera; uno valido si segue
  const cup = (profilo) => M.costruisci(cubo([{ nome: "C", forma: "cupola", centro: dl(0, 0), raggio: 4, min_height: 10, height: 6, profilo }])).corpi.find(x => x.nome === "C"), n = x => x.tris[1] - x.tris[0];
  assert.equal(n(cup(undefined)), 8 * 28 * 2, "semisfera di prima"); assert.equal(n(cup([[0, 3], [3, 5], [6, 1]])), 2 * 28 * 2 + 28, "profilo di 3 punti: 2 anelli + coperchio"); assert.equal(n(cup([[0, 3], [3, 5], [2, 1]])), 8 * 28 * 2, "quote non crescenti: scartato"); assert.equal(n(cup([[0, 3], [3, 5]])), 8 * 28 * 2, "meno di 3 punti: scartato"); assert.equal(n(cup([[0, 3], [3, 0], [6, 1]])), 8 * 28 * 2, "raggio nullo: scartato");
  assert.equal(n(cup([[0, 3], [3, 5], [9, 1]])), 8 * 28 * 2, "profilo piu' alto del corpo: l'ultimo punto cade fuori e restano 2 punti, quindi scartato");
  // raggio di riferimento = stima dichiarata (come l'altezza di riferimento)
  const r0 = M.costruisci(cubo([{ nome: "Cil", forma: "cilindro", centro: dl(15, 0), min_height: 0, height: 20, raggio_riferimento: 2.5 }])), cc = r0.corpi.find(x => x.nome === "Cil"); assert.ok(cc && cc.stimato === true, "cilindro con raggio provvisorio: disegnato come stima");
  assert.ok(M.valida({ monumenti: [cubo([{ nome: "Cil", forma: "cilindro", centro: dl(15, 0), height: 20, raggio_riferimento: 2.5 }])] }).avvisi.some(a => /Cil: raggio provvisorio \(2\.5 m/.test(a))); assert.ok(M.valida({ monumenti: [cubo([{ nome: "Cil", forma: "cilindro", centro: dl(15, 0), height: 20 }])] }).avvisi.some(a => /Cil: saltato \(cilindro senza centro e raggio\)/.test(a)), "senza raggio ne' riferimento: saltato");
  const st = M.costruisci(cubo([{ nome: "S", forma: "prisma", vertici: sq(20, 0, 3), height: 5, stima: true }])).corpi.find(x => x.nome === "S"); assert.equal(st.stimato, true, "stima: true nei dati = corpo azzurro");
});

test("v153 3D: la camera dipende solo da come giri tu (mai dall'ora); bussola con Nord e Sole; il riepilogo «luce dorata» non c'e' piu'", () => {
  // stessa camera, Sole diverso: la geometria disegnata non cambia, cambiano solo luce e ombre
  const m = M.costruisci(cubo()), g = M.prepara(m, { w: 120, h: 96, yaw: 200, pitch: 30, zoom: .78 }), ids = Buffer.from(g.ids.buffer).toString("base64");
  const a = M.ombreggia(g, { az: 100, alt: 15 }), b = M.ombreggia(g, { az: 250, alt: 12 }); assert.equal(ids, Buffer.from(g.ids.buffer).toString("base64"), "ombreggia non tocca la geometria"); assert.notDeepEqual(Buffer.from(a.data), Buffer.from(b.data));
  // la schermata: cambiare l'ora non ricalcola la camera ne' cambia gli angoli
  const ui = src("foto-ui.js"), imp = ui.slice(ui.indexOf("function simImposta"), ui.indexOf("el.addEventListener(\"pointerdown\"")); assert.ok(!/prepara\(|sim\.yaw\s*=|sim\.pitch\s*=|disegna\(/.test(imp), "simImposta: solo luce e ombre");
  assert.ok(ui.includes("if (!sim.cam || sim.cam.yaw !== sim.yaw || sim.cam.pitch !== sim.pitch)"), "la camera si rifa solo se cambiano gli angoli");
  // bussola: con la camera a sud che guarda a nord il Nord e' in alto e l'Est a destra; a est che guarda a ovest il Nord e' a destra; a nord che guarda a sud il Nord e' in basso
  const dir = (yaw, az) => M.orientamento(yaw, 30).dir(az), near = (v, x, y) => Math.abs(v[0] - x) < 1e-6 && Math.abs(v[1] - y) < 1e-6;
  assert.ok(near(dir(180, 0), 0, -1) && near(dir(180, 90), 1, 0), "da sud"); assert.ok(near(dir(90, 0), 1, 0), "da est"); assert.ok(near(dir(270, 0), -1, 0), "da ovest"); assert.ok(near(dir(0, 0), 0, 1), "da nord");
  for (const yaw of [0, 45, 133, 270]) for (const az of [0, 90, 200]) { const v = dir(yaw, az); assert.ok(Math.abs(Math.hypot(v[0], v[1]) - 1) < 1e-9); }
  for (const q of ["function rosa3d(cx, W, ori, sole)", "M3.orientamento(sim.yaw, sim.pitch)", 'cx.fillText("N"', "sole.sopra"]) assert.ok(ui.includes(q), "manca " + q);
  const F = require(A_ + "fotoluce.js"); delete require.cache[require.resolve(A_ + "modelli3d-dati.js")]; delete globalThis.MODELLI3D; require(A_ + "modelli3d-dati.js"); try { assert.ok(F.htmlSimulazione("l-taj", "2027-01-05", 600, false, "3d").includes("N = Nord · ● = da dove viene il Sole")); } finally { delete globalThis.MODELLI3D; }
  // via il riepilogo della luce dorata (non serviva a decidere nulla)
  assert.equal(F.riepilogoDorata, undefined); assert.equal(F.htmlDorata, undefined); const lu = F.html(Date.UTC(2027, 0, 2, 4, 30), n => "", undefined, "tommaso", { modo: "luoghi", aperti: [] }); assert.ok(!/class="fl-w dor"|dor-r|Luce dorata nel programma|data-lu-vai/.test(lu) && lu.includes("data-sim=") && lu.includes("Luoghi del viaggio"));
  assert.ok(!/data-lu-vai/.test(ui) && !src("app.css").includes(".dor-r{") && !src("fotoluce.js").includes("riepilogoDorata"));
});

test("v153 rotazione: il 3D gira SOLO se trascini il disegno. Difetto trovato (c'era dalla v147): la registrazione di «pointerup» era finita in un commento, quindi il trascinamento non finiva mai e il cursore dell'ora girava il modello", () => {
  const ui = src("foto-ui.js"), righe = ui.split("\n");
  // ogni registrazione deve stare in codice vero, non dopo un «//» sulla stessa riga
  for (const ev of ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"]) { const r = righe.filter(l => l.includes('el.addEventListener("' + ev + '"')); assert.ok(r.length >= 1, ev + ": non registrato"); for (const l of r) assert.ok(!/\/\/[^\n]*el\.addEventListener\("/.test(l) && l.indexOf("//") === -1 || l.indexOf('el.addEventListener("' + ev + '"') < l.indexOf("//"), ev + ": dentro un commento -> " + l.slice(0, 120)); }
  // piu' in generale: nessuna riga ha un commento seguito da codice che chiude una funzione (la forma dell'errore)
  for (const l of righe) assert.ok(!/\/\/ [^\n]{0,200}(el\.addEventListener|const [a-zA-Z]+ = \(\) =>)/.test(l), "codice finito in un commento: " + l.slice(0, 140));
  const mv = ui.slice(ui.indexOf('el.addEventListener("pointermove"'), ui.indexOf('const fineDrag')); for (const q of ["ev.pointerId !== drag.id", 'ev.target.closest("[data-sim-cv]")', "drag = null; return;"]) assert.ok(mv.includes(q), "pointermove: manca " + q);
  assert.ok(ui.includes("drag = { id: ev.pointerId,") && ui.includes('{ drag = null; simImposta(Number(t.value), false); }'), "il cursore dell'ora chiude qualsiasi trascinamento");
  // simulazione del gesto con un finto «el»: tocco+rilascio, poi movimento altrove (il cursore) -> non cambia gli angoli; trascinamento vero -> cambia
  const prove = (gesto) => { const cb = {}; const el = { addEventListener: (e, f) => { (cb[e] = cb[e] || []).push(f); }, querySelector: () => null }; let sim = { yaw: 180, pitch: 30 }, drag = null, rafId = 0, chiamate = 0;
    const cvEl = { closest: () => cvEl }, altro = { closest: () => null };
    const evCanvas = (id, x, y, extra) => Object.assign({ pointerId: id, clientX: x, clientY: y, pointerType: "touch", buttons: 1, target: cvEl }, extra), evAltro = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y, pointerType: "touch", buttons: 1, target: altro });
    const down = ev => { const cv = ev.target && ev.target.closest ? ev.target.closest("[data-sim-cv]") : null; if (!cv || !sim) return; drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw: sim.yaw, pitch: sim.pitch }; };
    const move = ev => { if (!drag || !sim) return; if (ev.pointerId !== drag.id || (ev.pointerType === "mouse" && ev.buttons === 0) || !(ev.target && ev.target.closest && ev.target.closest("[data-sim-cv]"))) { drag = null; return; } sim.yaw = ((drag.yaw - (ev.clientX - drag.x) * 0.6) % 360 + 360) % 360; sim.pitch = Math.max(8, Math.min(80, drag.pitch + (ev.clientY - drag.y) * 0.3)); chiamate++; };
    const up = () => { drag = null; };
    gesto({ down, move, up, evCanvas, evAltro }); return { yaw: sim.yaw, pitch: sim.pitch, chiamate }; };
  const A = prove(g => { g.down(g.evCanvas(1, 100, 60)); g.up(); for (let i = 0; i < 10; i++) g.move(g.evAltro(2, 20 + i * 30, 300)); }); assert.deepEqual([A.yaw, A.pitch, A.chiamate], [180, 30, 0], "tocco, rilascio, cursore: nessuna rotazione");
  const B = prove(g => { g.down(g.evCanvas(1, 100, 60)); for (let i = 0; i < 10; i++) g.move(g.evAltro(2, 20 + i * 30, 300)); }); assert.deepEqual([B.yaw, B.pitch, B.chiamate], [180, 30, 0], "rilascio PERSO e poi il cursore: nessuna rotazione");
  const C = prove(g => { g.down(g.evCanvas(1, 200, 100)); g.move(g.evCanvas(1, 150, 110)); g.move(g.evCanvas(1, 90, 120)); g.up(); }); assert.ok(C.chiamate === 2 && Math.abs(C.yaw - ((180 - (90 - 200) * 0.6 + 360) % 360)) < 1e-9 && C.pitch > 30, "il trascinamento vero ruota: " + JSON.stringify(C));
  const D = prove(g => { g.down(g.evCanvas(1, 200, 100)); g.move(g.evCanvas(9, 150, 110)); g.move(g.evCanvas(1, 100, 110)); }); assert.equal(D.chiamate, 0, "un altro dito sul disegno non ruota e chiude il gesto");
});

/* ---------- v155: la mappa del luogo ---------- */
const Mp = require(A_ + "mappa.js"), Cm = [27.1751, 78.0421];
const mappaProva = () => ({ versione: 1, mappe: [{ id: "l-taj", centro: Cm, raggio_m: 650, perche_raggio: "prova",
  strade: [{ tipo: "viale", nome: "Strada", punti: [dl(-400, -170), dl(0, -150), dl(400, -170)] }, { tipo: "sentiero", nome: null, punti: [dl(0, -150), dl(0, -60)] }],
  edifici: [{ nome: "A", vertici: [dl(-300, -200), dl(-240, -200), dl(-240, -260), dl(-300, -260)], height: 12 }, { nome: "B", vertici: [dl(-220, -210), dl(-170, -210), dl(-170, -260), dl(-220, -260)], height: null }, { nome: "C", vertici: [dl(120, -220), dl(200, -220), dl(200, -290), dl(120, -290)], height: 18 }],
  acqua: [{ nome: "Fiume", vertici: [dl(-650, 200), dl(0, 260), dl(650, 200), dl(650, 420), dl(-650, 420)] }], verde: [{ nome: "Giardino", vertici: [dl(-150, 90), dl(150, 90), dl(150, -90), dl(-150, -90)] }],
  punti_di_vista: [{ nome: "Sul fiume", punto: dl(40, 330), cosa_si_vede: "il mausoleo", azimut_verso_monumento: 187, distanza_m: 330, accesso: "con biglietto", fonte: "prova" }, { nome: "Ingresso sud", punto: dl(0, -170), azimut_verso_monumento: 0, distanza_m: 170, accesso: "libero", fonte: "prova" }] }] });
const caricaModelli = () => { delete require.cache[require.resolve(A_ + "modelli3d-dati.js")]; delete globalThis.MODELLI3D; require(A_ + "modelli3d-dati.js"); globalThis.Modello3D = M; globalThis.Mappa = Mp; };
test("v155 mappa.js: i dati si controllano e si scartano senza fidarsi (raggio, poligoni che si incrociano, altezze impossibili, punti fuori area, distanze sbagliate)", () => {
  const ok = Mp.valida(mappaProva()); assert.equal(ok.ok, true, ok.errori.join(" | ")); assert.equal(ok.mappe, 1); assert.deepEqual(Mp.valida(null).ok, false); assert.equal(Mp.valida({}).ok, false);
  const m = mappaProva().mappe[0], cattiva = Object.assign({}, m, { raggio_m: 30 }); assert.equal(Mp.valida({ mappe: [cattiva] }).ok, false, "raggio troppo piccolo"); assert.equal(Mp.valida({ mappe: [Object.assign({}, m, { centro: [999, 0] })] }).ok, false); assert.equal(Mp.valida({ mappe: [m, m] }).ok, false, "id doppio");
  const sporca = Object.assign({}, m, { raggio_m: 800,
    strade: m.strade.concat([{ tipo: "viale", nome: "Una sola punta", punti: [dl(0, 0)] }, { tipo: "boh", nome: null, punti: [dl(0, 0), dl(10, 0)] }]),
    edifici: m.edifici.concat([{ nome: "Farfalla", vertici: [dl(20, 0), dl(30, 0), dl(30, 10), dl(25, -5), dl(20, 10)], height: 5 }, { nome: "Altissimo", vertici: [dl(40, 0), dl(50, 0), dl(50, 10), dl(40, 10)], height: 999 }, { nome: "Lontano", vertici: [dl(5000, 0), dl(5010, 0), dl(5010, 10), dl(5000, 10)], height: 5 }]),
    punti_di_vista: m.punti_di_vista.concat([{ nome: "Fuori", punto: dl(0, 4000) }, { nome: "Senza coordinate", punto: null }, { nome: "Distanza sbagliata", punto: dl(0, -100), distanza_m: 400, azimut_verso_monumento: 0 }]) });
  const r = Mp.pulisciMappa(sporca), av = r.av.join(" | "); assert.ok(r.mappa && r.er.length === 0);
  for (const q of ["raggio 800 m fuori dall'intervallo", "Una sola punta", "«Farfalla»: poligono con auto-intersezioni", "«Altissimo»: altezza 999 non plausibile", "«Lontano»: fuori dall'area", "fuori dal raggio 800 m (scartato)", "«Senza coordinate»: nome o coordinate non validi", "«Distanza sbagliata»: distanza dichiarata 400 m, calcolata 10"]) assert.ok(av.includes(q), "manca l'avviso: " + q + "\n" + av);
  assert.ok(!r.mappa.edifici.some(e => e.nome === "Farfalla" || e.nome === "Lontano"), "scartati"); assert.equal(r.mappa.edifici.find(e => e.nome === "Altissimo").height, null, "altezza impossibile ignorata, edificio tenuto"); assert.equal(r.mappa.strade.length, 3, "la strada con un punto solo e' scartata; il tipo sconosciuto diventa «strada»"); assert.equal(r.mappa.strade[2].tipo, "strada");
  assert.deepEqual(r.mappa.punti_di_vista.map(p => p.nome), ["Sul fiume", "Ingresso sud", "Distanza sbagliata"], "i punti validi restano"); assert.deepEqual(Object.keys(Mp.indice({ mappe: [m, { id: "l-x", centro: Cm, raggio_m: 300 }] })), ["l-taj"], "senza elementi disegnabili: niente mappa");
});
test("v155 mappa.js: geometria dell'ombra vera (lunghezza = altezza / tan(altezza del Sole)), lati al Sole, GPS, zoom, colori del terreno", () => {
  const sole = (az, alt) => ({ az, alt }), cubo10 = { forma: "prisma", base: [[-5, -5], [5, -5], [5, 5], [-5, 5]], z0: 0, z1: 10 };
  const est = Mp.ombraForma(cubo10, sole(90, 45)), xs = est.flat().map(p => p[0]), ys = est.flat().map(p => p[1]); assert.ok(Math.abs(Math.min(...xs) + 15) < 1e-6 && Math.abs(Math.max(...xs) - 5) < 1e-6, "Sole a est a 45 gradi: l'ombra arriva 10 m a ovest (da -15 a 5): " + Math.min(...xs)); assert.ok(Math.abs(Math.min(...ys) + 5) < 1e-6 && Math.abs(Math.max(...ys) - 5) < 1e-6);
  const sud = Mp.ombraForma(cubo10, sole(180, 30)).flat(), l30 = 10 / Math.tan(30 * Math.PI / 180); assert.ok(Math.abs(Math.max(...sud.map(p => p[1])) - (5 + l30)) < 1e-6, "Sole a sud a 30 gradi: ombra verso nord lunga " + l30.toFixed(2)); assert.deepEqual(Mp.ombraForma(cubo10, sole(90, 1)), [], "Sole quasi all'orizzonte: niente ombra disegnata"); assert.deepEqual(Mp.ombraForma(cubo10, null), []);
  const alta = Mp.ombraForma(cubo10, sole(90, 60)).flat(); assert.ok(Math.min(...alta.map(p => p[0])) > -5 - 10 / Math.tan(60 * Math.PI / 180) - 1e-6 && Math.min(...alta.map(p => p[0])) < -10, "Sole alto: ombra piu' corta");
  const cil = Mp.ombraForma({ forma: "cilindro", base: Array.from({ length: 16 }, (_, i) => [Math.cos(i / 16 * 2 * Math.PI) * 3, Math.sin(i / 16 * 2 * Math.PI) * 3]), z0: 0, z1: 30, centro: [0, 0], raggio: 3 }, sole(90, 45)).flat(); assert.ok(Math.abs(Math.min(...cil.map(p => p[0])) + 33) < 0.01, "minareto da 30 m con raggio 3 m: la punta dell'ombra e' a 33 m dal centro (30 di altezza + 3 di raggio)");
  const cupola = Mp.ombraForma({ forma: "cupola", centro: [0, 0], raggio: 10, z0: 20, z1: 30 }, sole(90, 45)).flat(); const mc = Math.min(...cupola.map(p => p[0])); assert.ok(mc < -33 && mc > -35, "cupola da 20 a 30 m, raggio 10: la punta dell'ombra a 45 gradi sta a circa 34 m (20 + 10 sin + 10 cos al massimo)  -> " + mc); assert.ok(Math.max(Mp.altezzaMassima([cubo10, { z1: 73 }])) === 73);
  // lati in luce: con il Sole a est, solo il lato est del cubo (il lato con x = +5)
  const ccwBase = cubo10.base, lu = Mp.latiInLuce(Object.assign({}, cubo10, { base: ccwBase }), sole(90, 30)); assert.equal(lu.filter(Boolean).length, 1, "un solo lato al Sole"); const i = lu.indexOf(true), a = ccwBase[i], b = ccwBase[(i + 1) % 4]; assert.ok(a[0] === 5 && b[0] === 5, "il lato est"); assert.ok(Mp.latiInLuce(cubo10, sole(90, 1)).every(v => v === false), "Sole all'orizzonte: nessun lato"); assert.equal(Mp.latiInLuce({ forma: "cupola" }, sole(90, 30)), null);
  // GPS e zoom
  const mp = Mp.prepara(Mp.indice(mappaProva())["l-taj"], Cm), g = Mp.gpsLocale(mp, { lat: dl(100, -200)[0], lon: dl(100, -200)[1], acc: 20 }); assert.ok(Math.abs(g.x - 100) < 12 && Math.abs(g.y + 200) < 5 && g.dentro && g.acc === 20); assert.equal(Mp.gpsLocale(mp, { lat: 10, lon: 10 }).dentro, false, "GPS lontano: non si disegna"); assert.equal(Mp.gpsLocale(mp, null), null);
  const rv = Mp.raggiVista(mp, [cubo10]); assert.ok(rv.mon <= rv.zona && rv.zona <= rv.area && rv.area === 650 && rv.mon >= 60, JSON.stringify(rv)); const rvTaj = Mp.raggiVista(mp, [{ base: [[-150, -50], [150, -50], [150, 50], [-150, 50]], z0: 0, z1: 5 }]); assert.ok(rvTaj.mon > 160 && rvTaj.mon < 190, "il monumento da 300 m di larghezza: " + rvTaj.mon);
  // terreno a colori: strada bianca, fiume azzurro, giardino verde, edificio grigio; fuori mappa null
  const T = Mp.terreno(mp, { N: 640, R: 260 }), c = (x, y) => M.campionaTerreno(T, x, y).map(v => Math.round(v * 255)), vicino = (a, b, tol) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
  assert.ok(vicino(c(0, -150), [243, 240, 230], 4), "viale: " + c(0, -150)); assert.ok(vicino(c(200, 255), [168, 196, 216], 4), "fiume: " + c(200, 255)); assert.ok(vicino(c(100, 50), [191, 208, 160], 4), "giardino: " + c(100, 50)); assert.ok(vicino(c(-250, -230), [189, 180, 160], 4), "edificio: " + c(-250, -230)); assert.ok(vicino(c(-200, 120), [214, 206, 185], 4), "terra: " + c(-200, 120)); assert.equal(M.campionaTerreno(T, 300, 0), null); assert.equal(M.campionaTerreno(T, 0, -300), null);
});
test("v155 3D con terreno: la mappa dipinge ogni pixel (difetto trovato: un commento aveva inghiottito la riga del colore), strade e fiume si vedono, gli edifici intorno con altezza fanno ombra e non decidono l'inquadratura", () => {
  caricaModelli(); globalThis.MAPPE = Mp.indice(mappaProva()); const F = require(A_ + "fotoluce.js");
  try {
    const sc = F.scena3d("l-taj"); assert.equal(sc.contesto, 2, "solo gli edifici con altezza (A=12 m, C=18 m)"); assert.ok(sc.terreno && sc.discoMin > 250 && sc.discoMin < 300);
    const m0 = M.costruisci(globalThis.MODELLI3D["l-taj"]), m = M.costruisci(sc.dati, { discoMin: sc.discoMin }); assert.equal(m.nCorpi, m0.nCorpi + 2); assert.equal(m.altezza, m0.altezza, "gli edifici intorno non cambiano l'altezza del monumento"); assert.equal(m.core.length, m0.core.length, "ne' l'inquadratura"); assert.ok(m.disco >= 265 - 1e-6 && m0.disco < m.disco, "terreno piu' largo"); assert.ok(m.corpi.filter(c => c.contesto).length === 2);
    const g = M.prepara(m, { w: 120, h: 96, yaw: 180, pitch: 30, zoom: .78 }); for (const s of [{ az: 250, alt: 12 }, { az: 110, alt: 22 }, { az: 0, alt: -20 }]) for (const terreno of [null, sc.terreno]) { const img = M.ombreggia(g, s, { terreno }); let opachi = 0; for (let i = 3; i < img.data.length; i += 4) if (img.data[i]) opachi++; let geo = 0; for (let i = 0; i < g.W * g.H; i++) if (g.ids[i] >= 0) geo++; assert.equal(opachi, geo, "ogni pixel con geometria e' dipinto (" + JSON.stringify(s) + ", terreno " + !!terreno + ")"); }
    // il terreno dipinto cambia davvero con la mappa (azzurro del fiume dove c'e' il fiume): il Sole alto, vista dall'alto sopra il fiume
    const ga = M.prepara(m, { w: 160, h: 160, yaw: 0, pitch: 85, zoom: .35 }), con = M.ombreggia(ga, { az: 180, alt: 70 }, { terreno: sc.terreno }), senza = M.ombreggia(ga, { az: 180, alt: 70 }, {}); let diversi = 0; for (let i = 0; i < ga.W * ga.H; i++) if (ga.ids[i] >= 0 && m.tris[ga.ids[i]].b === m.gb && (con.data[i * 4] !== senza.data[i * 4] || con.data[i * 4 + 2] !== senza.data[i * 4 + 2])) diversi++; assert.ok(diversi > 3000, "pixel di terreno colorati dalla mappa: " + diversi);
    // senza mappa: stessa scena di prima
    delete globalThis.MAPPE; const s0 = F.scena3d("l-taj"); assert.equal(s0.terreno, null); assert.equal(s0.contesto, 0); assert.equal(s0.discoMin, 0);
  } finally { delete globalThis.MAPPE; delete globalThis.MODELLI3D; }
  // nessuna riga con un commento che inghiotte codice, nei file toccati
  for (const n of ["modello3d.js", "mappa.js", "fotoluce.js", "foto-ui.js"]) for (const l of src(n).split("\n")) { const s = l.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, '""'), k = s.indexOf("//"); if (k < 0) continue; assert.ok(!/(\bpx\[o4\]|\bel\.addEventListener\(|\breturn [{\w(]|\bconst \w+ =)/.test(s.slice(k + 2)), n + ": codice dopo un commento -> " + l.trim().slice(0, 110)); }
});
test("v156 mappa nella simulazione: niente selettore, stessa cornice con zoom del Diario, tessere di OpenStreetMap solo con internet e solo dove non c'e' la piantina offline", () => {
  caricaModelli(); const F = require(A_ + "fotoluce.js"), tx = h => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim(), D = "2027-01-05", DH = "2027-01-04";
  delete globalThis.MAPPE;
  // senza internet e senza piantina: la pianta di prima, con la spiegazione
  const off = F.htmlSimulazione("l-hawa", DH, 600, false, "pianta", { rete: false }); assert.ok(off.includes('class="sim-svg"') && !off.includes("data-sim-cornice") && off.includes("Senza internet"), "senza rete: pianta + nota");
  assert.equal((off.match(/class="tl"/g) || []).length, 0);
  // con internet: Hawa Mahal non ha dati propri, ma ha la mappa con le tessere, il Sole, la faccia, il copyright
  const on = F.htmlSimulazione("l-hawa", DH, 600, false, "pianta", { rete: true }); assert.ok(on.includes("data-sim-cornice") && on.includes("© OpenStreetMap") && !on.includes("sim-zm") && !on.includes('class="sim-svg"'), "con rete: cornice, copyright, niente selettore");
  const nt = (on.match(/class="tl"/g) || []).length; assert.ok(nt >= 4 && nt <= 25, "tessere: " + nt); assert.ok(/https:\/\/tile\.openstreetmap\.org\/1[5-8]\/\d+\/\d+\.png/.test(on), "indirizzo delle tessere"); assert.ok(/data-zm="piu"/.test(on) && /data-zm="meno"/.test(on) && /data-zm="reset"/.test(on), "i tre tasti del Diario"); assert.ok(on.includes("data-sim-scala") && on.includes("sim-nord"), "scala e Nord");
  assert.ok(/non la so: le ombre non sono disegnate/.test(tx(on)), "dice che le ombre degli edifici non ci sono"); assert.ok(!/sim-pvs|Punti di vista/.test(on + F.htmlSimDet("l-hawa", DH, 600, false, { pv: 0 })), "nessun punto di vista dove non ci sono dati");
  // tessere: la tessera che contiene il centro lo contiene davvero; il numero resta contenuto; poli e valori sbagliati non producono nulla
  const C = [26.9239, 75.8267], tt = Mp.tessere(C, 300); assert.ok(tt && tt.tessere.length >= 4 && tt.tessere.length <= 25 && tt.z >= 15 && tt.z <= 18, JSON.stringify([tt.z, tt.tessere.length]));
  assert.ok(tt.tessere.some(q => q.e <= 0 && q.e + q.w >= 0 && q.n >= 0 && q.n - q.w <= 0), "una tessera copre il centro"); const bb = tt.tessere.reduce((a, q) => ({ e0: Math.min(a.e0, q.e), e1: Math.max(a.e1, q.e + q.w), n0: Math.min(a.n0, q.n - q.w), n1: Math.max(a.n1, q.n) }), { e0: 1e9, e1: -1e9, n0: 1e9, n1: -1e9 }); assert.ok(bb.e0 <= -300 && bb.e1 >= 300 && bb.n0 <= -300 && bb.n1 >= 300, "le tessere coprono tutta l'area (±300 m): " + JSON.stringify(bb));
  const k = Math.cos(C[0] * Math.PI / 180), mpx = 2 * Math.PI * 6378137 * k / Math.pow(2, tt.z) / 256; assert.ok(mpx > 0.2 && mpx < 3, "metri per pixel di tessera: " + mpx); assert.ok(tt.tessere.every(q => Math.abs(q.w - tt.lato) < 1e-6));
  assert.ok(Mp.tessere(C, 1200).z < tt.z && Mp.tessere(C, 1200).tessere.length <= 25, "area piu' grande: zoom piu' basso e tessere sempre poche"); assert.equal(Mp.tessere([89, 0], 300), null); assert.equal(Mp.tessere([999, 0], 300), null); assert.equal(Mp.tessere(C, -1), null);
  const wrap = Mp.tessere([0.0, 179.999], 500); assert.ok(wrap.tessere.every(q => q.x >= 0 && q.x < Math.pow(2, wrap.z)), "oltre l'antimeridiano i numeri tornano dentro");
  // mappa generica e scala
  assert.equal(Mp.generica([26.9, 75.8], "alta").R, 300); assert.equal(Mp.generica([26.9, 75.8], "media").R, 450); assert.equal(Mp.generica([26.9, 75.8], "zona").R, 1200); assert.equal(Mp.generica(null, "alta"), null); assert.equal(Mp.generica([26.9, 75.8], "alta").generica, true);
  const s1 = Mp.scala(650, 340, 1), s2 = Mp.scala(650, 340, 2); assert.ok(s1.m > s2.m || s1.px !== s2.px, "con piu' zoom la scala cambia"); assert.ok(Math.abs(s1.px - s1.m / (1300 / 340)) < 1e-6, "px = metri / (metri per px)"); assert.ok(s1.px > 35 && s1.px < 140, "barra di dimensioni leggibili: " + s1.px); assert.equal(Mp.scala(650, 340, 400).m, 1, "zoom altissimo: la scala non scende sotto 1 m"); assert.equal(Mp.scala(0, 340, 1), null); assert.equal(Mp.scala(5000, 340, 1).testo.slice(-2), "km");
  // con la piantina offline (6 monumenti): la mappa e' tutta l'area, niente tessere, la stessa cornice; i punti di vista sono nell'elenco
  globalThis.MAPPE = Mp.indice(mappaProva());
  try {
    assert.equal(F.haMappa("l-taj"), true); const h = F.htmlSimulazione("l-taj", D, 600, false, "pianta", { rete: true }); assert.ok(h.includes(">Mappa</button>") && h.includes("data-sim-cornice") && !h.includes("sim-zm") && !h.includes("class=\"tl\"") && !h.includes("© OpenStreetMap"), "offline: nessuna tessera");
    assert.ok(/viewBox="-650 -650 1300 1300"/.test(h), "tutta l'area (raggio 650 m): lo zoom lo fa la cornice, non il disegno"); assert.ok(h.includes('data-raggio="650"'));
    const solo = F.svgMappaSolo("l-taj", D, 780, { rete: true }); assert.ok(solo.startsWith("<svg class=\"sim-map-svg\"") && !solo.includes("class=\"tl\"") && !solo.includes("data-zm"), "solo il disegno: e' quello che cambia con l'ora"); assert.equal(F.svgMappaSolo("l-nonesiste", D, 780, {}), "");
    const ombre = ora => (F.svgMappaSolo("l-taj", D, ora, {}).match(/opacity="\.36"/g) || []).length; assert.equal(ombre(600), 1); assert.equal(ombre(60), 0, "di notte: niente ombre"); assert.equal(ombre(1070), 0, "Sole quasi all'orizzonte: niente ombre");
    const fig = F.svgMappaSolo("l-taj", D, 600, { pv: 1, gps: { lat: dl(0, -100)[0], lon: dl(0, -100)[1], acc: 15 } }); assert.ok(fig.includes('data-sim-pv="0"') && fig.includes('data-sim-pv="1"') && (fig.match(/#2B7BFF/g) || []).length >= 2, "punti di vista e GPS"); assert.ok(!F.svgMappaSolo("l-taj", D, 600, {}).includes("#2B7BFF"), "senza GPS: nessun punto blu");
    assert.ok(/calc\(\d+(\.\d+)?px \* var\(--u, 1\) \/ var\(--z, 1\)\)/.test(F.svgMappaSolo("l-taj", D, 600, {})) && F.svgMappaSolo("l-taj", D, 600, {}).includes('class="dcd"') && /--u:\d/.test(F.svgMappaSolo("l-taj", D, 600, {})), "spessori e segnaposto restano della stessa grandezza a ogni zoom (come il Diario)");
    // facce: dove non ci sono corpi si disegna una barretta per faccia con il colore della luce
    delete globalThis.MAPPE; const gen = F.svgMappaSolo("l-hawa", DH, 600, { rete: true }); assert.ok(/#FF7A00|#F2B35C|#F6DDAA|#6B6760|#CFC9BA|#1B1B1B/.test(gen) && !gen.includes("fill=\"#E8E1D0\""), "barretta della faccia e sfondo trasparente (si vedono le tessere)");
    globalThis.MAPPE = Mp.indice(mappaProva());
    // punti di vista: scegli tu. Niente «consigliato»; l'etichetta e' un calcolo e lo dice
    const det = F.htmlSimDet("l-taj", D, 600, false, { pv: 0 }), tt2 = tx(det); assert.ok(det.includes("Punti di vista") && det.includes('data-sim-pvl="0" aria-pressed="true"') && det.includes('data-sim-pvl="1" aria-pressed="false"'), "elenco");
    assert.ok(tt2.includes("Li scegli tu") && tt2.includes("è un calcolo") && tt2.includes("Non è un giudizio sul posto"), "dice che l'etichetta e' un calcolo"); { const sez = /<section class="sim-pvs">[^]*?<\/section>/.exec(det)[0]; assert.ok(!/consigliat|migliore per|da non perdere|ottimo/i.test(tx(sez).replace(/Luce migliore, secondo la fonte/g, "")), "nessun consiglio senza motivo, nell'elenco dei punti di vista"); }
    assert.ok(/Sul fiume a 331 m · da N · con biglietto/.test(tt2) && /Ingresso sud a 172 m · da S · libero/.test(tt2) && tt2.includes("il mausoleo") && tt2.includes("Fonte: prova") && /href="guru:\/\//.test(det) && /Sole sulla sinistra: luce di lato/.test(tt2), tt2.slice(0, 500));
    assert.ok(/(controluce|Sole alle spalle|luce da destra|luce da sinistra|Sole quasi all'orizzonte|Sole sotto l'orizzonte)/.test(det) && det.includes('class="sim-lp"'), "etichetta calcolata su ogni punto"); assert.ok(!F.htmlSimDet("l-taj", D, 600, false, {}).includes("sim-pvd"), "dettaglio solo se tocchi un punto");
    const p = az => ({ guardaVerso: az }), L = (az, s) => F.lucePunto(p(az), s), SS = (az, s) => F.statoLucePunto(p(az), s); assert.match(L(0, { az: 0, alt: 30 }), /controluce/); assert.match(L(0, { az: 180, alt: 30 }), /alle tue spalle/); assert.match(L(0, { az: 90, alt: 30 }), /destra/); assert.match(L(0, { az: 270, alt: 30 }), /sinistra/); assert.match(L(350, { az: 20, alt: 30 }), /controluce/, "attraversa lo zero"); assert.equal(SS(0, { az: 90, alt: 1 }), "basso"); assert.equal(SS(0, { az: 90, alt: -10 }), "buio");
    // il punto vero «stimato» e' dichiarato come tale
    const veri = (() => { delete globalThis.MAPPE; delete require.cache[require.resolve(A_ + "mappe-dati.js")]; require(A_ + "mappe-dati.js"); return globalThis.MAPPE; })(); assert.ok(veri["l-humayun"].punti_di_vista.some(q => /stimat/i.test((q.note || "") + (q.fonte || ""))), "i dati veri hanno punti stimati"); globalThis.MAPPE = veri;
    assert.ok(tx(F.htmlSimDet("l-humayun", "2026-12-27", 600, false, {})).includes("posizione stimata"), "il punto stimato lo dice");
    // dove sta un punto sulla mappa, e lo zoom con cui si apre
    const fp = F.frazionePunto("l-taj", 0); assert.ok(fp.fx > 0.45 && fp.fx < 0.55 && fp.fy > 0.2 && fp.fy < 0.4, "Mehtab Bagh a nord del centro: " + JSON.stringify(fp)); assert.equal(F.frazionePunto("l-taj", 99), null);
    for (const id of ["l-taj", "l-humayun", "l-forterosso", "l-fatehpur", "l-jama", "l-jagdish"]) { const z = F.zoomIniziale(id); assert.ok(z >= 1 && z <= 6, id + " " + z); } assert.ok(F.zoomIniziale("l-jagdish") > F.zoomIniziale("l-humayun"), "il tempio piccolo si apre piu' vicino"); assert.equal(F.zoomIniziale("l-hawa"), 1, "senza piantina: tutta l'area");
    assert.ok(F.htmlSimulazione("l-taj", D, 600, false, "3d", { rete: true }).includes("data-sim-cv"), "il 3D c'e' ancora");
  } finally { delete globalThis.MAPPE; delete globalThis.MODELLI3D; }
  const ui = src("foto-ui.js"), css = src("app.css"), k2 = css.indexOf("/* ===== v156"); assert.ok(k2 > 0);
  for (const q of ["const rete = () =>", "const opzSim = () =>", "function aggiornaFig(subito, tutto)", "F.svgMappaSolo", "function avviaMappa()", "function rilascia()", "root.MappaZoom.collega(el)", "root.MappaZoom.suZoom =", "root.MappaZoom.mostra(bx, fp.fx, fp.fy)", "F.zoomIniziale(sim.id)", "F.haMappaSim(sim.id, rete())", "contains(\"tl\")", "data-sim-offline", "zoomDiario"]) assert.ok(ui.includes(q), "foto-ui: manca " + q);
  assert.ok(!ui.includes("data-sim-zm") && !ui.includes("sim.zm") && !ui.includes("zoomPer"), "il selettore non c'e' piu'"); assert.ok(!src("fotoluce.js").includes("data-sim-zm") && !src("app.css").includes(".sim-zm"), "ne' nell'HTML ne' nel CSS");
  const imp = ui.slice(ui.indexOf("function simImposta"), ui.indexOf('el.addEventListener("pointerdown"')); assert.ok(!/prepara\(|sim\.yaw\s*=|disegna\(/.test(imp), "cambiare l'ora non rifa la camera ne' la pagina");
  for (const q of [".sim-fr{", ".sim-scala{", ".sim-nord{", ".sim-attr{", ".sim-lp{", ".sim-pvb{", ".sim-pvd{", ".lg-l{"]) assert.ok(css.slice(k2 - 2000).includes(q) || css.includes(q), "css " + q);
  const ix = src("index.html"), sw = src("sw.js"); for (const f of ["mappa.js", "mappe-dati.js", "mappa-zoom.js"]) { assert.ok(sw.includes('"' + f + '"'), f + " in cache"); assert.ok(ix.includes('<script src="' + f + '"></script>'), f + " in pagina"); }
  const pm = src("mappa.js").replace(/\/\*[^]*?\*\//g, ""); assert.ok(!/fetch\(|XMLHttpRequest/.test(pm), "mappa.js non fa richieste: gli indirizzi delle tessere li usa il browser (<image>)"); assert.equal((pm.match(/https?:\/\/[^"'\s)]+/g) || []).join(","), "https://tile.openstreetmap.org/", "l'unico indirizzo esterno e' quello delle tessere");
});

test("v158 mappe spedite (v173: 19 = le 10 di prima + 9 nuove senza 3D; qui si controllano le 10 di prima): 10 mappe (6 con il modello 3D, 4 senza), tutte controllate senza avvisi, centrate sul luogo, con i loro limiti dichiarati (difetto trovato: dalla v156 questo controllo mancava)", () => {
  delete globalThis.MAPPE; delete require.cache[require.resolve(A_ + "mappe-dati.js")]; require(A_ + "mappe-dati.js"); const D = globalThis.MAPPE, CON3D = ["l-taj", "l-humayun", "l-forterosso", "l-fatehpur", "l-jama", "l-jagdish"], SENZA3D = ["l-ranakpur", "l-haveli", "l-ghat", "l-assi"];
  assert.deepEqual(Object.keys(D).slice(0, 10), CON3D.concat(SENZA3D)); const v = Mp.valida({ mappe: CON3D.concat(SENZA3D).map(id => D[id]) }); assert.ok(v.ok && v.mappe === 10 && v.avvisi.length === 0, "senza errori ne' avvisi: " + v.errori.concat(v.avvisi).join(" | "));
  caricaModelli(); globalThis.window = globalThis; require(A_ + "guida-dati.js"); const co = {}; for (const tp of Object.values(globalThis.GUIDA)) for (const l of tp.luoghi) co[l.id] = l.coord;
  for (const id of CON3D) { assert.ok(globalThis.MODELLI3D[id], id + ": ha il modello 3D"); assert.ok(Math.hypot(...Mp.loc(D[id].centro, globalThis.MODELLI3D[id].centro)) < 1, id + ": stesso centro del modello"); assert.ok(D[id].strade.length > 10 && D[id].edifici.length > 0 && D[id].punti_di_vista.length >= 1, id + ": strade, edifici, almeno un punto di vista"); }
  for (const id of SENZA3D) { assert.ok(!globalThis.MODELLI3D[id], id + ": non ha il 3D"); assert.ok(Math.hypot(...Mp.loc(D[id].centro, co[id])) < 1, id + ": stesso centro del luogo nella guida"); assert.ok(D[id].strade.length >= 5 && D[id].edifici.length > 0, id + ": strade ed edifici"); assert.ok(D[id].avvertenze.length >= 1, id + ": dichiara i suoi limiti"); }
  assert.equal(D["l-ranakpur"].edifici.filter(e => e.principale).length, 1, "Ranakpur: il contorno del tempio"); assert.ok(["l-haveli", "l-ghat", "l-assi"].every(id => !D[id].edifici.some(e => e.principale)), "dove il monumento non e' identificato: nessun contorno in evidenza");
  assert.ok(Object.values(D).every(m => m.edifici.every(e => e.height === null || (e.height > 0 && e.height < 400))), "altezze plausibili o assenti"); assert.equal(Object.values(D).slice(0, 10).flatMap(m => m.edifici).filter(e => e.height).length, 3, "le altezze note in tutto sono 3 (2 al Forte Rosso, 1 ostello ad Assi Ghat): gli altri edifici non fanno ombra e l'app lo dice");
  delete globalThis.MAPPE; delete globalThis.MODELLI3D;
});
