
/* diario.js · schermate del Diario: elenco, nuovo ricordo, dettaglio e modifica.
   Un ricordo ha titolo, testo, foto, audio (uno solo o tutti insieme) e sempre data, ora, fuso e posizione.
   Se il GPS non risponde si salva lo stesso e la posizione si aggiunge dopo. L'audio gia' registrato non si cambia: si puo' solo aggiungere a un ricordo che non ne ha. */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { $, $$, esc, ic, apri, chiudi, chiudiTutte, topBar, toast, posizione, chi, datoRiga, sleep, tz, bloccoQuando, statoPos, gestisciPos, clickComune, apriFotoGrande, caricaMiniature, cronologiaHtml, posHtml, quandoTxt } = K;
const nome = M.nome;
const cfg = { maxReg: 600, bitrate: 64000, maxBytes: 12 * 1024 * 1024 };   // 10 minuti al massimo, circa 0,5 MB al minuto
const MIMES = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"];
function mimeScelto() { try { return (window.MediaRecorder && MediaRecorder.isTypeSupported) ? (MIMES.find(m => MediaRecorder.isTypeSupported(m)) || "") : ""; } catch { return ""; } }
const kb = n => Math.max(1, Math.round(n / 1024));
const S = { eliminati: false };
const titoloRicordo = r => r.title || `${M.fmtGiorno(M.giornoChiave(r.when, r.tzMin))}, ${M.fmtOra(r.when, r.tzMin)}`;

/* un audio salvato si ascolta da un indirizzo temporaneo: lo si libera quando la pagina si chiude */
function indirizzoAudio(el, rec) {
  const url = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime }));
  const mo = new MutationObserver(() => { if (!el.isConnected) { try { URL.revokeObjectURL(url); } catch {} mo.disconnect(); } });
  mo.observe(document.body, { childList: true }); return url;
}

/* ================= ELENCO ================= */
let root = null;
const chipsDi = r => [r.text && "Testo", r.photo && "Foto", r.audio && `Audio ${M.fmtDurata(r.audio.dur)}`].filter(Boolean);
function riga(r) {
  const sub = `${M.fmtOra(r.when, r.tzMin)} · ${nome(r.createdBy)} · ${r.pos ? M.luogoDi(r.pos) : "senza posizione"}`;
  const lead = r.photo ? `<span class="mini"><img data-foto="${esc(r.photo.id)}" data-mini alt=""></span>` : `<span class="ic">${ic(r.audio && !r.text && !r.title ? "messaggio" : "libro")}</span>`;
  const el = r.deleted ? `<span class="stato r-allerta">${ic("avviso", "g")}Eliminato</span>` : "";
  return `<div class="riga${r.deleted ? " elim" : ""}" role="button" tabindex="0" data-id="${esc(r.id)}">${lead}<div class="m"><b>${esc(M.anteprimaRicordo(r))}</b><span class="sec">${esc(sub)}</span></div><div class="dx">${chipsDi(r).map(c => `<span class="sec">${esc(c)}</span>`).join("")}${el}</div>${ic("avanti", "chev")}</div>`;
}
function render() {
  if (!root || !D.pronto) return;
  try {
    const tutti = D.ricordi(), attivi = tutti.filter(x => !x.deleted), nDel = tutti.length - attivi.length, rs = S.eliminati ? tutti : attivi;
    const gruppi = M.raggruppaPerGiorno(rs), n = attivi.length, nGiorni = M.raggruppaPerGiorno(attivi).length;
    let corpo = "";
    if (!rs.length) corpo = `<div class="vuoto"><p>Nessun ricordo ancora. Scrivi, registra o scatta il primo.</p></div>`;
    else for (const g of gruppi) corpo += `<h2 class="gh"><span>${esc(M.fmtGiorno(g.key))}</span><span class="sec">${g.items.length} ${g.items.length === 1 ? "ricordo" : "ricordi"}</span></h2><div class="lista">${g.items.map(riga).join("")}</div>`;
    root.innerHTML = `<div class="top"><span class="marchio"><span>Diario</span></span><span class="vc"></span></div>
      <section class="hero"><div class="kk"><span>03 / Diario</span><span>${nGiorni} ${nGiorni === 1 ? "giorno" : "giorni"}</span></div>
      <div class="num" style="--c:${String(n).length}"><span>${n}</span><small>${n === 1 ? "ricordo" : "ricordi"}</small></div></section>
      ${corpo}${nDel ? `<button type="button" class="btn t piu-b" data-az="eliminati">${S.eliminati ? "Nascondi" : "Mostra"} i ricordi eliminati (${nDel})</button>` : ""}
      <div class="barra-btn"><button type="button" class="btn" data-az="nuovo-ricordo">${ic("piu")}Nuovo ricordo</button></div>`;
    caricaMiniature(root);
  } catch (e) { console.log("errore diario", e); }
}
function mount(el) {
  root = el; root.classList.add("sp");
  root.addEventListener("click", e => {
    const row = e.target.closest("[data-id]"); if (row && root.contains(row)) { apriDettaglio(row.dataset.id); return; }
    const b = e.target.closest("[data-az]"); if (!b || !root.contains(b)) return;
    if (b.dataset.az === "nuovo-ricordo") paginaRicordo(null);
    else if (b.dataset.az === "eliminati") { S.eliminati = !S.eliminati; render(); }
  });
  root.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-id]")) { e.preventDefault(); apriDettaglio(e.target.dataset.id); } });
  D.onChange(render); D.init().then(render);
}

