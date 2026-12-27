/* diario-feed.js · vista di prova del Diario: un flusso di post, con foto e video a tutta larghezza. La vista normale non cambia. */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { esc, ic, stileCol } = K;
const MAX = 140, stato = new Map(), aperti = new Set(), svelati = new Set();   // foto sfogliata e testi aperti: restano quando la pagina si ridisegna
let oss = null, ossVivi = null, ossAudio = null, ossRighe = null, indirizzi = [], vivi = new Map();

/* v191 · audio: la forma d'onda vera a sinistra e un triangolo per ascoltare. Il suono si prepara quando il post si avvicina, cosi' al tocco parte subito (l'iPhone lo pretende). */
const NB = 36, suoni = new Map();   // id -> { url, onda, dur }
let lettore = null, inAscolto = null;
const barre = h => Array.from({ length: NB }, (_, i) => `<i style="height:${h ? h[i] : 12}%"></i>`).join("");
const playerHtml = x => `<div class="fd-au" data-a="${esc(x.id)}" data-dur="${+x.dur || 0}"><span class="fd-onda" data-fd="audio" aria-hidden="true">${barre(suoni.get(x.id) && suoni.get(x.id).onda)}</span><button type="button" class="fd-play" data-fd="audio" aria-label="Ascolta l’audio"></button><small>${esc(M.fmtDurata(x.dur))}</small></div>`;
async function picchi(buf) {
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new OC(1, 1, 44100);
  const a = await new Promise((ok, ko) => { const p = c.decodeAudioData(buf, ok, ko); if (p && p.then) p.then(ok, ko); });
  const d = a.getChannelData(0), passo = Math.max(1, Math.floor(d.length / NB));
  const v = Array.from({ length: NB }, (_, i) => { let s = 0, n = 0; for (let k = i * passo; k < (i + 1) * passo && k < d.length; k += 8) { s += d[k] * d[k]; n++; } return n ? Math.sqrt(s / n) : 0; });
  const max = Math.max(...v) || 1;
  return v.map(x => Math.round(12 + 88 * x / max));
}
async function prepara(el) {
  const id = el.dataset.a; let s = suoni.get(id);
  if (!s) {
    let rec = null; try { rec = await D.audio(id); } catch {}
    if (!rec || !rec.buf) return null;
    s = suoni.get(id) || { url: URL.createObjectURL(new Blob([rec.buf], { type: rec.mime || "audio/mp4" })), onda: null };
    suoni.set(id, s);
    try { s.onda = await picchi(rec.buf.slice(0)); } catch (e) { console.log("onda", e); }   // se non si legge, restano le barrette piatte
  }
  if (s.onda && el.isConnected) el.querySelectorAll(".fd-onda i").forEach((b, i) => b.style.height = s.onda[i] + "%");
  return s;
}
function segnaAudio() {
  const el = inAscolto; if (!el || !lettore) return;
  const d = +el.dataset.dur || lettore.duration || 1, t = lettore.currentTime || 0, va = !lettore.paused && !lettore.ended, fin = lettore.ended;
  el.classList.toggle("va", va);
  el.querySelector(".fd-play").setAttribute("aria-label", va ? "Metti in pausa" : "Ascolta l’audio");
  el.querySelectorAll(".fd-onda i").forEach((b, i) => b.classList.toggle("su", !fin && i < Math.round(t / d * NB)));
  el.querySelector("small").textContent = M.fmtDurata(va || (t && !fin) ? t : d);
}
function zittisci() { if (lettore) { lettore.pause(); segnaAudio(); } }
async function ascolta(el) {
  if (inAscolto === el && lettore && !lettore.paused) { zittisci(); return; }
  const s = suoni.get(el.dataset.a) || await prepara(el);
  if (!s) { K.toast("L’audio non è ancora su questo telefono.", true); return; }
  if (!lettore) { lettore = new Audio(); ["timeupdate", "play", "pause", "ended"].forEach(n => lettore.addEventListener(n, segnaAudio)); }
  if (inAscolto !== el) { if (inAscolto) { inAscolto.classList.remove("va"); inAscolto.querySelectorAll(".fd-onda i.su").forEach(b => b.classList.remove("su")); } inAscolto = el; lettore.src = s.url; }
  document.querySelectorAll(".fd-s video").forEach(v => v.muted = true);
  try { await lettore.play(); } catch (e) { console.log(e); K.toast("Non riesco a riprodurre l’audio: tocca di nuovo.", true); }
}

