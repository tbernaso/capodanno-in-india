/* documenti.js · documenti privati (visti, biglietti, assicurazioni...): PDF, JPG e PNG.
   Stanno su Supabase in un contenitore PRIVATO (mai su GitHub, mai nello ZIP dell'app). Questo file e' il motore, senza schermate:
   - ogni telefono tiene la propria copia (IndexedDB "india-documenti"), cosi' i documenti si aprono anche senza rete;
   - si possono aggiungere e modificare anche senza rete: restano "da inviare" e partono da soli quando torna la rete;
   - si aggancia al ciclo di sync.js (Sync.estendi): stesso accesso, stessi tentativi, stesso stato;
   - l'account ospite non lo usa mai (sync.js non lo chiama e le schermate non esistono). */
(function (root) {
"use strict";
const M = root.Motore; if (!M) return;
const NOME_DB = "india-documenti", MAX_BYTES = 20 * 1024 * 1024, MAX_NOME = 80, MAX_DESC = 300, MIME_OK = ["application/pdf", "image/jpeg", "image/png"];
const docs = new Map(), osservatori = []; let db = null, pronto = null, negato = false;
const uuid = () => (root.crypto && root.crypto.randomUUID) ? root.crypto.randomUUID() : "d-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);

/* ---------- archivio sul telefono ---------- */
function apri() {
  return new Promise((res, rej) => {
    if (!root.indexedDB) return rej(new Error("IndexedDB non disponibile"));
    const r = root.indexedDB.open(NOME_DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("doc")) r.result.createObjectStore("doc", { keyPath: "id" }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("archivio bloccato"));
  });
}
const tutti = () => new Promise((res, rej) => { const q = db.transaction("doc").objectStore("doc").getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
const scrivi = rec => !db ? Promise.resolve() : new Promise((res, rej) => { const t = db.transaction("doc", "readwrite"); t.objectStore("doc").put(rec); t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
const togli = id => !db ? Promise.resolve() : new Promise((res, rej) => { const t = db.transaction("doc", "readwrite"); t.objectStore("doc").delete(id); t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
const notifica = () => osservatori.forEach(f => { try { f(); } catch (e) { console.log(e); } });
function init() {
  if (pronto) return pronto;
  pronto = (async () => { try { db = await apri(); for (const r of await tutti()) docs.set(r.id, r); } catch (e) { db = null; } notifica(); })();
  return pronto;
}

/* ---------- lettura ---------- */
const vista = r => ({ id: r.id, nome: r.nome, descrizione: r.descrizione, persone: r.persone.slice(), mime: r.mime, bytes: r.bytes, by: r.by, at: r.at, updatedAt: r.updatedAt, scaricato: !!r.file, daInviare: !!(r.daInviare || r.fileDaInviare), errore: r.errore || "" });
const elenco = () => [...docs.values()].filter(r => !r.eliminato).map(vista).sort((a, b) => String(a.nome).localeCompare(String(b.nome), "it", { sensitivity: "base" }) || (a.at - b.at));
async function file(id) { await init(); const r = docs.get(id); return r && r.file ? { buf: r.file, mime: r.mime, nome: r.nome } : null; }

/* ---------- scrittura ---------- */
function pulisci(o) {
  const nome = String(o.nome == null ? "" : o.nome).replace(/\s+/g, " ").trim().slice(0, MAX_NOME);
  const descrizione = String(o.descrizione == null ? "" : o.descrizione).trim().slice(0, MAX_DESC);
  const persone = M.IDS.filter(p => Array.isArray(o.persone) && o.persone.includes(p));     // ordine fisso, solo persone note, niente doppioni
  if (!nome) throw new Error("Scrivi un nome per il documento.");
  if (!persone.length) throw new Error("Scegli per chi è il documento.");
  return { nome, descrizione, persone };
}
async function aggiungi(o) {
  await init();
  const dati = pulisci(o), mime = String(o.mime || "").toLowerCase(), buf = o.buf;
  if (!MIME_OK.includes(mime)) throw new Error("Si possono caricare solo PDF, JPG e PNG.");
  if (!buf || !buf.byteLength) throw new Error("Il file è vuoto.");
  if (buf.byteLength > MAX_BYTES) throw new Error("Il file supera i 20 MB.");
  const adesso = Date.now();
  const r = Object.assign({ id: uuid(), mime, bytes: buf.byteLength, by: o.by || "", at: adesso, updatedAt: adesso, file: buf, daInviare: true, fileDaInviare: true, errore: "" }, dati);
  docs.set(r.id, r); await scrivi(r); notifica(); return r.id;
}
async function modifica(id, o) {
  await init(); const r = docs.get(id); if (!r || r.eliminato) throw new Error("Documento non trovato.");
  const dati = pulisci(Object.assign({}, { nome: r.nome, descrizione: r.descrizione, persone: r.persone }, o));
  Object.assign(r, dati, { updatedAt: Math.max(Date.now(), r.updatedAt + 1), daInviare: true, errore: "" });
  await scrivi(r); notifica(); return id;
}

/* Eliminare: solo Tommaso (l'account e' unico, quindi la regola e' dell'app e non del database). Del documento restano solo una riga «eliminato»
   senza nome ne' descrizione (serve a far sparire il documento dagli altri telefoni e a non farlo risorgere) e il file viene tolto dal contenitore. */
async function elimina(id, autore) {
  await init();
  if (root.Sync && root.Sync.ospite && root.Sync.ospite()) throw new Error("Questo account è in sola lettura.");
  if (autore !== "tommaso") throw new Error("Solo Tommaso può eliminare un documento.");
  const r = docs.get(id); if (!r || r.eliminato) throw new Error("Documento non trovato.");
  if (r.daInviare && r.fileDaInviare) { docs.delete(id); await togli(id); notifica(); return "locale"; }       // non e' mai arrivato su Supabase: basta toglierlo da qui
  Object.assign(r, { nome: "(eliminato)", descrizione: "", file: null, eliminato: true, daInviare: true, fileDaInviare: false, fileDaTogliere: true, updatedAt: Math.max(Date.now(), r.updatedAt + 1), errore: "" });
  await scrivi(r); notifica(); return "da-inviare";
}
const problemi = () => [...docs.values()].filter(r => r.eliminato && r.errore).length;      // eliminazioni che Supabase non riesce a completare (es. manca la regola nello script SQL)

/* ---------- sincronizzazione (chiamata da sync.js a ogni giro, solo per i viaggiatori) ---------- */
async function invia(api, r) {
  try {
    if (r.eliminato) {                       // eliminazione: prima la riga (cosi' gli altri telefoni lo sanno), poi il file; alla fine si toglie anche la traccia sul telefono
      if (r.daInviare) {
        const riga = { id: r.id, nome: r.nome, descrizione: "", persone: r.persone, mime: r.mime, bytes: r.bytes, by: r.by, at: r.at, updated_at: r.updatedAt, eliminato: true };
        const y = await api.chiama("/rest/v1/documenti?on_conflict=id", { metodo: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }, corpo: JSON.stringify([riga]) });
        if (!y.ok) throw api.errServer(y);
        r.daInviare = false; await scrivi(r);
      }
      if (r.fileDaTogliere) {
        const id = encodeURIComponent(r.id), x = await api.chiama(`/storage/v1/object/documenti/${id}`, { metodo: "DELETE" });
        if (!x.ok && !api.nonTrovato(x)) throw api.errServer(x);
        const c = await api.chiama(`/storage/v1/object/authenticated/documenti/${id}`, { come: "buf", timeout: api.T_FILE });      // controllo: il file non deve piu' poterci essere
        if (c.ok && c.dati && c.dati.byteLength) { r.errore = "Il file è ancora su Supabase"; await scrivi(r); return true; }
        if (!c.ok && !api.nonTrovato(c)) throw api.errServer(c);
        r.fileDaTogliere = false;
      }
      docs.delete(r.id); await togli(r.id); return false;
    }
    if (r.fileDaInviare) {
      const x = await api.chiama(`/storage/v1/object/documenti/${encodeURIComponent(r.id)}`, { metodo: "POST", headers: { "Content-Type": r.mime, "x-upsert": "false" }, corpo: new Blob([r.file], { type: r.mime }), timeout: api.T_FILE });
      if (!x.ok && !api.giaEsiste(x)) throw api.errServer(x);
      r.fileDaInviare = false; await scrivi(r);
    }
    if (r.daInviare) {
      const v = r.updatedAt, riga = { id: r.id, nome: r.nome, descrizione: r.descrizione, persone: r.persone, mime: r.mime, bytes: r.bytes, by: r.by, at: r.at, updated_at: v, eliminato: false };
      const y = await api.chiama("/rest/v1/documenti?on_conflict=id", { metodo: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }, corpo: JSON.stringify([riga]) });
      if (!y.ok) throw api.errServer(y);
      if (r.updatedAt === v) r.daInviare = false; await scrivi(r);
    }
  } catch (e) {
    if (e instanceof api.ErroreServer && e.status === 403) return "negato";                  // permessi mancanti sulla tabella (script SQL da rieseguire): il documento resta in attesa, senza errori
    if (e instanceof api.ErroreServer && e.status === 404) return "manca";                  // tabella o contenitore non ancora creati: si riprova piu' tardi, senza errori
    if (e instanceof api.ErroreServer && [400, 413, 415, 422].includes(e.status)) { r.errore = r.eliminato ? "Il server non ha accettato l’eliminazione" : "Il server non ha accettato il documento"; await scrivi(r); return true; }   // non si riprova all'infinito (le eliminazioni si, a ogni giro)
    throw e;                                                                                  // rete assente o altro: si riprova al prossimo giro
  }
  return false;
}
const valida = x => x && typeof x.id === "string" && x.id && typeof x.nome === "string" && Array.isArray(x.persone) && MIME_OK.includes(x.mime) && Number.isFinite(+x.updated_at);
const daRiga = x => ({ id: x.id, nome: String(x.nome).slice(0, MAX_NOME), descrizione: String(x.descrizione || "").slice(0, MAX_DESC), persone: M.IDS.filter(p => x.persone.includes(p)), mime: x.mime, bytes: +x.bytes || 0, by: x.by || "", at: +x.at || +x.updated_at, updatedAt: +x.updated_at });
async function giro(api) {
  await init(); let cambiato = false; const prima = negato; negato = false;
  for (const r of [...docs.values()]) if ((r.daInviare || r.fileDaInviare || r.fileDaTogliere) && (!r.errore || r.eliminato)) { const x = await invia(api, r); if (x === "manca" || x === "negato") { if (x === "negato") negato = true; break; } cambiato = true; }
  const el = await api.chiama("/rest/v1/documenti?select=*&order=server_at.asc&limit=500", { headers: { Accept: "application/json" } });
  if (!el.ok) { if (el.status === 403) negato = true; if (el.status === 404 || el.status === 400 || el.status === 403) { if (cambiato || negato !== prima) notifica(); return; } throw api.errServer(el); }        // tabella non ancora creata: non blocca il resto
  for (const x of Array.isArray(el.dati) ? el.dati : []) {
    if (!valida(x)) continue;
    if (x.eliminato) { const l0 = docs.get(x.id); if (l0 && !l0.eliminato) { docs.delete(x.id); await togli(x.id); cambiato = true; } continue; }     // eliminato da un altro telefono: sparisce anche qui, anche se qui c'era una modifica non ancora inviata
    const n = daRiga(x), l = docs.get(n.id);
    if (!l) { const r = Object.assign(n, { file: null, daInviare: false, fileDaInviare: false, errore: "" }); docs.set(r.id, r); await scrivi(r); cambiato = true; }
    else if (!l.daInviare && n.updatedAt > l.updatedAt) { Object.assign(l, n); await scrivi(l); cambiato = true; }
  }
  for (const r of [...docs.values()]) {
    if (r.file || r.fileDaInviare || r.eliminato) continue;
    try {
      const f = await api.chiama(`/storage/v1/object/authenticated/documenti/${encodeURIComponent(r.id)}`, { come: "buf", timeout: api.T_FILE });
      if (f.ok && f.dati && f.dati.byteLength) { r.file = f.dati; await scrivi(r); cambiato = true; }
      else if (!f.ok && !api.nonTrovato(f)) throw api.errServer(f);
    } catch (e) { if (!(e instanceof api.ErroreServer)) throw e; }                              // un file che non arriva non blocca gli altri
  }
  if (cambiato || negato !== prima) notifica();
}
const attesa = () => [...docs.values()].filter(r => (r.daInviare || r.fileDaInviare || r.fileDaTogliere) && !r.errore).length;
async function esci() {         // "Esci" toglie dal telefono i documenti gia' inviati; quelli non ancora inviati restano, per non perderli
  await init(); for (const [id, r] of [...docs]) if (!(r.daInviare || r.fileDaInviare || r.fileDaTogliere)) { docs.delete(id); await togli(id); }
  notifica();
}

root.Documenti = { init, elenco, file, aggiungi, modifica, elimina, problemi, negato: () => negato, onChange: f => { osservatori.push(f); }, MAX_BYTES, MAX_NOME, MAX_DESC, MIME_OK, _s: { docs } };
if (root.Sync && root.Sync.estendi) root.Sync.estendi({ giro, attesa, esci });
})(typeof window !== "undefined" ? window : globalThis);
