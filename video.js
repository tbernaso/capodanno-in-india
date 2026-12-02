/* video.js · video nei ricordi del Diario: si sceglie dal rullino e il telefono lo RIDUCE prima di salvarlo (meno spazio, meno dati da sincronizzare).
   Due parti: LOGICA pura (decisioni, stime, testi: si prova in Node) e BROWSER (lettura, anteprima, riduzione).
   Come si riduce: il video si riproduce, ogni fotogramma va su un canvas piu' piccolo e il canvas si registra con MediaRecorder a un bitrate basso (MP4 H.264 + audio AAC).
   Provato su iPhone con Safari: funziona in tempo reale (1 minuto di video = circa 1 minuto di lavoro, con lo schermo acceso) e il telefono produce circa 1,5 volte il bitrate chiesto (FATTORE).
   Se il video e' gia' leggero (non piu' pesante di quanto uscirebbe dalla riduzione) si usa cosi' com'e': ricodificarlo lo farebbe solo peggiorare.
   Limiti: al massimo 2 minuti e 30 MB per video. Niente viene inviato da qui: il file va nell'archivio del telefono e poi alla sincronizzazione, come foto e audio. */
(function (root) {
"use strict";
const MAX_SEC = 120, MAX_BYTES = 30 * 1024 * 1024, FATTORE = 1.5, FPS = 24, ABPS = 64000, STALLO_MS = 15000;
const QUALITA = { leggera: { id: "leggera", nome: "Leggera", lato: 720, vbps: 600000 }, normale: { id: "normale", nome: "Normale", lato: 960, vbps: 1200000 } };
const ORDINE = ["leggera", "normale"];
const mb = b => (b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace(".", ",") + " MB";
const durTxt = s => { s = Math.max(0, Math.round(Number(s) || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
class ErroreVideo extends Error { constructor(m, annullato) { super(m); this.name = "ErroreVideo"; this.annullato = !!annullato; } }

/* ---------- logica ---------- */
/* peso previsto dopo la riduzione (byte): bitrate chiesto x FATTORE (misurato su iPhone) + audio */
const stimaBytes = (dur, q) => Math.round((q.vbps * FATTORE + ABPS) * dur / 8);
/* le qualita' che stanno nel limite di peso con un po' di margine, per la durata data */
const qualitaAmmesse = dur => ORDINE.filter(k => stimaBytes(dur, QUALITA[k]) <= MAX_BYTES * 0.9);
const mimePulito = m => { const s = String(m || "").split(";")[0].trim().toLowerCase(); return /^video\/[a-z0-9.+-]+$/.test(s) ? s : "video/mp4"; };
const estensione = mime => mime === "video/quicktime" ? "mov" : mime === "video/webm" ? "webm" : "mp4";
/* cosa fare di un video: rifiutarlo (con il motivo), usarlo cosi' com'e' o ridurlo. info = { dur, w, h, bytes } */
function piano(info, k) {
  if (!info || !Number.isFinite(info.dur) || !(info.dur > 0) || !(info.w > 0) || !(info.h > 0)) return { azione: "rifiuta", motivo: "Non riesco a leggere questo video. Provane un altro." };
  if (info.dur > MAX_SEC) return { azione: "rifiuta", motivo: "Il video dura " + durTxt(info.dur) + ": il massimo è " + durTxt(MAX_SEC) + ". Accorcialo nel rullino (Foto → Modifica → taglia) e riprova." };
  const q = QUALITA[k] || QUALITA.leggera, stima = stimaBytes(info.dur, q);
  if (info.bytes > 0 && info.bytes <= MAX_BYTES && info.bytes <= stima * 1.1) return { azione: "originale", stima: info.bytes, motivo: "È già leggero (" + mb(info.bytes) + "): lo uso così com’è, senza ridurlo." };
  if (stima > MAX_BYTES * 0.9) return { azione: "rifiuta", motivo: "Anche ridotto in qualità «" + q.nome + "» pesa circa " + mb(stima) + ", troppo per un ricordo (massimo " + mb(MAX_BYTES) + "). Accorcialo e riprova." };
  return { azione: "riduci", stima };
}
const testoInfo = i => durTxt(i.dur) + " · " + i.w + " × " + i.h + " px · " + mb(i.bytes);
const API = { MAX_SEC, MAX_BYTES, FATTORE, FPS, ABPS, QUALITA, ORDINE, ErroreVideo, mb, durTxt, stimaBytes, qualitaAmmesse, mimePulito, estensione, piano, testoInfo };

/* ---------- browser ---------- */
const F = () => root.Foto;
function creaVideo(file) {
  const url = URL.createObjectURL(file), v = root.document.createElement("video");
  v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto"; v.src = url;
  return { v, url, chiudi() { try { v.pause(); } catch {} v.removeAttribute("src"); try { v.load(); } catch {} URL.revokeObjectURL(url); } };
}
function metadati(v) { return new Promise((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new ErroreVideo("Il telefono non riesce a leggere questo video. Provane un altro.")); }); }
async function leggiInfo(file) {
  if (!file) throw new ErroreVideo("Nessun video scelto.");
  const c = creaVideo(file);
  try { await metadati(c.v); return { nome: file.name || "video", mime: mimePulito(file.type), bytes: file.size, dur: c.v.duration, w: c.v.videoWidth, h: c.v.videoHeight }; }
  finally { c.chiudi(); }
}
/* fotogramma d'anteprima: JPEG sul lato lungo di 720 px. Se non riesce, un riquadro scuro (il video si apre lo stesso). */
function jpegDa(src, sw, sh, lato) {
  const k = Math.min(1, lato / Math.max(sw, sh)), w = Math.max(2, Math.round(sw * k)), h = Math.max(2, Math.round(sh * k));
  const c = root.document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); if (!x) return null;
  x.fillStyle = "#222"; x.fillRect(0, 0, w, h); if (src) x.drawImage(src, 0, 0, w, h);
  const d = c.toDataURL("image/jpeg", 0.7); c.width = 0; c.height = 0; return d.startsWith(F().PREFIX) ? { data: d, w, h } : null;
}
async function anteprima(data, w, h) {
  let thumb = null; try { thumb = await F().miniaturaDa(data); } catch { thumb = null; }
  return { data, thumb, w, h, bytes: F().byteDi(data) };
}
async function fotogramma(file, info) {
  const c = creaVideo(file);
  try {
    await metadati(c.v);
    const t = Math.min(1, Math.max(0, c.v.duration * 0.2));
    await new Promise(res => { const tm = setTimeout(res, 4000); c.v.onseeked = () => { clearTimeout(tm); res(); }; c.v.onerror = () => { clearTimeout(tm); res(); }; try { c.v.currentTime = t; } catch { clearTimeout(tm); res(); } });
    let j = null; try { j = jpegDa(c.v.readyState >= 2 ? c.v : null, c.v.videoWidth || info.w, c.v.videoHeight || info.h, 720); } catch { j = null; }
    if (!j) j = jpegDa(null, info.w || 720, info.h || 1280, 720);
    return j ? anteprima(j.data, j.w, j.h) : null;
  } finally { c.chiudi(); }
}
/* video gia' leggero: si tiene com'e', con la sua anteprima */
async function daOriginale(file, info) {
  const prev = await fotogramma(file, info); if (!prev) throw new ErroreVideo("Non riesco a preparare l’anteprima del video.");
  const buf = await file.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > MAX_BYTES) throw new ErroreVideo("Il video pesa troppo (massimo " + mb(MAX_BYTES) + ").");
  return { buf, mime: mimePulito(file.type), dur: info.dur, w: info.w, h: info.h, bytes: buf.byteLength, prev, ms: 0 };
}
const TIPI = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
/* riduzione «in tempo reale». progress({ t, durata }) a ogni fotogramma. ctl = { fermo } : mettere ctl.fermo = true annulla (errore con annullato = true). */
async function comprimi(file, k, progress, ctl) {
  const q = QUALITA[k] || QUALITA.leggera; ctl = ctl || { fermo: false };
  const MR = root.MediaRecorder; if (!MR || typeof root.HTMLCanvasElement.prototype.captureStream !== "function") throw new ErroreVideo("Questo telefono non sa ridurre i video.");
  const c = creaVideo(file), v = c.v, doc = root.document; let wl = null, ac = null, interrotto = false;
  const vis = () => { if (doc.hidden) interrotto = true; }; doc.addEventListener("visibilitychange", vis);
  try {
    await metadati(v);
    const W0 = v.videoWidth, H0 = v.videoHeight, durata = v.duration;
    if (!(durata > 0) || !isFinite(durata) || !W0 || !H0) throw new ErroreVideo("Non riesco a leggere questo video. Provane un altro.");
    const sc = Math.min(1, q.lato / Math.max(W0, H0)), W = Math.max(2, Math.round(W0 * sc / 2) * 2), H = Math.max(2, Math.round(H0 * sc / 2) * 2);
    const cv = doc.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d"), stream = cv.captureStream(FPS);
    try { const AC = root.AudioContext || root.webkitAudioContext; ac = new AC(); const src = ac.createMediaElementSource(v), dest = ac.createMediaStreamDestination(); src.connect(dest); dest.stream.getAudioTracks().forEach(t => stream.addTrack(t)); if (ac.state === "suspended") await ac.resume(); } catch { /* senza audio si va avanti: il video resta muto */ }
    try { if (root.navigator.wakeLock) wl = await root.navigator.wakeLock.request("screen"); } catch { wl = null; }
    const tipo = TIPI.find(t => MR.isTypeSupported && MR.isTypeSupported(t)) || "", rec = new MR(stream, Object.assign({ videoBitsPerSecond: q.vbps, audioBitsPerSecond: ABPS }, tipo ? { mimeType: tipo } : {})), pezzi = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) pezzi.push(e.data); };
    const finito = new Promise(res => { rec.onstop = res; });
    const t0 = performance.now(); let ultimoT = -1, fermoDa = t0, rotto = null, anteprimaJ = null; const soglia = Math.min(1, durata * 0.2);
    rec.start(1000); v.muted = false; await v.play();
    await new Promise((res, rej) => {
      const giro = () => {
        if (ctl.fermo || interrotto) { try { v.pause(); } catch {} return res(); }
        if (v.ended || v.currentTime >= durata - 0.05) return res();
        cx.drawImage(v, 0, 0, W, H); if (progress) progress({ t: v.currentTime, durata });
        if (!anteprimaJ && v.currentTime >= soglia) { try { const d = cv.toDataURL("image/jpeg", 0.7); if (d.startsWith(F().PREFIX)) anteprimaJ = { data: d, w: W, h: H }; } catch { anteprimaJ = null; } }
        if (v.currentTime !== ultimoT) { ultimoT = v.currentTime; fermoDa = performance.now(); } else if (performance.now() - fermoDa > STALLO_MS) { rotto = new ErroreVideo("Il video si è bloccato mentre lo riducevo. Riprova."); return res(); }
        root.requestAnimationFrame(giro);
      };
      v.onended = () => res(); v.onerror = () => rej(new ErroreVideo("Errore durante la lettura del video.")); giro();
    });
    if (rec.state !== "inactive") rec.stop(); await finito;
    if (ctl.fermo) throw new ErroreVideo("Riduzione fermata.", true);
    if (interrotto) throw new ErroreVideo("Hai lasciato l’app mentre riducevo il video, quindi non è completo. Riprova tenendo lo schermo acceso e l’app aperta.");
    if (rotto) throw rotto;
    const ms = performance.now() - t0, blob = new Blob(pezzi, { type: rec.mimeType || tipo || "video/mp4" }), buf = await blob.arrayBuffer();
    if (!buf.byteLength) throw new ErroreVideo("La riduzione non ha prodotto niente. Riprova.");
    if (buf.byteLength > MAX_BYTES) throw new ErroreVideo("Anche ridotto il video pesa " + mb(buf.byteLength) + ", troppo (massimo " + mb(MAX_BYTES) + "). Accorcialo o scegli la qualità Leggera.");
    if (!anteprimaJ) { const j = jpegDa(null, W, H, 720); anteprimaJ = j; }
    const prev = anteprimaJ ? await anteprima(anteprimaJ.data, anteprimaJ.w, anteprimaJ.h) : null; if (!prev) throw new ErroreVideo("Non riesco a preparare l’anteprima del video.");
    return { buf, mime: mimePulito(blob.type), dur: durata, w: W, h: H, bytes: buf.byteLength, prev, ms };
  } finally {
    doc.removeEventListener("visibilitychange", vis);
    if (wl) { try { wl.release(); } catch {} } if (ac) { try { ac.close(); } catch {} } c.chiudi();
  }
}
Object.assign(API, { leggiInfo, fotogramma, daOriginale, comprimi });

if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Video = API;
})(typeof window !== "undefined" ? window : globalThis);
