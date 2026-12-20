/* mappa-libera.js · v157: «Mappa» nella pagina Foto = una mappa di OpenStreetMap su cui si vede la luce di QUALSIASI punto (non solo dei luoghi del viaggio).
   Si sposta e si ingrandisce come le mappe di tutti i giorni; si tocca per mettere un punto; per quel punto e quel momento mostra il Sole (direzione e altezza), alba e tramonto, ora d'oro e ora blu,
   la direzione dell'ombra, la Luna e, se segni un secondo punto («guardo verso»), se hai il Sole davanti, dietro o di lato.
   Parte LOGICA (si prova in Node, nessun DOM) e parte che collega gli eventi. Il Sole e la luce si calcolano qui, senza rete (astro.js): senza internet manca solo lo sfondo della mappa e la ricerca.
   Rete: le tessere (tile.openstreetmap.org) e, solo se premi «Cerca», il testo che scrivi (nominatim.openstreetmap.org). Niente altro lascia il telefono.
   Convenzioni: coordinate {lat, lon}; azimut in gradi dal Nord, in senso orario; minuti dalla mezzanotte locale del punto; pixel di mondo alla Web Mercator (tessere da 256 px). */
(function (root) {
"use strict";
const RAD = Math.PI / 180, TILE = 256, ZMIN = 3, ZMAX = 18, LATMAX = 85.0511287798, PASSO = 5;
const num = x => typeof x === "number" && Number.isFinite(x), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const A = root.Astro || (typeof require !== "undefined" ? require("./astro.js") : null);
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const motore = () => { try { return root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null); } catch { return null; } };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const TILE_URL = "https://tile.openstreetmap.org/", RICERCA_URL = "https://nominatim.openstreetmap.org/search";
const coordOk = (lat, lon) => num(lat) && num(lon) && Math.abs(lat) <= LATMAX && Math.abs(lon) <= 180;
const f1 = n => String(Math.round(n * 10) / 10).replace(".", ",");
const fm = m => A.fmt(m);

/* ---------- proiezione: Web Mercator, tessere da 256 px. A uno zoom z il mondo e' largo 256 * 2^z pixel ---------- */
const larg = z => TILE * Math.pow(2, z);
const mondo = (lat, lon, z) => { const s = larg(z), sn = Math.sin(clamp(lat, -LATMAX, LATMAX) * RAD); return { x: (lon + 180) / 360 * s, y: (0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * s }; };
const daMondo = (x, y, z) => { const s = larg(z), n = Math.PI - 2 * Math.PI * clamp(y, 0, s) / s; return { lat: Math.atan(Math.sinh(n)) / RAD, lon: (((x / s * 360 - 180) + 180) % 360 + 360) % 360 - 180 }; };
const geoSotto = (c, z, p, w, h) => { const k = mondo(c.lat, c.lon, z); return daMondo(k.x - w / 2 + p.x, k.y - h / 2 + p.y, z); };   // il punto geografico sotto il pixel p della cornice
const centroTenendo = (G, z2, dst, w, h) => { const k = mondo(G.lat, G.lon, z2); return daMondo(k.x - (dst.x - w / 2), k.y - (dst.y - h / 2), z2); };   // il centro che, a zoom z2, porta G sul pixel dst
const centroDopoPan = (c, z, dx, dy) => { const k = mondo(c.lat, c.lon, z); return daMondo(k.x - dx, k.y - dy, z); };
/* le tessere che servono a coprire la cornice w x h (+ m tessere di margine, perche' mentre trascini non resti senza sfondo); left/top sono in pixel nella cornice */
function tessere(c, w, h, z, m) {
  if (!c || !coordOk(c.lat, c.lon) || !(w > 0) || !(h > 0) || !(z >= ZMIN && z <= ZMAX)) return [];
  m = m === undefined ? 1 : m; const k = mondo(c.lat, c.lon, z), l0 = k.x - w / 2, t0 = k.y - h / 2, n = Math.pow(2, z), out = [];
  const x0 = Math.floor(l0 / TILE) - m, x1 = Math.floor((l0 + w) / TILE) + m, y0 = Math.max(0, Math.floor(t0 / TILE) - m), y1 = Math.min(n - 1, Math.floor((t0 + h) / TILE) + m);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const xw = ((tx % n) + n) % n; out.push({ z, x: xw, y: ty, key: z + "/" + tx + "/" + ty, url: TILE_URL + z + "/" + xw + "/" + ty + ".png", left: tx * TILE - l0, top: ty * TILE - t0 }); if (out.length > 64) return out; }
  return out;
}
const metriPerPixel = (lat, z) => 156543.03392 * Math.cos(clamp(lat, -LATMAX, LATMAX) * RAD) / Math.pow(2, z);
const NICE = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
function scalaMetri(lat, z, px) {   // la barra della scala: lunghezza «tonda» in metri e in pixel, alla latitudine e allo zoom di adesso
  const mpp = metriPerPixel(lat, z), vol = (px || 80) * mpp, m = NICE.reduce((b, x) => Math.abs(Math.log(x / vol)) < Math.abs(Math.log(b / vol)) ? x : b, NICE[0]);
  return { m, px: m / mpp, testo: m >= 1000 ? (m / 1000) + " km" : m + " m" };
}
/* ---------- distanza e direzione tra due punti (sfera, formule di haversine) ---------- */
function distanza(a, b) { const R = 6371008.8, p1 = a.lat * RAD, p2 = b.lat * RAD, dp = p2 - p1, dl = (b.lon - a.lon) * RAD, h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
function rotta(a, b) { const p1 = a.lat * RAD, p2 = b.lat * RAD, dl = (b.lon - a.lon) * RAD, y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl); return ((Math.atan2(y, x) / RAD) + 360) % 360; }
const fmtDist = d => d < 1000 ? Math.round(d) + " m" : d < 100000 ? f1(d / 1000) + " km" : Math.round(d / 1000) + " km";
const raggio = (p, az, len) => ({ x: p.x + len * Math.sin(az * RAD), y: p.y - len * Math.cos(az * RAD) });
/* ---------- il fuso: l'India ha un solo fuso (UTC+5:30); fuori dall'India si stima dal meridiano (e lo si dice) ---------- */
function fuso(lat, lon) {
  if (lat >= 6.5 && lat <= 35.7 && lon >= 68.1 && lon <= 97.5) return { min: 330, india: true, etichetta: "ora indiana (UTC+5:30)" };
  const h = Math.round(lon / 15); return { min: h * 60, india: false, etichetta: "ora stimata dal meridiano (UTC" + (h >= 0 ? "+" : "−") + Math.abs(h) + ")" };
}
const dataLocale = (ms, min) => new Date(ms + min * 60000).toISOString().slice(0, 10);
const oraLocale = (ms, min) => Math.min(1435, Math.floor((((ms + min * 60000) % 86400000) + 86400000) % 86400000 / 60000 / PASSO) * PASSO);
const dataOk = d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && +d.slice(0, 4) >= 2000 && +d.slice(0, 4) <= 2100 && !!(A && A.momento(20, 20, d, 600, 0));
const sposta = (d, giorni) => { if (!dataOk(d)) return d; const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + giorni); return t.toISOString().slice(0, 10); };
/* ---------- la luce in un punto, in un giorno e a un'ora (minuti dalla mezzanotte locale) ---------- */
function luceAlPunto(lat, lon, data, minuti) {
  if (!coordOk(lat, lon) || !A || !Number.isFinite(minuti)) return null; const fz = fuso(lat, lon), mo = A.momento(lat, lon, data, minuti, fz.min); if (!mo) return null;
  const L = A.luce(lat, lon, data, fz.min), az = t => t === null || t === undefined ? null : (A.momento(lat, lon, data, clamp(t, 0, 1439.9), fz.min) || { sole: { az: null } }).sole.az;
  const s = mo.sole, ombra = s.alt > 2 ? { az: (s.az + 180) % 360, punto: A.puntoCardinale((s.az + 180) % 360), rapporto: 1 / Math.tan(s.alt * RAD) } : null;
  return { fuso: fz, mom: mo, sole: s, luna: mo.luna, luce: L, ombra, azAlba: L ? az(L.alba) : null, azTramonto: L ? az(L.tramonto) : null };
}
/* dove sta il Sole rispetto a chi guarda verso «guarda» (azimut): di fronte (controluce), alle spalle, di lato */
function relazioneSole(guarda, sole) {
  if (!sole || !(sole.alt > 2)) return sole && sole.alt > -0.833 ? "basso" : "buio";
  const rel = ((sole.az - guarda + 540) % 360) - 180, a = Math.abs(rel); return a <= 45 ? "contro" : a >= 135 ? "spalle" : rel > 0 ? "destra" : "sinistra";
}
const TESTO_REL = { contro: "Sole di fronte a te: controluce sul bersaglio", spalle: "Sole alle tue spalle: il bersaglio è in piena luce", destra: "Sole sulla destra: luce di lato", sinistra: "Sole sulla sinistra: luce di lato", basso: "Sole quasi all'orizzonte: luce debole", buio: "Sole sotto l'orizzonte" };
/* ---------- la ricerca di un posto (Nominatim): si invia solo il testo scritto, solo quando premi «Cerca» ---------- */
function urlRicerca(q) { q = String(q || "").replace(/\s+/g, " ").trim().slice(0, 120); return q.length < 2 ? null : RICERCA_URL + "?format=jsonv2&limit=6&accept-language=it&q=" + encodeURIComponent(q); }
const zoomDaRango = r => !Number.isFinite(r) ? 14 : r >= 26 ? 17 : r >= 22 ? 15 : r >= 16 ? 13 : r >= 12 ? 10 : 7;
function leggiRisultati(j) {   // controlla la risposta: scarta cio' che non ha coordinate valide, i doppioni, e tiene al massimo 6 voci
  if (!Array.isArray(j)) return []; const out = [], visti = new Set();
  for (const e of j) {
    if (!e || typeof e !== "object") continue; const lat = Number(e.lat), lon = Number(e.lon); if (!coordOk(lat, lon) || e.lat === "" || e.lon === "") continue;
    const k = lat.toFixed(4) + "," + lon.toFixed(4); if (visti.has(k)) continue; visti.add(k);
    const parti = String(e.display_name || e.name || "").split(",").map(x => x.trim()).filter(Boolean); if (!parti.length) continue;
    out.push({ nome: parti.slice(0, 3).join(", ").slice(0, 90), dettaglio: parti.join(", ").slice(0, 160), lat: +lat.toFixed(6), lon: +lon.toFixed(6), z: zoomDaRango(Number(e.place_rank)) }); if (out.length >= 6) break;
  }
  return out;
}
/* ---------- il disegno sopra la mappa (SVG in pixel della cornice): raggi di alba e tramonto, Sole adesso, ombra, bersaglio ---------- */
function svgOverlay(S, w, h) {
  const z = S.z, k = mondo(S.c.lat, S.c.lon, z), px = p => { const q = mondo(p.lat, p.lon, z); return { x: q.x - k.x + w / 2, y: q.y - k.y + h / 2 }; }, f = n => Math.round(n * 10) / 10, P = px(S.P), big = Math.hypot(w, h) * 1.5, I = S.info; let g = "";
  const linea = (a, b, col, sw, extra) => `<path d="M${f(a.x)},${f(a.y)}L${f(b.x)},${f(b.y)}" stroke="${col}" stroke-width="${sw}" fill="none" ${extra || ""}/>`, testo = (p, t) => `<text x="${f(p.x)}" y="${f(p.y + 4)}" text-anchor="middle" class="mp-ot">${esc(t)}</text>`;
  if (I) {
    if (num(I.azAlba)) g += linea(P, raggio(P, I.azAlba, big), "#F59E0B", 2, 'stroke-dasharray="7 6" opacity=".9" class="mp-r-alba"') + testo(raggio(P, I.azAlba, 104), "Alba " + Math.round(I.azAlba) + "°");
    if (num(I.azTramonto)) g += linea(P, raggio(P, I.azTramonto, big), "#C2410C", 2, 'stroke-dasharray="7 6" opacity=".9" class="mp-r-tram"') + testo(raggio(P, I.azTramonto, 104), "Tramonto " + Math.round(I.azTramonto) + "°");
    if (I.ombra) { const e = raggio(P, I.ombra.az, 58), a1 = raggio(e, I.ombra.az + 150, 9), a2 = raggio(e, I.ombra.az - 150, 9); g += `<g class="mp-r-ombra">` + linea(P, e, "#1B1B1B", 4, 'stroke-linecap="round" opacity=".55"') + linea(e, a1, "#1B1B1B", 3, 'stroke-linecap="round" opacity=".55"') + linea(e, a2, "#1B1B1B", 3, 'stroke-linecap="round" opacity=".55"') + `</g>`; }
    if (I.sole.sopra) { const e = raggio(P, I.sole.az, 74); g += `<g class="mp-r-sole">` + linea(P, e, "#FF7A00", 3, 'opacity=".9"') + `<circle cx="${f(e.x)}" cy="${f(e.y)}" r="12" fill="#FFB020" stroke="#FF7A00" stroke-width="2.5"/><text x="${f(e.x)}" y="${f(e.y + 4)}" text-anchor="middle" class="mp-on">${Math.max(0, Math.round(I.sole.alt))}°</text></g>`; }
  }
  if (S.T) { const T = px(S.T), m = { x: (P.x + T.x) / 2, y: (P.y + T.y) / 2 }; g += `<g class="mp-r-bers">` + linea(P, T, "#2B7BFF", 2.5, 'opacity=".9"') + `<circle cx="${f(T.x)}" cy="${f(T.y)}" r="7" fill="#fff" stroke="#2B7BFF" stroke-width="3"/>` + testo({ x: m.x, y: m.y - 8 }, fmtDist(distanza(S.P, S.T))) + `</g>`; }
  if (S.me) { const q = px(S.me); g += `<circle cx="${f(q.x)}" cy="${f(q.y)}" r="6" fill="#2B7BFF" stroke="#fff" stroke-width="2"/>`; }
  g += `<g class="mp-r-pt"><circle cx="${f(P.x)}" cy="${f(P.y)}" r="9" fill="rgba(18,18,18,.18)"/><circle cx="${f(P.x)}" cy="${f(P.y)}" r="5.5" fill="#121212" stroke="#fff" stroke-width="2"/></g>`;
  g += `<g class="mp-r-nord"><path d="M22,30L22,12" stroke="#121212" stroke-width="2.4" fill="none"/><path d="M17.5,17L22,9L26.5,17Z" fill="#121212"/><text x="22" y="43" text-anchor="middle" class="mp-ot">N</text></g>`;
  const sc = scalaMetri(S.c.lat, z, 80); g += `<g class="mp-r-sc"><path d="M12,${f(h - 18)}L12,${f(h - 12)}L${f(12 + sc.px)},${f(h - 12)}L${f(12 + sc.px)},${f(h - 18)}" stroke="#121212" stroke-width="2.4" fill="none"/>${`<text x="${f(12 + sc.px / 2)}" y="${f(h - 22)}" text-anchor="middle" class="mp-ot">${esc(sc.testo)}</text>`}</g>`;
  return `<svg class="mp-ov" viewBox="0 0 ${f(w)} ${f(h)}" width="${f(w)}" height="${f(h)}" aria-hidden="true">${g}</svg>`;
}
/* ---------- il pannello con i numeri ---------- */
const gradi = (a, b) => (a >= 0 ? "" : "−") + Math.abs(a).toFixed(5);
function htmlInfo(S) {
  const I = S.info; if (!I) return `<p class="sim-nd">Per questo punto e questa data la luce non si calcola (troppo vicino ai poli, o data fuori dall'intervallo).</p>`;
  const s = I.sole, L = I.luce, mo = I.mom, M = motore(), lk = M && M.linkMappa ? M.linkMappa(S.P.lat, S.P.lon, 16) : null, fR = r => r && r[0] !== null && r[1] !== null ? fm(r[0]) + "–" + fm(r[1]) : "—";
  const solo = s.sopra ? "Sole a " + s.punto + ", " + Math.round(s.alt) + "° sopra l'orizzonte (azimut " + Math.round(s.az) + "°)" : "Sole sotto l'orizzonte";
  let om = ""; if (I.ombra) { const m = 10 * I.ombra.rapporto; om = "Un oggetto alto 10 m proietta " + (m > 100 ? "oltre 100 m" : "circa " + (m < 10 ? f1(m) : Math.round(m)) + " m") + " di ombra verso " + I.ombra.punto + " (azimut " + Math.round(I.ombra.az) + "°)."; } else if (s.sopra) om = "Sole quasi all'orizzonte: le ombre sono lunghissime."; else om = "Sole sotto l'orizzonte: niente ombre nette.";
  const lu = I.luna, luna = lu.nome + ", " + Math.round(lu.illum * 100) + "% illuminata, " + (lu.sopra ? "a " + lu.punto + ", " + Math.round(lu.alt) + "° sopra l'orizzonte" : "sotto l'orizzonte");
  const giorno = L ? `<ul class="mp-lista"><li><span>Alba</span><b>${esc(fm(L.alba) || "—")}</b>${num(I.azAlba) ? `<small>${Math.round(I.azAlba)}° ${esc(A.puntoCardinale(I.azAlba))}</small>` : ""}</li><li><span>Tramonto</span><b>${esc(fm(L.tramonto) || "—")}</b>${num(I.azTramonto) ? `<small>${Math.round(I.azTramonto)}° ${esc(A.puntoCardinale(I.azTramonto))}</small>` : ""}</li><li><span>Ora d'oro</span><b>${esc(fR(L.oroMattina))}</b><small>e ${esc(fR(L.oroSera))}</small></li><li><span>Ora blu</span><b>${esc(fR(L.bluMattina))}</b><small>e ${esc(fR(L.bluSera))}</small></li></ul>` : `<p class="sim-nd">Alba e tramonto non si calcolano a questa latitudine.</p>`;
  let bers = ""; if (S.T && distanza(S.P, S.T) < 5) bers = `<section class="mp-bers"><h4 class="sim-h">Se guardi verso il bersaglio</h4><p>Il bersaglio è quasi nello stesso punto: la direzione non si può dire. Spostalo.</p></section>`; else if (S.T) { const az = rotta(S.P, S.T), d = distanza(S.P, S.T), r = relazioneSole(az, s); bers = `<section class="mp-bers"><h4 class="sim-h">Se guardi verso il bersaglio</h4><p>Direzione ${esc(A.puntoCardinale(az))} (azimut ${Math.round(az)}°), a ${esc(fmtDist(d))}.</p><p><b>${esc(TESTO_REL[r])}</b></p></section>`; }
  return `<div class="mp-pt"><div><b class="mp-co">${esc(gradi(S.P.lat))}, ${esc(gradi(S.P.lon))}</b><small>Orari in ${esc(I.fuso.etichetta)}</small></div>${lk ? `<a class="sim-go" href="${esc(lk)}">Indicazioni</a>` : ""}</div>`
    + `<p class="sim-ora" data-mp-ora><b>${esc(fm(S.m))}</b><span>${esc(mo.luceNome.charAt(0).toUpperCase() + mo.luceNome.slice(1))} · ${esc(solo)}</span></p><p class="mp-om">${esc(om)}</p>${bers}<h4 class="sim-h">Il giorno ${esc(S.d.slice(8) + "/" + S.d.slice(5, 7) + "/" + S.d.slice(0, 4))}</h4>${giorno}<p class="mp-luna">Luna: ${esc(luna)}.</p>`;
}
/* ---------- v158 · i posti (mercati, antiquari, negozi, terrazze, punti panoramici, posti per le foto) ----------
   I dati stanno in posti-dati.js (ricerca su fonti pubbliche, con fonte e affidabilita'). Qui: filtro per categoria, quali stanno nella vista, i giorni di chiusura contro la data scelta e contro i giorni del viaggio. Niente voti. */
