
"use strict";
const VERSION = "1";
const $ = id => document.getElementById(id);
const fmt = t => new Date(t).toLocaleString("it-IT", { hour12:false });
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]));
$("ver").textContent = VERSION;

// ---------- IndexedDB ----------
let dbp;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open("prova", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("recs", { keyPath: "id", autoIncrement: true });
      r.result.createObjectStore("notes", { keyPath: "id", autoIncrement: true });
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
    const req = fn(st);
    t.oncomplete = () => res(req && req.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
const add = (s, v) => tx(s, "readwrite", st => st.add(v));
const all = s => tx(s, "readonly", st => st.getAll());
const clear = s => tx(s, "readwrite", st => st.clear());

// ---------- Log degli avvii ----------
const standalone = () => window.navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
async function permState(name) {
  try { return (await navigator.permissions.query({ name })).state; }
  catch (e) { return "n/d"; }
}
function getLaunches() { try { return JSON.parse(localStorage.getItem("launches") || "[]"); } catch { return []; } }
async function logLaunch() {
  const l = getLaunches();
  l.push({
    t: Date.now(), standalone: standalone(), online: navigator.onLine,
    gps: await permState("geolocation"), mic: await permState("microphone"), v: VERSION
  });
  localStorage.setItem("launches", JSON.stringify(l.slice(-30)));
}

// ---------- 0. Stato ----------
async function renderState() {
  const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
  let persisted = "n/d";
  if (navigator.storage?.persisted) persisted = await navigator.storage.persisted();
  const sw = "serviceWorker" in navigator ? (navigator.serviceWorker.controller ? "attivo" : "non ancora attivo") : "NON supportato";
  const rows = [
    ["Installata sulla Home (standalone)", standalone() ? '<span class="ok">sì</span>' : '<span class="ko">no — apri dall\'icona sulla Home</span>'],
    ["Online (navigator.onLine)", navigator.onLine ? "sì" : "no"],
    ["Service worker", sw],
    ["Archivio persistente", String(persisted)],
    ["Spazio usato / disponibile", est ? `${(est.usage/1048576).toFixed(1)} MB / ${(est.quota/1048576).toFixed(0)} MB` : "n/d"],
    ["Permesso GPS", await permState("geolocation")],
    ["Permesso microfono", await permState("microphone")],
    ["MediaRecorder", typeof MediaRecorder !== "undefined" ? "sì" : '<span class="ko">no</span>'],
    ["Avvii registrati", String(getLaunches().length)],
  ];
  $("state").innerHTML = rows.map(r => `<div class="row"><b>${r[0]}</b>: ${r[1]}</div>`).join("");
}
addEventListener("online", renderState);
addEventListener("offline", renderState);

// ---------- 1. GPS ----------
let lastGps = null;
function getPos(opts) {
  return new Promise(resolve => {
    const t0 = performance.now();
    if (!navigator.geolocation) return resolve({ ok:false, err:"geolocation non supportata" });
    navigator.geolocation.getCurrentPosition(
      p => resolve({ ok:true, lat:p.coords.latitude, lon:p.coords.longitude, acc:p.coords.accuracy,
                     ts:p.timestamp, ms:Math.round(performance.now() - t0) }),
      e => resolve({ ok:false, err:`${e.code}: ${e.message}`, ms:Math.round(performance.now() - t0) }),
      Object.assign({ enableHighAccuracy:true, timeout:20000, maximumAge:0 }, opts));
  });
}
$("gpsBtn").onclick = async () => {
  $("gpsOut").textContent = "Cerco la posizione…";
  const r = await getPos();
  lastGps = r;
  $("gpsOut").textContent = r.ok
    ? `OK in ${r.ms} ms\nlat ${r.lat.toFixed(5)}  lon ${r.lon.toFixed(5)}\nprecisione ±${Math.round(r.acc)} m\nora fix ${fmt(r.ts)}`
    : `ERRORE dopo ${r.ms} ms: ${r.err}`;
  renderState();
};

// ---------- 2. Audio ----------
let rec = null;
function pickMime() {
  const c = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/aac"];
  return c.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";
}
$("recBtn").onclick = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio:true });
    const mime = pickMime();
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    const meta = { t0: Date.now(), mime: mr.mimeType || mime || "(default)", interrupted: false, hidden: 0, trackEnded: false, gps: null };
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(chunks, { type: mr.mimeType || mime });
      meta.dur = Math.round((Date.now() - meta.t0) / 1000);
      meta.size = blob.size;
      try { await add("recs", { ...meta, blob }); } catch (e) { meta.saveErr = String(e); alert("Salvataggio fallito: " + e); }
      rec = null;
      $("recBtn").disabled = false; $("stopBtn").disabled = true;
      $("recInfo").innerHTML = `<small>Salvata: ${meta.dur}s, ${(meta.size/1024).toFixed(0)} KB, ${esc(meta.mime)}</small>`;
      renderRecs(); renderState();
    };
    stream.getTracks().forEach(t => t.addEventListener("ended", () => { meta.trackEnded = true; }));
    mr.start();
    rec = { mr, meta };
    $("recBtn").disabled = true; $("stopBtn").disabled = false;
    $("recInfo").innerHTML = "<small>Registrazione in corso…</small>";
    getPos().then(r => { meta.gps = r; });   // non blocca la registrazione
  } catch (e) {
    $("recInfo").innerHTML = `<span class="ko">Errore microfono: ${esc(e.name)} ${esc(e.message)}</span>`;
  }
};
$("stopBtn").onclick = () => { if (rec && rec.mr.state !== "inactive") rec.mr.stop(); };
document.addEventListener("visibilitychange", () => {
  if (rec && document.visibilityState === "hidden") { rec.meta.hidden++; rec.meta.interrupted = true; }
});
async function renderRecs() {
  const list = await all("recs");
  const box = $("recList"); box.innerHTML = "";
  list.reverse().forEach(r => {
    const d = document.createElement("div"); d.className = "row";
    const g = r.gps ? (r.gps.ok ? `GPS ±${Math.round(r.gps.acc)} m` : "GPS errore") : "GPS —";
    d.innerHTML = `${fmt(r.t0)} · ${r.dur}s · ${(r.size/1024).toFixed(0)} KB · <span class="pill">${esc(r.mime)}</span> · ${g}` +
      (r.interrupted ? ` · <span class="ko">app in background durante la registrazione (${r.hidden}x)</span>` : "") +
      (r.trackEnded ? ` · <span class="ko">microfono interrotto dal sistema</span>` : "");
    const a = document.createElement("audio"); a.controls = true; a.src = URL.createObjectURL(r.blob);
    d.appendChild(a); box.appendChild(d);
  });
}

