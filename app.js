
"use strict";
const VERSION = "2";
const SESSION = Math.random().toString(36).slice(2, 8);
const $ = id => document.getElementById(id);
const fmt = t => new Date(t).toLocaleString("it-IT", { hour12: false });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const kb = n => Math.round(n / 1024);
$("ver").textContent = VERSION;

// ---------- IndexedDB (versione 2: aggiunge chunks e gps, conserva i dati della v1) ----------
let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open("prova", 2);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains("recs")) d.createObjectStore("recs", { keyPath: "id", autoIncrement: true });
      if (!d.objectStoreNames.contains("notes")) d.createObjectStore("notes", { keyPath: "id", autoIncrement: true });
      if (!d.objectStoreNames.contains("gps")) d.createObjectStore("gps", { keyPath: "id", autoIncrement: true });
      if (!d.objectStoreNames.contains("chunks")) {
        const s = d.createObjectStore("chunks", { keyPath: "id", autoIncrement: true });
        s.createIndex("byRec", "recId");
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode);
    const st = t.objectStore(store);
    let req;
    try { req = fn(st); } catch (e) { rej(e); return; }
    t.oncomplete = () => res(req && req.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
const add = (s, v) => tx(s, "readwrite", st => st.add(v));
const put = (s, v) => tx(s, "readwrite", st => st.put(v));
const all = s => tx(s, "readonly", st => st.getAll());
const clear = s => tx(s, "readwrite", st => st.clear());
const chunksOf = id => tx("chunks", "readonly", st => st.index("byRec").getAll(IDBKeyRange.only(id)))
  .then(a => a.sort((x, y) => x.seq - y.seq));

// ---------- Utilità ----------
const standalone = () => window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
function getLaunches() { try { return JSON.parse(localStorage.getItem("launches") || "[]"); } catch { return []; } }
function logLaunch() {
  const l = getLaunches();
  l.push({ t: Date.now(), standalone: standalone(), online: navigator.onLine, sess: SESSION, v: VERSION });
  localStorage.setItem("launches", JSON.stringify(l.slice(-30)));
}
const MIMES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/aac"];
const supportedMimes = () => (window.MediaRecorder && MediaRecorder.isTypeSupported) ? MIMES.filter(m => MediaRecorder.isTypeSupported(m)) : [];

// ---------- 0. Stato ----------
async function renderState() {
  const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
  const persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : "n/d";
  const sw = "serviceWorker" in navigator ? (navigator.serviceWorker.controller ? "attivo" : "non ancora attivo") : "NON supportato";
  const rows = [
    ["Installata sulla Home", standalone() ? '<span class="ok">sì</span>' : '<span class="ko">no — apri dall\'icona</span>'],
    ["Online (navigator.onLine)", navigator.onLine ? "sì" : "no"],
    ["Service worker", sw],
    ["Archivio persistente", String(persisted)],
    ["Spazio usato / disponibile", est ? `${(est.usage / 1048576).toFixed(1)} MB / ${(est.quota / 1048576).toFixed(0)} MB` : "n/d"],
    ["Blocco schermo (Wake Lock)", "wakeLock" in navigator ? "supportato" : '<span class="ko">non supportato</span>'],
    ["Formati audio", supportedMimes().join(", ") || '<span class="ko">nessuno</span>'],
    ["Avvii registrati", String(getLaunches().length)],
  ];
  $("state").innerHTML = rows.map(r => `<div class="row"><b>${r[0]}</b>: ${r[1]}</div>`).join("");
}
addEventListener("online", renderState);
addEventListener("offline", renderState);

// ---------- 1. GPS ----------
function getPos() {
  return new Promise(resolve => {
    const t0 = performance.now();
    if (!navigator.geolocation) return resolve({ ok: false, err: "geolocation non supportata", ms: 0 });
    navigator.geolocation.getCurrentPosition(
      p => resolve({ ok: true, lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy,
                     ts: p.timestamp, age: Date.now() - p.timestamp, ms: Math.round(performance.now() - t0) }),
      e => resolve({ ok: false, err: `${e.code}: ${e.message}`, ms: Math.round(performance.now() - t0) }),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  });
}
async function readGps(label) {
  const r = await getPos();
  try {
    await add("gps", { t: Date.now(), label, online: navigator.onLine, ok: r.ok, ms: r.ms,
                       acc: r.acc ?? null, age: r.age ?? null, err: r.err ?? null });
  } catch {}
  return r;
}
async function renderGpsHist() {
  const h = (await all("gps")).slice(-6).reverse();
  $("gpsHist").innerHTML = h.map(g => `<div class="row">${fmt(g.t)} · ${g.online ? "online" : "offline"} · ` +
    (g.ok ? `${g.ms} ms · ±${Math.round(g.acc)} m · età fix ${Math.round(g.age / 1000)} s` : `<span class="ko">${esc(g.err)}</span>`) + `</div>`).join("");
}
$("gpsBtn").onclick = async () => {
  $("gpsOut").textContent = "Cerco la posizione…";
  const r = await readGps("manuale");
  $("gpsOut").textContent = r.ok
    ? `OK in ${r.ms} ms · precisione ±${Math.round(r.acc)} m · età del fix ${Math.round(r.age / 1000)} s`
    : `ERRORE dopo ${r.ms} ms: ${r.err}`;
  renderGpsHist();
};
let walk = null;
$("walkBtn").onclick = () => {
  if (walk) { clearInterval(walk); walk = null; $("walkBtn").textContent = "Prova passeggiata (ogni 20 s)"; return; }
  $("walkBtn").textContent = "■ Ferma passeggiata";
  const tick = async () => { await readGps("passeggiata"); renderGpsHist(); };
  tick(); walk = setInterval(tick, 20000);
};

// ---------- 2. Audio a pezzi ----------
let cur = null;
let sessionRecs = 0;
let uiTimer = null;

async function lockScreen(c) {
  if (!("wakeLock" in navigator)) return "non supportato";
  try {
    const wl = await navigator.wakeLock.request("screen");
    c.wl = wl;
    wl.addEventListener("release", () => { c.meta.wlReleased++; });
    return "ok";
  } catch (e) { return "errore " + (e.name || e); }
}

async function startRec(partOf) {
  if (cur) return;
  try {
    const tg = performance.now();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const gumMs = Math.round(performance.now() - tg);
    const mime = $("mimeSel").value;
    const bps = Number($("bpsSel").value) || 0;
    const opts = {};
    if (mime) opts.mimeType = mime;
    if (bps) opts.audioBitsPerSecond = bps;
    const mr = new MediaRecorder(stream, opts);
    const meta = {
      t0: Date.now(), status: "recording", source: "mic", mime: mr.mimeType || mime || "(default)", bps,
      gumMs, firstInSession: sessionRecs === 0, session: SESSION, partOf: partOf || null,
      hidden: 0, hiddenMs: 0, mutes: 0, muteMs: 0, trackEnded: false, interrupted: false,
      wakeLock: "n/d", wlReleased: 0, chunks: 0, bytes: 0, lastChunkAt: null, gps: null, events: [], v: VERSION,
    };
    meta.id = await put("recs", meta);
    const c = { mr, stream, meta, seq: 0, writes: Promise.resolve(), userStopped: false, done: false, hiddenAt: null, muteAt: null, wl: null };
    cur = c;
    sessionRecs++;

    mr.ondataavailable = e => {
      if (!e.data || !e.data.size) return;
      const seq = ++c.seq, at = Date.now(), blob = e.data;
      meta.chunks++; meta.bytes += blob.size; meta.lastChunkAt = at;
      c.writes = c.writes.then(() => add("chunks", { recId: meta.id, seq, at, blob })).catch(err => { meta.events.push("errore scrittura pezzo: " + err); });
    };
    mr.onerror = e => meta.events.push("errore recorder: " + (e.error?.name || "?"));
    mr.onstop = () => {
      if (!c.userStopped) { meta.interrupted = true; meta.events.push("stop dal sistema a " + Math.round((Date.now() - meta.t0) / 1000) + "s"); }
      finalize(c);
    };
    stream.getTracks().forEach(t => {
      t.addEventListener("ended", () => { meta.trackEnded = true; meta.events.push("traccia terminata a " + Math.round((Date.now() - meta.t0) / 1000) + "s"); });
      t.addEventListener("mute", () => { meta.mutes++; c.muteAt = Date.now(); meta.events.push("mute a " + Math.round((Date.now() - meta.t0) / 1000) + "s"); });
      t.addEventListener("unmute", () => { if (c.muteAt) meta.muteMs += Date.now() - c.muteAt; c.muteAt = null; meta.events.push("unmute a " + Math.round((Date.now() - meta.t0) / 1000) + "s"); });
    });

    mr.start(1000);                      // un pezzo al secondo
    meta.wakeLock = await lockScreen(c);
    readGps("audio").then(r => { meta.gps = r.ok ? { ok: true, acc: r.acc, age: r.age, ms: r.ms, lat: r.lat, lon: r.lon } : { ok: false, err: r.err }; });

    $("recBtn").disabled = true; $("stopBtn").disabled = false;
    let ticks = 0;
    uiTimer = setInterval(() => {
      ticks++;
      $("recInfo").innerHTML = `<b class="ko">● ${Math.round((Date.now() - meta.t0) / 1000)} s</b> · ${kb(meta.bytes)} KB · ${meta.chunks} pezzi · schermo: ${esc(meta.wakeLock)}`;
      if (ticks % 10 === 0) put("recs", meta).catch(() => {});
    }, 500);
  } catch (e) {
    $("recInfo").innerHTML = `<span class="ko">Errore microfono: ${esc(e.name)} ${esc(e.message)}</span>`;
  }
}

async function finalize(c) {
  if (c.done) return;
  c.done = true;
  clearInterval(uiTimer);
  try { c.stream.getTracks().forEach(t => t.stop()); } catch {}
  try { if (c.wl) c.wl.release(); } catch {}
  await c.writes;
  const m = c.meta;
  m.dur = Math.round(((m.lastChunkAt || Date.now()) - m.t0) / 1000);   // fino all'ultimo pezzo ricevuto
  m.wall = Math.round((Date.now() - m.t0) / 1000);                       // orologio
  m.status = (m.interrupted || m.trackEnded) ? "interrotta" : "ok";
  try { await put("recs", m); } catch (e) { alert("Salvataggio fallito: " + e); }
  cur = null;
  $("recBtn").disabled = false; $("stopBtn").disabled = true;
  let html = `<small>Salvata: ${m.dur} s di audio, ${kb(m.bytes)} KB, ${m.chunks} pezzi · ${esc(m.mime)}</small>`;
  if (m.status === "interrotta") {
    html = `<div class="banner">⚠ Registrazione <b>interrotta</b> dopo ${m.dur} s. L'audio registrato fino a quel punto è salvato (${kb(m.bytes)} KB).<br>` +
      `<button id="contBtn">Continua (nuova parte)</button></div>` + html;
  }
  $("recInfo").innerHTML = html;
  if ($("contBtn")) $("contBtn").onclick = () => startRec(m.id);
  renderRecs(); renderState();
}

$("recBtn").onclick = () => startRec(null);
$("stopBtn").onclick = () => { if (cur && cur.mr.state !== "inactive") { cur.userStopped = true; cur.mr.stop(); } };

document.addEventListener("visibilitychange", () => {
  if (!cur) return;
  const c = cur;
  if (document.visibilityState === "hidden") {
    c.hiddenAt = Date.now(); c.meta.hidden++;
    c.meta.events.push("app in background a " + Math.round((Date.now() - c.meta.t0) / 1000) + "s");
  } else {
    if (c.hiddenAt) c.meta.hiddenMs += Date.now() - c.hiddenAt;
    c.hiddenAt = null;
    c.meta.events.push("app di nuovo visibile a " + Math.round((Date.now() - c.meta.t0) / 1000) + "s");
    lockScreen(c);                       // il blocco si perde in background: lo richiediamo di nuovo
  }
});

// Registrazioni rimaste "in corso" perché l'app è stata chiusa/uccisa: recupero dei pezzi salvati
async function recoverOrphans() {
  const recs = await all("recs");
  for (const r of recs) {
    if (r.status !== "recording" || (cur && cur.meta.id === r.id)) continue;
    const ch = await chunksOf(r.id);
    r.chunks = ch.length;
    r.bytes = ch.reduce((a, c) => a + c.blob.size, 0);
    const last = ch.length ? ch[ch.length - 1].at : r.t0;
    r.dur = Math.round((last - r.t0) / 1000);
    r.status = "recuperata";
    r.events = (r.events || []).concat(["recuperata all'avvio (app chiusa durante la registrazione)"]);
    await put("recs", r);
  }
}

async function blobOf(r) {
  if (r.blob) return r.blob;                       // registrazioni della v1
  const ch = await chunksOf(r.id);
  return new Blob(ch.map(c => c.blob), { type: r.mime });
}
function measure(blob) {
  return new Promise(res => {
    const a = new Audio();
    const url = URL.createObjectURL(blob);
    let done = false;
    const fin = v => { if (done) return; done = true; try { URL.revokeObjectURL(url); } catch {} res(v); };
    a.preload = "metadata";
    a.onloadedmetadata = () => {
      if (isFinite(a.duration)) fin(a.duration);
      else { a.currentTime = 1e101; a.ontimeupdate = () => { if (isFinite(a.duration)) fin(a.duration); }; }
    };
    a.onerror = () => fin(null);
    setTimeout(() => fin(null), 5000);
    a.src = url;
  });
}
$("measBtn").onclick = async () => {
  $("measBtn").disabled = true;
  for (const r of await all("recs")) {
    if (r.status === "recording") continue;
    const blob = await blobOf(r);
    r.realDur = blob.size ? await measure(blob) : 0;
    if (r.realDur != null) r.realDur = Math.round(r.realDur * 10) / 10;
    await put("recs", r);
  }
  $("measBtn").disabled = false;
  renderRecs();
};
$("impFile").onchange = async e => {
  for (const f of e.target.files) {
    const id = await put("recs", { t0: f.lastModified || Date.now(), status: "ok", source: "import", mime: f.type || "audio/?",
      bytes: f.size, chunks: 1, dur: null, events: ["importato: " + f.name], v: VERSION, gps: null, hidden: 0, hiddenMs: 0, mutes: 0, muteMs: 0 });
    await add("chunks", { recId: id, seq: 1, at: Date.now(), blob: f });
  }
  e.target.value = "";
  renderRecs();
};
async function renderRecs() {
  const list = (await all("recs")).reverse();
  const box = $("recList"); box.innerHTML = "";
  for (const r of list) {
    const d = document.createElement("div"); d.className = "row";
    const st = r.status === "ok" ? '<span class="ok">ok</span>' : r.status ? `<span class="ko">${esc(r.status)}</span>` : "v1";
    const g = r.gps ? (r.gps.ok ? `GPS ±${Math.round(r.gps.acc)} m` : "GPS errore") : "";
    const size = r.blob ? r.blob.size : (r.bytes || 0);
    d.innerHTML = `${fmt(r.t0)} · ${st} · ${r.dur ?? "?"} s${r.realDur != null ? ` (reale ${r.realDur} s)` : ""} · ${kb(size)} KB · ` +
      `<span class="pill">${esc(r.mime || "")}</span> ${g}` +
      (r.hidden ? ` · background ${r.hidden}x` : "") + (r.trackEnded ? ` · <span class="ko">mic interrotto</span>` : "") +
      (r.source === "import" ? " · importato" : "");
    const b = document.createElement("button"); b.className = "sec"; b.textContent = "▶ Ascolta";
    b.onclick = async () => {
      const blob = await blobOf(r);
      if (!blob.size) { b.textContent = "vuota (0 KB)"; return; }
      const a = document.createElement("audio"); a.controls = true; a.src = URL.createObjectURL(blob);
      d.appendChild(a); a.play().catch(() => {}); b.remove();
    };
    d.appendChild(document.createElement("br")); d.appendChild(b);
    box.appendChild(d);
  }
}

// ---------- 3. Note: si salvano subito, il GPS si aggiunge dopo ----------
$("noteBtn").onclick = async () => {
  const txt = $("noteTxt").value.trim();
  if (!txt) return;
  const n = { t: Date.now(), txt, gps: null, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, offMin: -new Date().getTimezoneOffset() };
  $("noteTxt").value = "";
  n.id = await put("notes", n);
  renderNotes();
  const r = await readGps("nota");
  n.gps = r.ok ? { ok: true, acc: r.acc, age: r.age, ms: r.ms, lat: r.lat, lon: r.lon } : { ok: false, err: r.err };
  await put("notes", n);
  renderNotes();
};
async function renderNotes() {
  const list = (await all("notes")).reverse();
  $("noteList").innerHTML = list.map(n =>
    `<div class="row">${fmt(n.t)} (${esc(n.tz)}, UTC${n.offMin >= 0 ? "+" : ""}${n.offMin / 60}) · ` +
    (n.gps ? (n.gps.ok ? `GPS ±${Math.round(n.gps.acc)} m` : "GPS errore") : "GPS in corso…") + ` — ${esc(n.txt)}</div>`).join("");
}

// ---------- 4. Rete ----------
$("pingBtn").onclick = async () => {
  $("pingOut").textContent = "…";
  const t0 = performance.now();
  try {
    const r = await fetch("ping.txt?" + Date.now(), { cache: "no-store" });
    $("pingOut").textContent = `Rete OK (${r.status}) in ${Math.round(performance.now() - t0)} ms`;
  } catch (e) { $("pingOut").textContent = `Nessuna rete: ${e.message}`; }
};

// ---------- 5. Report (senza coordinate) ----------
$("repBtn").onclick = async () => {
  const est = navigator.storage?.estimate ? await navigator.storage.estimate() : {};
  const recs = (await all("recs")).map(r => {
    const bytes = r.blob ? r.blob.size : (r.bytes || 0);
    return {
      id: r.id, v: r.v || 1, t: fmt(r.t0), source: r.source || "mic", status: r.status || "v1",
      durAudio: r.dur ?? null, durReale: r.realDur ?? null, kb: kb(bytes), pezzi: r.chunks ?? null,
      kbPerSec: r.dur ? +(bytes / 1024 / r.dur).toFixed(1) : null, mime: r.mime, bps: r.bps ?? null,
      gps: r.gps ? (r.gps.ok ? `ok ${r.gps.ms}ms ±${Math.round(r.gps.acc)}m età ${Math.round(r.gps.age / 1000)}s` : r.gps.err) : null,
      background: r.hidden || 0, backgroundSec: Math.round((r.hiddenMs || 0) / 1000), mute: r.mutes || 0, muteSec: Math.round((r.muteMs || 0) / 1000),
      micTerminato: !!r.trackEnded, wakeLock: r.wakeLock ?? null, wlRilasciato: r.wlReleased ?? null,
      gumMs: r.gumMs ?? null, primaDellaSessione: r.firstInSession ?? null, sessione: r.session ?? null, eventi: r.events || [],
    };
  });
  const notes = (await all("notes")).map(n => ({ t: fmt(n.t), gps: n.gps ? (n.gps.ok ? `ok ±${Math.round(n.gps.acc)}m` : n.gps.err) : "assente" }));
  const gps = (await all("gps")).slice(-20).map(g => ({ t: fmt(g.t), label: g.label, online: g.online, ok: g.ok, ms: g.ms, acc: g.acc && Math.round(g.acc), etaSec: g.age != null ? Math.round(g.age / 1000) : null, err: g.err }));
  const rep = {
    versione: VERSION, sessione: SESSION, ua: navigator.userAgent, standalone: standalone(),
    storageMB: est.usage ? +(est.usage / 1048576).toFixed(1) : null, quotaMB: est.quota ? Math.round(est.quota / 1048576) : null,
    persisted: navigator.storage?.persisted ? await navigator.storage.persisted() : "n/d",
    wakeLockSupportato: "wakeLock" in navigator, formati: supportedMimes(),
    avvii: getLaunches().map(l => ({ t: fmt(l.t), standalone: l.standalone, online: l.online, sess: l.sess, v: l.v })),
    gpsLetture: gps, registrazioni: recs, note: notes,
  };
  $("repOut").textContent = JSON.stringify(rep, null, 1);
  try { await navigator.clipboard.writeText($("repOut").textContent); } catch {}
};
$("clrBtn").onclick = async () => {
  if (!confirm("Cancellare tutti i dati di prova?")) return;
  for (const s of ["recs", "notes", "chunks", "gps"]) await clear(s);
  localStorage.removeItem("launches");
  renderRecs(); renderNotes(); renderGpsHist(); renderState();
};

// ---------- Avvio ----------
(async () => {
  const ms = supportedMimes();
  $("mimeSel").innerHTML = ms.length ? ms.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join("") : '<option value="">predefinito</option>';
  if (navigator.storage?.persist) { try { await navigator.storage.persist(); } catch {} }
  logLaunch();
  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.register("sw.js");
      reg.addEventListener("updatefound", () => {
        $("updBanner").innerHTML = '<div class="banner">Nuova versione scaricata: chiudi l\'app del tutto e riaprila.</div>';
      });
    } catch (e) { console.log(e); }
    navigator.serviceWorker.addEventListener("controllerchange", renderState);
  }
  try { await recoverOrphans(); } catch (e) { console.log(e); }
  renderState(); renderRecs(); renderNotes(); renderGpsHist();
})();
