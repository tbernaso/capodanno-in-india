/* mappa-posti.js · inquadratura e raggruppamento dei segnaposto (usati dalla mappa di Piano → Luoghi, luoghi-mappa.js). Solo logica: si prova in Node. */
(function (root) {
"use strict";
const ML = () => root.MappaLibera || (typeof require !== "undefined" ? require("./mappa-libera.js") : null);
const PO = () => root.Posti || (typeof require !== "undefined" ? require("./posti.js") : null);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const icona = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const PAD = 44, ZFIT_MAX = 17;
/* i posti di una citta' (o di tutta la tappa) con le coordinate dei dati; chi non le ha valide non si disegna */
function punti(tappa, citta) {
  const P = PO(); if (!P) return []; const out = [];
  for (const c of P.postiTappa(tappa)) { if (citta && c.citta !== citta) continue; for (const g of c.gruppi) for (const v of g.voci) { const p = v.punto; if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) out.push({ id: v.id, nome: v.nome, cat: g.cat, citta: c.citta, lat: p[0], lon: p[1] }); } }
  return out;
}
const citta = tappa => { const P = PO(); return P ? P.postiTappa(tappa).map(c => c.citta) : []; };
/* centro e zoom che fanno stare TUTTI i punti nella cornice w x h, con un margine di PAD pixel */
function adatta(pts, w, h) {
  const M = ML(); if (!M || !pts.length) return null; const lat0 = Math.min(...pts.map(p => p.lat)), lat1 = Math.max(...pts.map(p => p.lat)), lon0 = Math.min(...pts.map(p => p.lon)), lon1 = Math.max(...pts.map(p => p.lon));
  let z = M.ZMIN; for (let k = ZFIT_MAX; k >= M.ZMIN; k--) { const a = M.mondo(lat1, lon0, k), b = M.mondo(lat0, lon1, k); if (b.x - a.x <= w - 2 * PAD && b.y - a.y <= h - 2 * PAD) { z = k; break; } }
  const a = M.mondo(lat1, lon0, z), b = M.mondo(lat0, lon1, z), c = M.daMondo((a.x + b.x) / 2, (a.y + b.y) / 2, z);
  return { c: { lat: c.lat, lon: c.lon }, z };
}
/* posizione in pixel di ogni punto nella cornice */
function posizioni(pts, c, z, w, h) { const M = ML(), k = M.mondo(c.lat, c.lon, z); return pts.map(p => { const m = M.mondo(p.lat, p.lon, z); return { ...p, x: m.x - (k.x - w / 2), y: m.y - (k.y - h / 2) }; }); }
const dentro = (p, w, h) => p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h;
/* v172 · segnaposto troppo vicini (a Delhi, a zoom 11, due posti a 165 m stanno a 2,5 px): si uniscono in un cerchio col numero.
   Si uniscono sempre i due elementi piu' vicini, finche' tutti stanno ad almeno SOGLIA pixel l'uno dall'altro (quindi nessuna sovrapposizione).
   Il posto scelto non si unisce mai: resta visibile anche se ce n'e' uno vicino. Ritorna elementi { x, y, m: [posti] } (m.length > 1 = cerchio). */
const SOGLIA = 30;
function raggruppa(pos, sel, soglia) {
  soglia = soglia || SOGLIA; const fissi = [], el = [];
  for (const p of pos) (p.id === sel ? fissi : el).push({ x: p.x, y: p.y, m: [p] });
  for (;;) {
    let bi = -1, bj = -1, bd = soglia;
    for (let i = 0; i < el.length; i++) for (let j = i + 1; j < el.length; j++) { const d = Math.hypot(el[i].x - el[j].x, el[i].y - el[j].y); if (d < bd) { bd = d; bi = i; bj = j; } }
    if (bi < 0) break; const a = el[bi], b = el[bj], na = a.m.length, nb = b.m.length;
    el[bi] = { x: (a.x * na + b.x * nb) / (na + nb), y: (a.y * na + b.y * nb) / (na + nb), m: a.m.concat(b.m) }; el.splice(bj, 1);
  }
  return el.concat(fissi);
}
function htmlPins(pos, sel) {
  const P = PO(); return raggruppa(pos, sel).map(e => {
    const st = `style="left:${e.x.toFixed(1)}px;top:${e.y.toFixed(1)}px"`;
    if (e.m.length > 1) return `<button type="button" class="pm-cl" data-pm-cl="${esc(e.m.map(q => q.id).join(","))}" ${st} aria-label="${e.m.length} posti vicini: tocca per ingrandire">${e.m.length}</button>`;
    const p = e.m[0]; return `<button type="button" class="pm-pin${p.id === sel ? " sel" : ""}" data-pm-pin="${esc(p.id)}" ${st} aria-label="${esc(p.nome)}" aria-pressed="${p.id === sel}">${icona((P.CAT[p.cat] || P.CAT.altro)[2])}</button>`;
  }).join("");
}
function htmlCap(p) { const P = PO(), c = P.CAT[p.cat] || P.CAT.altro; return `<b>${esc(p.nome)}</b> · ${esc(c[1])} · ${esc(p.citta)} <button type="button" class="pm-apri" data-pm-apri="${esc(p.id)}">Apri scheda</button>`; }

const API = { punti, citta, adatta, posizioni, dentro, raggruppa, htmlPins, htmlCap, PAD, SOGLIA };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MappaPosti = API;
})(typeof window !== "undefined" ? window : globalThis);
