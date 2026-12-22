/* viaggio.js · tre piccole cose: convertitore rupie/euro (pulsante in Spese), spazio occupato da foto e video, avvisi su date particolari.
   Funziona senza rete. Il cambio è quello dell'app (impostazione «cambio», modificabile in Spese). */
(function (root) {
"use strict";
const CAMBIO_BASE = 101.71, LIMITE = 1000 * 1e6, AVVISO = 0.8 * LIMITE;   // 1 GB di file: piano gratuito Supabase
const num = s => { const t = String(s || "").trim().replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); return /^\d+(\.\d*)?$/.test(t) ? +t : null; };
const fmt = (n, dec) => new Intl.NumberFormat("it-IT", { maximumFractionDigits: dec, useGrouping: "always" }).format(n);
/* da = "inr" | "eur": il testo dell'altro campo ("" se quello scritto non è un numero) */
function converti(da, testo, cambio) {
  const n = num(testo), c = cambio > 0 ? cambio : CAMBIO_BASE; if (n === null) return "";
  return da === "inr" ? fmt(n / c, 2) : fmt(n * c, 0);
}
const mb = b => b >= 1e9 ? fmt(b / 1e9, 2) + " GB" : fmt(Math.round(b / 1e6), 0) + " MB";
const spazio = b => ({ testo: mb(b) + " di " + mb(LIMITE), pieno: b >= AVVISO });
/* Urs di Shah Jahan 2027: date annunciate (stampa di Agra, programma ASI), ricerca del 22.12.2026 */
const AVVISI = [{ dal: "2027-01-04", al: "2027-01-06", titolo: "Urs al Taj Mahal: folla molto alta",
  testo: "Dal 4 al 6 gennaio si ricorda Shah Jahan. Ingresso gratuito il 4 e il 5 dalle 14, il 6 tutto il giorno. Il 6 andate all’apertura, con la guida, e chiedete a lei come fare con le code." }];
const avvisoDi = d => AVVISI.find(a => d >= a.dal && d <= a.al) || null;
/* importo del convertitore -> spesa nuova: si parte dal primo passo con le rupie già scritte (in centesimi, come vuole Spese) */
function spesaDa(testoRupie) { const n = num(testoRupie); return n > 0 ? { inr: Math.round(n * 100), descr: "", cat: "ristoranti", daInizio: true } : null; }
const API = { spesaDa, CAMBIO_BASE, LIMITE, AVVISO, num, converti, spazio, avvisoDi };
if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
let usato = null;
const cambio = () => (root.UIKit && root.UIKit.cambio ? root.UIKit.cambio() : CAMBIO_BASE);
const valori = { inr: "", eur: "" };   // restano se la scheda si ridisegna
/* finestra del convertitore, dalla pagina Spese: sta in alto perché sotto c'è la tastiera */
let finestra = null;
function chiudi(subito) {
  if (!finestra) return; const el = finestra; finestra = null;
  if (subito === true || (root.matchMedia && root.matchMedia("(prefers-reduced-motion:reduce)").matches)) el.remove(); else { el.classList.add("esce"); el.style.pointerEvents = "none"; setTimeout(() => el.remove(), 200); } root.document.body.classList.remove("blocca-m"); root.document.removeEventListener("keydown", tasti, true); }
function tasti(e) { if (e.key === "Escape") chiudi(); }
API.apri = () => {
  const K = root.UIKit; if (!K) return; chiudi();
  const { esc, ic } = K, doc = root.document;
  const campo = (k, et) => `<label class="campo"><span>${et}</span><input data-conv="${k}" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(valori[k])}"></label>`;
  const el = doc.createElement("div"); el.className = "modale conv-modale"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "conv-t");
  el.innerHTML = `<div class="modale-c"><div class="modale-h"><h2 id="conv-t">Rupie ed euro</h2><button type="button" class="cerchio" data-conv-chiudi aria-label="Chiudi">${ic("chiudi")}</button></div><div class="modale-b"><div class="conv">${campo("inr", "Rupie")}${campo("eur", "Euro")}</div><button type="button" class="btn" data-conv-spesa${spesaDa(valori.inr) ? "" : " disabled"}>${ic("piu")}Segna come spesa</button><p class="conv-nota">Cambio ${esc(fmt(cambio(), 2))} ₹ per 1 €. Si cambia nelle impostazioni di Spese.</p></div></div>`;
  el.addEventListener("click", e => {
    if (e.target === el || e.target.closest("[data-conv-chiudi]")) return chiudi();
    if (!e.target.closest("[data-conv-spesa]")) return;
    const pre = spesaDa(valori.inr), U = root.SpeseUI;
    if (pre && U && U._s && U._s.paginaSpesa) { chiudi(true); U._s.paginaSpesa(null, pre); }
  });
  doc.body.appendChild(el); doc.body.classList.add("blocca-m"); finestra = el; doc.addEventListener("keydown", tasti, true);
  el.querySelector("[data-conv=inr]").focus({ preventScroll: true });
};
async function misura() {
  if (!root.Dati || !root.Dati.pronto || !root.Dati.pesoMedia) return;
  try { usato = await root.Dati.pesoMedia(); } catch { return; }
  root.document.querySelectorAll("[data-spazio]").forEach(e => { e.textContent = spazio(usato).testo; });
  root.document.querySelectorAll("[data-pieno]").forEach(e => { e.innerHTML = pieno(); });
}
API.misura = misura;
API.spazioTesto = () => (usato === null ? "calcolo…" : spazio(usato).testo);
const pieno = () => usato !== null && spazio(usato).pieno ? `<div class="og-c"><h3>Spazio online quasi pieno</h3><p>Foto e video occupano ${spazio(usato).testo}. Meglio foto che video fino al rientro.</p></div>` : "";
API.htmlSpazioPieno = () => `<div data-pieno>${pieno()}</div>`;   // il riquadro si riempie anche se la misura arriva dopo
root.document.addEventListener("input", e => {
  const da = e.target && e.target.dataset ? e.target.dataset.conv : null; if (!da) return;
  const altro = da === "inr" ? "eur" : "inr"; valori[da] = e.target.value; valori[altro] = converti(da, e.target.value, cambio());
  const o = e.target.closest(".conv").querySelector(`[data-conv=${altro}]`); if (o) o.value = valori[altro];
  const bt = e.target.closest(".modale-b").querySelector("[data-conv-spesa]"); if (bt) bt.disabled = !spesaDa(valori.inr);
});
root.Viaggio = API;
setTimeout(misura, 4000); root.document.addEventListener("visibilitychange", () => { if (!root.document.hidden) misura(); });
})(typeof window !== "undefined" ? window : globalThis);
