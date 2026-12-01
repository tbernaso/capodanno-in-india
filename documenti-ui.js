/* documenti-ui.js · scheda «Documenti» nel Kit: elenco, filtro per persona, «Aggiungi documento», «Apri» e «Condividi o salva».
   I file veri stanno nel motore (documenti.js) e su Supabase, in un contenitore privato: qui ci sono solo le schermate.
   Non compare per l'account ospite. */
(function () {
"use strict";
const K = window.UIKit, M = window.Motore, Doc = window.Documenti;
if (!K || !M || !Doc) return;
const { esc, ic, apri, chiudi, topBar, toast, infoBtn } = K;
const nome = M.nome, IDS = M.IDS;
const EST = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
let filtro = "tutti", mo = null, moFuoco = null;
const ridotto = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const cache = new Map();                       // id -> { blob, url }: il file gia' pronto, cosi' «Apri» e «Condividi» partono subito dal tocco (Safari lo pretende)
const ospite = () => !!(window.Sync && window.Sync.ospite && window.Sync.ospite());
const kb = b => b >= 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
const tipoTxt = m => m === "application/pdf" ? "PDF" : m === "image/png" ? "PNG" : "JPG";
const chips = d => d.persone.length === IDS.length ? `<em class="kit-et doc-ch">Tutti e tre</em>` : d.persone.map(p => `<em class="kit-et doc-ch">${esc(nome(p))}</em>`).join("");
function stato(d) {
  if (d.errore) return ["err", "Non accettato dal server"];
  if (!d.scaricato) return ["att", "Da scaricare: serve la rete"];
  if (d.daInviare) return ["att", "Da inviare: parte appena c’è la rete"];
  return ["ok", "Sul telefono: si apre anche senza rete"];
}
function voce(d) {
  const [k, t] = stato(d), nota = k === "ok" ? "" : `<small class="doc-s ${k}">${esc(t)}</small>`;
  return `<div class="doc-i" data-id="${esc(d.id)}"><button type="button" class="doc-r" data-doc-az="apri"><b class="doc-n">${esc(d.nome)}</b>${d.descrizione ? `<span class="doc-d">${esc(d.descrizione)}</span>` : ""}<span class="doc-p">${chips(d)}</span>${nota}</button><button type="button" class="doc-m" data-doc-az="menu" aria-label="Azioni su ${esc(d.nome)}" aria-haspopup="dialog">${ic("altro")}</button></div>`;
}
function valore() {
  const e = Doc.elenco(), a = e.filter(d => d.daInviare && !d.errore).length;
  const p = Doc.problemi(), base = e.length ? `${e.length} ${e.length === 1 ? "documento" : "documenti"}` + (a ? ` · ${a} da inviare` : "") : "Nessun documento";
  return base + (p ? ` · ${p} eliminazion${p === 1 ? "e" : "i"} da completare` : "") + (Doc.negato() ? " · da sistemare" : "");
}
function corpo() {
  const tutti = Doc.elenco(), n = p => p === "tutti" ? tutti.length : tutti.filter(d => d.persone.includes(p)).length;
  const vis = filtro === "tutti" ? tutti : tutti.filter(d => d.persone.includes(filtro));
  const f = [["tutti", "Tutti"]].concat(IDS.map(p => [p, nome(p)]));
  const aggiungi = `<button type="button" class="doc-add-r" data-doc-az="nuovo"><span class="doc-add-i">${ic("piu")}</span><span>Aggiungi documento</span></button>`;
  const avvisi = (Doc.negato() ? `<p class="nt doc-avv">Alcuni documenti non si sono ancora salvati online. Restano sul telefono e riproviamo da soli.${K.chi() === "tommaso" ? " Per sistemarlo, esegui di nuovo lo script supabase-documenti.sql." : ""}</p>` : "")
    + (Doc.problemi() ? `<p class="nt doc-avv">Un documento eliminato non è ancora sparito del tutto online. Riproviamo da soli.${K.chi() === "tommaso" ? " Se resta così, esegui di nuovo lo script supabase-documenti.sql." : ""}</p>` : "");
  return `<div class="doc-f" role="group" aria-label="Documenti di">${f.map(([k, l]) => `<button type="button" class="doc-fb${k === filtro ? " on" : ""}" aria-pressed="${k === filtro}" data-doc-f="${k}">${esc(l)}<em>${n(k)}</em></button>`).join("")}</div>
    ${vis.length ? `<div class="doc-l">${vis.map(voce).join("")}</div>` : `<p class="nt doc-v">${tutti.length ? `Nessun documento per ${esc(nome(filtro))}.` : "Nessun documento. Aggiungi il primo: visti, biglietti, assicurazioni."}</p>`}
    ${aggiungi}${avvisi}`;
}
function html() {
  if (ospite()) return "";
  return `<details class="kit-i" id="k-documenti" data-k="k-documenti"><summary><i class="kit-ic">${ic("cartella")}</i><span><span class="ktit">Documenti</span><span class="kval" data-doc-val>${esc(valore())}</span></span><span class="ico" aria-hidden="true"></span></summary><div class="kit-c"><div class="doc-corpo">${corpo()}</div></div></details>`;
}
async function precarica() {
  for (const d of Doc.elenco()) {
    if (!d.scaricato || cache.has(d.id)) continue; cache.set(d.id, null);
    try { const f = await Doc.file(d.id); if (f) { const blob = new Blob([f.buf], { type: f.mime }); cache.set(d.id, { blob, url: URL.createObjectURL(blob) }); } else cache.delete(d.id); } catch { cache.delete(d.id); }
  }
}
function aggiorna() {
  if (mo && !Doc.elenco().some(x => x.id === mo.dataset.id)) chiudiMenu(true);
  const c = document.querySelector("#k-documenti .doc-corpo");
  if (c) { c.innerHTML = corpo(); const v = document.querySelector("#k-documenti [data-doc-val]"); if (v) v.textContent = valore(); }
  precarica();
}
const nomeFile = d => (String(d.nome).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "documento") + "." + (d.mime === "application/pdf" ? "pdf" : d.mime === "image/png" ? "png" : "jpg");
function scarica(file) { const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function pronto(id) {
  let c = cache.get(id); if (c) return c;
  const f = await Doc.file(id); if (!f) return null;
  const blob = new Blob([f.buf], { type: f.mime }); c = { blob, url: URL.createObjectURL(blob) }; cache.set(id, c); return c;
}
async function azApri(id) {
  const c = cache.get(id);
  if (c) { if (!window.open(c.url, "_blank")) toast("Non riesco ad aprirlo qui: prova «Condividi o salva».", true); return; }
  const w = window.open("", "_blank");                          // si apre subito, prima di leggere il file: dopo un'attesa il telefono potrebbe bloccarlo
  const p = await pronto(id);
  if (!p) { try { if (w) w.close(); } catch {} toast("Il file non è ancora su questo telefono: serve la rete.", true); return; }
  if (w) w.location.href = p.url; else toast("Non riesco ad aprirlo qui: prova «Condividi o salva».", true);
}
async function azCondividi(id) {
  const d = Doc.elenco().find(x => x.id === id); if (!d) return;
  const p = cache.get(id) || await pronto(id); if (!p) { toast("Il file non è ancora su questo telefono: serve la rete.", true); return; }
  const file = new File([p.blob], nomeFile(d), { type: d.mime });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) { try { await navigator.share({ files: [file], title: d.nome }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  scarica(file);
}
function paginaNuovo(vec) {
  let scelto = null; const mod = !!vec;
  const html = `${topBar(mod ? "Modifica documento" : "Nuovo documento")}<div class="forma doc-form">
    ${mod ? `<section class="blocco"><h2 class="sez"><span class="ix">01</span>File</h2><div class="campi"><p class="nt doc-sc">${esc(tipoTxt(vec.mime))} · ${kb(vec.bytes)}. Il file non si cambia: per sostituirlo aggiungi un documento nuovo ed elimina questo.</p></div></section>` : `<section class="blocco"><h2 class="sez"><span class="ix">01</span>File${infoBtn("Quali file", ["Puoi caricare PDF, JPG e PNG, fino a 20 MB. Il file resta privato: lo vedete solo voi tre."])}</h2><div class="campi">
      <label class="btn s piu-b" for="doc-file">${ic("carica")}Scegli il file</label><input class="sr" type="file" id="doc-file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" data-doc-file>
      <p class="nt doc-sc" data-doc-sc>Nessun file scelto.</p></div></section>`}
    <section class="blocco"><h2 class="sez"><span class="ix">02</span>${mod ? "Nome e descrizione" : "Nome"}</h2><div class="campi">
      <label class="campo"><span class="req">Nome</span><input data-f="nome" type="text" maxlength="${Doc.MAX_NOME}" autocomplete="off" placeholder=" " required></label>
      <label class="campo"><span>Descrizione</span><textarea data-f="descr" rows="2" maxlength="${Doc.MAX_DESC}" placeholder=" "></textarea></label></div></section>
    <section class="blocco"><h2 class="sez"><span class="ix">03</span>Per chi</h2><div class="campi">
      <div class="opz-w"><label class="opz"><input type="checkbox" data-doc-tutti><span>Tutti e tre</span></label></div>
      ${IDS.map(p => `<div class="opz-w"><label class="opz"><input type="checkbox" name="doc-p" value="${p}"><span>${esc(nome(p))}</span></label></div>`).join("")}</div></section></div>
    <div class="barra-btn"><button type="button" class="btn" data-doc-az="salva">${mod ? "Salva le modifiche" : "Salva documento"}</button></div>`;
  apri(html, el => {
    const $ = s => el.querySelector(s), pers = () => [...el.querySelectorAll("input[name=doc-p]")];
    if (mod) { $("[data-f=nome]").value = vec.nome; $("[data-f=descr]").value = vec.descrizione; pers().forEach(i => { i.checked = vec.persone.includes(i.value); }); $("[data-doc-tutti]").checked = pers().every(i => i.checked); }
    function scegli(inp) {
      const f = inp.files && inp.files[0]; if (!f) return;
      const est = (f.name.split(".").pop() || "").toLowerCase(), mime = Doc.MIME_OK.includes(f.type) ? f.type : (EST[est] || "");
      const no = t => { scelto = null; inp.value = ""; $("[data-doc-sc]").textContent = "Nessun file scelto."; toast(t, true); };
      if (!mime) return no("Si possono caricare solo PDF, JPG e PNG.");
      if (!f.size) return no("Il file è vuoto.");
      if (f.size > Doc.MAX_BYTES) return no("Il file supera i 20 MB.");
      scelto = { f, mime }; $("[data-doc-sc]").textContent = `${f.name} · ${tipoTxt(mime)} · ${kb(f.size)}`;
      const n = $("[data-f=nome]"); if (!n.value.trim()) n.value = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, Doc.MAX_NOME);
    }
    el.addEventListener("change", e => {
      if (e.target.matches("[data-doc-tutti]")) pers().forEach(i => { i.checked = e.target.checked; });
      else if (e.target.matches("input[name=doc-p]")) $("[data-doc-tutti]").checked = pers().every(i => i.checked);
      else if (e.target.matches("[data-doc-file]")) scegli(e.target);
    });
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-doc-az=salva]"); if (!b || b.disabled) return;
      if (!mod && !scelto) { toast("Scegli prima il file.", true); return; }
      b.disabled = true;
      const dati = { nome: $("[data-f=nome]").value, descrizione: $("[data-f=descr]").value, persone: pers().filter(i => i.checked).map(i => i.value) };
      if (mod) {
        try { await Doc.modifica(vec.id, dati); } catch (err) { b.disabled = false; toast((err && err.message) || "Non riesco a salvare le modifiche.", true); return; }
        aggiorna(); chiudi(el); toast("Modifiche salvate."); if (window.Sync && window.Sync.ora) window.Sync.ora(); return;
      }
      try { const buf = await scelto.f.arrayBuffer(); await Doc.aggiungi(Object.assign(dati, { mime: scelto.mime, buf, by: K.chi() || "" })); }
      catch (err) { b.disabled = false; toast((err && err.message) || "Non riesco a salvare il documento.", true); return; }
      filtro = "tutti"; aggiorna(); chiudi(el); toast("Documento salvato.");
      if (window.Sync && window.Sync.ora) window.Sync.ora();          // se c'è la rete parte subito, altrimenti resta «da inviare»
    });
  });
}
async function azElimina(id) {
  if (K.chi() !== "tommaso") { toast("Solo Tommaso può eliminare un documento.", true); return; }
  const d = Doc.elenco().find(x => x.id === id); if (!d) return;
  if (!confirm(`Eliminare «${d.nome}» per sempre? Sparisce da Supabase e da tutti i telefoni. Non si può annullare.`)) return;
  try { await Doc.elimina(id, "tommaso"); } catch (e) { toast((e && e.message) || "Non riesco a eliminare il documento.", true); return; }
  const c = cache.get(id); if (c && c.url) { try { URL.revokeObjectURL(c.url); } catch {} } cache.delete(id);
  aggiorna(); toast("Documento eliminato."); if (window.Sync && window.Sync.ora) window.Sync.ora();
}
function rigaApri(id) {
  const d = Doc.elenco().find(x => x.id === id); if (!d) return;
  if (!d.scaricato) { toast("Il file non è ancora su questo telefono: serve la rete.", true); return; }
  azApri(id);
}
function chiudiMenu(subito) {
  const el = mo; if (!el) return; mo = null;
  document.removeEventListener("keydown", tastiMenu, true); document.body.classList.remove("blocca-m");
  const f = moFuoco; moFuoco = null; if (f && f.isConnected) { try { f.focus({ preventScroll: true }); } catch {} }
  if (subito || ridotto()) { el.remove(); return; }
  el.classList.add("esce"); setTimeout(() => el.remove(), 200);
}
function tastiMenu(e) {
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); chiudiMenu(); return; }
  if (e.key !== "Tab" || !mo) return;
  const b = [...mo.querySelectorAll("button:not([disabled])")]; if (!b.length) return;
  const i = b.indexOf(document.activeElement), n = e.shiftKey ? (i <= 0 ? b.length - 1 : i - 1) : (i === b.length - 1 ? 0 : i + 1);
  e.preventDefault(); b[n].focus();
}
function apriMenu(id, da) {
  const d = Doc.elenco().find(x => x.id === id); if (!d) return;
  if (mo) chiudiMenu(true);
  const [, t] = stato(d), no = d.scaricato ? "" : " disabled";
  const el = document.createElement("div"); el.className = "modale doc-modale"; el.dataset.id = id; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "doc-mo-t");
  el.innerHTML = `<div class="modale-c"><div class="modale-h"><h2 id="doc-mo-t">${esc(d.nome)}</h2><button type="button" class="cerchio" data-doc-mo="chiudi" aria-label="Chiudi">${ic("chiudi")}</button></div><div class="modale-b"><p class="doc-mo-s">${esc(tipoTxt(d.mime))} · ${kb(d.bytes)} · ${esc(t)}</p><div class="doc-mo">
    <button type="button" data-doc-mo="apri"${no}>${ic("documento")}Apri</button>
    <button type="button" data-doc-mo="condividi"${no}>${ic("condividi")}Condividi o salva</button>
    <button type="button" data-doc-mo="modifica">${ic("modifica")}Modifica</button>
    ${K.chi() === "tommaso" ? `<button type="button" class="pericolo" data-doc-mo="elimina">${ic("cestino")}Elimina</button>` : ""}</div></div></div>`;
  el.addEventListener("click", e => {
    if (e.target === el) { chiudiMenu(); return; }
    const b = e.target.closest("[data-doc-mo]"); if (!b || b.disabled) return;
    const az = b.dataset.docMo; if (az === "chiudi") { chiudiMenu(); return; }
    chiudiMenu(true);
    if (az === "apri") azApri(id); else if (az === "condividi") azCondividi(id);
    else if (az === "modifica") { const x = Doc.elenco().find(y => y.id === id); if (x) paginaNuovo(x); }
    else if (az === "elimina") azElimina(id);
  });
  moFuoco = da || document.activeElement; document.body.appendChild(el); document.body.classList.add("blocca-m"); mo = el;
  document.addEventListener("keydown", tastiMenu, true); const b0 = el.querySelector("[data-doc-mo=apri]:not([disabled])") || el.querySelector("button"); if (b0) b0.focus({ preventScroll: true });
}
function aggancia(pc) {
  const s = pc.querySelector("#k-documenti"); if (!s) return;
  s.addEventListener("click", e => {
    const f = e.target.closest("[data-doc-f]"); if (f) { filtro = f.dataset.docF; aggiorna(); return; }
    const b = e.target.closest("[data-doc-az]"); if (!b) return;
    if (b.dataset.docAz === "nuovo") { paginaNuovo(); return; }
    const it = b.closest(".doc-i"), id = it && it.dataset.id; if (!id) return;
    if (b.dataset.docAz === "apri") rigaApri(id); else if (b.dataset.docAz === "menu") apriMenu(id, b);
  });
  Doc.init().then(aggiorna);
}
Doc.onChange(aggiorna); Doc.init();
window.DocumentiUI = { html, aggancia, _s: { filtro: () => filtro, cache, corpo, valore } };
})();
