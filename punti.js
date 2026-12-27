/* punti.js · da un modello a superfici a una nuvola di punti colorati (PLY binario), leggera e nello stile dell'anteprima delle scansioni.
   I punti si spargono sui triangoli in proporzione alla loro area; il colore viene dalla texture, dai colori dei vertici o dal materiale. */
(function (root) {
"use strict";
const N_PUNTI = 400000, LATO_TEX = 2048;
const aSrgb = v => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));
const daSrgb = b => { const v = b / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
function pixel(map, cache) {
  const im = map && map.image; if (!im) return null;
  if (cache.has(im)) return cache.get(im);
  let r = null;
  try {
    const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight, k = Math.min(1, LATO_TEX / Math.max(W, H));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
    r = { d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; c.width = c.height = 1;
  } catch (e) { r = null; }
  cache.set(im, r); return r;
}
/* tutti i triangoli del modello, gia' nelle coordinate della scena */
function ogniTriangolo(modello, fn) {
  modello.updateMatrixWorld(true);
  modello.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const g = o.geometry, P = g.attributes.position, m = o.matrixWorld.elements, idx = g.index;
    const tot = idx ? idx.count : P.count, mats = Array.isArray(o.material) ? o.material : [o.material];
    const gruppi = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: tot, materialIndex: 0 }];
    const v = i => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; };
    for (const gr of gruppi) {
      const mat = mats[gr.materialIndex] || mats[0], fine = Math.min(tot, gr.start + gr.count);
      for (let i = gr.start; i + 2 < fine; i += 3) {
        const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
        const A = v(a), B = v(b), C = v(c), ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
        const area = 0.5 * Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx);
        if (area > 0) fn(g, mat, a, b, c, A, B, C, area);
      }
    }
  });
}
/* modello (THREE.Object3D) -> { buf: ArrayBuffer PLY, n } */
function nuvola(modello, quanti) {
  const N = quanti || N_PUNTI;
  let areaTot = 0; ogniTriangolo(modello, (g, m, a, b, c, A, B, C, area) => { areaTot += area; });
  if (!(areaTot > 0)) throw new Error("VUOTO");
  const dati = new DataView(new ArrayBuffer((N + 2) * 15)), cache = new Map();
  let n = 0, resto = 0, seme = 12345;
  const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
  ogniTriangolo(modello, (g, mat, a, b, c, A, B, C, area) => {
    resto += area / areaTot * N;
    const uv = g.attributes.uv, col = g.attributes.color, tex = uv ? pixel(mat && mat.map, cache) : null, mc = mat && mat.color;
    if (tex && mat.map.matrixAutoUpdate) mat.map.updateMatrix();
    for (; resto >= 1 && n < N + 2; resto -= 1) {
      let s = caso(), t = caso(); if (s + t > 1) { s = 1 - s; t = 1 - t; }
      const r = 1 - s - t, o = n * 15;
      for (let k = 0; k < 3; k++) dati.setFloat32(o + k * 4, A[k] * r + B[k] * s + C[k] * t, true);
      let R = mc ? mc.r : 0.7, G = mc ? mc.g : 0.7, Bl = mc ? mc.b : 0.7;                 // colori lineari
      if (col) { R *= col.getX(a) * r + col.getX(b) * s + col.getX(c) * t; G *= col.getY(a) * r + col.getY(b) * s + col.getY(c) * t; Bl *= col.getZ(a) * r + col.getZ(b) * s + col.getZ(c) * t; }
      if (tex) {
        const e = mat.map.matrix.elements, u0 = uv.getX(a) * r + uv.getX(b) * s + uv.getX(c) * t, v0 = uv.getY(a) * r + uv.getY(b) * s + uv.getY(c) * t;
        let u = e[0] * u0 + e[3] * v0 + e[6], v = e[1] * u0 + e[4] * v0 + e[7];
        u -= Math.floor(u); v -= Math.floor(v); if (mat.map.flipY) v = 1 - v;
        const p = (Math.min(tex.h - 1, v * tex.h | 0) * tex.w + Math.min(tex.w - 1, u * tex.w | 0)) * 4;
        R *= daSrgb(tex.d[p]); G *= daSrgb(tex.d[p + 1]); Bl *= daSrgb(tex.d[p + 2]);
      }
      dati.setUint8(o + 12, aSrgb(R)); dati.setUint8(o + 13, aSrgb(G)); dati.setUint8(o + 14, aSrgb(Bl)); n++;
    }
  });
  if (!n) throw new Error("VUOTO");
  const testa = new TextEncoder().encode(`ply\nformat binary_little_endian 1.0\nelement vertex ${n}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n`);
  const out = new Uint8Array(testa.length + n * 15); out.set(testa); out.set(new Uint8Array(dati.buffer, 0, n * 15), testa.length);
  return { buf: out.buffer, n };
}
const API = { nuvola, N_PUNTI };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Punti = API;
})(typeof window !== "undefined" ? window : globalThis);
