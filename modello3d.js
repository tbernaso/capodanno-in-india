/* modello3d.js · v147: modello 3D semplice di un monumento (volumi: prismi, cilindri, cupole, coni) con il Sole e le ombre vere.
   Nessuna libreria e nessun WebGL: una piccola grafica software (z-buffer + mappa d'ombra) che lavora su un'immagine e si prova in Node.
   Ingresso: un JSON con impronte a terra (lat/lon) e altezze (m) di ogni corpo, come da «prompt-claude-3d». Si guarda dall'alto o di lato, ruotando; il Sole viene da Astro (azimut da Nord, altezza sull'orizzonte).
   Le ombre cadono ovunque (a terra, sulle piattaforme, sulle facce degli altri corpi); l'edificio e' fatto di volumi, quindi e' uno studio della luce, non una ricostruzione. */
(function (root) {
"use strict";
const RAD = Math.PI / 180, M_LAT = 110574, mLon = lat => 111320 * Math.cos(lat * RAD), num = x => typeof x === "number" && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const FORME = ["prisma", "piattaforma", "scalinata", "cilindro", "cupola", "cono", "piramide"], COLORI = { prisma: [.90, .85, .76], piattaforma: [.84, .78, .68], scalinata: [.86, .80, .70], cilindro: [.94, .91, .84], cupola: [.96, .94, .90], cono: [.88, .78, .66], piramide: [.88, .78, .66] };
const MAX_DIST = 700;   // un corpo a piu' di 700 m dal centro e' quasi sicuramente un errore di coordinate
const segCross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const autoInt = P => { const n = P.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segCross(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return true; } return false; };
const coordOk = p => Array.isArray(p) && p.length === 2 && num(p[0]) && num(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
const loc = (p, c) => [(p[1] - c[1]) * mLon(c[0]), (p[0] - c[0]) * M_LAT];   // [lat, lon] -> metri [Est, Nord] dal centro
const area2 = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
const ccw = P => area2(P) >= 0 ? P : P.slice().reverse();
const baricentro = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; };
const cerchio = (c, r, n) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; o.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } return o; };
function triangola(P) {   // taglio delle «orecchie»: poligoni anche non convessi, in senso antiorario
  const idx = [...P.keys()], out = [], a2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), dentro = (p, a, b, c) => a2(a, b, p) >= 0 && a2(b, c, p) >= 0 && a2(c, a, p) >= 0;
  let giri = 0; while (idx.length > 3 && giri++ < 2000) {
    let fatto = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length]; if (a2(P[a], P[b], P[c]) <= 1e-9) continue;
      let ok = true; for (const j of idx) { if (j === a || j === b || j === c) continue; if (dentro(P[j], P[a], P[b], P[c])) { ok = false; break; } }
      if (ok) { out.push([a, b, c]); idx.splice(i, 1); fatto = true; break; }
    }
    if (!fatto) break;
  }
  if (idx.length === 3) out.push([idx[0], idx[1], idx[2]]); else for (let i = 1; i < idx.length - 1; i++) out.push([idx[0], idx[i], idx[i + 1]]);
  return out;
}
/* ---------- lettura e controllo del JSON ---------- */
function quote(c) {   // come nel prompt: il corpo parte a min_height ed e' alto «height» (spessore verticale, NON la quota in cima): cima = min_height + height
  const z0 = num(c.min_height) && c.min_height >= 0 ? c.min_height : 0;
  if (!num(c.height) || c.height <= 0) return { salta: "altezza non nota" };
  const av = c.height > 250 ? "altezza di " + c.height + " m: controlla" : "";
  return { z0, z1: z0 + c.height, avviso: av };
}
function corpo(c, centro) {   // un corpo del JSON -> { nome, forma, base: [[x,y]..] (antiorario), z0, z1, centro, raggio, avvisi[] } oppure { salta }
  const nome = String(c && c.nome || "corpo"), av = [], R = a => ({ salta: a, nome });
  if (!c || typeof c !== "object") return R("non e' un oggetto"); if (!FORME.includes(c.forma)) return R("forma sconosciuta: " + c.forma);
  let q = quote(c), stimato = false;
  if (q.salta && c.height == null && num(c.altezza_riferimento) && c.altezza_riferimento > 0) { const z0 = num(c.min_height) && c.min_height >= 0 ? c.min_height : 0; q = { z0, z1: z0 + c.altezza_riferimento, avviso: "" }; stimato = true; av.push("altezza stimata (" + c.altezza_riferimento + " m, dato di riferimento)"); }   // v150: «height null» non e' zero: se c'e' un'altezza di riferimento si usa, e il corpo resta marcato come stima
  if (q.salta) return R(q.salta); if (q.avviso) av.push(q.avviso);
  if (c.affidabilita === "non so") av.push("affidabilita «non so»");
  let base = null, ctr = null, r = null; const forma = c.forma === "piattaforma" || c.forma === "scalinata" ? "prisma" : c.forma === "piramide" ? "cono" : c.forma;
  const lista = Array.isArray(c.vertici) ? c.vertici.filter(p => coordOk(p)) : [];
  if (Array.isArray(c.vertici) && lista.length !== c.vertici.length) return R("vertice con coordinate non valide");
  if (lista.length >= 3) { base = lista.map(p => loc(p, centro)); if (base.length > 3 && base[0][0] === base[base.length - 1][0] && base[0][1] === base[base.length - 1][1]) base.pop(); base = ccw(base); ctr = baricentro(base); r = base.reduce((m, p) => m + Math.hypot(p[0] - ctr[0], p[1] - ctr[1]), 0) / base.length; }
  if (coordOk(c.centro)) ctr = loc(c.centro, centro);
  if (num(c.raggio) && c.raggio > 0) r = c.raggio; else if (num(c.raggio_riferimento) && c.raggio_riferimento > 0) { r = c.raggio_riferimento; stimato = true; av.push("raggio provvisorio (" + c.raggio_riferimento + " m, nessuna fonte)"); }   // v152: come per l'altezza, un raggio provvisorio si disegna ma resta una stima
  let prof = null;   // v152: profilo misurato di una cupola a cipolla: [[altezza sopra la base, raggio], ...] crescente
  if (forma === "cupola" && Array.isArray(c.profilo) && c.profilo.length >= 3 && c.profilo.every((p, i) => Array.isArray(p) && num(p[0]) && num(p[1]) && p[0] >= 0 && p[1] > 0 && (i === 0 || p[0] > c.profilo[i - 1][0]))) { const hmax = q.z1 - q.z0; prof = c.profilo.filter(p => p[0] <= hmax + 1e-6); if (prof.length < 3) prof = null; else if (!(r > 0)) r = Math.max(...prof.map(p => p[1])); }
  if (forma === "prisma" && !base) return R("prisma senza vertici");
  if ((forma === "cilindro" || forma === "cupola") && (!ctr || !(r > 0))) return R(forma + " senza centro e raggio");
  if (forma === "cono" && !base && !(ctr && r > 0)) return R("cono senza vertici ne' centro e raggio");
  if (!base && ctr && r > 0 && (forma === "cilindro" || forma === "cono")) base = cerchio(ctr, r, 24);
  const tutti = (base || []).concat(ctr ? [ctr] : []); if (tutti.some(p => Math.hypot(p[0], p[1]) > MAX_DIST)) return R("a piu' di " + MAX_DIST + " m dal centro: coordinate sbagliate?");
  if (base && Math.abs(area2(base)) < 0.5) return R("impronta quasi nulla");
  if (base && forma !== "cilindro" && autoInt(base)) return R("poligono con auto-intersezioni");
  return { nome, forma, base, z0: q.z0, z1: q.z1, centro: ctr, raggio: r, affidabilita: c.affidabilita || "", fonte: c.fonte || "", avvisi: av, lisci: forma === "cilindro", stimato: stimato || c.stima === true, profilo: prof, contesto: c.contesto === true };
}
function valida(j) {   // { ok, errori[], avvisi[], modelli: n }
  const errori = [], avvisi = []; let n = 0;
  if (!j || !Array.isArray(j.monumenti)) return { ok: false, errori: ["manca l'elenco «monumenti»"], avvisi, modelli: 0 };
  const visti = new Set();
  for (const m of j.monumenti) {
    const id = m && m.id || "?"; if (!m || !m.id) { errori.push("monumento senza id"); continue; } if (visti.has(m.id)) errori.push(id + ": id doppio"); visti.add(m.id);
    if (!coordOk(m.centro)) { errori.push(id + ": centro non valido"); continue; }
    const ing = m.ingresso_azimut; if (ing != null && !(num(ing.gradi) && ing.gradi >= 0 && ing.gradi < 360)) errori.push(id + ": ingresso_azimut non valido");
    if (!Array.isArray(m.corpi) || !m.corpi.length) { errori.push(id + ": nessun corpo"); continue; }
    let ok = 0; for (const c of m.corpi) { const k = corpo(c, m.centro); if (k.salta) avvisi.push(id + " · " + k.nome + ": saltato (" + k.salta + ")"); else { ok++; for (const a of k.avvisi) avvisi.push(id + " · " + k.nome + ": " + a); } }
    if (!ok) errori.push(id + ": nessun corpo utilizzabile"); else n++;
  }
  return { ok: !errori.length, errori, avvisi, modelli: n };
}
function indice(j) {   // dal JSON di Claude a { id: monumento } (solo quelli con almeno un corpo utilizzabile): e' quello che va in modelli3d-dati.js
  const out = {}; if (!j || !Array.isArray(j.monumenti)) return out;
  for (const m of j.monumenti) { if (!m || !m.id || !coordOk(m.centro) || !Array.isArray(m.corpi)) continue; if (m.corpi.some(c => !corpo(c, m.centro).salta)) out[m.id] = m; }
  return out;
}
function corpiLocali(m) {   // v155: i corpi del modello come forme in metri [Est, Nord] dal suo centro (la mappa ci disegna ombre e lati in luce)
  if (!m || !coordOk(m.centro) || !Array.isArray(m.corpi)) return [];
  const out = []; for (const c of m.corpi) { const k = corpo(c, m.centro); if (k.salta) continue; out.push({ nome: k.nome, forma: k.forma, base: k.base, centro: k.centro, raggio: k.raggio, z0: k.z0, z1: k.z1, profilo: k.profilo, stimato: k.stimato }); }
  return out;
}
/* ---------- costruzione: corpi -> triangoli ---------- */
function costruisci(m, opz) {
  if (!m || !coordOk(m.centro) || !Array.isArray(m.corpi)) return null;
  const tris = [], corpi = [], avvisi = [], ctxB = new Set(); let bi = 0;
  const T = (p0, p1, p2, n0, n1, n2, col, b) => tris.push({ p: [p0, p1, p2], n: [n0, n1, n2], col, b });
  const nrm = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(x[0], x[1], x[2]) || 1; return [x[0] / l, x[1] / l, x[2] / l]; };
  const cima = (base, z, col, b) => { for (const [i, j, k] of triangola(base)) T([base[i][0], base[i][1], z], [base[j][0], base[j][1], z], [base[k][0], base[k][1], z], [0, 0, 1], [0, 0, 1], [0, 0, 1], col, b); };
  for (const c of m.corpi) {
    const k = corpo(c, m.centro); if (k.salta) { avvisi.push(k.nome + ": " + k.salta); continue; } for (const a of k.avvisi) avvisi.push(k.nome + ": " + a);
    const col0 = COLORI[c.forma] || COLORI.prisma, col = k.contesto ? [.80, .76, .70] : k.stimato ? col0.map((v, i) => v * .5 + [.70, .78, .92][i] * .5) : col0, b = bi++, n0 = tris.length; if (k.contesto) ctxB.add(b);   // i corpi con altezza stimata sono azzurrini: si vede a colpo d'occhio cosa e' dato e cosa no
    if (k.forma === "prisma" || k.forma === "cilindro") {
      const B = k.base, n = B.length;
      for (let i = 0; i < n; i++) {
        const A = B[i], C = B[(i + 1) % n], dx = C[0] - A[0], dy = C[1] - A[1], l = Math.hypot(dx, dy) || 1, fl = [dy / l, -dx / l, 0];
        const na = k.lisci ? (() => { const d = Math.hypot(A[0] - k.centro[0], A[1] - k.centro[1]) || 1; return [(A[0] - k.centro[0]) / d, (A[1] - k.centro[1]) / d, 0]; })() : fl, nc = k.lisci ? (() => { const d = Math.hypot(C[0] - k.centro[0], C[1] - k.centro[1]) || 1; return [(C[0] - k.centro[0]) / d, (C[1] - k.centro[1]) / d, 0]; })() : fl;
        T([A[0], A[1], k.z0], [C[0], C[1], k.z0], [C[0], C[1], k.z1], na, nc, nc, col, b); T([A[0], A[1], k.z0], [C[0], C[1], k.z1], [A[0], A[1], k.z1], na, nc, na, col, b);
      }
      cima(B, k.z1, col, b);
    } else if (k.forma === "cono") {
      const B = k.base, ap = [k.centro ? k.centro[0] : baricentro(B)[0], k.centro ? k.centro[1] : baricentro(B)[1], k.z1];
      for (let i = 0; i < B.length; i++) { const A = [B[i][0], B[i][1], k.z0], C = [B[(i + 1) % B.length][0], B[(i + 1) % B.length][1], k.z0], nn = nrm(A, C, ap); T(A, C, ap, nn, nn, nn, col, b); }
      cima(B, k.z0, col, b);
    } else if (k.forma === "cupola") {   // mezzo ellissoide: raggio in pianta, altezza «height»; normali lisce
      const SEG = 28, ANE = 8, [cx, cy] = k.centro, r = k.raggio, h = k.z1 - k.z0, V = [], N = [];
      const NA = k.profilo ? k.profilo.length - 1 : ANE;
      for (let a = 0; a <= NA; a++) {
        if (k.profilo) { const P = k.profilo, p = P[a], pa = P[Math.max(0, a - 1)], pb = P[Math.min(NA, a + 1)], dr = pb[1] - pa[1], dz = pb[0] - pa[0], ln = Math.hypot(dr, dz) || 1, nr = dz / ln, nz2 = -dr / ln, rr = [], rn = []; for (let s = 0; s < SEG; s++) { const ph = s / SEG * 2 * Math.PI; rr.push([cx + p[1] * Math.cos(ph), cy + p[1] * Math.sin(ph), k.z0 + p[0]]); rn.push([nr * Math.cos(ph), nr * Math.sin(ph), nz2]); } V.push(rr); N.push(rn); continue; }   // v152: profilo misurato
        const th = a / ANE * Math.PI / 2, rr = []; const rn = []; for (let s = 0; s < SEG; s++) { const ph = s / SEG * 2 * Math.PI, ct = Math.cos(th), st = Math.sin(th); rr.push([cx + r * ct * Math.cos(ph), cy + r * ct * Math.sin(ph), k.z0 + h * st]); const nx = ct * Math.cos(ph) / r, ny = ct * Math.sin(ph) / r, nz = st / h, l = Math.hypot(nx, ny, nz) || 1; rn.push([nx / l, ny / l, nz / l]); } V.push(rr); N.push(rn); }
      for (let a = 0; a < NA; a++) for (let s = 0; s < SEG; s++) { const s2 = (s + 1) % SEG; T(V[a][s], V[a][s2], V[a + 1][s2], N[a][s], N[a][s2], N[a + 1][s2], col, b); T(V[a][s], V[a + 1][s2], V[a + 1][s], N[a][s], N[a + 1][s2], N[a + 1][s], col, b); }
      if (k.profilo) { const Lr = V[NA], tp = [cx, cy, Lr[0][2]]; for (let s = 0; s < SEG; s++) T(Lr[s], Lr[(s + 1) % SEG], tp, [0, 0, 1], [0, 0, 1], [0, 0, 1], col, b); }   // coperchio in cima al profilo
    }
    corpi.push({ nome: k.nome, forma: c.forma, z0: k.z0, z1: k.z1, tris: [n0, tris.length], affidabilita: k.affidabilita, stimato: k.stimato, contesto: k.contesto });
  }
  if (!tris.length) return null;
  const core = []; for (const c of corpi) { let d = 0; for (let i = c.tris[0]; i < c.tris[1]; i++) for (const p of tris[i].p) d = Math.max(d, Math.hypot(p[0], p[1])); c.dist = d; if (d <= 150 && !c.contesto) core.push(c.tris); }   // v150: si inquadrano i corpi entro 150 m dal centro; quelli piu' lontani (porte, torri isolate) restano nel disegno ma non decidono lo zoom
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, maxZ = 0; for (const t of tris) if (!ctxB.has(t.b)) for (const p of t.p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); maxZ = Math.max(maxZ, p[2]); }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, R = Math.max(maxX - minX, maxY - minY, maxZ) / 2 * 1.08, RT = Math.max(R, 12);
  const RD = Math.max(RT * 1.28, maxZ * 3, opz && num(opz.discoMin) ? opz.discoMin : 0), disco = cerchio([cx, cy], RD, 40),   // il terreno e' largo almeno 3 volte l'altezza: con il Sole a 18 gradi un'ombra e' lunga 3 volte il suo oggetto
    gcol = [.80, .77, .68], gb = bi; for (const [i, j, k2] of triangola(disco)) T([disco[i][0], disco[i][1], 0], [disco[j][0], disco[j][1], 0], [disco[k2][0], disco[k2][1], 0], [0, 0, 1], [0, 0, 1], [0, 0, 1], gcol, gb);
  return { id: m.id || "", nome: m.nome || "", centro: m.centro, ingresso: m.ingresso_azimut && num(m.ingresso_azimut.gradi) ? m.ingresso_azimut.gradi : null, tris, nCorpi: corpi.length, corpi, avvisi, mid: [cx, cy, maxZ / 2], R: RT, disco: RD, gb, altezza: maxZ, core: core.length ? core : null, nTriBody: tris.length - disco.length + 2 };
}
/* ---------- grafica ---------- */
const norm3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function orientamento(yaw, pitch) {   // v153: dove vanno a finire sullo schermo le direzioni del terreno (azimut da Nord): serve per la bussola sul disegno
  const cb = cameraBase(yaw, pitch); return { dir: az => { const a = az * RAD, v = [Math.sin(a), Math.cos(a), 0]; let x = dot(v, cb.r), y = -dot(v, cb.u); const l = Math.hypot(x, y) || 1; return [x / l, y / l]; } };
}
function cameraBase(yaw, pitch) {   // la camera sta nella direzione «yaw» (azimut da Nord) e all'altezza «pitch» rispetto al centro, e lo guarda
  const y = yaw * RAD, p = clamp(pitch, 3, 89) * RAD, d = [Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)], f = [-d[0], -d[1], -d[2]], r = norm3(cross(f, [0, 0, 1])), u = cross(r, f); return { f, r, u };
}
function raster(tri, W, H, out) {   // tri = [[x,y,d]*3]; out = { depth, ids?, b0?, b1? }, id = indice triangolo
  const [a, b, c] = tri.s; const minx = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), maxx = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), miny = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), maxy = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(ar) < 1e-9 || minx > maxx || miny > maxy) return; const inv = 1 / ar, D = out.depth, ids = out.ids, B0 = out.b0, B1 = out.b1, eps = -1e-4;
  for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
    const px = x + .5, py = y + .5, w0 = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) * inv, w1 = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) * inv, w2 = 1 - w0 - w1;
    if (w0 < eps || w1 < eps || w2 < eps) continue; const d = w0 * a[2] + w1 * b[2] + w2 * c[2], i = y * W + x; if (d < D[i]) { D[i] = d; if (ids) { ids[i] = tri.id; B0[i] = w0; B1[i] = w1; } }
  }
}
function prepara(mod, o) {   // la parte che dipende solo dalla camera (non dal Sole): si riusa mentre muovi l'ora
  const W = o.w | 0, H = o.h | 0, cb = cameraBase(o.yaw, o.pitch), proj = p => { const q = [p[0] - mod.mid[0], p[1] - mod.mid[1], p[2] - mod.mid[2]]; return [dot(q, cb.r), dot(q, cb.u), dot(q, cb.f)]; };
  let ux0 = 1e9, ux1 = -1e9, uy0 = 1e9, uy1 = -1e9; const pts = []; for (const t of mod.tris) if (t.b === mod.tris[mod.tris.length - 1].b) { for (const p of t.p) pts.push(p); } else for (const p of t.p) pts.push(p);
  for (const p of pts) { const q = proj(p); ux0 = Math.min(ux0, q[0]); ux1 = Math.max(ux1, q[0]); uy0 = Math.min(uy0, q[1]); uy1 = Math.max(uy1, q[1]); }
  // si inquadra l'edificio con un po' d'aria; il disco del terreno puo' uscire dai bordi
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9; for (const [r0, r1] of (mod.core || [[0, mod.nTriBody]])) for (let i = r0; i < r1; i++) for (const p of mod.tris[i].p) { const q = proj(p); bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); by0 = Math.min(by0, q[1]); by1 = Math.max(by1, q[1]); }
  const sc = Math.min(W * .86 / Math.max(1e-6, bx1 - bx0), H * .8 / Math.max(1e-6, by1 - by0)) * (o.zoom || 1), cx0 = (bx0 + bx1) / 2, cy0 = (by0 + by1) / 2;
  const scr = p => { const q = proj(p); return [W / 2 + (q[0] - cx0) * sc, H / 2 - (q[1] - cy0) * sc, q[2]]; };
  const depth = new Float32Array(W * H).fill(Infinity), ids = new Int32Array(W * H).fill(-1), b0 = new Float32Array(W * H), b1 = new Float32Array(W * H);
  for (let i = 0; i < mod.tris.length; i++) { const t = mod.tris[i]; raster({ id: i, s: t.p.map(scr) }, W, H, { depth, ids, b0, b1 }); }
  return { mod, W, H, ids, b0, b1, sc };
}
function ombreggia(g, sole, o) {   // il colore di ogni pixel: luce del Sole (con l'ombra vera) + luce del cielo
  o = o || {}; const terr = o.terreno || null; const { mod, W, H, ids, b0, b1 } = g, alt = sole && num(sole.alt) ? sole.alt : -10, az = sole && num(sole.az) ? sole.az : 0, su = alt > 0;
  const a = az * RAD, e = clamp(alt, 0.4, 90) * RAD, s = [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)], lf = [-s[0], -s[1], -s[2]];
  let lr = cross(lf, [0, 0, 1]); lr = Math.hypot(lr[0], lr[1], lr[2]) < 1e-6 ? [1, 0, 0] : norm3(lr); const lu = cross(lr, lf), SM = o.mappa || 1024;
  let sm = null, u0 = 0, v0 = 0, us = 1;
  if (su) {
    let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9; for (let q = 0; q < mod.nTriBody; q++) for (const p of mod.tris[q].p) { const u = dot(p, lr), v = dot(p, lu); a0 = Math.min(a0, u); a1 = Math.max(a1, u); c0 = Math.min(c0, v); c1 = Math.max(c1, v); }
    const ext = Math.max(a1 - a0, c1 - c0) * 1.02 + 1; u0 = (a0 + a1) / 2 - ext / 2; v0 = (c0 + c1) / 2 - ext / 2; us = SM / ext; sm = new Float32Array(SM * SM).fill(Infinity);
    for (let i = 0; i < mod.nTriBody; i++) { const t = mod.tris[i]; raster({ id: 0, s: t.p.map(p => [(dot(p, lr) - u0) * us, (dot(p, lu) - v0) * us, dot(p, lf)]) }, SM, SM, { depth: sm }); }
  }
  const warm = clamp((30 - alt) / 27, 0, 1), sunC = [1, 1 - .22 * warm, 1 - .5 * warm], sunI = su ? clamp(alt / 4, 0, 1) * .8 : 0, amb = su ? [.80 * .42, .86 * .42, 1 * .42] : [.55 * .40, .62 * .40, .85 * .40], px = new Uint8ClampedArray(W * H * 4), texel = 1 / us;
  const lookup = (x, y, d, bias) => { const ix = x | 0, iy = y | 0; if (ix < 0 || iy < 0 || ix >= SM || iy >= SM) return 1; return d - bias <= sm[iy * SM + ix] ? 1 : 0; };   // la tolleranza cresce quando il Sole e' radente: sulla superficie quasi parallela ai raggi un pixel della mappa copre molti metri
  for (let i = 0; i < W * H; i++) {
    const id = ids[i]; if (id < 0) continue; const t = mod.tris[id], w0 = b0[i], w1 = b1[i], w2 = 1 - w0 - w1, P = [w0 * t.p[0][0] + w1 * t.p[1][0] + w2 * t.p[2][0], w0 * t.p[0][1] + w1 * t.p[1][1] + w2 * t.p[2][1], w0 * t.p[0][2] + w1 * t.p[1][2] + w2 * t.p[2][2]];
    const N = norm3([w0 * t.n[0][0] + w1 * t.n[1][0] + w2 * t.n[2][0], w0 * t.n[0][1] + w1 * t.n[1][1] + w2 * t.n[2][1], w0 * t.n[0][2] + w1 * t.n[1][2] + w2 * t.n[2][2]]), ndl = Math.max(0, dot(N, s));
    let lit = 0; if (su && ndl > 0) { const x = (dot(P, lr) - u0) * us, y = (dot(P, lu) - v0) * us, d = dot(P, lf), bs = .12 + Math.min(4, texel * 1.5 * Math.sqrt(Math.max(0, 1 - ndl * ndl)) / Math.max(ndl, .03)); lit = (lookup(x - 1, y - 1, d, bs) + lookup(x + 1, y - 1, d, bs) + lookup(x - 1, y + 1, d, bs) + lookup(x + 1, y + 1, d, bs) + 2 * lookup(x, y, d, bs)) / 6; }
    const k = sunI * ndl * lit, c = (terr && t.b === mod.gb && campionaTerreno(terr, P[0], P[1])) || t.col, o4 = i * 4;   // v155: sul terreno, i colori della mappa
    px[o4] = clamp((c[0] * (amb[0] + sunC[0] * k)) * 255, 0, 255); px[o4 + 1] = clamp((c[1] * (amb[1] + sunC[1] * k)) * 255, 0, 255); px[o4 + 2] = clamp((c[2] * (amb[2] + sunC[2] * k)) * 255, 0, 255); px[o4 + 3] = 255;
  }
  return { w: W, h: H, data: px };
}
function campionaTerreno(T, x, y) {   // v155: colore [0..1] del terreno in un punto (metri dal centro del modello); null fuori dalla mappa
  const i = Math.floor((x + T.R) / (2 * T.R) * T.N), j = Math.floor((T.R - y) / (2 * T.R) * T.N);
  if (i < 0 || j < 0 || i >= T.N || j >= T.N) return null; const o = (j * T.N + i) * 3; return [T.data[o] / 255, T.data[o + 1] / 255, T.data[o + 2] / 255];
}
function render(mod, o) { return ombreggia(prepara(mod, o), o.sole, o); }
/* quali facce guardano verso il Sole: utile ai test e alla legenda */
const facce = (sole) => sole && sole.alt > 0 ? { az: sole.az, alt: sole.alt } : null;
const API = { corpiLocali, campionaTerreno, orientamento, valida, indice, costruisci, prepara, ombreggia, render, cameraBase, triangola, quote, FORME, MAX_DIST, facce, loc, mLon, M_LAT };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Modello3D = API;
})(typeof window !== "undefined" ? window : globalThis);
