/* meteo.js · previsioni dalle 7 citta' del viaggio, con Open-Meteo (gratuito, senza chiave).
   - Ogni volta che c'e' rete (apertura dell'app, ritorno in primo piano, rete che torna) scarica le previsioni e le salva sul telefono: senza rete si vede l'ultimo salvataggio, con la data.
   - Al massimo una richiesta ogni 30 minuti (10 minuti dopo un errore); «Aggiorna ora» salta l'attesa.
   - Invia SOLO le coordinate delle 7 citta' del programma (mai la posizione del telefono ne' dati personali). L'account ospite non lo usa.
   - Un errore o una risposta strana NON cancellano mai le previsioni buone gia' salvate.
   - Le previsioni coprono circa 16 giorni: per le date piu' lontane non c'e' niente da mostrare, e l'app lo dice.
   Dati meteo: Open-Meteo.com (licenza CC BY 4.0). */
(function (root) {
"use strict";
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const CITTA = ["Delhi", "Jaisalmer", "Jodhpur", "Udaipur", "Jaipur", "Agra", "Varanasi"];
const BASE = "https://api.open-meteo.com/v1/forecast", GIORNI_PREV = 16, CH = "meteo.cache";
const PERIODO = 30 * 60000, RITENTA = 10 * 60000, VECCHIA = 24 * 3600000, TIMEOUT = 10000;
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"], GG = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

function urlPrevisioni() {
  const la = CITTA.map(c => O.CITTA[c][0]).join(","), lo = CITTA.map(c => O.CITTA[c][1]).join(",");
  return BASE + "?latitude=" + la + "&longitude=" + lo + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=" + encodeURIComponent("Asia/Kolkata") + "&forecast_days=" + GIORNI_PREV;
}
/* risposta di Open-Meteo (un elenco, una voce per citta' nell'ordine richiesto) -> { citta: { "2027-01-06": { tmin, tmax, code, pioggia } } }, solo i giorni del viaggio. null se non e' fatta come ci si aspetta. */
function leggiRisposta(j) {
  const lista = Array.isArray(j) ? j : null; if (!lista || lista.length !== CITTA.length) return null;
  const out = {};
  for (let i = 0; i < CITTA.length; i++) {
    const d = lista[i] && lista[i].daily; if (!d || !Array.isArray(d.time)) return null;
    const g = {};
    d.time.forEach((t, k) => {
      if (typeof t !== "string" || t < O.PARTENZA || t > O.RITORNO) return;
      const tmax = d.temperature_2m_max && d.temperature_2m_max[k], tmin = d.temperature_2m_min && d.temperature_2m_min[k], code = d.weather_code && d.weather_code[k], pp = d.precipitation_probability_max && d.precipitation_probability_max[k];
      if (!Number.isFinite(tmax) || !Number.isFinite(tmin) || tmax < tmin || tmax > 60 || tmin < -30) return;
      g[t] = { tmin: Math.round(tmin), tmax: Math.round(tmax), code: Number.isInteger(code) ? code : null, pioggia: Number.isFinite(pp) ? Math.round(pp) : null };
    });
    out[CITTA[i]] = g;
  }
  return out;
}
/* codice meteo WMO -> parole. «nebbia» = 45/48. Il codice del giorno e' il piu' grave della giornata. */
function etichetta(c) {
  if (!Number.isInteger(c)) return { testo: "", nebbia: false, pioggia: false };
  if (c === 0) return { testo: "sereno", nebbia: false, pioggia: false };
  if (c === 1) return { testo: "poche nuvole", nebbia: false, pioggia: false };
  if (c === 2) return { testo: "nuvoloso", nebbia: false, pioggia: false };
  if (c === 3) return { testo: "coperto", nebbia: false, pioggia: false };
  if (c === 45 || c === 48) return { testo: "nebbia", nebbia: true, pioggia: false };
  if (c >= 51 && c <= 57) return { testo: "pioggerella", nebbia: false, pioggia: true };
  if (c >= 61 && c <= 67) return { testo: "pioggia", nebbia: false, pioggia: true };
  if (c >= 71 && c <= 77) return { testo: "neve", nebbia: false, pioggia: true };
  if (c >= 80 && c <= 82) return { testo: "rovesci", nebbia: false, pioggia: true };
  if (c === 85 || c === 86) return { testo: "neve a tratti", nebbia: false, pioggia: true };
  if (c >= 95 && c <= 99) return { testo: "temporale", nebbia: false, pioggia: true };
  return { testo: "", nebbia: false, pioggia: false };
}
function testoGiorno(d) {
  if (!d) return ""; const e = etichetta(d.code);
  return d.tmin + "–" + d.tmax + " °C" + (e.testo ? " · " + e.testo : "") + (d.pioggia != null && d.pioggia >= 40 && !e.pioggia ? " · pioggia " + d.pioggia + "%" : "");
}
/* da quando c'e' la previsione per quel giorno: 15 giorni prima ("gg/mm") */
function disponibileDa(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso)); if (!m) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]) - (GIORNI_PREV - 1) * 86400000);
  return String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0");
}
function etichettaGiorno(iso) { const d = new Date(iso + "T00:00:00Z"); return GG[d.getUTCDay()] + " " + String(d.getUTCDate()).padStart(2, "0") + "." + String(d.getUTCMonth() + 1).padStart(2, "0"); }
function quandoIst(ms) { const s = new Date(ms + 330 * 60000).toISOString(); return s.slice(8, 10) + "." + s.slice(5, 7) + " alle " + s.slice(11, 16); }

