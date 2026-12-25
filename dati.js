
/* dati.js · archivio sul telefono (IndexedDB). Le schermate parlano SOLO con questa interfaccia:
   per collegare il database online si sostituisce questo file, non le schermate.
   Ogni scrittura salva la voce, la riga di cronologia (e l'eventuale foto o audio) nella stessa operazione. La cronologia si puo' solo aggiungere.
   Foto e audio stanno in archivi a parte: in memoria e nel registro c'e' solo la scheda (id, misure, peso), mai il contenuto.
   Voci: spese e rimborsi ("conti") e ricordi del diario ("ricordi"). */
(function (root) {
  "use strict";
  const M = root.Motore;
  const NOME_DB = "india-spese", VERSIONE_DB = 5;
  const PREFIX = "data:image/jpeg;base64,", MAX_FOTO = 2 * 1024 * 1024, MAX_THUMB = 100 * 1024, MAX_AUDIO = 12 * 1024 * 1024, MAX_MODELLO = 40 * 1024 * 1024, TIPI_MOD = ["glb", "ply", "spz", "zip"], MAX_VIDEO = 30 * 1024 * 1024;
  let db = null, voci = [], log = [], imp = {}, persistente = true, pronto = false;
  const fotoMem = new Map(), audioMem = new Map(), modMem = new Map(), videoMem = new Map();
  const ascoltatori = [];
  const uuid = () => (root.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
  const clona = o => JSON.parse(JSON.stringify(o));
  const fusoOra = () => -new Date().getTimezoneOffset();
  const byteDi = d => Math.floor((d.length - PREFIX.length) * 3 / 4) - (d.endsWith("==") ? 2 : d.endsWith("=") ? 1 : 0);
  const thumbValida = t => typeof t === "string" && t.startsWith(PREFIX) && byteDi(t) <= MAX_THUMB;
  const fotoValida = f => !!f && typeof f.id === "string" && f.id.length > 0 && typeof f.data === "string" && f.data.startsWith(PREFIX) && byteDi(f.data) <= MAX_FOTO && Number.isFinite(f.w) && Number.isFinite(f.h);
  function toBuf(x) {
    if (!x) return null;
    if (x instanceof ArrayBuffer) return x;
    if (ArrayBuffer.isView(x)) return x.buffer.slice(x.byteOffset, x.byteOffset + x.byteLength);
    return null;
  }
  function audioValido(a) {
    if (!a || typeof a.id !== "string" || !a.id) return false;
    const b = toBuf(a.data);
    return !!b && b.byteLength > 0 && b.byteLength <= MAX_AUDIO && typeof a.mime === "string" && a.mime.startsWith("audio/") && Number.isFinite(a.dur) && a.dur >= 0;
  }
  /* modello 3D: il file (GLB, PLY o ZIP) sta in un archivio a parte; l'anteprima e' una foto normale (prev). Nel ricordo c'e' solo la scheda. */
  const modelloValido = m => !!m && typeof m.id === "string" && m.id.length > 0 && TIPI_MOD.includes(m.tipo) && typeof m.nome === "string" && fotoValida(m.prev) && (b => !!b && b.byteLength > 0 && b.byteLength <= MAX_MODELLO)(toBuf(m.buf));
  /* video: il file (MP4 ridotto sul telefono) sta in un archivio a parte; l'anteprima e' una foto normale (prev). Nel ricordo c'e' solo la scheda. */
  const videoValido = x => !!x && typeof x.id === "string" && x.id.length > 0 && typeof x.mime === "string" && x.mime.startsWith("video/") && Number.isFinite(x.dur) && x.dur >= 0 && Number.isFinite(x.w) && Number.isFinite(x.h) && fotoValida(x.prev) && (b => !!b && b.byteLength > 0 && b.byteLength <= MAX_VIDEO)(toBuf(x.buf));
  function bufToB64(buf) { const u = new Uint8Array(buf); let s = ""; const CH = 0x8000; for (let i = 0; i < u.length; i += CH) s += String.fromCharCode.apply(null, u.subarray(i, i + CH)); return root.btoa(s); }
  function b64ToBuf(b64) { try { const s = root.atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; } catch { return null; } }
  function apri() {
    return new Promise((res, rej) => {
      if (!root.indexedDB) return rej(new Error("IndexedDB non disponibile"));
      const r = indexedDB.open(NOME_DB, VERSIONE_DB);
      r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [["voci", "id"], ["log", "id"], ["meta", "k"], ["foto", "id"], ["audio", "id"], ["modelli", "id"], ["video", "id"]]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error("archivio bloccato"));
    });
  }
  const tutto = store => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).getAll(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const chiavi = store => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  /* v176: byte di foto, audio, modelli e video salvati (uno alla volta, senza caricarli tutti insieme) */
  async function pesoMedia() {
    let s = 0;
    if (!db) { for (const m of [fotoMem, audioMem, modMem, videoMem]) for (const x of m.values()) s += x.bytes || 0; return s; }
    for (const store of ["foto", "audio", "modelli", "video"]) await new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return res(); s += c.value.bytes || 0; c.continue(); }; q.onerror = () => rej(q.error); });
    return s;
  }
  const uno = (store, k) => new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); });
  function scrivi(stores, fn) {
    if (!db) return Promise.resolve();
    return new Promise((res, rej) => {
      const t = db.transaction(stores, "readwrite"); const o = Object.fromEntries(stores.map(s => [s, t.objectStore(s)]));
      try { fn(o); } catch (e) { try { t.abort(); } catch {} return rej(e); }
      t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error("scrittura annullata"));
    });
  }
  const avvisa = () => ascoltatori.forEach(f => { try { f(); } catch (e) { console.log(e); } });
  let initP = null;
  const init = () => initP || (initP = avvia());   // si puo' chiamare da piu' schermate: parte una volta sola
  async function avvia() {
    try {
      db = await apri(); voci = await tutto("voci"); log = await tutto("log");
      imp = Object.fromEntries((await tutto("meta")).map(m => [m.k, m.v]));
      if (root.navigator && navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch {} }
    } catch (e) { persistente = false; db = null; console.log("archivio non persistente:", e); }
    pronto = true; avvisa();
  }
  const tipoRiga = v => v.kind === "settlement" ? "rimborso" : v.kind === "memory" ? "ricordo" : "spesa";
  function nuovaRiga(voce, azione, autore, riassunto, dettagli, prima, extra) {
    return Object.assign({ id: uuid(), at: Date.now(), tzMin: fusoOra(), author: autore, action: azione, kind: tipoRiga(voce), ref: voce.id, summary: riassunto || "", dettagli: dettagli || [], prima: prima ? clona(prima) : null, dopo: clona(voce) }, extra || {});
  }
  /* foto: undefined = invariata · null = tolta · { id, data, w, h, thumb? } = nuova
     audio: undefined = invariato · { id, data (ArrayBuffer), mime, dur } = nuovo. Un audio gia' salvato in un ricordo NON si cambia: si puo' solo aggiungere a un ricordo che non ne ha. */
  async function salva(voce, azione, autore, riassunto, dettagli, extra, foto, audio, modello, video, piu) {
    if (root.Sync && root.Sync.ospite && root.Sync.ospite()) throw new Error("Questo account è in sola lettura.");   // l'ospite non scrive: i dati che gli arrivano passano da importa()
    const prima = voci.find(v => v.id === voce.id) || null, adesso = Date.now(), v = clona(voce);
    if (prima && prima.purged) throw new Error("Questa voce è stata eliminata per sempre.");
    v.version = prima ? (prima.version || 1) + 1 : 1; v.updatedAt = adesso; v.updatedBy = autore;
    if (!prima) { v.createdAt = adesso; v.createdBy = autore; } else { v.createdAt = prima.createdAt; v.createdBy = prima.createdBy; }
    if (extra && extra.demo) v.demo = true;
    if (v.kind === "memory" && ((prima && prima.commenti) || v.commenti)) v.commenti = M.unisciCommenti(prima && prima.commenti, v.commenti);   // v181: modificare un ricordo non perde i commenti
    let rec = null, recA = null, recM = null, recP = null, modVia = null, recV = null, recVP = null, vidVia = null;
    if (foto === null) v.photo = null;
    else if (foto) {
      if (!fotoValida(foto)) throw new Error("La foto non è valida o è troppo grande.");
      rec = { id: foto.id, data: foto.data, thumb: thumbValida(foto.thumb) ? foto.thumb : null, w: foto.w, h: foto.h, bytes: byteDi(foto.data), at: adesso, by: autore, ref: v.id };
      v.photo = { id: rec.id, w: rec.w, h: rec.h, bytes: rec.bytes };
    } else if (!("photo" in voce)) { if (prima && prima.photo) v.photo = clona(prima.photo); else delete v.photo; }
    if (v.kind === "memory") {
      const haAudio = !!(prima && prima.audio && prima.audio.id);
      if (audio && !audioValido(audio)) throw new Error("L’audio non è valido o è troppo lungo.");
      if (haAudio) v.audio = (piu && Array.isArray(piu.togli) && piu.togli.includes(prima.audio.id)) ? null : clona(prima.audio);   // v64: un audio si puo' anche togliere (piu.togli), non cambiare
      else if (audio) { const buf = toBuf(audio.data); recA = { id: audio.id, buf, mime: audio.mime, dur: audio.dur, bytes: buf.byteLength, at: adesso, by: autore, ref: v.id }; v.audio = { id: recA.id, dur: recA.dur, bytes: recA.bytes, mime: recA.mime }; }
      else v.audio = null;
      /* modello 3D: undefined = invariato · null = tolto · { id, buf, tipo, nome, prev: { id, data, thumb?, w, h } } = nuovo */
      if (modello !== undefined && modello !== null && !modelloValido(modello)) throw new Error("Il modello 3D non è valido o è troppo pesante.");
      if (modello === null) v.model = null;
      else if (modello) {
        const buf = toBuf(modello.buf), p = modello.prev;
        recM = { id: modello.id, buf, tipo: modello.tipo, nome: String(modello.nome).slice(0, 40), bytes: buf.byteLength, at: adesso, by: autore, ref: v.id };
        recP = { id: p.id, data: p.data, thumb: thumbValida(p.thumb) ? p.thumb : null, w: p.w, h: p.h, bytes: byteDi(p.data), at: adesso, by: autore, ref: v.id };
        v.model = { id: recM.id, tipo: recM.tipo, nome: recM.nome, bytes: recM.bytes, prev: { id: recP.id, w: recP.w, h: recP.h, bytes: recP.bytes } };
      } else if (!("model" in voce)) { if (prima && prima.model) v.model = clona(prima.model); else delete v.model; }
      if (prima && prima.model && prima.model.id && (!v.model || v.model.id !== prima.model.id)) modVia = prima.model.id;
      /* video: undefined = invariato · null = tolto · { id, buf, mime, dur, w, h, prev: { id, data, thumb?, w, h } } = nuovo */
      if (video !== undefined && video !== null && !videoValido(video)) throw new Error("Il video non è valido o è troppo pesante.");
      if (video === null) v.video = null;
      else if (video) {
        const buf = toBuf(video.buf), p = video.prev;
        recV = { id: video.id, buf, mime: String(video.mime).slice(0, 40), dur: video.dur, w: video.w, h: video.h, bytes: buf.byteLength, at: adesso, by: autore, ref: v.id };
        recVP = { id: p.id, data: p.data, thumb: thumbValida(p.thumb) ? p.thumb : null, w: p.w, h: p.h, bytes: byteDi(p.data), at: adesso, by: autore, ref: v.id };
        v.video = { id: recV.id, mime: recV.mime, dur: recV.dur, w: recV.w, h: recV.h, bytes: recV.bytes, prev: { id: recVP.id, w: recVP.w, h: recVP.h, bytes: recVP.bytes } };
      } else if (!("video" in voce)) { if (prima && prima.video) v.video = clona(prima.video); else delete v.video; }
      if (prima && prima.video && prima.video.id && (!v.video || v.video.id !== prima.video.id)) vidVia = prima.video.id;   // video tolto o sostituito: il vecchio file (pesante) non serve piu' su questo telefono
          // modello tolto o sostituito: il vecchio file (pesante) non serve piu' su questo telefono
    }
    /* v64: allegati in piu' (quanti se ne vogliono). piu = { nuovi: [{ k: "foto" | "audio" | "modello" | "video", id, ...file }] }; le schede stanno in voce.media.
       Un allegato che non c'e' piu' in voce.media viene tolto da questo telefono (file e anteprima). */
    const xF = [], xA = [], xM = [], xV = [], viaF = [], viaA = [], viaMo = [], viaV = [];
    if (v.kind === "memory") {
      if (!("media" in voce)) { if (prima && prima.media) v.media = clona(prima.media); else delete v.media; }
      const nuoviIds = new Set();
      for (const n of ((piu && piu.nuovi) || [])) {
        if (!n || typeof n.id !== "string" || !n.id) throw new Error("Un allegato non è valido.");
        if (n.k === "foto") { if (!fotoValida(n)) throw new Error("Una foto non è valida o è troppo grande."); xF.push({ id: n.id, data: n.data, thumb: thumbValida(n.thumb) ? n.thumb : null, w: n.w, h: n.h, bytes: byteDi(n.data), at: adesso, by: autore, ref: v.id }); }
        else if (n.k === "audio") { if (!audioValido(n)) throw new Error("Un audio non è valido o è troppo lungo."); const buf = toBuf(n.data); xA.push({ id: n.id, buf, mime: n.mime, dur: n.dur, bytes: buf.byteLength, at: adesso, by: autore, ref: v.id }); }
        else if (n.k === "modello") { if (!modelloValido(n)) throw new Error("Un modello 3D non è valido o è troppo pesante."); const buf = toBuf(n.buf), p = n.prev; xM.push({ id: n.id, buf, tipo: n.tipo, nome: String(n.nome).slice(0, 40), bytes: buf.byteLength, at: adesso, by: autore, ref: v.id }); xF.push({ id: p.id, data: p.data, thumb: thumbValida(p.thumb) ? p.thumb : null, w: p.w, h: p.h, bytes: byteDi(p.data), at: adesso, by: autore, ref: v.id }); }
        else if (n.k === "video") { if (!videoValido(n)) throw new Error("Un video non è valido o è troppo pesante."); const buf = toBuf(n.buf), p = n.prev; xV.push({ id: n.id, buf, mime: String(n.mime).slice(0, 40), dur: n.dur, w: n.w, h: n.h, bytes: buf.byteLength, at: adesso, by: autore, ref: v.id }); xF.push({ id: p.id, data: p.data, thumb: thumbValida(p.thumb) ? p.thumb : null, w: p.w, h: p.h, bytes: byteDi(p.data), at: adesso, by: autore, ref: v.id }); }
        else throw new Error("Un allegato non è valido.");
        nuoviIds.add(n.id);
      }
      const prime = new Map(((prima && prima.media) || []).map(x => [x.id, x])), ora = new Map((v.media || []).map(x => [x.id, x]));
      for (const [id] of ora) if (!prime.has(id) && !nuoviIds.has(id)) throw new Error("Un allegato non ha il suo file.");
      if (prima) {                                      // campi storici tolti: via anche i loro file
        if (prima.audio && prima.audio.id && (!v.audio || v.audio.id !== prima.audio.id)) viaA.push(prima.audio.id);
        if (prima.model && prima.model.prev && prima.model.prev.id && (!v.model || v.model.id !== prima.model.id)) viaF.push(prima.model.prev.id);
        if (prima.video && prima.video.prev && prima.video.prev.id && (!v.video || v.video.id !== prima.video.id)) viaF.push(prima.video.prev.id);
      }
      for (const [id, x] of prime) if (!ora.has(id)) { if (x.k === "foto") viaF.push(id); else if (x.k === "audio") viaA.push(id); else { (x.k === "modello" ? viaMo : viaV).push(id); if (x.prev && x.prev.id) viaF.push(x.prev.id); } }
    }
    const riga = nuovaRiga(v, azione, autore, riassunto, dettagli, prima, extra);
    await scrivi(["voci", "log", "foto", "audio", "modelli", "video"], o => { xF.forEach(r => o.foto.put(r)); xA.forEach(r => o.audio.put(r)); xM.forEach(r => o.modelli.put(r)); xV.forEach(r => o.video.put(r)); viaF.forEach(i => o.foto.delete(i)); viaA.forEach(i => o.audio.delete(i)); viaMo.forEach(i => o.modelli.delete(i)); viaV.forEach(i => o.video.delete(i)); o.voci.put(v); o.log.put(riga); if (rec) o.foto.put(rec); if (recA) o.audio.put(recA); if (recM) o.modelli.put(recM); if (recP) o.foto.put(recP); if (modVia) o.modelli.delete(modVia); if (recV) o.video.put(recV); if (recVP) o.foto.put(recVP); if (vidVia) o.video.delete(vidVia); });
    if (!db) { xF.forEach(r => fotoMem.set(r.id, r)); xA.forEach(r => audioMem.set(r.id, r)); xM.forEach(r => modMem.set(r.id, r)); xV.forEach(r => videoMem.set(r.id, r)); viaF.forEach(i => fotoMem.delete(i)); viaA.forEach(i => audioMem.delete(i)); viaMo.forEach(i => modMem.delete(i)); viaV.forEach(i => videoMem.delete(i)); }
    if (rec && !db) fotoMem.set(rec.id, rec); if (recA && !db) audioMem.set(recA.id, recA); if (!db) { if (recM) modMem.set(recM.id, recM); if (recP) fotoMem.set(recP.id, recP); if (modVia) modMem.delete(modVia); if (recV) videoMem.set(recV.id, recV); if (recVP) fotoMem.set(recVP.id, recVP); if (vidVia) videoMem.delete(vidVia); }
    voci = voci.filter(x => x.id !== v.id).concat([v]); log = log.concat([riga]); avvisa(); return v;
  }
  /* Elimina per sempre: solo da una voce gia' eliminata e solo per Tommaso. La voce diventa un'impronta senza contenuto (versione molto alta, cosi' nessun telefono la riporta in vita);
     foto, audio e cronologia di quella voce spariscono da questo telefono e, alla sincronizzazione, dagli altri. Resta una riga di registro senza dettagli. Non si puo' annullare. */
  async function eliminaPerSempre(id, autore) {
    if (root.Sync && root.Sync.ospite && root.Sync.ospite()) throw new Error("Questo account è in sola lettura.");
    if (autore !== "tommaso") throw new Error("Solo Tommaso può eliminare per sempre.");
    const v = voci.find(x => x.id === id); if (!v) throw new Error("Voce non trovata.");
    if (v.purged) return v;
    if (!v.deleted) throw new Error("Prima elimina la voce: solo dopo si può eliminare per sempre.");
    const adesso = Date.now(), t = { id: v.id, kind: v.kind, version: (v.version || 1) + 1000, updatedAt: adesso, updatedBy: autore, createdAt: v.createdAt, createdBy: v.createdBy, when: 0, tzMin: 0, deleted: true, purged: true };
    if (v.kind === "memory") Object.assign(t, { title: "", text: "", photo: null, audio: null, model: null, video: null, media: [], pos: null });
    if (v.demo) t.demo = true;
    const ex = M.allegatiDi(v).filter(x => !x.legacy), exF = ex.flatMap(x => x.k === "foto" ? [x.id] : x.prev ? [x.prev.id] : []), exA = ex.filter(x => x.k === "audio").map(x => x.id), exM = ex.filter(x => x.k === "modello").map(x => x.id), exV = ex.filter(x => x.k === "video").map(x => x.id);
    const fotoId = v.photo && v.photo.id, audioId = v.audio && v.audio.id, modId = v.model && v.model.id, prevId = v.model && v.model.prev && v.model.prev.id, vidId = v.video && v.video.id, vprevId = v.video && v.video.prev && v.video.prev.id, via = log.filter(e => e.ref === id).map(e => e.id);
    const riga = { id: uuid(), at: adesso, tzMin: fusoOra(), author: autore, action: "elimina-per-sempre", kind: tipoRiga(v), ref: "", summary: v.kind === "memory" ? "Ricordo eliminato per sempre" : "Voce eliminata per sempre", dettagli: [], prima: null, dopo: null };
    if (v.demo) riga.demo = true;
    await scrivi(["voci", "log", "foto", "audio", "modelli", "video"], o => { o.voci.put(t); via.forEach(i => o.log.delete(i)); o.log.put(riga); exF.forEach(i => o.foto.delete(i)); exA.forEach(i => o.audio.delete(i)); exM.forEach(i => o.modelli.delete(i)); exV.forEach(i => o.video.delete(i)); if (fotoId) o.foto.delete(fotoId); if (audioId) o.audio.delete(audioId); if (modId) o.modelli.delete(modId); if (prevId) o.foto.delete(prevId); if (vidId) o.video.delete(vidId); if (vprevId) o.foto.delete(vprevId); });
    if (!db) { exF.forEach(i => fotoMem.delete(i)); exA.forEach(i => audioMem.delete(i)); exM.forEach(i => modMem.delete(i)); exV.forEach(i => videoMem.delete(i)); if (fotoId) fotoMem.delete(fotoId); if (audioId) audioMem.delete(audioId); if (modId) modMem.delete(modId); if (prevId) fotoMem.delete(prevId); if (vidId) videoMem.delete(vidId); if (vprevId) fotoMem.delete(vprevId); }
    voci = voci.filter(x => x.id !== id).concat([t]); log = log.filter(e => e.ref !== id).concat([riga]); avvisa(); return t;
  }
  async function foto(id) { if (!id) return null; return db ? uno("foto", id) : (fotoMem.get(id) || null); }
  async function audio(id) { if (!id) return null; return db ? uno("audio", id) : (audioMem.get(id) || null); }
  async function modello(id) { if (!id) return null; return db ? uno("modelli", id) : (modMem.get(id) || null); }
  async function video(id) { if (!id) return null; return db ? uno("video", id) : (videoMem.get(id) || null); }
  let coda = Promise.resolve(); const inCorso = new Map();
  async function miniatura(id) {
    if (!id) return null; const rec = await foto(id); if (!rec) return null; if (rec.thumb) return rec.thumb; if (inCorso.has(id)) return inCorso.get(id);
    const p = coda = coda.then(async () => {
      try {
        if (!root.Foto || !root.Foto.miniaturaDa) return null; const t = await root.Foto.miniaturaDa(rec.data); if (!thumbValida(t)) return null;
        const nuovo = Object.assign({}, rec, { thumb: t }); if (db) await scrivi(["foto"], o => o.foto.put(nuovo)); else fotoMem.set(id, nuovo); return t;
      } catch (e) { return null; } finally { inCorso.delete(id); }
    });
    inCorso.set(id, p); return p;
  }
  async function impostaK(k, valore, autore, riassunto) {
    if (root.Sync && root.Sync.ospite && root.Sync.ospite()) throw new Error("Questo account è in sola lettura.");
    const v = { valore, updatedAt: Date.now(), by: autore };
    const riga = { id: uuid(), at: Date.now(), tzMin: fusoOra(), author: autore, action: "impostazione", kind: "impostazione", ref: k, summary: riassunto || k, dettagli: [], prima: imp[k] ? clona(imp[k]) : null, dopo: clona(v) };
    await scrivi(["meta", "log"], o => { o.meta.put({ k, v }); o.log.put(riga); }); imp[k] = v; log = log.concat([riga]); avvisa();
  }
  const FORMATO = "india-26-27";
  async function esporta() {
    const f = db ? await tutto("foto") : [...fotoMem.values()];
    const a = (db ? await tutto("audio") : [...audioMem.values()]).map(r => ({ id: r.id, mime: r.mime, dur: r.dur, bytes: r.bytes, at: r.at, by: r.by, ref: r.ref, b64: bufToB64(r.buf) }));
    return { app: FORMATO, v: 3, esportatoIl: Date.now(), voci: clona(voci), log: clona(log), impostazioni: clona(imp), foto: f, audio: a };
  }
  function vocePlausibile(v) {
    try {
      if (v && v.purged === true) return typeof v.id === "string" && v.id.length > 0 && ["expense", "settlement", "memory"].includes(v.kind) && Number.isInteger(v.version) && v.version >= 1 && v.deleted === true;   // eliminata per sempre: resta solo l'impronta, senza contenuto
      if (!v || typeof v.id !== "string" || !Number.isInteger(v.when)) return false;
      if (v.photo != null && (typeof v.photo !== "object" || typeof v.photo.id !== "string")) return false;
      if (v.kind === "memory") {
        if (v.model != null && (typeof v.model !== "object" || typeof v.model.id !== "string" || !TIPI_MOD.includes(v.model.tipo) || !v.model.prev || typeof v.model.prev.id !== "string")) return false;
        if (!Number.isInteger(v.tzMin) || typeof v.title !== "string" || typeof v.text !== "string") return false;
        if (v.title.length > M.MAX_TITOLO || v.text.length > M.MAX_TESTO) return false;
        if (v.audio != null && (typeof v.audio !== "object" || typeof v.audio.id !== "string")) return false;
        if (v.video != null && (typeof v.video !== "object" || typeof v.video.id !== "string" || !v.video.prev || typeof v.video.prev.id !== "string")) return false;
        if (v.media != null && (!Array.isArray(v.media) || v.media.length > 60 || v.media.some(x => !x || typeof x.id !== "string" || !["foto", "audio", "modello", "video"].includes(x.k) || ((x.k === "modello" || x.k === "video") && (!x.prev || typeof x.prev.id !== "string"))))) return false;
        return M.elementiRicordo(v).length > 0;
      }
      if (!Number.isInteger(v.amountEUR) || v.amountEUR <= 0) return false;
      if (v.kind === "settlement") return M.IDS.includes(v.from) && M.IDS.includes(v.to) && v.from !== v.to;
      if (v.kind !== "expense" || !Array.isArray(v.payers) || !Array.isArray(v.shares)) return false;
      const s = a => a.reduce((x, y) => x + y.eur, 0);
      return s(v.payers) === v.amountEUR && s(v.shares) === v.amountEUR && [...v.payers, ...v.shares].every(p => M.IDS.includes(p.person));
    } catch { return false; }
  }
  async function importa(obj) {
    if (!obj || obj.app !== FORMATO || !Array.isArray(obj.voci) || !Array.isArray(obj.log)) throw new Error("Il file non è un backup di questa app");
    const buone = obj.voci.filter(vocePlausibile), scartate = obj.voci.length - buone.length;
    const u = M.unisci(voci, buone), purgate = new Set(u.voci.filter(v => v.purged).map(v => v.id));   // eliminate per sempre: spariscono anche foto, audio e cronologia (qui e da qualsiasi backup o sincronizzazione che le riporti)
    const daTogliere = voci.filter(v => purgate.has(v.id) && !v.purged), fotoVia = daTogliere.flatMap(v => [...M.allegatiDi(v).filter(x => !x.legacy).map(x => x.k === "foto" ? x.id : x.prev && x.prev.id), v.photo && v.photo.id, v.model && v.model.prev && v.model.prev.id, v.video && v.video.prev && v.video.prev.id]).filter(Boolean), modelloVia = daTogliere.flatMap(v => [v.model && v.model.id, ...M.allegatiDi(v).filter(x => !x.legacy && x.k === "modello").map(x => x.id)]).filter(Boolean), videoVia = daTogliere.flatMap(v => [v.video && v.video.id, ...M.allegatiDi(v).filter(x => !x.legacy && x.k === "video").map(x => x.id)]).filter(Boolean), audioVia = daTogliere.flatMap(v => [v.audio && v.audio.id, ...M.allegatiDi(v).filter(x => !x.legacy && x.k === "audio").map(x => x.id)]).filter(Boolean), logVia = log.filter(e => purgate.has(e.ref)).map(e => e.id);
    const l = M.unisciLog(log.filter(e => !purgate.has(e.ref)), obj.log.filter(e => e && typeof e.id === "string" && Number.isFinite(e.at) && !purgate.has(e.ref)));
    const nuoveImp = { ...imp };
    for (const [k, v] of Object.entries(obj.impostazioni || {})) if (!nuoveImp[k] || (v.updatedAt || 0) > (nuoveImp[k].updatedAt || 0)) nuoveImp[k] = v;
    const haveIds = new Set(db ? await chiavi("foto") : [...fotoMem.keys()]);
    const arrivo = Array.isArray(obj.foto) ? obj.foto : [], fotoNuove = [];
    for (const f of arrivo) if (fotoValida(f) && !haveIds.has(f.id) && !purgate.has(f.ref)) { haveIds.add(f.id); fotoNuove.push({ id: f.id, data: f.data, thumb: thumbValida(f.thumb) ? f.thumb : null, w: f.w, h: f.h, bytes: byteDi(f.data), at: f.at || Date.now(), by: f.by, ref: f.ref }); }
    const fotoScartate = arrivo.length - arrivo.filter(fotoValida).length;
    const haveA = new Set(db ? await chiavi("audio") : [...audioMem.keys()]);
    const arrA = Array.isArray(obj.audio) ? obj.audio : [], audioNuovi = []; let audioScartati = 0;
    for (const a of arrA) {
      const buf = a && typeof a.b64 === "string" ? b64ToBuf(a.b64) : null;
      const ok = a && typeof a.id === "string" && a.id && !purgate.has(a.ref) && buf && buf.byteLength > 0 && buf.byteLength <= MAX_AUDIO && typeof a.mime === "string" && a.mime.startsWith("audio/") && Number.isFinite(a.dur) && a.dur >= 0;
      if (!ok) { audioScartati++; continue; }
      if (!haveA.has(a.id)) { haveA.add(a.id); audioNuovi.push({ id: a.id, buf, mime: a.mime, dur: a.dur, bytes: buf.byteLength, at: a.at || Date.now(), by: a.by, ref: a.ref }); }
    }
    const haveM = new Set(db ? await chiavi("modelli") : [...modMem.keys()]);
    const arrM = Array.isArray(obj.modelli) ? obj.modelli : [], modelliNuovi = []; let modelliScartati = 0;           // i modelli arrivano solo dalla sincronizzazione (mai dal backup: pesano troppo)
    for (const m of arrM) {
      const buf = m ? toBuf(m.buf) : null;
      const ok = m && typeof m.id === "string" && m.id && !purgate.has(m.ref) && buf && buf.byteLength > 0 && buf.byteLength <= MAX_MODELLO && TIPI_MOD.includes(m.tipo);
      if (!ok) { modelliScartati++; continue; }
      if (!haveM.has(m.id)) { haveM.add(m.id); modelliNuovi.push({ id: m.id, buf, tipo: m.tipo, nome: String(m.nome || "").slice(0, 40), bytes: buf.byteLength, at: m.at || Date.now(), by: m.by, ref: m.ref }); }
    }
    const haveV = new Set(db ? await chiavi("video") : [...videoMem.keys()]);
    const arrV = Array.isArray(obj.video) ? obj.video : [], videoNuovi = []; let videoScartati = 0;           // i video arrivano solo dalla sincronizzazione (mai dal backup: pesano troppo)
    for (const x of arrV) {
      const buf = x ? toBuf(x.buf) : null;
      const ok = x && typeof x.id === "string" && x.id && !purgate.has(x.ref) && buf && buf.byteLength > 0 && buf.byteLength <= MAX_VIDEO && typeof x.mime === "string" && x.mime.startsWith("video/") && Number.isFinite(x.dur) && x.dur >= 0 && Number.isFinite(x.w) && Number.isFinite(x.h);
      if (!ok) { videoScartati++; continue; }
      if (!haveV.has(x.id)) { haveV.add(x.id); videoNuovi.push({ id: x.id, buf, mime: String(x.mime).slice(0, 40), dur: x.dur, w: x.w, h: x.h, bytes: buf.byteLength, at: x.at || Date.now(), by: x.by, ref: x.ref }); }
    }
    await scrivi(["voci", "log", "meta", "foto", "audio", "modelli", "video"], o => { videoVia.forEach(i => o.video.delete(i)); videoNuovi.forEach(m => o.video.put(m)); logVia.forEach(i => o.log.delete(i)); fotoVia.forEach(i => o.foto.delete(i)); audioVia.forEach(i => o.audio.delete(i)); modelloVia.forEach(i => o.modelli.delete(i)); modelliNuovi.forEach(m => o.modelli.put(m)); u.voci.forEach(v => o.voci.put(v)); l.log.forEach(e => o.log.put(e)); Object.entries(nuoveImp).forEach(([k, v]) => o.meta.put({ k, v })); fotoNuove.forEach(f => o.foto.put(f)); audioNuovi.forEach(a => o.audio.put(a)); });
    if (!db) { videoVia.forEach(i => videoMem.delete(i)); videoNuovi.forEach(m => videoMem.set(m.id, m)); fotoVia.forEach(i => fotoMem.delete(i)); audioVia.forEach(i => audioMem.delete(i)); modelloVia.forEach(i => modMem.delete(i)); modelliNuovi.forEach(m => modMem.set(m.id, m)); fotoNuove.forEach(f => fotoMem.set(f.id, f)); audioNuovi.forEach(a => audioMem.set(a.id, a)); }
    voci = u.voci; log = l.log; imp = nuoveImp; avvisa();
    const mancanti = voci.filter(v => !v.deleted).reduce((s, v) => s + (v.photo && v.photo.id && !haveIds.has(v.photo.id) ? 1 : 0) + M.allegatiDi(v).filter(x => !x.legacy && x.k === "foto" && !haveIds.has(x.id)).length, 0);
    const audioMancanti = voci.filter(v => !v.deleted).reduce((s, v) => s + (v.audio && v.audio.id && !haveA.has(v.audio.id) ? 1 : 0) + M.allegatiDi(v).filter(x => !x.legacy && x.k === "audio" && !haveA.has(x.id)).length, 0);
    const modelliMancanti = voci.filter(v => !v.deleted).reduce((s, v) => s + (v.model && v.model.id && !haveM.has(v.model.id) ? 1 : 0) + M.allegatiDi(v).filter(x => !x.legacy && x.k === "modello" && !haveM.has(x.id)).length, 0);
    const videoMancanti = voci.filter(v => !v.deleted).reduce((s, v) => s + (v.video && v.video.id && !haveV.has(v.video.id) ? 1 : 0) + M.allegatiDi(v).filter(x => !x.legacy && x.k === "video" && !haveV.has(x.id)).length, 0);
    return { nuove: u.nuove, aggiornate: u.aggiornate, scartate, logNuovi: l.nuovi, foto: fotoNuove.length, fotoScartate, fotoMancanti: mancanti, audio: audioNuovi.length, audioScartati, audioMancanti, modelli: modelliNuovi.length, modelliScartati, modelliMancanti, video: videoNuovi.length, videoScartati, videoMancanti };
  }
  async function rimuoviDemo() {
    const idv = voci.filter(v => v.demo).map(v => v.id), idl = log.filter(e => e.demo).map(e => e.id);
    await scrivi(["voci", "log"], o => { idv.forEach(i => o.voci.delete(i)); idl.forEach(i => o.log.delete(i)); });
    voci = voci.filter(v => !v.demo); log = log.filter(e => !e.demo); avvisa(); return idv.length;
  }
  async function azzera() { await scrivi(["voci", "log", "meta", "foto", "audio", "modelli", "video"], o => { o.voci.clear(); o.log.clear(); o.meta.clear(); o.foto.clear(); o.audio.clear(); o.modelli.clear(); o.video.clear(); }); fotoMem.clear(); audioMem.clear(); modMem.clear(); videoMem.clear(); voci = []; log = []; imp = {}; avvisa(); }
  async function contaVideo() { return db ? (await chiavi("video")).length : videoMem.size; }
  async function contaFoto() { return db ? (await chiavi("foto")).length : fotoMem.size; }
  async function contaModelli() { return db ? (await chiavi("modelli")).length : modMem.size; }
  async function contaAudio() { return db ? (await chiavi("audio")).length : audioMem.size; }
  root.Dati = { pesoMedia, FORMATO, impTutte: () => clona(imp), init, uuid, salva, foto, audio, modello, miniatura, contaFoto, contaAudio, contaModelli, contaVideo, video, MAX_MODELLO, MAX_VIDEO, impostaK, esporta, importa, rimuoviDemo, azzera, eliminaPerSempre,
    voci: () => voci, conti: () => voci.filter(v => v.kind !== "memory" && !v.purged), ricordi: () => voci.filter(v => v.kind === "memory" && !v.purged),
    log: () => log, imp: k => imp[k] ? imp[k].valore : undefined, impInfo: k => imp[k] || null,
    onChange: f => ascoltatori.push(f), get persistente() { return persistente; }, get pronto() { return pronto; } };
})(typeof window !== "undefined" ? window : globalThis);
