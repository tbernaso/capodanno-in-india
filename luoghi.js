/* luoghi.js · nome del posto (punto di interesse, quartiere, citta') a partire dalla posizione, con OpenStreetMap (Nominatim).
   - Parte solo quando c'e' rete e solo per le posizioni che si vedono nelle schermate; al massimo una richiesta al secondo.
   - Invia SOLO latitudine e longitudine, arrotondate a 4 decimali (circa 11 m). Mai titoli, testi, nomi o identificativi.
   - Il risultato resta su questo telefono (localStorage): non cambia i ricordi e non passa dalla sincronizzazione.
   - Senza rete, o con l'interruttore spento, le schermate usano il nome offline (Motore.luogoVicino). Nessun errore arriva alle schermate. */
(function (root) {
"use strict";
const cfg = { url: "https://nominatim.openstreetmap.org", gap: 1100, pausa: 120000, pausa429: 600000, max: 800, coda: 150, timeout: 10000, lung: 70 };
const CH_C = "luoghi.cache", CH_A = "luoghi.attivo";
const ls = {
  get(k) { try { const v = root.localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let cache = ls.get(CH_C); if (!cache || typeof cache !== "object" || Array.isArray(cache)) cache = {};
for (const k of Object.keys(cache)) { const e = cache[k]; if (!Array.isArray(e) || !(e[0] === null || typeof e[0] === "string")) delete cache[k]; }
let attivo = ls.get(CH_A) !== false;
const coda = [], inCoda = new Set(), ascoltatori = [];
let inCorso = false, ultimo = 0, fermoFino = 0, fino429 = 0, tm = null;

const arr = n => Number(n).toFixed(4);
const valida = p => !!p && typeof p.lat === "number" && typeof p.lon === "number" && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;
const chiave = p => valida(p) ? arr(p.lat) + "," + arr(p.lon) : null;
const pulisci = s => typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "";
const primo = (a, chiavi) => { for (const k of chiavi) { const v = pulisci(a[k]); if (v && v !== "yes") return v; } return ""; };

/* risposta di Nominatim -> "punto di interesse, quartiere, citta'" (solo le parti che ci sono) */
function etichetta(j) {
  if (!j || typeof j !== "object" || j.error) return null;
  const a = j.address && typeof j.address === "object" ? j.address : {};
  const POI = ["tourism", "historic", "amenity", "leisure", "shop", "railway", "aeroway", "man_made", "natural", "office"];
  let poi = POI.includes(j.category) ? pulisci(j.name) : "";
  if (!poi && j.category === "building") poi = pulisci(j.name);
  if (!poi) poi = primo(a, POI);
  const zona = primo(a, ["neighbourhood", "quarter", "suburb", "city_district", "borough"]);
  const citta = primo(a, ["city", "town", "village", "municipality", "county"]);
  const resto = primo(a, ["road", "state_district", "state", "country"]);
  const parti = (poi ? [poi, zona, citta] : zona ? [zona, citta] : [citta || resto]).filter(Boolean).filter((x, i, l) => l.indexOf(x) === i);
  let t = parti.join(", ");
  if (t.length > cfg.lung) t = t.slice(0, cfg.lung - 1).trimEnd() + "…";
  return t || null;
}
function notifica(k, label) {
  ascoltatori.forEach(f => { try { f(k, label); } catch (e) { console.log(e); } });
  try { if (root.document && root.CustomEvent) root.document.dispatchEvent(new root.CustomEvent("luoghi", { detail: { key: k, label } })); } catch {}
}
function scrivi(k, label) {
  cache[k] = [label || null, Date.now()];
  const ch = Object.keys(cache);
  if (ch.length > cfg.max) ch.sort((x, y) => cache[x][1] - cache[y][1]).slice(0, ch.length - cfg.max).forEach(x => { delete cache[x]; });
  ls.set(CH_C, cache); if (label) notifica(k, label);
}
const url = e => `${cfg.url}/reverse?format=jsonv2&lat=${e.lat}&lon=${e.lon}&zoom=18&addressdetails=1&accept-language=it,en`;
function programma() {
  if (tm || inCorso || !attivo || !coda.length) return;
  if (root.navigator && root.navigator.onLine === false) return;        // senza rete si aspetta l'evento "online"
  const attesa = Math.max(0, ultimo + cfg.gap - Date.now(), fermoFino - Date.now(), fino429 - Date.now());
  tm = setTimeout(() => { tm = null; passo(); }, attesa);
}
async function passo() {
  if (!attivo) { coda.length = 0; inCoda.clear(); return; }
  const e = coda.shift(); if (!e) return;
  if (e.k in cache) { inCoda.delete(e.k); programma(); return; }          /* nel frattempo il nome e' arrivato: niente richiesta inutile */
  inCorso = true; ultimo = Date.now();                                    /* la chiave resta in "inCoda" (inVolo) finche' la richiesta non e' finita: chi la chiede ancora non ne fa partire un'altra */
  let esito = "ok";
  try {
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null, t = setTimeout(() => { if (ctl) ctl.abort(); }, cfg.timeout);
    let r; try { r = await root.fetch(url(e), { headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined }); } finally { clearTimeout(t); }
    if (r.status === 429) esito = "429"; else if (!r.ok) esito = "errore"; else scrivi(e.k, etichetta(await r.json()));
  } catch { esito = "rete"; }
  inCorso = false;
  if (esito !== "ok" && attivo && coda.length < cfg.coda) coda.unshift(e); else inCoda.delete(e.k);   /* se e' fallita si riprova piu' tardi, in testa alla coda */
  if (esito === "429") fino429 = Date.now() + cfg.pausa429; else if (esito !== "ok") fermoFino = Date.now() + cfg.pausa;
  programma();
}
/* nome del posto se gia' noto (altrimenti null e, se serve, parte la ricerca) */
function nome(pos) {
  const k = chiave(pos); if (!k) return null;
  const e = cache[k]; if (e) return e[0];
  chiedi(pos); return null;
}
function chiedi(pos) {
  const k = chiave(pos); if (!k || !attivo || k in cache || inCoda.has(k) || coda.length >= cfg.coda) return;
  coda.push({ k, lat: arr(pos.lat), lon: arr(pos.lon) }); inCoda.add(k); programma();
}
function abilita(b) { attivo = !!b; ls.set(CH_A, attivo); if (!attivo) { coda.length = 0; inCoda.clear(); clearTimeout(tm); tm = null; } else programma(); }
function azzera() { cache = {}; ls.set(CH_C, cache); }
if (root.addEventListener) root.addEventListener("online", () => { fermoFino = 0; programma(); });
root.Luoghi = { nome, chiave, chiedi, abilita, azzera, configura: o => Object.assign(cfg, o || {}), onCambio: f => { ascoltatori.push(f); },
  get attivo() { return attivo; }, stato: () => ({ attivo, nomi: Object.keys(cache).length, inCoda: coda.length }), _etichetta: etichetta };
})(typeof window !== "undefined" ? window : globalThis);
