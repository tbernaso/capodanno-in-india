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
  const ui = src("foto-ui.js"); for (const q of ["function disegna3d()", "const simM = () =>", "M3.costruisci(root.MODELLI3D[sim.id])", "M3.prepara(sim.mod", "M3.ombreggia(sim.cam.g, S.sole)", 'data-sim-vista', 'data-sim-gira', '"pointerdown"', '"pointermove"', 'setPointerCapture', "const era = drag; drag = null; if (era && sim) disegna3d();", 'if (sim && sim.v === "3d") disegna3d();']) assert.ok(ui.includes(q), "foto-ui: manca " + q);
  assert.ok(ui.indexOf("function disegna3d()") < ui.indexOf("function disegna(anima)") && ui.indexOf("const simM = () =>") < ui.indexOf("function disegna(anima)"), "disegna3d e simM stanno allo stesso livello di disegna (chiamate da piu' punti)");
  const css = src("app.css"), i = css.indexOf("/* ===== v147"); assert.ok(i > 0); for (const q of [".sim-vista{", ".sim-cv{", "touch-action:none", "border-radius:18px", ".sim-gira{"]) assert.ok(css.slice(i).includes(q), "css " + q);
  const sw = src("sw.js"), ix = src("index.html"); for (const f of ["modello3d.js", "modelli3d-dati.js"]) { assert.ok(sw.includes('"' + f + '"'), f + " in cache"); assert.ok(ix.includes('<script src="' + f + '"></script>'), f + " in pagina"); assert.ok(fs.existsSync(A_ + f)); }
  assert.ok(ix.indexOf("modello3d.js") > ix.indexOf("fotoluce.js") && ix.indexOf("modello3d.js") < ix.indexOf("foto-ui.js"), "ordine degli script"); const dati = src("modelli3d-dati.js"); assert.ok(dati.includes("root.MODELLI3D = Object.assign(root.MODELLI3D || {},"), "contenitore dei modelli (unisce, non sovrascrive)");
  assert.ok(!/fetch\(|XMLHttpRequest|https?:\/\//.test(src("modello3d.js").replace(/\/\*[^]*?\*\//g, "")), "nessuna rete");
});

test("v148 dorata: «Luce dorata nel programma» in «Luoghi» (per ogni giorno quanti luoghi in programma sono in luce dorata, il giorno piu' ricco segnato, le fasce del Sole; il tocco apre il giorno)", () => {
  const F = require(A_ + "fotoluce.js"), tx = h => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim(), MSd = Date.UTC(2027, 0, 2, 4, 30);
  const R = F.riepilogoDorata(); assert.equal(R.righe.length, 15, "i 15 giorni con luoghi in programma (il 10/1 non ne ha)"); assert.equal(R.luoghi, 60); assert.equal(R.totale, 22, "22 luoghi su 60 in luce dorata"); assert.equal(R.max, 4); assert.deepEqual(R.migliori, ["2027-01-02"], "il giorno piu' ricco: sab 02/01 a Udaipur");
  const per = d => R.righe.find(r => r.d === d); assert.equal(per("2027-01-02").n, 4); assert.equal(per("2027-01-02").tot, 8); assert.deepEqual(per("2027-01-02").nomi.slice().sort(), ["Ambrai Ghat", "Bagore Ki Haveli", "Barca sul lago Pichola", "Fateh Sagar"]); assert.equal(per("2026-12-26").n, 0); assert.equal(per("2027-01-04").n, 0, "Jaipur il 4/1: nessuno");
  // coerente con «Dove scattare»: stessi luoghi, stessa luce
  for (const r of R.righe) assert.equal(r.n, F.doveScattare(r.d).filter(x => x.luceNome === "luce dorata" && !(x.regole && x.regole.chiusoOggi)).length, r.d); assert.ok(R.righe.every(r => r.n <= r.tot));
  // le fasce dorate sono quelle del Sole della citta' del mattino e della sera
  const g = F.TUTTI().find(x => x.data === "2027-01-02"); assert.deepEqual(per("2027-01-02").oroM, g.mattina.oro); assert.deepEqual(per("2027-01-02").oroS, g.sera.oro);
  // la pagina
  const h = F.html(MSd, n => "", undefined, "tommaso", { modo: "luoghi", aperti: [] }), i = h.indexOf('class="fl-w dor"'); assert.ok(i > 0 && h.indexOf("Luce dorata nel programma") > 0 && h.indexOf('class="fl-w dor"') < h.indexOf('data-acc="lu:'), "il riepilogo sta sopra i giorni");
  const sez = tx(h.slice(i, h.indexOf("</section>", i))); assert.ok(sez.includes("Il giorno con più luce dorata è sab 02/01 (Udaipur): 4 luoghi su 8"), sez.slice(0, 200)); assert.ok(sez.includes("sab 02/01 Udaipur · oggi 4 più ricco") && sez.includes("dom 27/12 Delhi 2 su 8") && sez.includes("sab 26/12 Delhi — su 7"), sez.slice(0, 600));
  assert.equal((h.match(/class="dor-r/g) || []).length, 15); assert.equal((h.match(/dor-best/g) || []).length, 1, "un solo giorno segnato"); assert.ok(h.includes('data-lu-vai="2027-01-02"') && h.includes('data-lu-vai="2027-01-06"') && h.includes("Delhi → Jaisalmer")); assert.ok(h.includes('style="width:100%"') && h.includes('style="width:0%"') && h.includes('style="width:25%"'), "barre in proporzione al giorno piu' ricco (1/4 = 25%)");
  assert.ok(!/undefined|NaN|\bnull\b/.test(h), "niente valori sporchi"); for (const v of ["generica", "android"]) assert.ok(!/undefined|NaN|\bnull\b/.test(F.html(MSd, n => "", undefined, v, { modo: "luoghi", aperti: [] })), v);
  // le altre pagine non cambiano
  assert.ok(!F.html(MSd, n => "", "2027-01-02", "tommaso").includes("dor-r") && !F.html(MSd, n => "", null, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 600 }).includes("dor-r"), "solo in «Luoghi»");
  // schermata e stile
  const ui = src("foto-ui.js"); for (const q of ['const lv = t.closest("[data-lu-vai]")', 'aperti.add("lu:" + lv.dataset.luVai)', "scrollIntoView({ block: \"start\"", "const sa = t.closest(\"[data-sim]\")"]) assert.ok(ui.includes(q), "manca " + q); assert.ok(ui.indexOf("data-lu-vai") < ui.indexOf('t.closest("[data-sim]")'), "il tocco del riepilogo viene prima della simulazione");
  const css = src("app.css"), k = css.indexOf("/* ===== v148"); assert.ok(k > 0); for (const q of [".dor-r{", ".dor-b i{", ".dor-best .dor-b i{", "overflow-wrap:anywhere", "@media (max-width:339px){.dor-r{grid-template-columns:minmax(0,92px) minmax(0,1fr) 58px"]) assert.ok(css.slice(k).includes(q), "css " + q);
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
