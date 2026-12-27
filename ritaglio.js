/* ritaglio.js · ritaglia una foto e sceglie il fotogramma di copertina di un video. Il file nuovo prende un id nuovo, cosi' arriva anche sugli altri telefoni. */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { esc, ic, toast } = K;
const FORMATI = [["orig", "Originale"], ["0.8", "4:5"], ["1", "1:1"], ["1.5", "3:2"], ["0.5625", "9:16"]];

function pagina(titolo, dentro) {
const f = document.createElement("div"); f.className = "rt"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-label", titolo);
f.innerHTML = `<div class="rt-su"><button type="button" data-rt="annulla">Annulla</button><b>${esc(titolo)}</b><button type="button" data-rt="salva" disabled>Salva</button></div>${dentro}`;
document.body.appendChild(f); document.body.classList.add("con-foglio");
f.via = () => { f.remove(); if (!document.querySelector(".sov,.rt")) document.body.classList.remove("con-foglio"); if (f.fine) f.fine(); };
f.querySelector('[data-rt="annulla"]').addEventListener("click", f.via);
return f;
}
const inBlob = c => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error("Non riesco a preparare l’immagine.")), "image/jpeg", .92));
async function nuovaFoto(canvas) {
const o = await window.Foto.comprimi(new File([await inBlob(canvas)], "ritaglio.jpg", { type: "image/jpeg" }));
return { k: "foto", id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes || Math.round(o.data.length * .75) };
}
/* mette la foto nuova al posto di quella vecchia (ritaglio) o come anteprima del video (copertina), nei campi storici o in media */
async function salva(idRicordo, idElemento, tipo, f, chi, detto) {
const v = D.ricordi().find(x => x.id === idRicordo); if (!v) throw new Error("Ricordo non trovato.");
const n = JSON.parse(JSON.stringify(v)), scheda = { id: f.id, w: f.w, h: f.h, bytes: f.bytes };
if (tipo === "video") {
const x = n.video && n.video.id === idElemento ? n.video : (n.media || []).find(y => y.id === idElemento); if (!x) throw new Error("Video non trovato.");
x.prev = scheda; x.cop = true;
} else if (n.photo && n.photo.id === idElemento) n.photo = scheda;
else {
const i = (n.media || []).findIndex(y => y.id === idElemento); if (i < 0) throw new Error("Foto non trovata.");
n.media[i] = Object.assign({}, n.media[i], scheda);
}
if (tipo !== "video" && Array.isArray(n.ordine)) n.ordine = n.ordine.map(id => id === idElemento ? f.id : id);
await D.salva(n, "modifica", chi, `${detto}: «${M.anteprimaRicordo(v)}»`, [detto], undefined, undefined, undefined, undefined, undefined, { nuovi: [f] });
toast(detto + ".");
}

