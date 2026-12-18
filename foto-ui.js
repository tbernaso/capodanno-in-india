/* foto-ui.js · la pagina «Foto» nella barra in basso: una dashboard con i widget del giorno scelto (luce, Luna, stelle, consigli) e le tue pose. I calcoli stanno in fotoluce.js.
   Si vede solo se su questo telefono hai scelto «Tommaso» in «Chi sei?» (Spese) e non sei l'account ospite. Non e' un blocco di sicurezza: nella pagina non c'e' niente di riservato, serve solo a non mostrarla a chi non fotografa. */
(function (root) {
"use strict";
const visibile = (chi, ospite) => !ospite && chi === "tommaso";
const API = { visibile };
function avvia() {
  const F = root.FotoLuce, doc = root.document; if (!F || !doc) return;
  let el = null, scelto = null;
  const I = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
  function disegna() {
    if (!el) return;
    const y = el.scrollTop;
    el.innerHTML = `<div class="top"><span class="marchio"><span>Foto</span></span><span class="vc"></span></div><section class="fl">${F.html(Date.now(), I, scelto)}</section>`;
    const s = el.querySelector(".fl-sel [aria-selected=true]"); if (s && s.scrollIntoView) s.scrollIntoView({ inline: "center", block: "nearest" });
    el.scrollTop = y;
  }
  API.mount = e => {
    el = e; el.classList.add("sp"); disegna();
    el.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-fl]"); if (!b) return; scelto = b.dataset.fl; disegna(); });
  };
  doc.addEventListener("sezione", e => { if (e.detail === "foto") { scelto = null; disegna(); } });   // entrando si riparte da oggi
}
if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.FotoUI = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
