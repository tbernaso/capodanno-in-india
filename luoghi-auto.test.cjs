const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), M = require(A + "motore.js");
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(src("guida-dati.js"), sb); const L = Object.values(sb.window.GUIDA).flatMap(g => g.luoghi);
const GIORNO = { "day-2612": [2026, 11, 26], "day-2712": [2026, 11, 27], "day-2812": [2026, 11, 28], "day-2912": [2026, 11, 29], "day-3012": [2026, 11, 30], "day-3112": [2026, 11, 31], "day-0101": [2027, 0, 1], "day-0201": [2027, 0, 2], "day-0301": [2027, 0, 3], "day-0401": [2027, 0, 4], "day-0501": [2027, 0, 5], "day-0601": [2027, 0, 6], "day-0701": [2027, 0, 7], "day-0801": [2027, 0, 8], "day-0901": [2027, 0, 9] };
const ric = (l, gid, dm = 0, extra = {}) => { const g = GIORNO[gid]; return Object.assign({ id: "r-" + l.id, kind: "memory", deleted: false, title: "t", text: "x", when: Date.UTC(g[0], g[1], g[2], 7, 0), tzMin: 330, pos: { lat: l.coord[0] + dm / 111000, lon: l.coord[1], acc: 20 } }, extra); };
const per = id => L.find(l => l.id === id);
test("v76 associazione automatica: un ricordo scattato sulle coordinate di un luogo, nel giorno del programma, va su quel luogo (tutti i 56 luoghi con un punto)", () => {
  const sbagliati = [];
  for (const l of L) { if (l.id === "l-jsliberoo") continue; const gid = (l.giorni[0] || [])[0] || "day-0101"; if (!M.luoghiDiRicordo(ric(l, gid), L).includes(l.id)) sbagliati.push(l.id); }
  assert.deepEqual(sbagliati, []); assert.deepEqual(M.luoghiDiRicordo(ric(per("l-jsliberoo"), "day-3012"), L).includes("l-jsliberoo"), false, "«Il giorno libero» non raccoglie ricordi");
});
test("v76 associazione: senza GPS, eliminato o lontano non va su nessun luogo; un ricordo vecchio creato dal luogo ci resta; entro 80 m resta sullo stesso luogo; a 2 km no", () => {
  const l = per("l-taj"); assert.equal(M.luogoDiRicordo(ric(l, "day-0501", 0, { pos: null }), L), null); assert.equal(M.luogoDiRicordo(ric(l, "day-0501", 0, { deleted: true }), L), null);
  assert.equal(M.luogoDiRicordo(ric(l, "day-0501", 0, { pos: { lat: 28.6, lon: 77.2, acc: 5 } }), L), null, "Delhi non e' Agra");
  assert.equal(M.luogoDiRicordo(ric(l, "day-0501", 0, { pos: null, luogo: "l-taj" }), L), "l-taj"); assert.equal(M.luogoDiRicordo(ric(l, "day-0501", 0, { luogo: "l-inesistente" }), L), null);
  assert.equal(M.luogoDiRicordo(ric(l, "day-0501", 80), L), "l-taj"); assert.equal(M.luogoDiRicordo(ric(l, "day-0501", 2000), L), null);
});
test("v76 associazione: punti coincidenti (ghat, aarti, barca; Assi Ghat e yoga) si risolvono con il giorno del programma; se il giorno non decide, il ricordo va su tutti", () => {
  const gh = per("l-ghat"); assert.deepEqual(M.luoghiDiRicordo(ric(gh, "day-0801"), L), ["l-barcavara"]); assert.deepEqual(M.luoghiDiRicordo(ric(gh, "day-0701"), L).sort(), ["l-aarti", "l-ghat"]);
  const as = per("l-assi"); assert.deepEqual(M.luoghiDiRicordo(ric(as, "day-0901"), L), ["l-assi"]); assert.deepEqual(M.luoghiDiRicordo(ric(as, "day-0801"), L).sort(), ["l-assi", "l-yoga"]);
  const mp = M.ricordiPerLuogo([ric(gh, "day-0701")], L); assert.ok(mp.has("l-ghat") && mp.has("l-aarti") && !mp.has("l-barcavara"));
});
test("v76 copertina: la scelta mette il ricordo per primo; gli altri restano per data e ora; una scelta non valida o senza immagine torna alla prima immagine", () => {
  const b = Date.UTC(2027, 0, 5, 5, 0), im = id => ({ k: "foto", id, w: 1, h: 1, bytes: 1 }), R = [{ id: "c", when: b + 3e6, media: [im("f3")] }, { id: "a", when: b, text: "solo testo" }, { id: "b", when: b + 1e6, media: [im("f2")] }, { id: "d", when: b + 2e6, media: [im("f4")] }];
  assert.deepEqual(M.ordinaConCopertina(R, undefined).map(r => r.id), ["b", "a", "d", "c"]); assert.deepEqual(M.ordinaConCopertina(R, "c").map(r => r.id), ["c", "a", "b", "d"]);
  assert.deepEqual(M.ordinaConCopertina(R, "a").map(r => r.id), ["b", "a", "d", "c"]); assert.deepEqual(M.ordinaConCopertina(R, "zz").map(r => r.id), ["b", "a", "d", "c"]);
  assert.equal(M.copertinaDi(R, "d"), "d"); assert.equal(M.copertinaDi([{ id: "a", when: 1, text: "x" }], "a"), null);
});
test("v76 immagine del ricordo: foto normale, poi 360°, poi fotogramma del video, poi anteprima del modello; solo testo = nessuna immagine ma conta come ricordo del luogo", () => {
  const base = { id: "x", when: 1, tzMin: 0 };
  assert.deepEqual(M.immagineRicordo(Object.assign({}, base, { media: [{ k: "foto", id: "s", sfera: true }, { k: "foto", id: "f" }] })), { id: "f", tipo: "foto" });
  assert.deepEqual(M.immagineRicordo(Object.assign({}, base, { media: [{ k: "foto", id: "s", sfera: true }] })), { id: "s", tipo: "sfera" });
  assert.deepEqual(M.immagineRicordo(Object.assign({}, base, { media: [{ k: "video", id: "v", prev: { id: "vp" } }] })), { id: "vp", tipo: "video" });
  assert.deepEqual(M.immagineRicordo(Object.assign({}, base, { photo: { id: "p" } })), { id: "p", tipo: "foto" });
  assert.equal(M.immagineRicordo(Object.assign({}, base, { text: "x" })), null); assert.equal(M.haContenutoLuogo(Object.assign({}, base, { text: "ciao" })), true); assert.equal(M.haContenutoLuogo(Object.assign({}, base, { title: "solo titolo" })), false);
});
test("v76 cablaggio: la copertina e' una impostazione «visto:cop:<luogo>» (la legge anche l'ospite); niente piu' tasto «Aggiungi foto e commento» ne' barra dopo la spunta; il ricordo dice a quale luogo e' stato associato", () => {
  const ap = src("app.js"), d = src("diario.js"), css = src("app.css");
  for (const k of ['"visto:cop:"', "async function scegliCopertina", 'data-lr="cop"', "Usa come copertina", "Motore.ricordiPerLuogo", "Motore.ordinaConCopertina", "Nessun ricordo qui ancora"]) assert.ok(ap.includes(k), k);
  for (const no of ["mostraBarra", "nascondiBarra", "paginaRicordoLuogo", "Aggiungi foto e commento", "Aggiungi un altro ricordo", "lg-add"]) assert.ok(!ap.includes(no), "c'e' ancora " + no);
  assert.ok(d.includes("Luogo (dal GPS)") && d.includes("M.luogoDiRicordo") && css.includes(".lg-cop{") && css.includes(".lg-cop.on{"));
  assert.ok(/like 'visto:%'/.test(fs.readFileSync("/mnt/data/supabase-setup-v2.sql", "utf8")), "le impostazioni «visto:...» sono leggibili dall'ospite");
});

