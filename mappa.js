/* mappa.js · v155: la piantina intorno a un monumento (strade, edifici, acqua, verde, punti di vista) con il Sole, le ombre vere sul terreno e i lati in luce.
   Due usi dello stesso dato: (1) una mappa dall'alto in SVG; (2) il «terreno» colorato su cui poggia il modello 3D (un raster che il motore di modello3d.js campiona).
   I dati arrivano da OpenStreetMap tramite una ricerca (file mappe-dati.js, offline). Qui niente rete e niente dati inventati: un edificio senza altezza non ha ombra, e lo dichiariamo.
   Convenzioni: coordinate [lat, lon]; nel disegno metri [Est, Nord] dal centro del modello; azimut in gradi dal Nord, orario. */
(function (root) {
"use strict";
const RAD = Math.PI / 180, num = x => typeof x === "number" && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mLon = lat => 111320 * Math.cos(lat * RAD), M_LAT = 110574;
const coordOk = p => Array.isArray(p) && p.length === 2 && num(p[0]) && num(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
const loc = (p, c) => [(p[1] - c[1]) * mLon(c[0]), (p[0] - c[0]) * M_LAT];
const azDa = (x, y) => (Math.atan2(x, y) / RAD + 360) % 360;
const PUNTI = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"], punto = az => PUNTI[Math.round(((az % 360) + 360) % 360 / 22.5) % 16];
const TIPI = { viale: { w: 8, px: 4.6 }, strada: { w: 7, px: 4 }, vicolo: { w: 3, px: 2.4 }, sentiero: { w: 2, px: 1.5 }, ponte: { w: 6, px: 4.2 } }, ACCESSI = ["libero", "con biglietto", "a pagamento", "non so"];
const COL = { terra: "#E8E1D0", verde: "#BFD0A0", acqua: "#A8C4D8", edificio: "#CBC3B0", edificioBordo: "#A8A08C", stradaBordo: "#B9B2A0", strada: "#FFFFFF", corpo: "#F4EEDF", base: "#DDD3BC", stima: "#CFE0F2", luce: "#FF7A00", ombraLato: "#6B6760", ombra: "#1B1B1B" };
const area2 = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
const ccw = P => area2(P) >= 0 ? P : P.slice().reverse();
const segCross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const autoInt = P => { const n = P.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segCross(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return true; } return false; };
const f0 = n => String(Math.round(n));
/* ---------- controllo e pulizia dei dati (non si fida di nulla: scarta e dice cosa) ---------- */
function pulisciMappa(m) {
  const av = [], er = [], id = m && m.id || "?";
  if (!m || !m.id) return { er: ["mappa senza id"], av, mappa: null }; if (!coordOk(m.centro)) return { er: [id + ": centro non valido"], av, mappa: null };
  const R = m.raggio_m; if (!num(R) || R < 100 || R > 1000) return { er: [id + ": raggio_m non valido (" + R + ")"], av, mappa: null }; if (R < 150 || R > 700) av.push(id + ": raggio " + R + " m fuori dall'intervallo chiesto (150-700)");
  const C = m.centro, lim = R * 1.3, nome = x => x && x.nome ? " «" + x.nome + "»" : "";
  const strade = [], edifici = [], acqua = [], verde = [], pv = [];
  (Array.isArray(m.strade) ? m.strade : []).forEach((s, i) => { const P = Array.isArray(s && s.punti) ? s.punti.filter(coordOk) : []; if (!P.length || P.length !== s.punti.length) av.push(id + " · strada " + (i + 1) + nome(s) + ": punti non validi" + (P.length >= 2 ? " (tolti)" : "")); if (P.length < 2) { if (P.length && P.length === s.punti.length) av.push(id + " · strada " + (i + 1) + nome(s) + ": meno di 2 punti (scartata)"); return; } if (P.every(p => Math.hypot(...loc(p, C)) > R * 1.5)) { av.push(id + " · strada " + (i + 1) + nome(s) + ": tutta fuori dall'area"); return; } strade.push({ tipo: TIPI[s.tipo] ? s.tipo : "strada", nome: s.nome || null, punti: P }); });
  const poly = (lista, dove, dest, conAltezza) => (Array.isArray(lista) ? lista : []).forEach((e, i) => {
    let V = Array.isArray(e && e.vertici) ? e.vertici.filter(coordOk) : []; const et = id + " · " + dove + " " + (i + 1) + nome(e);
    if (!V.length || V.length !== e.vertici.length) { av.push(et + ": vertici non validi"); if (V.length < 3) return; }
    if (V.length > 3 && V[0][0] === V[V.length - 1][0] && V[0][1] === V[V.length - 1][1]) V = V.slice(0, -1); if (V.length < 3) { av.push(et + ": meno di 3 vertici"); return; }
    const P = V.map(p => loc(p, C)); if (Math.abs(area2(P)) / 2 < 1) { av.push(et + ": area quasi nulla"); return; } if (autoInt(P)) { av.push(et + ": poligono con auto-intersezioni (scartato)"); return; }
    const b = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]); if (Math.hypot(b[0], b[1]) > lim) { av.push(et + ": fuori dall'area"); return; }
    const o = { nome: e.nome || null, vertici: V }; if (conAltezza) { const h = e.height; o.height = num(h) && h > 0 && h < 400 ? h : null; if (num(h) && !(h > 0 && h < 400)) av.push(et + ": altezza " + h + " non plausibile (ignorata)"); const bl = e.building_levels; o.building_levels = num(bl) && bl > 0 && bl < 200 ? bl : null; if (e.principale === true) { if (Math.hypot(b[0], b[1]) > 150) av.push(et + ": segnato come principale ma a " + f0(Math.hypot(b[0], b[1])) + " m dal centro"); o.principale = true; } } dest.push(o);
  });
  poly(m.edifici, "edificio", edifici, true); poly(m.acqua, "acqua", acqua, false); poly(m.verde, "verde", verde, false);
  (Array.isArray(m.punti_di_vista) ? m.punti_di_vista : []).forEach((p, i) => {
    const et = id + " · punto di vista " + (i + 1) + nome(p); if (!p || !p.nome || !coordOk(p.punto)) { av.push(et + ": nome o coordinate non validi (scartato)"); return; }
    const L = loc(p.punto, C), d = Math.hypot(L[0], L[1]); if (d > R * 1.1) { av.push(et + ": a " + f0(d) + " m, fuori dal raggio " + R + " m (scartato)"); return; }
    if (num(p.distanza_m) && Math.abs(p.distanza_m - d) > Math.max(25, d * 0.15)) av.push(et + ": distanza dichiarata " + p.distanza_m + " m, calcolata " + f0(d) + " m");
    const az = (azDa(L[0], L[1]) + 180) % 360; if (num(p.azimut_verso_monumento) && Math.min(Math.abs(p.azimut_verso_monumento - az), 360 - Math.abs(p.azimut_verso_monumento - az)) > 25) av.push(et + ": azimut dichiarato " + p.azimut_verso_monumento + "°, calcolato " + f0(az) + "°");
    pv.push({ nome: String(p.nome), punto: p.punto, cosa_si_vede: p.cosa_si_vede || null, accesso: ACCESSI.includes(p.accesso) ? p.accesso : "non so", luce: p.luce || null, fonte: p.fonte || null, note: p.note || null });
  });
  if (!(strade.length + edifici.length + acqua.length + verde.length)) er.push(id + ": nessun elemento disegnabile");
  if (strade.length + edifici.length > 400) av.push(id + ": " + (strade.length + edifici.length) + " strade+edifici: il file e' pesante");
  return { er, av, mappa: er.length ? null : { id: m.id, centro: C, raggio_m: R, strade, edifici, acqua, verde, punti_di_vista: pv, perche_raggio: m.perche_raggio || null, affidabilita: m.affidabilita || null, avvertenze: Array.isArray(m.avvertenze_app) ? m.avvertenze_app.filter(x => typeof x === "string" && x).map(x => x.slice(0, 220)).slice(0, 4) : [] } };
}
function valida(j) {
  const er = [], av = []; if (!j || !Array.isArray(j.mappe)) return { ok: false, errori: ["manca l'elenco «mappe»"], avvisi: av, mappe: 0 }; const visti = new Set(); let n = 0;
  for (const m of j.mappe) { if (m && m.id) { if (visti.has(m.id)) er.push(m.id + ": id doppio"); visti.add(m.id); } const r = pulisciMappa(m); er.push(...r.er); av.push(...r.av); if (r.mappa) n++; }
  return { ok: !er.length, errori: er, avvisi: av, mappe: n };
}
function indice(j) { const out = {}; if (!j || !Array.isArray(j.mappe)) return out; for (const m of j.mappe) { const r = pulisciMappa(m); if (r.mappa && !out[r.mappa.id]) out[r.mappa.id] = r.mappa; } return out; }
/* ---------- proiezione: lat/lon -> metri dal centro del MODELLO (cosi' corpi, ombre e strade coincidono) ---------- */
const _cache = new WeakMap();
function prepara(mappa, origine) {
  if (!mappa || !coordOk(mappa.centro)) return null; const O = coordOk(origine) ? origine : mappa.centro, chiave = O[0] + "," + O[1]; const c = _cache.get(mappa); if (c && c.k === chiave) return c.v;
  const A = x => Array.isArray(x) ? x : [], P = p => loc(p, O), pol = e => ({ nome: e.nome, pts: ccw(e.vertici.map(P)), height: e.height === undefined ? null : e.height, principale: e.principale === true, building_levels: e.building_levels === undefined ? null : e.building_levels });
  const v = { id: mappa.id, R: mappa.raggio_m, origine: O, strade: A(mappa.strade).map(s => ({ tipo: s.tipo, nome: s.nome, pts: s.punti.map(P) })), edifici: A(mappa.edifici).map(pol), acqua: A(mappa.acqua).map(pol), verde: A(mappa.verde).map(pol),
    pv: A(mappa.punti_di_vista).map(p => { const L = P(p.punto), d = Math.hypot(L[0], L[1]); return Object.assign({}, p, { x: L[0], y: L[1], dist: d, daAz: azDa(L[0], L[1]), guardaVerso: (azDa(L[0], L[1]) + 180) % 360 }); }), perche_raggio: mappa.perche_raggio, affidabilita: mappa.affidabilita, avvertenze: A(mappa.avvertenze) };
  _cache.set(mappa, { k: chiave, v }); return v;
}
function gpsLocale(mp, g) { if (!mp || !g || !num(g.lat) || !num(g.lon)) return null; const L = loc([g.lat, g.lon], mp.origine), d = Math.hypot(L[0], L[1]); return { x: L[0], y: L[1], dist: d, acc: num(g.acc) ? g.acc : null, dentro: d <= mp.R * 1.05 }; }
/* ---------- ombre e lati in luce (geometria vera: lunghezza = altezza / tan(altezza del Sole)) ---------- */
const hull = P => { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } up.pop(); lo.pop(); return lo.concat(up); };
const spostamento = (sole, z) => { const k = 1 / Math.tan(sole.alt * RAD); return [-Math.sin(sole.az * RAD) * z * k, -Math.cos(sole.az * RAD) * z * k]; };
function ombraForma(c, sole) {   // i poligoni (in metri) che formano l'ombra a terra di un corpo
  if (!sole || !(sole.alt > 2) || !c) return []; const d = z => spostamento(sole, z), tr = (P, z) => { const o = d(z); return P.map(p => [p[0] + o[0], p[1] + o[1]]); }, out = [];
  if ((c.forma === "prisma" || c.forma === "cilindro") && c.base) { const B = c.base, n = B.length, d0 = d(c.z0), d1 = d(c.z1); for (let i = 0; i < n; i++) { const a = B[i], b = B[(i + 1) % n]; out.push([[a[0] + d0[0], a[1] + d0[1]], [b[0] + d0[0], b[1] + d0[1]], [b[0] + d1[0], b[1] + d1[1]], [a[0] + d1[0], a[1] + d1[1]]]); } out.push(tr(B, c.z0), tr(B, c.z1)); return out; }
  const ctr = c.centro, r = c.raggio; if (!ctr || !(r > 0)) return []; const sez = [], h = c.z1 - c.z0;
  if (c.forma === "cupola") { if (c.profilo) for (const p of c.profilo) sez.push([c.z0 + p[0], p[1]]); else for (let a = 0; a <= 10; a++) { const th = a / 10 * Math.PI / 2; sez.push([c.z0 + h * Math.sin(th), r * Math.cos(th)]); } } else if (c.forma === "cono") sez.push([c.z0, r], [c.z1, 0.01]); else return [];
  const cerchio = (z, rr) => { const o = d(z), P = []; for (let i = 0; i < 20; i++) { const t = i / 20 * 2 * Math.PI; P.push([ctr[0] + o[0] + rr * Math.cos(t), ctr[1] + o[1] + rr * Math.sin(t)]); } return P; };
  for (let i = 0; i < sez.length - 1; i++) out.push(hull(cerchio(sez[i][0], sez[i][1]).concat(cerchio(sez[i + 1][0], sez[i + 1][1])))); return out;
}
function latiInLuce(c, sole) {   // per ogni lato di un prisma (base antioraria): true se guarda il Sole
  if (!c || c.forma !== "prisma" || !c.base) return null; const n = c.base.length, su = sole && sole.alt > 2, sx = su ? Math.sin(sole.az * RAD) : 0, sy = su ? Math.cos(sole.az * RAD) : 0, out = [];
  for (let i = 0; i < n; i++) { const a = c.base[i], b = c.base[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; out.push(su && (dy / l * sx - dx / l * sy) > 0.05); } return out;
}
function altezzaMassima(corpi) { let z = 0; for (const c of corpi || []) z = Math.max(z, c.z1 || 0); return z; }
/* ---------- raggio visibile per i tre livelli di zoom ---------- */
function raggiVista(mp, corpi) {
  let e = 0; for (const b of mp.edifici || []) if (b.principale) for (const p of b.pts) e = Math.max(e, Math.hypot(p[0], p[1]));   // v158: anche il contorno «principale» (luoghi senza modello 3D)
   for (const c of corpi || []) { for (const p of c.base || []) e = Math.max(e, Math.hypot(p[0], p[1])); if (c.centro) e = Math.max(e, Math.hypot(c.centro[0], c.centro[1]) + (c.raggio || 0)); }
  const mon = clamp(Math.max(60, e * 1.12), 40, mp.R), zona = clamp(Math.max(mon * 1.8, 220), mon * 1.2, mp.R), area = Math.max(mp.R, zona); return { mon, zona, area, monumento: e };
}
/* ---------- la mappa in SVG ----------
   v156: il disegno copre SEMPRE tutta l'area (raggio_m) e sta dentro la cornice con zoom del Diario (mappa-zoom.js): lo zoom e' una trasformazione CSS.
   Per questo spessori e testi sono in «px dello schermo»: calc(Npx * var(--u) / var(--z)), dove --u = metri per px a zoom 1 e --z lo mette lo zoom; i segnaposto stanno in un gruppo «dcd» che si rimpicciolisce di 1/z. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const P2 = p => (Math.round(p[0] * 10) / 10) + "," + (Math.round(-p[1] * 10) / 10), path = (P, chiuso) => "M" + P.map(P2).join("L") + (chiuso ? "Z" : "");
const COL_FACCIA = { frontale: "#FF7A00", trequarti: "#F2B35C", radente: "#F6DDAA", ombra: "#6B6760", basso: "#CFC9BA", buio: "#1B1B1B" };
function svg(mp, corpi, sole, opz) {
  opz = opz || {}; const R = mp.R, W = 2 * R, U = W / 340, su = sole && sole.alt > 2, v = n => (n * U).toFixed(2);
  const lw = n => `calc(${n}px * var(--u, 1) / var(--z, 1))`, st = (n, extra) => `style="stroke-width:${lw(n)}${extra ? ";" + extra : ""}"`; let g = "";
  if (opz.sfondo !== false) g += `<rect x="${-R}" y="${-R}" width="${W}" height="${W}" fill="${COL.terra}"/>`;
  g += `<g>${mp.verde.map(e => `<path d="${path(e.pts, 1)}" fill="${COL.verde}"/>`).join("")}${mp.acqua.map(e => `<path d="${path(e.pts, 1)}" fill="${COL.acqua}"/>`).join("")}</g>`;
  g += `<g>${mp.edifici.map(e => `<path d="${path(e.pts, 1)}" fill="${COL.edificio}" stroke="${COL.edificioBordo}" ${st(.8)}/>`).join("")}</g>`;
  const strade = mp.strade.map(s => ({ s, t: TIPI[s.tipo] || TIPI.strada })); g += `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${strade.map(({ s, t }) => `<path d="${path(s.pts)}" stroke="${COL.stradaBordo}" ${st(t.px + 1.6)}/>`).join("")}${strade.map(({ s, t }) => `<path d="${path(s.pts)}" stroke="${COL.strada}" ${st(t.px)}/>`).join("")}</g>`;
  g += `<g>${mp.edifici.filter(e => e.principale).map(e => `<path d="${path(e.pts, 1)}" fill="${COL.corpo}" stroke="#121212" ${st(1.8)} stroke-linejoin="round"/>`).join("")}</g>`;   // v158: il monumento (se OSM ha il suo contorno) sta sopra le strade
  const nom = strade.filter(({ s }) => s.nome).map(({ s }) => { let L = 0; for (let i = 1; i < s.pts.length; i++) L += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]); return { s, L }; }).sort((a, b) => b.L - a.L).filter((x, i, a) => a.findIndex(y => y.s.nome === x.s.nome) === i).slice(0, 6);   // v176: ogni nome una volta
  g += nom.map(({ s }) => { const m = s.pts[Math.floor(s.pts.length / 2)]; return Math.abs(m[0]) < R * .92 && Math.abs(m[1]) < R * .92 ? `<text x="${m[0].toFixed(1)}" y="${(-m[1]).toFixed(1)}" text-anchor="middle" class="sim-mt">${esc(s.nome)}</text>` : ""; }).join("");
  let sh = ""; if (su) { for (const e of mp.edifici) if (e.height) for (const q of ombraForma({ forma: "prisma", base: e.pts, z0: 0, z1: e.height }, sole)) sh += `<path d="${path(q, 1)}"/>`; for (const c of corpi || []) for (const q of ombraForma(c, sole)) sh += `<path d="${path(q, 1)}"/>`; }
  if (sh) g += `<g fill="${COL.ombra}" opacity=".36">${sh}</g>`;
  const ord = (corpi || []).slice().sort((a, b) => a.z1 - b.z1); let cg = "", lg = "";
  for (const c of ord) { const fill = c.stimato ? COL.stima : (c.z0 === 0 ? COL.base : COL.corpo);
    if (c.base) cg += `<path d="${path(c.base, 1)}" fill="${fill}" stroke="${COL.edificioBordo}" ${st(.8)}/>`; else if (c.centro && c.raggio) cg += `<circle cx="${c.centro[0].toFixed(1)}" cy="${(-c.centro[1]).toFixed(1)}" r="${c.raggio.toFixed(1)}" fill="${fill}" stroke="${COL.edificioBordo}" ${st(.8)}/>`;
    const L = latiInLuce(c, sole); if (L) for (let i = 0; i < L.length; i++) { const a = c.base[i], b = c.base[(i + 1) % c.base.length]; lg += `<path d="M${P2(a)}L${P2(b)}" stroke="${L[i] ? COL.luce : COL.ombraLato}" ${st(L[i] ? 3 : 1.6)} stroke-linecap="round" fill="none"/>`; } }
  g += cg + lg;
  if (Array.isArray(opz.facce) && opz.facce.length) {   // luoghi senza corpi: una barretta per ogni faccia, con il colore della luce (come la pianta di prima)
    const d0 = Math.max(18, R * .09, (opz.raggioFacce || 0) * 1.12 + 6), L0 = Math.max(24, R * .12);
    for (const f of opz.facce) { const a = f.az * RAD, cx = Math.sin(a) * d0, cy = Math.cos(a) * d0, tx = Math.cos(a) * L0 / 2, ty = -Math.sin(a) * L0 / 2, d = `M${(cx + tx).toFixed(1)},${(-(cy + ty)).toFixed(1)}L${(cx - tx).toFixed(1)},${(-(cy - ty)).toFixed(1)}`;
      g += `<path d="${d}" stroke="#fff" ${st(7)} stroke-linecap="round" fill="none"/><path d="${d}" stroke="${COL_FACCIA[f.stato] || "#999"}" ${st(4.5)} stroke-linecap="round" fill="none"/>`; }
    g += `<g class="dcd"><circle cx="0" cy="0" r="${v(4)}" fill="#121212" stroke="#fff" stroke-width="${v(1.5)}"/></g>`;
  }
  const gs = opz.gps && gpsLocale(mp, opz.gps); if (gs && gs.dentro) { if (gs.acc) g += `<circle cx="${gs.x.toFixed(1)}" cy="${(-gs.y).toFixed(1)}" r="${Math.min(gs.acc, R * .5).toFixed(1)}" fill="#2B7BFF" opacity=".14"/>`; g += `<g class="dcd"><circle cx="${gs.x.toFixed(1)}" cy="${(-gs.y).toFixed(1)}" r="${v(6)}" fill="#2B7BFF" stroke="#fff" stroke-width="${v(2)}"/></g>`; }
  mp.pv.forEach((p, i) => { const fuori = Math.abs(p.x) > R * .93 || Math.abs(p.y) > R * .93, sel = opz.pv === i; let x = p.x, y = p.y; if (fuori) { const s = R * .9 / Math.max(Math.abs(p.x), Math.abs(p.y)); x *= s; y *= s; }
    g += `<g data-sim-pv="${i}" role="button" tabindex="0" aria-label="${esc("Punto di vista " + (i + 1) + ": " + p.nome + ", a " + f0(p.dist) + " m")}" style="cursor:pointer"><g class="dcd"><circle cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r="${v(16)}" fill="transparent"/><circle cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r="${v(10)}" fill="${sel ? "#FF7A00" : "#121212"}" ${fuori ? 'opacity=".55"' : ""} stroke="#fff" stroke-width="${v(1.6)}"/><text x="${x.toFixed(1)}" y="${(-y + 3.8 * U).toFixed(1)}" font-size="${v(11)}" text-anchor="middle" fill="${sel ? "#121212" : "#fff"}" class="sim-mn">${i + 1}</text></g></g>`; });
  if (sole && sole.alt > -0.833) { const x = Math.sin(sole.az * RAD) * R * .86, y = Math.cos(sole.az * RAD) * R * .86; g += `<path d="M0,0L${x.toFixed(1)},${(-y).toFixed(1)}" stroke="#FF7A00" ${st(1.2, `stroke-dasharray:${lw(4)} ${lw(4)}`)} opacity=".6" fill="none"/><g class="dcd"><circle cx="${x.toFixed(1)}" cy="${(-y).toFixed(1)}" r="${v(12)}" fill="#FFB020" stroke="#FF7A00" stroke-width="${v(2.5)}"/><text x="${x.toFixed(1)}" y="${(-y + 3.6 * U).toFixed(1)}" font-size="${v(10)}" text-anchor="middle" fill="#121212" class="sim-mn">${Math.max(0, Math.round(sole.alt))}°</text></g>`; }
  const al = "Mappa dall'alto con nord in alto: " + (sole && sole.alt > 2 ? "il Sole è a " + punto(sole.az) + ", " + Math.round(sole.alt) + "° sopra l'orizzonte, le ombre vanno verso " + punto((sole.az + 180) % 360) : sole && sole.alt > -0.833 ? "il Sole è quasi all'orizzonte" : "il Sole è sotto l'orizzonte") + (mp.pv.length ? "; " + mp.pv.length + " punti di vista numerati" : "");
  return `<svg class="sim-map-svg" viewBox="${-R} ${-R} ${W} ${W}" style="--u:${U.toFixed(4)}" role="img" aria-label="${esc(al)}">${g}</svg>`;
}
/* la barra della scala per lo zoom di adesso: R = raggio (m), w = larghezza della cornice (px), z = zoom */
function scala(R, w, z) {
  if (!(R > 0) || !(w > 0) || !(z > 0)) return null; const mpp = 2 * R / (w * z), vol = 70 * mpp, nice = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const m = nice.reduce((b, x) => Math.abs(Math.log(x / vol)) < Math.abs(Math.log(b / vol)) ? x : b, nice[0]); return { m, px: m / mpp, testo: m >= 1000 ? (m / 1000) + " km" : m + " m" };
}
/* ---------- il terreno per il 3D: un raster (N x N, RGB) dei colori della mappa, centrato sul modello ---------- */
function terreno(mp, opz) {
  opz = opz || {}; const N = opz.N || 384, R = Math.min(mp.R, opz.R || 300), data = new Uint8Array(N * N * 3), hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const base = hex("#D6CEB9"); for (let i = 0; i < N * N; i++) { data[i * 3] = base[0]; data[i * 3 + 1] = base[1]; data[i * 3 + 2] = base[2]; }
  const px = p => [(p[0] + R) / (2 * R) * N, (R - p[1]) / (2 * R) * N];
  function riempi(pts, col) {
    const Q = pts.map(px), c = hex(col); let y0 = Infinity, y1 = -Infinity; for (const q of Q) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(N - 1, Math.ceil(y1));
    for (let y = y0; y <= y1; y++) { const yc = y + .5, xs = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((u, v) => u - v);
      for (let i = 0; i + 1 < xs.length; i += 2) { const xa = Math.max(0, Math.ceil(xs[i] - .5)), xb = Math.min(N - 1, Math.floor(xs[i + 1] - .5)); for (let x = xa; x <= xb; x++) { const o = (y * N + x) * 3; data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; } } }
  }
  for (const e of mp.verde) riempi(e.pts, "#BFD0A0"); for (const e of mp.acqua) riempi(e.pts, "#A8C4D8"); for (const e of mp.edifici) riempi(e.pts, "#BDB4A0");
  for (const s of mp.strade) { const w = (TIPI[s.tipo] || TIPI.strada).w / 2; for (let i = 0; i + 1 < s.pts.length; i++) { const a = s.pts[i], b = s.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) continue; const nx = -dy / l * w, ny = dx / l * w; riempi([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], "#F3F0E6"); } for (const p of s.pts) { const o = []; for (let i = 0; i < 8; i++) { const t = i / 8 * 2 * Math.PI; o.push([p[0] + w * Math.cos(t), p[1] + w * Math.sin(t)]); } riempi(o, "#F3F0E6"); } }
  return { N, R, data };
}
/* ---------- v156: le tessere di OpenStreetMap sotto la mappa (solo con internet) ----------
   Proiezione «Web Mercator»: a latitudine lat un metro sul terreno sono 1/cos(lat) metri sulla carta. Le tessere sono quadrate (lato = 2*pi*6378137*cos(lat)/2^z sul terreno).
   Il risultato sta nello stesso riferimento della mappa (metri Est/Nord dal centro): e = bordo ovest, n = bordo nord della tessera. */