function crea(o) {
  const ls = o.ls, fetchF = o.fetch, adesso = o.adesso || Date.now, online = o.online || (() => true), ospite = o.ospite || (() => false), Ctl = o.AbortController || null;
  let cache = carica(), inCorso = false, ultimo = 0, errore = "";
  const ascoltatori = [];
  function carica() { try { const v = JSON.parse(ls.getItem(CH)); if (v && typeof v === "object" && Number.isFinite(v.ts) && v.citta && typeof v.citta === "object") return v; } catch {} return null; }
  function salva() { try { ls.setItem(CH, JSON.stringify(cache)); } catch {} }
  const avvisa = () => ascoltatori.forEach(f => { try { f(); } catch (e) { console.log(e); } });
  async function aggiorna(opz) {
    const forza = !!(opz && opz.forza), t = adesso();
    if (inCorso || ospite() || !online() || !fetchF) return { stato: "saltato" };
    if (!forza) { if (cache && t - cache.ts < PERIODO) return { stato: "fresco" }; if (t - ultimo < RITENTA) return { stato: "attesa" }; }
    inCorso = true; ultimo = t; let esito;
    try {
      const ctl = Ctl ? new Ctl() : null, tm = ctl ? setTimeout(() => ctl.abort(), TIMEOUT) : null; let r;
      try { r = await fetchF(urlPrevisioni(), { signal: ctl ? ctl.signal : undefined }); } finally { if (tm) clearTimeout(tm); }
      if (!r || !r.ok) throw new Error("risposta " + (r ? r.status : "assente"));
      const dati = leggiRisposta(await r.json()); if (!dati) throw new Error("risposta non valida");
      cache = { ts: t, citta: dati }; salva(); errore = ""; esito = { stato: "ok" };
    } catch (e) { errore = String(e && e.message || e); esito = { stato: "errore", errore }; }
    inCorso = false; avvisa(); return esito;
  }
  /* «Delhi 9–22 °C · nebbia» per la data (le citta' del giorno: mattina e sera; una sola se coincidono). "" se non c'e' */
  function testoPerData(iso) {
    const r = O.perData(iso); if (!r || !cache) return "";
    const cc = [...new Set([r.mattina, r.sera].filter(Boolean))], pezzi = [];
    for (const c of cc) { const d = cache.citta[c] && cache.citta[c][iso]; if (d) pezzi.push((cc.length > 1 ? c + " " : "") + testoGiorno(d)); }
    return pezzi.join(" · ");
  }
  /* i giorni di una citta' per cui c'e' la previsione: [{ d, testo }] in ordine di data */
  function perCitta(c) { const g = cache && cache.citta[c]; return g ? Object.keys(g).sort().map(d => ({ d, testo: testoGiorno(g[d]) })) : []; }
  return { aggiorna, testoPerData, perCitta, dati: () => cache, errore: () => errore, inCorso: () => inCorso, vecchia: () => !cache || adesso() - cache.ts > VECCHIA, onCambia: f => { ascoltatori.push(f); } };
}
const API = { CITTA, GIORNI_PREV, PERIODO, RITENTA, VECCHIA, TIMEOUT, urlPrevisioni, leggiRisposta, etichetta, testoGiorno, disponibileDa, etichettaGiorno, quandoIst, crea };

if (typeof module !== "undefined" && module.exports) module.exports = API;
else {
  const doc = root.document, M = crea({ ls: root.localStorage, fetch: root.fetch ? (u, o) => root.fetch(u, o) : null, AbortController: root.AbortController, online: () => !(root.navigator && root.navigator.onLine === false), ospite: () => !!(root.Sync && root.Sync.ospite && root.Sync.ospite()) });
  Object.assign(M, { CITTA, disponibileDa, etichettaGiorno, quandoIst, testoGiorno, etichetta, crea });
  root.Meteo = M;
  if (doc) { setTimeout(() => M.aggiorna(), 3000); doc.addEventListener("visibilitychange", () => { if (!doc.hidden) M.aggiorna(); }); root.addEventListener("online", () => M.aggiorna()); setInterval(() => { if (!doc.hidden) M.aggiorna(); }, 30 * 60000); }
}
})(typeof window !== "undefined" ? window : globalThis);