/* ================= DETTAGLIO ================= */
async function caricaAudio(el, v) {
  const box = $("[data-aud]", el); let rec = null;
  try { rec = await D.audio(v.audio.id); } catch {}
  if (!el.isConnected || !box) return;
  if (!rec) { box.innerHTML = `<p class="nota">Audio non presente su questo telefono.</p>`; return; }
  box.innerHTML = `<audio controls preload="metadata" src="${esc(indirizzoAudio(el, rec))}"></audio>${datoRiga("Durata", `${M.fmtDurata(v.audio.dur)} · ${kb(v.audio.bytes)} KB`)}`;
}
function apriDettaglio(id) {
  const v = D.ricordi().find(x => x.id === id); if (!v) return;
  chiudiTutte();
  let corpo = `<section class="hero"><div class="kk"><span>Ricordo</span><span>${v.deleted ? "eliminato" : "versione " + v.version}</span></div><h1 class="t-ric">${esc(titoloRicordo(v))}</h1></section>`;
  if (v.text) corpo += `<h2>Testo</h2><p class="testo-r">${esc(v.text)}</p>`;
  if (v.photo) corpo += `<h2>Foto</h2><button type="button" class="foto-d" data-az="foto-grande" aria-label="Ingrandisci la foto"><img data-foto="${esc(v.photo.id)}" alt="Foto «${esc(titoloRicordo(v))}»"><span class="sec manca-t">Foto non presente su questo telefono.</span></button>`;
  else if (!v.deleted) corpo += `<h2>Foto</h2><label class="btn s piu-b" for="ft-dett">${ic("camera")}Aggiungi una foto</label><input class="sr" type="file" id="ft-dett" accept="image/*" data-fdet>`;
  if (v.audio) corpo += `<h2>Audio</h2><div class="aud" data-aud><span class="sec">Carico l’audio…</span></div>`;
  corpo += `<h2>Quando e dove</h2>` + datoRiga("Quando", esc(quandoTxt(v.when, v.tzMin))) + posHtml(v);
  corpo += `<h2>Chi l’ha scritto</h2>` + datoRiga("Scritto da", esc(nome(v.createdBy))) + (v.version > 1 ? datoRiga("Ultima modifica", esc(nome(v.updatedBy))) : "");
  corpo += cronologiaHtml(id);
  const html = `${topBar("Ricordo")}<div class="corpo-d">${corpo}
    ${v.deleted ? `<button type="button" class="btn t piu-b" data-az="ripristina">Ripristina questo ricordo</button>` : `<button type="button" class="btn t piu-b" data-az="elimina">Elimina questo ricordo</button>`}</div>
    ${v.deleted ? "" : `<div class="barra-btn"><button type="button" class="btn" data-az="modifica">Modifica</button></div>`}`;
  apri(html, el => {
    caricaMiniature(el); if (v.audio) caricaAudio(el, v);
    el.addEventListener("change", async e => {
      if (!e.target.matches("[data-fdet]")) return; const file = e.target.files && e.target.files[0]; e.target.value = ""; if (!file) return;
      try {
        toast("Riduco la foto…"); const o = await Foto.comprimi(file), nf = { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes };
        await D.salva(Object.assign({}, v, { photo: { id: nf.id, w: nf.w, h: nf.h, bytes: nf.bytes } }), "modifica", chi() || M.IDS[0], `Foto aggiunta a «${M.anteprimaRicordo(v)}»`, ["Foto aggiunta"], undefined, nf);
        toast("Foto aggiunta."); apriDettaglio(id);
      } catch (err) { toast(err.message || "Non riesco a usare questa foto.", true); }
    });
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b) return; const az = b.dataset.az, me = chi() || M.IDS[0];
      try {
        if (az === "foto-grande") apriFotoGrande(v.photo.id, titoloRicordo(v));
        else if (az === "modifica") { chiudi(el); paginaRicordo(v); }
        else if (az === "elimina") { if (!confirm("Eliminare questo ricordo? Resta nel registro e si può ripristinare.")) return; await D.salva(Object.assign({}, v, { deleted: true }), "elimina", me, `Eliminato «${M.anteprimaRicordo(v)}»`, []); toast("Ricordo eliminato."); chiudiTutte(); }
        else if (az === "ripristina") { await D.salva(Object.assign({}, v, { deleted: false }), "ripristina", me, `Ripristinato «${M.anteprimaRicordo(v)}»`, []); toast("Ricordo ripristinato."); apriDettaglio(id); }
        else if (az === "pos-ora") {
          b.disabled = true; b.textContent = "Cerco la posizione…"; const p = await posizione();
          if (!p) { toast("Posizione non disponibile.", true); b.disabled = false; b.textContent = "Aggiungi la posizione attuale"; return; }
          await D.salva(Object.assign({}, v, { pos: p }), "posizione", me, "Posizione aggiunta", ["Posizione aggiunta (quella attuale del telefono)"]); toast("Posizione aggiunta."); apriDettaglio(id);
        }
      } catch (err) { console.log(err); toast("Operazione non riuscita: " + (err.message || err), true); }
    });
  });
}

