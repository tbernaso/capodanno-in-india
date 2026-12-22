/* foto-ui.js · la pagina «Foto» nella barra in basso: luce, Luna e cielo buio di ogni giorno (i calcoli stanno in fotoluce.js).
   La vedono i tre viaggiatori, mai l'account ospite; l'attrezzatura (Z7 II, obiettivi, ND, cavalletto) solo se su questo telefono hai scelto «Tommaso» in «Chi sei?». Nella pagina non c'e' niente di riservato. */
(function (root) {
"use strict";
/* v101: la pagina Foto la vedono i tre viaggiatori (non l'ospite). La versione con l'attrezzatura (Z7 II, obiettivi, ND, cavalletto) e' solo per Tommaso; per gli altri e chi non ha scelto un nome: versione generica per iPhone. */
const PERSONE = ["tommaso", "giuditta", "davide"];
const visibile = (chi, ospite) => !ospite;
/* v117: Davide ha un Android generico: stessi consigli senza attrezzatura ma con parole che esistono su Android (niente «iPhone», «Live Photo»). Giuditta e chi non ha scelto un nome: versione per iPhone, come prima. */
const versione = chi => chi === "tommaso" ? "tommaso" : chi === "davide" ? "android" : "generica";
const API = { visibile, versione, PERSONE };
function avvia() {
  const F = root.FotoLuce, doc = root.document; if (!F || !doc) return;
  let sim = null, el = null, sel = null, modo = "giorno", luogo = null, ora = null, cosa = {}, giornoS = null, gps = null, gpsStato = "";
  const aperti = new Set();   // v131: accordion aperti (si ricordano mentre l'app e' aperta, anche cambiando giorno)
  const bus = { stato: "spenta", h: null, ev: [], t: null, ultimo: 0 };   // v126: bussola (solo in memoria)   // v110: «Il mio scatto» = modo + luogo + ora scelti (in memoria, si azzerano quando si entra in Foto)
  const chiMem = () => { try { return root.localStorage.getItem("chi") || ""; } catch { return ""; } };
  const I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;   // icone dell'app (le stesse della barra)
  /* v134 · animazioni della pagina Foto (stesso linguaggio del resto dell'app; tutte spente con «riduci movimento»):
     entrata a cascata dei blocchi quando cambi modo, giorno o luogo (mai sulle ridisegnate silenziose: GPS, bussola, cambio nome),
     accordion che si aprono e chiudono scorrendo, valori che «battono» quando cambiano, tasto scelto che fa un piccolo «pop». */
  const movOk = () => { try { return !(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { return true; } };
  const EASE = "cubic-bezier(.2,.7,.2,1)"; let entraDa = 0;
  const rete = () => !(root.navigator && root.navigator.onLine === false);
  const opzSim = () => ({ pv: sim && sim.pv, gps: gps && gpsStato === "ok" ? gps : null, rete: rete() });   // v156: cosa serve alla mappa per disegnarsi (l'ora arriva a parte)
  let rafMappa = 0, ultimaMappa = 0, tessOk = 0, tessKo = 0;
  function aggiornaFig(subito, tutto) {   // v156: muovendo l'ora cambia solo il disegno sopra la mappa (Sole, ombre, facce): le tessere e lo zoom restano; la pagina non si rifa
    const fai = () => {
      rafMappa = 0; if (!sim || !el || sim.v === "3d") return; const fig = el.querySelector("[data-sim-fig]"); if (!fig) return;
      const z = !tutto && fig.querySelector("[data-sim-cornice] .dmap-z");
      if (z) { const nuovo = F.svgMappaSolo(sim.id, sim.g, simM(), opzSim()), vecchio = z.querySelector(".sim-map-svg"); if (nuovo && vecchio) { vecchio.outerHTML = nuovo; const po = fig.querySelector("[data-sim-ora]"); if (po) po.innerHTML = F.htmlSimOra(sim.id, sim.g, simM()); return; } }
      fig.innerHTML = F.htmlSimFig(sim.id, sim.g, simM(), sim.v, opzSim()); const bz = fig.querySelector("[data-sim-cornice]"); if (bz && root.MappaZoom) root.MappaZoom.applica(bz);
    };
    if (subito) { if (rafMappa) { root.clearTimeout(rafMappa); rafMappa = 0; } fai(); return; }
    const t = Date.now(); if (t - ultimaMappa > 90) { ultimaMappa = t; fai(); return; }   // al massimo ~10 al secondo mentre trascini
    if (!rafMappa) rafMappa = root.setTimeout(fai, 90);
  }
  function avviaMappa() {   // v156: la mappa si apre ingrandita sul monumento; le volte dopo (dal 3D, dal GPS) resta com'e'
    const MZ = root.MappaZoom, bx = el && el.querySelector("[data-sim-cornice]"); if (!MZ || !bx || !sim) return;
    if (sim.nuova) { sim.nuova = false; MZ.vaiA(bx, 0.5, 0.5, F.zoomIniziale(sim.id)); } else MZ.applica(bx);
  }
  function rilascia() { if (sim && sim.zoomDiario && root.MappaZoom) root.MappaZoom.imposta(sim.zoomDiario); }   // la mappa del Diario ritrova il suo zoom
  function aggiornaDet() { const det = sim && el && el.querySelector("[data-sim-det]"); if (det) det.innerHTML = F.htmlSimDet(sim.id, sim.g, simM(), versione(chiMem()) !== "tommaso", opzSim()); }
  const simM = () => { const r = el && el.querySelector("[data-sim-r]"); return sim && Number.isFinite(sim.m) ? sim.m : r ? Number(r.value) : 600; };
    /* v153: bussola in alto a destra del 3D: la N dice dov'e' il Nord, il punto giallo da dove viene il Sole. Cambiando l'ora si muove solo il punto: il modello resta fermo. */
    function rosa3d(cx, W, ori, sole) {
      const x0 = W - 32, y0 = 32, R = 20; cx.save(); cx.fillStyle = "rgba(243,240,232,.86)"; cx.beginPath(); cx.arc(x0, y0, R + 11, 0, 7); cx.fill(); cx.strokeStyle = "rgba(18,18,18,.35)"; cx.lineWidth = 1; cx.beginPath(); cx.arc(x0, y0, R, 0, 7); cx.stroke();
      const n = ori.dir(0); cx.strokeStyle = "#121212"; cx.lineWidth = 2.5; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x0 + n[0] * R, y0 + n[1] * R); cx.stroke();
      cx.fillStyle = "#121212"; cx.font = "bold 11px Arial,Helvetica,sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText("N", x0 + n[0] * (R + 7), y0 + n[1] * (R + 7));
      if (sole && sole.sopra) { const s = ori.dir(sole.az); cx.fillStyle = "#FFB020"; cx.strokeStyle = "#FF7A00"; cx.lineWidth = 2; cx.beginPath(); cx.arc(x0 + s[0] * R * 0.9, y0 + s[1] * R * 0.9, 5, 0, 7); cx.fill(); cx.stroke(); }
      cx.restore();
    }
    function disegna3d() {
      const cv = el && el.querySelector("[data-sim-cv]"), M3 = root.Modello3D; if (!cv || !sim || !M3 || !root.MODELLI3D) return;
      if (!sim.mod) { try { sim.scena = F.scena3d(sim.id); sim.mod = M3.costruisci(sim.scena.dati, { discoMin: sim.scena.discoMin }); } catch { sim.mod = null; } } if (!sim.mod) return;
      if (sim.yaw === undefined) { sim.yaw = sim.mod.ingresso != null ? sim.mod.ingresso : 180; sim.pitch = 30; }
      const S = F.simulazione(sim.id, sim.g, simM()); if (!S) return; const W = cv.width, H = cv.height;
      if (!sim.cam || sim.cam.yaw !== sim.yaw || sim.cam.pitch !== sim.pitch) sim.cam = { yaw: sim.yaw, pitch: sim.pitch, g: M3.prepara(sim.mod, { w: W, h: H, yaw: sim.yaw, pitch: sim.pitch, zoom: .78 }) };   // un po' di terreno intorno: ci cadono le ombre
      const img = M3.ombreggia(sim.cam.g, S.sole, { terreno: sim.scena && sim.scena.terreno }), cx = cv.getContext("2d"); if (cx) { cx.putImageData(new root.ImageData(img.data, W, H), 0, 0); rosa3d(cx, W, M3.orientamento(sim.yaw, sim.pitch), S.sole); }
    }
  function disegna(anima) {
    if (!el) return; const y = el.scrollTop;
    el.innerHTML = `<div class="top"><span class="marchio"><span>Foto</span></span><span class="vc"></span></div><section class="fl">${sim ? `<div class="sim">${F.htmlSimulazione(sim.id, sim.g, sim.m, versione(chiMem()) !== "tommaso", sim.v, opzSim())}</div>` : F.html(Date.now(), I, modo === "scatto" ? giornoS : sel, versione(chiMem()), { modo, luogo, ora, gps, gpsStato, aperti: [...aperti], ...cosa })}</section>`;   // v146: la simulazione del Sole sostituisce la pagina finche' non la chiudi
    const a = el.querySelector(".fl-sel [aria-selected=true]"); if (a && a.scrollIntoView) { try { a.scrollIntoView({ inline: "center", block: "nearest" }); } catch {} }
    el.scrollTop = y; aggiornaBussola(); if (sim && sim.v === "3d") disegna3d(); else if (sim) avviaMappa(); else if (modo === "mappa" && root.MappaLibera) root.MappaLibera.ridisegna(el);   // v157: la mappa libera si dipinge dopo che la pagina e' pronta   // v147: il modello 3D si dipinge dopo che la pagina e' pronta
    if (anima) entraDa = Date.now();   // un ridisegno silenzioso (la risposta del GPS) subito dopo non cancella l'entrata: la fa proseguire da dove era
    const tr = Date.now() - entraDa;
    if (tr < 1100 && movOk()) { const f = el.querySelector(".fl"); if (f && f.classList) { f.style.setProperty("--ent-t", Math.max(0, tr) + "ms"); f.classList.add("fl-ent"); root.setTimeout(() => f.classList.remove("fl-ent"), 1150 - tr); } }
  }
  /* v134 · cosa e' cambiato: i valori letti prima e dopo (stessa posizione = stesso valore), i tasti accesi prima e dopo */
  const LETTI = "[data-fs-ris] .fs-luce, [data-fc] .fc-v b, [data-fc] .fl-ps-v b, [data-fs-ris] .fs-l b";
  const lettura = () => el ? [...el.querySelectorAll(LETTI)].map(n => n.textContent) : [];
  const accesi = () => el ? new Set([...el.querySelectorAll("[data-fs-ris] [aria-pressed=true], [data-fc] [aria-pressed=true]")].map(b => { const a = [...b.attributes].find(x => x.name.indexOf("data-") === 0); return a ? a.name + "=" + a.value : ""; })) : new Set();
  function segnaCambi(prima, accPrima) {
    if (!el || !movOk()) return;
    [...el.querySelectorAll(LETTI)].forEach((n, i) => { if (prima[i] !== undefined && prima[i] !== n.textContent && n.animate) n.animate([{ opacity: .2, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE }); });
    el.querySelectorAll("[data-fs-ris] [aria-pressed=true], [data-fc] [aria-pressed=true]").forEach(b => { const a = [...b.attributes].find(x => x.name.indexOf("data-") === 0); if (a && !accPrima.has(a.name + "=" + a.value) && b.animate) b.animate([{ transform: "scale(.88)" }, { transform: "scale(1.05)", offset: .6 }, { transform: "none" }], { duration: 340, easing: EASE }); });
  }
  /* ---------- v126 · bussola: la freccia di dove guardi e le frasi «40° a destra» (il disegno si vede anche senza) ---------- */
  function aggiornaBussola() {
    const w = el && el.querySelector ? el.querySelector(".fs-dir") : null; if (!w) return;
    const b = w.querySelector("[data-fs-bussola]"), st = w.querySelector("[data-dir-stato]"), ps = w.querySelector("[data-dir-sole]"), pl = w.querySelector("[data-dir-luna]"), fr = w.querySelector("[data-dir-freccia]"), D = w.dataset, ok = bus.stato === "ok" && Number.isFinite(bus.h);
    if (b) b.setAttribute("aria-pressed", String(bus.stato === "ok" || bus.stato === "cerco"));
    if (st) st.textContent = F.MSG_BUSSOLA[bus.stato] || F.MSG_BUSSOLA.spenta;
    if (fr) { fr.toggleAttribute("hidden", !ok); if (ok) fr.setAttribute("transform", "rotate(" + bus.h.toFixed(1) + " 80 80)"); }   // toggleAttribute: su un elemento SVG la proprieta' «hidden» non esiste (scriverla non fa niente)
    if (ps) { ps.hidden = !ok; if (ok) ps.textContent = F.testoDirezione("Sole", +D.saz, +D.salt, D.ssopra === "1", bus.h); }
    if (pl) { pl.hidden = !ok; if (ok) pl.textContent = F.testoDirezione("Luna", +D.laz, +D.lalt, D.lsopra === "1", bus.h); }
  }
  function bussolaOff() {
    for (const [n, fn] of bus.ev) root.removeEventListener(n, fn, true); bus.ev = []; if (bus.t) { root.clearTimeout(bus.t); bus.t = null; }
    if (bus.stato !== "spenta") { bus.stato = "spenta"; bus.h = null; aggiornaBussola(); }
  }
  function bussolaOn() {
    const DOE = root.DeviceOrientationEvent; if (!DOE) { bus.stato = "assente"; aggiornaBussola(); return; }
    const avvia = () => {
      bussolaOff(); bus.stato = "cerco"; bus.h = null; aggiornaBussola();
      const ev = e => {   // iPhone: webkitCompassHeading; Android: evento «absolute» con alpha, beta e gamma
        let h = typeof e.webkitCompassHeading === "number" && e.webkitCompassHeading >= 0 ? e.webkitCompassHeading : (e.absolute === true ? F.rotta(e.alpha, e.beta, e.gamma) : null);
        if (!Number.isFinite(h)) return; const t = Date.now(); if (t - bus.ultimo < 80) return; bus.ultimo = t;
        bus.h = bus.h === null ? h : (bus.h + F.scarto(h, bus.h) * 0.35 + 360) % 360;   // media sul cerchio: la freccia non trema
        if (bus.stato !== "ok") { bus.stato = "ok"; if (bus.t) { root.clearTimeout(bus.t); bus.t = null; } } aggiornaBussola();
      };
      for (const n of ["deviceorientationabsolute", "deviceorientation"]) { root.addEventListener(n, ev, true); bus.ev.push([n, ev]); }
      bus.t = root.setTimeout(() => { if (bus.stato === "cerco") { bus.stato = "muto"; aggiornaBussola(); } }, 2500);
    };
    if (typeof DOE.requestPermission === "function") DOE.requestPermission().then(r => { if (r === "granted") avvia(); else { bus.stato = "negato"; aggiornaBussola(); } }, () => { bus.stato = "negato"; aggiornaBussola(); });   // iPhone: va chiamato subito, dentro il tocco
    else avvia();
  }
  /* cursore e scorciatoie ridisegnano solo il risultato (non la pagina), cosi' il cursore non perde il dito */
  function aggiornaScatto() {
    if (!el) return; const d = F.giornoScelto(Date.now(), giornoS), l = F.luogoValido(luogo, gps) ? luogo : F.luogoIniziale(d, gps, Date.now()), r = el.querySelector("[data-fs-ris]"); if (!r) return;
    const prima = lettura(), accPrima = accesi();
    r.innerHTML = F.htmlRisultatoScatto(d, l, ora, I, gps, cosa.mon); aggiornaBussola();
    const cs = el.querySelector("[data-fc]"); if (cs) cs.innerHTML = F.htmlCosaEPose(d, l, ora, { ...cosa, gps, aperti: [...aperti] }, versione(chiMem()));
    segnaCambi(prima, accPrima);
    const eo = el.querySelector("[data-fs-ora]"); if (eo) eo.textContent = F.fmtOra(ora);
    const ad = el.querySelector("[data-fs-adesso]"); if (ad) ad.setAttribute("aria-pressed", String(F.adessoVale(Date.now(), d, l, ora, gps)));   // v125: «Adesso» si accende solo quando sei sul momento attuale
    const br = el.querySelector("[data-fs-barra]");   // v121: la barra della luce e' il comando dell'ora; il segno e i valori letti dal telefono seguono
    if (br) { br.setAttribute("aria-valuenow", String(ora)); br.setAttribute("aria-valuetext", F.fmtOra(ora)); const sg = br.querySelector(".fl-segno"); if (sg) sg.style.left = F.segnoOra(ora) + "%"; }
  }
  /* v119: la posizione si chiede solo quando si apre «Il mio scatto»; serve per il Sole e la Luna di dove sei (precisione normale: bastano pochi km) e non si salva ne' si invia da nessuna parte */
  function chiediGps() {
    const nav = root.navigator; if (!nav || !nav.geolocation) { gpsStato = "no"; return; }
    if (gpsStato === "cerco") return; gpsStato = "cerco";
    try {
      nav.geolocation.getCurrentPosition(
        p => { const q = { lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5), acc: p.coords.accuracy }; if (F.gpsValido(q)) { gps = q; gpsStato = "ok"; } else { gps = null; gpsStato = "fuori"; } if (sim) aggiornaFig(true); if (modo === "luoghi") aggiornaLuoghi(); if (modo === "scatto") disegna(); },
        () => { gpsStato = "no"; if (sim) aggiornaFig(true); if (modo === "luoghi") aggiornaLuoghi(); if (modo === "scatto") disegna(); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 });
    } catch { gpsStato = "no"; }
  }
  /* v131: «Dove scattare» (pagina Giorno) segue l'orologio: il riepilogo da chiuso e il segno «Adesso» nell'elenco; cambia solo se qualcosa e' cambiato */
  /* v142 · scheda del luogo in «Dove scattare»: chiusa = l'essenziale, aperta = tutto. Si ricorda finche' l'app e' aperta (come gli accordion): «dv:<id>» dentro lo stesso insieme. */
  function apriLuogo(b) {
    const id = b.dataset.dvt, p = el.querySelector("#dvp-" + id), c = b.closest(".fl-dv-c"); if (!p) return;
    const apri = p.hidden; b.setAttribute("aria-expanded", String(apri)); if (c) c.classList.toggle("aperta", apri); if (apri) aperti.add("dv:" + id); else aperti.delete("dv:" + id);
    const lab = b.getAttribute("aria-label"); if (lab) b.setAttribute("aria-label", lab.replace(apri ? "per aprire" : "per chiudere", apri ? "per chiudere" : "per aprire"));
    if (!movOk() || !p.animate) { p.hidden = !apri; return; }
    if (p._an) { p._an.cancel(); p._an = null; }
    if (apri) { p.hidden = false; const h = p.scrollHeight; p._an = p.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 280, easing: EASE }); p._an.onfinish = () => { p._an = null; }; }
    else { const h = p.offsetHeight; p._an = p.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 220, easing: EASE }); p._an.onfinish = () => { p._an = null; p.hidden = true; }; }
    if (apri && p.querySelector) { try { root.setTimeout(() => { const r = p.getBoundingClientRect(); if (r.bottom > root.innerHeight - 90 && p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 300); } catch {} }
  }
  function aggiornaDash() {   // v137/v138: la dashboard «Adesso» segue l'orologio e le previsioni: si rifa solo se il testo e' cambiato
    const db = el && el.querySelector("[data-db]"); if (!db) return; const v = versione(chiMem());
    const nuovo = F.htmlDashboard(Date.now(), F.giornoScelto(Date.now(), null), v !== "tommaso" ? (v === "android" ? "android" : true) : false);
    if (nuovo) { const tmp = doc.createElement("template"); tmp.innerHTML = nuovo; const n = tmp.content.firstElementChild; if (n && n.textContent !== db.textContent) db.replaceWith(n); }
  }
  function aggiornaLuoghi() {   // v159: la dashboard di «Luoghi» segue l'orologio (e la posizione, se l'hai data): si rifa solo se il testo e' cambiato, con una dissolvenza leggera
    const db = el && el.querySelector("[data-lu-db]"); if (!db || sim) return; const v = versione(chiMem());
    const nuovo = F.htmlDashLuoghi(Date.now(), v !== "tommaso" ? (v === "android" ? "android" : true) : false, I, gps, gpsStato);
    if (nuovo) { const tmp = doc.createElement("template"); tmp.innerHTML = nuovo; const n = tmp.content.firstElementChild; if (n && n.textContent !== db.textContent) { db.replaceWith(n); if (movOk() && n.animate) n.animate([{ opacity: .5 }, { opacity: 1 }], { duration: 280, easing: EASE }); } }
  }
  function aggiornaDove() {
    aggiornaDash();   // v160: la dashboard si aggiorna qui; la riga che c'era dopo usava «db», una variabile che in questa funzione non esiste (errore ogni 15 secondi, e la lista «Dove scattare» non si aggiornava)
    const ul = el && el.querySelector("[data-dv-lista]"), sint = el && el.querySelector("[data-dv-sint]"); if (!ul || !sint) return;
    const t = Date.now(), d = F.giornoScelto(t, sel), cur = el.querySelector(".fl-sel [aria-selected=true]");
    if (cur && cur.dataset.fl && cur.dataset.fl !== d) { disegna(); return; }   // passata la mezzanotte (e non hai scelto un giorno a mano) la pagina intera passa al giorno nuovo: mai due giorni insieme
    const vv = versione(chiMem()), gen = vv === "android" ? "android" : vv === "generica";
    const s = F.sintesiDove(d, t), h = F.htmlDoveLista(d, t, [...aperti], gen); if (sint.textContent !== s) sint.textContent = s;
    const tmp = doc.createElement("template"); tmp.innerHTML = h; if (h && tmp.innerHTML !== ul.outerHTML) ul.outerHTML = h;
  }
  API.mount = e => {
    el = e; el.classList.add("sp");
    if (root.MappaLibera) root.MappaLibera.collega(el);   // v157: i gesti e i comandi della «Mappa» libera
    if (root.MappaZoom) {   /* v156: pizzico, doppio tocco, spostamento e tasti + / - / mappa intera: sono quelli della mappa del Diario; qui in piu' la scala dei metri */
      root.MappaZoom.collega(el);
      root.MappaZoom.suZoom = (box, v) => { if (!box.hasAttribute || !box.hasAttribute("data-sim-cornice") || !root.Mappa) return; const sc = root.Mappa.scala(Number(box.dataset.raggio), box.clientWidth, v.z), s = box.querySelector("[data-sim-scala]"); if (sc && s) { s.querySelector("span").textContent = sc.testo; s.querySelector("i").style.width = sc.px.toFixed(1) + "px"; } };
    }
    el.addEventListener("error", ev => { const t = ev.target; if (t && t.classList && t.classList.contains("tl")) { const n = el.querySelector("[data-sim-offline]"); if (n) n.hidden = false; } }, true);   // le tessere non si caricano (niente rete o server lento)
    el.addEventListener("load", ev => { const t = ev.target; if (t && t.classList && t.classList.contains("tl")) { const n = el.querySelector("[data-sim-offline]"); if (n) n.hidden = true; } }, true);
    /* v134 · accordion: si aprono e chiudono scorrendo (l'altezza, con il contenuto che sfuma); senza animazioni resta il comportamento normale di <details> */
    el.addEventListener("click", ev => {
      const s = ev.target && ev.target.closest ? ev.target.closest("details[data-acc] > summary") : null; if (!s) return;
      const det = s.parentNode, c = det.querySelector(".fl-acc-c"); if (!c || !c.animate || !movOk()) return; ev.preventDefault();
      if (det._an) { det._an.cancel(); det._an = null; c.style.overflow = ""; if (det.classList.contains("chiude")) { det.classList.remove("chiude"); return; } }
      const fine = fn => { c.style.overflow = "hidden"; const a = det._an = c.animate(fn.k, { duration: fn.ms, easing: EASE }); a.onfinish = () => { if (det._an === a) { det._an = null; c.style.overflow = ""; fn.dopo(); } }; };
      if (det.open) { const h = c.offsetHeight; det.classList.add("chiude"); fine({ ms: 240, k: [{ height: h + "px", paddingBottom: "16px", opacity: 1 }, { height: "0px", paddingBottom: "0px", opacity: 0 }], dopo: () => { det.open = false; det.classList.remove("chiude"); } }); }
      else { det.open = true; det.classList.add("apre"); const h = c.scrollHeight; root.setTimeout(() => det.classList.remove("apre"), 900); fine({ ms: 320, k: [{ height: "0px", paddingBottom: "0px", opacity: 0 }, { height: h + "px", paddingBottom: "16px", opacity: 1 }], dopo: () => {} }); }
    });
    el.addEventListener("click", ev => {
      const t = ev.target.closest ? ev.target : null; if (!t) return;

      /* v146: simulazione del Sole di un luogo (pianta + ora + facce in luce) */
      const sa = t.closest("[data-sim]"); if (sa) { sim = { id: sa.dataset.sim, g: sa.dataset.simG, m: undefined, y: el.scrollTop, v: "pianta", pv: null, nuova: true, zoomDiario: root.MappaZoom ? root.MappaZoom.stato() : null }; if (F.haMappaSim(sim.id, rete())) chiediGps(); disegna(true); el.scrollTop = 0; try { root.scrollTo(0, 0); } catch {} return; }
      if (sim) {
        if (t.closest("[data-sim-chiudi]")) { const y = sim.y; rilascia(); sim = null; disegna(false); el.scrollTop = y || 0; return; }
        const sv = t.closest("[data-sim-scatto]"); if (sv) { const mm = simM(); rilascia(); sim = null; modo = "scatto"; luogo = sv.dataset.sl; giornoS = sv.dataset.sg; ora = mm; cosa = { ...cosa, mon: sv.dataset.sid || undefined }; if (sv.dataset.ss) cosa = { ...cosa, man: undefined, scenario: sv.dataset.ss, ndFattore: undefined, ndTempo: undefined }; chiediGps(); disegna(true); el.scrollTop = 0; try { root.scrollTo(0, 0); } catch {} return; }
        const vi = t.closest("[data-sim-vista]"); if (vi) { if (vi.dataset.simVista === "3d" && !F.ha3D(sim.id)) return; sim.m = simM(); sim.v = vi.dataset.simVista === "3d" ? "3d" : "pianta"; disegna(false); return; }
        const gi = t.closest("[data-sim-gira]"); if (gi) { sim.yaw = ((sim.yaw === undefined ? 180 : sim.yaw) + Number(gi.dataset.simGira) + 360) % 360; disegna3d(); return; }
        const pb = t.closest("[data-sim-pv],[data-sim-pvl]");
        if (pb) { const i = Number(pb.dataset.simPv !== undefined ? pb.dataset.simPv : pb.dataset.simPvl); sim.pv = sim.pv === i ? null : i; aggiornaFig(true); aggiornaDet();
          if (sim.pv !== null && root.MappaZoom) { const bx = el.querySelector("[data-sim-cornice]"), fp = F.frazionePunto(sim.id, i); if (bx && fp) root.MappaZoom.mostra(bx, fp.fx, fp.fy); }   // se il punto e' fuori dalla cornice, la mappa si sposta (lo zoom resta)
          return; }
        const pa = t.closest("[data-sim-passo]"); if (pa) { simImposta(Number(pa.dataset.simPasso) + simM(), true); return; }
        const fa = t.closest("[data-sim-fascia]"); if (fa) { simImposta(Number(fa.dataset.simFascia), true); return; }
        if (t.closest("[data-sim-adesso]")) { simImposta(F.oraAttuale(), true); return; }
        return;
      }
      const m = t.closest("[data-fm]"); if (m) { modo = m.dataset.fm === "scatto" ? "scatto" : m.dataset.fm === "luoghi" ? "luoghi" : m.dataset.fm === "mappa" ? "mappa" : "giorno"; if (modo === "scatto") { if (ora === null) ora = F.oraAttuale(); chiediGps(); } else bussolaOff(); if (modo === "luoghi" && ![...aperti].some(k => k.indexOf("lu:") === 0)) aperti.add("lu:" + F.giornoLuoghiIniziale(Date.now())); disegna(true); return; }   // v145: «Luoghi»: si apre il giorno di oggi (o il primo)
      if (t.closest("[data-fl-now]")) { sel = null; disegna(true); return; }   // v137: «Adesso» = nessun giorno scelto = dashboard
      const dbs = t.closest("[data-db-scatto]"); if (dbs) {   // v137: un elemento della dashboard porta in «Il mio scatto» a quel momento (o a quell'ora, per il conto alla rovescia)
        const sc2 = dbs.dataset.dbS; cosa = { ...cosa, mon: undefined }; modo = "scatto"; luogo = dbs.dataset.dbL || null; giornoS = dbs.dataset.dbG || null; ora = dbs.dataset.dbO !== undefined ? Number(dbs.dataset.dbO) : F.oraAttuale();
        cosa = sc2 ? { ...cosa, man: undefined, scenario: sc2, ndFattore: undefined, ndTempo: undefined } : cosa; chiediGps(); disegna(true); el.scrollTop = 0; try { root.scrollTo(0, 0); } catch {} return; }
      const dba = t.closest("[data-db-acc]"); if (dba) {   // v137: apre l'accordion giusto e ci scorre
        const k = dba.dataset.dbAcc, det = el.querySelector('details[data-acc="' + k + '"]'); if (det) { if (!det.open) { const s = det.querySelector("summary"); if (s) s.click(); } try { det.scrollIntoView({ block: "start", behavior: "smooth" }); } catch {} } return; }
      const g = t.closest("[data-fl]"); if (g) { sel = g.dataset.fl; luogo = null; if (modo === "scatto" && ora === null) ora = F.oraAttuale(); disegna(true); return; }   // un altro giorno: il luogo torna quello del giorno, l'ora resta
      const lg = t.closest("[data-lu-gps]"); if (lg) { lg.setAttribute("aria-busy", "true"); lg.classList.add("cerca"); chiediGps(); return; }   // v159: le distanze dalla tua posizione solo se le chiedi
      const dt = t.closest("[data-dvt]"); if (dt) { apriLuogo(dt); return; }   // v142: la scheda del luogo si apre e si chiude
      const dv = t.closest("[data-dv]"); if (dv) { modo = "scatto"; luogo = dv.dataset.dvL; giornoS = dv.dataset.dvG; ora = Number(dv.dataset.dvO); cosa = { ...cosa, mon: dv.dataset.dvId || undefined }; if (dv.dataset.dvS) cosa = { ...cosa, man: undefined, scenario: dv.dataset.dvS, ndFattore: undefined, ndTempo: undefined }; chiediGps(); disegna(true); el.scrollTop = 0; try { root.scrollTo(0, 0); } catch {} return; }   // v128: un luogo del giorno porta a «Il mio scatto» alla sua ora
      const bu = t.closest("[data-fs-bussola]"); if (bu) { if (bus.stato === "ok" || bus.stato === "cerco") bussolaOff(); else bussolaOn(); return; }   // v126
      const adesso = t.closest("[data-fs-adesso]"); if (adesso) { cosa = { ...cosa, mon: undefined }; ora = F.oraAttuale(); giornoS = null; luogo = null; chiediGps(); disegna(true); return; }   // v125: torna a ora, giorno e luogo di adesso (e rilegge la posizione, se ti sei spostato)
      const va = t.closest("[data-fs-vai]"); if (va) { ora = Number(va.dataset.fsVai); const dd = va.dataset.fsVaig, l = F.luogoValido(luogo, gps) ? luogo : F.luogoIniziale(F.giornoScelto(Date.now(), giornoS), gps, Date.now()); if (dd && F.giorniDi(l).includes(dd)) giornoS = dd; disegna(true); return; }   // v124: il conto alla rovescia porta all'ora dell'evento
      const pa = t.closest("[data-fs-passo]"); if (pa) { if (ev.detail === 0) passo(Number(pa.dataset.fsPasso)); return; }   // detail 0 = da tastiera; col dito il passo parte da pointerdown (e si ripete tenendo premuto)
      const pr = t.closest("[data-fc-par]"); if (pr) { cosa = { ...cosa, par: pr.dataset.fcPar }; aggiornaScatto(); return; }   // v136: quale dei tre valori cambi
      const pa2 = t.closest("[data-fc-pas]"); if (pa2) {   // v136: un passo di 1/3 di stop (+ = piu' luce) sul valore scelto; parte dai valori consigliati
        const v = el.querySelector(".fc-v"); if (v && v.dataset) { const cur = { f: +v.dataset.f, t: +v.dataset.t, iso: +v.dataset.iso }, par = cosa.par || "t"; cosa = { ...cosa, man: F.passoManuale(cur, par, Number(pa2.dataset.fcPas) > 0 ? 1 : -1, +v.dataset.fmin) }; aggiornaScatto(); } return; }
      const ze = t.closest("[data-fc-zero]"); if (ze) { const v = el.querySelector(".fc-v"), [p, val] = ze.dataset.fcZero.split(":"); if (v && v.dataset && ["f", "t", "iso"].includes(p) && Number.isFinite(+val)) { cosa = { ...cosa, par: p, man: { f: +v.dataset.f, t: +v.dataset.t, iso: +v.dataset.iso, [p]: +val } }; aggiornaScatto(); } return; }
      if (t.closest("[data-fc-auto]")) { cosa = { ...cosa, man: undefined }; aggiornaScatto(); return; }
      const sc = t.closest("[data-fc-sc]"); if (sc) { cosa = { ...cosa, man: undefined, scenario: sc.dataset.fcSc, obiettivo: undefined, distanza: undefined, focale: undefined, ndFattore: undefined, ndTempo: undefined }; aggiornaScatto(); return; }   // un altro scenario: l'obiettivo torna quello consigliato
      const di = t.closest("[data-fc-dist]"); if (di) { cosa = { ...cosa, distanza: Number(di.dataset.fcDist) }; aggiornaScatto(); return; }   // v127: distanza del soggetto
      const fo = t.closest("[data-fc-foc]"); if (fo) { cosa = { ...cosa, focale: Number(fo.dataset.fcFoc) }; aggiornaScatto(); return; }   // v127: focale del 70-180
      const co = t.closest("[data-fc-coc]"); if (co) { cosa = { ...cosa, coc: co.dataset.fcCoc === "pix" ? "pix" : "norm" }; aggiornaScatto(); return; }
      const nf = t.closest("[data-fc-ndf]"); if (nf) { cosa = { ...cosa, ndFattore: Number(nf.dataset.fcNdf) }; aggiornaScatto(); return; }   // v133: valore del filtro ND scelto
      const po = t.closest("[data-pose]"); if (po) {   // v133: una posa di «Le tue pose» (solo in «Il mio scatto»): sceglie lo scenario e porta alla scheda; i valori scelti a mano si azzerano
        const scen = po.dataset.pose, c = el.querySelector(".fc-scuro"); cosa = { ...cosa, man: undefined, scenario: scen, obiettivo: undefined, distanza: undefined, focale: undefined, ndFattore: undefined, ndTempo: undefined }; aggiornaScatto();
        if (c && c.scrollIntoView) { try { c.scrollIntoView({ block: "start", behavior: "smooth" }); } catch {} } return; }
      const nt = t.closest("[data-fc-ndt]"); if (nt) { cosa = { ...cosa, ndTempo: Number(nt.dataset.fcNdt), ndFattore: undefined }; aggiornaScatto(); return; }
      const st = t.closest("[data-fc-set]"); if (st) { cosa = { ...cosa, setup: st.dataset.fcSet }; aggiornaScatto(); return; }
      const ob = t.closest("[data-fc-obi]"); if (ob) { cosa = { ...cosa, obiettivo: ob.dataset.fcObi, focale: undefined }; aggiornaScatto(); }
    });

    /* v146: l'ora della simulazione: si cambia senza ridisegnare la pagina (cosi' il cursore non si interrompe) */
    function simImposta(m, ancheCursore) {
      if (!sim || !el) return; m = Math.max(0, Math.min(1435, Math.round(m / 5) * 5)); sim.m = m;
      const r = el.querySelector("[data-sim-r]"), fig = el.querySelector("[data-sim-fig]"), det = el.querySelector("[data-sim-det]"); if (!r || !fig || !det) return;
      if (ancheCursore) r.value = String(m); r.setAttribute("aria-valuetext", F.fmt ? F.fmt(m) : String(m));
      if (sim.v === "3d") { const po = el.querySelector("[data-sim-ora]"); if (po) po.innerHTML = F.htmlSimOra(sim.id, sim.g, m); disegna3d(); } else aggiornaFig();
      det.innerHTML = F.htmlSimDet(sim.id, sim.g, m, versione(chiMem()) !== "tommaso", opzSim());
    }

    /* v147: modello 3D di un luogo: si dipinge su un canvas con il motore software di modello3d.js; la camera (prepara) si rifa solo se giri, l'ora cambia solo luce e ombre (ombreggia) */
    let drag = null, rafId = 0;
    el.addEventListener("pointerdown", ev => { const cv = ev.target && ev.target.closest ? ev.target.closest("[data-sim-cv]") : null; if (!cv || !sim) return; if (sim.yaw === undefined) { sim.yaw = 180; sim.pitch = 30; } drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, yaw: sim.yaw, pitch: sim.pitch }; try { cv.setPointerCapture(ev.pointerId); } catch {} });
    el.addEventListener("pointermove", ev => { if (!drag || !sim) return; if (ev.pointerId !== drag.id || (ev.pointerType === "mouse" && ev.buttons === 0) || !(ev.target && ev.target.closest && ev.target.closest("[data-sim-cv]"))) { drag = null; return; }   // v153: ruota solo il dito che ha toccato il disegno; se il rilascio si e' perso, qualsiasi altro movimento (il cursore dell'ora) NON ruota il modello
      sim.yaw = ((drag.yaw - (ev.clientX - drag.x) * 0.6) % 360 + 360) % 360; sim.pitch = Math.max(8, Math.min(80, drag.pitch + (ev.clientY - drag.y) * 0.3)); if (!rafId) rafId = root.requestAnimationFrame(() => { rafId = 0; disegna3d(); }); });
    const fineDrag = () => { const era = drag; drag = null; if (era && sim) disegna3d(); };   // al rilascio l'ultimo fotogramma e' sempre dipinto
    el.addEventListener("pointerup", fineDrag); el.addEventListener("pointercancel", fineDrag); el.addEventListener("lostpointercapture", fineDrag);
    el.addEventListener("input", ev => { const t = ev.target; if (sim && t && t.matches && t.matches("[data-sim-r]")) { drag = null; simImposta(Number(t.value), false); } });
    el.addEventListener("change", ev => {
      const t = ev.target; if (!t || !t.matches) return;
      if (t.matches("[data-fs=luogo]")) { cosa = { ...cosa, mon: undefined }; luogo = t.value; giornoS = F.giornoPerLuogo(luogo, Date.now()); disegna(true); }
      else if (t.matches("[data-fs=giorno]")) { giornoS = t.value; disegna(true); }
      else if (t.matches("[data-fc-cav]")) { cosa = { ...cosa, cavalletto: t.checked }; aggiornaScatto(); }
      else if (t.matches("[data-fc-nd]")) { cosa = { ...cosa, nd: t.checked }; aggiornaScatto(); }
    });
    /* v121: l'ora si sceglie sulla barra: un tocco la imposta, trascinando in orizzontale la segue; la pagina continua a scorrere in verticale (touch-action: pan-y).
       I due tasti − e + spostano di 5 minuti (tenendoli premuti si ripete). */
    let dr = null, rip = null;
    const dalla = (b, x) => { const r = b.getBoundingClientRect(); return Math.min(1440 - F.PASSO, Math.max(0, Math.round((x - r.left) / Math.max(1, r.width) * 1440 / F.PASSO) * F.PASSO)); };
    const imposta = m => { if (m !== ora) { ora = m; aggiornaScatto(); } };
    const passo = dm => imposta(Math.min(1440 - F.PASSO, Math.max(0, (Number.isFinite(ora) ? ora : F.oraAttuale()) + dm)));
    const ferma = () => { if (rip) { root.clearTimeout(rip.t); root.clearInterval(rip.i); rip = null; } };
    el.addEventListener("pointerdown", ev => {
      const t = ev.target && ev.target.closest ? ev.target : null; if (!t) return;
      const b = t.closest("[data-fs-barra]"); if (b) { dr = { id: ev.pointerId, b, x0: ev.clientX, y0: ev.clientY, mosso: false }; return; }
      const pa = t.closest("[data-fs-passo]"); if (pa) { const dm = Number(pa.dataset.fsPasso); passo(dm); ferma(); rip = { t: root.setTimeout(() => { rip.i = root.setInterval(() => passo(dm), 90); }, 450) }; }
    });
    el.addEventListener("pointermove", ev => {
      if (!dr || ev.pointerId !== dr.id) return;
      if (!dr.mosso) { if (Math.abs(ev.clientX - dr.x0) < 6 || Math.abs(ev.clientX - dr.x0) < Math.abs(ev.clientY - dr.y0)) return; dr.mosso = true; dr.b.classList.add("trascina"); try { dr.b.setPointerCapture(ev.pointerId); } catch {} }
      imposta(dalla(dr.b, ev.clientX));
    });
    el.addEventListener("pointerup", ev => { ferma(); if (dr && ev.pointerId === dr.id) { if (!dr.mosso) imposta(dalla(dr.b, ev.clientX)); dr.b.classList.remove("trascina"); dr = null; } });
    el.addEventListener("pointercancel", () => { ferma(); if (dr) dr.b.classList.remove("trascina"); dr = null; });
    /* v124: il conto alla rovescia si aggiorna da solo ogni 15 secondi (solo quella riga, mai la pagina: il dito sulla barra non si perde) */
    const giro = root.setInterval(() => {
      if (!el || !el.isConnected || doc.hidden) return; if (modo === "giorno") { aggiornaDove(); return; } if (modo === "luoghi") { aggiornaLuoghi(); return; } if (modo !== "scatto") return; const w = el.querySelector("[data-fs-tra-w]"); if (!w) return;
      const d = F.giornoScelto(Date.now(), giornoS), l = F.luogoValido(luogo, gps) ? luogo : F.luogoIniziale(d, gps, Date.now()), h = F.htmlTra(Date.now(), l, gps); if (w.innerHTML !== h) w.innerHTML = h;
      const ad = el.querySelector("[data-fs-adesso]"); if (ad) ad.setAttribute("aria-pressed", String(F.adessoVale(Date.now(), d, l, ora, gps)));   // v125: passati 5 minuti si spegne da solo
    }, 15000); if (giro && giro.unref) giro.unref();
    el.addEventListener("toggle", ev => { const t = ev.target; if (t && t.matches && t.matches("details[data-acc]")) { if (t.open) aperti.add(t.dataset.acc); else aperti.delete(t.dataset.acc); } }, true);   // v131: «toggle» non risale: si ascolta in cattura
    el.addEventListener("keydown", ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest("[data-fs-barra]") : null; if (!b) return;
      const k = ev.key, dm = k === "ArrowRight" || k === "ArrowUp" ? F.PASSO : k === "ArrowLeft" || k === "ArrowDown" ? -F.PASSO : k === "PageUp" ? 60 : k === "PageDown" ? -60 : 0;
      if (dm) { ev.preventDefault(); passo(dm); } else if (k === "Home") { ev.preventDefault(); imposta(0); } else if (k === "End") { ev.preventDefault(); imposta(1440 - F.PASSO); }
    });
    disegna();
  };
  if (root.Meteo && root.Meteo.onCambia) root.Meteo.onCambia(() => { if (!el || !el.isConnected || doc.hidden) return; aggiornaDash(); if (modo === "scatto") aggiornaScatto(); });   // v138: sono arrivate (o sono cambiate) le previsioni
  doc.addEventListener("sezione", e => { if (e.detail !== "foto") bussolaOff(); });   // v126: fuori da Foto il sensore si spegne
  doc.addEventListener("visibilitychange", () => { if (doc.hidden) bussolaOff(); });
  doc.addEventListener("chi-cambiato", () => { if (el) disegna(); });   // se cambi nome in «Chi sei?» la pagina si rifa
  doc.addEventListener("sezione", e => { if (e.detail === "foto") { sim = null; sel = null; modo = "giorno"; luogo = null; ora = null; cosa = {}; giornoS = null; disegna(true); } });   // ogni volta che si entra riparte da oggi
}
if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.FotoUI = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