test("v76 carosello: quando una foto finisce di caricarsi il carosello si riallinea (senza, la prima diapositiva restava tagliata e non si vedeva il tasto copertina)", () => {
  const ap = src("app.js"); assert.ok(ap.includes('document.addEventListener("load", e => {') && ap.includes('im.closest(".lg-car")') && ap.includes("altezzaCar(car)"));
});

test("v77 menu «Luogo» del ricordo: i luoghi dal piu' vicino al punto GPS, con i punti coincidenti decisi dal giorno; i «vicini» sono quelli dentro il raggio", () => {
  const as = per("l-assi"), a8 = M.luoghiPerPosizione(ric(as, "day-0801"), L), a9 = M.luoghiPerPosizione(ric(as, "day-0901"), L);
  assert.equal(a8.length, 56, "tutti i luoghi tranne «Il giorno libero»"); assert.deepEqual(a8.slice(0, 2).map(x => x.id), ["l-yoga", "l-assi"]); assert.deepEqual(a9.slice(0, 2).map(x => x.id), ["l-assi", "l-yoga"]);
  assert.deepEqual(a8.filter(x => x.vicino).map(x => x.id).sort(), ["l-assi", "l-yoga"], "solo i due sullo stesso punto sono «vicini»");
  for (let i = 1; i < a8.length; i++) assert.ok(Math.floor(a8[i - 1].d / 25) <= Math.floor(a8[i].d / 25), "ordine per distanza");
  const lontano = M.luoghiPerPosizione(ric(per("l-taj"), "day-0501", 0, { pos: { lat: 45.46, lon: 9.19, acc: 10 } }), L); assert.equal(lontano.filter(x => x.vicino).length, 0); assert.ok(lontano[0].d > 5e6);
});
test("v77 menu «Luogo» senza GPS: prima i luoghi del programma in quel giorno, poi gli altri nell'ordine della guida; nessuna distanza", () => {
  const l = M.luoghiPerPosizione(ric(per("l-taj"), "day-2812", 0, { pos: null }), L); assert.equal(l[0].id, "l-deserto"); assert.ok(l.every(x => x.d === null && x.vicino === false));
  assert.deepEqual(l.filter(x => x.stesso === 0).map(x => x.id), ["l-deserto"]);
});
test("v77 scelta del luogo: «none» = nessun luogo (il ricordo non compare in nessun luogo); un luogo scelto vale anche se il GPS dice altro; la modifica del luogo e' nel registro", () => {
  const taj = per("l-taj"); assert.deepEqual(M.luoghiDiRicordo(ric(taj, "day-0501", 0, { luogo: "none" }), L), []);
  assert.deepEqual(M.luoghiDiRicordo(ric(taj, "day-0501", 0, { luogo: "l-jama" }), L), ["l-jama"]);
  const a = M.buildMemory({ id: "x", text: "a", when: 1, tzMin: 0 }), b = M.buildMemory({ id: "x", text: "a", when: 1, tzMin: 0, luogo: "l-taj" }); assert.deepEqual(M.descriviModificaRicordo(a, b), ["Luogo modificato"]);
  assert.equal(M.buildMemory({ id: "x", text: "a", when: 1, tzMin: 0, luogo: "none" }).luogo, "none");
});
test("v77 cablaggio: il menu «Luogo» sta sotto data e GPS, si riempie da solo quando arriva il GPS o cambia la data, non sovrascrive una scelta tua; il ricordo salva «luogo»", () => {
  const d = src("diario.js"); for (const k of ['data-f="luogo"', "function aggiornaLuogo", "M.luoghiPerPosizione", "el._luogoTocco", '"Qui vicino"', "Nessun luogo", 'luogo = sl.value || "none"', "Scelto in base alla posizione", "in base al giorno"]) assert.ok(d.includes(k), k);
  assert.ok(d.indexOf('bloccoQuando("", tzMin, ms)') < d.indexOf('data-f="luogo"') && d.indexOf('data-f="luogo"') < d.indexOf('data-az="nuovo-media"'), "ordine: data e GPS, poi luogo, poi media");
  assert.ok(d.includes("pos: st.pos || null, luogo })") && d.includes("st.p.then(() => { aggiornaLuogo(el)"));
});
