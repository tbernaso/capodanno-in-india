/* sync.js · sincronizzazione con Supabase. Sta SOPRA dati.js: i dati restano sempre sul telefono (offline per primo),
   questo file li copia online e porta qui quelli degli altri. Non usa librerie esterne: solo fetch.
   Regole di sicurezza:
   - non blocca e non cambia mai il salvataggio locale; ogni errore finisce nello stato, mai in un'eccezione verso le schermate;
   - non cancella nulla, ne' qui ne' online;
   - e' idempotente: si puo' rilanciare quante volte si vuole (stessa regola dei conflitti del database: versione piu' alta, poi modifica piu' recente);
   - "cosa e' da inviare" si ricava confrontando i dati locali con quello che risulta gia' sincronizzato: niente coda che si puo' perdere.
   Stati: off (non configurata) · accesso (serve l'accesso) · in-corso · ok · attesa (modifiche da inviare) · offline · errore. */
(function (root) {
"use strict";
const D = root.Dati, M = root.Motore;
if (!D) return;
const CH_SESS = "sync.sessione", CH_STATO = "sync.stato", CH_SBL = "sync.sbloccato", CH_RUOLO = "sync.ruolo", CH_RIS = "sync.riservato";
const T_RETE = 20000, T_FILE = 90000, T_VIDEO = 300000, PAGINA = 500, SOVRAPP = 60000, MAX_SCARICHI = 6, LOTTO = 40, PERIODO = 60000, ATTESA_MOD = 2500;
const cfg = { url: "", anonKey: "", auto: true };
const ls = {
  get(k) { try { const v = root.localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { root.localStorage.removeItem(k); } catch {} }
};
const estensioni = [];          // moduli aggiuntivi (documenti): ognuno puo' avere giro(api), attesa(), esci()
const vuoto = () => ({ voci: {}, log: {}, imp: {}, media: {}, curVoci: null, curLog: null, ultimaOk: 0 });
let sess = ls.get(CH_SESS), sy = Object.assign(vuoto(), ls.get(CH_STATO) || {});
/* Ruolo: lo decide chi amministra il progetto (app_metadata.ruolo dell'account) e viaggia nel token di accesso. "ospite" = sola lettura, solo Piano e Diario.
   Nessun ruolo = uno dei tre viaggiatori. Il ruolo si ricorda anche quando la sessione scade, cosi' un telefono ospite non diventa mai "viaggiatore". */
function ruoloDa(tok) {
  try { const p = String(tok).split("."); if (p.length !== 3) return ""; const s = root.atob(p[1].replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - p[1].length % 4) % 4)), m = /"app_metadata"\s*:\s*\{[^}]*"ruolo"\s*:\s*"([^"]*)"/.exec(s); return m ? m[1].trim().toLowerCase() : ""; } catch { return ""; }
}
const ruoloCorrente = () => sess ? ruoloDa(sess.access_token) : (ls.get(CH_RUOLO) || "");
const ospite = () => ruoloCorrente() === "ospite";
if (sess) { ls.set(CH_RUOLO, ruoloDa(sess.access_token)); if (ls.get(CH_SBL) !== true) ls.set(CH_SBL, true); }   // una sessione di una versione precedente sblocca da sola
/* L'app si apre solo dopo il primo accesso su questo telefono; da allora non si richiude piu' da sola (nemmeno con la sessione scaduta o senza rete). Si richiude solo con "Esci". */
const sbloccato = () => !configurato() || !!sess || ls.get(CH_SBL) === true;
const salvaSy = () => ls.set(CH_STATO, sy);
const st = { stato: "attesa", errore: "", inCorso: false };
const osservatori = [], rifiutate = new Set(), senzaFile = new Set(), scartati = new Set(), modelliNo = new Set(), videoNo = new Set();   // modelliNo: modelli 3D che il server non accetta (script SQL non eseguito, file troppo grande): non si riprova finche' l'app non si riapre
let corsa = null, daRifare = false, mioImport = 0, avviato = false, tm = null;

