/* mappa-posti.js · v168: la mappa dei posti da conoscere, dentro ogni tappa del Piano («Mappa dei posti»). Un segnaposto per posto; tocchi il segnaposto e vedi il nome, poi «Apri scheda».
   Parte LOGICA (si prova in Node) e parte che collega gli eventi. Riusa la proiezione e le tessere di mappa-libera.js. Si ingrandisce con + e −, si sposta con un dito (niente pizzico).
   Rete: solo le tessere di OpenStreetMap, e solo quando apri la mappa. Offline restano i segnaposto su sfondo neutro: la posizione dei posti e' nei dati, non nelle tessere. */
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
function htmlBlocco(tappa, n) { return `<details class="pstm" data-pm="${esc(tappa)}"><summary><span>Mappa dei posti</span><span class="pstm-n">${n}</span><i class="pst-chv" aria-hidden="true"></i></summary><div class="pstm-c" data-pm-box></div></details>`; }
function htmlInterno(tappa, st) {
  const cs = citta(tappa), chips = cs.length > 1 ? `<div class="mp-chips" role="group" aria-label="Città">${cs.map(c => `<button type="button" data-pm-citta="${esc(c)}" aria-pressed="${c === st.citta}">${esc(c)}</button>`).join("")}</div>` : "";
  return chips + `<div class="mp-fr pm-fr" data-pm-fr role="group" aria-label="Mappa dei posti. Trascina per spostarla"><div class="mp-pan" data-pm-pan><div class="mp-tl" data-pm-tl></div><div class="pm-pins" data-pm-pins></div></div><div class="mp-attr">© OpenStreetMap</div><div class="mp-zc" role="group" aria-label="Zoom della mappa"><button type="button" data-pm-z="piu" aria-label="Ingrandisci">${icona("piu")}</button><button type="button" data-pm-z="meno" aria-label="Riduci">${icona("meno")}</button></div></div>`
    + `<p class="pm-cap" data-pm-cap role="status" aria-live="polite">Tocca un segnaposto per vedere il posto.</p><p class="sim-nd" data-pm-off hidden>Lo sfondo della mappa non si carica (serve internet). I segnaposto restano.</p><button type="button" class="pm-tutti" data-pm-tutti>Mostra tutti</button>`;
}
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

