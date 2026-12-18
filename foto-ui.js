/* foto-ui.js · la pagina «Foto» nella barra in basso: luce, Luna e cielo buio di ogni giorno (i calcoli stanno in fotoluce.js).
   Si vede solo se su questo telefono hai scelto «Tommaso» in «Chi sei?» (Spese) e non sei l'account ospite. Non e' un blocco di sicurezza: nella pagina non c'e' niente di riservato, serve solo a non mostrarla a chi non fotografa. */
(function (root) {
"use strict";
const visibile = (chi, ospite) => !ospite && chi === "tommaso";
const API = { visibile };
function avvia() {
  const F = root.FotoLuce, doc = root.document; if (!F || !doc) return;
  let el = null;
  function disegna() {
    if (!el) return;
    el.innerHTML = `<div class="top"><span class="marchio"><span>Foto</span></span><span class="vc"></span></div><section class="ut"><h2>Luce, Luna e cielo di ogni giorno.</h2>${F.html(Date.now())}</section>`;
  }
  API.mount = e => { el = e; el.classList.add("sp"); disegna(); };
  doc.addEventListener("sezione", e => { if (e.detail === "foto") disegna(); });   // ogni volta che si entra: il giorno di oggi si apre da solo
}
if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.FotoUI = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