class ErroreRete extends Error {}
class ErroreAccesso extends Error {}
class ErroreServer extends Error { constructor(m, status) { super(m); this.status = status; } }
const errServer = r => new ErroreServer((r.dati && (r.dati.message || r.dati.msg || r.dati.error)) || ("errore " + r.status), r.status);

/* ---------- rete ---------- */
async function chiama(percorso, o = {}) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), o.timeout || T_RETE);
  const h = Object.assign({ apikey: cfg.anonKey }, o.headers || {});
  if (o.token) h.Authorization = "Bearer " + o.token;
  try {
    const r = await fetch(cfg.url + percorso, { method: o.metodo || "GET", headers: h, body: o.corpo, signal: ctl.signal });
    let dati = null;
    if (o.come === "buf" && r.ok) dati = await r.arrayBuffer();
    else { const tx = await r.text(); try { dati = tx ? JSON.parse(tx) : null; } catch { dati = tx; } }
    return { ok: r.ok, status: r.status, dati };
  } catch (e) { throw new ErroreRete(e && e.name === "AbortError" ? "tempo scaduto" : "nessuna rete"); }
  finally { clearTimeout(t); }
}
function salvaSess(d, email) {
  sess = { access_token: d.access_token, refresh_token: d.refresh_token, scade: Date.now() + (d.expires_in || 3600) * 1000, email: email || (sess && sess.email) || "" };
  ls.set(CH_SESS, sess); ls.set(CH_RUOLO, ruoloDa(d.access_token));
}
let rinnovando = null;
async function rinnova() {
  if (!sess || !sess.refresh_token) throw new ErroreAccesso("serve l'accesso");
  if (rinnovando) return rinnovando;
  rinnovando = (async () => {
    const r = await chiama("/auth/v1/token?grant_type=refresh_token", { metodo: "POST", headers: { "Content-Type": "application/json" }, corpo: JSON.stringify({ refresh_token: sess.refresh_token }) });
    if (r.ok && r.dati && r.dati.access_token) { salvaSess(r.dati); return; }
    if (r.status === 400 || r.status === 401 || r.status === 403) { sess = null; ls.del(CH_SESS); throw new ErroreAccesso("la sessione è scaduta: serve l'accesso"); }
    throw errServer(r);
  })();
  try { await rinnovando; } finally { rinnovando = null; }
}
async function conToken(percorso, o = {}) {
  if (!sess) throw new ErroreAccesso("serve l'accesso");
  if (sess.scade - Date.now() < 60000) await rinnova();
  let r = await chiama(percorso, Object.assign({}, o, { token: sess.access_token }));
  if (r.status === 401) { await rinnova(); r = await chiama(percorso, Object.assign({}, o, { token: sess.access_token })); if (r.status === 401) throw new ErroreAccesso("accesso non valido"); }
  return r;
}
async function leggiRest(tab, query) { const r = await conToken(`/rest/v1/${tab}?${query}`, { headers: { Accept: "application/json" } }); if (!r.ok) throw errServer(r); return Array.isArray(r.dati) ? r.dati : []; }
const scriviRest = (tab, righe, conflitto, modo) => conToken(`/rest/v1/${tab}?on_conflict=${conflitto}`, { metodo: "POST", headers: { "Content-Type": "application/json", Prefer: `resolution=${modo},return=minimal` }, corpo: JSON.stringify(righe) });