const CAT = { mercato: ["Mercati", "carrello"], antiquario: ["Antiquari", "libro"], negozio: ["Negozi", "sacchetto"], bottega: ["Botteghe", "forbici"], terrazza: ["Terrazze", "tazza"], panoramico: ["Panoramici", "guarda"], foto: ["Foto", "camera"], altro: ["Altro", "stella"] };
const SETT = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"], SETT_LUNGO = { Dom: "domenica", Lun: "lunedì", Mar: "martedì", Mer: "mercoledì", Gio: "giovedì", Ven: "venerdì", Sab: "sabato" };
const SING = { mercato: "Mercato", antiquario: "Antiquario", negozio: "Negozio", bottega: "Bottega", terrazza: "Terrazza", panoramico: "Punto panoramico", foto: "Posto per le foto", altro: "Altro" };
const posti = () => root.POSTI && Array.isArray(root.POSTI.voci) ? root.POSTI.voci : [];
const postoPerId = id => posti().find(v => v.id === id) || null;
const giornoSett = d => dataOk(d) ? SETT[new Date(d + "T12:00:00Z").getUTCDay()] : null;
const ddmm = d => d.slice(8) + "/" + d.slice(5, 7);
function conteggi() { const o = {}; for (const v of posti()) o[v.categoria] = (o[v.categoria] || 0) + 1; return o; }
/* i posti che stanno nella cornice (con un po' di margine) e nelle categorie accese, i piu' vicini al centro per primi, al massimo «max» */
function postiVisibili(S, cats, max) {
  if (!S || !cats || !cats.length) return []; const set = new Set(cats), k = mondo(S.c.lat, S.c.lon, S.z), m = 22, out = [];
  for (const v of posti()) { if (!set.has(v.categoria) || !Array.isArray(v.punto)) continue; const q = mondo(v.punto[0], v.punto[1], S.z), x = q.x - k.x + S.w / 2, y = q.y - k.y + S.h / 2; if (x >= -m && x <= S.w + m && y >= -m && y <= S.h + m) out.push({ v, x, y, d: Math.hypot(x - S.w / 2, y - S.h / 2) }); }
  return out.sort((a, b) => a.d - b.d).slice(0, max || 80);
}
function chiusuraGiorno(v, d) {   // il giorno scelto contro i giorni di chiusura della fonte
  const g = giornoSett(d); if (!g) return { s: "nd", t: "" }; const ch = v.chiuso || [], fo = v.chiuso_forse || [];
  if (ch.includes(g)) return { s: "chiuso", t: "Secondo la fonte è chiuso di " + SETT_LUNGO[g] + ": il " + ddmm(d) + " è " + SETT_LUNGO[g] + "." };
  if (fo.includes(g)) return { s: "forse", t: "Forse chiuso di " + SETT_LUNGO[g] + " (le fonti non concordano): il " + ddmm(d) + " è " + SETT_LUNGO[g] + "." };
  if (!ch.length && !fo.length) return { s: "nd", t: "Giorno di chiusura non noto." };
  return { s: "ok", t: "Il " + ddmm(d) + " (" + SETT_LUNGO[g] + ") non risulta tra i giorni di chiusura indicati dalla fonte." };
}
function chiusureViaggio(v) {   // i giorni del viaggio in cui sei in quella citta' (mattina o sera) e il posto e' chiuso
  const ch = new Set(v.chiuso || []), fo = new Set(v.chiuso_forse || []), citta = v.luogo_vero || v.citta, out = { chiuso: [], forse: [] }; if (!ch.size && !fo.size || !O || !O.GIORNI) return out;
  for (const g of O.GIORNI) { if (!(g.mattina === citta || g.sera === citta)) continue; const s = giornoSett(g.d); if (!s) continue; const f = SETT[new Date(g.d + "T12:00:00Z").getUTCDay()]; if (ch.has(f)) out.chiuso.push(g.d); else if (fo.has(f)) out.forse.push(g.d); }
  return out;
}
const elencoGiorni = L => L.map(d => giornoSett(d).toLowerCase() + " " + ddmm(d)).join(", ");
function htmlPosto(v, S) {
  if (!v) return ""; const c = CAT[v.categoria] || CAT.altro, M_ = motore(), lk = M_ && M_.linkMappa ? M_.linkMappa(v.punto[0], v.punto[1], 17) : null, ch = chiusuraGiorno(v, S.d), cv = chiusureViaggio(v);
  const righe = [];
  if (v.orari && v.orari !== "non so") righe.push(["Orari", v.orari]);
  if (ch.t) righe.push(["Il " + ddmm(S.d), ch.t]);
  if (cv.chiuso.length) righe.push(["Nel viaggio", "Secondo la fonte, chiuso nei giorni in cui sei qui: " + elencoGiorni(cv.chiuso) + "."]); if (cv.forse.length) righe.push(["Nel viaggio", "Forse chiuso: " + elencoGiorni(cv.forse) + "."]);
  if (v.quando) righe.push(["Momento", v.quando + " (secondo la fonte)"]);
  righe.push(["Accesso", v.accesso]); if (v.costo && v.costo !== "non so") righe.push(["Costo", v.costo]);
  let luce = ""; if (num(v.azimut) && S.info) { const r = relazioneSole(v.azimut, S.info.sole); luce = `<p class="mp-pl"><b>${esc(TESTO_REL[r])}</b><small>Guardando la scena (verso ${esc(A.puntoCardinale(v.azimut))}, ${Math.round(v.azimut)}°) a quest'ora${/stimat/i.test(v.note || "") ? "; direzione stimata" : ""}.</small></p>`; }
  const aff = { alta: "Affidabilità alta: più fonti", media: "Affidabilità media: una fonte seria", bassa: "Affidabilità bassa: una sola fonte debole" }[v.affidabilita] || "Affidabilità non nota";
  return `<section class="mp-card" data-mp-card><div class="mp-ct"><div><span class="mp-cat-e">${esc(SING[v.categoria] || "Posto")}</span><b>${esc(v.nome)}</b><small>${esc(v.zona || v.citta)}</small></div><button type="button" class="mp-x" data-mp-posto-chiudi aria-label="Chiudi la scheda"><svg class="i" aria-hidden="true"><use href="#i-chiudi"/></svg></button></div>`
    + `<p>${esc(v.cosa_e)}</p>${v.perche && v.perche !== v.cosa_e ? `<p class="mp-pe">${esc(v.perche)}</p>` : ""}${luce}`
    + `<dl class="mp-dl">${righe.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>`
    + (v.avvertenze ? `<p class="mp-av">${esc(v.avvertenze)}</p>` : "") + (/stimat/i.test(v.note || "") && v.note ? `<p class="mp-no">${esc(v.note)}</p>` : "")
    + `<p class="mp-aff">${esc(aff)}.</p>${lk ? `<a class="sim-go" href="${esc(lk)}">Indicazioni</a>` : ""}<details class="mp-fo"><summary>Fonte</summary><p>${esc(v.fonte)}</p></details></section>`;
}
function htmlCategorie() {
  const n = conteggi(), ch = Object.keys(CAT).filter(k => n[k]); if (!ch.length) return ""; const on = stato ? stato.cats : [], ic = x => `<svg class="i" aria-hidden="true"><use href="#i-${x}"/></svg>`;
  return `<div class="mp-cats" role="group" aria-label="Posti da mostrare sulla mappa"><span class="mp-lab">Posti</span>${ch.map(k => `<button type="button" data-mp-cat="${k}" aria-pressed="${on.includes(k)}">${ic(CAT[k][1])}${esc(CAT[k][0])} <small>${n[k]}</small></button>`).join("")}</div>`;
}
/* ---------- lo stato e la pagina ---------- */
let stato = null;
function nuovoStato(ms) {
  const d = O.dataIst(ms), g = O.perData(d), citta = g && g.mattina && O.CITTA[g.mattina] ? g.mattina : "Delhi", c = O.CITTA[citta], fz = fuso(c[0], c[1]);
  return { c: { lat: c[0], lon: c[1] }, z: 13, P: { lat: c[0], lon: c[1] }, T: null, mira: false, me: null, cats: [], posto: null, d: dataLocale(ms, fz.min), m: oraLocale(ms, fz.min), q: "", ris: [], msg: "", w: 340, h: 340, info: null };
}
const calcola = S => { S.info = dataOk(S.d) ? luceAlPunto(S.P.lat, S.P.lon, S.d, S.m) : null; return S; };
function html(ms) {
  if (!stato) stato = nuovoStato(Number.isFinite(ms) ? ms : Date.now()); calcola(stato); const S = stato, ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const chips = Object.keys(O.CITTA).map(c => `<button type="button" data-mp-vai="${esc(c)}">${esc(c)}</button>`).join("");
  return `<section class="mp" data-mp>`
    + `<form class="mp-cerca" data-mp-form role="search" autocomplete="off"><input type="search" class="mp-q" name="q" data-mp-q placeholder="Cerca un posto" aria-label="Cerca un posto o un indirizzo" maxlength="120" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(S.q)}"><button type="submit" class="mp-ok">Cerca</button></form>`
    + `<div class="mp-res" data-mp-res hidden></div><p class="mp-msg" data-mp-msg role="status" aria-live="polite" hidden></p>`
    + `<div class="mp-chips" role="group" aria-label="Vai a"><button type="button" class="mp-gps" data-mp-gps>${ic("posizione")}La mia posizione</button>${chips}</div>`
    + htmlCategorie() + `<div class="mp-fr" data-mp-mappa role="group" aria-label="Mappa. Trascina per spostarla, tocca per mettere il punto"><div class="mp-pan" data-mp-pan><div class="mp-tl" data-mp-tl></div><div class="mp-ovw" data-mp-ov></div><div class="mp-pinw" data-mp-pins></div></div><div class="mp-attr">© OpenStreetMap</div><div class="mp-zc" role="group" aria-label="Zoom della mappa"><button type="button" data-mp-z="piu" aria-label="Ingrandisci">${ic("piu")}</button><button type="button" data-mp-z="meno" aria-label="Riduci">${ic("meno")}</button></div></div>`
    + `<div data-mp-posto>${S.posto ? htmlPosto(postoPerId(S.posto), S) : ""}</div>` + `<p class="sim-nd" data-mp-offline hidden>Lo sfondo della mappa non si carica (serve internet). Il Sole e la luce si calcolano lo stesso.</p>`
    + `<div class="mp-az"><button type="button" data-mp-centro>Punto al centro</button><button type="button" data-mp-mira aria-pressed="${S.mira}">${S.T ? "Togli il bersaglio" : S.mira ? "Tocca la mappa…" : "Guardo verso…"}</button><button type="button" data-mp-torna>Torna al punto</button></div>`
    + `<div class="sim-ctrl mp-ctrl"><div class="mp-data"><button type="button" data-mp-g="-1" aria-label="Giorno prima">‹</button><input type="date" data-mp-data aria-label="Giorno" value="${esc(S.d)}" min="2000-01-01" max="2100-12-31"><button type="button" data-mp-g="1" aria-label="Giorno dopo">›</button><button type="button" data-mp-oggi>Oggi</button></div>`
    + `<input type="range" class="sim-r" data-mp-ora-r min="0" max="1435" step="${PASSO}" value="${S.m}" aria-label="Ora" aria-valuetext="${esc(fm(S.m))}"><div class="sim-btns"><button type="button" data-mp-passo="-60">−1 h</button><button type="button" data-mp-passo="60">+1 h</button><button type="button" data-mp-ev="alba">Alba</button><button type="button" data-mp-ev="tramonto">Tramonto</button><button type="button" data-mp-ev="adesso">Adesso</button></div></div>`
    + `<div class="mp-info" data-mp-info>${htmlInfo(S)}</div>`
    + `<p class="mp-nota">Mappa © OpenStreetMap. Per mostrare la mappa il telefono chiede a OpenStreetMap le tessere dell'area che guardi; se usi «Cerca», il testo scritto va a Nominatim (OpenStreetMap). Posizione e punti restano sul telefono.</p></section>`;
}
/* ---------- parte che collega gli eventi (solo nel browser) ---------- */
let radice = null, collegato = false;
const sez = () => radice && radice.querySelector ? radice.querySelector("[data-mp]") : null;
function disegnaTessere() {
  const s = sez(); if (!s || !stato) return; const lay = s.querySelector("[data-mp-tl]"), doc = lay.ownerDocument, need = tessere(stato.c, stato.w, stato.h, stato.z, 1), keep = new Set(), esistenti = new Map([...lay.children].map(n => [n.dataset.k, n]));
  for (const t of need) { keep.add(t.key); let n = esistenti.get(t.key); if (!n) { n = doc.createElement("img"); n.className = "mp-t"; n.alt = ""; n.draggable = false; n.decoding = "async"; n.dataset.k = t.key; n.src = t.url; lay.appendChild(n); } n.style.left = t.left + "px"; n.style.top = t.top + "px"; }
  for (const [k, n] of esistenti) if (!keep.has(k)) n.remove();
}
function disegnaPins() {
  const s = sez(); if (!s || !stato) return; const w = s.querySelector("[data-mp-pins]"); if (!w) return;
  w.innerHTML = postiVisibili(stato, stato.cats, 80).map(({ v, x, y }) => `<button type="button" class="mp-pin" data-mp-pin="${esc(v.id)}" style="left:${Math.round(x * 10) / 10}px;top:${Math.round(y * 10) / 10}px" aria-pressed="${stato.posto === v.id}" aria-label="${esc(v.nome + ", " + (CAT[v.categoria] || CAT.altro)[0].toLowerCase())}"><svg class="i" aria-hidden="true"><use href="#i-${(CAT[v.categoria] || CAT.altro)[1]}"/></svg></button>`).join("");
}
function disegnaPosto() { const s = sez(); if (!s || !stato) return; const b = s.querySelector("[data-mp-posto]"); if (b) b.innerHTML = stato.posto ? htmlPosto(postoPerId(stato.posto), stato) : ""; }
function disegnaOverlay() { const s = sez(); if (!s || !stato) return; calcola(stato); s.querySelector("[data-mp-ov]").innerHTML = svgOverlay(stato, stato.w, stato.h); disegnaPins(); }
function disegnaInfo() { const s = sez(); if (!s || !stato) return; calcola(stato); s.querySelector("[data-mp-info]").innerHTML = htmlInfo(stato); disegnaPosto(); }
function sincronizza() {
  const s = sez(); if (!s || !stato) return; const r = s.querySelector("[data-mp-ora-r]"), d = s.querySelector("[data-mp-data]"), mi = s.querySelector("[data-mp-mira]"), msg = s.querySelector("[data-mp-msg]");
  if (r) { r.value = String(stato.m); r.setAttribute("aria-valuetext", fm(stato.m)); } if (d && d.value !== stato.d) d.value = stato.d;
  if (mi) { mi.setAttribute("aria-pressed", String(stato.mira)); mi.textContent = stato.T ? "Togli il bersaglio" : stato.mira ? "Tocca la mappa…" : "Guardo verso…"; }
  if (msg) { msg.hidden = !stato.msg; msg.textContent = stato.msg || ""; }
  const rs = s.querySelector("[data-mp-res]"); if (rs) { rs.hidden = !stato.ris.length; rs.innerHTML = stato.ris.map((x, i) => `<button type="button" data-mp-r="${i}"><b>${esc(x.nome)}</b><small>${esc(x.dettaglio)}</small></button>`).join(""); }
  s.querySelectorAll("[data-mp-cat]").forEach(b => b.setAttribute("aria-pressed", String(stato.cats.includes(b.dataset.mpCat))));
  const zp = s.querySelector('[data-mp-z="piu"]'), zm = s.querySelector('[data-mp-z="meno"]'); if (zp) zp.disabled = stato.z >= ZMAX; if (zm) zm.disabled = stato.z <= ZMIN;
}
function tutto() { disegnaTessere(); disegnaOverlay(); disegnaInfo(); sincronizza(); }
function ridisegna(el) {
  radice = el; const s = sez(); if (!s) return; if (!stato) stato = nuovoStato(Date.now()); const box = s.querySelector("[data-mp-mappa]"); stato.w = box.clientWidth || 340; stato.h = box.clientHeight || stato.w; tutto();
}
function vai(lat, lon, z, nome) { if (!coordOk(lat, lon)) return; stato.c = { lat, lon }; stato.P = { lat, lon }; if (z) stato.z = clamp(Math.round(z), ZMIN, ZMAX); stato.T = null; stato.mira = false; stato.ris = []; stato.msg = nome ? "" : ""; stato.nome = nome || ""; const fz = fuso(lat, lon); void fz; tutto(); }
function zoomA(z2, dst) {   // cambia zoom tenendo fermo il punto sotto dst (di default il centro)
  z2 = clamp(Math.round(z2), ZMIN, ZMAX); if (z2 === stato.z) return; const d = dst || { x: stato.w / 2, y: stato.h / 2 }, G = geoSotto(stato.c, stato.z, d, stato.w, stato.h); stato.c = centroTenendo(G, z2, d, stato.w, stato.h); stato.z = z2; disegnaTessere(); disegnaOverlay(); sincronizza();
}
function scegliPosto(id) {   // tocco su un segnaposto: apre la scheda e porta il punto li' (cosi' la luce, le alba e il Sole si leggono per quel posto); di nuovo = chiude
  const v = postoPerId(id); if (!v) return; if (stato.posto === id) stato.posto = null; else { stato.posto = id; stato.P = { lat: v.punto[0], lon: v.punto[1] }; stato.T = null; stato.mira = false; } disegnaOverlay(); disegnaInfo(); sincronizza();
}
function apriPosto(id) {   // da fuori (la simulazione di un luogo): la mappa si apre su quel posto, a zoom 17, con la sua categoria accesa
  const v = postoPerId(id); if (!v) return false; if (!stato) stato = nuovoStato(Date.now()); stato.c = { lat: v.punto[0], lon: v.punto[1] }; stato.P = { lat: v.punto[0], lon: v.punto[1] }; stato.z = 17; stato.T = null; stato.mira = false; stato.posto = id; if (!stato.cats.includes(v.categoria)) stato.cats.push(v.categoria); stato.ris = []; return true;
}
function mettiPunto(p) { const G = geoSotto(stato.c, stato.z, p, stato.w, stato.h); if (!coordOk(G.lat, G.lon)) return; if (stato.mira) { stato.T = { lat: +G.lat.toFixed(6), lon: +G.lon.toFixed(6) }; stato.mira = false; } else { stato.P = { lat: +G.lat.toFixed(6), lon: +G.lon.toFixed(6) }; } disegnaOverlay(); disegnaInfo(); sincronizza(); }
let ultimaRicerca = 0, ctl = null;
async function cerca() {
  const s = sez(); if (!s) return; const q = s.querySelector("[data-mp-q]").value; stato.q = q; const url = urlRicerca(q); if (!url) { stato.msg = "Scrivi almeno due lettere."; stato.ris = []; sincronizza(); return; }
  if (root.navigator && root.navigator.onLine === false) { stato.msg = "Senza internet la ricerca non funziona: usa i tasti delle città o tocca la mappa."; stato.ris = []; sincronizza(); return; }
  const ora = Date.now(); if (ora - ultimaRicerca < 1100) { stato.msg = "Un attimo: una ricerca al secondo."; sincronizza(); return; } ultimaRicerca = ora; if (ctl) ctl.abort(); ctl = root.AbortController ? new root.AbortController() : null;
  stato.msg = "Cerco…"; stato.ris = []; sincronizza(); const t = root.setTimeout(() => { if (ctl) ctl.abort(); }, 10000);
  try { const r = await root.fetch(url, { headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined }); if (!r.ok) throw new Error("http " + r.status); stato.ris = leggiRisultati(await r.json()); stato.msg = stato.ris.length ? "" : "Nessun risultato."; }
  catch { stato.ris = []; stato.msg = "La ricerca non è riuscita (serve internet). Riprova tra poco."; } finally { root.clearTimeout(t); } sincronizza();
}
function gpsPunto() {
  const nav = root.navigator; if (!nav || !nav.geolocation) { stato.msg = "Questo telefono non dà la posizione."; sincronizza(); return; } stato.msg = "Cerco la tua posizione…"; sincronizza();
  try { nav.geolocation.getCurrentPosition(p => { const lat = +p.coords.latitude.toFixed(5), lon = +p.coords.longitude.toFixed(5); if (!coordOk(lat, lon)) { stato.msg = "Posizione non valida."; sincronizza(); return; } stato.me = { lat, lon }; vai(lat, lon, 16); stato.msg = ""; sincronizza(); }, () => { stato.msg = "Non riesco a leggere la posizione (controlla i permessi)."; sincronizza(); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }); } catch { stato.msg = "Non riesco a leggere la posizione."; sincronizza(); }
}
function imposta(m, cursore) { stato.m = clamp(Math.round(m / PASSO) * PASSO, 0, 1435); disegnaOverlay(); disegnaInfo(); if (cursore) sincronizza(); else { const s = sez(), r = s && s.querySelector("[data-mp-ora-r]"); if (r) r.setAttribute("aria-valuetext", fm(stato.m)); } }
function collega(el) {
  radice = el; if (collegato) return; collegato = true; const pt = new Map(); let g = null, ultimoTap = 0, ux = 0, uy = 0, prima = null;
  const locale = (box, e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }, pan = () => { const s = sez(); return s && s.querySelector("[data-mp-pan]"); };
  el.addEventListener("pointerdown", e => {
    const box = e.target.closest && e.target.closest("[data-mp-mappa]"); if (!box || !stato || e.target.closest(".mp-zc")) return; radice = el; try { box.setPointerCapture(e.pointerId); } catch {}
    pt.set(e.pointerId, locale(box, e));
    if (pt.size === 1) { const pn = e.target.closest && e.target.closest("[data-mp-pin]"); g = { tipo: "pan", box, p0: locale(box, e), mosso: false, dx: 0, dy: 0, pin: pn ? pn.dataset.mpPin : null }; }
    else if (pt.size === 2) { const [a, b] = [...pt.values()]; g = { tipo: "pinch", box, a0: a, b0: b, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, d0: Math.max(10, Math.hypot(b.x - a.x, b.y - a.y)), s: 1, m1: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, mosso: true }; }
  });
  el.addEventListener("pointermove", e => {
    if (!g || !pt.has(e.pointerId)) return; pt.set(e.pointerId, locale(g.box, e)); const w = pan();
    if (g.tipo === "pinch" && pt.size >= 2) { const [a, b] = [...pt.values()]; g.s = clamp(Math.hypot(b.x - a.x, b.y - a.y) / g.d0, 0.3, 6); g.m1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; if (w) w.style.transform = `translate(${(g.m1.x - g.m0.x * g.s).toFixed(1)}px,${(g.m1.y - g.m0.y * g.s).toFixed(1)}px) scale(${g.s.toFixed(4)})`; }
    else if (g.tipo === "pan") { const p = pt.get(e.pointerId), dx = p.x - g.p0.x, dy = p.y - g.p0.y; if (g.mosso || Math.hypot(dx, dy) > 6) { g.mosso = true; g.dx = dx; g.dy = dy; if (w) w.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`; } }
  });
  const fine = e => {
    if (!pt.has(e.pointerId)) return; const gg = g, w = pan(); pt.delete(e.pointerId); if (!gg || !stato) { if (!pt.size) g = null; return; }
    if (gg.tipo === "pinch") {   // il pizzico si chiude al primo dito alzato: zoom a numero intero (le tessere sono a passi interi), tenendo il punto sotto le dita
      g = null; const z2 = clamp(Math.round(stato.z + Math.log2(gg.s)), ZMIN, ZMAX), G = geoSotto(stato.c, stato.z, gg.m0, stato.w, stato.h); if (w) w.style.transform = ""; stato.c = centroTenendo(G, z2, gg.m1, stato.w, stato.h); stato.z = z2; disegnaTessere(); disegnaOverlay(); sincronizza(); return;
    }
    if (pt.size) return; g = null;
    if (gg.mosso) { if (w) w.style.transform = ""; stato.c = centroDopoPan(stato.c, stato.z, gg.dx, gg.dy); disegnaTessere(); disegnaOverlay(); return; }
    if (gg.pin) { scegliPosto(gg.pin); return; }   // tocco su un segnaposto: non e' un punto sulla mappa
    const p = locale(gg.box, e), t = Date.now();   // tocco: doppio = ingrandisce; singolo = mette il punto (o il bersaglio)
    if (t - ultimoTap < 320 && Math.hypot(p.x - ux, p.y - uy) < 30) { ultimoTap = 0; if (prima) { stato.P = prima.P; stato.T = prima.T; stato.mira = prima.mira; prima = null; } zoomA(stato.z + 1, p); disegnaInfo(); sincronizza(); return; }   // il secondo tocco di un doppio tocco ingrandisce e rimette il punto com'era prima del primo
    ultimoTap = t; ux = p.x; uy = p.y; prima = { P: { ...stato.P }, T: stato.T ? { ...stato.T } : null, mira: stato.mira }; mettiPunto(p);
  };
  el.addEventListener("pointerup", fine); el.addEventListener("pointercancel", e => { pt.delete(e.pointerId); const w = pan(); if (w) w.style.transform = ""; if (!pt.size) g = null; });
  el.addEventListener("submit", e => { if (e.target.matches && e.target.matches("[data-mp-form]")) { e.preventDefault(); cerca(); } });
  el.addEventListener("input", e => { const t = e.target; if (!t || !t.matches || !stato) return; if (t.matches("[data-mp-ora-r]")) imposta(Number(t.value), false); else if (t.matches("[data-mp-q]")) stato.q = t.value; });
  el.addEventListener("change", e => { const t = e.target; if (!t || !t.matches || !stato || !t.matches("[data-mp-data]")) return; if (dataOk(t.value)) { stato.d = t.value; disegnaOverlay(); disegnaInfo(); } else { t.value = stato.d; stato.msg = "Data non valida (dal 2000 al 2100)."; sincronizza(); } });
  el.addEventListener("click", e => {
    const t = e.target; if (!t || !t.closest || !stato) return; const b = n => t.closest(n); if (!b("[data-mp]")) return; let x;
    if ((x = b("[data-mp-cat]"))) { const k = x.dataset.mpCat, i = stato.cats.indexOf(k); if (i >= 0) stato.cats.splice(i, 1); else stato.cats.push(k); if (stato.posto) { const v = postoPerId(stato.posto); if (v && !stato.cats.includes(v.categoria)) stato.posto = null; } disegnaPins(); disegnaPosto(); sincronizza(); return; }
    if (b("[data-mp-posto-chiudi]")) { stato.posto = null; disegnaPins(); disegnaPosto(); return; }
    if ((x = b("[data-mp-z]"))) { zoomA(stato.z + (x.dataset.mpZ === "piu" ? 1 : -1)); return; }
    if ((x = b("[data-mp-vai]"))) { const c = O.CITTA[x.dataset.mpVai]; if (c) vai(c[0], c[1], 13, x.dataset.mpVai); return; }
    if ((x = b("[data-mp-r]"))) { const r = stato.ris[Number(x.dataset.mpR)]; if (r) vai(r.lat, r.lon, r.z, r.nome); return; }
    if (b("[data-mp-gps]")) { gpsPunto(); return; }
    if (b("[data-mp-centro]")) { stato.P = { lat: +stato.c.lat.toFixed(6), lon: +stato.c.lon.toFixed(6) }; disegnaOverlay(); disegnaInfo(); return; }
    if (b("[data-mp-torna]")) { stato.c = { ...stato.P }; disegnaTessere(); disegnaOverlay(); return; }
    if (b("[data-mp-mira]")) { if (stato.T) { stato.T = null; stato.mira = false; } else stato.mira = !stato.mira; disegnaOverlay(); disegnaInfo(); sincronizza(); return; }
    if ((x = b("[data-mp-g]"))) { stato.d = sposta(stato.d, Number(x.dataset.mpG)); disegnaOverlay(); disegnaInfo(); sincronizza(); return; }
    if (b("[data-mp-oggi]")) { const fz = fuso(stato.P.lat, stato.P.lon); stato.d = dataLocale(Date.now(), fz.min); disegnaOverlay(); disegnaInfo(); sincronizza(); return; }
    if ((x = b("[data-mp-passo]"))) { imposta(stato.m + Number(x.dataset.mpPasso), true); return; }
    if ((x = b("[data-mp-ev]"))) { const ev = x.dataset.mpEv, fz = fuso(stato.P.lat, stato.P.lon); if (ev === "adesso") { stato.d = dataLocale(Date.now(), fz.min); imposta(oraLocale(Date.now(), fz.min), true); return; } const I = stato.info, L = I && I.luce, v = L && (ev === "alba" ? L.alba : L.tramonto); if (num(v)) imposta(clamp(ev === "alba" ? Math.ceil(v / PASSO) * PASSO : Math.floor(v / PASSO) * PASSO, 0, 1435), true); return; }   // alba: al primo passo da 5 minuti col Sole gia' sopra; tramonto: all'ultimo col Sole ancora sopra
  });
  el.addEventListener("error", e => { const t = e.target; if (t && t.classList && t.classList.contains("mp-t")) { const n = radice && radice.querySelector("[data-mp-offline]"); if (n) n.hidden = false; } }, true);
  el.addEventListener("load", e => { const t = e.target; if (t && t.classList && t.classList.contains("mp-t")) { const n = radice && radice.querySelector("[data-mp-offline]"); if (n) n.hidden = true; } }, true);
}
const API = { CAT, conteggi, postiVisibili, chiusuraGiorno, chiusureViaggio, htmlPosto, giornoSett, scegliPosto, apriPosto, TILE, ZMIN, ZMAX, PASSO, mondo, daMondo, geoSotto, centroTenendo, centroDopoPan, tessere, metriPerPixel, scalaMetri, distanza, rotta, fmtDist, raggio, fuso, dataLocale, oraLocale, dataOk, sposta, luceAlPunto, relazioneSole, TESTO_REL, urlRicerca, zoomDaRango, leggiRisultati, svgOverlay, htmlInfo, html, ridisegna, collega,
  stato: () => stato ? JSON.parse(JSON.stringify(stato)) : null, imposta: o => { if (!stato) stato = nuovoStato(Date.now()); Object.assign(stato, o); }, azzera: () => { stato = null; } };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.MappaLibera = API;
})(typeof window !== "undefined" ? window : globalThis);
