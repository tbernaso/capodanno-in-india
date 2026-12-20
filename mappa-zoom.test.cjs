const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const Z = require("/mnt/data/app/mappa-zoom.js"), W = 300, H = 300, src = n => fs.readFileSync("/mnt/data/app/" + n, "utf8");
const V0 = { z: 1, tx: 0, ty: 0 };
test("v93 zoom mappa: lo zoom resta tra 1 e 6 e la mappa non esce mai dalla cornice", () => {
  assert.deepEqual(Z.clampa({ z: 0.2, tx: 50, ty: -50 }, W, H), { z: 1, tx: 0, ty: 0 });
  assert.deepEqual(Z.clampa({ z: 99, tx: 50, ty: 50 }, W, H), { z: 6, tx: 0, ty: 0 });
  const c = Z.clampa({ z: 2, tx: -999, ty: -999 }, W, H); assert.deepEqual(c, { z: 2, tx: -300, ty: -300 });
  assert.deepEqual(Z.clampa({ z: NaN, tx: NaN, ty: undefined }, W, H), V0);
});
test("v93 zoom mappa: il punto sotto il dito resta fermo mentre si ingrandisce", () => {
  const v = Z.zoomIn(V0, 2, 150, 150, W, H); assert.equal(v.z, 2); assert.deepEqual([v.tx, v.ty], [-150, -150]);
  const p = { x: 100, y: 200 }, v2 = Z.zoomIn(V0, 3, p.x, p.y, W, H);       // coordinate della mappa sotto il punto prima e dopo: devono coincidere
  assert.ok(Math.abs((p.x - v2.tx) / 3 - p.x) < 1e-9 && Math.abs((p.y - v2.ty) / 3 - p.y) < 1e-9);
  const ang = Z.zoomIn(V0, 4, 0, 0, W, H); assert.deepEqual([ang.tx, ang.ty], [0, 0], "angolo in alto a sinistra: nessuno spostamento");
});
test("v93 zoom mappa: spostamento limitato ai bordi; senza zoom non si sposta", () => {
  assert.deepEqual(Z.sposta(V0, 80, 80, W, H), V0);
  const v = { z: 2, tx: -100, ty: -100 }; assert.deepEqual(Z.sposta(v, 30, -20, W, H), { z: 2, tx: -70, ty: -120 });
  assert.deepEqual(Z.sposta(v, 500, 500, W, H), { z: 2, tx: 0, ty: 0 }); assert.deepEqual(Z.sposta(v, -500, -500, W, H), { z: 2, tx: -300, ty: -300 });
});
test("v93 zoom mappa: il pizzico raddoppia se le dita si allontanano al doppio, e il punto di mezzo segue le dita", () => {
  const a0 = { x: 100, y: 150 }, b0 = { x: 200, y: 150 }, a1 = { x: 50, y: 150 }, b1 = { x: 250, y: 150 };
  const v = Z.pizzica(V0, a0, b0, a1, b1, W, H); assert.ok(Math.abs(v.z - 2) < 1e-9); assert.deepEqual([v.tx, v.ty], [-150, -150]);
  const fermo = Z.pizzica(V0, a0, b0, a0, b0, W, H); assert.deepEqual(fermo, V0);
  const stretto = Z.pizzica({ z: 2, tx: -150, ty: -150 }, a1, b1, a0, b0, W, H); assert.ok(Math.abs(stretto.z - 1) < 1e-9 && stretto.tx === 0);
  assert.equal(Z.pizzica(V0, a0, b0, a1, b1, W, H).z <= 6, true); assert.equal(Z.pizzica(V0, a0, a0, a1, b1, W, H).z <= 6, true, "dita coincidenti: nessun NaN");
});
test("v93 zoom mappa: trasformazione CSS ben formata", () => { assert.equal(Z.css({ z: 2, tx: -10, ty: 5 }), "translate(-10.00px,5.00px) scale(2.0000)"); });

test("v106 zoom mappa: i tre tasti stanno in fila (riga rovesciata: il «+» resta nell'angolo) in basso a destra; «−» e «mappa intera» solo a mappa ingrandita; i tre tasti sono nel markup nell'ordine + , − , mappa intera", () => {
  const fs = require("node:fs"), css = fs.readFileSync("/mnt/data/app/app.css", "utf8"), d = fs.readFileSync("/mnt/data/app/diario.js", "utf8");
  assert.match(css, /\.dmap-zc\{top:auto;bottom:8px;right:8px;flex-direction:row-reverse;gap:8px\}/, "fila in basso a destra");
  assert.match(css, /\.dmap-in:not\(\.zoom\) \[data-zm=meno\],\.dmap-in:not\(\.zoom\) \[data-zm=reset\]\{display:none\}/, "a mappa intera solo il +");
  const i = d.indexOf('class="dmap-zc"'), blocco = d.slice(i, i + 520); assert.ok(blocco.indexOf('data-zm="piu"') < blocco.indexOf('data-zm="meno"') && blocco.indexOf('data-zm="meno"') < blocco.indexOf('data-zm="reset"'), "ordine nel markup");
});

test("v156 zoom mappa: visibile, centra, stato/imposta (la mappa della simulazione porta in vista un punto senza cambiare zoom e non tocca lo zoom del Diario)", () => {
  const MZ = require("./mappa-zoom.js"), as = require("node:assert/strict"), W = 300, H = 300, v1 = { z: 1, tx: 0, ty: 0 };
  as.equal(MZ.visibile(v1, W, H, 0.5, 0.5, 0), true); as.equal(MZ.visibile(v1, W, H, 1.2, 0.5, 0), false); as.equal(MZ.visibile(v1, W, H, 0.98, 0.5, 30), false, "il margine conta");
  const v3 = MZ.centra({ z: 3, tx: 0, ty: 0 }, 0.5, 0.5, W, H); as.ok(Math.abs(v3.tx - (W - W * 3) / 2) < 1e-9 && Math.abs(v3.ty - (H - H * 3) / 2) < 1e-9);
  as.equal(MZ.visibile(v3, W, H, 0.05, 0.5, 0), false, "ingrandita: il bordo e' fuori"); const v4 = MZ.centra(v3, 0.05, 0.5, W, H); as.equal(v4.z, 3); as.equal(MZ.visibile(v4, W, H, 0.05, 0.5, 0), true); as.ok(v4.tx <= 0 && v4.tx >= W - W * 3);
  const v5 = MZ.centra({ z: 3, tx: 0, ty: 0 }, 0.99, 0.01, W, H); as.ok(v5.tx === W - W * 3 && v5.ty === 0, "vicino a un angolo: niente vuoto");
  MZ.imposta({ z: 2.5, tx: -40, ty: -10 }); as.deepEqual(MZ.stato(), { z: 2.5, tx: -40, ty: -10 }); MZ.imposta({ z: NaN }); as.equal(MZ.stato().z, 2.5, "valori sbagliati ignorati"); MZ.reset(); as.deepEqual(MZ.stato(), { z: 1, tx: 0, ty: 0 });
  as.equal(MZ.suZoom, null); const src = require("fs").readFileSync(require("path").join(__dirname, "mappa-zoom.js"), "utf8"); as.ok(src.includes("[data-pin],[data-sim-pv]"), "il doppio tocco su un punto di vista non zooma");
});
