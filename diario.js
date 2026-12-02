
/* diario.js · schermate del Diario: elenco, nuovo ricordo (a schede), dettaglio e modifica.
   Un ricordo ha titolo, testo, foto, audio (uno solo o tutti insieme) e sempre data, ora, fuso e posizione.
   Se il GPS non risponde si salva lo stesso e la posizione si aggiunge dopo. L'audio gia' registrato non si cambia: si puo' solo aggiungere a un ricordo che non ne ha. */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { luogoTxt, luogoSpan, conta, PAL, colDi, stileCol, $, $$, esc, ic, apri, chiudi, chiudiTutte, topBar, toast, posizione, chi, datoRiga, sleep, tz, bloccoQuando, statoPos, gestisciPos, clickComune, apriFotoGrande, caricaMiniature, cronologiaHtml, posHtml, quandoTxt } = K;
const nome = M.nome;
const cfg = { maxReg: 600, bitrate: 64000, maxBytes: 12 * 1024 * 1024 };   // 10 minuti al massimo, circa 0,5 MB al minuto
const MIMES = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"];
function mimeScelto() { try { return (window.MediaRecorder && MediaRecorder.isTypeSupported) ? (MIMES.find(m => MediaRecorder.isTypeSupported(m)) || "") : ""; } catch { return ""; } }
const kb = n => Math.max(1, Math.round(n / 1024));
const S = { eliminati: false, sel: null }, ULT = {};
document.addEventListener("sezione", e => { if (e.detail === "diario") misuraTop(); if (e.detail === "diario" && ULT.n !== undefined) conta($(".dmap-num b", root), 0, ULT.n, String, 900, "diario-ent"); });
const titoloRicordo = r => r.title || `${M.fmtGiorno(M.giornoChiave(r.when, r.tzMin))}, ${M.fmtOra(r.when, r.tzMin)}`;

/* un audio salvato si ascolta da un indirizzo temporaneo: lo si libera quando la pagina si chiude */
function indirizzoAudio(el, rec) {
  const url = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime }));
  const mo = new MutationObserver(() => { if (!el.isConnected) { try { URL.revokeObjectURL(url); } catch {} mo.disconnect(); } });
  mo.observe(document.body, { childList: true }); return url;
}

/* ================= ELENCO ================= */
let root = null;
const chipsDi = r => [r.text && "Testo", r.photo && "Foto", r.audio && `Audio ${M.fmtDurata(r.audio.dur)}`, r.model && "3D", r.video && `Video ${M.fmtDurata(r.video.dur)}`].filter(Boolean);
/* colore = zona di riferimento (tappa del Piano); grigio se fuori zona o senza posizione */
const GRIGIO = ["#6B675F", "#E6E1D5"], ZCOL = { delhi: PAL[6], jaisalmer: PAL[0], jodhpur: PAL[1], jaipur: PAL[2], varanasi: PAL[3] };
const colZona = pos => { const z = pos && pos.lat != null ? M.zonaDi(pos) : null; return (z && ZCOL[z]) || GRIGIO; };
function riga(r) {
  const col = colZona(r.pos);
  const sub = `${esc(M.fmtOra(r.when, r.tzMin))} · ${esc(nome(r.createdBy))} · ${luogoSpan(r.pos)}`;
  const lead = r.photo ? `<span class="mini"><img data-foto="${esc(r.photo.id)}" data-mini alt=""></span>`
    : r.model && r.model.prev ? `<span class="mini"><img data-foto="${esc(r.model.prev.id)}" data-mini alt=""><span class="ic-ov">${ic("cubo", "g")}</span></span>`      // il modello 3D, senza foto, mostra la sua anteprima nello stesso spazio
    : r.video && r.video.prev ? `<span class="mini"><img data-foto="${esc(r.video.prev.id)}" data-mini alt=""><span class="ic-ov">${ic("video", "g")}</span></span>`      // il video, senza foto, mostra il suo fotogramma nello stesso spazio
    : `<span class="ic">${ic(r.audio && !r.text && !r.title ? "messaggio" : "libro")}</span>`;
  const el = r.deleted ? `<span class="stato r-allerta">${ic("avviso", "g")}Eliminato</span>` : "";
  return `<div class="riga${r.deleted ? " elim" : ""}" style="${stileCol(col)}" role="button" tabindex="0" data-id="${esc(r.id)}">${lead}<div class="m"><b>${esc(M.anteprimaRicordo(r))}</b><span class="sec">${sub}</span></div><div class="dx">${chipsDi(r).map(c => `<span class="chip">${esc(c)}</span>`).join("")}${el}</div>${ic("avanti", "chev")}</div>`;
}
/* ================= MAPPA: vista doppia, pin sulla mappa del Piano e lista sotto ================= */
/* La mappa e' il disegno schematico del Piano (funziona offline). Ogni ricordo con posizione e' un pin del colore del suo giorno;
   ricordi vicini si dispongono a cerchio con il numero al centro. Toccare un pin evidenzia la scheda e la porta in vista; toccarlo ancora apre il ricordo. */
