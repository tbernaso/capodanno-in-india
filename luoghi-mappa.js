/* luoghi-mappa.js · la mappa della tappa in Piano → Luoghi: tutti i luoghi della guida e i posti da conoscere, con la mia posizione.
   In pagina c'e' un'anteprima; toccandola si apre a tutto schermo (un dito sposta, due dita ingrandiscono). Toccando un segnaposto si apre la scheda breve.
   Rete: solo le tessere di OpenStreetMap. La posizione si chiede quando si apre la mappa grande, resta sul telefono e si smette di leggerla alla chiusura. */
(function (root) {
"use strict";
const ML = () => root.MappaLibera, MP = () => root.MappaPosti, PO = () => root.Posti;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const CENTRI = { Delhi: [28.64, 77.22], Jaisalmer: [26.915, 70.912], Jodhpur: [26.295, 73.02], Udaipur: [24.578, 73.685], Jaipur: [26.92, 75.82], Agra: [27.175, 78.02], Varanasi: [25.305, 83.008] };
const DI_TAPPA = { delhi: ["Delhi"], jaisalmer: ["Jaisalmer"], jodhpur: ["Jodhpur", "Udaipur"], jaipur: ["Jaipur", "Agra"], varanasi: ["Varanasi"] };
const km = (a, b) => ML().distanza({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) / 1000;
/* tutti i punti di una tappa. La citta' di un luogo della guida e' la piu' vicina tra quelle della tappa. */
function punti(tappa) {
  const out = [], g = (root.GUIDA || {})[tappa], cs = DI_TAPPA[tappa] || [];
  for (const l of (g && g.luoghi) || []) {
    const c = l.coord; if (!Array.isArray(c) || !isFinite(c[0]) || !isFinite(c[1])) continue;
    const citta = cs.slice().sort((a, b) => km(c, CENTRI[a]) - km(c, CENTRI[b]))[0];
    out.push({ id: l.id, tipo: "luogo", nome: l.nome, lat: c[0], lon: c[1], citta, liv: l.livello, l });
  }
  if (PO()) for (const c of PO().postiTappa(tappa)) for (const gr of c.gruppi) for (const v of gr.voci) {
    const p = v.punto; if (Array.isArray(p) && isFinite(p[0]) && isFinite(p[1])) out.push({ id: v.id, tipo: "posto", nome: v.nome, lat: p[0], lon: p[1], citta: c.citta, cat: gr.cat, v });
  }
  return out;
}
/* inquadratura iniziale: i punti vicini al centro (il resto e le gite fuori citta' si vedono allontanando) */
function vistaPer(tappa, citta, w, h) {
  let pts = punti(tappa).filter(p => p.citta === citta); let vicini = pts.filter(p => km([p.lat, p.lon], CENTRI[citta]) <= 3.5); if (vicini.length < 4) vicini = pts.filter(p => km([p.lat, p.lon], CENTRI[citta]) <= 20);
  if (vicini.length) pts = vicini;
  const r = MP().adatta(pts, w, h); return r ? { lat: r.c.lat, lon: r.c.lon, z: r.z } : { lat: CENTRI[citta][0], lon: CENTRI[citta][1], z: 13 };
}
const icona = p => p.tipo === "luogo" ? "posizione" : ((PO().CAT[p.cat] || PO().CAT.altro)[2]);
function tessere(lay, v, w, h) {
  const M = ML(), zi = Math.round(v.z), s = Math.pow(2, v.z - zi), c = M.mondo(v.lat, v.lon, v.z), l0 = c.x - w / 2, t0 = c.y - h / 2, lato = 256 * s, n = Math.pow(2, zi);
  const vivi = new Set(), ci = new Map([...lay.children].map(i => [i.dataset.k, i]));
  for (let ty = Math.max(0, Math.floor(t0 / lato)); ty <= Math.min(n - 1, Math.floor((t0 + h) / lato)); ty++) for (let tx = Math.floor(l0 / lato); tx <= Math.floor((l0 + w) / lato); tx++) {
    const k = `${zi}/${tx}/${ty}`; vivi.add(k); let im = ci.get(k);
    if (!im) { im = document.createElement("img"); im.className = "lm-t"; im.dataset.k = k; im.alt = ""; im.draggable = false; im.src = `https://tile.openstreetmap.org/${zi}/${((tx % n) + n) % n}/${ty}.png`; im.onerror = () => { im.style.visibility = "hidden"; }; lay.appendChild(im); }
    im.style.transform = `translate(${(tx * lato - l0).toFixed(1)}px,${(ty * lato - t0).toFixed(1)}px)`; im.style.width = im.style.height = (lato + 0.6).toFixed(1) + "px";
  }
  for (const [k, im] of ci) if (!vivi.has(k)) im.remove();
}
function disegna(box, tappa, v, io, sel) {
  const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; const M = ML();
  tessere(box.querySelector(".lm-tl"), v, w, h);
  const c = M.mondo(v.lat, v.lon, v.z), xy = (lat, lon) => { const m = M.mondo(lat, lon, v.z); return { x: m.x - c.x + w / 2, y: m.y - c.y + h / 2 }; };
  const pos = punti(tappa).map(p => Object.assign({}, p, xy(p.lat, p.lon)));
  let html = MP().raggruppa(pos, sel, 30).map(e => {
    if (e.x < -40 || e.y < -40 || e.x > w + 40 || e.y > h + 40) return "";
    const st = `style="left:${e.x.toFixed(1)}px;top:${e.y.toFixed(1)}px"`;
    if (e.m.length > 1) return `<button type="button" class="lm-gr" data-lm-gr="${esc(e.m.map(q => q.id).join(","))}" ${st} aria-label="${e.m.length} luoghi vicini: ingrandisci">${e.m.length}</button>`;
    const p = e.m[0]; return `<button type="button" class="lm-pin lm-${p.tipo}${p.liv === "top" ? " lm-top" : ""}${p.id === sel ? " sel" : ""}" data-lm-pin="${esc(p.id)}" ${st} aria-label="${esc(p.nome)}">${ic(icona(p))}</button>`;
  }).join("");
  if (io) {
    const q = xy(io.lat, io.lon), r = Math.min(400, (io.acc || 0) / M.metriPerPixel(io.lat, v.z));
    html += `<i class="lm-acc" style="left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px;width:${(2 * r).toFixed(0)}px;height:${(2 * r).toFixed(0)}px"></i><i class="lm-io" style="left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px" role="img" aria-label="La mia posizione"></i>`;
  }
  box.querySelector(".lm-pins").innerHTML = html;
}
const tela = `<div class="lm-tl"></div><div class="lm-pins"></div><span class="lm-attr">© OpenStreetMap</span>`;
function htmlBlocco(tappa) {
  const n = punti(tappa).length; if (!n) return "";
  return `<h3 class="cap-s">Mappa <span>${n}</span></h3><button type="button" class="lm-ante" data-lm="${esc(tappa)}" aria-label="Apri la mappa a tutto schermo"><span class="lm-box" aria-hidden="true" inert>${tela}</span><span class="lm-apri">${ic("inquadra")}A tutto schermo</span></button>`;
}
const cittaScelta = {};
/* ---------- scheda breve di un punto ---------- */
function scheda(p, io, vai) {
  const M = root.Motore, lk = M && M.linkMappa ? M.linkMappa(p.lat, p.lon, 17) : null;
  let meta, testo, righe = [];
  if (p.tipo === "luogo") {
    const l = p.l, pr = (root.PRATICO || {})[l.id];
    meta = [{ top: "Da non perdere", tempo: "Se avanza tempo", locale: "Locale" }[l.livello], l.durata].filter(Boolean).join(" · "); testo = l.uno;
    if (pr && pr.o) righe.push(["Orario", PO() && PO().orariBreve ? PO().orariBreve(pr.o).breve : pr.o]);
  } else {
    const v = p.v, c = PO().CAT[p.cat] || PO().CAT.altro; meta = [c[1], v.zona].filter(Boolean).join(" · "); testo = v.cosa_e;
    const o = PO().orariBreve ? PO().orariBreve(v.orari).breve : ""; if (o) righe.push(["Orario", o]);
  }
  if (io) { const d = km([io.lat, io.lon], [p.lat, p.lon]); righe.push(["Da te", (d < 1 ? Math.round(d * 100) * 10 + " m" : d.toFixed(d < 10 ? 1 : 0).replace(".", ",") + " km") + " in linea d’aria"]); }
  const foto = p.tipo === "luogo" && p.l.foto && p.l.foto.src ? `<img class="lm-foto" src="${esc(p.l.foto.src)}" alt="" onerror="this.remove()">` : "";
  const f = document.createElement("div"); f.className = "sov lm-sov";
  f.innerHTML = `<div class="sov-c" role="dialog" aria-modal="true" aria-label="${esc(p.nome)}"><button type="button" class="sov-x" data-lm-x aria-label="Chiudi">${ic("chiudi")}</button>${foto}<p class="lm-meta">${esc(meta)}</p><h2 class="lm-n">${esc(p.nome)}</h2><p class="lm-d">${esc(testo)}</p>${righe.length ? `<dl class="lm-dl">${righe.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>` : ""}<div class="lm-az"><button type="button" class="btn" data-lm-vai>Scheda completa</button>${lk ? `<a class="btn s" href="${esc(lk)}">${ic("posizione")}Guru Maps</a>` : ""}</div></div>`;
  const via = () => { f.remove(); document.body.classList.remove("con-foglio"); };
  f.addEventListener("click", e => { if (e.target === f || e.target.closest("[data-lm-x]")) via(); else if (e.target.closest("[data-lm-vai]")) { via(); vai(p); } });
  document.body.appendChild(f); document.body.classList.add("con-foglio");
}
/* ---------- mappa a tutto schermo ---------- */
function apriPieno(tappa, opz) {
  const K = root.UIKit; if (!K) return; const cs = DI_TAPPA[tappa] || [];
  let citta = cittaScelta[tappa] || cs[0], v = null, io = null, sel = null, watch = null, segui = false;
  const chips = cs.length > 1 ? `<div class="lm-chips" role="group" aria-label="Città">${cs.map(c => `<button type="button" data-lm-citta="${esc(c)}" aria-pressed="${c === citta}">${esc(c)}</button>`).join("")}</div>` : "";
  const html = `<div class="lm-full"><div class="lm-box lm-grande" data-lm-box>${tela}</div><button type="button" class="cerchio lm-chiudi" data-az="indietro" aria-label="Chiudi la mappa">${ic("chiudi")}</button>${chips}<div class="lm-zc"><button type="button" data-lm-z="1" aria-label="Ingrandisci">${ic("piu")}</button><button type="button" data-lm-z="-1" aria-label="Riduci">${ic("meno")}</button><button type="button" data-lm-io aria-label="Vai alla mia posizione">${ic("posizione")}</button></div><p class="lm-msg" role="status" hidden></p></div>`;
  K.apri(html, el => {
    el.classList.add("pg-lm"); const box = el.querySelector("[data-lm-box]"), M = ML(), msg = el.querySelector(".lm-msg");
    const ridisegna = () => { if (!box.isConnected) return; if (!v) { if (!box.clientWidth) return; v = vistaPer(tappa, citta, box.clientWidth, box.clientHeight); } disegna(box, tappa, v, io, sel); };
    const avviso = t => { msg.textContent = t; msg.hidden = !t; if (t) setTimeout(() => { msg.hidden = true; }, 4000); };
    ridisegna(); requestAnimationFrame(ridisegna);
    const ro = root.ResizeObserver ? new ResizeObserver(ridisegna) : null; if (ro) ro.observe(box);
    if (navigator.geolocation) watch = navigator.geolocation.watchPosition(p => { io = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }; if (segui && v) { v = { lat: io.lat, lon: io.lon, z: Math.max(v.z, 15) }; segui = false; } ridisegna(); }, () => { if (segui) avviso("Non riesco a leggere la tua posizione."); segui = false; }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 });
    const obs = new MutationObserver(() => { if (!el.isConnected) { if (watch != null) navigator.geolocation.clearWatch(watch); if (ro) ro.disconnect(); document.querySelectorAll(".lm-sov").forEach(x => x.remove()); document.body.classList.remove("con-foglio"); obs.disconnect(); } });
    obs.observe(document.body, { childList: true });
    const zooma = (z, x, y) => { const w = box.clientWidth, h = box.clientHeight, nz = Math.max(4, Math.min(18, z)), a = M.mondo(v.lat, v.lon, v.z), g = M.daMondo(a.x - w / 2 + x, a.y - h / 2 + y, v.z), k = M.mondo(g.lat, g.lon, nz), c = M.daMondo(k.x - (x - w / 2), k.y - (y - h / 2), nz); v = { lat: c.lat, lon: c.lon, z: nz }; ridisegna(); };
    const dita = new Map(); let g = null, mosso = false;
    const loc = e => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const riparti = () => { const a = [...dita.values()]; g = !a.length ? null : a.length === 1 ? { p: a[0], v: { ...v } } : { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, z: v.z }; };
    box.addEventListener("pointerdown", e => { if (!v) return; if (!dita.size) mosso = false; dita.set(e.pointerId, loc(e)); riparti(); });
    box.addEventListener("pointermove", e => {
      if (!g || !dita.has(e.pointerId)) return; const p = loc(e); dita.set(e.pointerId, p); const a = [...dita.values()];
      if (g.d && a.length >= 2) { mosso = true; zooma(g.z + Math.log2((Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1) / g.d), (a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2); }
      else if (g.p) { const dx = p.x - g.p.x, dy = p.y - g.p.y; if (!mosso && Math.hypot(dx, dy) < 7) return; if (!mosso) try { box.setPointerCapture(e.pointerId); } catch {} mosso = true; const k = M.mondo(g.v.lat, g.v.lon, g.v.z), c = M.daMondo(k.x - dx, k.y - dy, g.v.z); v = { lat: c.lat, lon: c.lon, z: g.v.z }; ridisegna(); }
    });
    const fine = e => { dita.delete(e.pointerId); riparti(); };
    box.addEventListener("pointerup", fine); box.addEventListener("pointercancel", fine);
    el.addEventListener("click", e => {
      let x;
      if ((x = e.target.closest("[data-lm-pin]"))) { if (mosso) return; const p = punti(tappa).find(q => q.id === x.dataset.lmPin); if (!p) return; sel = p.id; ridisegna(); scheda(p, io, q => { const i = el.querySelector("[data-az=indietro]"); if (i) i.click(); setTimeout(() => (q.tipo === "luogo" ? opz.luogo : opz.posto)(q.id), 450); }); }
      else if ((x = e.target.closest("[data-lm-gr]"))) { if (mosso) return; const ids = x.dataset.lmGr.split(","), mem = punti(tappa).filter(q => ids.includes(q.id)), r = MP().adatta(mem, box.clientWidth, box.clientHeight); v = { lat: r.c.lat, lon: r.c.lon, z: Math.min(18, Math.max(r.z, v.z + 1)) }; ridisegna(); }
      else if ((x = e.target.closest("[data-lm-z]"))) zooma(v.z + Number(x.dataset.lmZ), box.clientWidth / 2, box.clientHeight / 2);
      else if (e.target.closest("[data-lm-io]")) { if (io) { v = { lat: io.lat, lon: io.lon, z: Math.max(v.z, 15) }; ridisegna(); } else { segui = true; avviso(navigator.geolocation ? "Cerco la tua posizione…" : "Questo telefono non dà la posizione."); } }
      else if ((x = e.target.closest("[data-lm-citta]"))) { citta = cittaScelta[tappa] = x.dataset.lmCitta; sel = null; v = null; el.querySelectorAll("[data-lm-citta]").forEach(b => b.setAttribute("aria-pressed", String(b === x))); ridisegna(); }
    });
  });
}
/* le anteprime dentro la pagina: ferme, si toccano per aprire la mappa grande */
function monta(r, opz) {
  r.querySelectorAll("[data-lm]").forEach(b => {
    const tappa = b.dataset.lm, box = b.querySelector(".lm-box");
    const fai = () => { if (!box.clientWidth) return; const cs = DI_TAPPA[tappa] || []; disegna(box, tappa, vistaPer(tappa, cittaScelta[tappa] || cs[0], box.clientWidth, box.clientHeight), null, null); };
    fai(); if (root.ResizeObserver) new ResizeObserver(fai).observe(box);
    b.addEventListener("click", () => apriPieno(tappa, opz));
  });
}
root.LuoghiMappa = { punti, htmlBlocco, monta, apriPieno };
})(window);