// ---------- 3. Note ----------
$("noteBtn").onclick = async () => {
  const txt = $("noteTxt").value.trim();
  if (!txt) return;
  const n = { t: Date.now(), txt, gps: null, tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
              offMin: -new Date().getTimezoneOffset() };
  $("noteTxt").value = "";
  await add("notes", n);          // salvata subito, il GPS si aggiunge se arriva
  renderNotes();
};
async function renderNotes() {
  const list = await all("notes");
  $("noteList").innerHTML = list.reverse().map(n =>
    `<div class="row">${fmt(n.t)} (${esc(n.tz)}, UTC${n.offMin>=0?"+":""}${n.offMin/60}) — ${esc(n.txt)}</div>`).join("");
}

// ---------- 4. Rete ----------
$("pingBtn").onclick = async () => {
  $("pingOut").textContent = "…";
  const t0 = performance.now();
  try {
    const r = await fetch("ping.txt?" + Date.now(), { cache: "no-store" });
    $("pingOut").textContent = `Rete OK (${r.status}) in ${Math.round(performance.now() - t0)} ms`;
  } catch (e) {
    $("pingOut").textContent = `Nessuna rete: ${e.message}`;
  }
};

// ---------- 5. Report ----------
$("repBtn").onclick = async () => {
  const est = navigator.storage?.estimate ? await navigator.storage.estimate() : {};
  const recs = (await all("recs")).map(r => ({ t: fmt(r.t0), dur: r.dur, kb: Math.round(r.size/1024), mime: r.mime,
    gps: r.gps ? (r.gps.ok ? `ok ${r.gps.ms}ms ±${Math.round(r.gps.acc)}m` : r.gps.err) : null,
    background: r.interrupted ? r.hidden : 0, micInterrotto: r.trackEnded }));
  const notes = (await all("notes")).length;
  const rep = {
    versione: VERSION, ua: navigator.userAgent, standalone: standalone(),
    storageMB: est.usage ? +(est.usage/1048576).toFixed(1) : null, quotaMB: est.quota ? Math.round(est.quota/1048576) : null,
    persisted: navigator.storage?.persisted ? await navigator.storage.persisted() : "n/d",
    gpsUltimo: lastGps, avvii: getLaunches().map(l => ({ t: fmt(l.t), standalone: l.standalone, online: l.online, gps: l.gps, mic: l.mic })),
    registrazioni: recs, note: notes
  };
  $("repOut").textContent = JSON.stringify(rep, null, 1);
  try { await navigator.clipboard.writeText($("repOut").textContent); } catch {}
};
$("clrBtn").onclick = async () => {
  if (!confirm("Cancellare tutti i dati di prova?")) return;
  await clear("recs"); await clear("notes"); localStorage.removeItem("launches");
  renderRecs(); renderNotes(); renderState();
};

// ---------- Avvio ----------
(async () => {
  if (navigator.storage?.persist) { try { await navigator.storage.persist(); } catch {} }
  await logLaunch();
  if ("serviceWorker" in navigator) {
    try { await navigator.serviceWorker.register("sw.js"); } catch (e) { console.log(e); }
    navigator.serviceWorker.addEventListener("controllerchange", renderState);
  }
  renderState(); renderRecs(); renderNotes();
})();
