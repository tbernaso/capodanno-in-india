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
  let el = null, sel = null, modo = "giorno", luogo = null, ora = null, cosa = {};   // v110: «Il mio scatto» = modo + luogo + ora scelti (in memoria, si azzerano quando si entra in Foto)
  const chiMem = () => { try { return root.localStorage.getItem("chi") || ""; } catch { return ""; } };
  const I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;   // icone dell'app (le stesse della barra)
  function disegna() {
    if (!el) return; const y = el.scrollTop;
    el.innerHTML = `<div class="top"><span class="marchio"><span>Foto</span></span><span class="vc"></span></div><section class="fl">${F.html(Date.now(), I, sel, versione(chiMem()), { modo, luogo, ora, ...cosa })}</section>`;
    const a = el.querySelector(".fl-sel [aria-selected=true]"); if (a && a.scrollIntoView) { try { a.scrollIntoView({ inline: "center", block: "nearest" }); } catch {} }
    el.scrollTop = y;
  }
  /* cursore e scorciatoie ridisegnano solo il risultato (non la pagina), cosi' il cursore non perde il dito */
  function aggiornaScatto() {
    if (!el) return; const d = F.giornoScelto(Date.now(), sel), l = luogo || F.luogoDelGiorno(d), r = el.querySelector("[data-fs-ris]"); if (!r) return;
    r.innerHTML = F.htmlRisultatoScatto(d, l, ora, I);
    const cs = el.querySelector("[data-fc]"); if (cs) cs.innerHTML = F.htmlCosaScatto(d, l, ora, cosa, versione(chiMem()));
    const eo = el.querySelector("[data-fs-ora]"); if (eo) eo.textContent = F.fmtOra(ora);
    const rg = el.querySelector("[data-fs=ora]"); if (rg && Number(rg.value) !== ora) rg.value = String(ora);   // v111: la manopola segue anche le scorciatoie
    el.querySelectorAll("[data-fs-sc]").forEach(b => b.setAttribute("aria-pressed", String(Number(b.dataset.fsSc) === ora)));
  }
  API.mount = e => {
    el = e; el.classList.add("sp");
    el.addEventListener("click", ev => {
      const t = ev.target.closest ? ev.target : null; if (!t) return;
      const m = t.closest("[data-fm]"); if (m) { modo = m.dataset.fm === "scatto" ? "scatto" : "giorno"; if (modo === "scatto" && ora === null) ora = F.oraAttuale(); disegna(); return; }
      const g = t.closest("[data-fl]"); if (g) { sel = g.dataset.fl; luogo = null; if (modo === "scatto" && ora === null) ora = F.oraAttuale(); disegna(); return; }   // un altro giorno: il luogo torna quello del giorno, l'ora resta
      const s = t.closest("[data-fs-sc]"); if (s) { ora = Number(s.dataset.fsSc); aggiornaScatto(); return; }
      const sc = t.closest("[data-fc-sc]"); if (sc) { cosa = { ...cosa, scenario: sc.dataset.fcSc, obiettivo: undefined }; aggiornaScatto(); return; }   // un altro scenario: l'obiettivo torna quello consigliato
      const st = t.closest("[data-fc-set]"); if (st) { cosa = { ...cosa, setup: st.dataset.fcSet }; aggiornaScatto(); return; }
      const ob = t.closest("[data-fc-obi]"); if (ob) { cosa = { ...cosa, obiettivo: ob.dataset.fcObi }; aggiornaScatto(); }
    });
    el.addEventListener("change", ev => {
      const t = ev.target; if (!t || !t.matches) return;
      if (t.matches("[data-fs=luogo]")) { luogo = t.value; disegna(); }
      else if (t.matches("[data-fc-cav]")) { cosa = { ...cosa, cavalletto: t.checked }; aggiornaScatto(); }
      else if (t.matches("[data-fc-nd]")) { cosa = { ...cosa, nd: t.checked }; aggiornaScatto(); }
    });
    el.addEventListener("input", ev => { const t = ev.target; if (t && t.matches && t.matches("[data-fs=ora]")) { ora = Number(t.value); aggiornaScatto(); } });
    disegna();
  };
  doc.addEventListener("chi-cambiato", () => { if (el) disegna(); });   // se cambi nome in «Chi sei?» la pagina si rifa
  doc.addEventListener("sezione", e => { if (e.detail === "foto") { sel = null; modo = "giorno"; luogo = null; ora = null; cosa = {}; disegna(); } });   // ogni volta che si entra riparte da oggi
}
if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.FotoUI = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