const VB = { x: 10, y: 0, w: 590, h: 590 };   // quadrato
let proiez, INFO = { senza: 0, fuori: 0, nPin: 0, per: new Map() };
function proietta() {
  if (proiez !== undefined) return proiez;
  proiez = null; const pm = window.PIANO && window.PIANO.mappa; if (!pm) return null;
  const pts = []; for (const c of pm.citta) { const g = M.CITTA.find(x => x[0] === c[0]); if (g) pts.push({ lat: g[1], lon: g[2], x: c[1], y: c[2] }); }
  proiez = M.adattaMappa(pts); return proiez;
}
const rigaNumero = n => `<div class="dmap-r"><div class="dmap-num"><b>${n}</b><small>${n === 1 ? "ricordo" : "ricordi"}</small></div><p class="dmap-info" data-dinfo role="status"></p></div>`;
function mappaHtml(attivi, n) {
  INFO = { senza: 0, fuori: 0, nPin: 0, per: new Map() };
  const pm = window.PIANO && window.PIANO.mappa, pr = proietta();
  if (!pm || !pr || !attivi.length) return `<section class="dmap-w">${rigaNumero(n)}</section>`;
  const punti = [];
  for (const r of attivi) {
    if (!r.pos || r.pos.lat == null || r.pos.lon == null) { INFO.senza++; continue; }
    const q = pr(r.pos.lat, r.pos.lon);
    if (!(q.x >= VB.x && q.x <= VB.x + VB.w && q.y >= VB.y && q.y <= VB.y + VB.h)) { INFO.fuori++; continue; }
    punti.push({ r, x: q.x, y: q.y }); INFO.per.set(r.id, { titolo: M.anteprimaRicordo(r), pos: r.pos });
  }
  INFO.nPin = punti.length; punti.sort((a, b) => a.r.when - b.r.when);
  let pins = "", k = 0;
  for (const g of M.raggruppaPunti(punti, 42)) {
    const off = M.ventaglio(g.items.length), px = ((g.x - VB.x) / VB.w * 100).toFixed(2), py = ((g.y - VB.y) / VB.h * 100).toFixed(2);
    g.items.forEach((p, i) => {
      const inf = INFO.per.get(p.r.id);
      pins += `<button type="button" class="pin" data-pin="${esc(p.r.id)}" style="--px:${px}%;--py:${py}%;--dx:${off[i].dx}px;--dy:${off[i].dy}px;--i:${k++};${stileCol(colZona(p.r.pos))}" aria-label="${esc(inf.titolo + ", " + luogoTxt(inf.pos))}"></button>`;
    });
    if (g.items.length > 1) pins += `<span class="pin-n" style="--px:${px}%;--py:${py}%" aria-hidden="true">${g.items.length}</span>`;
  }
  const land = pm.regioni.map(([c, dd]) => `<path class="rg-${c}" d="${dd}"/>`).join(""), tr = pm.tratte.map(([dd, c]) => `<path class="${c === "road" ? "road" : c}" d="${dd}"/>`).join("");
  const citta = pm.citta.map(c => `<circle class="dcd" cx="${c[1]}" cy="${c[2]}" r="5"/><text class="dcn" x="${c[3]}" y="${c[4]}" text-anchor="${c[5]}">${esc(c[0])}</text>`).join("");
  const etic = (pm.etichette || []).map(([t, x, y]) => `<text class="reg-t" x="${x}" y="${y}">${esc(t.toUpperCase())}</text>`).join("");
  const leg = M.ZONE.map(([k, nm]) => `<span style="${stileCol(ZCOL[k])}"><i></i>${esc(nm)}</span>`).join("") + `<span style="${stileCol(GRIGIO)}"><i></i>Fuori zona</span>`;
  return `<section class="dmap-w"><div class="mappa dmap"><div class="dmap-in"><svg viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mappa orientativa con i ricordi"><g class="land">${land}</g>${etic}${tr}${citta}</svg>${pins}</div></div><div class="dmap-leg" aria-label="Colori delle zone">${leg}</div>${rigaNumero(n)}</section>`;
}
function testoInfo() {
  const extra = [INFO.senza && `${INFO.senza} senza posizione`, INFO.fuori && `${INFO.fuori} fuori mappa`].filter(Boolean).join(" · "), p = S.sel && INFO.per.get(S.sel);
  if (p) return `«${p.titolo}» · ${luogoTxt(p.pos)} · tocca di nuovo per aprirlo`;
  if (!INFO.nPin) return "Nessun ricordo sulla mappa" + (extra ? " · " + extra : "");
  return "Tocca un pin per trovare il ricordo" + (extra ? " · " + extra : "");
}
function misuraTop() { if (!root) return; const t = $(".top", root); if (t && t.offsetHeight) root.style.setProperty("--topH", t.offsetHeight + "px"); }
function applicaSel(scorri) {
  if (!root) return;
  if (S.sel && !INFO.per.has(S.sel)) S.sel = null;
  $$("[data-pin]", root).forEach(b => b.classList.toggle("sel", b.dataset.pin === S.sel));
  const cards = $$(".riga[data-id]", root); cards.forEach(r => r.classList.toggle("sel", r.dataset.id === S.sel));
  const inf = $("[data-dinfo]", root); if (inf) inf.textContent = testoInfo();
  if (scorri && S.sel) {
    const r = cards.find(x => x.dataset.id === S.sel); if (!r) return;
    const alto = (parseFloat(root.style.getPropertyValue("--topH")) || 60) + 8, basso = innerHeight - 160, b = r.getBoundingClientRect();   // 160 px: barra in basso e tasto "Nuovo ricordo"
    let dy = 0; if (b.bottom > basso) dy = b.bottom - basso; else if (b.top < alto) dy = b.top - alto;
    if (!dy) return;                                                                                                                                  // gia' tutta in vista: non si muove niente
    const ridotto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, window.scrollY + dy), behavior: ridotto ? "auto" : "smooth" });
  }
}
window.addEventListener("resize", misuraTop);
document.addEventListener("luoghi", () => { if (root && S.sel) { const inf = $("[data-dinfo]", root); if (inf) inf.textContent = testoInfo(); } });   // il nome del posto e' arrivato: aggiorna la riga sotto la mappa