/* ================= FOTO (nel form) ================= */
/* el._foto: undefined = quella gia' salvata resta · null = nessuna · oggetto = nuova */
function disegnaFoto(el) {
  const f = el._foto, vec = el._vec, box = $("[data-fbox]", el), vecchia = f === undefined && vec && vec.photo;
  if (f) box.innerHTML = `<div class="foto-prev"><img src="${esc(f.data)}" alt="Anteprima della foto"></div><p class="nota nota-m">${f.w} × ${f.h} px · ${kb(f.bytes)} KB</p>`;
  else if (vecchia) { box.innerHTML = `<div class="foto-prev"><img data-foto="${esc(vec.photo.id)}" alt="Foto attuale"></div><p class="nota nota-m">${vec.photo.w} × ${vec.photo.h} px · ${kb(vec.photo.bytes)} KB</p>`; caricaMiniature(box); }
  else box.innerHTML = "";
  const presente = !!f || !!vecchia;
  $("[data-fscelte]", el).hidden = presente; $("[data-fcambia]", el).hidden = !presente;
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

/* ================= AUDIO (nel form) ================= */
function disegnaAudio(el) {
  const a = el._a, box = $("[data-reg]", el); if (!box) return;
  if (a.stato === "registra") box.innerHTML = `<div class="reg-time" data-timer>0:00</div><button type="button" class="reg-btn on" data-az="reg-ferma" aria-label="Ferma la registrazione"><span class="pt"></span></button><span class="sec" data-kbr>Sto registrando</span><p class="nota">Tieni l’app aperta e lo schermo acceso.</p>`;
  else if (a.stato === "esistente") box.innerHTML = a.src ? `<audio controls preload="metadata" src="${esc(a.src)}"></audio>${datoRiga("Durata", `${M.fmtDurata(a.dur)} · ${kb(a.bytes)} KB`)}<p class="nota">L’audio già registrato non si può cambiare.</p>`
    : a.manca ? `<p class="nota">Audio non presente su questo telefono.</p><p class="nota">L’audio già registrato non si può cambiare.</p>` : `<span class="sec">Carico l’audio…</span>`;
  else if (a.stato === "pronto") box.innerHTML = `${a.interrotta ? `<p class="avv-p">${ic("avviso", "g")}<span>${a.auto ? "La registrazione si è fermata al limite di " + M.fmtDurata(cfg.maxReg) + "." : "La registrazione si è interrotta a " + M.fmtDurata(a.dur) + "."} L’audio registrato fino a lì è qui sotto.</span></p>` : ""}
    <audio controls preload="metadata" src="${esc(a.url)}"></audio>${datoRiga("Durata", `${M.fmtDurata(a.dur)} · ${kb(a.bytes)} KB`)}
    <div class="foto-az"><button type="button" class="btn s" data-az="reg-avvia">Registra di nuovo</button><button type="button" class="btn t" data-az="audio-togli">Togli audio</button></div>`;
  else box.innerHTML = `<button type="button" class="reg-btn" data-az="reg-avvia" aria-label="Registra"><span class="pt"></span></button><span class="sec">Premi il pulsante rosso per registrare</span><p class="nota">Tieni l’app aperta e lo schermo acceso.</p>`;
}
const msgA = (el, t) => { const m = $("[data-amsg]", el); if (m) m.innerHTML = t ? `<p class="esito ko">${ic("avviso", "g")}<span>${esc(t)}</span></p>` : ""; };
function rilasciaAudio(el) { const a = el._a; if (a && a.url) { try { URL.revokeObjectURL(a.url); } catch {} } el._a = { stato: "vuoto" }; }
async function blocca(R) { if (!navigator.wakeLock) return; try { R.wl = await navigator.wakeLock.request("screen"); } catch (e) { R.wl = null; } }
async function avviaReg(el) {
  if (el._a.stato === "registra" || el._a.stato === "esistente") return;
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

/* ================= FORM: NUOVO RICORDO E MODIFICA ================= */
const PASSI = ["Titolo e testo", "Foto", "Audio", "Riepilogo"];
const stato = el => ({ title: $("[data-f=titolo]", el).value.trim(), text: $("[data-f=testo]", el).value.trim(), foto: el._foto, audio: el._a.stato === "pronto" ? el._a : null });
const haFoto = (el, s) => !!s.foto || (s.foto === undefined && !!(el._vec && el._vec.photo));
const haAudio = (el, s) => !!s.audio || !!(el._vec && el._vec.audio);
const haContenuto = el => { const s = stato(el); return !!(s.title || s.text || s.foto || s.audio || el._a.stato === "registra"); };
function costruisci(el, tzMin, st) {
  const s = stato(el), vec = el._vec, w = $("[data-f=quando]", el).value;
  const when = vec && w === M.msToWall(vec.when, vec.tzMin) ? vec.when : M.wallToMs(w, tzMin);     // se la data non e' stata toccata si tengono anche i secondi
  if (when == null) return { errore: "Scegli data e ora." };
  const photo = s.foto ? { id: s.foto.id, w: s.foto.w, h: s.foto.h, bytes: s.foto.bytes } : (s.foto === undefined && vec ? vec.photo : null);
  const audio = s.audio ? { id: s.audio.id, dur: s.audio.dur, bytes: s.audio.bytes, mime: s.audio.mime } : (vec ? vec.audio : null);
  try { return { mem: M.buildMemory({ id: el._id, title: s.title, text: s.text, photo, audio, when, tzMin, pos: st.pos || null }) }; }
  catch (e) { if (e.name === "ErroreValidazione") return { errore: e.message }; throw e; }
}
function modificato(el) {
  if (!el._vec) return haContenuto(el);
  const r = costruisci(el, el._tz, el._st); if (!r.mem) return true;
  return M.descriviModificaRicordo(el._vec, r.mem).length > 0;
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
  const p = el._p, s = stato(el), st = el._st, tzMin = el._tz, reg = el._a.stato === "registra", vec = el._vec;
  $$("[data-passo]", el).forEach(x => { x.hidden = +x.dataset.passo !== p; });
  $$(".passi i", el).forEach((i, k) => { i.className = k + 1 < p ? "fatto" : k + 1 === p ? "on" : ""; });
  $("[data-pt]", el).textContent = `Passo ${p} di 4 · ${PASSI[p - 1]}${p === 4 ? " · * obbligatorio" : ""}`;
  const parti = []; if (s.title) parti.push("Titolo"); if (s.text) parti.push("Testo"); if (haFoto(el, s)) parti.push("Foto");
  if (haAudio(el, s)) parti.push(`Audio ${M.fmtDurata(s.audio ? s.audio.dur : vec.audio.dur)}`); if (reg) parti.push("registrazione in corso");
  $("[data-tot]", el).innerHTML = `<span class="tl">Nel ricordo</span><b>${parti.length ? esc(parti.join(" · ")) : "ancora niente"}</b>`;
  const hint = $("[data-hint]", el); if (hint) hint.innerHTML = reg ? `<p class="esito nt"><span>Ferma la registrazione per continuare.</span></p>` : "";
  let ok = !reg;
  if (p === 4) {
    const r = costruisci(el, tzMin, st);
    $("[data-riep]", el).innerHTML = r.mem ? riepilogoHtml(r.mem) : `<p class="esito ko">${ic("avviso", "g")}<span>${esc(r.errore)}</span></p>`;
    ok = ok && !!r.mem;
  }
  const b = $("[data-az=avanti]", el), bi = $("[data-az=indietro-p]", el);
  b.textContent = p < 4 ? (el._ret ? "Fatto" : "Avanti") : (vec ? "Salva modifiche" : "Salva ricordo"); b.disabled = !ok; bi.hidden = p === 1 || el._ret;
}
async function salva(el) {
  const btn = $("[data-az=avanti]", el); btn.disabled = true;
  try {
    const st = el._st, vec = el._vec, r = costruisci(el, el._tz, st); if (!r.mem) { aggiorna(el); return; }
    if (!vec && !st.pos) await Promise.race([st.p, sleep(2500)]);
    const mem = r.mem; mem.pos = st.pos || null;
    const s = stato(el), me = chi() || M.IDS[0]; let audioObj;
    if (s.audio) audioObj = { id: s.audio.id, data: await s.audio.blob.arrayBuffer(), mime: s.audio.mime, dur: s.audio.dur };
    if (!vec) {
      const nomiEl = { titolo: "Titolo", testo: "Testo", foto: "Foto", audio: `Audio ${M.fmtDurata(mem.audio && mem.audio.dur)}` };
      await D.salva(mem, "crea", me, `Nuovo ricordo «${M.anteprimaRicordo(mem)}»`, [`Contiene: ${M.elementiRicordo(mem).map(x => nomiEl[x]).join(", ")}`], undefined, s.foto || undefined, audioObj);
      pulisci(el); toast("Ricordo salvato."); chiudiTutte();
    } else {
      const dett = M.descriviModificaRicordo(vec, mem);
      if (!dett.length) { toast("Nessuna modifica da salvare."); pulisci(el); chiudi(el); return; }
      await D.salva(mem, "modifica", me, `Modificato «${M.anteprimaRicordo(mem)}»`, dett, undefined, s.foto, audioObj);
      pulisci(el); toast("Modifiche salvate."); chiudiTutte(); apriDettaglio(vec.id);
    }
  } catch (e) { console.log(e); toast("Non riesco a salvare: " + (e.message || e), true); btn.disabled = false; }
}
function paginaRicordo(vec) {
  const id = vec ? vec.id : D.uuid(), tzMin = vec ? vec.tzMin : tz(), ms = vec ? vec.when : Date.now();
  const html = `<div class="pg-head">${topBar(vec ? "Modifica ricordo" : "Nuovo ricordo")}<div class="passi" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="passo-t" data-pt></p><div class="tot-fisso mem" data-tot></div></div>
  <div class="forma passo">
    <div data-passo="1"><section class="blocco"><h2 class="sez">Titolo e testo</h2><div class="campi">
      <label class="campo"><span>Titolo</span><input data-f="titolo" type="text" maxlength="${M.MAX_TITOLO}" autocomplete="off" placeholder=" " value="${vec ? esc(vec.title) : ""}"></label>
      <label class="campo"><span>Testo</span><textarea data-f="testo" rows="4" maxlength="${M.MAX_TESTO}" placeholder=" ">${vec ? esc(vec.text) : ""}</textarea></label>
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
  const st = { pos: vec ? vec.pos : null, p: Promise.resolve(null) };
  apri(html, el => {
    el._id = id; el._vec = vec || null; el._tz = tzMin; el._st = st; el._p = vec ? 4 : 1; el._ret = false; el._foto = vec ? undefined : null; el._a = { stato: "vuoto" }; el._rec = null;
    if (vec && vec.audio) {
      el._a = { stato: "esistente", dur: vec.audio.dur, bytes: vec.audio.bytes };
      D.audio(vec.audio.id).then(rec => { if (!el.isConnected) return; if (rec) el._a.src = indirizzoAudio(el, rec); else el._a.manca = true; disegnaAudio(el); }).catch(() => { el._a.manca = true; disegnaAudio(el); });
    }
    el.addEventListener("click", e => {          // chiudere con modifiche non salvate: si chiede conferma (in fase di cattura, prima della chiusura vera)
      if (!e.target.closest("[data-az=indietro]")) return;
      if (modificato(el) && !window.confirm(vec ? "Chiudere senza salvare le modifiche?" : "Chiudere senza salvare il ricordo?")) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      pulisci(el);
    }, true);
    gestisciPos(el, !vec, st); disegnaFoto(el); disegnaAudio(el); aggiorna(el);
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

window.DiarioUI = { mount, _s: { cfg, S, render, paginaRicordo, apriDettaglio } };
})();
