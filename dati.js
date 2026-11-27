
/* dati.js · archivio sul telefono (IndexedDB). Le schermate parlano SOLO con questa interfaccia:
   per collegare il database online si sostituisce questo file, non le schermate.
   Ogni scrittura salva la voce, la riga di cronologia (e l'eventuale foto) nella stessa operazione. La cronologia si puo' solo aggiungere.
   Le foto stanno in un archivio a parte ("foto"): in memoria e nel registro c'e' solo la scheda (id, misure, peso), mai l'immagine. */
(function (root) {
  "use strict";
  const M = root.Motore;
  const NOME_DB = "india-spese", VERSIONE_DB = 2;
  const PREFIX = "data:image/jpeg;base64,", MAX_FOTO = 2 * 1024 * 1024, MAX_THUMB = 60 * 1024;
  let db = null, voci = [], log = [], imp = {}, persistente = true, pronto = false;
  const fotoMem = new Map();             // solo se l'archivio del telefono non e' disponibile
  const ascoltatori = [];
  const uuid = () => (root.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
  const clona = o => JSON.parse(JSON.stringify(o));
  const fusoOra = () => -new Date().getTimezoneOffset();
  const byteDi = d => Math.floor((d.length - PREFIX.length) * 3 / 4) - (d.endsWith("==") ? 2 : d.endsWith("=") ? 1 : 0);
  const thumbValida = t => typeof t === "string" && t.startsWith(PREFIX) && byteDi(t) <= MAX_THUMB;
  const fotoValida = f => !!f && typeof f.id === "string" && f.id.length > 0 && typeof f.data === "string" && f.data.startsWith(PREFIX) && byteDi(f.data) <= MAX_FOTO && Number.isFinite(f.w) && Number.isFinite(f.h);
  function apri() {
    return new Promise((res, rej) => {
      if (!root.indexedDB) return rej(new Error("IndexedDB non disponibile"));
      const r = indexedDB.open(NOME_DB, VERSIONE_DB);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const [n, k] of [["voci", "id"], ["log", "id"], ["meta", "k"], ["foto", "id"]]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k });
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("archivio bloccato"));
    });
  }
  const tutto = store => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const chiavi = store => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const uno = (store, k) => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); });
  function scrivi(stores, fn) {
    if (!db) return Promise.resolve();
    return new Promise((res, rej) => {
      const t = db.transaction(stores, "readwrite");
      const o = Object.fromEntries(stores.map(s => [s, t.objectStore(s)]));
      try { fn(o); } catch (e) { try { t.abort(); } catch {} return rej(e); }
      t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error("scrittura annullata"));
    });
  }
  const avvisa = () => ascoltatori.forEach(f => { try { f(); } catch (e) { console.log(e); } });
  async function init() {
    try {
      db = await apri();
      voci = await tutto("voci"); log = await tutto("log");
      imp = Object.fromEntries((await tutto("meta")).map(m => [m.k, m.v]));
      if (root.navigator && navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch {} }
    } catch (e) { persistente = false; db = null; console.log("archivio non persistente:", e); }
    pronto = true; avvisa();
  }
  function nuovaRiga(voce, azione, autore, riassunto, dettagli, prima, extra) {
    return Object.assign({ id: uuid(), at: Date.now(), tzMin: fusoOra(), author: autore, action: azione,
      kind: voce.kind === "settlement" ? "rimborso" : "spesa", ref: voce.id, summary: riassunto || "", dettagli: dettagli || [],
      prima: prima ? clona(prima) : null, dopo: clona(voce) }, extra || {});
  }
  /* foto: undefined = invariata · null = tolta · { id, data, w, h } = nuova (data = JPEG in base64, gia' compresso) */
  async function salva(voce, azione, autore, riassunto, dettagli, extra, foto) {
    const prima = voci.find(v => v.id === voce.id) || null, adesso = Date.now(), v = clona(voce);
    v.version = prima ? (prima.version || 1) + 1 : 1; v.updatedAt = adesso; v.updatedBy = autore;
    if (!prima) { v.createdAt = adesso; v.createdBy = autore; } else { v.createdAt = prima.createdAt; v.createdBy = prima.createdBy; }
    if (extra && extra.demo) v.demo = true;
    let rec = null;
    if (foto === null) v.photo = null;
    else if (foto) {
      if (!fotoValida(foto)) throw new Error("La foto non è valida o è troppo grande.");
      rec = { id: foto.id, data: foto.data, thumb: thumbValida(foto.thumb) ? foto.thumb : null, w: foto.w, h: foto.h, bytes: byteDi(foto.data), at: adesso, by: autore, ref: v.id };
      v.photo = { id: rec.id, w: rec.w, h: rec.h, bytes: rec.bytes };
    } else if (!("photo" in voce)) {
      if (prima && prima.photo) v.photo = clona(prima.photo); else delete v.photo;   // chi modifica senza toccare la foto non la perde
    }
    const riga = nuovaRiga(v, azione, autore, riassunto, dettagli, prima, extra);
    await scrivi(["voci", "log", "foto"], o => { o.voci.put(v); o.log.put(riga); if (rec) o.foto.put(rec); });
    if (rec && !db) fotoMem.set(rec.id, rec);
    voci = voci.filter(x => x.id !== v.id).concat([v]); log = log.concat([riga]);
    avvisa(); return v;
  }
  async function foto(id) { if (!id) return null; return db ? uno("foto", id) : (fotoMem.get(id) || null); }
  /* miniatura: quella salvata con la foto; se manca (foto dell'app precedente) la crea una volta, UNA ALLA VOLTA, e la conserva.
     Se non riesce restituisce null e la foto resta intatta: si riprova al prossimo uso. */
  let coda = Promise.resolve(); const inCorso = new Map();
  async function miniatura(id) {
    if (!id) return null;
    const rec = await foto(id); if (!rec) return null;
    if (rec.thumb) return rec.thumb;
    if (inCorso.has(id)) return inCorso.get(id);
    const p = coda = coda.then(async () => {
      try {
        if (!root.Foto || !root.Foto.miniaturaDa) return null;
        const t = await root.Foto.miniaturaDa(rec.data);
        if (!thumbValida(t)) return null;
        const nuovo = Object.assign({}, rec, { thumb: t });
        if (db) await scrivi(["foto"], o => o.foto.put(nuovo)); else fotoMem.set(id, nuovo);
        return t;
      } catch (e) { return null; } finally { inCorso.delete(id); }
    });
    inCorso.set(id, p); return p;
  }
  async function impostaK(k, valore, autore, riassunto) {
    const v = { valore, updatedAt: Date.now(), by: autore };
    const riga = { id: uuid(), at: Date.now(), tzMin: fusoOra(), author: autore, action: "impostazione", kind: "impostazione", ref: k, summary: riassunto || k, dettagli: [], prima: imp[k] ? clona(imp[k]) : null, dopo: clona(v) };
    await scrivi(["meta", "log"], o => { o.meta.put({ k, v }); o.log.put(riga); });
    imp[k] = v; log = log.concat([riga]); avvisa();
  }
  const FORMATO = "india-26-27";
  async function esporta() {
    const f = db ? await tutto("foto") : [...fotoMem.values()];
    return { app: FORMATO, v: 2, esportatoIl: Date.now(), voci: clona(voci), log: clona(log), impostazioni: clona(imp), foto: f };
  }
  function vocePlausibile(v) {
    try {
      if (!v || typeof v.id !== "string" || !Number.isInteger(v.amountEUR) || v.amountEUR <= 0 || !Number.isInteger(v.when)) return false;
      if (v.photo != null && (typeof v.photo !== "object" || typeof v.photo.id !== "string")) return false;
      if (v.kind === "settlement") return M.IDS.includes(v.from) && M.IDS.includes(v.to) && v.from !== v.to;
      if (v.kind !== "expense" || !Array.isArray(v.payers) || !Array.isArray(v.shares)) return false;
      const s = a => a.reduce((x, y) => x + y.eur, 0);
      return s(v.payers) === v.amountEUR && s(v.shares) === v.amountEUR && [...v.payers, ...v.shares].every(p => M.IDS.includes(p.person));
    } catch { return false; }
  }
  async function importa(obj) {
    if (!obj || obj.app !== FORMATO || !Array.isArray(obj.voci) || !Array.isArray(obj.log)) throw new Error("Il file non è un backup di questa app");
    const buone = obj.voci.filter(vocePlausibile), scartate = obj.voci.length - buone.length;
    const u = M.unisci(voci, buone), l = M.unisciLog(log, obj.log.filter(e => e && typeof e.id === "string" && Number.isFinite(e.at)));
    const nuoveImp = { ...imp };
    for (const [k, v] of Object.entries(obj.impostazioni || {})) if (!nuoveImp[k] || (v.updatedAt || 0) > (nuoveImp[k].updatedAt || 0)) nuoveImp[k] = v;
    const haveIds = new Set(db ? await chiavi("foto") : [...fotoMem.keys()]);
    const arrivo = Array.isArray(obj.foto) ? obj.foto : [], fotoNuove = [];
    for (const f of arrivo) if (fotoValida(f) && !haveIds.has(f.id)) { haveIds.add(f.id); fotoNuove.push({ id: f.id, data: f.data, thumb: thumbValida(f.thumb) ? f.thumb : null, w: f.w, h: f.h, bytes: byteDi(f.data), at: f.at || Date.now(), by: f.by, ref: f.ref }); }
    const fotoScartate = arrivo.length - arrivo.filter(fotoValida).length;
    await scrivi(["voci", "log", "meta", "foto"], o => {
      u.voci.forEach(v => o.voci.put(v)); l.log.forEach(e => o.log.put(e)); Object.entries(nuoveImp).forEach(([k, v]) => o.meta.put({ k, v }));
      fotoNuove.forEach(f => o.foto.put(f));
    });
    if (!db) fotoNuove.forEach(f => fotoMem.set(f.id, f));
    voci = u.voci; log = l.log; imp = nuoveImp; avvisa();
    const mancanti = voci.filter(v => v.photo && v.photo.id && !v.deleted && !haveIds.has(v.photo.id)).length;
    return { nuove: u.nuove, aggiornate: u.aggiornate, scartate, logNuovi: l.nuovi, foto: fotoNuove.length, fotoScartate, fotoMancanti: mancanti };
  }
  async function rimuoviDemo() {
    const idv = voci.filter(v => v.demo).map(v => v.id), idl = log.filter(e => e.demo).map(e => e.id);
    await scrivi(["voci", "log"], o => { idv.forEach(i => o.voci.delete(i)); idl.forEach(i => o.log.delete(i)); });
    voci = voci.filter(v => !v.demo); log = log.filter(e => !e.demo); avvisa(); return idv.length;
  }
  async function azzera() {
    await scrivi(["voci", "log", "meta", "foto"], o => { o.voci.clear(); o.log.clear(); o.meta.clear(); o.foto.clear(); });
    fotoMem.clear(); voci = []; log = []; imp = {}; avvisa();
  }
  async function contaFoto() { return db ? (await chiavi("foto")).length : fotoMem.size; }
  root.Dati = { init, uuid, salva, foto, miniatura, contaFoto, impostaK, esporta, importa, rimuoviDemo, azzera,
    voci: () => voci, log: () => log, imp: k => imp[k] ? imp[k].valore : undefined, impInfo: k => imp[k] || null,
    onChange: f => ascoltatori.push(f), get persistente() { return persistente; }, get pronto() { return pronto; } };
})(typeof window !== "undefined" ? window : globalThis);
