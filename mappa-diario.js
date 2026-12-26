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

let vista = null, firma = "", punti = [], box = null, sel = null;
const E = (tag, cls) => { const e = root.document.createElement(tag); e.className = cls; return e; };
const misure = () => ({ w: box.clientWidth, h: box.clientHeight });
function disegna() {
  if (!box || !box.isConnected) return; const { w, h } = misure(); if (!w) return;
  const M = ML(); if (!vista) vista = adatta(punti, w, h);
  const tl = box.querySelector(".md-tl"), ov = box.querySelector(".md-pins"), zi = Math.round(vista.z), s = Math.pow(2, vista.z - zi), c = M.mondo(vista.lat, vista.lon, vista.z);
  const l0 = c.x - w / 2, t0 = c.y - h / 2, lato = 256 * s, n = Math.pow(2, zi), vivi = new Set(), ci = new Map([...tl.children].map(i => [i.dataset.k, i]));
  for (let ty = Math.max(0, Math.floor(t0 / lato)); ty <= Math.min(n - 1, Math.floor((t0 + h) / lato)); ty++) for (let tx = Math.floor(l0 / lato); tx <= Math.floor((l0 + w) / lato); tx++) {
    const k = `${zi}/${tx}/${ty}`; vivi.add(k); let im = ci.get(k);
    if (!im) { im = E("img", "md-t"); im.dataset.k = k; im.alt = ""; im.draggable = false; im.src = `https://tile.openstreetmap.org/${zi}/${((tx % n) + n) % n}/${ty}.png`; im.onerror = () => { im.style.visibility = "hidden"; }; tl.appendChild(im); }
    im.style.transform = `translate(${(tx * lato - l0).toFixed(1)}px,${(ty * lato - t0).toFixed(1)}px)`; im.style.width = im.style.height = (lato + 0.6).toFixed(1) + "px";
  }
  for (const [k, im] of ci) if (!vivi.has(k)) im.remove();
  ov.textContent = "";
  for (const g of gruppi(punti, vista, w, h)) {
    if (g.x < -60 || g.y < -60 || g.x > w + 60 || g.y > h + 60) continue;
    const uno = g.items.length === 1, ventaglio = !uno && (vista.z >= ZMAX - 0.01 || (vista.z >= ZFIT && stessoPunto(g.items)));
    if (uno || ventaglio) {
      const off = MO().ventaglio(g.items.length);
      g.items.forEach((p, i) => { const b = E("button", "pin" + (p.id === sel ? " sel" : "")); b.type = "button"; b.dataset.pin = p.id; b.setAttribute("aria-label", p.nome); b.style.cssText = `left:${((uno ? p.x : g.x) + off[i].dx).toFixed(1)}px;top:${((uno ? p.y : g.y) + off[i].dy).toFixed(1)}px;${p.stile}`; ov.appendChild(b); });
    } else {
      const b = E("button", "md-gr" + (g.items.some(p => p.id === sel) ? " sel" : "")); b.type = "button"; b.textContent = g.items.length; b.setAttribute("aria-label", `${g.items.length} ricordi vicini: ingrandisci`);
      b.style.cssText = `left:${g.x.toFixed(1)}px;top:${g.y.toFixed(1)}px`; b._its = g.items; ov.appendChild(b);
    }
  }
  const zm = box.querySelector("[data-md=meno]"), zp = box.querySelector("[data-md=piu]"); zm.disabled = vista.z <= ZMIN + 0.01; zp.disabled = vista.z >= ZMAX - 0.01;
}
function zooma(z2, px, py) {   // tiene fermo il punto (px, py) della cornice
  const M = ML(), { w, h } = misure(), z = lim(z2, ZMIN, ZMAX), a = M.mondo(vista.lat, vista.lon, vista.z), g = M.daMondo(a.x - w / 2 + px, a.y - h / 2 + py, vista.z), k = M.mondo(g.lat, g.lon, z), c = M.daMondo(k.x - (px - w / 2), k.y - (py - h / 2), z);
  vista = { lat: c.lat, lon: c.lon, z }; box.classList.add("zoom"); disegna();
}
function monta(el, pts) {
  box = el; punti = pts;
  const f = pts.map(p => p.id + ":" + p.lat + "," + p.lon).sort().join("|"); if (f !== firma) { firma = f; vista = null; }   // punti cambiati: si reinquadra
  if (vista) box.classList.add("zoom");
  disegna();
  if (!box.clientWidth) root.requestAnimationFrame(disegna);
  if (!box._ro && root.ResizeObserver) { box._ro = new root.ResizeObserver(() => disegna()); box._ro.observe(box); }
  const pt = new Map(); let g = null, mosso = false;
  const loc = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  box.addEventListener("pointerdown", e => {
    mosso = false; if (e.target.closest(".md-zc") || !vista) return; pt.set(e.pointerId, loc(e));
    if (pt.size === 1) g = { p0: loc(e), v0: { ...vista } };
    else if (pt.size === 2) { const [a, b] = [...pt.values()]; g = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: vista.z }; mosso = true; }
  });
  box.addEventListener("pointermove", e => {
    if (!g || !pt.has(e.pointerId)) return; const p = loc(e); pt.set(e.pointerId, p);
    if (g.d0 && pt.size >= 2) { presa(e); const [a, b] = [...pt.values()]; zooma(g.z0 + Math.log2((Math.hypot(a.x - b.x, a.y - b.y) || 1) / g.d0), (a.x + b.x) / 2, (a.y + b.y) / 2); }
    else if (g.p0) { const dx = p.x - g.p0.x, dy = p.y - g.p0.y; if (!mosso && Math.hypot(dx, dy) < 7) return; mosso = true; presa(e); const M = ML(), k = M.mondo(g.v0.lat, g.v0.lon, g.v0.z), c = M.daMondo(k.x - dx, k.y - dy, g.v0.z); vista = { lat: c.lat, lon: c.lon, z: g.v0.z }; box.classList.add("zoom"); disegna(); }
  });
  // si trascina anche partendo da un pin: i pin si ridisegnano, quindi il dito si aggancia alla cornice (solo quando si muove, per non perdere il tocco)
  const presa = e => { try { box.setPointerCapture(e.pointerId); } catch {} };
  const fine = e => { pt.delete(e.pointerId); g = null; };
  box.addEventListener("pointerup", fine); box.addEventListener("pointercancel", fine); box.addEventListener("pointerleave", e => { if (e.target === box) fine(e); });
  box.addEventListener("click", e => {
    if (mosso) { e.stopPropagation(); e.preventDefault(); mosso = false; return; }
    const t = e.target.closest("[data-md]"), gr = e.target.closest(".md-gr"), { w, h } = misure();
    if (t) { e.stopPropagation(); if (t.dataset.md === "tutto") { vista = adatta(punti, w, h); box.classList.remove("zoom"); disegna(); } else zooma(vista.z + (t.dataset.md === "piu" ? 1 : -1), w / 2, h / 2); }
    else if (gr) { e.stopPropagation(); const v = stessoPunto(gr._its) ? { lat: gr._its[0].lat, lon: gr._its[0].lon, z: 17 } : adatta(gr._its, w, h, ZMAX); vista = { lat: v.lat, lon: v.lon, z: Math.max(v.z, Math.min(ZMAX, vista.z + 1)) }; box.classList.add("zoom"); disegna(); }
  });
}
const seleziona = id => { sel = id; disegna(); };
const API = { adatta, gruppi, stessoPunto, monta, seleziona, ZMIN, ZMAX, SOGLIA };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MappaDiario = API;
})(typeof window !== "undefined" ? window : globalThis);
