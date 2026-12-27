
/* diario.js · schermate del Diario: elenco, nuovo ricordo (a schede), dettaglio e modifica.
   Un ricordo ha titolo, testo, foto, audio (uno solo o tutti insieme) e sempre data, ora, fuso e posizione.
   Se il GPS non risponde si salva lo stesso e la posizione si aggiunge dopo. L'audio gia' registrato non si cambia: si puo' solo aggiungere a un ricordo che non ne ha. */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { luogoTxt, luogoSpan, conta, PAL, colDi, stileCol, $, $$, esc, ic, apri, chiudi, chiudiTutte, topBar, toast, posizione, chi, datoRiga, sleep, tz, bloccoQuando, statoPos, gestisciPos, clickComune, apriFotoGrande, caricaMiniature, cronologiaHtml, posHtml, quandoTxt } = K;
const nome = M.nome;
const LUOGHI = () => Object.values(window.GUIDA || {}).flatMap(g => g.luoghi);
const fmtDist = x => x < 15 ? "qui" : x < 1000 ? Math.round(x / 10) * 10 + " m" : x < 100000 ? (x / 1000).toFixed(1).replace(".", ",") + " km" : Math.round(x / 10000) * 10 + " km";
const cfg = { maxReg: 600, bitrate: 64000, maxBytes: 12 * 1024 * 1024 };   // 10 minuti al massimo, circa 0,5 MB al minuto
const MIMES = ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"];
function mimeScelto() { try { return (window.MediaRecorder && MediaRecorder.isTypeSupported) ? (MIMES.find(m => MediaRecorder.isTypeSupported(m)) || "") : ""; } catch { return ""; } }
const kb = n => Math.max(1, Math.round(n / 1024));
const S = { eliminati: false, sel: null, feed: true }, ULT = {};
try { S.feed = localStorage.getItem("diario-vista2") !== "lista"; } catch {}   // il feed e' la pagina principale; la scelta si ricorda su questo telefono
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
const nDi = (al, k) => al.filter(x => x.k === k);
const nComm = r => { const n = M.commentiDi(r).length; return n && (n === 1 ? "1 commento" : `${n} commenti`); };
const chipsDi = r => { const al = M.allegatiDi(r), ff = nDi(al, "foto"), f = ff.filter(x => !x.sfera), sf = ff.filter(x => x.sfera), a = nDi(al, "audio"), mo = nDi(al, "modello"), vi = nDi(al, "video");
  return [f.length && (f.length > 1 ? `${f.length} foto` : "Foto"), sf.length && (sf.length > 1 ? `${sf.length} × 360°` : "360°"), a.length && (a.length > 1 ? `${a.length} audio` : `Audio ${M.fmtDurata(a[0].dur)}`), mo.length && (mo.length > 1 ? `${mo.length} × 3D` : "3D"), vi.length && (vi.length > 1 ? `${vi.length} video` : `Video ${M.fmtDurata(vi[0].dur)}`), nComm(r)].filter(Boolean); };
/* colore = zona di riferimento (tappa del Piano); grigio se fuori zona o senza posizione */
const GRIGIO = ["#6B675F", "#E6E1D5"], ZCOL = { delhi: PAL[6], jaisalmer: PAL[0], jodhpur: PAL[1], jaipur: PAL[2], varanasi: PAL[3] };
const colZona = pos => { const z = pos && pos.lat != null ? M.zonaDi(pos) : null; return (z && ZCOL[z]) || GRIGIO; };
/* v179: il commento si legge gia' nell'elenco, fino a 140 caratteri; il resto si apre toccando il ricordo */
const MAX_ESTRATTO = 140;
const estratto = t => { const a = Array.from(String(t || "").trim().replace(/\n\s*\n+/g, "\n")); return a.length > MAX_ESTRATTO ? a.slice(0, MAX_ESTRATTO).join("").trimEnd() + "…" : a.join(""); };
function riga(r) {
  const col = colZona(r.pos);
  if (r.citazione) {   // v182: la card di una citazione e' il testo stesso, in corsivo, con l'autore
    const nc = nComm(r), piede = `${nc ? `<span class="chip">${esc(nc)}</span>` : ""}${r.deleted ? `<span class="stato r-allerta">${ic("avviso", "g")}Eliminato</span>` : ""}`;
    return `<div class="riga cit${r.deleted ? " elim" : ""}" style="${stileCol(col)}" role="button" tabindex="0" data-id="${esc(r.id)}"><p class="cit-q">${esc(r.text)}</p>${r.autore ? `<p class="aut">— ${esc(r.autore)}</p>` : ""}${piede ? `<div class="cit-p">${piede}</div>` : ""}</div>`;
  }
  const sub = `${esc(M.fmtOra(r.when, r.tzMin))} · ${esc(nome(r.createdBy))} · ${luogoSpan(r.pos)}`;
  const al = M.allegatiDi(r), f1 = al.find(x => x.k === "foto"), m1 = al.find(x => x.k === "modello"), v1 = al.find(x => x.k === "video"), a1 = al.find(x => x.k === "audio");
  const lead = f1 ? `<span class="mini"><img data-foto="${esc(f1.id)}" data-mini alt=""></span>`
    : m1 && m1.prev ? `<span class="mini"><img data-foto="${esc(m1.prev.id)}" data-mini alt=""><span class="ic-ov">${ic("cubo", "g")}</span></span>`      // il modello 3D, senza foto, mostra la sua anteprima nello stesso spazio
    : v1 && v1.prev ? `<span class="mini"><img data-foto="${esc(v1.prev.id)}" data-mini alt=""><span class="ic-ov">${ic("video", "g")}</span></span>`      // il video, senza foto, mostra il suo fotogramma nello stesso spazio
    : `<span class="ic">${ic(a1 && !r.text && !r.title ? "messaggio" : "libro")}</span>`;
  const el = r.deleted ? `<span class="stato r-allerta">${ic("avviso", "g")}Eliminato</span>` : "";
  const txt = estratto(r.text);
  return `<div class="riga${r.deleted ? " elim" : ""}${txt ? " con-t" : ""}" style="${stileCol(col)}" role="button" tabindex="0" data-id="${esc(r.id)}">${lead}<div class="m">${r.title || !txt ? `<b>${esc(M.anteprimaRicordo(r))}</b>` : ""}<span class="sec">${sub}</span></div><div class="dx">${chipsDi(r).map(c => `<span class="chip">${esc(c)}</span>`).join("")}${el}</div>${ic("avanti", "chev")}${txt ? `<p class="estr">${esc(txt)}</p>` : ""}</div>`;
}
/* ================= MAPPA: vista doppia, pin sulla mappa del Piano e lista sotto ================= */
/* La mappa e' in mappa-diario.js (mappa vera). Ogni ricordo con posizione e' un pin del colore della sua zona. Toccare un pin evidenzia la scheda e la porta in vista; toccarlo ancora apre il ricordo. */
let INFO = { senza: 0, nPin: 0, per: new Map(), punti: [] };
const rigaNumero = n => `<div class="dmap-r${n ? "" : " vuota"}"><div class="dmap-num"><b>${n}</b><small>${n === 1 ? "ricordo" : "ricordi"}</small></div><p class="dmap-info" data-dinfo role="status"></p></div>`;
function mappaHtml(attivi, n) {
  INFO = { senza: 0, nPin: 0, per: new Map(), punti: [] };
  if (!attivi.length) return `<section class="dmap-w">${rigaNumero(n)}</section>`;
  for (const r of attivi) {
    if (r.citazione) continue;                                    // una citazione non ha un posto: non conta tra i «senza posizione»
    if (!r.pos || r.pos.lat == null || r.pos.lon == null) { INFO.senza++; continue; }
    const titolo = M.anteprimaRicordo(r);
    INFO.per.set(r.id, { titolo, pos: r.pos });
    INFO.punti.push({ id: r.id, lat: r.pos.lat, lon: r.pos.lon, when: r.when, nome: titolo + ", " + luogoTxt(r.pos), stile: stileCol(colZona(r.pos)) });
  }
  INFO.nPin = INFO.punti.length; INFO.punti.sort((a, b) => a.when - b.when);
  const leg = M.ZONE.map(([k, nm]) => `<span style="${stileCol(ZCOL[k])}"><i></i>${esc(nm)}</span>`).join("") + `<span style="${stileCol(GRIGIO)}"><i></i>Fuori zona</span>`;
  return `<section class="dmap-w"><div class="mappa dmap"><div class="md" data-mappa aria-label="Mappa dei ricordi"><div class="md-tl"></div><div class="md-pins"></div><a class="md-attr" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a><div class="md-zc" role="group" aria-label="Zoom della mappa"><button type="button" data-md="piu" aria-label="Ingrandisci">${ic("piu")}</button><button type="button" data-md="meno" aria-label="Riduci">${ic("meno")}</button><button type="button" data-md="tutto" aria-label="Tutti i ricordi">${ic("inquadra")}</button></div></div></div><div class="dmap-leg" aria-label="Colori delle zone">${leg}</div>${rigaNumero(n)}</section>`;
}
function testoInfo() {
  const extra = [INFO.senza && `${INFO.senza} senza posizione`, window.MappaDiario && MappaDiario.fuori(INFO.punti) && `${MappaDiario.fuori(INFO.punti)} fuori mappa`].filter(Boolean).join(" · "), p = S.sel && INFO.per.get(S.sel);
  if (p) return `«${p.titolo}» · ${luogoTxt(p.pos)} · tocca di nuovo per aprirlo`;
  if (!INFO.nPin) return extra ? "Non ancora sulla mappa: " + extra : "Nessun ricordo sulla mappa";
  return "Tocca un pin per trovare il ricordo" + (extra ? " · " + extra : "");
}
function misuraTop() { if (!root) return; const t = $(".top", root); if (t && t.offsetHeight) root.style.setProperty("--topH", t.offsetHeight + "px"); }
function applicaSel(scorri) {
  if (!root) return;
  if (S.sel && !INFO.per.has(S.sel)) S.sel = null;
  if (window.MappaDiario) MappaDiario.seleziona(S.sel);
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
/* nel feed il «+» si fa da parte mentre scorri in giu', per non coprire i testi, e torna appena risali */
let yPrima = 0;
window.addEventListener("scroll", () => { const y = window.scrollY; if (root && Math.abs(y - yPrima) > 6) { root.classList.toggle("giu", y > yPrima && y > 40); yPrima = y; } }, { passive: true });
document.addEventListener("luoghi", () => { if (root && S.sel) { const inf = $("[data-dinfo]", root); if (inf) inf.textContent = testoInfo(); } });   // il nome del posto e' arrivato: aggiorna la riga sotto la mappa

function render() {
  if (!root || !D.pronto) return;
  try {
    const tutti = D.ricordi(), attivi = tutti.filter(x => !x.deleted), nDel = tutti.length - attivi.length, rs = S.eliminati ? tutti : attivi;
    const osp = ospite(), gruppi = M.raggruppaPerGiorno(rs), n = attivi.length, nGiorni = M.raggruppaPerGiorno(attivi).length;
    let corpo = "";
    if (!rs.length) corpo = `<div class="vuoto"><p>Nessun ricordo ancora. Scrivi, registra o scatta il primo.</p></div>`;
    else for (const g of gruppi) corpo += `<h2 class="gh"><span>${esc(M.fmtGiorno(g.key))}</span><span class="sec">${g.items.length} ${g.items.length === 1 ? "ricordo" : "ricordi"}</span></h2><div class="lista">${g.items.map(r => riga(r)).join("")}</div>`;
    const feed = (osp || S.feed) && !!window.DiarioFeed, scelta = window.DiarioFeed && !osp ? (feed
      ? `<button type="button" class="dv fd-sw" data-az="vista" data-v="lista" aria-label="Passa a elenco e mappa">Mappa</button>`   // nel feed: solo l'interruttore, in vetro scuro come i tasti sulle foto
      : `<button type="button" class="dv" data-az="vista" data-v="feed" aria-label="Passa al feed">${ic("immagine")}Feed</button>`) : `<span class="vc"></span>`;
    const firma = feed ? JSON.stringify([S.eliminati, osp, rs.map(r => [r.id, r.version, r.updatedAt, M.commentiDi(r).length])]) : "";
    if (feed && firma === ULT.firma && $(".fd", root) && !$(".fd .manca", root)) return;   // niente di nuovo: non si ridisegna, cosi' il video che stai guardando va avanti
    ULT.firma = firma;
    if (window.DiarioFeed) DiarioFeed.smonta();
    root.classList.toggle("nel-feed", feed);
    if (feed) corpo = rs.length ? DiarioFeed.html([...gruppi].sort((a, b) => b.key.localeCompare(a.key)).map(g => ({ key: g.key, items: [...g.items].sort((a, b) => b.when - a.when) })), colZona, osp ? null : nomeLuogo, { scrive: !osp }) : corpo;
    const mappa = feed ? "" : mappaHtml(attivi, n);
    root.innerHTML = `<div class="top"><span class="marchio"><span>Diario</span></span>${scelta}</div>
      ${osp ? `<p class="fd-avviso">I viaggiatori vedono cosa guardi nel diario.</p>` : ""}${mappa}${corpo}${nDel ? `<button type="button" class="btn t piu-b" data-az="eliminati">${S.eliminati ? "Nascondi" : "Mostra"} i ricordi eliminati (${nDel})</button>` : ""}
      <div class="barra-btn"><button type="button" class="btn" data-az="nuovo-ricordo" aria-label="Nuovo ricordo">${ic("piu")}<span>Nuovo ricordo</span></button></div>`;
    caricaMiniature(root); misuraTop(); applicaSel(false);
    const fd = $(".fd", root); if (fd) DiarioFeed.monta(fd, osp ? null : apriDettaglio, apriMenu);
    const md = $("[data-mappa]", root); if (md && window.MappaDiario) MappaDiario.monta(md, INFO.punti);
    if (feed) return;
    const nEl = $(".dmap-num b", root), prec = ULT.n; ULT.n = n;
    if (!root.hidden) conta(nEl, prec === undefined ? n : prec, n, String, 900, "diario");
  } catch (e) { console.log("errore diario", e); }
}
function mount(el) {
  root = el; root.classList.add("sp");
  root.addEventListener("click", e => {
    const pin = e.target.closest("[data-pin]");
    if (pin && root.contains(pin)) { const id = pin.dataset.pin; if (S.sel === id) { apriDettaglio(id); return; } S.sel = id; applicaSel(true); return; }
    if (e.target.closest("[data-mappa]") && S.sel) { S.sel = null; applicaSel(false); return; }
    const row = e.target.closest("[data-id]"); if (row && root.contains(row)) { apriDettaglio(row.dataset.id); return; }
    const b = e.target.closest("[data-az]"); if (!b || !root.contains(b)) return;
    if (b.dataset.az === "nuovo-ricordo") { if (window.Sync && Sync.ospite && Sync.ospite()) return; paginaRicordo(null); }
    else if (b.dataset.az === "vista") { S.feed = b.dataset.v === "feed"; S.sel = null; if (window.DiarioFeed) DiarioFeed.ricomincia(); try { localStorage.setItem("diario-vista2", b.dataset.v); } catch {} render(); window.scrollTo(0, 0); }
    else if (b.dataset.az === "eliminati") { S.eliminati = !S.eliminati; render(); }
  });
  root.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-id]")) { e.preventDefault(); apriDettaglio(e.target.dataset.id); } });
  D.onChange(render); D.init().then(render);
}

