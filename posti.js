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
/* v163 · recensioni e foto: un link che apre Google Maps con la RICERCA per nome e citta' (non per coordinate: con le coordinate si vedrebbe solo un puntino senza scheda).
   Si apre solo se tocchi il bottone; l'app non manda niente a nessuno. La ricerca e' scritta a mano per ogni posto (campo «ricerca» in posti-dati.js); se manca, si usa il nome senza parentesi e la citta'. */
const GMAPS = "https://www.google.com/maps/search/?api=1&query=";
function linkRecensioni(v) {
  if (!v) return null; const q = String(v.ricerca || (v.nome ? String(v.nome).replace(/\s*\([^)]*\)/g, "").trim() + ", " + (v.luogo_vero || v.citta || "") : "")).replace(/[\s,]+$/, "").trim();
  return q ? GMAPS + encodeURIComponent(q) : null;
}
const RANGE = /(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/g;
const hh = (h, m) => String(h).padStart(2, "0") + ":" + m;
const GG_SOLO = "domenica|lunedì|martedì|mercoledì|giovedì|venerdì|sabato";
/* v162 · gli orari delle fonti sono frasi lunghe («Dato in contrasto: 10:00-19:00 (Rajasthan Tour Planner, ...), 10:00-23:00 (Zingbus, ...)»): nella scheda va solo l'essenziale, il testo intero sta nel modale «Dettagli».
   Si prendono SOLO gli orari scritti nel testo (nessun orario inventato); se non ce n'e', si dice che non sono precisi. */
function orariBreve(txt) {
  const t = String(txt == null ? "" : txt).trim(); if (!t || /^non so$/i.test(t)) return { breve: "", dettagli: false };
  const rg = []; for (const m of t.matchAll(RANGE)) { const s = hh(m[1], m[2]) + "–" + hh(m[3], m[4]); if (!rg.includes(s)) rg.push(s); }
  const disc = /contrast|conflitt|discord|non concord/i.test(t); let b, m;
  if (rg.length) b = rg.slice(0, 2).join(" o ") + (disc && rg.length > 1 ? " · fonti discordi" : "");
  else if ((m = /(?:dalle|apertura|apre alle?)\s*(\d{1,2})[:.](\d{2})/i.exec(t))) b = "Dalle " + hh(m[1], m[2]);
  else if (/tutto il giorno|24 ore/i.test(t)) b = "Aperto tutto il giorno";
  else if ((m = new RegExp("solo (?:la |il )?(" + GG_SOLO + ")", "i").exec(t))) b = "Solo " + (/^domenica$/i.test(m[1]) ? "la " : "il ") + m[1].toLowerCase();
  else b = "Orari non precisi";
  return { breve: b, dettagli: !/^\d{1,2}[:.]\d{2}\s*[-–]\s*\d{1,2}[:.]\d{2}$/.test(t) };
}
/* v165 · come per gli orari: nella scheda va solo l'essenziale, il testo intero (con la fonte) sta nel modale «Dettagli». Non si scrive niente di nuovo: si toglie quello che sta tra parentesi, il nome della fonte davanti («Tripoto: ...») e tutto dopo il «;». Sopra 40 caratteri si taglia a una parola e si mette «…». */
const MAX_BREVE = 40;
function accorcia(t, togli) {
  const o = String(t == null ? "" : t).trim(); if (!o) return { breve: "", dettagli: false };
  let b = o.replace(/\s*\([^)]*\)/g, "").split(";")[0].trim(); b = togli(b).replace(/[\s,:.]+$/, "").trim();
  if (b.length > MAX_BREVE) { const c = b.slice(0, MAX_BREVE + 1), i = c.lastIndexOf(" "); b = (i > 15 ? c.slice(0, i) : b.slice(0, MAX_BREVE)).replace(/[\s,:.]+$/, "") + "…"; }
  return { breve: b, dettagli: b !== o };
}
const momentoBreve = t => accorcia(t, b => b.replace(/^[A-ZÀ-Ý][\w' ]{1,25}:\s*/, ""));
function costoBreve(t) { const r = accorcia(t, b => b.split(":")[0].replace(/^costo\s+/i, "")); return /^non so$/i.test(String(t == null ? "" : t).trim()) ? { breve: "", dettagli: false } : r; }
/* il bottone che apre la finestra «info» dell'app (stessa di «Leggi tutto» nelle schede dei luoghi): il gestore e' globale, in spese.js */
const infoBtn = (titolo, par, etichetta, cl) => `<button type="button" class="info-b kit-piu${cl ? " " + cl : ""}" data-info="${esc(JSON.stringify({ t: titolo, p: par }))}" aria-haspopup="dialog" aria-label="${esc(etichetta + ": " + titolo)}">${esc(etichetta)}</button>`;
const AFF = { alta: "alta, più fonti", media: "media, una fonte seria", bassa: "bassa, una sola fonte debole" };
function chip(t, cl) { return `<span class="pst-ch${cl ? " " + cl : ""}">${esc(t)}</span>`; }
function chipsPosto(v, nomi) {
  const cv = chiusureViaggio(v), out = [];
  if (cv.chiuso.length) out.push(chip("chiuso di " + giorniChiusi((v.chiuso || []).filter(g => cv.chiuso.some(d => giornoSett(d) === g))), "pst-no"));
  else if (cv.forse.length) out.push(chip("forse chiuso di " + giorniChiusi((v.chiuso_forse || []).filter(g => cv.forse.some(d => giornoSett(d) === g))), "pst-fo"));
  if (v.affidabilita === "bassa") out.push(chip("dato poco sicuro", "pst-fo"));
  if (v.accesso === "libero") out.push(chip("ingresso libero")); else if (v.accesso && v.accesso !== "non so") out.push(chip(v.accesso));
  if (v.vicino_a && nomi[v.vicino_a.id]) out.push(chip("a " + v.vicino_a.distanza_m + " m da " + nomi[v.vicino_a.id].nome));
  return out.join("");
}
function schedaPosto(v, nomi, ic) {
  const c = CAT[v.categoria] || CAT.altro, cv = chiusureViaggio(v), M = motore(), lk = M && M.linkMappa ? M.linkMappa(v.punto[0], v.punto[1], 17) : null, righe = [], ob = orariBreve(v.orari), gm = linkRecensioni(v);
  if (ob.breve) righe.push(["Orari", ob.breve, ob.dettagli ? infoBtn("Orari · " + v.nome, [["Secondo le fonti: ", String(v.orari)], "Orari e chiusure cambiano: controlla sul posto."], "Dettagli") : ""]);
  if (cv.chiuso.length) righe.push(["Chiuso", elenco(cv.chiuso) + " · secondo la fonte", ""]);
  if (cv.forse.length) righe.push(["Forse chiuso", elenco(cv.forse) + " · fonti non concordi", ""]);
  const mb = momentoBreve(v.quando), cb = costoBreve(v.costo);
  if (mb.breve) righe.push(["Momento", mb.breve, mb.dettagli ? infoBtn("Momento · " + v.nome, [["Secondo le fonti: ", String(v.quando)], "Orari e luce cambiano: controlla sul posto."], "Dettagli") : ""]);
  righe.push(["Accesso", v.accesso || "non so", ""]); if (cb.breve) righe.push(["Costo", cb.breve, cb.dettagli ? infoBtn("Costo · " + v.nome, [["Secondo le fonti: ", String(v.costo)], "I prezzi cambiano: controlla sul posto."], "Dettagli") : ""]);
  const det = []; if (v.perche && v.perche !== v.cosa_e) det.push(v.perche); if (v.avvertenze) det.push(["Attenzione: ", v.avvertenze]); if (/stimat/i.test(v.note || "") && v.note) det.push(v.note);
  det.push(["Affidabilità: ", AFF[v.affidabilita] || "non nota"]); det.push(["Fonte: ", String(v.fonte)]);
  const vic = v.vicino_a && nomi[v.vicino_a.id] ? `<button type="button" class="pst-lg" data-luogo-vai="${esc(v.vicino_a.id)}">${ic("indietro")}<span>Vicino a <b>${esc(nomi[v.vicino_a.id].nome)}</b> · ${v.vicino_a.distanza_m} m</span></button>` : "";
  return `<details class="pst" id="pst-${esc(v.id)}" data-posto="${esc(v.id)}"><summary><i class="pst-ic">${ic(c[2])}</i><span class="pst-t"><b>${esc(v.nome)}</b><small>${esc(v.cosa_e)}</small><span class="pst-chs">${chipsPosto(v, nomi)}</span></span><i class="pst-chv" aria-hidden="true"></i></summary>`
    + `<div class="pst-c"><p class="pst-z">${esc(c[1])} · ${esc(v.zona || v.citta)}</p>`
    + `<dl class="pst-dl">${righe.map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}${r[2]}</dd></div>`).join("")}</dl>`
    + `<div class="pst-az">${gm ? `<a class="btn s lg-m pst-gm" href="${esc(gm)}" target="_blank" rel="noopener" aria-label="Recensioni e foto su Google Maps (si apre fuori dall'app)">${ic("stella")}Recensioni e foto</a>` : ""}${lk ? `<a class="btn s lg-m" href="${esc(lk)}">${ic("posizione")}Apri in Guru Maps</a>` : ""}${vic}${infoBtn(v.nome, det, v.avvertenze ? "Avvertenze e fonte" : "Dettagli e fonte", "pst-det")}</div></div></details>`;
}
/* la sezione di una tappa: dopo i luoghi della guida */
function htmlTappa(tappa, ic) {
  ic = ic || icona; const G = postiTappa(tappa); if (!G.length) return ""; const nomi = luoghiGuida(), n = nPosti(tappa), due = G.length > 1, ver = root.POSTI && root.POSTI.verificato_il;
  const corpo = G.map(c => (due ? `<h4 class="pst-citta">${esc(c.citta)} <span>${c.n}</span></h4>` : "") + c.gruppi.map(g => `<p class="lbl pst-k">${esc(CAT[g.cat][0])} <span>${g.voci.length}</span></p><div class="pst-l">${g.voci.map(v => schedaPosto(v, nomi, ic)).join("")}</div>`).join("")).join("");
  return `<section class="pst-sez" id="posti-${esc(tappa)}" data-posti="${esc(tappa)}"><h3 class="cap-s">Posti da conoscere <span>${n}</span></h3>`
    + `<p class="pst-in">Mercati, terrazze, negozi e punti panoramici da fonti pubbliche, con la fonte in ogni scheda.${ver ? " Verificati il " + esc(dataLunga(ver)) + ": orari e chiusure cambiano." : ""}</p>${root.MappaPosti ? root.MappaPosti.htmlBlocco(tappa, n) : ""}${corpo}</section>`;
}
/* dentro la scheda di un luogo: i posti entro 600 m (con la fonte), dal piu' vicino */
function htmlVicini(luogoId, ic) {
  ic = ic || icona; const L = postiVicini(luogoId); if (!L.length) return "";
  return `<p class="lbl">Qui vicino</p><div class="pst-vic">${L.map(v => { const c = CAT[v.categoria] || CAT.altro; return `<button type="button" class="pst-v" data-posto-vai="${esc(v.id)}"><i class="pst-ic">${ic(c[2])}</i><span><b>${esc(v.nome)}</b><small>${esc(c[1])} · a ${v.vicino_a.distanza_m} m</small></span></button>`; }).join("")}</div>`;
}
const API = { CAT, TAPPA_DI, CITTA_DI, conteggi, tappaDi, postiTappa, nPosti, postiVicini, perId, giornoSett, chiusureViaggio, schedaPosto, htmlTappa, htmlVicini, orariBreve, momentoBreve, costoBreve, linkRecensioni };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Posti = API;
})(typeof window !== "undefined" ? window : globalThis);
