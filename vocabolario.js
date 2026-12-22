/* vocabolario.js · la sezione Vocabolario: elenco con ricerca e categorie, e la scheda grande da mostrare a chi hai davanti. Tutto offline. */
(function () {
"use strict";
const V = window.VOC, K = window.UIKit;
if (!V || !K) return;
const { conta, colDi, stileCol, $, $$, esc, ic, apri, topBar, toast } = K;
const VCOL = { sal: 0, fra: 3, num: 1, cibo: 2, muo: 3, acq: 4, aiu: 5, alt: 6 };   // colori fissi per categoria (indici della palette)
const colCat = c => colDi(VCOL[c] ?? 0);
const S = { cat: "tutte", q: "" };
/* frasi preferite: restano su questo telefono, salvate con il testo italiano (non cambia se l'elenco si riordina) */
const CH_PREF = "voc.preferite";
const preferite = () => { try { const x = JSON.parse(localStorage.getItem(CH_PREF)); return Array.isArray(x) ? x : []; } catch { return []; } };
function cambiaPreferita(it) { const l = preferite(), c = l.includes(it); try { localStorage.setItem(CH_PREF, JSON.stringify(c ? l.filter(x => x !== it) : l.concat(it))); } catch {} return !c; }
let root = null;
/* ---- audio: un file mp3 per ogni voce (hi-000.mp3 ...), nella stessa posizione dell'elenco. Si sentono anche con il telefono in SILENZIOSO (la voce di sistema no).
   Il file si legge con fetch (anche dalla cache, offline) e si riproduce da un indirizzo blob: Safari non regge bene i file audio serviti a pezzi dal service worker. ---- */
const FILE_VOCE = i => "hi-" + String(i).padStart(3, "0") + ".mp3";
const PRONTI = new Map(), IN_CORSO = new Map(); let player = null;
function preparaAudio(i) {
  if (PRONTI.has(i)) return Promise.resolve(PRONTI.get(i));
  if (!IN_CORSO.has(i)) IN_CORSO.set(i, fetch(FILE_VOCE(i)).then(r => { if (!r.ok) throw new Error("manca"); return r.arrayBuffer(); })
    .then(b => { const u = URL.createObjectURL(new Blob([b], { type: "audio/mpeg" })); PRONTI.set(i, u); IN_CORSO.delete(i); return u; })
    .catch(() => { IN_CORSO.delete(i); return null; }));
  return IN_CORSO.get(i);
}
function fermaAudio() { try { if (player) player.pause(); } catch {} try { if (root && window.speechSynthesis) speechSynthesis.cancel(); } catch {} }
function vocePhone(i) {      // se il file manca: la voce del telefono (non si sente in silenzioso)
  try {
    const S = window.speechSynthesis; if (!S) return false; S.cancel();
    const u = new SpeechSynthesisUtterance(V.VOCI[i].hi); u.lang = "hi-IN"; const hi = S.getVoices().find(x => /^hi([-_]|$)/i.test(x.lang)); if (hi) u.voice = hi; u.rate = 0.8; S.speak(u); return true;
  } catch { return false; }
}
function suona(i, lento, btn) {
  const rate = lento ? 0.7 : 1, via = u => {
    if (!player) player = new Audio(); fermaAudio(); player.src = u; player.defaultPlaybackRate = rate; player.playbackRate = rate;
    if (btn) { btn.classList.add("on"); player.onended = player.onpause = () => btn.classList.remove("on"); }
    const p = player.play(); if (p && p.catch) p.catch(() => { if (btn) btn.classList.remove("on"); toast("Non riesco a riprodurre l’audio. Controlla il volume.", true); });
  };
  if (PRONTI.has(i)) { via(PRONTI.get(i)); return; }
  preparaAudio(i).then(u => { if (u) via(u); else { toast(vocePhone(i) ? "File audio non trovato: uso la voce del telefono (con il telefono in silenzioso non si sente)." : "Audio non disponibile.", true); } });
}

function riga(i) {
  const v = V.VOCI[i];
  return `<div class="riga voc" style="${stileCol(colCat(v.cat))}" role="button" tabindex="0" data-v="${i}"><div class="m"><b>${esc(v.it)}</b><span class="hi" lang="hi">${esc(v.hi)}</span><span class="sec">${esc(v.pr)}</span></div>${ic("avanti", "chev")}</div>`;
}
function lista() {
  const box = $("[data-lista]", root); if (!box) return;
  const ids = V.cerca(S.q, S.cat), nomi = Object.fromEntries(V.CATEGORIE);
  if (!ids.length) { box.innerHTML = `<div class="vuoto"><p>Nessun risultato${S.q.trim() ? " per «" + esc(S.q.trim()) + "»" : ""}.</p></div>`; return; }
  const gruppi = [];
  for (const i of ids) { const c = V.VOCI[i].cat; let g = gruppi.find(x => x.c === c); if (!g) { g = { c, items: [] }; gruppi.push(g); } g.items.push(i); }
  let h = `<p class="nota nota-m" role="status">${ids.length} ${ids.length === 1 ? "risultato" : "risultati"}</p>`;
  for (const g of gruppi) h += (gruppi.length > 1 ? `<h2 class="gh" style="${stileCol(colCat(g.c))}"><span>${esc(nomi[g.c])}</span><span class="sec">${g.items.length}</span></h2>` : "") + `<div class="lista">${g.items.map(riga).join("")}</div>`;
  if (S.cat === "tutte" && !S.q.trim()) {
    const p = preferite(), mie = ids.filter(i => p.includes(V.VOCI[i].it));
    if (mie.length) h = h.replace("</p>", () => `</p><h2 class="gh voc-mie"><span>Le mie frasi</span><span class="sec">${mie.length}</span></h2><div class="lista">${mie.map(riga).join("")}</div>`);   // sotto il conteggio
  }
  box.innerHTML = h;
}
function mostra(i) {
  const v = V.VOCI[i];
  apri(`${topBar("Da mostrare")}<div class="voc-g" style="${stileCol(colCat(v.cat))}"><p class="voc-it">${esc(v.it)}</p><p class="voc-hi${v.hi.length > 14 ? " l" : ""}" lang="hi">${esc(v.hi)}</p><p class="voc-pr">${esc(v.pr)}</p>${v.nota ? `<p class="nota voc-nota">${esc(v.nota)}</p>` : ""}<div class="voc-az"><button type="button" class="btn" data-voc="play">${ic("audio")}Ascolta</button><button type="button" class="btn s" data-voc="lento">Più lento</button></div><button type="button" class="btn s voc-pref" data-pref aria-pressed="${preferite().includes(v.it)}">${preferite().includes(v.it) ? "Togli dalle mie frasi" : "Metti tra le mie frasi"}</button><p class="nota voc-nota">Puoi mostrare lo schermo a chi hai davanti. L’audio si sente anche con il telefono in silenzioso.</p></div>`, el => {
    el.classList.add("pg-voc"); preparaAudio(i);
    el.addEventListener("click", e => { const b = e.target.closest("[data-voc]"); if (b) suona(i, b.dataset.voc === "lento", b);
      const s = e.target.closest("[data-pref]"); if (s) { const on = cambiaPreferita(v.it); s.setAttribute("aria-pressed", String(on)); s.textContent = on ? "Togli dalle mie frasi" : "Metti tra le mie frasi"; lista(); } });
    const mo = new MutationObserver(() => { if (!el.isConnected) { fermaAudio(); mo.disconnect(); } }); mo.observe(document.body, { childList: true });
  });
}
function mount(el) {
  root = el; root.classList.add("sp");
  const opz = [["tutte", "Tutte le categorie"]].concat(V.CATEGORIE).map(([k, l]) => `<option value="${k}"${k === S.cat ? " selected" : ""}>${esc(l)}</option>`).join("");
  const n = V.VOCI.length;
  root.innerHTML = `<div class="top"><span class="marchio"><span>Vocabolario</span></span><span class="vc"></span></div>
    <section class="hero"><div class="kk"><span>04 / Vocabolario</span><span>Hindi</span></div>
    <div class="num" style="--c:${String(n).length}"><span>${n}</span><small>parole e frasi</small></div></section>
    <label class="campo"><span>Cerca</span><input data-q type="search" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder=" " value="${esc(S.q)}"></label>
    <label class="campo sel"><span>Categoria</span><select data-cat>${opz}</select></label>
    <details class="leg-v"><summary>Come si legge la pronuncia</summary><ul>${V.LEGENDA.map(x => `<li>${esc(x)}</li>`).join("")}</ul></details>
    <div data-lista></div>`;
  lista();
  root.addEventListener("input", e => { if (e.target.matches("[data-q]")) { S.q = e.target.value; lista(); } });
  root.addEventListener("change", e => { if (e.target.matches("[data-cat]")) { S.cat = e.target.value; K.transizione($("[data-lista]", root), lista); } });
  root.addEventListener("click", e => { const r = e.target.closest("[data-v]"); if (r && root.contains(r)) mostra(+r.dataset.v); });
  root.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-v]")) { e.preventDefault(); mostra(+e.target.dataset.v); } });
}
document.addEventListener("sezione", e => { if (e.detail === "vocabolario" && root) conta($(".hero .num>:first-child", root), 0, V.VOCI.length, String); });
window.VocabolarioUI = { mount, _s: { S, lista, mostra, suona, FILE_VOCE } };
})();