/* ---------- conversioni ---------- */
function bufToB64(buf) { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return root.btoa(s); }
function dataUrlToBlob(du) { const bin = root.atob(du.slice(du.indexOf(",") + 1)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: "image/jpeg" }); }
const indietro = s => { const t = Date.parse(String(s).replace(/(\.\d{3})\d+/, "$1")); return Number.isFinite(t) ? new Date(t - SOVRAPP).toISOString() : s; };
const pacchetto = parti => Object.assign({ app: D.FORMATO, voci: [], log: [], impostazioni: {}, foto: [], audio: [], modelli: [], video: [] }, parti);
async function importa(p) { mioImport++; try { return await D.importa(p); } finally { mioImport--; } }
const giaEsiste = r => r.status === 409 || (r.dati && (String(r.dati.statusCode) === "409" || /duplicate|already exists/i.test(JSON.stringify(r.dati))));
const nonTrovato = r => r.status === 404 || (r.dati && String(r.dati.statusCode) === "404");

/* ---------- cosa c'e' da inviare ---------- */
const uguale = (a, v, u) => !!a && a[0] === v && a[1] === u;
const sincronizzabile = v => !!v && !v.demo;
const voceAttesa = () => D.voci().filter(v => sincronizzabile(v) && !uguale(sy.voci[v.id], v.version, v.updatedAt) && !rifiutate.has(v.id + ":" + v.version));
const logAttesa = () => D.log().filter(e => !sy.log[e.id] && !(e.dopo && e.dopo.demo));
const impAttesa = () => Object.entries(D.impTutte()).filter(([k, v]) => sy.imp[k] !== v.updatedAt);
function mediaElenco() {
  const out = [], vive = D.voci().filter(sincronizzabile), tutti = v => M.allegatiDi(v);      // v64: i campi storici (photo, audio, model, video) e la lista «media», tutti insieme
  for (const v of vive) for (const x of tutti(v)) { if (x.k === "foto") out.push({ tipo: "foto", id: x.id, v }); else if (x.k === "audio") out.push({ tipo: "audio", id: x.id, v }); else if (x.prev && x.prev.id) out.push({ tipo: "foto", id: x.prev.id, v }); }
  for (const v of vive) for (const x of tutti(v)) if (x.k === "modello") out.push({ tipo: "modello", id: x.id, v });      // i modelli (pesanti) vengono dopo tutto il resto
  for (const v of vive) for (const x of tutti(v)) if (x.k === "video") out.push({ tipo: "video", id: x.id, v });         // i video (i piu' pesanti) vengono per ultimi
  return out;
}
const mediaAttesa = () => mediaElenco().filter(m => !sy.media[m.id] && !senzaFile.has(m.id) && !scartati.has(m.id) && !modelliNo.has(m.id) && !videoNo.has(m.id));
const calcolaAttesa = () => ospite() ? 0 : voceAttesa().length + logAttesa().length + impAttesa().length + mediaAttesa().length + estensioni.reduce((n, x) => n + (x.attesa ? x.attesa() : 0), 0);
const configurato = () => !!(cfg.url && cfg.anonKey);

/* ---------- scaricare ---------- */
async function scaricaVoci() {
  let pag = sy.curVoci, ultimo = null;
  for (let n = 0; n < 200; n++) {
    const righe = await leggiRest("voci", "select=*&order=server_at.asc&limit=" + PAGINA + (pag ? "&server_at=gt." + encodeURIComponent(pag) : ""));
    if (!righe.length) break;
    const nuove = righe.filter(r => !uguale(sy.voci[r.id], r.version, r.updated_at));
    if (nuove.length) await importa(pacchetto({ voci: nuove.map(r => r.data) }));
    const locali = new Set(D.voci().map(v => v.id));
    for (const r of righe) if (locali.has(r.id)) sy.voci[r.id] = [r.version, r.updated_at];
    ultimo = pag = righe[righe.length - 1].server_at;
    if (righe.length < PAGINA) break;
  }
  if (ultimo) sy.curVoci = indietro(ultimo);
  salvaSy();
}
async function scaricaLog() {
  let pag = sy.curLog, ultimo = null;
  for (let n = 0; n < 200; n++) {
    const righe = await leggiRest("registro", "select=*&order=server_at.asc&limit=" + PAGINA + (pag ? "&server_at=gt." + encodeURIComponent(pag) : ""));
    if (!righe.length) break;
    const nuove = righe.filter(r => !sy.log[r.id]);
    if (nuove.length) await importa(pacchetto({ log: nuove.map(r => r.data) }));
    righe.forEach(r => { sy.log[r.id] = 1; });
    ultimo = pag = righe[righe.length - 1].server_at;
    if (righe.length < PAGINA) break;
  }
  if (ultimo) sy.curLog = indietro(ultimo);
  salvaSy();
}
async function scaricaImp() {
  const righe = await leggiRest("impostazioni", "select=*&order=server_at.asc"), nuove = righe.filter(r => sy.imp[r.k] !== r.updated_at);
  if (nuove.length) await importa(pacchetto({ impostazioni: Object.fromEntries(nuove.map(r => [r.k, r.data])) }));
  nuove.forEach(r => { sy.imp[r.k] = r.updated_at; });
  salvaSy();
}

