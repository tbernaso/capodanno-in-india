const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const S = require(A + "sfera.js"); globalThis.Motore = require(A + "motore.js"); require(A + "dati.js");
const M = globalThis.Motore, D = globalThis.Dati, [T] = M.IDS, G = Math.PI / 180, close = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " ≠ " + b);
test("v75 sfera, matematica: il centro dello schermo guarda dove punta la vista; destra/sinistra/alto/basso sono giusti", () => {
  let d = S.raggio(0, 0, 0.5, 75 * G, 0, 0); close(d[0], 0); close(d[1], 0); close(d[2], 1);
  let q = S.uv(d, Math.PI); close(q.u, 0.5); close(q.v, 0.5);
  d = S.raggio(0, 0, 0.5, 75 * G, 90 * G, 0); close(d[0], 1); close(S.uv(d, Math.PI).u, 0.75);       // girarsi a destra di 90°: si guarda il quarto a destra della foto
  d = S.raggio(0, 0, 0.5, 75 * G, -90 * G, 0); close(S.uv(d, Math.PI).u, 0.25);
  d = S.raggio(0, 0, 0.5, 75 * G, 0, 60 * G); close(d[1], Math.sin(60 * G)); close(S.uv(d, Math.PI).v, 0.5 - 60 / 180);   // in alto = parte alta della foto
  d = S.raggio(0, 0, 0.5, 75 * G, 180 * G, 0); const u = S.uv(d, Math.PI).u; assert.ok(u < 1e-6 || u > 1 - 1e-6, "dietro = bordo della foto: " + u);
  d = S.raggio(1, 0, 0.5, 60 * G, 0, 0); assert.ok(d[0] > 0, "il bordo destro dello schermo guarda a destra");
  d = S.raggio(0, 1, 0.5, 60 * G, 0, 0); assert.ok(d[1] > 0, "il bordo alto dello schermo guarda in alto");
});
test("v75 sfera, copertura: 2:1 = sfera intera; piu' larga copre meno; fuori dalla copertura e' scuro", () => {
  assert.equal(S.copertura(4096, 2048).ok, true); close(S.copertura(4096, 2048).vspan, Math.PI);
  assert.equal(S.copertura(3000, 2000).ok, false); close(S.copertura(6000, 1000).vspan, Math.PI / 3);
  assert.equal(S.uv([0, 1, 0], Math.PI / 3).fuori, true); assert.equal(S.uv([0, 0, 1], Math.PI / 3).fuori, false);
});
test("v75 sfera, giroscopio: telefono dritto verso nord = 0°, verso ovest = -90°, piatto sul tavolo = guarda in basso; differenza d'angolo senza salti a 360°", () => {
  let q = S.dirDispositivo(0, 90, 0); close(q.heading, 0); close(q.pitch, 0);
  q = S.dirDispositivo(90, 90, 0); close(q.heading, -90 * G, 1e-5);
  q = S.dirDispositivo(0, 0, 0); close(q.pitch, -90 * G, 1e-5);
  q = S.dirDispositivo(0, 135, 0); assert.ok(q.pitch > 0, "inclinato all'indietro: guarda in alto");
  close(S.diffAng(350 * G, 10 * G), -20 * G); close(S.diffAng(10 * G, 350 * G), 20 * G);
});
test("v75 sfera, disegno a pixel (ripiego senza WebGL): ogni direzione prende il colore giusto della foto", () => {
  const sw = 8, sh = 4, px = new Uint8ClampedArray(sw * sh * 4); for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { const o = (y * sw + x) * 4; px[o] = x * 30; px[o + 1] = y * 60; px[o + 2] = 7; px[o + 3] = 255; }
  const ow = 5, oh = 5, out = new Uint8ClampedArray(ow * oh * 4), c = (2 * oh + 2) * 4;
  S.rendiCPU(px, sw, sh, out, ow, oh, 0, 0, 20 * G, Math.PI); assert.ok(Math.abs(out[c] - 4 * 30) <= 30 && Math.abs(out[c + 1] - 2 * 60) <= 60, "avanti = centro foto: " + [out[c], out[c + 1]]);
  S.rendiCPU(px, sw, sh, out, ow, oh, 90 * G, 0, 20 * G, Math.PI); assert.ok(Math.abs(out[c] - 6 * 30) <= 30, "a destra = tre quarti: " + out[c]);
  S.rendiCPU(px, sw, sh, out, ow, oh, 0, 80 * G, 20 * G, Math.PI); assert.equal(out[c + 1], 0, "in alto = riga in cima");
  const buio = new Uint8ClampedArray(ow * oh * 4); S.rendiCPU(px, sw, sh, buio, ow, oh, 0, 80 * G, 20 * G, Math.PI / 6); assert.equal(buio[c], 24, "fuori dalla copertura = scuro");
});
test("v75 foto a 360°: e' una foto con «sfera: true»; il motore la riconosce, la chiama «Foto 360°» e si salva/toglie con l'archivio delle foto", async () => {
  const mem = extra => M.buildMemory(Object.assign({ id: "sf1", title: "", text: "", when: Date.UTC(2027, 0, 2, 5, 0), tzMin: 330, pos: null }, extra));
  const s = { k: "foto", id: "sfa", w: 4096, h: 2048, bytes: 1500, sfera: true }; assert.equal(mem({ media: [s] }).media[0].sfera, true);
  assert.equal(M.anteprimaRicordo(mem({ media: [s] })), "Foto 360°"); assert.equal(M.anteprimaRicordo(mem({ media: [{ k: "foto", id: "f1", w: 1, h: 1, bytes: 1 }] })), "Foto");
  assert.deepEqual(M.descriviModificaRicordo(mem({ text: "x" }), mem({ text: "x", media: [s] })), ["Foto 360° aggiunta"]);
  await D.init(); const jpg = n => "data:image/jpeg;base64," + Buffer.alloc(n, 7).toString("base64");
  const v = await D.salva(mem({ text: "Sul ponte", media: [s] }), "crea", T, "x", [], undefined, undefined, undefined, undefined, undefined, { nuovi: [{ k: "foto", id: "sfa", data: jpg(1500), thumb: jpg(500), w: 4096, h: 2048 }] });
  assert.equal(v.media[0].sfera, true); assert.ok(await D.foto("sfa"));
  await D.salva(Object.assign({}, v, { media: [] }), "modifica", T, "x", [], undefined, undefined, undefined, undefined, undefined, { nuovi: [] }); assert.equal(await D.foto("sfa"), null);
});
test("v75 cablaggio: sfera.js caricato prima di app.js e in cache; tasto «Foto 360°», pagina con giroscopio (permesso nel tocco), anteprima nel ricordo; niente piu' panorama a striscia", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("sfera.js") > -1 && p("app.js") > p("sfera.js") && p("diario.js") < p("app.js"));
  assert.ok(JSON.parse(/const FILES=(\[.*?\]);/s.exec(src("sw.js"))[1]).includes("sfera.js"));
  const d = src("diario.js"); for (const k of ['["p", "Foto 360°", "giro", "foto"]', "function apriSfera", "async function sceltaSfera", "max: 4096", 'data-az="sfera-apri"', 'data-sf="giro"', 'data-sf="centra"', "S.giroscopio(true)", "sfera: k === \"p\""]) assert.ok(d.includes(k), k);
  assert.ok(!d.includes("data-pano") && !d.includes("apriPano"), "il panorama a striscia della v74 non c'e' piu'");
  const s = src("sfera.js"); assert.ok(s.includes("requestPermission") && s.includes("deviceorientation") && s.includes("webglcontextlost") && s.includes("MAX_TEXTURE_SIZE") && s.includes("WEBGL_lose_context"));
  assert.ok(!/\bfetch\(|XMLHttpRequest|localStorage/.test(s), "nessuna rete e nessun dato");
  const css = src("app.css"); for (const k of [".sf-prev{", ".pagina.pg-sf{", ".sf-host{", ".sf-az{"]) assert.ok(css.includes(k), k);
});
