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
  let el = null, sel = null, modo = "giorno", luogo = null, ora = null, cosa = {}, giornoS = null, gps = null, gpsStato = "";
  const bus = { stato: "spenta", h: null, ev: [], t: null, ultimo: 0 };   // v126: bussola (solo in memoria)   // v110: «Il mio scatto» = modo + luogo + ora scelti (in memoria, si azzerano quando si entra in Foto)
  const chiMem = () => { try { return root.localStorage.getItem("chi") || ""; } catch { return ""; } };
  const I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;   // icone dell'app (le stesse della barra)
  function disegna() {
    if (!el) return; const y = el.scrollTop;
    el.innerHTML = `<div class="top"><span class="marchio"><span>Foto</span></span><span class="vc"></span></div><section class="fl">${F.html(Date.now(), I, modo === "scatto" ? giornoS : sel, versione(chiMem()), { modo, luogo, ora, gps, gpsStato, ...cosa })}</section>`;
    const a = el.querySelector(".fl-sel [aria-selected=true]"); if (a && a.scrollIntoView) { try { a.scrollIntoView({ inline: "center", block: "nearest" }); } catch {} }
    el.scrollTop = y; aggiornaBussola();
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
    if (!el) return; const d = F.giornoScelto(Date.now(), giornoS), l = F.luogoValido(luogo, gps) ? luogo : F.luogoIniziale(d, gps), r = el.querySelector("[data-fs-ris]"); if (!r) return;
    r.innerHTML = F.htmlRisultatoScatto(d, l, ora, I, gps); aggiornaBussola();
    const cs = el.querySelector("[data-fc]"); if (cs) cs.innerHTML = F.htmlCosaScatto(d, l, ora, { ...cosa, gps }, versione(chiMem()));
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
        p => { const q = { lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5), acc: p.coords.accuracy }; if (F.gpsValido(q)) { gps = q; gpsStato = "ok"; } else { gps = null; gpsStato = "fuori"; } if (modo === "scatto") disegna(); },
        () => { gpsStato = "no"; if (modo === "scatto") disegna(); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 });
    } catch { gpsStato = "no"; }
  }
  API.mount = e => {
    el = e; el.classList.add("sp");
    el.addEventListener("click", ev => {
      const t = ev.target.closest ? ev.target : null; if (!t) return;
      const m = t.closest("[data-fm]"); if (m) { modo = m.dataset.fm === "scatto" ? "scatto" : "giorno"; if (modo === "scatto") { if (ora === null) ora = F.oraAttuale(); chiediGps(); } else bussolaOff(); disegna(); return; }
      const g = t.closest("[data-fl]"); if (g) { sel = g.dataset.fl; luogo = null; if (modo === "scatto" && ora === null) ora = F.oraAttuale(); disegna(); return; }   // un altro giorno: il luogo torna quello del giorno, l'ora resta
      const dv = t.closest("[data-dv]"); if (dv) { modo = "scatto"; luogo = dv.dataset.dvL; giornoS = dv.dataset.dvG; ora = Number(dv.dataset.dvO); chiediGps(); disegna(); el.scrollTop = 0; try { root.scrollTo(0, 0); } catch {} return; }   // v128: un luogo del giorno porta a «Il mio scatto» alla sua ora
      const bu = t.closest("[data-fs-bussola]"); if (bu) { if (bus.stato === "ok" || bus.stato === "cerco") bussolaOff(); else bussolaOn(); return; }   // v126
      const adesso = t.closest("[data-fs-adesso]"); if (adesso) { ora = F.oraAttuale(); giornoS = null; luogo = null; chiediGps(); disegna(); return; }   // v125: torna a ora, giorno e luogo di adesso (e rilegge la posizione, se ti sei spostato)
      const va = t.closest("[data-fs-vai]"); if (va) { ora = Number(va.dataset.fsVai); const dd = va.dataset.fsVaig, l = F.luogoValido(luogo, gps) ? luogo : F.luogoIniziale(F.giornoScelto(Date.now(), giornoS), gps); if (dd && F.giorniDi(l).includes(dd)) giornoS = dd; disegna(); return; }   // v124: il conto alla rovescia porta all'ora dell'evento
      const pa = t.closest("[data-fs-passo]"); if (pa) { if (ev.detail === 0) passo(Number(pa.dataset.fsPasso)); return; }   // detail 0 = da tastiera; col dito il passo parte da pointerdown (e si ripete tenendo premuto)
      const sc = t.closest("[data-fc-sc]"); if (sc) { cosa = { ...cosa, scenario: sc.dataset.fcSc, obiettivo: undefined, distanza: undefined, focale: undefined }; aggiornaScatto(); return; }   // un altro scenario: l'obiettivo torna quello consigliato
      const di = t.closest("[data-fc-dist]"); if (di) { cosa = { ...cosa, distanza: Number(di.dataset.fcDist) }; aggiornaScatto(); return; }   // v127: distanza del soggetto
      const fo = t.closest("[data-fc-foc]"); if (fo) { cosa = { ...cosa, focale: Number(fo.dataset.fcFoc) }; aggiornaScatto(); return; }   // v127: focale del 70-180
      const co = t.closest("[data-fc-coc]"); if (co) { cosa = { ...cosa, coc: co.dataset.fcCoc === "pix" ? "pix" : "norm" }; aggiornaScatto(); return; }
      const nt = t.closest("[data-fc-ndt]"); if (nt) { cosa = { ...cosa, ndTempo: Number(nt.dataset.fcNdt) }; aggiornaScatto(); return; }
      const st = t.closest("[data-fc-set]"); if (st) { cosa = { ...cosa, setup: st.dataset.fcSet }; aggiornaScatto(); return; }
      const ob = t.closest("[data-fc-obi]"); if (ob) { cosa = { ...cosa, obiettivo: ob.dataset.fcObi, focale: undefined }; aggiornaScatto(); }
    });
    el.addEventListener("change", ev => {
      const t = ev.target; if (!t || !t.matches) return;
      if (t.matches("[data-fs=luogo]")) { luogo = t.value; giornoS = F.giornoPerLuogo(luogo, Date.now()); disegna(); }
      else if (t.matches("[data-fs=giorno]")) { giornoS = t.value; disegna(); }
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
      if (!dr.mosso) { if (Math.abs(ev.clientX - dr.x0) < 6 || Math.abs(ev.clientX - dr.x0) < Math.abs(ev.clientY - dr.y0)) return; dr.mosso = true; try { dr.b.setPointerCapture(ev.pointerId); } catch {} }
      imposta(dalla(dr.b, ev.clientX));
    });
    el.addEventListener("pointerup", ev => { ferma(); if (dr && ev.pointerId === dr.id) { if (!dr.mosso) imposta(dalla(dr.b, ev.clientX)); dr = null; } });
    el.addEventListener("pointercancel", () => { ferma(); dr = null; });
    /* v124: il conto alla rovescia si aggiorna da solo ogni 15 secondi (solo quella riga, mai la pagina: il dito sulla barra non si perde) */
    const giro = root.setInterval(() => {
      if (!el || !el.isConnected || modo !== "scatto" || doc.hidden) return; const w = el.querySelector("[data-fs-tra-w]"); if (!w) return;
      const d = F.giornoScelto(Date.now(), giornoS), l = F.luogoValido(luogo, gps) ? luogo : F.luogoIniziale(d, gps), h = F.htmlTra(Date.now(), l, gps); if (w.innerHTML !== h) w.innerHTML = h;
      const ad = el.querySelector("[data-fs-adesso]"); if (ad) ad.setAttribute("aria-pressed", String(F.adessoVale(Date.now(), d, l, ora, gps)));   // v125: passati 5 minuti si spegne da solo
    }, 15000); if (giro && giro.unref) giro.unref();
    el.addEventListener("keydown", ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest("[data-fs-barra]") : null; if (!b) return;
      const k = ev.key, dm = k === "ArrowRight" || k === "ArrowUp" ? F.PASSO : k === "ArrowLeft" || k === "ArrowDown" ? -F.PASSO : k === "PageUp" ? 60 : k === "PageDown" ? -60 : 0;
      if (dm) { ev.preventDefault(); passo(dm); } else if (k === "Home") { ev.preventDefault(); imposta(0); } else if (k === "End") { ev.preventDefault(); imposta(1440 - F.PASSO); }
    });
    disegna();
  };
  doc.addEventListener("sezione", e => { if (e.detail !== "foto") bussolaOff(); });   // v126: fuori da Foto il sensore si spegne
  doc.addEventListener("visibilitychange", () => { if (doc.hidden) bussolaOff(); });
  doc.addEventListener("chi-cambiato", () => { if (el) disegna(); });   // se cambi nome in «Chi sei?» la pagina si rifa
  doc.addEventListener("sezione", e => { if (e.detail === "foto") { sel = null; modo = "giorno"; luogo = null; ora = null; cosa = {}; giornoS = null; disegna(); } });   // ogni volta che si entra riparte da oggi
}
if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.FotoUI = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
