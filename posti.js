/* posti.js · v160: i posti (mercati, antiquari, negozi, terrazze, punti panoramici, posti per le foto) sono GUIDA DEL VIAGGIO: stanno nel Piano, nella scheda «Luoghi», sotto ogni tappa.
   I dati sono in posti-dati.js (ricerca su fonti pubbliche, con fonte e affidabilita'). Qui: a che tappa appartiene ogni posto, le chiusure contro il calendario del viaggio,
   la sezione «Posti da conoscere» di una tappa e l'elenco «Qui vicino» dentro la scheda di un luogo. Niente rete, niente salvataggi, niente voti. */
(function (root) {
"use strict";
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const motore = () => { try { return root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null); } catch { return null; } };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const icona = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
/* categoria: [plurale, singolare, icona] nell'ordine in cui compaiono */
const CAT = { mercato: ["Mercati", "Mercato", "carrello"], antiquario: ["Antiquari", "Antiquario", "libro"], negozio: ["Negozi", "Negozio", "sacchetto"], bottega: ["Botteghe", "Bottega", "forbici"], terrazza: ["Terrazze", "Terrazza", "tazza"], panoramico: ["Punti panoramici", "Punto panoramico", "guarda"], foto: ["Posti per le foto", "Posto per le foto", "camera"], altro: ["Altro", "Altro", "stella"] };
/* citta' -> tappa del Piano (Udaipur sta con Jodhpur, Agra con Jaipur); l'ordine e' quello in cui si incontrano */
const TAPPA_DI = { Delhi: "delhi", Jaisalmer: "jaisalmer", Jodhpur: "jodhpur", Udaipur: "jodhpur", Jaipur: "jaipur", Agra: "jaipur", Varanasi: "varanasi" };
const CITTA_DI = { delhi: ["Delhi"], jaisalmer: ["Jaisalmer"], jodhpur: ["Jodhpur", "Udaipur"], jaipur: ["Jaipur", "Agra"], varanasi: ["Varanasi"] };
const SETT = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"], LUNGO = { Dom: "domenica", Lun: "lunedì", Mar: "martedì", Mer: "mercoledì", Gio: "giovedì", Ven: "venerdì", Sab: "sabato" }, BREVE = { Dom: "dom", Lun: "lun", Mar: "mar", Mer: "mer", Gio: "gio", Ven: "ven", Sab: "sab" };
const voci = () => root.POSTI && Array.isArray(root.POSTI.voci) ? root.POSTI.voci : [];
const perId = id => voci().find(v => v.id === id) || null;
const dataOk = d => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(new Date(d + "T12:00:00Z"));
const giornoSett = d => dataOk(d) ? SETT[new Date(d + "T12:00:00Z").getUTCDay()] : null;
const ddmm = d => d.slice(8) + "/" + d.slice(5, 7), dataLunga = d => d.slice(8) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4);
const elenco = L => L.map(d => BREVE[giornoSett(d)] + " " + ddmm(d)).join(", ");
const luoghiGuida = () => { const o = {}; const G = root.GUIDA || {}; for (const [t, g] of Object.entries(G)) for (const l of g.luoghi || []) o[l.id] = { nome: l.nome, tappa: t }; return o; };
function conteggi() { const o = {}; for (const v of voci()) o[v.categoria] = (o[v.categoria] || 0) + 1; return o; }
const tappaDi = v => TAPPA_DI[v.citta] || null;
/* i posti di una tappa, raggruppati per citta' (se la tappa ne ha due) e per categoria; dentro il gruppo restano nell'ordine dei dati */
function postiTappa(tappa) {
  const out = [];
  for (const citta of CITTA_DI[tappa] || []) {
    const gruppi = Object.keys(CAT).map(cat => ({ cat, voci: voci().filter(v => v.citta === citta && v.categoria === cat) })).filter(g => g.voci.length);
    if (gruppi.length) out.push({ citta, n: gruppi.reduce((s, g) => s + g.voci.length, 0), gruppi });
  }
  return out;
}
const nPosti = tappa => postiTappa(tappa).reduce((s, c) => s + c.n, 0);
function postiVicini(luogoId) { return voci().filter(v => v.vicino_a && v.vicino_a.id === luogoId).sort((a, b) => a.vicino_a.distanza_m - b.vicino_a.distanza_m); }
/* i giorni del viaggio in cui sei in quella citta' (mattina o sera) e il posto, secondo la fonte, e' chiuso (o forse) */
function chiusureViaggio(v) {
  const ch = new Set(v.chiuso || []), fo = new Set(v.chiuso_forse || []), citta = v.luogo_vero || v.citta, out = { chiuso: [], forse: [] };
  if ((!ch.size && !fo.size) || !O || !O.GIORNI) return out;
  for (const g of O.GIORNI) { if (!(g.mattina === citta || g.sera === citta)) continue; const f = giornoSett(g.d); if (!f) continue; if (ch.has(f)) out.chiuso.push(g.d); else if (fo.has(f)) out.forse.push(g.d); }
  return out;
}
const giorniChiusi = (L, art) => L.map(g => LUNGO[g]).join(" e ");
function chip(t, cl) { return `<span class="pst-ch${cl ? " " + cl : ""}">${esc(t)}</span>`; }
function chipsPosto(v, nomi) {
  const cv = chiusureViaggio(v), out = [];
  if (cv.chiuso.length) out.push(chip("chiuso di " + giorniChiusi((v.chiuso || []).filter(g => cv.chiuso.some(d => giornoSett(d) === g))), "pst-no"));
  else if (cv.forse.length) out.push(chip("forse chiuso di " + giorniChiusi((v.chiuso_forse || []).filter(g => cv.forse.some(d => giornoSett(d) === g))), "pst-fo"));
  if (v.accesso === "libero") out.push(chip("ingresso libero")); else if (v.accesso && v.accesso !== "non so") out.push(chip(v.accesso));
  if (v.vicino_a && nomi[v.vicino_a.id]) out.push(chip("a " + v.vicino_a.distanza_m + " m da " + nomi[v.vicino_a.id].nome));
  return out.join("");
}
function schedaPosto(v, nomi, ic) {
  const c = CAT[v.categoria] || CAT.altro, cv = chiusureViaggio(v), M = motore(), lk = M && M.linkMappa ? M.linkMappa(v.punto[0], v.punto[1], 17) : null, righe = [];
  if (v.orari && v.orari !== "non so") righe.push(["Orari", v.orari]);
  if (cv.chiuso.length) righe.push(["Nel viaggio", "Secondo la fonte, chiuso nei giorni in cui sei qui: " + elenco(cv.chiuso) + "."]);
  if (cv.forse.length) righe.push(["Nel viaggio", "Forse chiuso (le fonti non concordano): " + elenco(cv.forse) + "."]);
  if (v.quando) righe.push(["Momento", v.quando + " (secondo la fonte)"]);
  righe.push(["Accesso", v.accesso || "non so"]); if (v.costo && v.costo !== "non so") righe.push(["Costo", v.costo]);
  const aff = { alta: "Affidabilità alta: più fonti", media: "Affidabilità media: una fonte seria", bassa: "Affidabilità bassa: una sola fonte debole" }[v.affidabilita] || "Affidabilità non nota";
  const vic = v.vicino_a && nomi[v.vicino_a.id] ? `<button type="button" class="pst-lg" data-luogo-vai="${esc(v.vicino_a.id)}">${ic("indietro")}<span>Vicino a <b>${esc(nomi[v.vicino_a.id].nome)}</b> · ${v.vicino_a.distanza_m} m</span></button>` : "";
  return `<details class="pst" id="pst-${esc(v.id)}" data-posto="${esc(v.id)}"><summary><i class="pst-ic">${ic(c[2])}</i><span class="pst-t"><b>${esc(v.nome)}</b><small>${esc(v.cosa_e)}</small><span class="pst-chs">${chipsPosto(v, nomi)}</span></span><i class="pst-chv" aria-hidden="true"></i></summary>`
    + `<div class="pst-c"><p class="pst-z">${esc(c[1])} · ${esc(v.zona || v.citta)}</p>${v.perche && v.perche !== v.cosa_e ? `<p>${esc(v.perche)}</p>` : ""}`
    + `<dl class="pst-dl">${righe.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>`
    + (v.avvertenze ? `<p class="pst-av">${ic("avviso")}<span>${esc(v.avvertenze)}</span></p>` : "") + (/stimat/i.test(v.note || "") && v.note ? `<p class="pst-no2">${esc(v.note)}</p>` : "")
    + `<p class="pst-aff">${esc(aff)}.</p><div class="pst-az">${lk ? `<a class="btn s lg-m" href="${esc(lk)}">${ic("posizione")}Apri in Guru Maps</a>` : ""}${vic}</div>`
    + `<details class="pst-fo"><summary>Fonte</summary><p>${esc(v.fonte)}</p></details></div></details>`;
}
/* la sezione di una tappa: dopo i luoghi della guida */
function htmlTappa(tappa, ic) {
  ic = ic || icona; const G = postiTappa(tappa); if (!G.length) return ""; const nomi = luoghiGuida(), n = nPosti(tappa), due = G.length > 1, ver = root.POSTI && root.POSTI.verificato_il;
  const corpo = G.map(c => (due ? `<h4 class="pst-citta">${esc(c.citta)} <span>${c.n}</span></h4>` : "") + c.gruppi.map(g => `<p class="lbl pst-k">${esc(CAT[g.cat][0])} <span>${g.voci.length}</span></p><div class="pst-l">${g.voci.map(v => schedaPosto(v, nomi, ic)).join("")}</div>`).join("")).join("");
  return `<section class="pst-sez" id="posti-${esc(tappa)}" data-posti="${esc(tappa)}"><h3 class="cap-s">Posti da conoscere <span>${n}</span></h3>`
    + `<p class="pst-in">Mercati, terrazze, negozi e punti panoramici da fonti pubbliche, con la fonte in ogni scheda.${ver ? " Verificati il " + esc(dataLunga(ver)) + ": orari e chiusure cambiano." : ""}</p>${corpo}</section>`;
}
/* dentro la scheda di un luogo: i posti entro 600 m (con la fonte), dal piu' vicino */
function htmlVicini(luogoId, ic) {
  ic = ic || icona; const L = postiVicini(luogoId); if (!L.length) return "";
  return `<p class="lbl">Qui vicino</p><div class="pst-vic">${L.map(v => { const c = CAT[v.categoria] || CAT.altro; return `<button type="button" class="pst-v" data-posto-vai="${esc(v.id)}"><i class="pst-ic">${ic(c[2])}</i><span><b>${esc(v.nome)}</b><small>${esc(c[1])} · a ${v.vicino_a.distanza_m} m</small></span></button>`; }).join("")}</div>`;
}
const API = { CAT, TAPPA_DI, CITTA_DI, conteggi, tappaDi, postiTappa, nPosti, postiVicini, perId, giornoSett, chiusureViaggio, schedaPosto, htmlTappa, htmlVicini };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Posti = API;
})(typeof window !== "undefined" ? window : globalThis);