/* solo le foto (o il video, la sfera, il modello) e il testo scritto; tutto il resto sta nel dettaglio, che si apre toccando */
function testo(r) {
  const a = Array.from(String(r.text || "").trim()), lungo = a.length > MAX && !aperti.has(r.id);
  const t = a.length ? `<p class="fd-t">${esc(lungo ? a.slice(0, MAX).join("").trimEnd() + "…" : a.join(""))}${lungo ? ` <button type="button" class="fd-altro" data-fd="altro">altro</button>` : ""}</p>` : "";
  return (r.title ? `<h3 class="fd-tit">${esc(r.title)}</h3>` : "") + t;
}
/* v193: il ricordo si apre solo tenendo premuto; tutto il resto sta nei tre puntini */
const MENU = `<button type="button" class="fd-menu" data-fd="menu" aria-label="Azioni"></button>`;
let opz = { scrive: false };
const vivo = x => x.k === "modello" || (x.k === "foto" && x.sfera);
function media(r, didascalia, menuSopra) {
  const el = M.allegatiDi(r).filter(x => x.k === "foto" || x.k === "video" || x.k === "modello");
  if (!el.length) return "";
  const p0 = el[0], rap = vivo(p0) || !(p0.w > 0 && p0.h > 0) ? (p0.oriz ? 1.25 : .8) : Math.max(9 / 16, Math.min(2, p0.w / p0.h));   // il riquadro segue il primo: gli altri ci stanno dentro interi, con i margini
  const slide = el.map(x => {
    if (x.k === "video") return `<div class="fd-s" data-video="${esc(x.id)}" data-fd="suono"><img data-fsrc="${esc(x.prev.id)}" alt="Video"><span class="fd-bdg">Tocca per l’audio</span></div>`;
    if (!vivo(x)) return `<div class="fd-s"><img data-fsrc="${esc(x.id)}" alt="Foto"></div>`;
    const sf = x.k === "foto", img = sf ? x.id : x.prev && x.prev.id;
    return `<div class="fd-s vivo" data-vivo="${sf ? "sfera" : "modello"}" data-x="${esc(x.id)}">${img ? `<img data-fsrc="${esc(img)}" alt="${sf ? "Foto a 360°" : "Modello 3D"}">` : ""}<span class="fd-bdg">${sf ? "360°" : "3D"} · muovi col dito</span></div>`;
  }).join("");
  const n = el.length;
  return `<div class="fd-md${n > 1 ? " piu" : ""}" style="aspect-ratio:${rap.toFixed(4)}"><div class="fd-car" data-fd-car>${slide}</div>${n > 1 ? `<span class="fd-n" data-fd-n>1/${n}</span>` : ""}${menuSopra ? MENU : ""}${didascalia}${n > 1 ? `<div class="fd-pt">${el.map((x, i) => `<button type="button" data-fd="vai" data-i="${i}" aria-label="Elemento ${i + 1} di ${n}"${i ? "" : " class=\"on\""}></button>`).join("")}</div>` : ""}</div>`;
}
/* il colore e il nome della citta', gli stessi della mappa e dell'elenco */
const targa = (r, posto) => { const c = r.pos && r.pos.lat != null && M.zonaDi(r.pos) ? M.luogoDi(r.pos, 60) : null, p = posto && posto !== c ? posto : null; return c || p ? `<span class="fd-citta">${c ? `<b>${esc(c)}</b>` : ""}${p ? `<span>${c ? "· " : ""}${esc(p)}</span>` : ""}</span>` : ""; };
function post(r, col, posto) {
  const au = M.allegatiDi(r).filter(x => x.k === "audio");
  /* con foto o video il testo sta sopra, in basso, su una riga: il flusso non si interrompe. Il tocco apre il ricordo. Senza immagini resta testo normale. */
  const conMedia = M.allegatiDi(r).some(x => x.k === "foto" || x.k === "video" || x.k === "modello"), a = String(r.text || "").trim();
  const puoMenu = conMedia || opz.scrive || M.commentiDi(r).length, luogoRiga = targa(r, posto);
  /* i tre puntini stanno sulla riga del luogo, a destra; senza luogo restano in alto */
  const tg = luogoRiga && puoMenu && !r.citazione ? `<div class="fd-luogo">${luogoRiga}${MENU}</div>` : luogoRiga, suono = au.map(playerHtml).join(""), did = conMedia && (tg || r.title || a || suono) ? `<div class="fd-did">${tg}${r.title ? `<h3>${esc(r.title)}</h3>` : ""}${a ? `<div class="fd-riga"><p>${esc(a)}</p><button type="button" class="fd-altro" data-fd="leggi" hidden>altro</button></div>` : ""}${suono}</div>` : "";
  const tutto = conMedia && a ? `<div class="fd-tutto"><div><div class="fd-tc"><p>${esc(a)}</p><button type="button" class="fd-altro" data-fd="meno">meno</button></div></div></div>` : "";   // v192: il testo lungo si legge qui, sotto la foto, senza aprire il ricordo
  const menuTesto = !conMedia && puoMenu && (r.citazione || !luogoRiga) ? MENU : "";   // senza immagini il menu serve solo per i commenti
  const corpo = r.citazione ? `<div><p class="fd-cit">${esc(r.text)}</p>${r.autore ? `<p class="fd-aut">— ${esc(r.autore)}</p>` : ""}</div>`
    : `${media(r, did, !luogoRiga)}${tutto}${conMedia ? "" : `<div class="fd-solo">${tg}${testo(r)}${suono}</div>`}`;
  /* «Chiudi nel feed»: il ricordo resta una riga, il contenuto si vede (e si carica) solo aprendola */
  const chiuso = !!r.chiuso && !r.deleted, su = chiuso && svelati.has(r.id);
  if (chiuso) return `<article class="fd-p chiuso${su ? " svelato" : ""}${r.citazione ? " cit" : conMedia ? "" : " solo"}${conMedia && aperti.has(r.id) ? " aperto" : ""}" style="${stileCol(col)}" data-post="${esc(r.id)}">${rigaChiusa(r, posto, su)}<div class="fd-dentro">${menuTesto}${corpo}</div></article>`;
  return `<article class="fd-p${r.deleted ? " elim" : ""}${r.citazione ? " cit" : conMedia ? "" : " solo"}${conMedia && aperti.has(r.id) ? " aperto" : ""}" style="${stileCol(col)}" data-post="${esc(r.id)}">${menuTesto}${corpo}</article>`;
}
function rigaChiusa(r, posto, su) {
  const al = M.allegatiDi(r), n = k => al.filter(x => x.k === k).length, citta = r.pos && r.pos.lat != null && M.zonaDi(r.pos) ? M.luogoDi(r.pos, 60) : null;
  const conta = [["foto", "foto", "foto"], ["video", "video", "video"], ["modello", "modello 3D", "modelli 3D"], ["audio", "audio", "audio"]].map(([k, uno, tanti]) => n(k) ? `${n(k)} ${n(k) === 1 ? uno : tanti}` : "").filter(Boolean);
  const nome = r.title || posto || citta || (r.citazione ? "Citazione" : "Ricordo"), sotto = [citta, posto].filter(x => x && x !== nome).concat(conta.join(", ") || []).filter((x, i, a) => a.indexOf(x) === i).join(" · ");
  return `<button type="button" class="fd-acc" data-fd="apri" aria-expanded="${su}"><span><b>${esc(nome)}</b>${sotto ? `<small>${esc(sotto)}</small>` : ""}</span><i aria-hidden="true"></i></button>`;
}
function html(gruppi, colore, luogo, o) { opz = o || { scrive: false };
  return `<div class="fd">${gruppi.map(g => g.items.map(r => post(r, colore(r.pos), luogo && luogo(r))).join("")).join("")}</div>`; }