/* ================= DETTAGLIO ================= */
async function caricaAudio(el, x) {
  const box = $(`[data-aud="${x.id}"]`, el); let rec = null;
  try { rec = await D.audio(x.id); } catch {}
  if (!el.isConnected || !box) return;
  if (!rec) { box.innerHTML = `<p class="nota">Audio non presente su questo telefono.</p>`; return; }
  box.innerHTML = `<audio controls preload="metadata" src="${esc(indirizzoAudio(el, rec))}"></audio>${datoRiga("Durata", `${M.fmtDurata(x.dur)} · ${kb(x.bytes)} KB`)}`;
}
/* modello 3D di un ricordo: i due pulsanti stanno solo nella scheda del ricordo (non nell'elenco) */
const MIME_MOD = { glb: "model/gltf-binary", ply: "application/octet-stream", spz: "application/octet-stream", zip: "application/zip" };
const pesoMB = b => (b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace(".", ",") + " MB";
const nomeFileMod = m => (String(m.nome || "modello").replace(/[\\/:*?"<>|]+/g, " ").trim() || "modello") + "." + m.tipo;
async function caricaModello(el, x) {
  const box = $(`[data-mod="${x.id}"]`, el); let rec = null;
  try { rec = await D.modello(x.id); } catch {}
  if (!el.isConnected || !box) return;
  el._modRecs = el._modRecs || {};
  if (!rec) { box.innerHTML = `<p class="nota">Il modello 3D non è ancora arrivato su questo telefono (${pesoMB(x.bytes)}). Servono la rete e la sincronizzazione.</p>`; return; }
  el._modRecs[x.id] = rec; if (el._modRec === undefined || el._modPrimo === x.id) { el._modRec = rec; el._modPrimo = x.id; }      // l'anteprima che si gira e' solo quella del primo modello (due viste 3D insieme pesano troppo)
  box.innerHTML = `<div class="foto-az"><button type="button" class="btn" data-az="mod-apri" data-id="${esc(x.id)}">${ic("cubo")}Apri il modello</button><button type="button" class="btn s" data-az="mod-scarica" data-id="${esc(x.id)}">${ic("scarica")}Scarica</button></div>${datoRiga("File", `${esc(rec.nome)}.${esc(rec.tipo)} · ${pesoMB(rec.bytes)}`)}`;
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
const nomeLuogo = r => { const L = LUOGHI(), id = r.luogo !== "none" && M.luogoDiRicordo(r, L), l = id && L.find(x => x.id === id); return l ? l.nome : null; };
const luogoGuidaRiga = v => {
  const L = LUOGHI(), id = M.luogoDiRicordo(v, L), l = id && L.find(x => x.id === id);
  if (v.luogo === "none") return datoRiga("Luogo", "nessuno (scelto da te)");
  if (l) return datoRiga(v.luogo ? "Luogo" : "Luogo (dal GPS)", esc(l.nome));
  return v.pos || v.deleted ? "" : datoRiga("Luogo", "nessuno: manca la posizione");
};
/* v181: commenti dei tre viaggiatori (l'account ospite li legge soltanto) */
const puoCommentare = v => !v.deleted && !(window.Sync && Sync.ospite && Sync.ospite());
function commentiHtml(v) {
  const l = M.commentiDi(v), me = chi() || M.IDS[0], scrive = puoCommentare(v);
  if (!l.length && !scrive) return "";
  return `<h2>Commenti</h2>` + l.map(c => `<div class="comm"><p class="sec"><b>${esc(nome(c.by))}</b> · ${esc(quandoTxt(c.at, -new Date(c.at).getTimezoneOffset()))}</p><p class="comm-t">${esc(c.text)}</p>${scrive && c.by === me ? `<button type="button" class="btn t" data-az="comm-togli" data-id="${esc(c.id)}">Elimina commento</button>` : ""}</div>`).join("")
    + (scrive ? `<div class="campi"><label class="campo"><span>Il tuo commento</span><textarea data-comm-t rows="2" maxlength="${M.MAX_COMMENTO}" placeholder=" "></textarea></label></div><button type="button" class="btn s piu-b" data-az="comm-invia">Commenta</button>` : "");
}
async function cambiaCommenti(el, id, cambio, detto) {
  const v = D.ricordi().find(x => x.id === id); if (!v) return;
  const nuovo = Object.assign({}, v, { commenti: cambio(v.commenti || []) });
  await D.salva(nuovo, "modifica", chi() || M.IDS[0], `${detto} su «${M.anteprimaRicordo(v)}»`, [detto]);
  const box = $("[data-comm]", el); if (box) box.innerHTML = commentiHtml(D.ricordi().find(x => x.id === id));
  toast(detto + ".");
}
async function azioneCommento(el, id, bc) {
  if (bc.disabled) return; bc.disabled = true;
  try {
    if (bc.dataset.az === "comm-invia") {
      const text = $("[data-comm-t]", el).value.trim(); if (!text) { toast("Scrivi prima il commento.", true); bc.disabled = false; return; }
      await cambiaCommenti(el, id, l => l.concat([{ id: D.uuid(), by: chi() || M.IDS[0], at: Date.now(), text }]), "Commento aggiunto");
    } else if (window.confirm("Eliminare questo commento?")) await cambiaCommenti(el, id, l => l.map(c => c.id === bc.dataset.id ? { id: c.id, by: c.by, at: c.at, text: "", del: true } : c), "Commento eliminato");
    else bc.disabled = false;
  } catch (err) { toast(err.message || "Non riesco a salvare il commento.", true); bc.disabled = false; }
}
/* v193 · finestrelle in sovraimpressione: le azioni di un ricordo (tre puntini) e i commenti, senza aprire il dettaglio */
const ospite = () => !!(window.Sync && Sync.ospite && Sync.ospite());
function foglio(classe, dentro) {
  $$(".sov").forEach(x => x.remove());
  const f = document.createElement("div"); f.className = "sov " + classe;
  f.innerHTML = `<div class="sov-c" role="dialog" aria-modal="true">${dentro}</div>`;
  const via = () => { f.remove(); if (!document.querySelector(".sov")) document.body.classList.remove("con-foglio"); };
  f.addEventListener("click", e => { if (e.target === f || e.target.closest("[data-fg=chiudi]")) via(); });
  document.body.appendChild(f); document.body.classList.add("con-foglio"); f.via = via; return f;
}
function apriCommenti(id) {
  const v = D.ricordi().find(x => x.id === id); if (!v) return;
  const f = foglio("sov-comm", `<button type="button" class="sov-x" data-fg="chiudi" aria-label="Chiudi">${ic("chiudi")}</button><div data-comm>${commentiHtml(v)}</div>`);
  f.addEventListener("click", async e => { const bc = e.target.closest("[data-az^=comm-]"); if (bc) await azioneCommento(f, id, bc); });
}
const perNome = righe => { const m = new Map(); righe.forEach(r => { const k = String(r.nome).trim().toLowerCase(); if (!m.has(k)) m.set(k, r); }); return [...m.values()]; };   // una riga per persona (la piu' recente)
async function apriViste(id) {
  const f = foglio("sov-comm", `<button type="button" class="sov-x" data-fg="chiudi" aria-label="Chiudi">${ic("chiudi")}</button><h2>Chi l’ha visto</h2><div data-viste><p class="nota nota-m">Carico…</p></div>`);
  const box = f.querySelector("[data-viste]");
  try {
    const r = perNome(await Sync.viste(id));
    box.innerHTML = r.length ? r.map(x => `<p class="vis-r"><span>${esc(x.nome)}</span><span>${esc(new Date(x.at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</span></p>`).join("") : `<p class="nota nota-m">Ancora nessun ospite.</p>`;
  } catch (e) { console.log("viste", e); box.innerHTML = `<p class="nota nota-m">Non disponibile: serve la rete e la tabella degli accessi su Supabase.</p>`; }
}
async function apriMenu(id, i) {
  const v = D.ricordi().find(x => x.id === id); if (!v) return;
  const med = M.allegatiDi(v).filter(x => x.k === "foto" || x.k === "video" || x.k === "modello"), x = med[i] || med[0];
  const foto = med.filter(y => y.k === "foto" && !y.sfera).map(y => y.id), tutte = med.filter(y => y.k === "foto").map(y => y.id), az = [], fa = {};
  const voce = (k, icona, testo, f) => { az.push(`<button type="button" class="sov-v" data-v="${k}">${ic(icona)}<span>${testo}</span></button>`); fa[k] = f; };
  const pronti = {}, salva = !ospite();                       // lo spettatore guarda e basta: niente download
  if (x && x.k === "foto" && !x.sfera) voce("intero", "immagine", "Guarda a schermo intero", () => apriGalleria(v, foto, x.id));
  if (x && x.k === "foto" && x.sfera) voce("sfera", "giro", "Esplora la foto a 360°", () => apriSfera(x.id, titoloRicordo(v)));
  if (x && x.k === "video") voce("intero", "video", "Guarda a schermo intero", () => {
    const vid = root && root.querySelector(`[data-post="${CSS.escape(id)}"] [data-video="${CSS.escape(x.id)}"] video`);
    const entra = vid && (vid.requestFullscreen || vid.webkitEnterFullscreen);
    if (!entra) { toast("Il video non è ancora pronto: riprova tra un momento.", true); return; }
    vid.muted = false; entra.call(vid); vid.play().catch(() => {});
  });
  if (x && x.k === "modello" && window.Visore3DUI) voce("modello", "cubo", "Esplora il modello 3D", () => { if (pronti.modello) Visore3DUI.apriModello(pronti.modello); else toast("Il modello non è ancora su questo telefono.", true); });
  const scar = med.filter(y => y.k !== "modello"), nFoto = scar.filter(y => y.k === "foto").length;      // tutto il carosello: foto e video insieme, qualunque sia quello in vista
  if (salva && scar.length > 1) voce("tutte", "scarica", nFoto === scar.length ? `Salva tutte le ${scar.length} foto` : `Salva tutti i ${scar.length} file`, () => salvaTutto(pronti.tutti, scar.length));
  if (salva && x && x.k === "foto") voce("salva", "scarica", "Salva questa foto", () => salvaFoto(pronti.foto && pronti.foto.has(x.id) ? [pronti.foto.get(x.id)] : []));
  if (salva && x && x.k === "video") voce("salva", "scarica", "Salva il video", () => { if (pronti.video) scaricaVideo(pronti.video); else toast("Il video non è ancora su questo telefono.", true); });
  const nc = M.commentiDi(v).length;
  if (puoCommentare(v) || nc) voce("comm", "messaggio", nc ? `Commenti (${nc})` : "Commenta", () => apriCommenti(id));
  const contaViste = !ospite() && window.Sync && Sync.viste && Sync.stato().connesso;
  if (contaViste) voce("viste", "persona", "Chi l’ha visto", () => apriViste(id));
  if (!ospite() && !v.deleted) voce("chiuso", "immagine", v.chiuso ? "Lascia aperto nel feed" : "Chiudi nel feed", async () => {
    const detto = v.chiuso ? "Ricordo riaperto nel feed" : "Ricordo chiuso nel feed";
    try { if (window.DiarioFeed) DiarioFeed.richiudi(id); await D.salva(Object.assign({}, D.ricordi().find(x => x.id === id) || v, { chiuso: !v.chiuso }), "modifica", chi() || M.IDS[0], `${detto}: «${M.anteprimaRicordo(v)}»`, [detto]); toast(detto + "."); }
    catch (err) { toast(err.message || "Non riesco a salvare.", true); }
  });
  if (!az.length) return;
  const f = foglio("sov-menu", az.join("") + `<button type="button" class="sov-v sov-no" data-fg="chiudi">Annulla</button>`);
  f.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; f.via(); fa[b.dataset.v](); });   // senza attese: Safari vuole il tocco diretto per salvare e per lo schermo intero
  if (contaViste) Sync.viste(id).then(r => { const e = f.querySelector('[data-v="viste"] span'); if (e) e.textContent = `Visto da ${perNome(r).length}`; }).catch(e => console.log("viste", e));
  /* i file si preparano ora, cosi' al tocco su «Salva» sono gia' pronti */
  try {
    if (x && x.k === "foto" && salva) { const c = {}; await preparaFoto(c, tutte, v); pronti.foto = c._perId; }
    if (salva && scar.length > 1) pronti.tutti = await preparaTutto(scar, v);
    if (x && x.k === "video" && salva) pronti.video = await D.video(x.id);
    if (x && x.k === "modello") pronti.modello = await D.modello(x.id);
  } catch (e) { console.log(e); }
}
/* v184 · salvare foto e video sul telefono: si apre il foglio di condivisione («Salva immagine»). I file si preparano prima, cosi' il tocco li manda subito (Safari lo pretende). */
async function preparaFoto(el, ids, v) {
  const giorno = M.msToWall(v.when, v.tzMin).slice(0, 10), out = [];
  for (let i = 0; i < ids.length; i++) {
    let r = null; try { r = await D.foto(ids[i]); } catch {}
    if (!r || !r.data) continue;
    const bin = atob(r.data.slice(r.data.indexOf(",") + 1)), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k);
    out.push({ id: ids[i], file: new File([u], `india-${giorno}-${i + 1}.jpg`, { type: "image/jpeg" }) });
  }
  el._file = out.map(x => x.file); el._perId = new Map(out.map(x => [x.id, x.file]));
}
/* tutte le foto e i video di un ricordo, nell'ordine del carosello, come file pronti da salvare */
async function preparaTutto(lista, v) {
  const c = {}; await preparaFoto(c, lista.filter(y => y.k === "foto").map(y => y.id), v);
  const giorno = M.msToWall(v.when, v.tzMin).slice(0, 10), out = [];
  for (let i = 0; i < lista.length; i++) {
    const y = lista[i];
    if (y.k === "foto") { const f = c._perId.get(y.id); if (f) out.push(new File([f], `india-${giorno}-${i + 1}.jpg`, { type: f.type })); continue; }
    let r = null; try { r = await D.video(y.id); } catch {}
    if (r) out.push(new File([r.buf], `india-${giorno}-${i + 1}.${VID ? VID.estensione(r.mime) : "mp4"}`, { type: r.mime || "video/mp4" }));
  }
  return out;
}
function salvaTutto(files, attesi) {
  if (!files) { toast("Sto preparando i file: tocca di nuovo tra un momento.", true); return; }
  if (files.length < attesi) toast(`${attesi - files.length === 1 ? "Un file non è" : attesi - files.length + " file non sono"} ancora su questo telefono: salvo gli altri.`, true);
  return salvaFoto(files);
}
/* Android: il foglio di condivisione non ha «salva in galleria», quindi si scarica il file (la galleria mostra la cartella Download) */
const android = () => /Android/i.test(navigator.userAgent);
async function scaricaInGalleria(files) {
  for (let i = 0; i < files.length; i++) {
    const a = document.createElement("a"), url = URL.createObjectURL(files[i]); a.href = url; a.download = files[i].name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    if (i < files.length - 1) await new Promise(f => setTimeout(f, 900));
  }
  toast(files.length > 1 ? `${files.length} file scaricati nella cartella Download. Se ne trovi uno solo, consenti a Chrome di scaricare più file.` : "Scaricato: lo trovi in galleria, nella cartella Download.");
}
async function salvaFoto(files) {
  if (!files || !files.length) { toast("La foto non è ancora su questo telefono: riprova tra un momento.", true); return; }
  if (android()) return scaricaInGalleria(files);
  if (navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ files }); return; }
    catch (e) { if (e && e.name === "AbortError") return; if (e && e.name === "NotAllowedError") { toast("Tocca di nuovo «Salva».", true); return; } }
  }
  for (const f of files) { const a = document.createElement("a"), url = URL.createObjectURL(f); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
}
/* galleria a tutto schermo: si sfoglia col dito */
function apriGalleria(v, ids, primo) {
  const n = ids.length, html = `<div class="top"><button type="button" class="cerchio" data-az="indietro" aria-label="Chiudi la foto">${ic("chiudi")}</button><span class="marchio"><span data-gg-n></span></span><span class="vc"></span></div>
    <div class="gg" data-gg>${ids.map(id => `<div class="foto-grande"><img data-foto="${esc(id)}" alt="Foto «${esc(titoloRicordo(v))}»"></div>`).join("")}</div><div class="barra-btn"><button type="button" class="btn" data-az="gg-salva">${ic("scarica")}Salva questa foto</button></div>`;
  apri(html, el => {
    el.classList.add("pg-foto"); caricaMiniature(el); preparaFoto(el, ids, v);
    const gg = $("[data-gg]", el), qui = () => Math.max(0, Math.min(n - 1, Math.round(gg.scrollLeft / (gg.clientWidth || 1)))), conta_ = () => { $("[data-gg-n]", el).textContent = n > 1 ? `${qui() + 1} di ${n}` : "Foto"; };
    gg.scrollLeft = Math.max(0, ids.indexOf(primo)) * gg.clientWidth; conta_(); gg.addEventListener("scroll", conta_, { passive: true });
    el.addEventListener("click", e => { if (e.target.closest("[data-az=gg-salva]")) { const f = el._perId && el._perId.get(ids[qui()]); salvaFoto(f ? [f] : []); } });
  });
}
function apriDettaglio(id) {
  const v = D.ricordi().find(x => x.id === id); if (!v) return;
  if (window.DiarioFeed) DiarioFeed.ricomincia();
  chiudiTutte(true);
  let corpo = `<section class="hero"><div class="kk"><span>${v.citazione ? "Dai libri" : "Ricordo"}</span><span>${v.deleted ? "eliminato" : "versione " + v.version}</span></div><h1 class="t-ric">${v.citazione ? "Citazione" : esc(titoloRicordo(v))}</h1></section>`;
  if (v.citazione) corpo += `<p class="testo-r cit-t">${esc(v.text)}</p>${v.autore ? `<p class="aut">— ${esc(v.autore)}</p>` : ""}`;
  else if (v.text) corpo += `<h2>Testo</h2><p class="testo-r">${esc(v.text)}</p>`;
  const al = M.allegatiDi(v), per = k => al.filter(x => x.k === k), tit = (k, n, i) => `<h2>${k}${n > 1 ? ` ${i + 1} di ${n}` : ""}</h2>`;
  const fl = per("foto").filter(x => !x.sfera), sl = per("foto").filter(x => x.sfera);
  sl.forEach((x, i) => { corpo += tit("Foto a 360°", sl.length, i) + `<button type="button" class="sf-prev" data-az="sfera-apri" data-id="${esc(x.id)}" aria-label="Apri la foto a 360°"><img data-foto="${esc(x.id)}" alt="Foto a 360° «${esc(titoloRicordo(v))}»"><span class="sf-badge">360°</span><span class="sf-ent">${ic("giro")}Entra</span></button>`; });
  const tutte = [...sl, ...fl];
  if (fl.length) corpo += `<h2>Foto${fl.length > 1 ? ` <span class="gal-n" data-gal-n>1 di ${fl.length}</span>` : ""}</h2><div class="${fl.length > 1 ? "gal" : "gal-1"}"${fl.length > 1 ? " data-gal" : ""}>${fl.map(x => `<button type="button" class="foto-d" data-az="foto-grande" data-id="${esc(x.id)}" aria-label="Ingrandisci la foto"><img data-foto="${esc(x.id)}" alt="Foto «${esc(titoloRicordo(v))}»"><span class="sec manca-t">Foto non presente su questo telefono.</span></button>`).join("")}</div>`;
  const scar = al.filter(x => x.k === "foto" || x.k === "video"), misti = scar.length > tutte.length;
  if (tutte.length) corpo += `<button type="button" class="btn s piu-b" data-az="foto-salva">${ic("scarica")}${misti ? `Salva tutti i ${scar.length} file` : tutte.length > 1 ? `Salva le ${tutte.length} foto` : "Salva la foto"}</button>`;
  if (!fl.length && !sl.length && !v.deleted && !v.citazione) corpo += `<h2>Foto</h2><label class="btn s piu-b" for="ft-dett">${ic("camera")}Aggiungi una foto</label><input class="sr" type="file" id="ft-dett" accept="image/*" data-fdet>`;
  const au = per("audio"); au.forEach((x, i) => { corpo += tit("Audio", au.length, i) + `<div class="aud" data-aud="${esc(x.id)}"><span class="sec">Carico l’audio…</span></div>`; });
  const mo = per("modello"); mo.forEach((x, i) => { corpo += tit("Modello 3D", mo.length, i) + (i === 0 ? `<div class="mod-live" data-live><img data-foto="${esc(x.prev.id)}" alt="Anteprima del modello 3D"><span class="sec manca-t">Anteprima non presente su questo telefono.</span><span class="ic-ov">${ic("cubo", "g")}</span><p class="mod-st" data-live-st role="status">Carico il modello…</p><p class="mod-hint" data-live-hint hidden></p></div>`
      : `<div class="mod-live"><img data-foto="${esc(x.prev.id)}" alt="Anteprima del modello 3D"><span class="sec manca-t">Anteprima non presente su questo telefono.</span><span class="ic-ov">${ic("cubo", "g")}</span></div>`) + `<div class="mod-az" data-mod="${esc(x.id)}"><span class="sec">Cerco il modello…</span></div>`; });
  const vi = per("video"); vi.forEach((x, i) => { corpo += tit("Video", vi.length, i) + `<div class="vid-box" data-vid="${esc(x.id)}"><img data-foto="${esc(x.prev.id)}" alt="Fotogramma del video"><span class="sec manca-t">Anteprima non presente su questo telefono.</span><span class="ic-ov">${ic("video", "g")}</span></div><div class="mod-az" data-vidaz="${esc(x.id)}"><span class="sec">Cerco il video…</span></div>`; });
  corpo += `<div data-comm>${commentiHtml(v)}</div>`;
  if (!v.citazione) corpo += `<h2>Quando e dove</h2>` + datoRiga("Quando", esc(quandoTxt(v.when, v.tzMin))) + luogoGuidaRiga(v) + posHtml(v);
  corpo += `<h2>${v.citazione ? "Chi l’ha aggiunta" : "Chi l’ha scritto"}</h2>` + datoRiga(v.citazione ? "Aggiunta da" : "Scritto da", esc(nome(v.createdBy))) + (v.version > 1 ? datoRiga("Ultima modifica", esc(nome(v.updatedBy))) : "");
  corpo += cronologiaHtml(id);
  const html = `${topBar(v.citazione ? "Citazione" : "Ricordo")}<div class="corpo-d">${corpo}
    ${v.deleted ? `<button type="button" class="btn t piu-b" data-az="ripristina">Ripristina questo ricordo</button>${chi() === "tommaso" ? `<button type="button" class="btn t piu-b pericolo" data-az="elimina-sempre">Elimina per sempre</button>` : ""}` : `<button type="button" class="btn t piu-b" data-az="elimina">Elimina questo ricordo</button>`}</div>
    ${v.deleted ? "" : `<div class="barra-btn"><button type="button" class="btn" data-az="modifica">Modifica</button></div>`}`;
  apri(html, el => {
    caricaMiniature(el); au.forEach(x => caricaAudio(el, x)); preparaFoto(el, tutte.map(x => x.id), v);
    if (misti && tutte.length) preparaTutto(scar, v).then(f => { el._tutti = f; }).catch(e => console.log(e));
    const gal = $("[data-gal]", el); if (gal) gal.addEventListener("scroll", () => { $("[data-gal-n]", el).textContent = `${Math.round(gal.scrollLeft / gal.clientWidth) + 1} di ${fl.length}`; }, { passive: true }); vi.forEach(x => caricaVideo(el, x));
    if (mo.length) {
      el._modPrimo = mo[0].id; Promise.all(mo.map(x => caricaModello(el, x))).then(() => { if (el._modRecs && el._modRecs[mo[0].id]) avviaLive(el, v, el._modRecs[mo[0].id]); });
      const obs = new MutationObserver(() => { if (!el.isConnected) { el._liveStop = true; sospendiLive(el); obs.disconnect(); } }); obs.observe(document.body, { childList: true });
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
      const bc = e.target.closest("[data-az^=comm-]");
      if (bc) { await azioneCommento(el, id, bc); return; }
      const b = e.target.closest("[data-az]"); if (!b) return; const az = b.dataset.az, me = chi() || M.IDS[0];
      try {
        if (az === "foto-grande") apriGalleria(v, fl.map(x => x.id), b.dataset.id);
        else if (az === "foto-salva") { if (misti) salvaTutto(el._tutti, scar.length); else salvaFoto(el._file); }
        else if (az === "sfera-apri") apriSfera(b.dataset.id, titoloRicordo(v));
        else if (az === "mod-apri") { const rec = el._modRecs && el._modRecs[b.dataset.id]; if (!rec) { toast("Il modello non è ancora su questo telefono.", true); return; } if (window.Visore3DUI) { sospendiLive(el); Visore3DUI.apriModello(rec, { suChiusura: () => { if (el.isConnected && el._modRec) avviaLive(el, v, el._modRec); } }); } }
        else if (az === "mod-scarica") { const rec = el._modRecs && el._modRecs[b.dataset.id]; if (!rec) return; const r = await scaricaModello(rec); if (r === "scaricato") toast("Modello scaricato."); }
        else if (az === "vid-scarica") { const rec = el._vidRecs && el._vidRecs[b.dataset.id]; if (!rec) return; const r = await scaricaVideo(rec); if (r === "scaricato") toast("Video scaricato."); }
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
  if (f) box.innerHTML = `<div class="foto-prev"><img src="${esc(f.data)}" alt="Anteprima della foto"></div><p class="nota nota-m">${f.w} × ${f.h} px · ${kb(f.bytes)} KB${f.era ? ` (era ${pesoMB(f.era)})` : ""}</p>`;
  else if (vecchia) { box.innerHTML = `<div class="foto-prev"><img data-foto="${esc(vec.photo.id)}" alt="Foto attuale"></div><p class="nota nota-m">${vec.photo.w} × ${vec.photo.h} px · ${kb(vec.photo.bytes)} KB</p>`; caricaMiniature(box); }
  else box.innerHTML = "";
  const presente = !!f || !!vecchia;
  $("[data-fscelte]", el).hidden = presente; $("[data-fcambia]", el).hidden = !presente;
}
/* ---- FOTO A 360° (sferica): si guarda da dentro, col dito o con il giroscopio ---- */
function apriSfera(id, titolo) {
  const pg = apri(`${topBar("Foto a 360°")}<div class="sf-pg"><div class="sf-host" data-sf-host></div><p class="sf-msg" data-sf-msg role="status">Carico la foto…</p><p class="sf-hint" data-sf-hint hidden>Trascina per girarti · due dita per ingrandire</p><div class="sf-az"><button type="button" class="btn s" data-sf="giro">${ic("giro")}Giroscopio</button><button type="button" class="btn t" data-sf="centra">Centra</button></div></div>`);
  if (!pg) return; pg.classList.add("pg-sf");
  const host = $("[data-sf-host]", pg), msg = $("[data-sf-msg]", pg), hint = $("[data-sf-hint]", pg); let S = null, morta = false;
  const mo = new MutationObserver(() => { if (!pg.isConnected) { morta = true; if (S) { S.dispose(); S = null; } mo.disconnect(); } }); mo.observe(document.body, { childList: true });
  pg.addEventListener("click", async e => {
    const b = e.target.closest("[data-sf]"); if (!b || !S) return;
    if (b.dataset.sf === "centra") { S.centra(); return; }
    if (b.classList.contains("on")) { S.giroscopio(false); b.classList.remove("on"); return; }
    const r = await S.giroscopio(true);      // il permesso va chiesto subito, dentro il tocco: per questo nessuna attesa prima
    if (r === "ok") { b.classList.add("on"); toast("Giroscopio acceso: muovi il telefono."); }
    else toast(r === "negato" ? "Permesso negato. Si cambia in Impostazioni › Safari › Movimento e orientamento." : "Questo telefono non fornisce il giroscopio.", true);
  });
  (async () => {
    try {
      const rec = await D.foto(id); if (morta) return;
      if (!rec) { msg.textContent = "Foto non presente su questo telefono."; return; }
      const s = await window.Sfera.apri(host, rec.data, { suInizio: () => { hint.hidden = true; } }); if (morta) { s.dispose(); return; }
      S = s; msg.hidden = true; hint.hidden = false; setTimeout(() => { hint.hidden = true; }, 6000);
      if (!s.copertura.ok) toast("Questa foto non è larga il doppio dell’altezza: potrebbe sembrare deformata.", true);
    } catch (e) { msg.textContent = "Non riesco ad aprire la foto a 360° su questo telefono."; console.log("sfera", e); }
  })();
}
async function sceltaSfera(el, file) {
  const m = $("[data-fmsg]", el); m.innerHTML = "";
  if (!file) return;
  m.innerHTML = `<p class="esito nt"><span>Riduco la foto a 360°… può volerci qualche secondo.</span></p>`;
  try {
    const o = await Foto.comprimi(file, { max: 4096, limite: 1.5 * 1024 * 1024 }), r = o.origW / o.origH;
    m.innerHTML = r < 1.9 ? `<p class="esito nt"><span>Questa foto non è larga il doppio dell’altezza, come dovrebbe essere una foto a 360°: la aggiungo lo stesso, ma potrebbe vedersi deformata.</span></p>` : "";
    el._foto = { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes, sfera: true, era: file.size, meta: o.meta };
    disegnaFoto(el); aggiorna(el);
  } catch (e) { m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${esc(e.message || "Non riesco a usare questa foto.")}</span></p>`; }
}
async function sceltaFoto(el, file) {
  const m = $("[data-fmsg]", el); m.innerHTML = "";
  if (!file) return;
  m.innerHTML = `<p class="esito nt"><span>Riduco la foto…</span></p>`;
  try {
    const o = await Foto.comprimi(file);
    el._foto = { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes, meta: o.meta };
    m.innerHTML = ""; disegnaFoto(el); aggiorna(el);
  } catch (e) { m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${esc(e.message || "Non riesco a usare questa foto.")}</span></p>`; }
}

/* v183 · piu' foto insieme: si riducono una alla volta ed entrano tutte nel ricordo; quelle che non si aprono vengono dette */
async function sceltaPiuFoto(el, padre, files) {
  if (el._fpend) return;
  const m = $("[data-fmsg]", el), pronte = []; let no = 0; el._fpend = true; el._foto = null; disegnaFoto(el); aggiorna(el);
  for (let i = 0; i < files.length; i++) {
    if (!el.isConnected) return;                 // pagina chiusa a meta': non si aggiunge niente
    m.innerHTML = `<p class="esito nt"><span>Riduco la foto ${i + 1} di ${files.length}…</span></p>`;
    try {
      const o = await Foto.comprimi(files[i]);
      pronte.push(Object.assign({ existing: false, legacy: false }, voceDaSub({ _k: "f", _foto: { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes, meta: o.meta } })));
    } catch (e) { console.log(e); no++; }
  }
  el._fpend = false;
  if (!el.isConnected || !padre.isConnected) return;
  const persa = no ? `${no} ${no === 1 ? "foto non si è aperta" : "foto non si sono aperte"}` : "";
  if (!pronte.length) { m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${persa}.</span></p>`; return; }
  padre._al.push(...pronte); pulisci(el); chiudi(el); daFoto(padre); disegnaLista(padre); aggiorna(padre);
  toast(`${pronte.length === 1 ? "1 foto aggiunta" : pronte.length + " foto aggiunte"}${persa ? "; " + persa : ""}.`, !!no);
}

/* ================= AUDIO (nel form) ================= */
/* ================= VIDEO (nel ricordo e nel form) ================= */
const VID = window.Video;
function indirizzoVideo(el, rec) {
  const url = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime || "video/mp4" }));
  const mo = new MutationObserver(() => { if (!el.isConnected) { try { URL.revokeObjectURL(url); } catch {} mo.disconnect(); } });
  mo.observe(document.body, { childList: true }); return url;
}
async function caricaVideo(el, x) {
  const box = $(`[data-vid="${x.id}"]`, el), az = $(`[data-vidaz="${x.id}"]`, el); let rec = null, pf = null;
  try { rec = await D.video(x.id); pf = await D.foto(x.prev.id); } catch {}
  if (!el.isConnected || !box || !az) return;
  if (!rec) { az.innerHTML = `<p class="nota">Il video non è ancora arrivato su questo telefono (${pesoMB(x.bytes)}). Servono la rete e la sincronizzazione.</p>`; return; }
  el._vidRecs = el._vidRecs || {}; el._vidRecs[x.id] = rec; const src = indirizzoVideo(el, rec);
  box.classList.add("on"); box.innerHTML = `<video class="vid-p" controls playsinline preload="metadata"${pf ? ` poster="${esc(pf.data)}"` : ""} src="${esc(src)}"></video>`;
  az.innerHTML = `<p class="nota nota-m">${esc(M.fmtDurata(x.dur))} · ${esc(x.w)} × ${esc(x.h)} px · ${pesoMB(x.bytes)}</p><div class="foto-az"><button type="button" class="btn s" data-az="vid-scarica" data-id="${esc(x.id)}">${ic("scarica")}Salva il video</button></div>`;
}
async function scaricaVideo(rec) {
  const est = VID ? VID.estensione(rec.mime) : "mp4", file = new File([rec.buf], "Video ricordo." + est, { type: rec.mime || "video/mp4" });
  if (android()) { await scaricaInGalleria([file]); return "scaricato"; }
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
  if (m) box.innerHTML = `<div class="foto-prev"><img src="${esc(m.prev.data)}" alt="Anteprima del modello 3D"></div><p class="nota nota-m">${esc(m.nome)}.${esc(m.tipo)} · ${pesoMB(m.bytes)}</p>${m.mesh ? `<div class="al-fmt mm-resa" role="group" aria-label="Come si vede il modello"><button type="button" data-az="mod-resa" data-p="0" aria-pressed="${!m.punti}"${m.troppo ? " disabled" : ""}>Superfici</button><button type="button" data-az="mod-resa" data-p="1" aria-pressed="${!!m.punti}">Nuvola di punti</button></div>${m.troppo ? `<p class="nota nota-m">Il file era troppo pesante per le superfici: l’ho trasformato in punti.</p>` : ""}` : ""}${m.vera ? "" : `<p class="avv-p">${ic("avviso", "g")}<span>Su questo telefono non riesco a disegnare l’anteprima: nella lista comparirà un riquadro «3D». Il modello si apre lo stesso.</span></p>`}`;
  else if (vecchio) { box.innerHTML = `<div class="foto-prev"><img data-foto="${esc(vec.model.prev.id)}" alt="Anteprima attuale"></div><p class="nota nota-m">${esc(vec.model.nome)}.${esc(vec.model.tipo)} · ${pesoMB(vec.model.bytes)}</p>`; caricaMiniature(box); }
  else box.innerHTML = "";
  const presente = !!m || !!vecchio;
  $("[data-mscelte]", el).hidden = presente; $("[data-mcambia]", el).hidden = !presente;
}
async function sceltaModello(el, files, punti) {
  const mm = $("[data-mmsg]", el); mm.innerHTML = "";
  if (!files || !files.length) return;
  if (!window.Visore3DUI) { mm.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>Il visualizzatore 3D non è disponibile.</span></p>`; return; }
  const n = (el._mn = (el._mn || 0) + 1); el._mpend = true; aggiorna(el);
  mm.innerHTML = `<p class="esito nt"><span>Preparo il modello… (può richiedere qualche secondo)</span></p>`;
  try {
    el._mfiles = Array.from(files); const o = await Visore3DUI.prepara(el._mfiles, { punti }); if (!el.isConnected || n !== el._mn) return;
    el._mod = { id: D.uuid(), prevId: D.uuid(), buf: o.buf, tipo: o.tipo, nome: o.nome, bytes: o.bytes, prev: o.prev, vera: o.vera, mesh: o.mesh, punti: o.punti, troppo: o.troppo };
    mm.innerHTML = (o.alleggerito ? `<p class="esito nt"><span>Scena alleggerita da ${pesoMB(o.alleggerito.da)} a ${pesoMB(o.alleggerito.a)}${o.alleggerito.macchie < o.alleggerito.di ? ` (tenute ${Math.round(o.alleggerito.macchie / o.alleggerito.di * 100)} macchie su 100)` : ""}: si vede quasi uguale e pesa meno.</span></p>` : "") + (o.info && o.info.mancano && o.info.mancano.length ? `<p class="avv-p">${ic("avviso", "g")}<span>Mancano ${o.info.mancano.length === 1 ? "un’immagine" : o.info.mancano.length + " immagini"}: il modello si vedrà senza i suoi colori. Scegli insieme anche le immagini.</span></p>` : "");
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

/* ================= FORM: NUOVO RICORDO E MODIFICA =================
   Una sola pagina: titolo (testo breve), commento (testo lungo), sotto data e posizione GPS gia' compilate.
   Poi i media, a piacere (nessuno, uno o tanti): «Foto», «Audio», «Video» o «Modello 3D» aprono una pagina dove si sceglie e si prepara quel media;
   «Aggiungi al ricordo» lo mette nella lista e si torna qui, da dove si puo' ripetere quante volte si vuole. Alla fine «Salva ricordo» (anche con 0 media). */
const TIPI = [["f", "Foto", "immagine", "foto"], ["p", "Foto 360°", "giro", "foto"], ["a", "Audio", "messaggio", "audio"], ["v", "Video", "video", "video"], ["m", "Modello 3D", "cubo", "modello"]];
const KMAP = { f: "foto", a: "audio", v: "video", m: "modello" };
const titoloTipo = k => ({ foto: "Foto", audio: "Audio", video: "Video", modello: "Modello 3D" })[k];
const stato = el => ({ title: $("[data-f=titolo]", el).value.trim(), text: $("[data-f=testo]", el).value.trim() });
const haContenuto = el => { const s = stato(el); return !!(s.title || s.text || el._al.length); };
/* el._al = lista degli allegati del ricordo: { k, id, legacy, existing, scheda, payload?, blob?, thumb?, info } */
function daScheda(x) {
  const info = x.k === "foto" ? `${x.w} × ${x.h} px · ${kb(x.bytes)} KB` : x.k === "audio" ? `${M.fmtDurata(x.dur)} · ${kb(x.bytes)} KB` : x.k === "video" ? `${M.fmtDurata(x.dur)} · ${x.w} × ${x.h} px · ${pesoMB(x.bytes)}` : `${esc(x.nome)}.${esc(x.tipo)} · ${pesoMB(x.bytes)}`;
  return { k: x.k, sfera: !!x.sfera, id: x.id, legacy: !!x.legacy, existing: true, scheda: x.legacy ? null : (({ legacy, ...r }) => r)(x), thumbId: x.k === "foto" ? x.id : x.prev ? x.prev.id : null, info };
}
function costruisci(el, tzMin, st) {
  const s = stato(el), vec = el._vec, w = $("[data-f=quando]", el).value;
  const when = vec && w === M.msToWall(vec.when, vec.tzMin) ? vec.when : M.wallToMs(w, tzMin);     // se la data non e' stata toccata si tengono anche i secondi
  if (when == null) return { errore: "Scegli data e ora." };
  if ($("[data-f=citazione]", el)?.checked) {
    if (el._al.length) return { errore: "Una citazione è solo testo e autore: togli prima gli allegati." };
    const text = $("[data-f=testo]", el).value.trim(); if (!text) return { errore: "Scrivi il testo della citazione." };
    try { return { mem: M.buildMemory({ id: el._id, title: "", text, citazione: true, autore: $("[data-f=autore]", el).value, when, tzMin, pos: null, luogo: "none" }) }; }
    catch (e) { if (e.name === "ErroreValidazione") return { errore: e.message }; throw e; }
  }
  const tiene = k => el._al.some(x => x.legacy && x.k === k);
  const photo = vec && tiene("foto") ? vec.photo : null, audio = vec && tiene("audio") ? vec.audio : null, model = vec && tiene("modello") ? vec.model : null, video = vec && tiene("video") ? vec.video : null;
  const media = el._al.filter(x => !x.legacy).map(x => x.scheda);
  /* luogo: se l'hai scelto tu, vale la tua scelta («none» = nessun luogo); se non l'hai toccato, in un ricordo nuovo vale quello proposto, in uno vecchio resta com'era */
  const sl = $("[data-f=luogo]", el); let luogo;
  if (sl) { if (el._luogoTocco) luogo = sl.value || "none"; else if (!vec) luogo = sl.value || undefined; else luogo = vec.luogo; } else luogo = vec ? vec.luogo : undefined;
  try { return { mem: M.buildMemory({ id: el._id, title: s.title, text: s.text, photo, audio, model, video, media, ordine: el._al.map(x => x.id), when, tzMin, pos: posDi(el, st), luogo }) }; }
  catch (e) { if (e.name === "ErroreValidazione") return { errore: e.message }; throw e; }
}
/* v183 · in un ricordo nuovo, data, ora e posizione scritte nella foto valgono piu' di «adesso» e del GPS del telefono.
   Foto scattata da piu' di un'ora e senza posizione: non si usa quella di adesso, che sarebbe un altro posto. */
const posDi = (el, st) => el._daFoto && el._daFoto.pos !== undefined ? el._daFoto.pos : st.pos || null;
function daFoto(el) {
  if (el._vec) return;
  const metas = el._al.filter(x => x.meta).map(x => x.meta), q = metas.find(m => m.quando), g = metas.find(m => m.lat != null), inp = $("[data-f=quando]", el);
  let tzMin = el._tz0, quando = null;
  if (q) { if (q.off != null) tzMin = q.off; quando = M.wallToMs(q.quando, tzMin); }
  const d = q || g ? {} : null;
  if (g) d.pos = { lat: g.lat, lon: g.lon, acc: null, ts: quando || Date.now(), fonte: "foto" };
  else if (quando != null && Math.abs(Date.now() - quando) > 36e5) d.pos = null;
  el._daFoto = d;
  if (!el._quandoTocco) {
    el._tz = tzMin; const ms = quando ?? el._ora;
    inp.value = M.msToWall(ms, tzMin);
    $("[data-g] .dato b", el).textContent = `${M.fmtGiornoBreve(M.giornoChiave(ms, tzMin))}, ${M.fmtOra(ms, tzMin)}`;
    $("[data-w=quando] .req", el).textContent = `Data e ora (${M.fmtFuso(tzMin)})`;
  }
  posTesto(el); aggiornaLuogo(el);
}
function posTesto(el) {
  const d = el._daFoto, t = $("[data-pos]", el); if (!t) return;
  if (!d || d.pos === undefined) { if (el._posDaFoto) { statoPos(el, el._st.pos, false); el._posDaFoto = false; } return; }
  el._posDaFoto = true; t.textContent = d.pos ? "Posizione presa dalla foto." : "La foto non ha la posizione: non uso quella di adesso."; t.dataset.stato = d.pos ? "ok" : "manca";
  const b = $("[data-az=pos-riprova]", el); if (b) b.hidden = true;
}
function modificato(el) {
  if (!el._vec) return haContenuto(el);
  const r = costruisci(el, el._tz, el._st); if (!r.mem) return true;
  return M.descriviModificaRicordo(el._vec, r.mem).length > 0;
}
const aggiorna = el => el._sub ? aggiornaSub(el) : aggiornaForm(el);
/* il menu «Luogo»: tutti i luoghi della guida dal piu' vicino al GPS (con la distanza); quello giusto si sceglie da solo, ma puoi cambiarlo. Si ricalcola quando arriva il GPS o cambi data e ora. */
function aggiornaLuogo(el) {
  const sel = $("[data-f=luogo]", el), nota = $("[data-luogo-n]", el); if (!sel || !nota) return;
  if (el._luogoTocco && document.activeElement === sel) return;      // non toccare il menu mentre lo stai usando
  const vec = el._vec, st = el._st, w = $("[data-f=quando]", el).value, when = vec && w === M.msToWall(vec.when, vec.tzMin) ? vec.when : M.wallToMs(w, el._tz);
  const lista = M.luoghiPerPosizione({ pos: posDi(el, st), when: Number.isFinite(when) ? when : Date.now(), tzMin: el._tz }, LUOGHI());
  const conPos = !!(posDi(el, st) && posDi(el, st).lat != null), vic = lista.filter(x => x.vicino), altri = lista.filter(x => !x.vicino);
  let voluto; if (el._luogoTocco) voluto = sel.value; else if (vec && vec.luogo) voluto = vec.luogo === "none" ? "" : vec.luogo; else voluto = vic.length ? vic[0].id : "";
  if (voluto && !lista.some(x => x.id === voluto)) voluto = "";
  const opt = x => `<option value="${esc(x.id)}"${x.id === voluto ? " selected" : ""}>${esc(x.nome)}${x.d != null ? " · " + fmtDist(x.d) : ""}</option>`, grp = (et, a) => a.length ? `<optgroup label="${esc(et)}">${a.map(opt).join("")}</optgroup>` : "";
  let corpo;
  if (conPos) corpo = vic.length ? grp("Qui vicino", vic) + grp("Altri luoghi, dal più vicino", altri) : grp("Luoghi, dal più vicino", altri);
  else { const og = lista.filter(x => x.stesso === 0), ra = lista.filter(x => x.stesso !== 0); corpo = grp(og.length ? "Nel programma di quel giorno" : "Luoghi", og) + grp(og.length ? "Altri luoghi" : "", ra); }
  sel.innerHTML = `<option value=""${voluto === "" ? " selected" : ""}>Nessun luogo</option>` + corpo; sel.value = voluto;
  let t;
  if (el._luogoTocco) t = sel.value ? "" : "Questo ricordo non comparirà in nessun luogo.";
  else if (vec && vec.luogo) t = "Luogo già scelto per questo ricordo.";
  else if (!conPos) t = "Senza posizione GPS non posso scegliere da solo: scegli tu il luogo, se vuoi.";
  else if (!vic.length) t = "Nessun luogo della guida qui vicino: se vuoi, scegline uno tu.";
  else { const pari = vic.filter(x => x.d <= vic[0].d + 25); t = pari.length > 1 ? `Qui ci sono ${pari.length} luoghi quasi nello stesso punto (${pari.map(x => "«" + x.nome + "»").join(", ")}): ho scelto «${vic[0].nome}» in base al giorno. Controlla.` : `Scelto in base alla posizione: «${vic[0].nome}», ${vic[0].d < 15 ? "proprio qui" : "a " + fmtDist(vic[0].d)}. Puoi cambiarlo.`; }
  nota.textContent = t;
}
function disegnaLista(el) {
  const box = $("[data-al-lista]", el), n = el._al.length;
  box.innerHTML = el._al.map((x, i) => {
    const lead = x.thumb ? `<span class="mini"><img src="${esc(x.thumb)}" alt=""></span>` : x.thumbId ? `<span class="mini"><img data-foto="${esc(x.thumbId)}" data-mini alt=""></span>` : `<span class="ic">${ic("messaggio")}</span>`;
    return `<div class="al-r">${lead}<div class="m"><b>${esc(x.sfera ? "Foto 360°" : titoloTipo(x.k))}</b><span class="sec">${x.info}</span>${x.sfera && x.scheda ? `<span class="al-fmt" role="group" aria-label="Formato nel feed"><button type="button" data-az="al-fmt" data-i="${i}" data-o="0" aria-pressed="${!x.scheda.oriz}">Verticale</button><button type="button" data-az="al-fmt" data-i="${i}" data-o="1" aria-pressed="${!!x.scheda.oriz}">Orizzontale</button></span>` : ""}</div>${n > 1 ? `<span class="al-ord"><button type="button" data-az="al-su" data-i="${i}" aria-label="Sposta prima l’elemento ${i + 1}"${i ? "" : " disabled"}>↑</button><button type="button" data-az="al-giu" data-i="${i}" aria-label="Sposta dopo l’elemento ${i + 1}"${i < n - 1 ? "" : " disabled"}>↓</button></span>` : ""}<button type="button" class="btn t" data-az="al-togli" data-i="${i}" aria-label="Togli ${esc(x.sfera ? "Foto 360°" : titoloTipo(x.k))} ${i + 1}">Togli</button></div>`;
  }).join("");
  caricaMiniature(box);
  $("[data-al-n]", el).textContent = n ? `${n} ${n === 1 ? "allegato" : "allegati"}. Puoi aggiungerne altri${n > 1 ? " e cambiare l’ordine con le frecce" : ""}.` : "Facoltativi: aggiungine quanti ne vuoi.";
}
function aggiornaForm(el) {
  const vec = el._vec, r = costruisci(el, el._tz, el._st), cambiato = !vec || (r.mem && M.descriviModificaRicordo(vec, r.mem).length > 0);
  let ok = true, msg = "";
  if (!r.mem) { ok = false; msg = r.errore; }
  else if (!cambiato) { ok = false; msg = "Nessuna modifica ancora."; }
  const vuoto = !r.mem && /titolo o un commento/.test(msg);   // ricordo ancora vuoto: lo dice il pulsante spento, senza un avviso che copre i tasti delle foto
  $("[data-hint]", el).textContent = vuoto ? "" : msg;
  const b = $("[data-az=salva]", el); b.textContent = vuoto ? "Scrivi o allega qualcosa" : vec ? "Salva modifiche" : $("[data-f=citazione]", el)?.checked ? "Pubblica citazione" : "Salva ricordo"; b.disabled = !ok;
}
async function salva(el) {
  const btn = $("[data-az=salva]", el); btn.disabled = true;
  try {
    const st = el._st, vec = el._vec, r = costruisci(el, el._tz, st); if (!r.mem) { aggiorna(el); return; }
    if (!vec && !st.pos && !el._daFoto && !r.mem.citazione) { await Promise.race([st.p, sleep(2500)]); aggiornaLuogo(el); }
    const mem = costruisci(el, el._tz, st).mem || r.mem; mem.pos = mem.citazione ? null : posDi(el, st);
    if (!mem.media && vec && vec.media) mem.media = [];      // v181: tolto l'ultimo allegato: senza questa riga il salvataggio lo rimetteva
    const me = chi() || M.IDS[0], nuovi = [];
    for (const x of el._al.filter(y => !y.existing)) nuovi.push(x.k === "audio" ? { k: "audio", id: x.id, data: await x.blob.arrayBuffer(), mime: x.scheda.mime, dur: x.scheda.dur } : x.payload);
    const tiene = k => el._al.some(x => x.legacy && x.k === k);
    const piu = { nuovi, togli: vec && vec.audio && !tiene("audio") ? [vec.audio.id] : [] };
    const modObj = vec && vec.model && !tiene("modello") ? null : undefined, vidObj = vec && vec.video && !tiene("video") ? null : undefined;
    if (!vec) {
      const cnt = {}; for (const x of M.allegatiDi(mem)) cnt[x.k] = (cnt[x.k] || 0) + 1;
      const nm = { foto: "foto", audio: "audio", modello: "modelli 3D", video: "video" }, parti = [mem.title && "Titolo", mem.text && (mem.citazione ? "Citazione" : "Commento"), ...Object.entries(cnt).map(([k, n]) => `${n} ${nm[k]}`)].filter(Boolean);
      await D.salva(mem, "crea", me, `Nuovo ricordo «${M.anteprimaRicordo(mem)}»`, [`Contiene: ${parti.join(", ")}`], undefined, undefined, undefined, undefined, undefined, piu);
      pulisci(el); toast("Ricordo salvato."); chiudiTutte();
    } else {
      const dett = M.descriviModificaRicordo(vec, mem);
      if (!dett.length) { toast("Nessuna modifica da salvare."); pulisci(el); chiudi(el); return; }
      await D.salva(mem, "modifica", me, `Modificato «${M.anteprimaRicordo(mem)}»`, dett, undefined, undefined, undefined, modObj, vidObj, piu);
      pulisci(el); toast("Modifiche salvate."); chiudiTutte(); apriDettaglio(vec.id);
    }
  } catch (e) { console.log(e); toast("Non riesco a salvare: " + (e.message || e), true); btn.disabled = false; }
}

/* ---- la pagina «Aggiungi un media» (foto, audio, video o modello 3D): si prepara un solo media e lo si aggiunge al ricordo ---- */
/* v90 · con quali app fare un modello 3D (Kiri Engine) o una foto a 360° (360 Panorama Maker): link che si aprono fuori dall'app e servono la rete. Indirizzi forniti da Tommaso (sito di Kiri Engine, App Store per 360 Panorama Maker). */
const APPS = { m: [["Kiri Engine", "https://www.kiriengine.app/"]], p: [["360 Panorama Maker", "https://apps.apple.com/it/app/360-panorama-maker/id6828757341"]] };
const APP_CTA = () => `<p class="nota nota-m">Prima crea il file con un’app, poi aggiungilo qui sopra.</p><div class="app-cta">${[["p", "Foto 360°", "camera"], ["m", "Modello 3D", "cubo"]].map(([k, l, i]) => { const [n, u] = APPS[k][0]; return `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${ic(i)}<span>${esc(l)} · ${esc(n)}</span>${ic("link")}</a>`; }).join("")}</div>`;
const BLOCCHI = {
  f: () => `<div class="foto-box" data-fbox></div>
      <div class="foto-az" data-fscelte><label class="btn s" for="mf-cam">${ic("camera")}Scatta</label><input class="sr" type="file" id="mf-cam" accept="image/*" capture="environment" data-fin>
        <label class="btn s" for="mf-gal">${ic("immagine")}Dal rullino</label><input class="sr" type="file" id="mf-gal" accept="image/*" multiple data-fin></div>
      <div class="foto-az" data-fcambia hidden><label class="btn s" for="mf-gal">Cambia foto</label><button type="button" class="btn t" data-az="foto-togli">Togli foto</button></div>
      <p class="nota nota-m">Puoi sceglierne più di una insieme. Ogni foto è ridotta a 2000 px: pesa circa 200-500 KB.</p><div data-fmsg></div>`,
  p: () => `<div class="foto-box" data-fbox></div>
      <div class="foto-az" data-fscelte><label class="btn s" for="mp-gal">${ic("immagine")}Scegli la foto a 360° dal rullino</label><input class="sr" type="file" id="mp-gal" accept="image/*" data-pin></div>
      <div class="foto-az" data-fcambia hidden><label class="btn s" for="mp-gal">Cambia foto</label><button type="button" class="btn t" data-az="foto-togli">Togli foto</button></div>
      <p class="nota nota-m"><b>Foto sferica</b> (a 360°, formato 2:1, larga il doppio dell’altezza), scattata con un’app apposita e salvata nel rullino. Viene ridotta a 4096 × 2048 px (circa 1-1,5 MB invece di 5-20 MB) e si guarda da dentro: col dito, con due dita per ingrandire o con il giroscopio.</p><div data-fmsg></div>`,
  a: () => `<div class="reg-box" data-reg></div><div data-amsg></div>`,
  v: () => `<div class="foto-box" data-vbox></div>
      <div class="foto-az" data-vscelte><label class="btn s" for="vv-file">${ic("video")}Scegli un video dal rullino</label></div>
      <div class="foto-az" data-vcambia hidden><label class="btn s" for="vv-file">Cambia video</label><button type="button" class="btn t" data-az="vid-togli">Togli video</button></div>
      <input class="sr" type="file" id="vv-file" accept="video/*" data-vin>
      <p class="nota nota-m">Al massimo 2 minuti. Il telefono lo riduce prima di salvarlo (circa ${VID.mb(VID.stimaBytes(60, VID.QUALITA.leggera))} per ogni minuto in qualità Leggera). Va anche sugli altri telefoni con la sincronizzazione.</p><div data-vmsg></div>`,
  m: () => `<div class="foto-box" data-mbox></div>
      <div class="foto-az" data-mscelte><label class="btn s" for="mm-file">${ic("cubo")}Scegli il modello</label></div>
      <div class="foto-az" data-mcambia hidden><label class="btn s" for="mm-file">Cambia modello</label><button type="button" class="btn t" data-az="mod-togli">Togli modello</button></div>
      <input class="sr" type="file" id="mm-file" multiple data-min>
      <p class="nota nota-m">Un file GLB, PLY o SPZ (le scene di Scaniverse), uno ZIP, oppure un OBJ scelto insieme al suo .mtl e alle immagini. Fino a 80 MB di file: un OBJ o un GLB sopra gli 8 MB diventa una nuvola di punti di circa 6 MB: le scene SPZ troppo pesanti le alleggerisco io. Il modello va anche sugli altri telefoni con la sincronizzazione.</p><div data-mmsg></div>`
};
function prontoSub(el) {
  const k = el._k;
  if (k === "f" || k === "p") return !!el._foto;
  if (k === "a") return el._a.stato === "pronto";
  if (k === "v") return !!el._vid && !el._vpend;
  return !!el._mod && !el._mpend;
}
function aggiornaSub(el) {
  const k = el._k; let ok = prontoSub(el), msg = "";
  if (el._a.stato === "registra") { ok = false; msg = "Ferma la registrazione per continuare."; }
  else if (el._vpend) { ok = false; msg = "Sto preparando il video…"; }
  else if (el._mpend) { ok = false; msg = "Sto preparando il modello 3D…"; }
  else if (!ok) msg = k === "f" ? "Scegli o scatta una foto." : k === "p" ? "Scegli una foto a 360°." : k === "a" ? "Registra un audio." : k === "v" ? "Scegli un video." : "Scegli un modello.";
  $("[data-hint]", el).textContent = msg; $("[data-az=al-conferma]", el).disabled = !ok;
}
function voceDaSub(el, id) {
  const k = el._k, f = el._foto, a = el._a, v = el._vid, m = el._mod;
  if (k === "f" || k === "p") return { k: "foto", meta: f.meta, sfera: k === "p", id: f.id, thumb: f.thumb || f.data, info: `${f.w} × ${f.h} px · ${kb(f.bytes)} KB`, scheda: Object.assign({ k: "foto", id: f.id, w: f.w, h: f.h, bytes: f.bytes }, k === "p" ? { sfera: true } : {}), payload: { k: "foto", id: f.id, data: f.data, thumb: f.thumb, w: f.w, h: f.h } };
  if (k === "a") return { k: "audio", id: a.id, blob: a.blob, thumb: null, info: `${M.fmtDurata(a.dur)} · ${kb(a.bytes)} KB`, scheda: { k: "audio", id: a.id, dur: a.dur, bytes: a.bytes, mime: a.mime } };
  if (k === "v") return { k: "video", id: v.id, thumb: v.prev.data, info: `${M.fmtDurata(v.dur)} · ${v.w} × ${v.h} px · ${pesoMB(v.bytes)}`, scheda: { k: "video", id: v.id, dur: v.dur, bytes: v.bytes, mime: v.mime, w: v.w, h: v.h, prev: { id: v.prevId, w: v.prev.w, h: v.prev.h, bytes: Math.round(v.prev.data.length * 0.75) } },
    payload: { k: "video", id: v.id, buf: v.buf, mime: v.mime, dur: v.dur, w: v.w, h: v.h, prev: { id: v.prevId, data: v.prev.data, thumb: v.prev.thumb, w: v.prev.w, h: v.prev.h } } };
  return { k: "modello", id: m.id, thumb: m.prev.data, info: `${esc(m.nome)}.${esc(m.tipo)} · ${pesoMB(m.bytes)}`, scheda: { k: "modello", id: m.id, tipo: m.tipo, nome: m.nome, bytes: m.bytes, prev: { id: m.prevId, w: m.prev.w, h: m.prev.h, bytes: Math.round(m.prev.data.length * 0.75) } },
    payload: { k: "modello", id: m.id, buf: m.buf, tipo: m.tipo, nome: m.nome, prev: { id: m.prevId, data: m.prev.data, w: m.prev.w, h: m.prev.h } } };
}
function haLavoroSub(el) { return !!el._fpend || prontoSub(el) || el._a.stato === "registra" || !!el._vpend || !!el._mpend || !!el._vsel; }
function paginaMedia(padre, k) {
  const tipo = TIPI.find(t => t[0] === k), nome1 = tipo[1];
  const html = `<div class="pg-head">${topBar("Aggiungi " + (k === "m" ? "un modello 3D" : k === "a" ? "un audio" : k === "v" ? "un video" : k === "p" ? "una foto a 360°" : "una foto"))}</div>
  <div class="forma tabf"><section class="blocco"><div class="campi">
      <p class="nota nota-m">${nome1} per il ricordo. Quando è pronto, tocca «Aggiungi al ricordo»: potrai aggiungerne altri.</p>
      ${BLOCCHI[k]()}</div></section></div>
  <div class="barra-btn"><p class="nota hint-b" data-hint role="status"></p><button type="button" class="btn" data-az="al-conferma" disabled>Aggiungi al ricordo</button></div>`;
  apri(html, el => {
    el._sub = true; el._k = k; el._vec = null; el._foto = null; el._mod = null; el._mpend = false; el._vid = null; el._vpend = false; el._vctl = { fermo: false }; el._vq = "normale"; el._a = { stato: "vuoto" }; el._rec = null;
    const mo = new MutationObserver(() => { if (!el.isConnected) { pulisci(el); mo.disconnect(); } }); mo.observe(document.body, { childList: true });
    el.addEventListener("click", e => {          // chiudere con un media gia' preparato: si chiede conferma
      if (!e.target.closest("[data-az=indietro]")) return;
      if (haLavoroSub(el) && !window.confirm("Chiudere senza aggiungere questo media?")) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      pulisci(el);
    }, true);
    ({ f: disegnaFoto, p: disegnaFoto, a: disegnaAudio, v: disegnaVideo, m: disegnaModello })[k](el); aggiorna(el);      // solo il riquadro di questo media: gli altri non esistono in questa pagina
    el.addEventListener("change", async e => {
      const t = e.target;
      if (t.matches("[data-fin]")) { const l = Array.from(t.files || []); t.value = ""; if (l.length > 1) await sceltaPiuFoto(el, padre, l); else await sceltaFoto(el, l[0]); }
      else if (t.matches("[data-pin]")) { const f = t.files && t.files[0]; t.value = ""; await sceltaSfera(el, f); }
      else if (t.matches("[data-vin]")) { const f = t.files && t.files[0]; t.value = ""; await sceltaVideo(el, f); }
      else if (t.matches("[data-vq]")) { el._vq = t.value; mostraSceltaVideo(el); }
      else if (t.matches("[data-min]")) { const l = t.files ? Array.from(t.files) : []; t.value = ""; await sceltaModello(el, l); }
    });
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b) return; const az = b.dataset.az;
      if (az === "al-conferma") {
        if (!prontoSub(el) || !padre.isConnected) return;
        const x = voceDaSub(el); padre._al.push(Object.assign({ existing: false, legacy: false }, x)); pulisci(el); chiudi(el);
        daFoto(padre); disegnaLista(padre); aggiorna(padre); toast(k === "f" || k === "p" ? "Foto aggiunta al ricordo." : `${nome1} aggiunto al ricordo.`);
      }
      else if (az === "mod-resa") { if (el._mod && el._mfiles && !el._mpend && !!el._mod.punti !== (b.dataset.p === "1")) await sceltaModello(el, el._mfiles, b.dataset.p === "1"); }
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
function pulisci(el) {
  if (el._vctl) el._vctl.fermo = true; el._vn = (el._vn || 0) + 1;
  const R = el._rec;
  if (R && !R.done) { R.done = true; clearInterval(R.timer); clearTimeout(R.tmo); document.removeEventListener("visibilitychange", R.vis); R.mr.onstop = null; try { R.mr.stop(); } catch {} try { R.stream.getTracks().forEach(t => t.stop()); } catch {} try { if (R.wl) R.wl.release(); } catch {} el._rec = null; }
  if (el._a && el._a.url) { try { URL.revokeObjectURL(el._a.url); } catch {} }
}
/* v189 · un tasto solo per foto e video, uno o tanti insieme. Le foto entrano da sole; per ridurre un video il telefono pretende un tocco (uno per video). */
const eVideo = f => /^video\//.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name || "");
function paginaFotoVideo(padre, files) {
  const html = `<div class="pg-head">${topBar("Aggiungi foto e video")}</div>
  <div class="forma tabf"><section class="blocco"><div class="campi"><div data-fvmsg role="status"></div><div data-fvno></div></div></section></div>
  <div class="barra-btn"><button type="button" class="btn" data-az="fv-vai" hidden></button></div>`;
  apri(html, el => {
    const m = $("[data-fvmsg]", el), no = [], fatte = new Array(files.length), ctl = { fermo: false }, vai = $("[data-az=fv-vai]", el);
    let finito = false, attesa = null;
    const vivo = () => el.isConnected && padre.isConnected && !ctl.fermo;
    const dico = t => { m.innerHTML = `<p class="esito nt"><span>${t}</span></p>`; };
    const salta = (f, perche) => { no.push(perche); $("[data-fvno]", el).insertAdjacentHTML("beforeend", `<p class="esito ko">${ic("avviso", "g")}<span>${esc(f.name || "File")}: ${esc(perche)}</span></p>`); };
    const mo = new MutationObserver(() => { if (!el.isConnected) { ctl.fermo = true; mo.disconnect(); } }); mo.observe(document.body, { childList: true });
    el.addEventListener("click", e => {
      if (e.target.closest("[data-az=indietro]") && !finito) { if (!window.confirm("Chiudere senza aggiungere?")) { e.stopImmediatePropagation(); e.preventDefault(); return; } ctl.fermo = true; }
    }, true);
    vai.addEventListener("click", () => { const f = attesa; attesa = null; vai.hidden = true; if (f) f(); });
    const tocco = testo => new Promise(ok => { vai.textContent = testo; vai.hidden = false; attesa = ok; });
    (async () => {
      for (let i = 0; i < files.length && vivo(); i++) {
        const f = files[i]; if (eVideo(f)) continue;
        dico(`Riduco le foto… ${i + 1} di ${files.length}`);
        try { const o = await Foto.comprimi(f); fatte[i] = voceDaSub({ _k: "f", _foto: { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes, meta: o.meta } }); }
        catch (e) { salta(f, e.message || "non riesco ad aprire questa foto."); }
      }
      const video = files.map((f, i) => ({ f, i })).filter(x => eVideo(x.f));
      for (let n = 0; n < video.length && vivo(); n++) {
        const { f, i } = video[n], quale = video.length > 1 ? `il video ${n + 1} di ${video.length}` : "il video";
        try {
          dico(`Leggo ${quale}…`);
          const info = await VID.leggiInfo(f), amm = VID.qualitaAmmesse(info.dur), q = VID.stimaBytes(info.dur, VID.QUALITA.normale) <= VID.MAX_BYTES * 0.8 ? "normale" : "leggera", pi = VID.piano(info, q);
          if (pi.azione === "rifiuta") { salta(f, pi.motivo); continue; }
          let o;
          if (pi.azione === "originale") o = await VID.daOriginale(f, info);
          else {
            dico(`Da ridurre: ${esc(info.nome)} (${esc(VID.testoInfo(info))}). Dura circa quanto il video: tieni lo schermo acceso.`);
            await tocco(`Riduci ${quale}`); if (!vivo()) return;
            m.innerHTML = `<progress data-vpr value="0" max="1"></progress><p class="nota nota-m">Riduco ${quale}… tieni lo schermo acceso.</p>`;
            o = await VID.comprimi(f, q, p => { const pr = $("[data-vpr]", el); if (pr) pr.value = p.t / p.durata; }, ctl);
          }
          fatte[i] = voceDaSub({ _k: "v", _vid: { id: D.uuid(), prevId: D.uuid(), buf: o.buf, mime: o.mime, dur: o.dur, w: o.w, h: o.h, bytes: o.bytes, prev: o.prev } });
        } catch (e) { if (!vivo()) return; salta(f, (e && e.message) || "non riesco a usare questo video."); }
      }
      if (!vivo()) return;
      const pronte = fatte.filter(Boolean);
      if (!pronte.length) { finito = true; m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>Non ho aggiunto niente.</span></p>`; return; }
      padre._al.push(...pronte.map(x => Object.assign({ existing: false, legacy: false }, x))); finito = true; daFoto(padre); disegnaLista(padre); aggiorna(padre);
      if (no.length) { dico(`Aggiunti ${pronte.length} su ${files.length}.`); await tocco("Torna al ricordo"); if (el.isConnected) chiudi(el); }
      else { chiudi(el); toast(pronte.length === 1 ? "Aggiunto al ricordo." : `${pronte.length} elementi aggiunti al ricordo.`); }
    })();
  });
}
function paginaRicordo(vec) {
  const id = vec ? vec.id : D.uuid(), tzMin = vec ? vec.tzMin : tz(), ms = vec ? vec.when : Date.now();
  const html = `<div class="pg-head">${topBar(vec ? (vec.citazione ? "Modifica citazione" : "Modifica ricordo") : "Nuovo ricordo")}</div>
  <div class="forma tabf${vec && vec.citazione ? " citazione" : ""}">
    <section class="blocco"><div class="campi">
      <label class="spunta"><input type="checkbox" data-f="citazione"${vec && vec.citazione ? " checked" : ""}><span>È una citazione (da un libro)</span></label>
      <label class="campo" data-no-cit><span>Titolo</span><input data-f="titolo" type="text" maxlength="${M.MAX_TITOLO}" autocomplete="off" placeholder=" " value="${vec ? esc(vec.title) : ""}"></label>
      <label class="campo"><span data-testo-et>${vec && vec.citazione ? "Citazione" : "Commento"}</span><textarea data-f="testo" rows="5" maxlength="${M.MAX_TESTO}" placeholder=" ">${vec ? esc(vec.text) : ""}</textarea></label>
      <label class="campo" data-si-cit><span>Autore</span><input data-f="autore" type="text" maxlength="80" autocomplete="off" placeholder=" " value="${vec && vec.autore ? esc(vec.autore) : ""}"></label></div></section>
    <div data-no-cit>${bloccoQuando("", tzMin, ms)}</div>
    <section class="blocco" data-no-cit><h2 class="sez"><span class="ix"></span>Collega a un luogo</h2><div class="campi">
      <label class="campo sel"><span>Luogo</span><select data-f="luogo" aria-describedby="luogo-n"></select></label>
      <p class="nota nota-m" id="luogo-n" data-luogo-n role="status"></p></div></section>
    <section class="blocco" data-no-cit><h2 class="sez"><span class="ix"></span>Foto, video e audio</h2><div class="campi">
      <p class="nota nota-m" data-al-n></p>
      <div class="al-lista" data-al-lista></div>
      
      <div class="al-ch" role="group" aria-label="Aggiungi un media"><label class="btn s al-c al-fv" for="fv-file">${ic("immagine")}Foto e video</label><input class="sr" type="file" id="fv-file" accept="image/*,video/*" multiple data-fv>${TIPI.filter(t => t[0] !== "f" && t[0] !== "v").map(([k, l, i]) => `<button type="button" class="btn s al-c" data-az="nuovo-media" data-k="${k}">${ic(i)}${l}</button>`).join("")}</div>${APP_CTA()}</div></section>
  </div>
  <div class="barra-btn"><p class="nota hint-b" data-hint role="status"></p><button type="button" class="btn" data-az="salva">Salva ricordo</button></div>`;
  const st = { pos: vec ? vec.pos : null, p: Promise.resolve(null) };
  apri(html, el => {
    el._id = id; el._vec = vec || null; el._tz = el._tz0 = tzMin; el._ora = ms; el._daFoto = null; el._st = st; el._al = vec ? M.allegatiDi(vec).map(daScheda) : [];
    el.addEventListener("click", e => {          // chiudere con qualcosa di non salvato: si chiede conferma (in fase di cattura, prima della chiusura vera)
      if (!e.target.closest("[data-az=indietro]")) return;
      if (modificato(el) && !window.confirm(vec ? "Chiudere senza salvare le modifiche?" : "Chiudere senza salvare il ricordo?")) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      pulisci(el);
    }, true);
    gestisciPos(el, !vec, st); disegnaLista(el); aggiornaLuogo(el); aggiorna(el);
    if (!vec) st.p.then(() => { posTesto(el); aggiornaLuogo(el); aggiorna(el); });
    el.addEventListener("input", e => { if (e.target.matches("[data-f=quando]")) { el._quandoTocco = true; aggiornaLuogo(el); } aggiorna(el); });
    el.addEventListener("change", e => { if (e.target.matches("[data-fv]")) { const l = Array.from(e.target.files || []); e.target.value = ""; if (l.length) paginaFotoVideo(el, l); } else if (e.target.matches("[data-f=citazione]")) { const si = e.target.checked; $(".forma", el).classList.toggle("citazione", si); $("[data-testo-et]", el).textContent = si ? "Citazione" : "Commento"; $(".pg-head .marchio span", el) && ($(".pg-head .marchio span", el).textContent = vec ? (si ? "Modifica citazione" : "Modifica ricordo") : (si ? "Nuova citazione" : "Nuovo ricordo")); aggiorna(el); } else if (e.target.matches("[data-f=luogo]")) { el._luogoTocco = true; aggiornaLuogo(el); aggiorna(el); } else if (e.target.matches("[data-f=quando]")) { aggiornaLuogo(el); aggiorna(el); } });
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b) return;
      if (clickComune(el, b)) { if (b.dataset.az === "pos-riprova") st.p.then(() => { aggiornaLuogo(el); aggiorna(el); }); return; }
      const az = b.dataset.az;
      if (az === "salva") await salva(el);
      else if (az === "nuovo-media") paginaMedia(el, b.dataset.k);
      else if (az === "al-fmt") { const x = el._al[+b.dataset.i]; if (!x || !x.scheda) return; x.scheda = Object.assign({}, x.scheda, { oriz: b.dataset.o === "1" }); disegnaLista(el); aggiorna(el); }
      else if (az === "al-su" || az === "al-giu") { const i = +b.dataset.i, j = az === "al-su" ? i - 1 : i + 1; if (!el._al[i] || !el._al[j]) return; [el._al[i], el._al[j]] = [el._al[j], el._al[i]]; disegnaLista(el); aggiorna(el); }
      else if (az === "al-togli") { const i = +b.dataset.i, x = el._al[i]; if (!x) return; el._al.splice(i, 1); daFoto(el); disegnaLista(el); aggiorna(el); toast(x.k === "foto" ? "Foto tolta dal ricordo." : `${titoloTipo(x.k)} tolto dal ricordo.`); }
    });
  });
}

window.DiarioUI = { mount, apriRicordo: apriDettaglio, _s: { cfg, S, render, paginaRicordo, paginaMedia, apriDettaglio } };
})();