/* ---------- contenuti riservati (Kit): solo i viaggiatori, mai l'ospite ---------- */
function notificaRis() { try { if (root.document && root.CustomEvent) root.document.dispatchEvent(new root.CustomEvent("riservato")); } catch {} }
async function scaricaRiservato() {
  let righe;
  try { righe = await leggiRest("riservato", "select=*&order=updated_at.asc"); }
  catch (e) { if (e instanceof ErroreServer && (e.status === 404 || e.status === 400)) return; throw e; }       // tabella non ancora creata: non blocca il resto
  const cur = ls.get(CH_RIS) || {}; let cambiato = false;
  for (const r of righe) if (r && typeof r.id === "string" && r.data && typeof r.data === "object" && JSON.stringify(cur[r.id]) !== JSON.stringify(r.data)) { cur[r.id] = r.data; cambiato = true; }
  if (cambiato) { ls.set(CH_RIS, cur); notificaRis(); }
}

/* ---------- foto e audio ---------- */
async function inviaMedia(m, rec) {
  const foto = m.tipo === "foto", percorso = `${m.tipo}/${encodeURIComponent(m.id)}`;
  const mime = foto ? "image/jpeg" : m.tipo === "modello" ? "application/octet-stream" : rec.mime, corpo = foto ? dataUrlToBlob(rec.data) : new Blob([rec.buf], { type: mime });
  const r = await conToken(`/storage/v1/object/media/${percorso}`, { metodo: "POST", headers: { "Content-Type": mime, "x-upsert": "false" }, corpo, timeout: m.tipo === "video" ? T_VIDEO : T_FILE });
  if (!r.ok && !giaEsiste(r)) throw errServer(r);
  const riga = { id: m.id, tipo: m.tipo, ref: rec.ref || m.v.id, mime, bytes: rec.bytes, by: rec.by, at: rec.at };
  if (foto) { riga.w = rec.w; riga.h = rec.h; } else if (m.tipo === "audio") riga.dur = rec.dur; else if (m.tipo === "video") { riga.dur = rec.dur; riga.w = rec.w; riga.h = rec.h; }
  const r2 = await scriviRest("media", [riga], "id", "ignore-duplicates");
  if (!r2.ok) throw errServer(r2);
  sy.media[m.id] = 1; senzaFile.delete(m.id); salvaSy();
}
async function scaricaMedia(m) {
  const rr = await conToken(`/rest/v1/media?id=eq.${encodeURIComponent(m.id)}&select=*`, { headers: { Accept: "application/json" } });
  if (!rr.ok) throw errServer(rr);
  const riga = Array.isArray(rr.dati) ? rr.dati[0] : null; if (!riga) return false;           // l'altro telefono non l'ha ancora caricato
  const f = await conToken(`/storage/v1/object/authenticated/media/${m.tipo}/${encodeURIComponent(m.id)}`, { come: "buf", timeout: m.tipo === "video" ? T_VIDEO : T_FILE });
  if (!f.ok) { if (nonTrovato(f)) return false; throw errServer(f); }
  if (m.tipo === "video") {
    const vi = M.allegatiDi(m.v).find(x => x.k === "video" && x.id === m.id) || {};
    await importa(pacchetto({ video: [{ id: m.id, buf: f.dati, mime: riga.mime || vi.mime, dur: Number(riga.dur != null ? riga.dur : vi.dur), w: riga.w || vi.w, h: riga.h || vi.h, bytes: riga.bytes, at: riga.at, by: riga.by, ref: riga.ref }] }));
  } else if (m.tipo === "modello") {
    const mo = M.allegatiDi(m.v).find(x => x.k === "modello" && x.id === m.id) || {};
    await importa(pacchetto({ modelli: [{ id: m.id, buf: f.dati, tipo: mo.tipo, nome: mo.nome, bytes: riga.bytes, at: riga.at, by: riga.by, ref: riga.ref }] }));
  } else if (m.tipo === "foto") {
    const p = (a => a ? (a.k === "foto" ? a : a.prev) : {})(M.allegatiDi(m.v).find(x => x.id === m.id || (x.prev && x.prev.id === m.id))) || {};
    await importa(pacchetto({ foto: [{ id: m.id, data: "data:image/jpeg;base64," + bufToB64(f.dati), thumb: null, w: riga.w || p.w, h: riga.h || p.h, bytes: riga.bytes, at: riga.at, by: riga.by, ref: riga.ref }] }));
  } else {
    await importa(pacchetto({ audio: [{ id: m.id, mime: riga.mime, dur: Number(riga.dur), bytes: riga.bytes, at: riga.at, by: riga.by, ref: riga.ref, b64: bufToB64(f.dati) }] }));
  }
  const ok = m.tipo === "foto" ? await D.foto(m.id) : m.tipo === "modello" ? await D.modello(m.id) : m.tipo === "video" ? await D.video(m.id) : await D.audio(m.id);
  if (!ok) { scartati.add(m.id); return false; }
  sy.media[m.id] = 1; senzaFile.delete(m.id); salvaSy(); return true;
}
async function giroMedia() {
  let scaricati = 0;
  for (const m of mediaElenco()) {
    if (sy.media[m.id] || scartati.has(m.id) || modelliNo.has(m.id) || videoNo.has(m.id)) continue;
    const rec = m.tipo === "foto" ? await D.foto(m.id) : m.tipo === "modello" ? await D.modello(m.id) : m.tipo === "video" ? await D.video(m.id) : await D.audio(m.id);
    if (rec) {
      if (ospite()) { sy.media[m.id] = 1; continue; }                                            // l'ospite non carica niente
      if (m.tipo !== "modello" && m.tipo !== "video") { await inviaMedia(m, rec); continue; }
      try { await inviaMedia(m, rec); }
      catch (e) { if (e instanceof ErroreServer && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 429) (m.tipo === "video" ? videoNo : modelliNo).add(m.id); else throw e; }   // il server non lo vuole: non deve fermare tutto il resto
      continue;
    }
    if (m.v.deleted) { senzaFile.add(m.id); continue; }
    if (scaricati >= MAX_SCARICHI) { daRifare = true; continue; }                               // il resto al prossimo giro
    scaricati++;
    if (!(await scaricaMedia(m))) senzaFile.add(m.id);
  }
}