/* sfere e modelli 3D sono pesanti: si accendono solo quando sono a schermo e si spengono appena escono */
function spegni(s) {
  const v = vivi.get(s); if (!v) return; vivi.delete(s); s.classList.remove("on");
  const sc = s.querySelector(".fd-v3"); if (sc) sc.remove();
  if (v.r) v.r.dispose(); v.box.remove();
}
async function accendi(s) {
  if (vivi.has(s)) return;
  const box = document.createElement("div"), v = { box, r: null }; box.className = "fd-vv"; s.prepend(box); vivi.set(s, v);
  const ancora = () => vivi.get(s) === v && s.isConnected;
  try {
    let r = null;
    if (s.dataset.vivo === "sfera") {
      const f = await D.foto(s.dataset.x); if (f && f.data && ancora() && window.Sfera) r = await window.Sfera.apri(box, f.data, { soloOrizzontale: true });
    } else {
      const rec = await D.modello(s.dataset.x); if (rec && ancora() && window.Visore3DUI) r = await window.Visore3DUI.incorpora(box, rec, { vivo: ancora, suPerso: () => spegni(s) });
      if (r && r.v && r.v.soloGiro) r.v.soloGiro();   // si gira solo di lato: in verticale scorre la pagina
    }
    if (!ancora()) { if (r) r.dispose(); box.remove(); return; }
    if (r) { v.r = r; s.classList.add("on"); if (s.dataset.vivo === "modello") selettore(s, r); } else spegni(s);
  } catch (e) { console.log("feed 3D", e); spegni(s); }
}
/* modelli 3D: «Fuori / Dentro» anche nel feed. La scelta di ogni modello si ricorda finche' l'app resta aperta */
const viste = new Map();
function selettore(s, r) {
  if (!r.v || !r.v.vista) return;
  const scelta = viste.get(s.dataset.x); if (scelta) r.v.vista(scelta);
  const ora = (r.v.stato && r.v.stato().vista) || "fuori", g = document.createElement("div"); g.className = "fd-v3"; g.setAttribute("role", "group"); g.setAttribute("aria-label", "Come guardare il modello");
  g.innerHTML = [["fuori", "Fuori"], ["dentro", "Dentro"]].map(([k, t]) => `<button type="button" data-fd="v3" data-v="${k}" aria-pressed="${k === ora}">${t}</button>`).join("");
  s.append(g);
}
/* i video partono da soli, senza audio, quando sono a schermo; il tocco accende e spegne l'audio */
async function suona(s) {
  s.dataset.vis = "1";
  let v = s.querySelector("video");
  if (!v) {
    let rec = null; try { rec = await D.video(s.dataset.video); } catch {}
    if (!rec || !s.isConnected || s.querySelector("video")) return;
    v = document.createElement("video"); v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.preload = "auto"; v.src = indirizzo(rec, "video/mp4"); s.append(v);
  }
  const parti = async () => {
    if (s.dataset.vis !== "1" || !v.paused) return;
    try { await v.play(); s.classList.remove("fermo"); }
    catch { muto(s, v); try { await v.play(); s.classList.remove("fermo"); } catch { s.classList.add("fermo"); } }   // risparmio energetico: parte al tocco
  };
  v.oncanplay = parti; v.onplaying = () => s.classList.remove("fermo");   // se al primo colpo non era pronto, riparte appena lo e'
  await parti();
}
/* il telefono lascia partire da soli solo i video muti */
function muto(s, v) { v.muted = true; const et = s.querySelector(".fd-bdg"); if (et) et.textContent = "Tocca per l’audio"; }
function ferma(s) { s.dataset.vis = ""; const v = s.querySelector("video"); if (v) { v.pause(); muto(s, v); } }
document.addEventListener("visibilitychange", () => { if (!document.hidden) document.querySelectorAll('.fd [data-video][data-vis="1"]').forEach(suona); });
let ossViste = null; const attese = new Map();
function smonta() {
  if (ossViste) ossViste.disconnect(); attese.forEach(clearTimeout); attese.clear();
  if (oss) oss.disconnect(); if (ossVivi) ossVivi.disconnect(); if (ossAudio) ossAudio.disconnect(); if (ossRighe) ossRighe.disconnect();
  zittisci(); inAscolto = null; if (lettore) lettore.removeAttribute("src"); suoni.forEach(s => URL.revokeObjectURL(s.url)); suoni.clear();
  [...vivi.keys()].forEach(spegni);
  indirizzi.forEach(u => URL.revokeObjectURL(u)); indirizzi = [];
}
function indirizzo(rec, mime) { const u = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime || mime })); indirizzi.push(u); return u; }
function monta(box, apri, menu) {
  const carica = async img => { try { const f = await D.foto(img.dataset.fsrc); if (f && f.data) img.src = f.data; else img.parentNode.classList.add("manca"); } catch {} };
  oss = new IntersectionObserver(voci => voci.forEach(v => { if (!v.isIntersecting) return; oss.unobserve(v.target); v.target.querySelectorAll("img[data-fsrc]").forEach(carica); }), { rootMargin: "600px 0px" });
  box.querySelectorAll(".fd-md").forEach(m => oss.observe(m));
  ossVivi = new IntersectionObserver(voci => voci.forEach(v => { const s = v.target, si = v.intersectionRatio >= .5; if (s.dataset.video) (si ? suona : ferma)(s); else (si ? accendi : spegni)(s); }), { threshold: [0, .25, .5, .75, 1] });
  box.querySelectorAll("[data-vivo], [data-video]").forEach(s => ossVivi.observe(s));
  ossAudio = new IntersectionObserver(voci => voci.forEach(v => { if (v.isIntersecting) prepara(v.target); else if (v.target === inAscolto) zittisci(); }), { rootMargin: "100px 0px" });
  box.querySelectorAll(".fd-au").forEach(a => ossAudio.observe(a));
  /* spettatore: un ricordo conta come visto se resta sullo schermo per un secondo e mezzo; quelli in mezzo tra due visti contano anche se passati veloci */
  if (window.Sync && Sync.segnaVista && Sync.ospite()) {
    const lista = [...box.querySelectorAll("[data-post]")], segnati = new Set(); let su = Infinity, giu = -1;
    const colma = p => { const i = lista.indexOf(p); if (i < 0) return; su = Math.min(su, i); giu = Math.max(giu, i); for (let k = su; k <= giu; k++) { if (segnati.has(k) || lista[k].matches(".chiuso:not(.svelato)")) continue; segnati.add(k); if (k !== i) Sync.segnaVista(lista[k].dataset.post); } };
    const arma = p => { attese.set(p, setTimeout(async () => { if (!p.isConnected) return; if (document.body.classList.contains("con-foglio") || !(await Sync.segnaVista(p.dataset.post))) { if (attese.has(p)) arma(p); } else colma(p); }, 1500)); };
    ossViste = new IntersectionObserver(voci => voci.forEach(v => { const p = v.target, si = v.isIntersecting && (v.intersectionRatio >= .6 || v.intersectionRect.height >= innerHeight * .5) && !p.matches(".chiuso:not(.svelato)"); if (si && !attese.has(p)) arma(p); else if (!si && attese.has(p)) { clearTimeout(attese.get(p)); attese.delete(p); } }), { threshold: [0, .2, .4, .6, .8, 1] });
    box.querySelectorAll("[data-post]").forEach(p => ossViste.observe(p));
  }
  box.querySelectorAll("[data-post]").forEach(p => {
    const car = p.querySelector("[data-fd-car]"); if (!car) return;
    const id = p.dataset.post, segna = i => { const n = p.querySelector("[data-fd-n]"); if (n) n.textContent = `${i + 1}/${car.children.length}`; p.querySelectorAll(".fd-pt button").forEach((d, k) => d.classList.toggle("on", k === i)); };
    const i0 = stato.get(id) || 0; if (i0) { car.scrollLeft = i0 * car.clientWidth; segna(i0); }
    car.addEventListener("scroll", () => { const i = Math.round(car.scrollLeft / (car.clientWidth || 1)); stato.set(id, i); segna(i); }, { passive: true });
  });
  /* «altro» compare solo se la riga sulla foto e' davvero tagliata (o va a capo): allora anche il testo si tocca per leggerlo */
  if (ossRighe) ossRighe.disconnect();
  ossRighe = new ResizeObserver(voci => voci.forEach(v => { const p = v.target, b = p.nextElementSibling; if (!p.clientWidth) return; const si = p.scrollWidth > p.clientWidth + 1 || p.textContent.includes("\n"); b.hidden = !si; if (si) p.dataset.fd = "leggi"; else delete p.dataset.fd; }));
  box.querySelectorAll(".fd-riga p").forEach(p => ossRighe.observe(p));
  /* tenendo premuto un contenuto (foto, video, 360°, 3D, testo) si apre il ricordo: si apre al rilascio, cosi' il dito non tocca niente nella pagina nuova */
  let pr = null, mangia = 0;
  const molla = () => { if (pr) { clearTimeout(pr.t); pr.el.classList.remove("premuto"); pr = null; } };
  box.addEventListener("pointerdown", e => {
    molla(); const p = e.target.closest("[data-post]"); if (!apri || !p || e.target.closest("button, .fd-au") || !e.isPrimary) return;
    const q = { id: p.dataset.post, el: p, x: e.clientX, y: e.clientY, lungo: false }; q.t = setTimeout(() => { q.lungo = true; p.classList.add("premuto"); }, 450); pr = q;
  }, true);
  box.addEventListener("pointermove", e => { if (pr && e.isPrimary && Math.hypot(e.clientX - pr.x, e.clientY - pr.y) > 10) molla(); }, true);
  box.addEventListener("pointerup", () => { const q = pr; molla(); if (q && q.lungo) { mangia = Date.now(); setTimeout(() => { zittisci(); apri(q.id); }, 40); } }, true);
  box.addEventListener("pointercancel", molla, true);
  box.addEventListener("contextmenu", e => e.preventDefault());
  box.addEventListener("click", e => { if (Date.now() - mangia < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener("click", async e => {
    const b = e.target.closest("[data-fd]"), p = e.target.closest("[data-post]"); if (!p) return;
    e.stopPropagation(); if (!b) return;
    const id = p.dataset.post, az = b.dataset.fd;
    if (az === "menu") { zittisci(); const c = p.querySelector("[data-fd-car]"); menu(id, c ? Math.round(c.scrollLeft / (c.clientWidth || 1)) : 0); }
    else if (az === "vai") { const c = p.querySelector("[data-fd-car]"); c.scrollTo({ left: +b.dataset.i * c.clientWidth, behavior: "smooth" }); }
    else if (az === "leggi" || az === "meno") { const si = az === "leggi"; aperti[si ? "add" : "delete"](id); p.classList.toggle("aperto", si); }
    else if (az === "v3") {
      const s = b.closest(".fd-s"), v = vivi.get(s); if (!v || !v.r) return;
      v.r.v.vista(b.dataset.v); viste.set(s.dataset.x, b.dataset.v); b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    }
    else if (az === "apri") {
      const si = !p.classList.contains("svelato"); svelati[si ? "add" : "delete"](id); p.classList.toggle("svelato", si); b.setAttribute("aria-expanded", String(si));
      if (!si) { zittisci(); p.querySelectorAll("[data-video]").forEach(ferma); p.querySelectorAll("[data-vivo]").forEach(spegni); }
      else { const c = p.querySelector("[data-fd-car]"); if (c) c.scrollLeft = (stato.get(id) || 0) * c.clientWidth; }
      p.querySelectorAll("[data-vivo], [data-video]").forEach(s => { ossVivi.unobserve(s); ossVivi.observe(s); });
      if (ossViste) { ossViste.unobserve(p); clearTimeout(attese.get(p)); attese.delete(p); ossViste.observe(p); }
    }
    else if (az === "altro") { aperti.add(id); const r = D.ricordi().find(x => x.id === id); if (r) b.parentNode.textContent = String(r.text).trim(); }
    else if (az === "suono") {
      const v = b.querySelector("video"); if (!v) { suona(b); return; }
      if (v.paused) { v.muted = false; v.play().then(() => b.classList.remove("fermo")).catch(() => {}); } else v.muted = !v.muted;
      const et = b.querySelector(".fd-bdg"); if (et) et.textContent = v.muted ? "Tocca per l’audio" : "Audio acceso";
    } else if (az === "audio") await ascolta(b.closest(".fd-au"));
  });
}
/* tornando al feed ogni carosello riparte dalla prima foto */
function ricomincia() {
  stato.clear();
  document.querySelectorAll(".fd [data-fd-car]").forEach(c => { c.scrollTo({ left: 0, behavior: "instant" }); const p = c.closest("[data-post]"), n = p && p.querySelector("[data-fd-n]"); if (n) n.textContent = `1/${c.children.length}`; if (p) p.querySelectorAll(".fd-pt button").forEach((d, k) => d.classList.toggle("on", k === 0)); });
}
document.addEventListener("sezione", e => { if (e.detail !== "diario") return; ricomincia(); svelati.clear(); document.querySelectorAll(".fd-p.svelato").forEach(p => { p.classList.remove("svelato"); p.querySelector(".fd-acc").setAttribute("aria-expanded", "false"); }); });
window.DiarioFeed = { html, monta, smonta, ricomincia, richiudi: id => svelati.delete(id) };
})();
