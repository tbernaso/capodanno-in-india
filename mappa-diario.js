/* mappa-diario.js · v184: la mappa del Diario e' una mappa vera (tessere OpenStreetMap, proiezione di mappa-libera.js): ogni pin sta sulle sue coordinate.
   I pin vicini si raggruppano in un cerchio col numero, e il raggruppamento si ricalcola a ogni zoom. Toccare un gruppo ingrandisce fino a separarlo; se i punti coincidono, si aprono a ventaglio.
   Due dita per ingrandire, un dito per spostare. Senza rete restano i pin su sfondo neutro. */
(function (root) {
"use strict";
const ML = () => root.MappaLibera || (typeof require !== "undefined" ? require("./mappa-libera.js") : null);
const MO = () => root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null);
const ZMIN = 3, ZMAX = 18, ZFIT = 15, PAD = 40, SOGLIA = 30, INDIA = { lat: 26.3, lon: 76, z: 5 };
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
/* centro e zoom che fanno stare tutti i punti nella cornice */
function adatta(pts, w, h, zmax) {
  const M = ML(); if (!pts.length) return { lat: INDIA.lat, lon: INDIA.lon, z: INDIA.z };
  const a = M.mondo(Math.max(...pts.map(p => p.lat)), Math.min(...pts.map(p => p.lon)), 0), b = M.mondo(Math.min(...pts.map(p => p.lat)), Math.max(...pts.map(p => p.lon)), 0);
  const k = Math.min((w - 2 * PAD) / Math.max(b.x - a.x, 1e-9), (h - 2 * PAD) / Math.max(b.y - a.y, 1e-9)), z = lim(Math.log2(Math.max(k, 1e-9)), ZMIN, zmax || ZFIT);
  const c = M.daMondo((a.x + b.x) / 2, (a.y + b.y) / 2, 0); return { lat: c.lat, lon: c.lon, z };
}
/* gruppi di pin in pixel nella cornice, per la vista v */
function gruppi(pts, v, w, h) {
  const M = ML(), c = M.mondo(v.lat, v.lon, v.z);
  return MO().raggruppaPunti(pts.map(p => { const m = M.mondo(p.lat, p.lon, v.z); return Object.assign({}, p, { x: m.x - c.x + w / 2, y: m.y - c.y + h / 2 }); }), SOGLIA);
}
const stessoPunto = its => its.every(p => Math.abs(p.lat - its[0].lat) < 3e-5 && Math.abs(p.lon - its[0].lon) < 3e-5);   // circa 3 metri

/* Da lontano si vede il disegno del Piano (come prima, funziona offline); da vicino la mappa vera, dove ogni pin sta sulle sue coordinate. piano = { k, x, y }: ingrandimento e angolo nel disegno. */
const VB = { x: 10, y: 0, w: 590, h: 590 }, KMAX = 5, ZDIS = 9.5, VICINI = 1.2;
let proiez, piano = { k: 1, x: VB.x, y: VB.y }, strade = false;
function proietta() {
  if (proiez !== undefined) return proiez;
  proiez = null; const pm = root.PIANO && root.PIANO.mappa; if (!pm) return null;
  const pts = []; for (const c of pm.citta) { const g = MO().CITTA.find(x => x[0] === c[0]); if (g) pts.push({ lat: g[1], lon: g[2], x: c[1], y: c[2] }); }
  return proiez = MO().adattaMappa(pts);
}
const sulDisegno = p => { const pr = proietta(); if (!pr) return null; const q = pr(p.lat, p.lon); return q.x >= VB.x && q.x <= VB.x + VB.w && q.y >= VB.y && q.y <= VB.y + VB.h ? q : null; };
const fuori = pts => proietta() ? pts.filter(p => !sulDisegno(p)).length : 0;
const tieni = () => { piano.k = lim(piano.k, 1, KMAX); piano.x = lim(piano.x, VB.x, VB.x + VB.w - VB.w / piano.k); piano.y = lim(piano.y, VB.y, VB.y + VB.h - VB.h / piano.k); };
const vicini = its => Math.max(...its.map(p => p.lat)) - Math.min(...its.map(p => p.lat)) < VICINI && Math.max(...its.map(p => p.lon)) - Math.min(...its.map(p => p.lon)) < VICINI;
function disegno() {
  const pm = root.PIANO.mappa, t = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  return `<g class="land">${pm.regioni.map(([c, d]) => `<path class="rg-${c}" d="${d}"/>`).join("")}</g>` + (pm.etichette || []).map(([n, x, y]) => `<text class="reg-t" x="${x}" y="${y}">${t(n.toUpperCase())}</text>`).join("")
    + pm.tratte.map(([d, c]) => `<path class="${c}" d="${d}"/>`).join("") + pm.citta.map(c => `<circle class="dcd" cx="${c[1]}" cy="${c[2]}" r="5"/><text class="dcn" x="${c[3]}" y="${c[4]}" text-anchor="${c[5]}">${t(c[0])}</text>`).join("");
}
/* gruppi sul disegno: in pixel nella cornice */
function sulPiano(w, h) {
  const kx = w * piano.k / VB.w, ky = h * piano.k / VB.h, pts = [];
  for (const p of punti) { const q = sulDisegno(p); if (q) pts.push(Object.assign({}, p, { x: (q.x - piano.x) * kx, y: (q.y - piano.y) * ky })); }
  return MO().raggruppaPunti(pts, SOGLIA);
}
let vista = null, firma = "", punti = [], box = null, sel = null;
const E = (tag, cls) => { const e = root.document.createElement(tag); e.className = cls; return e; };
const misure = () => ({ w: box.clientWidth, h: box.clientHeight });
function disegna() {
  if (!box || !box.isConnected) return; const { w, h } = misure(); if (!w) return;
  const M = ML(); if (!proietta()) strade = true;
  let svg = box.querySelector(".md-svg");
  if (!strade) {
    tieni(); box.querySelector(".md-tl").textContent = "";
    if (!svg) { svg = root.document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "md-svg"); svg.setAttribute("preserveAspectRatio", "xMidYMid meet"); svg.innerHTML = disegno(); box.prepend(svg); }
    svg.setAttribute("viewBox", `${piano.x} ${piano.y} ${VB.w / piano.k} ${VB.h / piano.k}`);
    box.querySelector(".md-attr").hidden = true; pinSu(sulPiano(w, h), w, h, false);
    box.querySelector("[data-md=meno]").disabled = piano.k <= 1.001; box.querySelector("[data-md=piu]").disabled = false;
    return;
  }
  if (svg) svg.remove(); box.querySelector(".md-attr").hidden = false;
  if (!vista) vista = adatta(punti, w, h);
  const tl = box.querySelector(".md-tl"), ov = box.querySelector(".md-pins"), zi = Math.round(vista.z), s = Math.pow(2, vista.z - zi), c = M.mondo(vista.lat, vista.lon, vista.z);
  const l0 = c.x - w / 2, t0 = c.y - h / 2, lato = 256 * s, n = Math.pow(2, zi), vivi = new Set(), ci = new Map([...tl.children].map(i => [i.dataset.k, i]));
  for (let ty = Math.max(0, Math.floor(t0 / lato)); ty <= Math.min(n - 1, Math.floor((t0 + h) / lato)); ty++) for (let tx = Math.floor(l0 / lato); tx <= Math.floor((l0 + w) / lato); tx++) {
    const k = `${zi}/${tx}/${ty}`; vivi.add(k); let im = ci.get(k);
    if (!im) { im = E("img", "md-t"); im.dataset.k = k; im.alt = ""; im.draggable = false; im.src = `https://tile.openstreetmap.org/${zi}/${((tx % n) + n) % n}/${ty}.png`; im.onerror = () => { im.style.visibility = "hidden"; }; tl.appendChild(im); }
    im.style.transform = `translate(${(tx * lato - l0).toFixed(1)}px,${(ty * lato - t0).toFixed(1)}px)`; im.style.width = im.style.height = (lato + 0.6).toFixed(1) + "px";
  }
  for (const [k, im] of ci) if (!vivi.has(k)) im.remove();
  pinSu(gruppi(punti, vista, w, h), w, h, true);
  box.querySelector("[data-md=meno]").disabled = false; box.querySelector("[data-md=piu]").disabled = vista.z >= ZMAX - 0.01;
}
function pinSu(lista, w, h, vere) {
  const ov = box.querySelector(".md-pins"); ov.textContent = "";
  for (const g of lista) {
    if (g.x < -60 || g.y < -60 || g.x > w + 60 || g.y > h + 60) continue;
    const uno = g.items.length === 1, ventaglio = !uno && vere && (vista.z >= ZMAX - 0.01 || (vista.z >= ZFIT && stessoPunto(g.items)));
    if (uno || ventaglio) {
      const off = MO().ventaglio(g.items.length);
      g.items.forEach((p, i) => { const b = E("button", "pin" + (p.id === sel ? " sel" : "")); b.type = "button"; b.dataset.pin = p.id; b.setAttribute("aria-label", p.nome); b.style.cssText = `left:${((uno ? p.x : g.x) + off[i].dx).toFixed(1)}px;top:${((uno ? p.y : g.y) + off[i].dy).toFixed(1)}px;${p.stile}`; ov.appendChild(b); });
    } else {
      const b = E("button", "md-gr" + (g.items.some(p => p.id === sel) ? " sel" : "")); b.type = "button"; b.textContent = g.items.length; b.setAttribute("aria-label", `${g.items.length} ricordi vicini: ingrandisci`);
      b.style.cssText = `left:${g.x.toFixed(1)}px;top:${g.y.toFixed(1)}px`; b._its = g.items; ov.appendChild(b);
    }
  }
}
/* dal disegno alle strade, inquadrando quei punti */
function scendi(its) { const { w, h } = misure(), v = stessoPunto(its) ? { lat: its[0].lat, lon: its[0].lon, z: 16 } : adatta(its, w, h, ZMAX); strade = true; vista = { lat: v.lat, lon: v.lon, z: Math.max(v.z, ZDIS + .5) }; box.classList.add("zoom"); disegna(); }
function intera() { strade = false; vista = null; piano = { k: 1, x: VB.x, y: VB.y }; box.classList.remove("zoom"); disegna(); }
/* ingrandisce il disegno tenendo fermo il punto (px, py); oltre il massimo passa alle strade, sul pin piu' vicino */
function zoomPiano(k, px, py) {
  const { w, h } = misure();
  if (k > KMAX * 1.05) {
    let meglio = null, d = Infinity; for (const g of sulPiano(w, h)) { const q = Math.hypot(g.x - px, g.y - py); if (q < d) { d = q; meglio = g; } }
    if (meglio && d < w / 2) { scendi(meglio.items); return true; }
  }
  const nk = lim(k, 1, KMAX), ux = piano.x + px / w * VB.w / piano.k, uy = piano.y + py / h * VB.h / piano.k;
  piano = { k: nk, x: ux - px / w * VB.w / nk, y: uy - py / h * VB.h / nk }; box.classList.toggle("zoom", nk > 1.001); disegna(); return false;
}
function zooma(z2, px, py) {   // tiene fermo il punto (px, py) della cornice
  if (z2 < ZDIS && proietta()) { intera(); return; }
  const M = ML(), { w, h } = misure(), z = lim(z2, ZMIN, ZMAX), a = M.mondo(vista.lat, vista.lon, vista.z), g = M.daMondo(a.x - w / 2 + px, a.y - h / 2 + py, vista.z), k = M.mondo(g.lat, g.lon, z), c = M.daMondo(k.x - (px - w / 2), k.y - (py - h / 2), z);
  vista = { lat: c.lat, lon: c.lon, z }; box.classList.add("zoom"); disegna();
}
function monta(el, pts) {
  box = el; punti = pts;
  const f = pts.map(p => p.id + ":" + p.lat + "," + p.lon).sort().join("|"); if (f !== firma) { firma = f; vista = null; strade = false; piano = { k: 1, x: VB.x, y: VB.y }; }   // punti cambiati: si reinquadra
  if (strade || piano.k > 1.001) box.classList.add("zoom");
  disegna();
  if (!box.clientWidth) root.requestAnimationFrame(disegna);
  if (!box._ro && root.ResizeObserver) { box._ro = new root.ResizeObserver(() => disegna()); box._ro.observe(box); }
  const pt = new Map(); let g = null, mosso = false;
  const loc = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  box.addEventListener("pointerdown", e => {
    mosso = false; if (e.target.closest(".md-zc") || (strade && !vista)) return; pt.set(e.pointerId, loc(e));
    if (pt.size === 1) g = { p0: loc(e), v0: strade ? { ...vista } : { ...piano }, strade };
    else if (pt.size === 2) { const [a, b] = [...pt.values()]; g = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: strade ? vista.z : piano.k, strade }; mosso = true; }
  });
  box.addEventListener("pointermove", e => {
    if (!g || !pt.has(e.pointerId)) return; const p = loc(e); pt.set(e.pointerId, p);
    if (g.strade !== strade) return;   // passati da un livello all'altro: si ricomincia a dita alzate
    if (g.d0 && pt.size >= 2) { presa(e); const [a, b] = [...pt.values()], q = (Math.hypot(a.x - b.x, a.y - b.y) || 1) / g.d0, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (strade) zooma(g.z0 + Math.log2(q), mx, my); else zoomPiano(g.z0 * q, mx, my); }
    else if (g.p0) { const dx = p.x - g.p0.x, dy = p.y - g.p0.y; if (!mosso && Math.hypot(dx, dy) < 7) return; if (!strade && piano.k <= 1.001) return; mosso = true; presa(e);
      if (!strade) { const { w, h } = misure(); piano = { k: g.v0.k, x: g.v0.x - dx / w * VB.w / g.v0.k, y: g.v0.y - dy / h * VB.h / g.v0.k }; box.classList.add("zoom"); disegna(); return; }
      const M = ML(), k = M.mondo(g.v0.lat, g.v0.lon, g.v0.z), c = M.daMondo(k.x - dx, k.y - dy, g.v0.z); vista = { lat: c.lat, lon: c.lon, z: g.v0.z }; box.classList.add("zoom"); disegna(); }
  });
  // si trascina anche partendo da un pin: i pin si ridisegnano, quindi il dito si aggancia alla cornice (solo quando si muove, per non perdere il tocco)
  const presa = e => { try { box.setPointerCapture(e.pointerId); } catch {} };
  const fine = e => { pt.delete(e.pointerId); g = null; };
  box.addEventListener("pointerup", fine); box.addEventListener("pointercancel", fine); box.addEventListener("pointerleave", e => { if (e.target === box) fine(e); });
  box.addEventListener("click", e => {
    if (mosso) { e.stopPropagation(); e.preventDefault(); mosso = false; return; }
    const t = e.target.closest("[data-md]"), gr = e.target.closest(".md-gr"), { w, h } = misure();
    if (t) { e.stopPropagation(); const d = t.dataset.md; if (d === "tutto") { if (proietta()) intera(); else { vista = adatta(punti, w, h); disegna(); } } else if (strade) zooma(vista.z + (d === "piu" ? 1 : -1), w / 2, h / 2); else zoomPiano(piano.k * (d === "piu" ? 1.8 : 1 / 1.8), w / 2, h / 2); }
    else if (gr && !strade) {
      e.stopPropagation(); const its = gr._its;
      if (vicini(its) || piano.k >= KMAX - .01) scendi(its);
      else { const q = its.map(sulDisegno), x0 = Math.min(...q.map(a => a.x)), x1 = Math.max(...q.map(a => a.x)), y0 = Math.min(...q.map(a => a.y)), y1 = Math.max(...q.map(a => a.y)), k = lim(Math.min(VB.w / (x1 - x0 || 1), VB.h / (y1 - y0 || 1)) * .7, piano.k * 1.6, KMAX); piano = { k, x: (x0 + x1) / 2 - VB.w / k / 2, y: (y0 + y1) / 2 - VB.h / k / 2 }; box.classList.add("zoom"); disegna(); }
    }
    else if (gr) { e.stopPropagation(); const v = stessoPunto(gr._its) ? { lat: gr._its[0].lat, lon: gr._its[0].lon, z: 17 } : adatta(gr._its, w, h, ZMAX); vista = { lat: v.lat, lon: v.lon, z: Math.max(v.z, Math.min(ZMAX, vista.z + 1)) }; box.classList.add("zoom"); disegna(); }
  });
}
const seleziona = id => { sel = id; disegna(); };
const API = { fuori, adatta, gruppi, stessoPunto, monta, seleziona, ZMIN, ZMAX, SOGLIA };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MappaDiario = API;
})(typeof window !== "undefined" ? window : globalThis);
