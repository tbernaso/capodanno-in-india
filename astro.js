/* astro.js · alba, tramonto, crepuscolo, ora d'oro, ora blu e Luna (fase, sorgere, tramonto, cielo buio) calcolati sul telefono, senza rete (formule NOAA, precisione circa 1 minuto alle latitudini dell'India).
   Uso: Astro.sole(lat, lon, "2027-01-06") -> { alba, tramonto, mezzogiorno, albaCivile, buio } in minuti dalla mezzanotte locale (null se il sole non sorge o non tramonta).
   Il fuso e' quello dell'India (+5:30, senza ora legale) salvo diversa indicazione. La data e' quella locale del luogo.
   Alba e tramonto = bordo superiore del sole sull'orizzonte, con rifrazione standard (zenit 90,833 gradi). Crepuscolo civile = sole a 6 gradi sotto l'orizzonte: dopo «buio» serve la torcia. */
(function (root) {
"use strict";
const RAD = Math.PI / 180, TZ_INDIA = 330;
function giulianoDa(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}
function posSole(jd) {
  const T = (jd - 2451545) / 36525;
  const L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T), Mr = M * RAD;
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) + Math.sin(3 * Mr) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * RAD);
  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD));
  const y = Math.tan(eps * RAD / 2) ** 2, L0r = L0 * RAD;
  const eqt = 4 / RAD * (y * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr) + 4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) - 0.5 * y * y * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr));
  return { eqt, decl };
}
/* minuti UTC dalla mezzanotte UTC del giorno; segno = -1 alba (mattina), +1 tramonto (sera) */
function istante(lat, lon, jd0, zenit, segno) {
  let t = 720 - 4 * lon;
  for (let i = 0; i < 3; i++) {
    const p = posSole(jd0 + t / 1440), la = lat * RAD;
    const c = (Math.cos(zenit * RAD) - Math.sin(la) * Math.sin(p.decl)) / (Math.cos(la) * Math.cos(p.decl));
    if (!(Math.abs(c) <= 1)) return null;
    const H = Math.acos(c) / RAD;
    t = 720 - 4 * (lon - segno * H) - p.eqt;
  }
  return t;
}
function analizza(data) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(data || ""));
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3], t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? [y, mo, d] : null;
}
function sole(lat, lon, data, tzMin) {
  const ymd = analizza(data);
  if (!ymd || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89 || Math.abs(lon) > 180) return null;
  const tz = Number.isFinite(tzMin) ? tzMin : TZ_INDIA, jd0 = giulianoDa(ymd[0], ymd[1], ymd[2]);
  const loc = u => u === null ? null : u + tz;
  const alba = istante(lat, lon, jd0, 90.833, -1), tram = istante(lat, lon, jd0, 90.833, 1);
  const pm = posSole(jd0 + (720 - 4 * lon) / 1440), noon = 720 - 4 * lon - pm.eqt;
  return { alba: loc(alba), tramonto: loc(tram), mezzogiorno: loc(noon), albaCivile: loc(istante(lat, lon, jd0, 96, -1)), buio: loc(istante(lat, lon, jd0, 96, 1)) };
}
/* 427 -> "07:07" (arrotonda al minuto piu' vicino) */
function fmt(min) {
  if (min === null || min === undefined || !Number.isFinite(min)) return "";
  const r = Math.round(min), h = Math.floor(r / 60) % 24, m = ((r % 60) + 60) % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

/* ---------- v89 · luce da fotografo e luna ---------- */
const norm = x => ((x % 360) + 360) % 360, sinD = x => Math.sin(x * RAD), cosD = x => Math.cos(x * RAD);
/* Luna: algoritmo semplificato di P. Schlyter (orbita kepleriana + 12 perturbazioni in longitudine, 5 in latitudine, 2 in distanza): errore di posizione sotto 0,1-0,2 gradi, cioe' pochi minuti su sorgere e tramonto. */
function posLuna(jd) {
  const d = jd - 2451543.5;
  const N = norm(125.1228 - 0.0529538083 * d), w = norm(318.0634 + 0.1643573223 * d), M = norm(115.3654 + 13.0649929509 * d), e = 0.0549, a = 60.2666, inc = 5.1454;
  const Ms = norm(356.047 + 0.9856002585 * d), ws = norm(282.9404 + 0.0000470935 * d), Ls = norm(Ms + ws), Lm = norm(M + w + N), D = norm(Lm - Ls), F = norm(Lm - N);
  let E = M + (e / RAD) * sinD(M) * (1 + e * cosD(M));
  for (let k = 0; k < 6; k++) E = E - (E - (e / RAD) * sinD(E) - M) / (1 - e * cosD(E));
  const xv = a * (cosD(E) - e), yv = a * Math.sqrt(1 - e * e) * sinD(E), v = Math.atan2(yv, xv) / RAD, r = Math.hypot(xv, yv), vw = v + w;
  const xh = r * (cosD(N) * cosD(vw) - sinD(N) * sinD(vw) * cosD(inc)), yh = r * (sinD(N) * cosD(vw) + cosD(N) * sinD(vw) * cosD(inc)), zh = r * sinD(vw) * sinD(inc);
  let lon = Math.atan2(yh, xh) / RAD, lat = Math.atan2(zh, Math.hypot(xh, yh)) / RAD, dist = r;
  lon += -1.274 * sinD(M - 2 * D) + 0.658 * sinD(2 * D) - 0.186 * sinD(Ms) - 0.059 * sinD(2 * M - 2 * D) - 0.057 * sinD(M - 2 * D + Ms) + 0.053 * sinD(M + 2 * D) + 0.046 * sinD(2 * D - Ms) + 0.041 * sinD(M - Ms) - 0.035 * sinD(D) - 0.031 * sinD(M + Ms) - 0.015 * sinD(2 * F - 2 * D) + 0.011 * sinD(M - 4 * D);
  lat += -0.173 * sinD(F - 2 * D) - 0.055 * sinD(M - F - 2 * D) - 0.046 * sinD(M + F - 2 * D) + 0.033 * sinD(F + 2 * D) + 0.017 * sinD(2 * M + F);
  dist += -0.58 * cosD(M - 2 * D) - 0.46 * cosD(2 * D);
  const lonSole = norm(Ls + 1.915 * sinD(Ms) + 0.02 * sinD(2 * Ms)), ecl = 23.4393 - 3.563e-7 * d;
  const x = cosD(lon) * cosD(lat), y = sinD(lon) * cosD(lat), z = sinD(lat), ye = y * cosD(ecl) - z * sinD(ecl), ze = y * sinD(ecl) + z * cosD(ecl);
  return { lon: norm(lon), lat, dist, lonSole, ra: norm(Math.atan2(ye, x) / RAD), dec: Math.atan2(ze, Math.hypot(x, ye)) / RAD };
}
/* altezza (con la parallasse della Luna, senza rifrazione) e azimut (da nord verso est) in gradi; lon positiva a est */
function altAzLuna(lat, lon, jd) {
  const p = posLuna(jd), H = norm(280.46061837 + 360.98564736629 * (jd - 2451545) + lon - p.ra);
  const alt0 = Math.asin(sinD(lat) * sinD(p.dec) + cosD(lat) * cosD(p.dec) * cosD(H)) / RAD;
  const par = Math.asin(1 / p.dist) / RAD, az = norm(Math.atan2(-cosD(p.dec) * sinD(H), sinD(p.dec) * cosD(lat) - cosD(p.dec) * sinD(lat) * cosD(H)) / RAD);
  return { alt: alt0 - par * cosD(alt0), az, par };
}
/* v116: il nome della fase segue l'elongazione (0 = nuova, 90 = primo quarto, 180 = piena, 270 = ultimo quarto) con fasce STRETTE:
   il «quarto» vale solo entro 8 gradi (43-57% illuminata, circa un giorno e mezzo), non per tutta la fascia 31-62% come nella v115;
   nuova entro 15 gradi (sotto il 2%), piena entro 25 (sopra il 95%: sembra ancora piena) */
const FASCE_FASE = [[15, "Luna nuova"], [82, "Luna crescente"], [98, "Primo quarto"], [155, "Gibbosa crescente"], [205, "Luna piena"], [262, "Gibbosa calante"], [278, "Ultimo quarto"], [345, "Luna calante"], [360, "Luna nuova"]];
const NOMI_FASE = [...new Set(FASCE_FASE.map(f => f[1]))];
const nomeFase = el => { const e = norm(el); for (const [fine, nome] of FASCE_FASE) if (e <= fine) return nome; return "Luna nuova"; };
/* fase: illuminazione (0-1), elongazione (0 = nuova, 180 = piena), crescente si/no, nome */
function faseLuna(jd) {
  const p = posLuna(jd), el = norm(p.lon - p.lonSole), cosPsi = cosD(p.lat) * cosD(el);
  const illum = (1 - cosPsi) / 2;
  return { illum, elong: el, crescente: el < 180, nome: nomeFase(el) };
}
const jdLocale = (jd0, minuti, tz) => jd0 + (minuti - tz) / 1440;
/* sorgere e tramonto della Luna nel giorno locale (minuti dalla mezzanotte locale; null se in quel giorno non succede) + fase alle 21:00 locali */
function luna(lat, lon, data, tzMin) {
  const ymd = analizza(data);
  if (!ymd || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89 || Math.abs(lon) > 180) return null;
  const tz = Number.isFinite(tzMin) ? tzMin : TZ_INDIA, jd0 = giulianoDa(ymd[0], ymd[1], ymd[2]);
  const f = m => { const q = altAzLuna(lat, lon, jdLocale(jd0, m, tz)); return q.alt + 0.5667 + 0.2725 * q.par; };
  let sorge = null, tramonta = null, prec = f(0);
  for (let m = 10; m <= 1440; m += 10) {
    const cur = f(m);
    if ((prec < 0) !== (cur < 0)) {
      let a = m - 10, b = m; for (let k = 0; k < 18; k++) { const c = (a + b) / 2; ((f(c) < 0) === (prec < 0)) ? a = c : b = c; }
      const t = (a + b) / 2; if (prec < 0 && sorge === null) sorge = t; else if (prec >= 0 && tramonta === null) tramonta = t;
    }
    prec = cur;
  }
  const j21 = jdLocale(jd0, 21 * 60, tz), ph = faseLuna(j21);
  return { sorge, tramonta, illum: ph.illum, nome: ph.nome, crescente: ph.crescente, elong: ph.elong };
}
function dataSuccessiva(data) { const y = analizza(data); if (!y) return null; return new Date(Date.UTC(y[0], y[1] - 1, y[2] + 1)).toISOString().slice(0, 10); }
/* luce per fotografi (in minuti dalla mezzanotte locale):
   ora blu = sole tra -4 e -8 gradi sotto l'orizzonte; ora d'oro = sole tra -4 e +6 gradi (convenzione piu' usata; non ha un confine netto, e' una guida).
   notteInizio/notteFine = crepuscolo astronomico (sole a 18 gradi sotto l'orizzonte): sera di «data» e mattina dello stesso giorno. */
function luce(lat, lon, data, tzMin) {
  const ymd = analizza(data);
  if (!ymd || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89 || Math.abs(lon) > 180) return null;
  const tz = Number.isFinite(tzMin) ? tzMin : TZ_INDIA, jd0 = giulianoDa(ymd[0], ymd[1], ymd[2]), loc = u => u === null ? null : u + tz;
  const m = z => loc(istante(lat, lon, jd0, z, -1)), s = z => loc(istante(lat, lon, jd0, z, 1));
  return { alba: m(90.833), tramonto: s(90.833),
    bluMattina: [m(98), m(94)], oroMattina: [m(94), m(84)], oroSera: [s(84), s(94)], bluSera: [s(94), s(98)],
    notteFine: m(108), notteInizio: s(108) };
}
/* il cielo per le stelle: dal crepuscolo astronomico della sera a quello della mattina dopo; «senzaLuna» = il tratto piu' lungo, dentro il buio, con la Luna sotto l'orizzonte (null se non c'e') */
function stelle(lat, lon, data, tzMin) {
  const tz = Number.isFinite(tzMin) ? tzMin : TZ_INDIA, oggi = luce(lat, lon, data, tz), dom = dataSuccessiva(data), domani = dom ? luce(lat, lon, dom, tz) : null;
  if (!oggi || !domani || oggi.notteInizio === null || domani.notteFine === null) return null;
  const da = oggi.notteInizio, a = domani.notteFine + 1440, ymd = analizza(data), jd0 = giulianoDa(ymd[0], ymd[1], ymd[2]), soglia = q => q.alt + 0.5667 + 0.2725 * q.par;
  let best = null, ini = null, sotto = 0;
  for (let t = Math.ceil(da); t <= a; t++) {
    const su = soglia(altAzLuna(lat, lon, jdLocale(jd0, t, tz))) > 0;
    if (!su) { sotto++; if (ini === null) ini = t; } else if (ini !== null) { if (!best || t - 1 - ini > best[1] - best[0]) best = [ini, t - 1]; ini = null; }
  }
  if (ini !== null && (!best || a - ini > best[1] - best[0])) best = [ini, Math.floor(a)];
  return { buio: [da, a], senzaLuna: best && best[1] - best[0] >= 15 ? best : null, lunaTuttaLaNotte: sotto === 0 };
}

/* ---------- v105 · «Il mio scatto»: dove sono Sole e Luna a un'ora precisa ---------- */
/* Sole: altezza sull'orizzonte e direzione (gradi, da nord verso est), senza rifrazione: le stesse soglie geometriche di luce() (ora blu = tra -4 e -8 gradi, luce dorata = tra -4 e +6). jd = giorno giuliano in tempo universale. */
function altAzSole(lat, lon, jd) {
  const p = posSole(jd), utMin = (((jd + 0.5) % 1) + 1) % 1 * 1440, H = ((utMin + p.eqt + 4 * lon) / 4 - 180) * RAD, la = lat * RAD;
  const alt = Math.asin(Math.sin(la) * Math.sin(p.decl) + Math.cos(la) * Math.cos(p.decl) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(p.decl) * Math.cos(la)) / RAD + 180;
  return { alt: alt / RAD, az: norm(az) };
}
const NOMI_LUCE = { giorno: "giorno pieno", dorata: "luce dorata", blu: "ora blu", crepuscolo: "crepuscolo", notte: "notte" };
const fasciaLuce = alt => alt > 6 ? "giorno" : alt > -4 ? "dorata" : alt > -8 ? "blu" : alt > -18 ? "crepuscolo" : "notte";
const PUNTI = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"];
const puntoCardinale = az => PUNTI[Math.round(norm(az) / 22.5) % 16];
/* tutto cio' che serve per uno scatto: luogo, giorno (AAAA-MM-GG) e ora locale in minuti dalla mezzanotte (0-1439). null se i dati non sono validi. */
function momento(lat, lon, data, minuti, tzMin) {
  const ymd = analizza(data);
  if (!ymd || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 89 || Math.abs(lon) > 180 || !Number.isFinite(minuti) || minuti < 0 || minuti >= 1440) return null;
  const tz = Number.isFinite(tzMin) ? tzMin : TZ_INDIA, jd0 = giulianoDa(ymd[0], ymd[1], ymd[2]), jd = jdLocale(jd0, minuti, tz);
  const s = altAzSole(lat, lon, jd), l = altAzLuna(lat, lon, jd), f = faseLuna(jd), f0 = fasciaLuce(s.alt);
  const lunaSopra = l.alt + 0.5667 + 0.2725 * l.par > 0;
  return { sole: { alt: s.alt, az: s.az, punto: puntoCardinale(s.az), sopra: s.alt > -0.833 }, luce: f0, luceNome: NOMI_LUCE[f0],
    luna: { alt: l.alt, az: l.az, punto: puntoCardinale(l.az), sopra: lunaSopra, illum: f.illum, nome: f.nome, crescente: f.crescente } };
}

const API = { nomeFase, sole, fmt, TZ_INDIA, luce, luna, stelle, faseLuna, altAzLuna, posLuna, dataSuccessiva, NOMI_FASE, altAzSole, momento, fasciaLuce, puntoCardinale };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Astro = API;
})(typeof window !== "undefined" ? window : globalThis);
