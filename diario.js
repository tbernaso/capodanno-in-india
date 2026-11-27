
/* diario.js · schermate del Diario: creare un ricordo (titolo, testo, foto, audio: uno solo o tutti insieme) e vedere l'elenco.
   Ogni ricordo salva sempre data, ora, fuso e posizione (se il GPS non risponde si salva lo stesso e la posizione si aggiunge dopo). */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { $, $$, esc, ic, apri, chiudi, chiudiTutte, topBar, toast, posizione, chi, datoRiga, sleep, tz, bloccoQuando, statoPos, gestisciPos, clickComune } = K;
const nome = M.nome;
const cfg = { maxReg: 600, bitrate: 64000, maxBytes: 12 * 1024 * 1024 };   // 10 minuti al massimo, circa 0,5 MB al minuto
const MIMES = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"];
function mimeScelto() { try { return (window.MediaRecorder && MediaRecorder.isTypeSupported) ? (MIMES.find(m => MediaRecorder.isTypeSupported(m)) || "") : ""; } catch { return ""; } }
const kb = n => Math.max(1, Math.round(n / 1024));

/* ================= ELENCO ================= */
let root = null;
const chipsDi = r => [r.text && "Testo", r.photo && "Foto", r.audio && `Audio ${M.fmtDurata(r.audio.dur)}`].filter(Boolean);
function riga(r) {
  const sub = `${M.fmtOra(r.when, r.tzMin)} · ${nome(r.createdBy)} · ${r.pos ? M.luogoDi(r.pos) : "senza posizione"}`;
  return `<div class="riga ro"><span class="ic">${ic("libro")}</span><div class="m"><b>${esc(M.anteprimaRicordo(r))}</b><span class="sec">${esc(sub)}</span></div><div class="dx">${chipsDi(r).map(c => `<span class="sec">${esc(c)}</span>`).join("")}</div></div>`;
}
function render() {
  if (!root || !D.pronto) return;
  try {
    const rs = D.ricordi().filter(x => !x.deleted), gruppi = M.raggruppaPerGiorno(rs), n = rs.length;
    let corpo = "";
    if (!n) corpo = `<div class="vuoto"><p>Nessun ricordo ancora. Scrivi, registra o scatta il primo.</p></div>`;
    else for (const g of gruppi) corpo += `<h2 class="gh"><span>${esc(M.fmtGiorno(g.key))}</span><span class="sec">${g.items.length} ${g.items.length === 1 ? "ricordo" : "ricordi"}</span></h2><div class="lista">${g.items.map(riga).join("")}</div>`;
    root.innerHTML = `<div class="top"><span class="marchio"><span>Diario</span></span><span class="vc"></span></div>
      <section class="hero"><div class="kk"><span>03 / Diario</span><span>${gruppi.length} ${gruppi.length === 1 ? "giorno" : "giorni"}</span></div>
      <div class="num" style="--c:${String(n).length}"><span>${n}</span><small>${n === 1 ? "ricordo" : "ricordi"}</small></div></section>
      ${corpo}<div class="barra-btn"><button type="button" class="btn" data-az="nuovo-ricordo">${ic("piu")}Nuovo ricordo</button></div>`;
  } catch (e) { console.log("errore diario", e); }
}
function mount(el) {
  root = el; root.classList.add("sp");
  root.addEventListener("click", e => { const b = e.target.closest("[data-az]"); if (b && b.dataset.az === "nuovo-ricordo") paginaRicordo(); });
  D.onChange(render); D.init().then(render);
}