function render() {
  if (!root || !D.pronto) return;
  try {
    const tutti = D.ricordi(), attivi = tutti.filter(x => !x.deleted), nDel = tutti.length - attivi.length, rs = S.eliminati ? tutti : attivi;
    const gruppi = M.raggruppaPerGiorno(rs), n = attivi.length, nGiorni = M.raggruppaPerGiorno(attivi).length;
    let corpo = "";
    if (!rs.length) corpo = `<div class="vuoto"><p>Nessun ricordo ancora. Scrivi, registra o scatta il primo.</p></div>`;
    else for (const g of gruppi) corpo += `<h2 class="gh"><span>${esc(M.fmtGiorno(g.key))}</span><span class="sec">${g.items.length} ${g.items.length === 1 ? "ricordo" : "ricordi"}</span></h2><div class="lista">${g.items.map(r => riga(r)).join("")}</div>`;
    const mappa = mappaHtml(attivi, n);
    root.innerHTML = `<div class="top"><span class="marchio"><span>Diario</span></span><span class="vc"></span></div>
      ${mappa}${corpo}${nDel ? `<button type="button" class="btn t piu-b" data-az="eliminati">${S.eliminati ? "Nascondi" : "Mostra"} i ricordi eliminati (${nDel})</button>` : ""}
      <div class="barra-btn"><button type="button" class="btn" data-az="nuovo-ricordo">${ic("piu")}Nuovo ricordo</button></div>`;
    caricaMiniature(root); misuraTop(); applicaSel(false);
    const nEl = $(".dmap-num b", root), prec = ULT.n; ULT.n = n;
    if (!root.hidden) conta(nEl, prec === undefined ? n : prec, n, String, 900, "diario");
  } catch (e) { console.log("errore diario", e); }
}
function mount(el) {
  root = el; root.classList.add("sp");
  root.addEventListener("click", e => {
    const pin = e.target.closest("[data-pin]");
    if (pin && root.contains(pin)) { const id = pin.dataset.pin; if (S.sel === id) { apriDettaglio(id); return; } S.sel = id; applicaSel(true); return; }
    if (e.target.closest(".dmap-in") && S.sel) { S.sel = null; applicaSel(false); return; }
    const row = e.target.closest("[data-id]"); if (row && root.contains(row)) { apriDettaglio(row.dataset.id); return; }
    const b = e.target.closest("[data-az]"); if (!b || !root.contains(b)) return;
    if (b.dataset.az === "nuovo-ricordo") { if (window.Sync && Sync.ospite && Sync.ospite()) return; paginaRicordo(null); }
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
/* modello 3D di un ricordo: i due pulsanti stanno solo nella scheda del ricordo (non nell'elenco) */
const MIME_MOD = { glb: "model/gltf-binary", ply: "application/octet-stream", zip: "application/zip" };
const pesoMB = b => (b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace(".", ",") + " MB";
const nomeFileMod = m => (String(m.nome || "modello").replace(/[\\/:*?"<>|]+/g, " ").trim() || "modello") + "." + m.tipo;
async function caricaModello(el, v) {
  const box = $("[data-mod]", el); let rec = null;
  try { rec = await D.modello(v.model.id); } catch {}
  if (!el.isConnected || !box) return;
  if (!rec) { el._modRec = null; box.innerHTML = `<p class="nota">Il modello 3D non è ancora arrivato su questo telefono (${pesoMB(v.model.bytes)}). Servono la rete e la sincronizzazione.</p>`; return; }
  el._modRec = rec;
  box.innerHTML = `<div class="foto-az"><button type="button" class="btn" data-az="mod-apri">${ic("cubo")}Apri il modello</button><button type="button" class="btn s" data-az="mod-scarica">${ic("scarica")}Scarica</button></div>${datoRiga("File", `${esc(rec.nome)}.${esc(rec.tipo)} · ${pesoMB(rec.bytes)}`)}`;
}
/* anteprima che si gira: il modello vero dentro il riquadro dell'anteprima (stanza = da dentro, oggetto = da fuori). Si ferma quando si apre lo schermo intero (due viste 3D insieme pesano troppo sull'iPhone) e riparte alla chiusura. */
function sospendiLive(el) { if (el._live) { el._live.dispose(); el._live = null; } const h = $("[data-live]", el); if (h) h.classList.remove("on"); }
async function avviaLive(el, v, rec) {
  const host = $("[data-live]", el); if (!host || !el.isConnected || !window.Visore3DUI || !Visore3DUI.incorpora || el._live || el._liveOn) return;
  el._liveOn = true; const st = $("[data-live-st]", host), hint = $("[data-live-hint]", host); if (st) { st.textContent = "Carico il modello…"; st.hidden = false; }
  try {
    const r = await Visore3DUI.incorpora(host, rec, { vivo: () => el.isConnected && !el._liveStop, suInizio: () => { if (hint) hint.hidden = true; }, suPerso: () => sospendiLive(el) });
    if (r) {
      el._live = r; host.classList.add("on"); if (st) st.hidden = true;
      if (hint) { hint.textContent = r.info.scena === "stanza" ? "Trascina per guardarti intorno" : "Trascina per girare"; hint.hidden = false; setTimeout(() => { hint.hidden = true; }, 5000); }
    }
  } catch (e) { if (st && el.isConnected) st.textContent = "Qui non riesco a mostrare il modello: usa «Apri il modello»."; console.log("anteprima 3D", e); }
  el._liveOn = false;
}
/* Scarica: sul telefono si apre il foglio di condivisione («Salva su File»); altrove parte il download. Il file e' gia' in memoria (caricato all'apertura della scheda), cosi' il gesto resta valido. */
async function scaricaModello(rec) {
  const file = new File([rec.buf], nomeFileMod(rec), { type: MIME_MOD[rec.tipo] || "application/octet-stream" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return "ok"; } catch (e) { if (e && e.name === "AbortError") return "annullato"; } }
  const a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return "scaricato";
}
const luogoGuidaRiga = v => { const l = v.luogo ? Object.values(window.GUIDA || {}).flatMap(g => g.luoghi).find(x => x.id === v.luogo) : null; return l ? datoRiga("Dal luogo", esc(l.nome)) : ""; };
function apriDettaglio(id) {
  const v = D.ricordi().find(x => x.id === id); if (!v) return;
  chiudiTutte(true);
  let corpo = `<section class="hero"><div class="kk"><span>Ricordo</span><span>${v.deleted ? "eliminato" : "versione " + v.version}</span></div><h1 class="t-ric">${esc(titoloRicordo(v))}</h1></section>`;
  if (v.text) corpo += `<h2>Testo</h2><p class="testo-r">${esc(v.text)}</p>`;
  if (v.photo) corpo += `<h2>Foto</h2><button type="button" class="foto-d" data-az="foto-grande" aria-label="Ingrandisci la foto"><img data-foto="${esc(v.photo.id)}" alt="Foto «${esc(titoloRicordo(v))}»"><span class="sec manca-t">Foto non presente su questo telefono.</span></button>`;
  else if (!v.deleted) corpo += `<h2>Foto</h2><label class="btn s piu-b" for="ft-dett">${ic("camera")}Aggiungi una foto</label><input class="sr" type="file" id="ft-dett" accept="image/*" data-fdet>`;
  if (v.audio) corpo += `<h2>Audio</h2><div class="aud" data-aud><span class="sec">Carico l’audio…</span></div>`;
  if (v.model) corpo += `<h2>Modello 3D</h2><div class="mod-live" data-live><img data-foto="${esc(v.model.prev.id)}" alt="Anteprima del modello 3D"><span class="sec manca-t">Anteprima non presente su questo telefono.</span><span class="ic-ov">${ic("cubo", "g")}</span><p class="mod-st" data-live-st role="status">Carico il modello…</p><p class="mod-hint" data-live-hint hidden></p></div>
    <div class="mod-az" data-mod><span class="sec">Cerco il modello…</span></div>`;
  if (v.video) corpo += `<h2>Video</h2><div class="vid-box" data-vid><img data-foto="${esc(v.video.prev.id)}" alt="Fotogramma del video"><span class="sec manca-t">Anteprima non presente su questo telefono.</span><span class="ic-ov">${ic("video", "g")}</span></div><div class="mod-az" data-vidaz><span class="sec">Cerco il video…</span></div>`;
  corpo += `<h2>Quando e dove</h2>` + datoRiga("Quando", esc(quandoTxt(v.when, v.tzMin))) + luogoGuidaRiga(v) + posHtml(v);
  corpo += `<h2>Chi l’ha scritto</h2>` + datoRiga("Scritto da", esc(nome(v.createdBy))) + (v.version > 1 ? datoRiga("Ultima modifica", esc(nome(v.updatedBy))) : "");
  corpo += cronologiaHtml(id);
  const html = `${topBar("Ricordo")}<div class="corpo-d">${corpo}
    ${v.deleted ? `<button type="button" class="btn t piu-b" data-az="ripristina">Ripristina questo ricordo</button>${chi() === "tommaso" ? `<button type="button" class="btn t piu-b pericolo" data-az="elimina-sempre">Elimina per sempre</button>` : ""}` : `<button type="button" class="btn t piu-b" data-az="elimina">Elimina questo ricordo</button>`}</div>
    ${v.deleted ? "" : `<div class="barra-btn"><button type="button" class="btn" data-az="modifica">Modifica</button></div>`}`;
  apri(html, el => {
    caricaMiniature(el); if (v.audio) caricaAudio(el, v); if (v.video) caricaVideo(el, v); if (v.model) {
      caricaModello(el, v).then(() => { if (el._modRec) avviaLive(el, v, el._modRec); });
      const mo = new MutationObserver(() => { if (!el.isConnected) { el._liveStop = true; sospendiLive(el); mo.disconnect(); } }); mo.observe(document.body, { childList: true });
    }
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
        else if (az === "mod-apri") { if (!el._modRec) { toast("Il modello non è ancora su questo telefono.", true); return; } if (window.Visore3DUI) { sospendiLive(el); Visore3DUI.apriModello(el._modRec, { suChiusura: () => { if (el.isConnected) avviaLive(el, v, el._modRec); } }); } }
        else if (az === "mod-scarica") { if (!el._modRec) return; const r = await scaricaModello(el._modRec); if (r === "scaricato") toast("Modello scaricato."); }
        else if (az === "vid-scarica") { if (!el._vidRec) return; const r = await scaricaVideo(el._vidRec); if (r === "scaricato") toast("Video scaricato."); }
        else if (az === "modifica") { chiudi(el); paginaRicordo(v); }
        else if (az === "elimina") { if (!confirm("Eliminare questo ricordo? Resta nel registro e si può ripristinare.")) return; await D.salva(Object.assign({}, v, { deleted: true }), "elimina", me, `Eliminato «${M.anteprimaRicordo(v)}»`, []); toast("Ricordo eliminato."); chiudiTutte(); }
        else if (az === "elimina-sempre") {
        if (chi() !== "tommaso") return; if (!confirm("Eliminare PER SEMPRE questo ricordo? Sparisce anche dagli altri telefoni, con foto, audio e cronologia. Non si può annullare.")) return;
        try { await D.eliminaPerSempre(id, "tommaso"); toast("Eliminato per sempre."); chiudiTutte(); } catch (e) { toast(e.message || "Non riesco a eliminare.", true); }
      }
      else if (az === "ripristina") { await D.salva(Object.assign({}, v, { deleted: false }), "ripristina", me, `Ripristinato «${M.anteprimaRicordo(v)}»`, []); toast("Ricordo ripristinato."); apriDettaglio(id); }
        else if (az === "pos-ora") {
          b.disabled = true; b.textContent = "Cerco la posizione…"; const p = await posizione({ forza: true });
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
/* ================= VIDEO (nel ricordo e nel form) ================= */
const VID = window.Video;
function indirizzoVideo(el, rec) {
  const url = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime || "video/mp4" }));
  const mo = new MutationObserver(() => { if (!el.isConnected) { try { URL.revokeObjectURL(url); } catch {} mo.disconnect(); } });
  mo.observe(document.body, { childList: true }); return url;
}
async function caricaVideo(el, v) {
  const box = $("[data-vid]", el), az = $("[data-vidaz]", el); let rec = null, pf = null;
  try { rec = await D.video(v.video.id); pf = await D.foto(v.video.prev.id); } catch {}
  if (!el.isConnected || !box || !az) return;
  if (!rec) { az.innerHTML = `<p class="nota">Il video non è ancora arrivato su questo telefono (${pesoMB(v.video.bytes)}). Servono la rete e la sincronizzazione.</p>`; return; }
  el._vidRec = rec; const src = indirizzoVideo(el, rec);
  box.classList.add("on"); box.innerHTML = `<video class="vid-p" controls playsinline preload="metadata"${pf ? ` poster="${esc(pf.data)}"` : ""} src="${esc(src)}"></video>`;
  az.innerHTML = `<p class="nota nota-m">${esc(M.fmtDurata(v.video.dur))} · ${esc(v.video.w)} × ${esc(v.video.h)} px · ${pesoMB(v.video.bytes)}</p><div class="foto-az"><button type="button" class="btn s" data-az="vid-scarica">${ic("scarica")}Salva o condividi</button></div>`;
}
async function scaricaVideo(rec) {
  const est = VID ? VID.estensione(rec.mime) : "mp4", file = new File([rec.buf], "Video ricordo." + est, { type: rec.mime || "video/mp4" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return "ok"; } catch (e) { if (e && e.name === "AbortError") return "annullato"; } }
  const a = document.createElement("a"), url = URL.createObjectURL(file); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return "scaricato";
}
/* el._vid: undefined = quello gia' salvato resta · null = nessuno · oggetto = nuovo { id, prevId, buf, mime, dur, w, h, bytes, prev:{data,w,h,thumb}, era } */
function disegnaVideo(el) {
  const x = el._vid, vec = el._vec, box = $("[data-vbox]", el), vecchio = x === undefined && vec && vec.video;
  if (x) box.innerHTML = `<div class="foto-prev"><img src="${esc(x.prev.data)}" alt="Anteprima del video"></div><p class="nota nota-m">Video ${esc(VID.durTxt(x.dur))} · ${x.w} × ${x.h} px · ${pesoMB(x.bytes)}${x.era ? ` (era ${pesoMB(x.era)})` : ""}</p>`;
  else if (vecchio) { box.innerHTML = `<div class="foto-prev"><img data-foto="${esc(vec.video.prev.id)}" alt="Anteprima attuale"></div><p class="nota nota-m">Video ${esc(VID.durTxt(vec.video.dur))} · ${esc(vec.video.w)} × ${esc(vec.video.h)} px · ${pesoMB(vec.video.bytes)}</p>`; caricaMiniature(box); }
  else box.innerHTML = "";
  const presente = !!x || !!vecchio;
  $("[data-vscelte]", el).hidden = presente; $("[data-vcambia]", el).hidden = !presente;
}
function mostraSceltaVideo(el) {
  const s = el._vsel, m = $("[data-vmsg]", el); if (!s) { m.innerHTML = ""; return; }
  const amm = VID.qualitaAmmesse(s.info.dur), k = amm.includes(el._vq) ? el._vq : (amm[0] || VID.ORDINE[0]); el._vq = k;
  const pi = VID.piano(s.info, k), info = `<p class="nota nota-m">${esc(s.info.nome)} · ${esc(VID.testoInfo(s.info))}</p>`;
  if (pi.azione === "rifiuta") { m.innerHTML = info + `<p class="esito ko">${ic("avviso", "g")}<span>${esc(pi.motivo)}</span></p>`; return; }
  if (pi.azione === "originale") { m.innerHTML = info + `<p class="esito nt"><span>${esc(pi.motivo)}</span></p><button type="button" class="btn piu-b" data-az="vid-usa" data-modo="originale">Usa questo video</button>`; return; }
  const opz = amm.map(q => `<option value="${q}"${q === k ? " selected" : ""}>${esc(VID.QUALITA[q].nome)} · circa ${VID.mb(VID.stimaBytes(s.info.dur, VID.QUALITA[q]))}</option>`).join("");
  m.innerHTML = info + `<label class="campo sel"><span>Qualità dopo la riduzione</span><select data-vq>${opz}</select></label>
    <p class="nota nota-m">La riduzione dura circa quanto il video (${esc(VID.durTxt(s.info.dur))}): tieni lo schermo acceso e l’app aperta. Più leggero = meno spazio e sincronizzazione più veloce.</p>
    <button type="button" class="btn piu-b" data-az="vid-usa" data-modo="riduci">Riduci e usa questo video</button>`;
}
async function sceltaVideo(el, file) {
  const m = $("[data-vmsg]", el); m.innerHTML = ""; el._vsel = null; if (!file) return;
  m.innerHTML = `<p class="esito nt"><span>Leggo il video…</span></p>`;
  try { const info = await VID.leggiInfo(file); el._vsel = { file, info }; mostraSceltaVideo(el); }
  catch (e) { m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${esc(e.message || "Non riesco a leggere questo video.")}</span></p>`; }
}
async function usaVideo(el, modo) {
  const s = el._vsel; if (!s || el._vpend) return; const m = $("[data-vmsg]", el);
  el._vctl = { fermo: false }; el._vpend = true; const n = el._vn = (el._vn || 0) + 1; aggiorna(el);
  try {
    let o;
    if (modo === "originale") { m.innerHTML = `<p class="esito nt"><span>Preparo il video…</span></p>`; o = await VID.daOriginale(s.file, s.info); }
    else {
      m.innerHTML = `<progress data-vpr value="0" max="1"></progress><p class="nota nota-m" data-vst>Riduco il video… tieni lo schermo acceso.</p><button type="button" class="btn t" data-az="vid-ferma">Ferma</button>`;
      o = await VID.comprimi(s.file, el._vq, p => { if (n !== el._vn || !el.isConnected) return; const pr = $("[data-vpr]", el), st = $("[data-vst]", el); if (pr) pr.value = p.t / p.durata; if (st) st.textContent = `Riduco il video… ${VID.durTxt(p.t)} su ${VID.durTxt(p.durata)}. Tieni lo schermo acceso.`; }, el._vctl);
    }
    if (n !== el._vn || !el.isConnected) return;
    el._vid = { id: D.uuid(), prevId: D.uuid(), buf: o.buf, mime: o.mime, dur: o.dur, w: o.w, h: o.h, bytes: o.bytes, prev: o.prev, era: modo === "originale" ? 0 : s.info.bytes };
    el._vsel = null; m.innerHTML = "";
  } catch (e) {
    if (n !== el._vn || !el.isConnected) return;
    if (e && e.annullato) mostraSceltaVideo(el); else m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${esc((e && e.message) || "Non riesco a usare questo video.")}</span></p>`;
  } finally { if (n === el._vn) { el._vpend = false; if (el.isConnected) { disegnaVideo(el); aggiorna(el); } } }
}

/* ================= MODELLO 3D (nel form) ================= */
/* el._mod: undefined = quello gia' salvato resta · null = nessuno · oggetto = nuovo { id, prevId, buf, tipo, nome, bytes, prev:{data,w,h}, vera } */
function disegnaModello(el) {
  const m = el._mod, vec = el._vec, box = $("[data-mbox]", el), vecchio = m === undefined && vec && vec.model;
  if (m) box.innerHTML = `<div class="foto-prev"><img src="${esc(m.prev.data)}" alt="Anteprima del modello 3D"></div><p class="nota nota-m">${esc(m.nome)}.${esc(m.tipo)} · ${pesoMB(m.bytes)}</p>${m.vera ? "" : `<p class="avv-p">${ic("avviso", "g")}<span>Su questo telefono non riesco a disegnare l’anteprima: nella lista comparirà un riquadro «3D». Il modello si apre lo stesso.</span></p>`}`;
  else if (vecchio) { box.innerHTML = `<div class="foto-prev"><img data-foto="${esc(vec.model.prev.id)}" alt="Anteprima attuale"></div><p class="nota nota-m">${esc(vec.model.nome)}.${esc(vec.model.tipo)} · ${pesoMB(vec.model.bytes)}</p>`; caricaMiniature(box); }
  else box.innerHTML = "";
  const presente = !!m || !!vecchio;
  $("[data-mscelte]", el).hidden = presente; $("[data-mcambia]", el).hidden = !presente;
}
async function sceltaModello(el, files) {
  const mm = $("[data-mmsg]", el); mm.innerHTML = "";
  if (!files || !files.length) return;
  if (!window.Visore3DUI) { mm.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>Il visualizzatore 3D non è disponibile.</span></p>`; return; }
  const n = (el._mn = (el._mn || 0) + 1); el._mpend = true; aggiorna(el);
  mm.innerHTML = `<p class="esito nt"><span>Preparo il modello… (può richiedere qualche secondo)</span></p>`;
  try {
    const o = await Visore3DUI.prepara(files); if (!el.isConnected || n !== el._mn) return;
    el._mod = { id: D.uuid(), prevId: D.uuid(), buf: o.buf, tipo: o.tipo, nome: o.nome, bytes: o.bytes, prev: o.prev, vera: o.vera };
    mm.innerHTML = o.info && o.info.mancano && o.info.mancano.length ? `<p class="avv-p">${ic("avviso", "g")}<span>Mancano ${o.info.mancano.length === 1 ? "un’immagine" : o.info.mancano.length + " immagini"}: il modello si vedrà senza i suoi colori. Scegli insieme anche le immagini.</span></p>` : "";
  } catch (e) { if (!el.isConnected || n !== el._mn) return; mm.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${esc(Visore3DUI.testo(e) || "Non riesco a usare questo modello.")}</span></p>`; }
  finally { if (n === el._mn) { el._mpend = false; if (el.isConnected) { disegnaModello(el); aggiorna(el); } } }
}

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
  if (el._vctl) el._vctl.fermo = true; el._vn = (el._vn || 0) + 1;
  const R = el._rec;
  if (R && !R.done) { R.done = true; clearInterval(R.timer); clearTimeout(R.tmo); document.removeEventListener("visibilitychange", R.vis); R.mr.onstop = null; try { R.mr.stop(); } catch {} try { R.stream.getTracks().forEach(t => t.stop()); } catch {} try { if (R.wl) R.wl.release(); } catch {} el._rec = null; }
  if (el._a && el._a.url) { try { URL.revokeObjectURL(el._a.url); } catch {} }
}

/* ================= FORM: NUOVO RICORDO E MODIFICA (3 passi) =================
   1 Racconto (titolo, commento) · 2 Quando e dove (data, ora, GPS) · 3 Allegati (foto, audio, video, modello 3D: da 0 a 4, uno per tipo).
   Basta una cosa qualsiasi per poter salvare. I tre passi in alto si possono toccare per saltare. */
const SCHEDE = [["1", "1 Racconto"], ["2", "2 Quando"], ["3", "3 Allegati"]];   // i tre passi del nuovo ricordo
const ALLEGATI = [["f", "Foto", "immagine"], ["a", "Audio", "messaggio"], ["v", "Video", "video"], ["m", "Modello 3D", "cubo"]];   // da 0 a 4 allegati: uno per tipo
const stato = el => ({ title: $("[data-f=titolo]", el).value.trim(), text: $("[data-f=testo]", el).value.trim(), foto: el._foto, audio: el._a.stato === "pronto" ? el._a : null, mod: el._mod, vid: el._vid });
const haFoto = (el, s) => !!s.foto || (s.foto === undefined && !!(el._vec && el._vec.photo));
const haAudio = (el, s) => !!s.audio || !!(el._vec && el._vec.audio);
const haVideo = (el, s) => !!s.vid || (s.vid === undefined && !!(el._vec && el._vec.video));
const haModello = (el, s) => !!s.mod || (s.mod === undefined && !!(el._vec && el._vec.model));
const haContenuto = el => { const s = stato(el); return !!(s.title || s.text || s.foto || s.audio || s.mod || s.vid || el._a.stato === "registra"); };
function costruisci(el, tzMin, st) {
  const s = stato(el), vec = el._vec, w = $("[data-f=quando]", el).value;
  const when = vec && w === M.msToWall(vec.when, vec.tzMin) ? vec.when : M.wallToMs(w, tzMin);     // se la data non e' stata toccata si tengono anche i secondi
  if (when == null) return { errore: "Scegli data e ora." };
  const photo = s.foto ? { id: s.foto.id, w: s.foto.w, h: s.foto.h, bytes: s.foto.bytes } : (s.foto === undefined && vec ? vec.photo : null);
  const audio = s.audio ? { id: s.audio.id, dur: s.audio.dur, bytes: s.audio.bytes, mime: s.audio.mime } : (vec ? vec.audio : null);
  const model = s.mod ? { id: s.mod.id, tipo: s.mod.tipo, nome: s.mod.nome, bytes: s.mod.bytes, prev: { id: s.mod.prevId, w: s.mod.prev.w, h: s.mod.prev.h, bytes: Math.round(s.mod.prev.data.length * 0.75) } } : (s.mod === undefined && vec ? vec.model : null);
  const video = s.vid ? { id: s.vid.id, dur: s.vid.dur, bytes: s.vid.bytes, mime: s.vid.mime, w: s.vid.w, h: s.vid.h, prev: { id: s.vid.prevId, w: s.vid.prev.w, h: s.vid.prev.h, bytes: Math.round(s.vid.prev.data.length * 0.75) } } : (s.vid === undefined && vec ? vec.video : null);
  try { return { mem: M.buildMemory({ id: el._id, title: s.title, text: s.text, photo, audio, model, video, when, tzMin, pos: st.pos || null, luogo: vec ? vec.luogo : undefined }) }; }
  catch (e) { if (e.name === "ErroreValidazione") return { errore: e.message }; throw e; }
}
function modificato(el) {
  if (!el._vec) return haContenuto(el);
  const r = costruisci(el, el._tz, el._st); if (!r.mem) return true;
  return M.descriviModificaRicordo(el._vec, r.mem).length > 0;
}
const conAl = (el, s) => ({ f: haFoto(el, s), a: haAudio(el, s) || el._a.stato === "registra", v: haVideo(el, s), m: haModello(el, s) });
function aggiorna(el) {
  const s = stato(el), vec = el._vec, reg = el._a.stato === "registra", sc = $("input[name=rt]:checked", el).value;
  const cambiaScheda = el._sc !== undefined && el._sc !== sc; el._sc = sc;
  $$("[data-sc]", el).forEach(x => { const mostra = x.dataset.sc === sc; x.hidden = !mostra; if (mostra && cambiaScheda) K.anima(x); });
  const co = conAl(el, s), ha = { 1: !!(s.title || s.text), 2: !!(el._st && el._st.pos), 3: co.f || co.a || co.v || co.m };
  $$("[data-seg]", el).forEach(m => { const k = m.dataset.seg; m.innerHTML = (k === "3" && reg) ? `<span class="rec-dot" role="img" aria-label="in registrazione"></span>` : ha[k] ? ic("spunta", "g") : ""; });
  for (const [k] of ALLEGATI) { const on = !!(el._al && el._al[k]) || co[k], blk = $(`[data-al="${k}"]`, el), ch = $(`[data-az="al-${k}"]`, el); if (blk) blk.hidden = !on; if (ch) { ch.classList.toggle("on", on); ch.setAttribute("aria-pressed", String(on)); } }
  const r = costruisci(el, el._tz, el._st), cambiato = !vec || (r.mem && M.descriviModificaRicordo(vec, r.mem).length > 0);
  let ok = true, msg = "";
  if (reg) { ok = false; msg = "Ferma la registrazione per poter salvare."; }
  else if (el._vpend) { ok = false; msg = "Sto preparando il video…"; }
  else if (el._mpend) { ok = false; msg = "Sto preparando il modello 3D…"; }
  else if (!r.mem) { ok = false; msg = r.errore; }
  else if (!cambiato) { ok = false; msg = "Nessuna modifica ancora."; }
  const ult = sc === "3"; $("[data-hint]", el).textContent = ult ? msg : "";
  const h2 = $("[data-hint2]", el); if (h2) h2.innerHTML = reg ? `<p class="esito nt"><span>Puoi cambiare scheda: la registrazione continua. Fermala per poter salvare.</span></p>` : "";
  const b = $("[data-p]", el); b.dataset.az = ult ? "salva" : "avanti-r"; b.textContent = ult ? (vec ? "Salva modifiche" : "Salva ricordo") : "Avanti"; b.disabled = ult ? !ok : false;
  $("[data-az=indietro-r]", el).hidden = sc === "1";
}
async function salva(el) {
  const btn = $("[data-az=salva]", el); btn.disabled = true;
  try {
    const st = el._st, vec = el._vec, r = costruisci(el, el._tz, st); if (!r.mem) { aggiorna(el); return; }
    if (!vec && !st.pos) await Promise.race([st.p, sleep(2500)]);
    const mem = r.mem; mem.pos = st.pos || null;
    const s = stato(el), me = chi() || M.IDS[0]; let audioObj;
    if (s.audio) audioObj = { id: s.audio.id, data: await s.audio.blob.arrayBuffer(), mime: s.audio.mime, dur: s.audio.dur };
    const modObj = s.mod ? { id: s.mod.id, buf: s.mod.buf, tipo: s.mod.tipo, nome: s.mod.nome, prev: { id: s.mod.prevId, data: s.mod.prev.data, w: s.mod.prev.w, h: s.mod.prev.h } } : (s.mod === null && vec && vec.model ? null : undefined);
    const vidObj = s.vid ? { id: s.vid.id, buf: s.vid.buf, mime: s.vid.mime, dur: s.vid.dur, w: s.vid.w, h: s.vid.h, prev: { id: s.vid.prevId, data: s.vid.prev.data, thumb: s.vid.prev.thumb, w: s.vid.prev.w, h: s.vid.prev.h } } : (s.vid === null && vec && vec.video ? null : undefined);
    if (!vec) {
      const nomiEl = { titolo: "Titolo", testo: "Testo", foto: "Foto", audio: `Audio ${M.fmtDurata(mem.audio && mem.audio.dur)}`, modello: "Modello 3D", video: `Video ${M.fmtDurata(mem.video && mem.video.dur)}` };
      await D.salva(mem, "crea", me, `Nuovo ricordo «${M.anteprimaRicordo(mem)}»`, [`Contiene: ${M.elementiRicordo(mem).map(x => nomiEl[x]).join(", ")}`], undefined, s.foto || undefined, audioObj, modObj, vidObj);
      pulisci(el); toast("Ricordo salvato."); chiudiTutte();
    } else {
      const dett = M.descriviModificaRicordo(vec, mem);
      if (!dett.length) { toast("Nessuna modifica da salvare."); pulisci(el); chiudi(el); return; }
      await D.salva(mem, "modifica", me, `Modificato «${M.anteprimaRicordo(mem)}»`, dett, undefined, s.foto, audioObj, modObj, vidObj);
      pulisci(el); toast("Modifiche salvate."); chiudiTutte(); apriDettaglio(vec.id);
    }
  } catch (e) { console.log(e); toast("Non riesco a salvare: " + (e.message || e), true); btn.disabled = false; }
}
function paginaRicordo(vec) {
  const id = vec ? vec.id : D.uuid(), tzMin = vec ? vec.tzMin : tz(), ms = vec ? vec.when : Date.now();
  const prima = "1";
  const tabs = SCHEDE.map(([k, l]) => `<input class="sr" type="radio" name="rt" id="rt-${k}" value="${k}"${k === prima ? " checked" : ""}><label for="rt-${k}"><span>${l}</span><em data-seg="${k}"></em></label>`).join("");
  const html = `<div class="pg-head">${topBar(vec ? "Modifica ricordo" : "Nuovo ricordo")}<div class="tabs tabs-r" role="tablist" aria-label="I tre passi del ricordo">${tabs}</div></div>
  <div class="forma tabf">
    <section class="blocco" data-sc="1"><div class="campi">
      <p class="nota nota-m">Passo 1 di 3 · Titolo e commento. Puoi lasciarli vuoti se allegherai qualcosa.</p>
      
      <label class="campo"><span>Titolo</span><input data-f="titolo" type="text" maxlength="${M.MAX_TITOLO}" autocomplete="off" placeholder=" " value="${vec ? esc(vec.title) : ""}"></label>
      <label class="campo"><span>Testo</span><textarea data-f="testo" rows="5" maxlength="${M.MAX_TESTO}" placeholder=" ">${vec ? esc(vec.text) : ""}</textarea></label></div></section>
    <div data-sc="2" hidden>${bloccoQuando("", tzMin, ms)}</div>
    <section class="blocco" data-sc="3" hidden><div class="campi">
      <p class="nota nota-m">Passo 3 di 3 · Allega quello che vuoi: foto, audio, video, modello 3D. Anche niente. Per ogni tipo c’è un solo allegato.</p>
      <div class="al-ch" role="group" aria-label="Allegati">${ALLEGATI.map(([k, l, i]) => `<button type="button" class="btn s al-c" data-az="al-${k}" aria-pressed="false">${ic(i)}${l}</button>`).join("")}</div>
      <div class="al-b" data-al="f" hidden><h2 class="sez al-t">Foto</h2><div class="campi">
      <div class="foto-box" data-fbox></div>
      <div class="foto-az" data-fscelte><label class="btn s" for="mf-cam">${ic("camera")}Scatta</label><input class="sr" type="file" id="mf-cam" accept="image/*" capture="environment" data-fin>
        <label class="btn s" for="mf-gal">${ic("immagine")}Dal rullino</label><input class="sr" type="file" id="mf-gal" accept="image/*" data-fin></div>
      <div class="foto-az" data-fcambia hidden><label class="btn s" for="mf-gal">Cambia foto</label><button type="button" class="btn t" data-az="foto-togli">Togli foto</button></div>
      <p class="nota nota-m">Una foto per ricordo, ridotta a 2000 px: pesa circa 200-500 KB.</p><div data-fmsg></div></div></div>
      <div class="al-b" data-al="a" hidden><h2 class="sez al-t">Audio</h2><div class="campi"><div class="reg-box" data-reg></div><div data-amsg></div><div data-hint2></div></div></div>
      <div class="al-b" data-al="v" hidden><h2 class="sez al-t">Video</h2><div class="campi">
      <div class="foto-box" data-vbox></div>
      <div class="foto-az" data-vscelte><label class="btn s" for="vv-file">${ic("video")}Scegli un video dal rullino</label></div>
      <div class="foto-az" data-vcambia hidden><label class="btn s" for="vv-file">Cambia video</label><button type="button" class="btn t" data-az="vid-togli">Togli video</button></div>
      <input class="sr" type="file" id="vv-file" accept="video/*" data-vin>
      <p class="nota nota-m">Un video per ricordo, al massimo 2 minuti. Il telefono lo riduce prima di salvarlo (circa ${VID.mb(VID.stimaBytes(60, VID.QUALITA.leggera))} per ogni minuto in qualità Leggera). Va anche sugli altri telefoni con la sincronizzazione.</p><div data-vmsg></div></div></div>
      <div class="al-b" data-al="m" hidden><h2 class="sez al-t">Modello 3D</h2><div class="campi">
      <div class="foto-box" data-mbox></div>
      <div class="foto-az" data-mscelte><label class="btn s" for="mm-file">${ic("cubo")}Scegli il modello</label></div>
      <div class="foto-az" data-mcambia hidden><label class="btn s" for="mm-file">Cambia modello</label><button type="button" class="btn t" data-az="mod-togli">Togli modello</button></div>
      <input class="sr" type="file" id="mm-file" multiple data-min>
      <p class="nota nota-m">Un modello per ricordo: un file GLB o PLY, uno ZIP, oppure un OBJ scelto insieme al suo .mtl e alle immagini. Al massimo 40 MB (meglio sotto 15). Il modello va anche sugli altri telefoni con la sincronizzazione.</p><div data-mmsg></div></div></div>
    </div></section>
  </div>
  <div class="barra-btn"><p class="nota hint-b" data-hint role="status"></p><div class="rr-b"><button type="button" class="btn t" data-az="indietro-r" hidden>Indietro</button><button type="button" class="btn" data-p data-az="avanti-r">Avanti</button></div></div>`;
  const st = { pos: vec ? vec.pos : null, p: Promise.resolve(null) };
  apri(html, el => {
    el._id = id; el._vec = vec || null; el._tz = tzMin; el._st = st; el._foto = vec ? undefined : null; el._mod = vec ? undefined : null; el._mpend = false; el._vid = vec ? undefined : null; el._vpend = false; el._vctl = { fermo: false }; el._vq = "leggera"; el._a = { stato: "vuoto" }; el._rec = null; el._al = {};
    if (vec && vec.audio) {
      el._a = { stato: "esistente", dur: vec.audio.dur, bytes: vec.audio.bytes };
      D.audio(vec.audio.id).then(rec => { if (!el.isConnected) return; if (rec) el._a.src = indirizzoAudio(el, rec); else el._a.manca = true; disegnaAudio(el); }).catch(() => { el._a.manca = true; disegnaAudio(el); });
    }
    el.addEventListener("click", e => {          // chiudere con qualcosa di non salvato: si chiede conferma (in fase di cattura, prima della chiusura vera)
      if (!e.target.closest("[data-az=indietro]")) return;
      if (modificato(el) && !window.confirm(vec ? "Chiudere senza salvare le modifiche?" : "Chiudere senza salvare il ricordo?")) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      pulisci(el);
    }, true);
    gestisciPos(el, !vec, st); disegnaFoto(el); disegnaAudio(el); disegnaModello(el); disegnaVideo(el); aggiorna(el);
    el.addEventListener("input", () => aggiorna(el));
    el.addEventListener("change", async e => {
      const t = e.target;
      if (t.matches("[data-fin]")) { const f = t.files && t.files[0]; t.value = ""; await sceltaFoto(el, f); }
      else if (t.matches("[data-vin]")) { const f = t.files && t.files[0]; t.value = ""; await sceltaVideo(el, f); }
      else if (t.matches("[data-vq]")) { el._vq = t.value; mostraSceltaVideo(el); }
      else if (t.matches("[data-min]")) { const l = t.files ? Array.from(t.files) : []; t.value = ""; await sceltaModello(el, l); }
      else { if (t.name === "rt") el.scrollTop = 0; aggiorna(el); }
    });
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b || clickComune(el, b)) return;
      const az = b.dataset.az;
      if (az === "avanti-r" || az === "indietro-r") { const n = +$("input[name=rt]:checked", el).value + (az === "avanti-r" ? 1 : -1), r = $("#rt-" + n, el); if (r) { r.checked = true; el.scrollTop = 0; aggiorna(el); } }
      else if (az.startsWith("al-")) { const k = az.slice(3); if (conAl(el, stato(el))[k]) { toast("Prima togli l’allegato, poi puoi nasconderlo."); return; } el._al[k] = !el._al[k]; aggiorna(el); }
      else if (az === "salva") await salva(el);
      else if (az === "mod-togli") { el._mn = (el._mn || 0) + 1; el._mpend = false; el._mod = null; $("[data-mmsg]", el).innerHTML = ""; disegnaModello(el); aggiorna(el); }
      else if (az === "vid-usa") await usaVideo(el, b.dataset.modo);
      else if (az === "vid-ferma") { if (el._vctl) el._vctl.fermo = true; }
      else if (az === "vid-togli") { el._vn = (el._vn || 0) + 1; if (el._vctl) el._vctl.fermo = true; el._vpend = false; el._vid = null; el._vsel = null; $("[data-vmsg]", el).innerHTML = ""; disegnaVideo(el); aggiorna(el); }
      else if (az === "foto-togli") { el._foto = null; $("[data-fmsg]", el).innerHTML = ""; disegnaFoto(el); aggiorna(el); }
      else if (az === "reg-avvia") await avviaReg(el);
      else if (az === "reg-ferma") ferma(el);
      else if (az === "audio-togli") { rilasciaAudio(el); msgA(el, ""); disegnaAudio(el); aggiorna(el); }
    });
  });
}

window.DiarioUI = { mount, apriRicordo: apriDettaglio, _s: { cfg, S, render, paginaRicordo, apriDettaglio } };
})();
