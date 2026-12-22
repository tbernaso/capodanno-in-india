/* aria.js · qualità dell'aria di adesso nelle 7 città, con Open-Meteo (dati CAMS ENSEMBLE, gratuito, senza chiave).
   Invia SOLO le coordinate delle città del programma. Si scarica solo nei giorni del viaggio; l'ospite non lo usa.
   Un errore non cancella il dato salvato; dopo 6 ore il dato non si mostra più (l'aria cambia in fretta). */
(function (root) {
"use strict";
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const CITTA = ["Delhi", "Jaisalmer", "Jodhpur", "Udaipur", "Jaipur", "Agra", "Varanasi"];
const BASE = "https://air-quality-api.open-meteo.com/v1/air-quality", CH = "aria.cache", PERIODO = 60 * 60000, RITENTA = 10 * 60000, SCADE = 6 * 3600000, TIMEOUT = 10000;
const url = () => BASE + "?latitude=" + CITTA.map(c => O.CITTA[c][0]).join(",") + "&longitude=" + CITTA.map(c => O.CITTA[c][1]).join(",") + "&current=us_aqi,pm2_5&timezone=" + encodeURIComponent("Asia/Kolkata");
/* indice US AQI -> parole */
const livello = n => n <= 50 ? "buona" : n <= 100 ? "discreta" : n <= 150 ? "insalubre per chi è sensibile" : n <= 200 ? "insalubre" : n <= 300 ? "molto insalubre" : "pericolosa";
function leggi(j) {
  if (!Array.isArray(j) || j.length !== CITTA.length) return null;
  const out = {};
  j.forEach((x, i) => { const c = x && x.current; if (c && Number.isFinite(c.us_aqi) && c.us_aqi >= 0 && c.us_aqi <= 1000) out[CITTA[i]] = { aqi: Math.round(c.us_aqi), ora: typeof c.time === "string" ? c.time.slice(11, 16) : "" }; });
  return Object.keys(out).length ? out : null;
}
function crea(o) {
  const adesso = o.adesso || Date.now; let cache = null, inCorso = false, ultimo = -Infinity; const ascoltatori = [];
  try { const v = JSON.parse(o.ls.getItem(CH)); if (v && Number.isFinite(v.ts) && v.citta) cache = v; } catch {}
  async function aggiorna() {
    const t = adesso(), oggi = O.dataIst(t);
    if (inCorso || !o.fetch || (o.ospite && o.ospite()) || (o.online && !o.online()) || oggi < O.PARTENZA || oggi > O.RITORNO) return "saltato";
    if ((cache && t - cache.ts < PERIODO) || t - ultimo < RITENTA) return "fresco";
    inCorso = true; ultimo = t; let esito = "errore";
    const ctl = typeof AbortController === "function" ? new AbortController() : null, tm = ctl ? setTimeout(() => ctl.abort(), TIMEOUT) : null;
    try { const r = await o.fetch(url(), { signal: ctl ? ctl.signal : undefined }), dati = r && r.ok ? leggi(await r.json()) : null;
      if (dati) { cache = { ts: t, citta: dati }; try { o.ls.setItem(CH, JSON.stringify(cache)); } catch {} esito = "ok"; } } catch {}
    finally { if (tm) clearTimeout(tm); inCorso = false; }
    if (esito === "ok") ascoltatori.forEach(f => f());
    return esito;
  }
  /* «AQI 284 · molto insalubre (ore 14:30)», "" se manca o è vecchio */
  function testo(citta, ms) {
    const d = cache && cache.citta[citta]; if (!d || (Number.isFinite(ms) ? ms : adesso()) - cache.ts > SCADE) return "";
    return "AQI " + d.aqi + " · " + livello(d.aqi) + (d.ora ? " (ore " + d.ora + ")" : "");
  }
  return { aggiorna, testo, onCambia: f => { ascoltatori.push(f); } };
}
const API = { CITTA, SCADE, url, livello, leggi, crea };
if (typeof module !== "undefined" && module.exports) module.exports = API;
else {
  const doc = root.document, A = crea({ ls: root.localStorage, fetch: root.fetch ? (u, x) => root.fetch(u, x) : null, online: () => !(root.navigator && root.navigator.onLine === false), ospite: () => !!(root.Sync && root.Sync.ospite && root.Sync.ospite()) });
  root.Aria = A;
  if (doc) { A.onCambia(() => doc.dispatchEvent(new root.CustomEvent("riservato"))); setTimeout(() => A.aggiorna(), 3500); doc.addEventListener("visibilitychange", () => { if (!doc.hidden) A.aggiorna(); }); root.addEventListener("online", () => A.aggiorna()); }
}
})(typeof window !== "undefined" ? window : globalThis);