const ER = 6378137;
function tessere(centro, R, opz) {
  if (!coordOk(centro) || !(R > 0) || Math.abs(centro[0]) > 80) return null;
  opz = opz || {}; const maxLato = opz.maxLato || 5, zmax = opz.zmax || 18, zmin = opz.zmin || 3, k = Math.cos(centro[0] * RAD);
  let z = zmax; for (; z > zmin; z--) { const tm = 2 * Math.PI * ER * k / Math.pow(2, z); if (2 * R / tm + 1 <= maxLato) break; }
  const n = Math.pow(2, z), tm = 2 * Math.PI * ER * k / n, lat = centro[0] * RAD;
  const cx = (centro[1] + 180) / 360 * n, cy = (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2 * n, semi = R / tm;
  const out = []; for (let y = Math.floor(cy - semi); y <= Math.floor(cy + semi); y++) for (let x = Math.floor(cx - semi); x <= Math.floor(cx + semi); x++) {
    if (y < 0 || y >= n) continue; const xx = ((x % n) + n) % n; out.push({ z, x: xx, y, url: "https://tile.openstreetmap.org/" + z + "/" + xx + "/" + y + ".png", e: (x - cx) * tm, n: (cy - y) * tm, w: tm });
  }
  return { z, lato: tm, tessere: out, attribuzione: "© OpenStreetMap" };
}
/* una «mappa» vuota centrata su un luogo: il raggio dipende da quanto e' preciso il punto (alta: il luogo; zona: un quartiere) */
function generica(coord, precisione) {
  if (!coordOk(coord)) return null; const R = precisione === "zona" ? 1200 : precisione === "media" ? 450 : 300;
  return { id: "", R, origine: coord, strade: [], edifici: [], acqua: [], verde: [], pv: [], generica: true };
}
const API = { tessere, generica, valida, indice, pulisciMappa, prepara, gpsLocale, ombraForma, latiInLuce, altezzaMassima, raggiVista, svg, scala, terreno, spostamento, punto, azDa, TIPI, ACCESSI, loc };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Mappa = API;
})(typeof window !== "undefined" ? window : globalThis);