/* ---------- eventi (solo nel browser) ---------- */
const stati = {}; let ultimoMosso = 0;
const stato = (sec) => { const t = sec.dataset.pm; return stati[t] || (stati[t] = { citta: citta(t)[0] || null, c: null, z: 14, sel: null }); };
const misure = fr => ({ w: Math.max(200, Math.round(fr.clientWidth || 340)), h: Math.max(200, Math.round(fr.clientHeight || 340)) });
function adattaStato(sec, st) { const fr = sec.querySelector("[data-pm-fr]"), m = misure(fr), r = adatta(punti(sec.dataset.pm, st.citta), m.w, m.h); if (r) { st.c = r.c; st.z = r.z; } }
function disegna(sec) {
  const st = stato(sec), fr = sec.querySelector("[data-pm-fr]"); if (!fr || !st.c) return; const M = ML(), m = misure(fr), lay = sec.querySelector("[data-pm-tl]"), doc = lay.ownerDocument;
  const need = M.tessere(st.c, m.w, m.h, st.z, 1), keep = new Set(), es = new Map([...lay.children].map(n => [n.dataset.k, n]));
  for (const t of need) { keep.add(t.key); let n = es.get(t.key); if (!n) { n = doc.createElement("img"); n.className = "mp-t"; n.alt = ""; n.draggable = false; n.decoding = "async"; n.dataset.k = t.key; n.src = t.url; lay.appendChild(n); } n.style.left = t.left + "px"; n.style.top = t.top + "px"; }
  for (const [k, n] of es) if (!keep.has(k)) n.remove();
  const pos = posizioni(punti(sec.dataset.pm, st.citta), st.c, st.z, m.w, m.h); sec.querySelector("[data-pm-pins]").innerHTML = htmlPins(pos, st.sel);
  sec.querySelector("[data-pm-pan]").style.transform = ""; const pm = sec.querySelector("[data-pm-z=piu]"), me = sec.querySelector("[data-pm-z=meno]"); if (pm) pm.disabled = st.z >= M.ZMAX; if (me) me.disabled = st.z <= M.ZMIN;
  sec.querySelectorAll("[data-pm-citta]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.pmCitta === st.citta)));
}
function apri(sec) {
  const box = sec.querySelector("[data-pm-box]"), st = stato(sec); if (!box.dataset.ok) { box.innerHTML = htmlInterno(sec.dataset.pm, st); box.dataset.ok = "1"; }
  adattaStato(sec, st); disegna(sec);
}
function collega(doc) {
  doc = doc || document; let g = null;
  doc.addEventListener("toggle", e => { const s = e.target; if (s && s.matches && s.matches("details[data-pm]") && s.open) apri(s); }, true);
  doc.addEventListener("error", e => { const t = e.target; if (t && t.classList && t.classList.contains("mp-t")) { const s = t.closest("[data-pm]"); const n = s && s.querySelector("[data-pm-off]"); if (n) n.hidden = false; } }, true);
  doc.addEventListener("load", e => { const t = e.target; if (t && t.classList && t.classList.contains("mp-t")) { const s = t.closest("[data-pm]"); const n = s && s.querySelector("[data-pm-off]"); if (n) n.hidden = true; } }, true);
  doc.addEventListener("pointerdown", e => { const fr = e.target.closest && e.target.closest("[data-pm-fr]"); if (!fr || e.target.closest(".mp-zc")) return; g = { fr, x: e.clientX, y: e.clientY, dx: 0, dy: 0, mosso: false }; });
  doc.addEventListener("pointermove", e => { if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (g.mosso || Math.hypot(dx, dy) > 6) { g.mosso = true; g.dx = dx; g.dy = dy; const p = g.fr.querySelector("[data-pm-pan]"); if (p) p.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`; } });
  const fine = () => { if (!g) return; const h = g; g = null; if (!h.mosso) return; ultimoMosso = Date.now(); const sec = h.fr.closest("[data-pm]"), st = stato(sec); st.c = ML().centroDopoPan(st.c, st.z, h.dx, h.dy); disegna(sec); };
  doc.addEventListener("pointerup", fine); doc.addEventListener("pointercancel", () => { if (g) { const p = g.fr.querySelector("[data-pm-pan]"); if (p) p.style.transform = ""; g = null; } });
  doc.addEventListener("click", e => {
    const t = e.target; if (!t || !t.closest) return; const sec = t.closest("[data-pm]"); if (!sec) return; const st = stato(sec), M = ML(); let x;
    if ((x = t.closest("[data-pm-cl]"))) {
      if (Date.now() - ultimoMosso < 300) return; const ids = x.dataset.pmCl.split(","), mem = punti(sec.dataset.pm).filter(q => ids.includes(q.id)), fr = sec.querySelector("[data-pm-fr]"), m = misure(fr), r = adatta(mem, m.w, m.h);
      if (r) { st.c = r.c; st.z = Math.max(Math.min(r.z, M.ZMAX), Math.min(st.z + 1, M.ZMAX)); } disegna(sec); return;
    }
    if ((x = t.closest("[data-pm-pin]"))) { if (Date.now() - ultimoMosso < 300) return; st.sel = x.dataset.pmPin; const p = punti(sec.dataset.pm).find(q => q.id === st.sel); sec.querySelector("[data-pm-cap]").innerHTML = p ? htmlCap(p) : ""; disegna(sec); return; }
    if ((x = t.closest("[data-pm-apri]"))) { const d = doc.getElementById("pst-" + x.dataset.pmApri); if (d) { const ridotto = !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches); d.open = true; d.scrollIntoView({ block: "center", behavior: ridotto ? "auto" : "smooth" }); if (!ridotto) { d.classList.remove("evid"); void d.offsetWidth; d.classList.add("evid"); setTimeout(() => d.classList.remove("evid"), 1600); } } return; }
    if ((x = t.closest("[data-pm-z]"))) { const sel = st.sel && punti(sec.dataset.pm).find(q => q.id === st.sel); if (sel) st.c = { lat: sel.lat, lon: sel.lon }; st.z = Math.max(M.ZMIN, Math.min(M.ZMAX, st.z + (x.dataset.pmZ === "piu" ? 1 : -1))); disegna(sec); return; }
    if ((x = t.closest("[data-pm-citta]"))) { st.citta = x.dataset.pmCitta; st.sel = null; adattaStato(sec, st); sec.querySelector("[data-pm-cap]").textContent = "Tocca un segnaposto per vedere il posto."; disegna(sec); return; }
    if (t.closest("[data-pm-tutti]")) { st.sel = null; sec.querySelector("[data-pm-cap]").textContent = "Tocca un segnaposto per vedere il posto."; adattaStato(sec, st); disegna(sec); }   // v175: «Mostra tutti» riporta alla vista iniziale e toglie anche la scelta: il posto scelto non si fonde mai in un cerchio e restava sopra uno vicino
  });
}
const API = { punti, citta, adatta, posizioni, dentro, raggruppa, htmlBlocco, htmlInterno, htmlPins, htmlCap, collega, PAD, SOGLIA };
if (typeof document !== "undefined" && typeof module === "undefined") { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => collega(document)); else collega(document); }
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MappaPosti = API;
})(typeof window !== "undefined" ? window : globalThis);
