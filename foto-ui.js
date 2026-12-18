/* foto-ui.js · la pagina «Foto» nella barra in basso: luce, Luna e cielo buio di ogni giorno (i calcoli stanno in fotoluce.js).
   La vedono i tre viaggiatori, mai l'account ospite; l'attrezzatura (Z7 II, obiettivi, ND, cavalletto) solo se su questo telefono hai scelto «Tommaso» in «Chi sei?». Nella pagina non c'e' niente di riservato. */
(function (root) {
"use strict";
/* v101: la pagina Foto la vedono i tre viaggiatori (non l'ospite). La versione con l'attrezzatura (Z7 II, obiettivi, ND, cavalletto) e' solo per Tommaso; per gli altri e chi non ha scelto un nome: versione generica per iPhone. */
const PERSONE = ["tommaso", "giuditta", "davide"];
const visibile = (chi, ospite) => !ospite;
const versione = chi => chi === "tommaso" ? "tommaso" : "generica";
const API = { visibile, versione, PERSONE };
function avvia() {
  const F = root.FotoLuce, doc = root.document; if (!F || !doc) return;
  let el = null, sel = null;
  const chiMem = () => { try { return root.localStorage.getItem("chi") || ""; } catch { return ""; } };
  const I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;   // icone dell'app (le stesse della barra)
  function disegna() {
    if (!el) return; const y = el.scrollTop;
    el.innerHTML = `<div class="top"><span class="marchio"><span>Foto</span></span><span class="vc"></span></div><section class="fl">${F.html(Date.now(), I, sel, versione(chiMem()))}</section>`;
    const a = el.querySelector(".fl-sel [aria-selected=true]"); if (a && a.scrollIntoView) { try { a.scrollIntoView({ inline: "center", block: "nearest" }); } catch {} }
    el.scrollTop = y;
  }
  API.mount = e => { el = e; el.classList.add("sp"); el.addEventListener("click", ev => { const b = ev.target.closest ? ev.target.closest("[data-fl]") : null; if (!b) return; sel = b.dataset.fl; disegna(); }); disegna(); };
  doc.addEventListener("chi-cambiato", () => { if (el) disegna(); });   // se cambi nome in «Chi sei?» la pagina si rifa
  doc.addEventListener("sezione", e => { if (e.detail === "foto") { sel = null; disegna(); } });   // ogni volta che si entra riparte da oggi
}
if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.FotoUI = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
