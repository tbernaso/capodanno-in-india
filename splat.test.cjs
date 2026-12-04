const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const zlib = require("node:zlib");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), S = require(A + "splat.js");

/* un file SPZ finto (versione 3), piccolo, costruito a mano: n macchie su una griglia, colori e opacita' noti */
function finto(n, { sh = 0, ver = 3 } = {}) {
  const rb = ver === 3 ? 4 : 3, nsh = [0, 9, 24, 45][sh], b = Buffer.alloc(16 + n * (9 + 1 + 3 + 3 + rb + nsh)); b.writeUInt32LE(0x5053474e, 0); b.writeUInt32LE(ver, 4); b.writeUInt32LE(n, 8); b[12] = sh; b[13] = 12; b[14] = 0;
  let o = 16; const pos = o, al = (o += n * 9), col = (o += n), sc = (o += n * 3), rot = (o += n * 3);
  for (let i = 0; i < n; i++) {
    const x = (i % 10) * 4096, y = Math.floor(i / 10) % 10 * 4096, z = Math.floor(i / 100) * 4096; [x, y, z].forEach((v, k) => { b[pos + i * 9 + k * 3] = v & 255; b[pos + i * 9 + k * 3 + 1] = (v >> 8) & 255; b[pos + i * 9 + k * 3 + 2] = (v >> 16) & 255; });
    b[al + i] = i % 7 === 0 ? 2 : 200; b[col + i * 3] = 200; b[col + i * 3 + 1] = 128; b[col + i * 3 + 2] = 50; for (let k = 0; k < 3; k++) b[sc + i * 3 + k] = 100;
    if (ver === 3) { b.writeUInt32LE((3 << 30) >>> 0, rot + i * 4); } else { b[rot + i * 3] = 128; b[rot + i * 3 + 1] = 128; b[rot + i * 3 + 2] = 128; }
    for (let k = 0; k < nsh; k++) b[16 + n * (9 + 1 + 3 + 3 + rb) + i * nsh + k] = 128;
  }
  return b;
}
const gz = b => zlib.gzipSync(b);