/* ---------- inviare ---------- */
async function inviaVoci() {
  const da = voceAttesa();
  for (let i = 0; i < da.length; i += LOTTO) {
    const lotto = da.slice(i, i + LOTTO).map(v => ({ v: v.version, u: v.updatedAt, riga: { id: v.id, kind: v.kind, version: v.version, updated_at: v.updatedAt, deleted: !!v.deleted, data: v } }));
    const r = await scriviRest("voci", lotto.map(x => x.riga), "id", "merge-duplicates");
    if (r.ok) { lotto.forEach(x => { sy.voci[x.riga.id] = [x.v, x.u]; }); salvaSy(); continue; }
    if (r.status >= 500 || r.status === 429) throw errServer(r);
    for (const x of lotto) {                                                                     // il lotto e' stato rifiutato: una per una, cosi' una voce storta non blocca le altre
      const r1 = await scriviRest("voci", [x.riga], "id", "merge-duplicates");
      if (r1.ok) { sy.voci[x.riga.id] = [x.v, x.u]; salvaSy(); }
      else if (r1.status >= 500 || r1.status === 429) throw errServer(r1);
      else rifiutate.add(x.riga.id + ":" + x.v);
    }
  }
}
async function inviaLog() {
  const da = logAttesa();
  for (let i = 0; i < da.length; i += 50) {
    const lotto = da.slice(i, i + 50), r = await scriviRest("registro", lotto.map(e => ({ id: e.id, at: e.at, data: e })), "id", "ignore-duplicates");
    if (!r.ok) throw errServer(r);
    lotto.forEach(e => { sy.log[e.id] = 1; }); salvaSy();
  }
}
async function inviaImp() {
  const da = impAttesa(); if (!da.length) return;
  const r = await scriviRest("impostazioni", da.map(([k, v]) => ({ k, updated_at: v.updatedAt, data: v })), "k", "merge-duplicates");
  if (!r.ok) throw errServer(r);
  da.forEach(([k, v]) => { sy.imp[k] = v.updatedAt; }); salvaSy();
}

