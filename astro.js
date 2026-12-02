/* astro.js · alba, tramonto e crepuscolo calcolati sul telefono, senza rete (formule NOAA, precisione circa 1 minuto alle latitudini dell'India).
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
const API = { sole, fmt, TZ_INDIA };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Astro = API;
})(typeof window !== "undefined" ? window : globalThis);
