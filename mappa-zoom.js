/* mappa-zoom.js · zoom e spostamento della mappa del Diario: due dita (pizzico), doppio tocco, tasti + e -, un dito per spostarla quando e' ingrandita.
   Parte LOGICA (si prova in Node, nessun DOM) e parte che collega gli eventi. La mappa resta un disegno: si ingrandisce con una trasformazione, quindi funziona offline.
   Vista = { z, tx, ty }: la mappa si sposta di (tx, ty) pixel e poi si ingrandisce z volte, con origine in alto a sinistra. */
(function (root) {
"use strict";
const ZMIN = 1, ZMAX = 6, PASSO = 1.6;
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
/* tiene la mappa dentro la sua cornice: mai spazi vuoti ai bordi */
function clampa(v, w, h) {
  const z = lim(Number.isFinite(v.z) ? v.z : 1, ZMIN, ZMAX);
  return { z, tx: lim(Number.isFinite(v.tx) ? v.tx : 0, w - w * z, 0), ty: lim(Number.isFinite(v.ty) ? v.ty : 0, h - h * z, 0) };
}
/* nuovo zoom z2 tenendo fermo il punto (cx, cy) della cornice */
function zoomIn(v, z2, cx, cy, w, h) {
  const z = lim(z2, ZMIN, ZMAX), k = z / v.z;
  return clampa({ z, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k }, w, h);
}
const sposta = (v, dx, dy, w, h) => clampa({ z: v.z, tx: v.tx + dx, ty: v.ty + dy }, w, h);
/* pizzico: dai due punti iniziali (a0, b0) e attuali (a1, b1) -> vista, a partire dalla vista di partenza v0; il punto di mezzo segue le dita */
function pizzica(v0, a0, b0, a1, b1, w, h) {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1, d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y), z = lim(v0.z * d1 / d0, ZMIN, ZMAX), k = z / v0.z;
  const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 }, m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
  return clampa({ z, tx: m1.x - (m0.x - v0.tx) * k, ty: m1.y - (m0.y - v0.ty) * k }, w, h);
}
const css = v => `translate(${v.tx.toFixed(2)}px,${v.ty.toFixed(2)}px) scale(${v.z.toFixed(4)})`;
const API = { ZMIN, ZMAX, PASSO, clampa, zoomIn, sposta, pizzica, css };

/* ---------- eventi (solo nel browser) ----------
   box = la cornice (.dmap-in); dentro: .dmap-z (disegno + pin) e .dmap-zc (tasti). La vista resta in memoria anche se la mappa viene ridisegnata. */