/* ---------- un giro completo ---------- */
function controllaPerdita() {          // se sul telefono ci sono meno voci di quelle date per sincronizzate, l'archivio locale e' stato svuotato: si riparte da zero
  const nSy = Object.keys(sy.voci).length;
  if (nSy > 0 && D.voci().filter(v => !v.demo).length < nSy) { sy = vuoto(); salvaSy(); senzaFile.clear(); scartati.clear(); modelliNo.clear(); videoNo.clear(); }
}
/* v193 · chi guarda: ogni apertura di un account spettatore lascia una riga (al massimo una ogni mezz'ora). Serve la tabella «accessi»; se manca, non succede niente. */
async function segnaAccesso() {
  const chi = ls.get("spettatore-nome");
  if (!chi || !ospite() || !sess || (root.document && root.document.visibilityState === "hidden") || Date.now() - (ls.get("accesso-ultimo") || 0) < 1800000) return;
  try { const r = await conToken("/rest/v1/accessi", { metodo: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, corpo: JSON.stringify({ nome: chi }) }); if (r.ok) ls.set("accesso-ultimo", Date.now()); } catch (e) { console.log("accesso", e); }
}
const nomeSpettatore = () => ls.get("spettatore-nome") || "";
function presentati(nome) { ls.set("spettatore-nome", String(nome).slice(0, 80)); ls.set("accesso-ultimo", 0); return segnaAccesso(); }
/* view per ricordo: una riga la prima volta che questo telefono guarda un ricordo. Torna false se va ritentato. */
const inCorsoViste = new Set();
async function segnaVista(id) {
  const chi = ls.get("spettatore-nome");
  if (!ospite()) return true;
  if (!chi || !sess || (root.document && root.document.visibilityState === "hidden")) return false;
  const visti = ls.get("spettatore-visti") || [];
  if (visti.includes(id) || inCorsoViste.has(id)) return true;
  inCorsoViste.add(id);
  try { const r = await conToken("/rest/v1/accessi", { metodo: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, corpo: JSON.stringify({ nome: chi, ricordo: id }) }); if (r.ok) ls.set("spettatore-visti", [...(ls.get("spettatore-visti") || []), id]); return true; }   // se il server rifiuta (tabella mancante) non si insiste
  catch (e) { console.log("vista", e); return false; }
  finally { inCorsoViste.delete(id); }
}
async function viste(id) {
  const r = await conToken("/rest/v1/accessi?select=nome,at&order=at.desc&limit=1000&ricordo=eq." + encodeURIComponent(id), { headers: { Accept: "application/json" } });
  if (!r.ok) throw errServer(r);
  return Array.isArray(r.dati) ? r.dati : [];
}
async function accessi() {
  const r = await conToken("/rest/v1/accessi?select=nome,at&order=at.desc&limit=1000&ricordo=is.null", { headers: { Accept: "application/json" } });
  if (!r.ok) throw errServer(r);
  return Array.isArray(r.dati) ? r.dati : [];
}
async function giro() {
  rifiutate.clear(); controllaPerdita(); await segnaAccesso();
  await scaricaVoci(); if (!ospite()) await scaricaLog(); await scaricaImp();
  if (!ospite()) await scaricaRiservato();
  await giroMedia();
  if (ospite()) return;                                   // sola lettura: da qui in poi si manderebbe qualcosa
  await inviaVoci(); await inviaLog(); await inviaImp();
  const api = { chiama: conToken, errServer, ErroreServer, giaEsiste, nonTrovato, T_FILE };
  for (const x of estensioni) if (x.giro) await x.giro(api);
}

