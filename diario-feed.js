/* diario-feed.js · vista di prova del Diario: un flusso di post, con foto e video a tutta larghezza. La vista normale non cambia. */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { esc, ic } = K;
const MAX = 140, stato = new Map(), aperti = new Set();   // foto sfogliata e testi aperti: restano quando la pagina si ridisegna
let oss = null, ossVivi = null, indirizzi = [], vivi = new Map();

/* solo le foto (o il video, la sfera, il modello) e il testo scritto; tutto il resto sta nel dettaglio, che si apre toccando */
function testo(r) {
  const a = Array.from(String(r.text || "").trim()), lungo = a.length > MAX && !aperti.has(r.id);
  const t = a.length ? `<p class="fd-t">${esc(lungo ? a.slice(0, MAX).join("").trimEnd() + "…" : a.join(""))}${lungo ? ` <button type="button" class="fd-altro" data-fd="altro">altro</button>` : ""}</p>` : "";
  return (r.title ? `<h3 class="fd-tit">${esc(r.title)}</h3>` : "") + t;
}
const vivo = x => x.k === "modello" || (x.k === "foto" && x.sfera);
function media(r) {
  const el = M.allegatiDi(r).filter(x => x.k === "foto" || x.k === "video" || x.k === "modello");
  if (!el.length) return "";
  const slide = el.map(x => {
    if (x.k === "video") return `<div class="fd-s"><img data-fsrc="${esc(x.prev.id)}" alt="Video"><button type="button" class="fd-play" data-fd="play" data-v="${esc(x.id)}" aria-label="Riproduci il video">▶</button></div>`;
    if (!vivo(x)) return `<div class="fd-s" data-fd="apri"><img data-fsrc="${esc(x.id)}" alt="Foto"></div>`;
    const sf = x.k === "foto", img = sf ? x.id : x.prev && x.prev.id;
    return `<div class="fd-s vivo" data-vivo="${sf ? "sfera" : "modello"}" data-x="${esc(x.id)}">${img ? `<img data-fsrc="${esc(img)}" alt="${sf ? "Foto a 360°" : "Modello 3D"}">` : ""}<span class="fd-bdg">${sf ? "360°" : "3D"} · muovi col dito</span><button type="button" class="fd-apri" data-fd="apri" aria-label="Apri il ricordo">${ic("avanti")}</button></div>`;
  }).join("");
  const n = el.length;
  return `<div class="fd-md"><div class="fd-car" data-fd-car>${slide}</div>${n > 1 ? `<span class="fd-n" data-fd-n>1/${n}</span>` : ""}</div>${n > 1 ? `<div class="fd-pt">${el.map((x, i) => `<button type="button" data-fd="vai" data-i="${i}" aria-label="Elemento ${i + 1} di ${n}"${i ? "" : " class=\"on\""}></button>`).join("")}</div>` : ""}`;
}
function post(r) {
  const au = M.allegatiDi(r).filter(x => x.k === "audio");
  const corpo = r.citazione ? `<div data-fd="apri"><p class="fd-cit">${esc(r.text)}</p>${r.autore ? `<p class="fd-aut">— ${esc(r.autore)}</p>` : ""}</div>`
    : `${media(r)}<div data-fd="apri">${testo(r)}</div>${au.map(x => `<div class="fd-au"><button type="button" class="btn s" data-fd="audio" data-a="${esc(x.id)}">▶ Ascolta l’audio · ${esc(M.fmtDurata(x.dur))}</button></div>`).join("")}`;
  return `<article class="fd-p${r.deleted ? " elim" : ""}" data-post="${esc(r.id)}">${corpo}</article>`;
}
function html(gruppi) { return `<div class="fd">${gruppi.map(g => g.items.map(post).join("")).join("")}</div>`; }
/* sfere e modelli 3D sono pesanti: si accendono solo quando sono a schermo e si spengono appena escono */
function spegni(s) {
  const v = vivi.get(s); if (!v) return; vivi.delete(s); s.classList.remove("on");
  if (v.r) v.r.dispose(); v.box.remove();
}
async function accendi(s) {
  if (vivi.has(s)) return;
  const box = document.createElement("div"), v = { box, r: null }; box.className = "fd-vv"; s.prepend(box); vivi.set(s, v);
  const ancora = () => vivi.get(s) === v && s.isConnected;
  try {
    let r = null;
    if (s.dataset.vivo === "sfera") {
      const f = await D.foto(s.dataset.x); if (f && f.data && ancora() && window.Sfera) r = await window.Sfera.apri(box, f.data);
    } else {
      const rec = await D.modello(s.dataset.x); if (rec && ancora() && window.Visore3DUI) r = await window.Visore3DUI.incorpora(box, rec, { vivo: ancora, suPerso: () => spegni(s) });
    }
    if (!ancora()) { if (r) r.dispose(); box.remove(); return; }
    if (r) { v.r = r; s.classList.add("on"); } else spegni(s);
  } catch (e) { console.log("feed 3D", e); spegni(s); }
}
function smonta() {
  if (oss) oss.disconnect(); if (ossVivi) ossVivi.disconnect();
  [...vivi.keys()].forEach(spegni);
  indirizzi.forEach(u => URL.revokeObjectURL(u)); indirizzi = [];
}
function indirizzo(rec, mime) { const u = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime || mime })); indirizzi.push(u); return u; }
function monta(box, apri) {
  const carica = async img => { try { const f = await D.foto(img.dataset.fsrc); if (f && f.data) img.src = f.data; else img.parentNode.classList.add("manca"); } catch {} };
  oss = new IntersectionObserver(voci => voci.forEach(v => { if (!v.isIntersecting) return; oss.unobserve(v.target); v.target.querySelectorAll("img[data-fsrc]").forEach(carica); }), { rootMargin: "600px 0px" });
  box.querySelectorAll(".fd-md").forEach(m => oss.observe(m));
  ossVivi = new IntersectionObserver(voci => voci.forEach(v => { if (v.intersectionRatio >= .5) accendi(v.target); else spegni(v.target); }), { threshold: [0, .5] });
  box.querySelectorAll("[data-vivo]").forEach(s => ossVivi.observe(s));
  box.querySelectorAll("[data-post]").forEach(p => {
    const car = p.querySelector("[data-fd-car]"); if (!car) return;
    const id = p.dataset.post, segna = i => { const n = p.querySelector("[data-fd-n]"); if (n) n.textContent = `${i + 1}/${car.children.length}`; p.querySelectorAll(".fd-pt button").forEach((d, k) => d.classList.toggle("on", k === i)); };
    const i0 = stato.get(id) || 0; if (i0) { car.scrollLeft = i0 * car.clientWidth; segna(i0); }
    car.addEventListener("scroll", () => { const i = Math.round(car.scrollLeft / (car.clientWidth || 1)); stato.set(id, i); segna(i); car.querySelectorAll("video").forEach(v => { if (Math.abs(v.parentNode.offsetLeft - car.scrollLeft) > car.clientWidth / 2) v.pause(); }); }, { passive: true });
  });
  box.addEventListener("click", async e => {
    const b = e.target.closest("[data-fd]"), p = e.target.closest("[data-post]"); if (!p) return;
    e.stopPropagation(); if (!b) return;
    const id = p.dataset.post, az = b.dataset.fd;
    if (az === "apri") apri(id);
    else if (az === "vai") { const c = p.querySelector("[data-fd-car]"); c.scrollTo({ left: +b.dataset.i * c.clientWidth, behavior: "smooth" }); }
    else if (az === "altro") { aperti.add(id); const r = D.ricordi().find(x => x.id === id); if (r) b.parentNode.textContent = String(r.text).trim(); }
    else if (az === "play") {
      let rec = null; try { rec = await D.video(b.dataset.v); } catch {}
      if (!rec) { K.toast("Il video non è ancora su questo telefono.", true); return; }
      const s = b.parentNode; if (!s.isConnected) return;
      s.innerHTML = `<video controls playsinline autoplay src="${esc(indirizzo(rec, "video/mp4"))}"></video>`;
    } else if (az === "audio") {
      let rec = null; try { rec = await D.audio(b.dataset.a); } catch {}
      if (!rec) { K.toast("L’audio non è ancora su questo telefono.", true); return; }
      b.parentNode.innerHTML = `<audio controls autoplay src="${esc(indirizzo(rec, "audio/mp4"))}"></audio>`;
    }
  });
}
window.DiarioFeed = { html, monta, smonta };
})();