let vista = { z: 1, tx: 0, ty: 0 };
function applica(box) {
  const z = box && box.querySelector(".dmap-z"); if (!z) return;
  const r = box.getBoundingClientRect(); vista = clampa(vista, r.width, r.height);
  z.style.transform = css(vista); box.style.setProperty("--z", vista.z.toFixed(4)); box.classList.toggle("zoom", vista.z > 1.001);
  if (API.suZoom) { try { API.suZoom(box, vista); } catch {} }   // v156: chi vuole (la mappa della simulazione) aggiorna la scala dei metri
  const m = box.querySelector("[data-zm=meno]"), p = box.querySelector("[data-zm=piu]"); if (m) m.disabled = vista.z <= ZMIN + 0.001; if (p) p.disabled = vista.z >= ZMAX - 0.001;
}
function collega(root_) {
  const doc = root_.ownerDocument || root_; const pt = new Map(); let g = null, mosso = false, ultimoTap = 0, ultimoX = 0, ultimoY = 0;
  const box = e => e.target.closest && e.target.closest(".dmap-in");
  const locale = (b, e) => { const r = b.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  root_.addEventListener("pointerdown", e => {
    const b = box(e); if (!b) return; mosso = false; if (e.target.closest(".dmap-zc")) return;
    pt.set(e.pointerId, locale(b, e));
    if (pt.size === 1) g = { tipo: "sposta", b, p0: locale(b, e), v0: { ...vista } };
    else if (pt.size === 2) { const [a, c] = [...pt.values()]; g = { tipo: "pizzica", b, a0: a, b0: c, v0: { ...vista } }; mosso = true; }
  });
  root_.addEventListener("pointermove", e => {
    if (!g || !pt.has(e.pointerId)) return; const b = g.b, r = b.getBoundingClientRect(); pt.set(e.pointerId, locale(b, e));
    if (g.tipo === "pizzica" && pt.size >= 2) { const [a, c] = [...pt.values()]; vista = pizzica(g.v0, g.a0, g.b0, a, c, r.width, r.height); applica(b); }
    else if (g.tipo === "sposta" && vista.z > 1.001) {
      const p = locale(b, e), dx = p.x - g.p0.x, dy = p.y - g.p0.y;
      if (mosso || Math.hypot(dx, dy) > 6) { mosso = true; vista = sposta(g.v0, dx, dy, r.width, r.height); applica(b); }
    }
  });
  const fine = e => {
    if (!pt.has(e.pointerId)) return; const b = g && g.b; pt.delete(e.pointerId);
    if (g && g.tipo === "pizzica") { g = null; pt.clear(); return; }
    if (pt.size === 0 && g) {
      // doppio tocco su un punto libero (non su un pin): ingrandisce; se e' gia' ingrandita torna intera
      if (!mosso && b && !(e.target.closest && e.target.closest("[data-pin],[data-sim-pv]"))) {
        const t = Date.now(), p = locale(b, e);
        if (t - ultimoTap < 320 && Math.hypot(p.x - ultimoX, p.y - ultimoY) < 30) {
          const r = b.getBoundingClientRect(); vista = vista.z > 1.5 ? { z: 1, tx: 0, ty: 0 } : zoomIn(vista, 2.5, p.x, p.y, r.width, r.height); applica(b); ultimoTap = 0;
        } else { ultimoTap = t; ultimoX = p.x; ultimoY = p.y; }
      }
      g = null;
    }
  };
  root_.addEventListener("pointerup", fine); root_.addEventListener("pointercancel", e => { pt.delete(e.pointerId); if (!pt.size) g = null; });
  // dopo un trascinamento o un pizzico il «click» che ne segue non deve selezionare/deselezionare niente
  root_.addEventListener("click", e => { if (mosso && box(e)) { e.stopPropagation(); e.preventDefault(); mosso = false; } }, true);
  root_.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest("[data-zm]"); if (!t) return; const b = box(e); if (!b) return; e.stopPropagation();
    const r = b.getBoundingClientRect(), az = t.dataset.zm;
    if (az === "piu") vista = zoomIn(vista, vista.z * PASSO, r.width / 2, r.height / 2, r.width, r.height);
    else if (az === "meno") vista = zoomIn(vista, vista.z / PASSO, r.width / 2, r.height / 2, r.width, r.height);
    else vista = { z: 1, tx: 0, ty: 0 };
    applica(b);
  });
}
/* v156 · usati dalla mappa della simulazione: fx, fy sono frazioni (0..1) della mappa intera, con l'origine in alto a sinistra */
const visibile = (v, w, h, fx, fy, m) => { const x = v.tx + fx * w * v.z, y = v.ty + fy * h * v.z, mm = m || 0; return x >= mm && x <= w - mm && y >= mm && y <= h - mm; };
const centra = (v, fx, fy, w, h) => clampa({ z: v.z, tx: w / 2 - fx * w * v.z, ty: h / 2 - fy * h * v.z }, w, h);
API.stato = () => ({ z: vista.z, tx: vista.tx, ty: vista.ty }); API.imposta = v => { if (v && Number.isFinite(v.z)) vista = { z: v.z, tx: Number.isFinite(v.tx) ? v.tx : 0, ty: Number.isFinite(v.ty) ? v.ty : 0 }; };   // v156: la simulazione non deve rovinare lo zoom della mappa del Diario
API.visibile = visibile; API.centra = centra; API.suZoom = null;
API.vaiA = (box, fx, fy, z) => { const w = box.clientWidth, h = box.clientHeight; vista = centra({ z: lim(z || vista.z, ZMIN, ZMAX), tx: 0, ty: 0 }, fx, fy, w, h); applica(box); };
API.mostra = (box, fx, fy) => { const w = box.clientWidth, h = box.clientHeight; if (!visibile(vista, w, h, fx, fy, 0.1 * Math.min(w, h))) vista = centra(vista, fx, fy, w, h); applica(box); };   // se il punto e' fuori dalla cornice, la mappa si sposta (senza cambiare zoom)
API.collega = collega; API.applica = applica; API.reset = () => { vista = { z: 1, tx: 0, ty: 0 }; };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MappaZoom = API;
})(typeof window !== "undefined" ? window : globalThis);
