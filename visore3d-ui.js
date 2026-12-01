/* visore3d-ui.js · pagina «Modello 3D»: mostra un file GLB e lo fa girare con le dita.
   Il motore (visore3d.js, circa 660 KB, con three.js) si carica solo alla prima apertura; il modello arriva come file, mai da internet.
   Alla chiusura della pagina libera tutta la memoria grafica (su iPhone e' poca). */
(function () {
"use strict";
const K = window.UIKit; if (!K) return;
const { esc, ic, apri, topBar, toast } = K;
const MAX_BYTES = 80 * 1048576, MB_PESANTE = 15;
let carico = null;
function caricaMotore() {
  if (window.Visore3D) return Promise.resolve();
  if (carico) return carico;
  carico = new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = "visore3d.js"; s.async = true;
    s.onload = () => window.Visore3D ? ok() : (carico = null, ko(new Error("MOTORE")));
    s.onerror = () => { carico = null; s.remove(); ko(new Error("MOTORE")); };
    document.head.appendChild(s);
  });
  return carico;
}
const mb = b => (b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace(".", ",") + " MB";
const num = n => Number(n).toLocaleString("it-IT");
const TESTI = {
  WEBGL: "Questo telefono non riesce a disegnare il 3D in questo momento. Chiudi e riapri l’app, poi riprova.",
  FORMATO: "Questo file non è un modello 3D in formato GLB. Esporta la scansione come GLB e riprova.",
  VUOTO: "Il modello è vuoto: non c’è niente da mostrare.",
  GRANDE: `Il file è troppo pesante (oltre ${MAX_BYTES / 1048576} MB) per aprirlo qui. Esporta una versione più leggera.`,
  MOTORE: "Non riesco a caricare il visualizzatore. Controlla la connessione e riprova.",
  LEGGI: "Non riesco a leggere il file. Riprova a sceglierlo.",
  ALTRO: "Non riesco ad aprire questo modello. Il file potrebbe essere rovinato: prova a esportarlo di nuovo."
};
const codice = e => { const m = e && e.message; return TESTI[m] ? m : (e && e.name === "NotFoundError" ? "LEGGI" : "ALTRO"); };
function infoModello(s, titolo) {
  const pesante = s.bytes > MB_PESANTE * 1048576 || s.memoriaMB > 300 || s.triangoli > 800000;
  return { t: titolo, p: [["Peso del file", mb(s.bytes)], ["Triangoli", num(s.triangoli)], ["Texture", s.texture ? `${s.texture} · fino a ${num(s.texMax)} px` : "nessuna"], ["Memoria delle texture", `circa ${num(s.memoriaMB)} MB`],
    pesante ? "Modello pesante: su iPhone potrebbe essere lento o far chiudere la pagina. Meglio una scansione più leggera (sotto circa 15 MB)." : "Modello leggero: va bene per l’app. La valutazione è indicativa."] };
}
function setup(el, o, titolo) {
  el.classList.add("pg-3d");
  const q = s => el.querySelector(s), stage = q("[data-v3-stage]"), stato = q("[data-v3-stato]"), hint = q("[data-v3-hint]");
  let v = null, buf = null, info = null, vivo = true, corsa = 0, tHint = 0, tNasc = 0; const SUGG = hint.textContent;
  const abilita = on => el.querySelectorAll(".v3-bar button").forEach(b => { b.disabled = !on; });
  function mostra(tipo, testo, az) {
    stato.hidden = false; stato.className = "v3-stato " + tipo; stato.setAttribute("role", tipo === "errore" ? "alert" : "status");
    stato.innerHTML = (tipo === "carica" ? `<span class="v3-spin" aria-hidden="true"></span>` : "") + `<p>${esc(testo)}</p>` + (az ? `<button type="button" class="btn" data-v3="${az[0]}">${esc(az[1])}</button>` : "");
  }
  function nascondiHint() { clearTimeout(tHint); clearTimeout(tNasc); if (hint.hidden) return; hint.classList.add("via"); tNasc = setTimeout(() => { hint.hidden = true; }, 450); }
  function nota(t) { clearTimeout(tHint); clearTimeout(tNasc); hint.textContent = t; hint.classList.remove("via"); hint.hidden = false; tHint = setTimeout(nascondiHint, 2200); }
  function scarta() { if (v) { try { v.dispose(); } catch {} v = null; } }
  function perso() { if (!vivo) return; scarta(); abilita(false); mostra("errore", "Il telefono ha liberato la memoria grafica. Tocca per riaprire il modello.", ["riprova", "Riapri"]); }
  async function avvia() {
    const n = ++corsa; abilita(false); hint.hidden = true; mostra("carica", "Apro il modello…");
    try {
      if (!buf) buf = await o.leggi();
      if (!vivo || n !== corsa) return;
      if (!(buf instanceof ArrayBuffer) || buf.byteLength < 32 || new Uint8Array(buf, 0, 4).join() !== "103,108,84,70") throw new Error("FORMATO");     // «glTF»: l'inizio di ogni file GLB
      if (buf.byteLength > MAX_BYTES) throw new Error("GRANDE");
      await caricaMotore(); if (!vivo || n !== corsa) return;
      scarta();
      v = window.Visore3D.crea(stage, { etichetta: titolo + ", modello 3D", suInizio: nascondiHint, suPerso: perso });
      info = await v.carica(buf); if (!vivo || n !== corsa) return;
      stato.hidden = true; stato.innerHTML = ""; abilita(true); hint.textContent = SUGG; hint.classList.remove("via"); hint.hidden = false; tHint = setTimeout(nascondiHint, 6000);
    } catch (e) {
      if (!vivo || n !== corsa) return; scarta(); abilita(false);
      const c = codice(e); mostra("errore", TESTI[c], ["MOTORE", "LEGGI", "WEBGL"].includes(c) ? ["riprova", "Riprova"] : null);
      if (c === "ALTRO") console.log("visore3d", e);
    }
  }
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-v3]"); if (!b || b.disabled) return; const az = b.dataset.v3;
    if (az === "riprova") { avvia(); return; }
    if (!v) return; nascondiHint();
    if (az === "inquadra") v.reset();
    else if (az === "gira") b.setAttribute("aria-pressed", String(v.gira()));
    else if (az === "luce") { const p = v.luce(); b.setAttribute("aria-pressed", String(p)); q("[data-v3-luce]").textContent = p ? "Senza luce" : "Con luce"; }
    else if (az === "ruota") { const p = v.ruota(); nota(p ? `Girato di ${p * 90}°` : "Posizione originale"); }
    else if (az === "info" && info) K.info(infoModello(info, titolo), b);
  });
  const obs = new MutationObserver(() => { if (!el.isConnected) { vivo = false; corsa++; clearTimeout(tHint); scarta(); buf = null; obs.disconnect(); } });
  obs.observe(document.body, { childList: true });
  avvia();
}
function apriVisore(o) {
  const titolo = String(o.titolo || "Modello 3D");
  const html = `${topBar(titolo)}<div class="v3-stage" data-v3-stage><div class="v3-stato" data-v3-stato role="status"></div><p class="v3-hint" data-v3-hint role="status" hidden>Trascina per girare · pizzica per ingrandire</p></div>
    <div class="v3-bar" role="toolbar" aria-label="Controlli del modello">
    <button type="button" data-v3="inquadra" disabled>${ic("inquadra")}<span>Inquadra</span></button>
    <button type="button" data-v3="gira" aria-pressed="false" disabled>${ic("orbita")}<span>Gira</span></button>
    <button type="button" data-v3="luce" aria-pressed="false" disabled>${ic("lampadina")}<span data-v3-luce>Con luce</span></button>
    <button type="button" data-v3="ruota" disabled>${ic("ruota90")}<span>Raddrizza</span></button>
    <button type="button" data-v3="info" disabled>${ic("info")}<span>Info</span></button></div>`;
  return apri(html, el => setup(el, o, titolo));
}
function apriProva() {
  return apriVisore({ titolo: "Modello d’esempio", leggi: async () => { const r = await fetch("modello-prova.glb"); if (!r.ok) throw new Error("LEGGI"); return r.arrayBuffer(); } });
}
function apriFile(f) {
  if (!f) return null;
  if (f.size > MAX_BYTES) { toast(TESTI.GRANDE, true); return null; }
  const nome = String(f.name || "").replace(/\.[^.]*$/, "").trim().slice(0, 40) || "Modello 3D";
  return apriVisore({ titolo: nome, leggi: () => f.arrayBuffer() });
}
window.Visore3DUI = { apriVisore, apriProva, apriFile, MAX_BYTES, _s: { caricaMotore, infoModello } };
})();