/* ---------- stato ---------- */
function statoCorrente() {
  const n = configurato() ? calcolaAttesa() : 0;
  let s = st.stato;
  if (!configurato()) s = "off"; else if (!sess) s = "accesso"; else if (s === "ok" && n > 0) s = "attesa";
  return { configurato: configurato(), connesso: !!sess, sbloccato: sbloccato(), ospite: ospite(), email: sess ? sess.email : "", stato: s, inAttesa: n, ultimaOk: sy.ultimaOk, errore: st.errore, inCorso: st.inCorso, rifiutate: rifiutate.size };
}
const pubblica = () => { const s = statoCorrente(); osservatori.forEach(f => { try { f(s); } catch (e) { console.log(e); } }); };
function fine(stato, errore) { st.inCorso = false; st.stato = stato; st.errore = errore || ""; corsa = null; pubblica(); }
function ora() {
  if (!configurato() || !sess) { pubblica(); return Promise.resolve(statoCorrente()); }
  if (corsa) { daRifare = true; return corsa; }
  corsa = (async () => {
    st.inCorso = true; st.stato = "in-corso"; pubblica();
    try {
      let n = 0;
      do { daRifare = false; await giro(); } while (daRifare && ++n < 30);
      sy.ultimaOk = Date.now(); salvaSy();
      if (rifiutate.size) fine("errore", `${rifiutate.size} ${rifiutate.size === 1 ? "modifica non è stata accettata" : "modifiche non sono state accettate"} dal server`);
      else if (videoNo.size) fine("errore", `${videoNo.size === 1 ? "Un video non è stato accettato" : videoNo.size + " video non sono stati accettati"} dal server: controlla di aver eseguito supabase-video.sql e che il file non superi il limite di Supabase (50 MB)`);
      else if (modelliNo.size) fine("errore", `${modelliNo.size === 1 ? "Un modello 3D non è stato accettato" : modelliNo.size + " modelli 3D non sono stati accettati"} dal server: controlla di aver eseguito supabase-modelli.sql e che il file non superi il limite di Supabase`);
      else fine(calcolaAttesa() ? "attesa" : "ok");
    } catch (e) {
      if (e instanceof ErroreRete) fine("offline");
      else if (e instanceof ErroreAccesso) fine("accesso", e.message);
      else fine("errore", (e && e.message) || String(e));
    }
    return statoCorrente();
  })();
  return corsa;
}
async function accedi(email, password) {
  if (!configurato()) return { ok: false, errore: "La sincronizzazione non è ancora configurata." };
  const mail = String(email || "").trim();
  if (!mail || !password) return { ok: false, errore: "Scrivi email e password." };
  try {
    const r = await chiama("/auth/v1/token?grant_type=password", { metodo: "POST", headers: { "Content-Type": "application/json" }, corpo: JSON.stringify({ email: mail, password }) });
    if (r.ok && r.dati && r.dati.access_token) { salvaSess(r.dati, mail); ls.set(CH_SBL, true); st.stato = "attesa"; st.errore = ""; pubblica(); ora(); return { ok: true }; }
    if (r.status === 400 || r.status === 401 || r.status === 422) return { ok: false, errore: "Email o password non corretti." };
    return { ok: false, errore: `Il servizio non risponde (${r.status}). Riprova più tardi.` };
  } catch (e) { return { ok: false, errore: "Nessuna rete: riprova quando sei collegato." }; }
}
function esci() { for (const x of estensioni) { try { if (x.esci) Promise.resolve(x.esci()).catch(() => {}); } catch {} } sess = null; ls.del(CH_SESS); ls.del(CH_SBL); ls.del(CH_RUOLO); ls.del(CH_RIS); st.stato = "attesa"; st.errore = ""; pubblica(); }       // l'app si richiude e il Kit riservato esce dal telefono; ricordi e spese restano

