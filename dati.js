
/* dati.js · archivio sul telefono (IndexedDB). Le schermate parlano SOLO con questa interfaccia:
   per collegare il database online si sostituisce questo file, non le schermate.
   Ogni scrittura salva la voce E la riga di cronologia nella stessa operazione. La cronologia si puo' solo aggiungere. */
(function (root) {
  "use strict";
  const M = root.Motore;
  const NOME_DB = "india-spese", VERSIONE_DB = 1;
  let db = null, voci = [], log = [], imp = {}, persistente = true, pronto = false;
  const ascoltatori = [];
  const uuid = () => (root.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
  const clona = o => JSON.parse(JSON.stringify(o));
  const fusoOra = () => -new Date().getTimezoneOffset();
  function apri() {
    return new Promise((res, rej) => {
      if (!root.indexedDB) return rej(new Error("IndexedDB non disponibile"));
      const r = indexedDB.open(NOME_DB, VERSIONE_DB);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains("voci")) d.createObjectStore("voci", { keyPath: "id" });
        if (!d.objectStoreNames.contains("log")) d.createObjectStore("log", { keyPath: "id" });
        if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta", { keyPath: "k" });
      };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("archivio bloccato"));
    });
  }
  const tutto = store => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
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
  async function salva(voce, azione, autore, riassunto, dettagli, extra) {
    const prima = voci.find(v => v.id === voce.id) || null, adesso = Date.now(), v = clona(voce);
    v.version = prima ? (prima.version || 1) + 1 : 1; v.updatedAt = adesso; v.updatedBy = autore;
    if (!prima) { v.createdAt = adesso; v.createdBy = autore; } else { v.createdAt = prima.createdAt; v.createdBy = prima.createdBy; }
    if (extra && extra.demo) v.demo = true;
    const riga = nuovaRiga(v, azione, autore, riassunto, dettagli, prima, extra);
    await scrivi(["voci", "log"], o => { o.voci.put(v); o.log.put(riga); });
    voci = voci.filter(x => x.id !== v.id).concat([v]); log = log.concat([riga]);
    avvisa(); return v;
  }
  async function impostaK(k, valore, autore, riassunto) {
    const v = { valore, updatedAt: Date.now(), by: autore };
    const riga = { id: uuid(), at: Date.now(), tzMin: fusoOra(), author: autore, action: "impostazione", kind: "impostazione", ref: k, summary: riassunto || k, dettagli: [], prima: imp[k] ? clona(imp[k]) : null, dopo: clona(v) };
    await scrivi(["meta", "log"], o => { o.meta.put({ k, v }); o.log.put(riga); });
    imp[k] = v; log = log.concat([riga]); avvisa();
  }
  const FORMATO = "india-26-27";
  const esporta = () => ({ app: FORMATO, v: 1, esportatoIl: Date.now(), voci: clona(voci), log: clona(log), impostazioni: clona(imp) });
  function vocePlausibile(v) {
    try {
      if (!v || typeof v.id !== "string" || !Number.isInteger(v.amountEUR) || v.amountEUR <= 0 || !Number.isInteger(v.when)) return false;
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
    await scrivi(["voci", "log", "meta"], o => { u.voci.forEach(v => o.voci.put(v)); l.log.forEach(e => o.log.put(e)); Object.entries(nuoveImp).forEach(([k, v]) => o.meta.put({ k, v })); });
    voci = u.voci; log = l.log; imp = nuoveImp; avvisa();
    return { nuove: u.nuove, aggiornate: u.aggiornate, scartate, logNuovi: l.nuovi };
  }
  async function rimuoviDemo() {
    const idv = voci.filter(v => v.demo).map(v => v.id), idl = log.filter(e => e.demo).map(e => e.id);
    await scrivi(["voci", "log"], o => { idv.forEach(i => o.voci.delete(i)); idl.forEach(i => o.log.delete(i)); });
    voci = voci.filter(v => !v.demo); log = log.filter(e => !e.demo); avvisa(); return idv.length;
  }
  async function azzera() {
    await scrivi(["voci", "log", "meta"], o => { o.voci.clear(); o.log.clear(); o.meta.clear(); });
    voci = []; log = []; imp = {}; avvisa();
  }
  root.Dati = { init, uuid, salva, impostaK, esporta, importa, rimuoviDemo, azzera,
    voci: () => voci, log: () => log, imp: k => imp[k] ? imp[k].valore : undefined, impInfo: k => imp[k] || null,
    onChange: f => ascoltatori.push(f), get persistente() { return persistente; }, get pronto() { return pronto; } };
})(typeof window !== "undefined" ? window : globalThis);
