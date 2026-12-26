/* diario-feed.js · vista di prova del Diario: un flusso di post, con foto e video a tutta larghezza. La vista normale non cambia. */
(function () {
"use strict";
const M = window.Motore, D = window.Dati, K = window.UIKit;
if (!K) return;
const { esc, ic, stileCol, luogoTxt } = K;
const MAX = 140, stato = new Map(), aperti = new Set();   // foto sfogliata e testi aperti: restano quando la pagina si ridisegna
let oss = null, indirizzi = [];

function testo(r) {
  const a = Array.from(String(r.text || "").trim());
  if (!a.length) return "";
  const lungo = a.length > MAX && !aperti.has(r.id);
  return `<p class="fd-t">${esc(lungo ? a.slice(0, MAX).join("").trimEnd() + "…" : a.join(""))}${lungo ? ` <button type="button" class="fd-altro" data-fd="altro">altro</button>` : ""}</p>`;
}
function media(r) {
  const al = M.allegatiDi(r), el = al.filter(x => x.k === "foto" || x.k === "video" || x.k === "modello");
  if (!el.length) return "";
  const p = el[0].k === "foto" ? el[0] : el[0].prev;
  const rap = el[0].k === "foto" && el[0].sfera ? 4 / 3 : Math.max(.8, Math.min(1.91, (p && p.w && p.h) ? p.w / p.h : 1));   // come Instagram: comanda la prima, tra 4:5 e 1.91:1
  const slide = el.map(x => {
    if (x.k === "foto") return `<div class="fd-s" data-fd="apri"><img data-fsrc="${esc(x.id)}" alt="">${x.sfera ? `<span class="fd-bdg">360°</span>` : ""}</div>`;
    if (x.k === "video") return `<div class="fd-s" data-vid-s="${esc(x.id)}"><img data-fsrc="${esc(x.prev.id)}" alt="Video"><button type="button" class="fd-play" data-fd="play" data-v="${esc(x.id)}" aria-label="Riproduci il video">▶</button></div>`;
    return `<div class="fd-s" data-fd="apri">${x.prev ? `<img data-fsrc="${esc(x.prev.id)}" alt="Modello 3D">` : ""}<span class="fd-bdg">3D</span></div>`;
  }).join("");
  const n = el.length;
  return `<div class="fd-md" style="aspect-ratio:${rap.toFixed(3)}"><div class="fd-car" data-fd-car>${slide}</div>${n > 1 ? `<span class="fd-n" data-fd-n>1/${n}</span>` : ""}</div>${n > 1 ? `<div class="fd-pt" aria-hidden="true">${el.map((x, i) => `<i${i ? "" : " class=\"on\""}></i>`).join("")}</div>` : ""}`;
}
function post(r, col) {
  const nc = M.commentiDi(r).length, al = M.allegatiDi(r), nf = al.filter(x => x.k === "foto").length, au = al.filter(x => x.k === "audio");
  const chiN = M.nome(r.createdBy), ora = M.fmtOra(r.when, r.tzMin);
  const azioni = `<div class="fd-az"><button type="button" data-fd="apri">${nc ? `${nc} ${nc === 1 ? "commento" : "commenti"}` : "Commenta"}</button>${nf ? `<button type="button" data-fd="salva">${ic("scarica")}Salva</button>` : ""}<button type="button" class="fd-dx" data-fd="apri">Apri${ic("avanti")}</button></div>`;
  const testa = `<div class="fd-h"><span class="fd-av">${esc(chiN.slice(0, 1))}</span><span><b>${esc(chiN)}</b><span class="sec">${r.citazione ? esc(ora) : `${esc(ora)} · ${esc(luogoTxt(r.pos))}`}</span></span></div>`;
  const corpo = r.citazione ? `<p class="fd-cit">${esc(r.text)}</p>${r.autore ? `<p class="fd-aut">— ${esc(r.autore)}</p>` : ""}${azioni}`
    : `${media(r)}${r.title ? `<h3 class="fd-tit">${esc(r.title)}</h3>` : ""}${testo(r)}${au.map(x => `<div class="fd-au" data-au="${esc(x.id)}"><button type="button" class="btn s" data-fd="audio" data-a="${esc(x.id)}">▶ Ascolta l’audio · ${esc(M.fmtDurata(x.dur))}</button></div>`).join("")}${azioni}`;
  return `<article class="fd-p${r.deleted ? " elim" : ""}" style="${stileCol(col)}" data-post="${esc(r.id)}">${testa}${corpo}</article>`;
}
function html(gruppi, colore) {
  return `<div class="fd">${gruppi.map(g => `<h2 class="gh"><span>${esc(M.fmtGiorno(g.key))}</span></h2>${g.items.map(r => post(r, colore(r.pos))).join("")}`).join("")}</div>`;
}
function indirizzo(rec, mime) { const u = URL.createObjectURL(new Blob([rec.buf], { type: rec.mime || mime })); indirizzi.push(u); return u; }
function monta(box, apri, salva) {
  if (oss) oss.disconnect();
  indirizzi.forEach(u => URL.revokeObjectURL(u)); indirizzi = [];
  const carica = async img => { try { const f = await D.foto(img.dataset.fsrc); if (f && f.data) img.src = f.data; else img.parentNode.classList.add("manca"); } catch {} };
  oss = new IntersectionObserver(voci => voci.forEach(v => { if (!v.isIntersecting) return; oss.unobserve(v.target); v.target.querySelectorAll("img[data-fsrc]").forEach(carica); }), { rootMargin: "600px 0px" });
  box.querySelectorAll(".fd-md").forEach(m => oss.observe(m));
  box.querySelectorAll("[data-post]").forEach(p => {
    const car = p.querySelector("[data-fd-car]"); if (!car) return;
    const id = p.dataset.post, segna = i => { const n = p.querySelector("[data-fd-n]"); if (n) n.textContent = `${i + 1}/${car.children.length}`; p.querySelectorAll(".fd-pt i").forEach((d, k) => d.classList.toggle("on", k === i)); };
    const i0 = stato.get(id) || 0; if (i0) { car.scrollLeft = i0 * car.clientWidth; segna(i0); }
    car.addEventListener("scroll", () => { const i = Math.round(car.scrollLeft / (car.clientWidth || 1)); stato.set(id, i); segna(i); car.querySelectorAll("video").forEach(v => { if (Math.abs(v.parentNode.offsetLeft - car.scrollLeft) > car.clientWidth / 2) v.pause(); }); }, { passive: true });
  });
  box.addEventListener("click", async e => {
    const b = e.target.closest("[data-fd]"), p = e.target.closest("[data-post]"); if (!p) return;
    e.stopPropagation(); if (!b) return;
    const id = p.dataset.post, az = b.dataset.fd;
    if (az === "apri") apri(id);
    else if (az === "salva") salva(id);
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
window.DiarioFeed = { html, monta };
})();