/* ritaglio: il riquadro sta fermo, la foto si sposta col dito e si ingrandisce col cursore o con due dita */
async function ritaglia(idRicordo, idFoto, chi) {
const rec = await D.foto(idFoto); if (!rec || !rec.data) { toast("La foto non è ancora su questo telefono.", true); return; }
const img = new Image(); img.src = rec.data; await img.decode();
const p = pagina("Ritaglia", `<div class="rt-area"><div class="rt-q"><img alt="Foto da ritagliare" draggable="false"></div></div>
    <input class="rt-z" type="range" min="1" max="4" step="0.01" value="1" aria-label="Ingrandimento">
    <div class="rt-f">${FORMATI.map(([k, t], i) => `<button type="button" data-f="${k}" aria-pressed="${!i}">${t}</button>`).join("")}</div>`);
const area = p.querySelector(".rt-area"), q = p.querySelector(".rt-q"), el = q.querySelector("img"), z = p.querySelector(".rt-z"), ok = p.querySelector('[data-rt="salva"]');
el.src = rec.data;
const W = img.naturalWidth, H = img.naturalHeight;
let rap = W / H, qw = 0, qh = 0, base = 1, k = 1, x = 0, y = 0;
const disegna = () => {
const s = base * k, mx = Math.max(0, (W * s - qw) / 2), my = Math.max(0, (H * s - qh) / 2);
x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y));
el.style.width = W * s + "px"; el.style.height = H * s + "px"; el.style.transform = `translate(${(qw - W * s) / 2 + x}px,${(qh - H * s) / 2 + y}px)`;
z.value = k;
};
const misura = () => {
const aw = area.clientWidth - 24, ah = area.clientHeight - 24;
qw = Math.min(aw, ah * rap); qh = qw / rap; q.style.width = qw + "px"; q.style.height = qh + "px";
base = Math.max(qw / W, qh / H); disegna();
};
misura(); ok.disabled = false;
addEventListener("resize", misura); p.fine = () => removeEventListener("resize", misura);
z.addEventListener("input", () => { k = +z.value; disegna(); });
p.querySelector(".rt-f").addEventListener("click", e => {
const b = e.target.closest("[data-f]"); if (!b) return;
rap = b.dataset.f === "orig" ? W / H : +b.dataset.f; k = 1; x = y = 0; misura();
p.querySelectorAll("[data-f]").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
});
const dita = new Map(); let dist = 0;
area.addEventListener("pointerdown", e => { area.setPointerCapture(e.pointerId); dita.set(e.pointerId, [e.clientX, e.clientY]); dist = 0; });
area.addEventListener("pointermove", e => {
const prima = dita.get(e.pointerId); if (!prima) return;
dita.set(e.pointerId, [e.clientX, e.clientY]);
if (dita.size === 1) { x += e.clientX - prima[0]; y += e.clientY - prima[1]; }
else { const [a, b] = [...dita.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) k = Math.max(1, Math.min(4, k * d / dist)); dist = d; }
disegna();
});
["pointerup", "pointercancel"].forEach(n => area.addEventListener(n, e => { dita.delete(e.pointerId); dist = 0; }));
ok.addEventListener("click", async () => {
ok.disabled = true;
try {
const s = base * k, sw = qw / s, sh = qh / s, c = document.createElement("canvas");
c.width = Math.round(sw); c.height = Math.round(sh);
c.getContext("2d").drawImage(img, (W - sw) / 2 - x / s, (H - sh) / 2 - y / s, sw, sh, 0, 0, c.width, c.height);
await salva(idRicordo, idFoto, "foto", await nuovaFoto(c), chi, "Foto ritagliata"); p.via();
} catch (e) { console.log(e); toast(e.message || "Non riesco a salvare.", true); ok.disabled = false; }
});
}

/* copertina: si scorre il video e si salva il fotogramma che si vede */
async function copertina(idRicordo, idVideo, chi) {
const rec = await D.video(idVideo); if (!rec || !rec.buf) { toast("Il video non è ancora su questo telefono.", true); return; }
const url = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime || "video/mp4" }));
const p = pagina("Copertina", `<div class="rt-area"><video muted playsinline preload="auto"></video></div>
    <input class="rt-z" type="range" min="0" max="1" step="0.01" value="0" aria-label="Momento del video">
    <p class="rt-n">Scorri fino al fotogramma che vuoi come copertina.</p>`);
const v = p.querySelector("video"), z = p.querySelector(".rt-z"), ok = p.querySelector('[data-rt="salva"]');
p.fine = () => { v.pause(); v.removeAttribute("src"); URL.revokeObjectURL(url); };
v.muted = true;
v.addEventListener("loadedmetadata", () => { z.max = Math.max(.1, (v.duration || 1) - .05); });
v.addEventListener("loadeddata", () => { ok.disabled = false; });
v.addEventListener("error", () => toast("Non riesco ad aprire questo video.", true));
v.src = url;
v.play().then(() => { v.pause(); v.currentTime = +z.value; }).catch(() => {});   // l'iPhone mostra i fotogrammi solo dopo un avvio
let voluto = null;
const vai = () => { if (voluto == null || v.seeking) return; const t = voluto; voluto = null; v.currentTime = t; };
z.addEventListener("input", () => { v.pause(); voluto = +z.value; vai(); });
v.addEventListener("seeked", vai);
ok.addEventListener("click", async () => {
ok.disabled = true;
try {
const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
if (!c.width) throw new Error("Il video non è ancora pronto.");
c.getContext("2d").drawImage(v, 0, 0);
await salva(idRicordo, idVideo, "video", await nuovaFoto(c), chi, "Copertina del video cambiata"); p.via();
} catch (e) { console.log(e); toast(e.message || "Non riesco a salvare.", true); ok.disabled = false; }
});
}
window.Ritaglio = { ritaglia, copertina };
})();