/* ================= FOTO ================= */
function disegnaFoto(el) {
  const f = el._foto, box = $("[data-fbox]", el);
  box.innerHTML = f ? `<div class="foto-prev"><img src="${esc(f.data)}" alt="Anteprima della foto"></div><p class="nota nota-m">${f.w} × ${f.h} px · ${kb(f.bytes)} KB</p>` : "";
  $("[data-fscelte]", el).hidden = !!f; $("[data-fcambia]", el).hidden = !f;
}
async function sceltaFoto(el, file) {
  const m = $("[data-fmsg]", el); m.innerHTML = "";
  if (!file) return;
  m.innerHTML = `<p class="esito nt"><span>Riduco la foto…</span></p>`;
  try {
    const o = await Foto.comprimi(file);
    el._foto = { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes };
    m.innerHTML = ""; disegnaFoto(el); aggiorna(el);
  } catch (e) { m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${esc(e.message || "Non riesco a usare questa foto.")}</span></p>`; }
}

/* ================= AUDIO ================= */
function disegnaAudio(el) {
  const a = el._a, box = $("[data-reg]", el); if (!box) return;
  if (a.stato === "registra") box.innerHTML = `<div class="reg-time" data-timer>0:00</div><button type="button" class="reg-btn on" data-az="reg-ferma" aria-label="Ferma la registrazione"><span class="pt"></span></button><span class="sec" data-kbr>Sto registrando</span><p class="nota">Tieni l’app aperta e lo schermo acceso.</p>`;
  else if (a.stato === "pronto") box.innerHTML = `${a.interrotta ? `<p class="avv-p">${ic("avviso", "g")}<span>${a.auto ? "La registrazione si è fermata al limite di " + M.fmtDurata(cfg.maxReg) + "." : "La registrazione si è interrotta a " + M.fmtDurata(a.dur) + "."} L’audio registrato fino a lì è qui sotto.</span></p>` : ""}
    <audio controls preload="metadata" src="${esc(a.url)}"></audio>${datoRiga("Durata", `${M.fmtDurata(a.dur)} · ${kb(a.bytes)} KB`)}
    <div class="foto-az"><button type="button" class="btn s" data-az="reg-avvia">Registra di nuovo</button><button type="button" class="btn t" data-az="audio-togli">Togli audio</button></div>`;
  else box.innerHTML = `<button type="button" class="reg-btn" data-az="reg-avvia" aria-label="Registra"><span class="pt"></span></button><span class="sec">Premi il pulsante rosso per registrare</span><p class="nota">Tieni l’app aperta e lo schermo acceso.</p>`;
}
const msgA = (el, t) => { const m = $("[data-amsg]", el); if (m) m.innerHTML = t ? `<p class="esito ko">${ic("avviso", "g")}<span>${esc(t)}</span></p>` : ""; };
function rilasciaAudio(el) { const a = el._a; if (a && a.url) { try { URL.revokeObjectURL(a.url); } catch {} } el._a = { stato: "vuoto" }; }
async function blocca(R) { if (!navigator.wakeLock) return; try { R.wl = await navigator.wakeLock.request("screen"); } catch (e) { R.wl = null; } }
async function avviaReg(el) {
  if (el._a.stato === "registra") return;
  if (el._a.stato === "pronto" && !window.confirm("Sostituire l’audio già registrato?")) return;
  msgA(el, "");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { msgA(el, "Questo telefono non permette di registrare dentro l’app."); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (e) { msgA(el, "Non riesco a usare il microfono. Consenti l’accesso quando il telefono lo chiede, poi riprova."); return; }
  const mime = mimeScelto(), opz = {}; if (mime) opz.mimeType = mime; if (cfg.bitrate) opz.audioBitsPerSecond = cfg.bitrate;
  let mr; try { mr = new MediaRecorder(stream, opz); } catch (e1) { try { mr = new MediaRecorder(stream); } catch (e2) { stream.getTracks().forEach(t => t.stop()); msgA(el, "Non riesco ad avviare la registrazione su questo telefono."); return; } }
  rilasciaAudio(el);
  const R = { mr, stream, chunks: [], bytes: 0, t0: Date.now(), last: Date.now(), user: false, auto: false, done: false, wl: null, timer: null, tmo: null, vis: null };
  el._rec = R; el._a = { stato: "registra" };
  mr.ondataavailable = e => { if (e.data && e.data.size) { R.chunks.push(e.data); R.bytes += e.data.size; R.last = Date.now(); } };
  mr.onstop = () => chiudiReg(el, R);
  mr.onerror = () => chiudiReg(el, R);
  stream.getTracks().forEach(t => t.addEventListener("ended", () => setTimeout(() => chiudiReg(el, R), 800)));
  R.vis = () => { if (document.visibilityState === "visible" && !R.done) { blocca(R); if (R.mr.state === "inactive") chiudiReg(el, R); } };
  document.addEventListener("visibilitychange", R.vis);
  try { mr.start(1000); } catch (e) { chiudiReg(el, R); msgA(el, "Non riesco ad avviare la registrazione su questo telefono."); return; }
  blocca(R);
  R.timer = setInterval(() => { const t = $("[data-timer]", el), k = $("[data-kbr]", el); if (t) t.textContent = M.fmtDurata((Date.now() - R.t0) / 1000); if (k) k.textContent = `${kb(R.bytes)} KB registrati`; }, 250);
  R.tmo = setTimeout(() => { R.auto = true; ferma(el); }, cfg.maxReg * 1000);
  disegnaAudio(el); aggiorna(el);
}
function ferma(el) { const R = el._rec; if (!R || R.done) return; R.user = !R.auto; if (R.mr.state !== "inactive") { try { R.mr.stop(); } catch (e) { chiudiReg(el, R); } } else chiudiReg(el, R); }
function chiudiReg(el, R) {
  if (R.done) return; R.done = true;
  clearInterval(R.timer); clearTimeout(R.tmo); document.removeEventListener("visibilitychange", R.vis);
  try { R.stream.getTracks().forEach(t => t.stop()); } catch {} try { if (R.wl) R.wl.release(); } catch {}
  if (el._rec === R) el._rec = null;
  if (!el.isConnected) return;
  const stopUtente = R.user || R.auto, fine = stopUtente ? Date.now() : R.last, dur = Math.max(1, Math.round((fine - R.t0) / 1000));
  if (!R.chunks.length || !R.bytes) { el._a = { stato: "vuoto" }; disegnaAudio(el); msgA(el, "Non è stato registrato nulla. Riprova."); aggiorna(el); return; }
  const tipo = R.mr.mimeType || mimeScelto() || "audio/mp4", blob = new Blob(R.chunks, { type: tipo });
  if (blob.size > cfg.maxBytes) { el._a = { stato: "vuoto" }; disegnaAudio(el); msgA(el, "La registrazione è troppo lunga: riprova con una più breve."); aggiorna(el); return; }
  el._a = { stato: "pronto", blob, mime: tipo, dur, bytes: blob.size, id: D.uuid(), url: URL.createObjectURL(blob), interrotta: !stopUtente || R.auto, auto: R.auto };
  disegnaAudio(el); aggiorna(el);
}
function pulisci(el) {
  const R = el._rec;
  if (R && !R.done) { R.done = true; clearInterval(R.timer); clearTimeout(R.tmo); document.removeEventListener("visibilitychange", R.vis); R.mr.onstop = null; try { R.mr.stop(); } catch {} try { R.stream.getTracks().forEach(t => t.stop()); } catch {} try { if (R.wl) R.wl.release(); } catch {} el._rec = null; }
  if (el._a && el._a.url) { try { URL.revokeObjectURL(el._a.url); } catch {} }
}

/* ================= FORM NUOVO RICORDO ================= */
const PASSI = ["Titolo e testo", "Foto", "Audio", "Riepilogo"];
const stato = el => ({ title: $("[data-f=titolo]", el).value.trim(), text: $("[data-f=testo]", el).value.trim(), foto: el._foto, audio: el._a.stato === "pronto" ? el._a : null });
const haContenuto = el => { const s = stato(el); return !!(s.title || s.text || s.foto || s.audio || el._a.stato === "registra"); };
function costruisci(el, tzMin, st) {
  const s = stato(el), when = M.wallToMs($("[data-f=quando]", el).value, tzMin);
  if (when == null) return { errore: "Scegli data e ora." };
  try {
    return { mem: M.buildMemory({ id: el._id, title: s.title, text: s.text, photo: s.foto ? { id: s.foto.id, w: s.foto.w, h: s.foto.h, bytes: s.foto.bytes } : null,
      audio: s.audio ? { id: s.audio.id, dur: s.audio.dur, bytes: s.audio.bytes, mime: s.audio.mime } : null, when, tzMin, pos: st.pos || null }) };
  } catch (e) { if (e.name === "ErroreValidazione") return { errore: e.message }; throw e; }
}
function riepilogoHtml(m) {
  let h = "";
  if (m.title) h += datoRiga("Titolo", esc(m.title));
  if (m.text) h += datoRiga("Testo", esc(m.text.length > 240 ? m.text.slice(0, 239) + "…" : m.text));
  if (m.photo) h += datoRiga("Foto", `allegata<small class="sec bl">${m.photo.w} × ${m.photo.h} px</small>`);
  if (m.audio) h += datoRiga("Audio", `${M.fmtDurata(m.audio.dur)}<small class="sec bl">${kb(m.audio.bytes)} KB</small>`);
  return h + `<p class="esito ok">${ic("spunta", "g")}<span>Pronto da salvare.</span></p>`;
}
function aggiorna(el) {
  const p = el._p, s = stato(el), st = el._st, tzMin = el._tz, reg = el._a.stato === "registra";
  $$("[data-passo]", el).forEach(x => { x.hidden = +x.dataset.passo !== p; });
  $$(".passi i", el).forEach((i, k) => { i.className = k + 1 < p ? "fatto" : k + 1 === p ? "on" : ""; });
  $("[data-pt]", el).textContent = `Passo ${p} di 4 · ${PASSI[p - 1]}${p === 4 ? " · * obbligatorio" : ""}`;
  const parti = []; if (s.title) parti.push("Titolo"); if (s.text) parti.push("Testo"); if (s.foto) parti.push("Foto"); if (s.audio) parti.push(`Audio ${M.fmtDurata(s.audio.dur)}`); if (reg) parti.push("registrazione in corso");
  $("[data-tot]", el).innerHTML = `<span class="tl">Nel ricordo</span><b>${parti.length ? esc(parti.join(" · ")) : "ancora niente"}</b>`;
  const hint = $("[data-hint]", el); if (hint) hint.innerHTML = reg ? `<p class="esito nt"><span>Ferma la registrazione per continuare.</span></p>` : "";
  let ok = !reg;
  if (p === 4) {
    const r = costruisci(el, tzMin, st);
    $("[data-riep]", el).innerHTML = r.mem ? riepilogoHtml(r.mem) : `<p class="esito ko">${ic("avviso", "g")}<span>${esc(r.errore)}</span></p>`;
    ok = ok && !!r.mem;
  }
  const b = $("[data-az=avanti]", el), bi = $("[data-az=indietro-p]", el);
  b.textContent = p < 4 ? (el._ret ? "Fatto" : "Avanti") : "Salva ricordo"; b.disabled = !ok; bi.hidden = p === 1 || el._ret;
}
async function salva(el) {
  const btn = $("[data-az=avanti]", el); btn.disabled = true;
  try {
    const st = el._st, r = costruisci(el, el._tz, st); if (!r.mem) { aggiorna(el); return; }
    if (!st.pos) await Promise.race([st.p, sleep(2500)]);
    const mem = r.mem; mem.pos = st.pos || null;
    const s = stato(el); let audioObj;
    if (s.audio) audioObj = { id: s.audio.id, data: await s.audio.blob.arrayBuffer(), mime: s.audio.mime, dur: s.audio.dur };
    const nomiEl = { titolo: "Titolo", testo: "Testo", foto: "Foto", audio: `Audio ${M.fmtDurata(mem.audio && mem.audio.dur)}` };
    await D.salva(mem, "crea", chi() || M.IDS[0], `Nuovo ricordo «${M.anteprimaRicordo(mem)}»`, [`Contiene: ${M.elementiRicordo(mem).map(x => nomiEl[x]).join(", ")}`], undefined, s.foto || undefined, audioObj);
    pulisci(el); toast("Ricordo salvato."); chiudiTutte();
  } catch (e) { console.log(e); toast("Non riesco a salvare: " + (e.message || e), true); btn.disabled = false; }
}
function paginaRicordo() {
  const id = D.uuid(), tzMin = tz(), ms = Date.now();
  const html = `<div class="pg-head">${topBar("Nuovo ricordo")}<div class="passi" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="passo-t" data-pt></p><div class="tot-fisso mem" data-tot></div></div>
  <div class="forma passo">
    <div data-passo="1"><section class="blocco"><h2 class="sez">Titolo e testo</h2><div class="campi">
      <label class="campo"><span>Titolo</span><input data-f="titolo" type="text" maxlength="${M.MAX_TITOLO}" autocomplete="off" placeholder=" "></label>
      <label class="campo"><span>Testo</span><textarea data-f="testo" rows="4" maxlength="${M.MAX_TESTO}" placeholder=" "></textarea></label>
      <p class="nota nota-m">Basta anche una sola cosa: titolo, testo, foto o audio.</p></div></section></div>
    <div data-passo="2" hidden><section class="blocco"><h2 class="sez">Foto</h2><div class="campi">
      <div class="foto-box" data-fbox></div>
      <div class="foto-az" data-fscelte><label class="btn s" for="mf-cam">${ic("camera")}Scatta</label><input class="sr" type="file" id="mf-cam" accept="image/*" capture="environment" data-fin>
        <label class="btn s" for="mf-gal">${ic("immagine")}Dal rullino</label><input class="sr" type="file" id="mf-gal" accept="image/*" data-fin></div>
      <div class="foto-az" data-fcambia hidden><label class="btn s" for="mf-gal">Cambia foto</label><button type="button" class="btn t" data-az="foto-togli">Togli foto</button></div>
      <p class="nota nota-m">Una foto per ricordo, ridotta a 2000 px: pesa circa 200-500 KB.</p><div data-fmsg></div></div></section></div>
    <div data-passo="3" hidden><section class="blocco"><h2 class="sez">Audio</h2><div class="campi"><div class="reg-box" data-reg></div><div data-amsg></div><div data-hint></div></div></section></div>
    <div data-passo="4" hidden>
      <section class="blocco"><h2 class="sez">Riepilogo</h2><div class="riep" data-riep></div></section>
      ${bloccoQuando("02", tzMin, ms)}
      <section class="blocco"><h2 class="sez">Cambia qualcosa</h2><div class="campi">
        <button type="button" class="btn t" data-az="vai" data-p="1">Titolo e testo</button><button type="button" class="btn t" data-az="vai" data-p="2">Foto</button><button type="button" class="btn t" data-az="vai" data-p="3">Audio</button></div></section></div>
  </div>
  <div class="barra-btn due"><button type="button" class="btn t" data-az="indietro-p" hidden>Indietro</button><button type="button" class="btn" data-az="avanti">Avanti</button></div>`;
  const st = { pos: null, p: Promise.resolve(null) };
  apri(html, el => {
    el._id = id; el._tz = tzMin; el._st = st; el._p = 1; el._ret = false; el._foto = null; el._a = { stato: "vuoto" }; el._rec = null;
    el.addEventListener("click", e => {          // chiudere con qualcosa dentro: si chiede conferma (in fase di cattura, prima della chiusura vera)
      if (!e.target.closest("[data-az=indietro]")) return;
      if (haContenuto(el) && !window.confirm("Chiudere senza salvare il ricordo?")) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      pulisci(el);
    }, true);
    gestisciPos(el, true, st); disegnaFoto(el); disegnaAudio(el); aggiorna(el);
    el.addEventListener("input", () => aggiorna(el));
    el.addEventListener("change", async e => { const t = e.target; if (t.matches("[data-fin]")) { const f = t.files && t.files[0]; t.value = ""; await sceltaFoto(el, f); } else aggiorna(el); });
    const vai = n => { el._p = n; if (n === 4) el._ret = false; el.scrollTop = 0; aggiorna(el); };
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b || clickComune(el, b)) return;
      const az = b.dataset.az, p = el._p;
      if (az === "vai") { el._ret = true; el._p = +b.dataset.p; el.scrollTop = 0; aggiorna(el); }
      else if (az === "indietro-p") vai(Math.max(1, p - 1));
      else if (az === "avanti") { if (p < 4) vai(el._ret ? 4 : p + 1); else await salva(el); }
      else if (az === "foto-togli") { el._foto = null; $("[data-fmsg]", el).innerHTML = ""; disegnaFoto(el); aggiorna(el); }
      else if (az === "reg-avvia") await avviaReg(el);
      else if (az === "reg-ferma") ferma(el);
      else if (az === "audio-togli") { rilasciaAudio(el); msgA(el, ""); disegnaAudio(el); aggiorna(el); }
    });
  });
}
window.DiarioUI = { mount, _s: { cfg, render, paginaRicordo } };
})();