/* ---------- avvio automatico ---------- */
const online = () => !(root.navigator && root.navigator.onLine === false);
const visibile = () => !(root.document && root.document.hidden);
function programma(ms) { clearTimeout(tm); tm = setTimeout(() => { if (online()) ora(); }, ms); }
function avviaAuto() {
  if (avviato || !cfg.auto) return; avviato = true;
  D.onChange(() => { if (mioImport) { pubblica(); return; } if (corsa) daRifare = true; pubblica(); programma(ATTESA_MOD); });
  setInterval(() => { if (visibile() && online()) ora(); }, PERIODO);
  if (root.addEventListener) root.addEventListener("online", () => ora());
  if (root.document && root.document.addEventListener) root.document.addEventListener("visibilitychange", () => { if (visibile() && online()) ora(); });
  D.init().then(() => { pubblica(); if (sess && online()) ora(); });
}
/* la chiave "segreta" (service_role / sb_secret_) da' pieni poteri e non deve MAI stare nell'app: si rifiuta */
function chiaveSegreta(k) {
  if (/^sb_secret_/i.test(k)) return true;
  const p = k.split(".");
  if (p.length === 3) { try { const j = JSON.parse(root.atob(p[1].replace(/-/g, "+").replace(/_/g, "/"))); return !!j && j.role === "service_role"; } catch { return false; } }
  return false;
}
function configura(c) {
  cfg.url = String((c && c.url) || "").trim(); cfg.anonKey = String((c && c.anonKey) || "").trim(); cfg.auto = !(c && c.auto === false);
  st.errore = "";
  if (cfg.url && !/^https?:\/\//i.test(cfg.url)) { st.errore = "L’indirizzo del progetto deve cominciare con https://"; cfg.url = ""; }
  if (cfg.url) { try { cfg.url = new URL(cfg.url).origin; } catch { st.errore = "L’indirizzo del progetto non è valido."; cfg.url = ""; } }   // tiene solo https://xxxx.supabase.co: un eventuale /rest/v1/ in fondo si toglie
  if (cfg.anonKey && chiaveSegreta(cfg.anonKey)) { st.errore = "Questa è la chiave segreta, che non va usata nell’app. Serve la chiave pubblica (anon o publishable)."; cfg.anonKey = ""; }
  if (configurato()) { st.stato = "attesa"; avviaAuto(); } else st.stato = "off";
  pubblica();
}
root.Sync = { estendi: x => { estensioni.push(x); }, configura, accedi, esci, ora, stato: statoCorrente, ospite: () => ospite(), accessi, viste, segnaVista, nomeSpettatore, presentati, riservato: () => ls.get(CH_RIS) || {}, onStato: f => { osservatori.push(f); }, get configurato() { return configurato(); }, _s: { sy: () => sy, rifiutate, senzaFile, modelliNo, videoNo } };
if (root.SYNC_CONFIG) configura(root.SYNC_CONFIG);
})(typeof window !== "undefined" ? window : globalThis);