test("splat: si legge un SPZ v3 e v2; posizioni, scale e rotazioni tornano; i file sbagliati si rifiutano con il motivo giusto", async () => {
  const raw = await S.gunzip(new Uint8Array(gz(finto(300, { sh: 1 })))), d = S.leggi(raw);
  assert.equal(d.n, 300); assert.equal(d.ver, 3); assert.equal(d.sh, 1); assert.equal(d.nsh, 9); assert.equal(d.shd.length, 300 * 9);
  const p = S.posizioni(d); assert.equal(p[0], 0); assert.equal(p[3], 1); assert.equal(p[1 * 3 + 1], 0); assert.equal(p[10 * 3 + 1], 1); assert.equal(p[100 * 3 + 2], 1);
  const s = S.scale(d); assert.ok(Math.abs(s[0] - Math.exp(100 / 16 - 10)) < 1e-6);
  const q = S.quaternioni(d); assert.ok(Math.abs(Math.hypot(q[0], q[1], q[2], q[3]) - 1) < 1e-5);
  const d2 = S.leggi(await S.gunzip(new Uint8Array(finto(50, { ver: 2 })))); assert.equal(d2.ver, 2); assert.equal(d2.rb, 3); const q2 = S.quaternioni(d2); assert.ok(Math.abs(Math.hypot(q2[0], q2[1], q2[2], q2[3]) - 1) < 1e-2);
  const male = (f, m) => assert.throws(f, e => e.message === m, m);
  male(() => S.leggi(new Uint8Array(10)), "FORMATO"); const x = Buffer.from(finto(5)); x.writeUInt32LE(0x12345678, 0); male(() => S.leggi(new Uint8Array(x)), "FORMATO");
  const y = Buffer.from(finto(5)); y.writeUInt32LE(9, 4); male(() => S.leggi(new Uint8Array(y)), "FORMATO");
  const z = Buffer.from(finto(5)); z.writeUInt32LE(3000000, 8); male(() => S.leggi(new Uint8Array(z)), "GRANDE");
  male(() => S.leggi(new Uint8Array(finto(100)).subarray(0, 200)), "FORMATO");        // file tagliato
  await assert.rejects(S.gunzip(new Uint8Array(gz(Buffer.alloc(300 * 1048576)))), e => e.message === "GRANDE");     // «bomba» gzip: si rifiuta prima di aprirla
});
test("splat: la texture per il disegno ha 2 texel da 16 byte per macchia; colore e opacita' si ricostruiscono", async () => {
  const d = S.leggi(await S.gunzip(new Uint8Array(finto(2500)))), t = S.texture(d);
  assert.equal(t.n, 2500); assert.equal(t.righe, 3); assert.equal(t.dati.length, 3 * 2048 * 4);
  const w = 4 * 8; assert.equal(new Float32Array(t.dati.buffer)[w], 4); const c = t.dati[w + 3]; assert.equal(c >>> 24, 200); assert.ok((c & 255) > 150, "rosso");
  assert.ok(S.LUT[128] >= 127 && S.LUT[0] === 0 || S.LUT[0] < 5, "tabella dei colori");
});
test("splat: riordino dal piu' lontano al piu' vicino, completo (ogni macchia una volta sola)", () => {
  const n = 5000, pos = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) pos[i] = (Math.sin(i * 12.9898) * 43758.5453 % 10);
  const dir = [0.3, -0.2, 0.9], out = new Uint32Array(n), r = S.ordina(pos, n, dir, out, new Uint32Array(65536), new Float32Array(n)); assert.equal(new Set(r).size, n);
  const dist = i => dir[0] * pos[i * 3] + dir[1] * pos[i * 3 + 1] + dir[2] * pos[i * 3 + 2]; let mn = Infinity, mx = -Infinity; for (let i = 0; i < n; i++) { mn = Math.min(mn, dist(i)); mx = Math.max(mx, dist(i)); }
  const cassetto = (mx - mn) / 65535; let rovesci = 0; for (let i = 1; i < n; i++) if (dist(r[i - 1]) < dist(r[i]) - 1.5 * cassetto) rovesci++;       // il lontano viene prima; dentro uno stesso «cassetto» l'ordine e' libero
  assert.equal(rovesci, 0); assert.ok(dist(r[0]) > dist(r[n - 1]), "il primo e' il piu' lontano");
});
test("splat: alleggerire toglie le macchie invisibili e le sfumature SH, il risultato si rilegge uguale; con un tetto basso dirada e ingrandisce", async () => {
  const d = S.leggi(await S.gunzip(new Uint8Array(finto(2000, { sh: 3 })))), r = await S.alleggerisci(d, { target: 10 * 1048576 });
  const nInvisibili = [...Array(2000).keys()].filter(i => i % 7 === 0).length; assert.equal(r.n, 2000 - nInvisibili); assert.equal(r.frazione, 1);
  const d2 = S.leggi(await S.gunzip(new Uint8Array(r.buf))); assert.equal(d2.sh, 0); assert.equal(d2.n, r.n); assert.equal(d2.nsh, 0);
  for (let j = 0; j < 9; j++) assert.equal(d2.pos[j], d.pos[9 + j], "la prima tenuta e' la numero 1 (la 0 era invisibile)");
  assert.ok(r.buf.byteLength < gz(finto(2000, { sh: 3 })).byteLength, "e' piu' leggero");
  const tanti = S.leggi(await S.gunzip(new Uint8Array(finto(60000, { sh: 3 })))), pieno = await S.alleggerisci(tanti, { target: 1e9 }), tetto = Math.round(pieno.buf.byteLength * 0.5);
  assert.equal(pieno.frazione, 1); const r2 = await S.alleggerisci(tanti, { target: tetto });
  assert.ok(r2.frazione < 1 && r2.n < pieno.n, "dirada"); assert.ok(r2.buf.byteLength < pieno.buf.byteLength, "e pesa meno"); const d3 = S.leggi(await S.gunzip(new Uint8Array(r2.buf))); assert.ok(d3.sc[0] > 100, "le rimaste sono piu' grandi");
  const r3 = await S.alleggerisci(tanti, { target: tetto }); assert.equal(r3.n, r2.n, "sempre le stesse macchie: ripetibile");
});
test("splat: punto di partenza libero (non dentro un muro) e direzione dove c'e' scena", () => {
  const n = 4000, pos = new Float32Array(n * 3), base = []; for (let i = 0; i < n; i++) { pos[i * 3] = (i % 20) * 0.5 - 5; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = -Math.floor(i / 20) * 0.1 - 1; base.push(i); }
  for (let i = 0; i < 300; i++) { pos[i * 3] = Math.sin(i) * 0.05; pos[i * 3 + 1] = Math.cos(i) * 0.4; pos[i * 3 + 2] = Math.cos(i * 3) * 0.05; }      // un «muro» proprio sull'origine
  const r = S.libero(pos, base, [0, 0, 0], 20); assert.ok(Math.hypot(r.p[0], r.p[2]) > 0.3, "si sposta fuori dal muro"); assert.ok(Number.isFinite(r.yaw));
  const vuoto = S.libero(new Float32Array([5, 0, 5, 6, 0, 6]), [0, 1], [0, 0, 0], 20); assert.deepEqual(vuoto.p, [0, 0, 0]);
});
test("splat: matrici (prospettiva, vista) e giroscopio coerenti", () => {
  const V = S.vista([1, 2, 3], 0, 0), q = S.applica(V, [1, 2, 3]); assert.ok(Math.hypot(q[0], q[1], q[2]) < 1e-6);
  const a = S.applica(V, [1, 2, 2]); assert.ok(a[2] < 0, "davanti alla camera = z negativa"); const b = S.applica(S.vista([0, 0, 0], Math.PI / 2, 0), [5, 0, 0]); assert.ok(b[2] < -4.9, "con yaw 90° si guarda verso +x");
  const P = S.prospettiva(1, 1, 0.1, 100); assert.ok(Math.abs(P[5] - 1 / Math.tan(0.5)) < 1e-5); assert.equal(S.ruotaX(0, [0, 0, 0])[5], 1);
  assert.ok(Math.abs(S.diffAng(0.1, 2 * Math.PI - 0.1) - 0.2) < 1e-9); assert.ok(Math.abs(S.dirDispositivo(0, 90, 0).pitch) < 1e-6);
});
test("splat nell'app: tipo «spz» accettato da dati/motore/sync, scelto dal selettore, alleggerito all'ingresso, in cache offline, guide aggiornate", () => {
  const ui = src("visore3d-ui.js"), sw = src("sw.js"), dati = src("dati.js"), mot = src("motore.js"), di = src("diario.js"), sp = src("spese.js");
  assert.ok(dati.includes('TIPI_MOD = ["glb", "ply", "spz", "zip"]')); assert.equal(mot.split('["glb", "ply", "spz", "zip"]').length - 1, 2);
  assert.ok(sw.includes('"splat.js"') && fs.statSync(A + "splat.js").size < 60 * 1024);
  assert.ok(ui.includes('per("spz")') && ui.includes("preparaSpz") && ui.includes("caricaSplat") && ui.includes("S.alleggerisci") && ui.includes("S.TARGET"), "alleggerimento all'ingresso");
  assert.ok(ui.includes('a.tipo === "spz"') === false); assert.ok(ui.includes('d.tipo === "spz"') && ui.includes("0x1f") && ui.includes("NGSP"));
  assert.ok(ui.includes("window.Splat.crea") && ui.includes("caricaSpz"), "anteprima nel ricordo");
  assert.ok(di.includes("SPZ (le scene di Scaniverse)") && di.includes("Scena alleggerita da") && sp.includes("SPZ (le scene di Scaniverse)"));
  assert.ok(di.includes('spz: "application/octet-stream"'), "scarica: tipo del file");
  assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(src("splat.js")), "il motore non usa la rete");
  assert.match(ui, /BROWSER: "Per aprire le scene SPZ serve/); assert.ok(/\[data-v3=luce\]"\)\.hidden/.test(ui), "niente tasto luce per gli splat");
});
test("splat: il worker del riordino si costruisce da solo e funziona (stesso codice della funzione ordina)", () => {
  const { Worker } = require("node:worker_threads"); const w = new Worker(S.SRC_WORKER.replace("onmessage=e=>{const m=e.data;", "const{parentPort}=require('node:worker_threads');parentPort.on('message',m=>{").replace("postMessage({out:o,id:m.id},[o.buffer]);};", "parentPort.postMessage({out:o,id:m.id});});"), { eval: true });
  const n = 100, pos = new Float32Array(n * 3).map((_, i) => (i * 37) % 11); w.postMessage({ pos, n });
  return new Promise((ok, ko) => { w.once("message", m => { try { const o = m.out; assert.equal(new Set(o).size, n); w.terminate(); ok(); } catch (e) { ko(e); } }); w.once("error", ko); w.postMessage({ dir: [1, 0, 0], out: new Uint32Array(n), id: 1 }); });
});
