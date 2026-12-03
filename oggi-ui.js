/* oggi-ui.js · la scheda «Oggi» del Piano: cosa c'e' oggi (o quanto manca alla partenza). Il giorno e' quello dell'India (oggi.js), non quello del telefono.
   Due parti: modello(ms, ris, imp) = pura logica (si prova in Node), html(ms) = la scheda. Gli hotel e i contatti arrivano da «riservato» (Supabase): qui non c'e' niente di privato. */
(function (root) {
"use strict";
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const M = root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const FRASE_MOV = { aereo: "Oggi si vola", strada: "Oggi si viaggia in auto", treno: "Oggi si viaggia in treno" };
const SPECIALI = { "2026-12-25": ["Si parte", "Volo di notte per Delhi: atterriamo alle 03:15 del 26."], "2027-01-10": ["Si torna a casa", "Ultimo giorno: volo di rientro per Milano."] };
const ft = (d, o) => { const [y, m, g] = d.split("-"); return g + "." + m; };
function giornoDi(id) { const P = root.PIANO; if (!P || !id) return null; for (const t of P.tappe) for (const g of t.giorni) if (g.id === id) return Object.assign({ tappa: t.nome }, g); return null; }
function luoghiDi(id) {
  const G = root.GUIDA, PR = root.PRATICO || {}; if (!G || !id) return [];
  return Object.values(G).flatMap(t => t.luoghi).filter(l => (l.giorni || []).some(x => x[0] === id)).map(l => { const p = PR[l.id] || {}; return { id: l.id, nome: l.nome, orario: p.o || "", aperto: p.a !== false, momento: p.m || "" }; });
}
function hotelDi(ris, citta) {
  const r = ris && ris["k-hotel"]; if (!citta || !r || !Array.isArray(r.voci)) return null;
  const v = r.voci.find(x => Array.isArray(x) && typeof x[0] === "string" && x[0].startsWith(citta + " ·") && x[2] && typeof x[2] === "object" && x[2].ind);
  return v ? { titolo: v[0], notti: v[1], ex: v[2] } : null;
}
function modello(ms, ris, imp) {
  const i = O.info(ms), out = { fase: i.fase, data: i.data, n: i.n, di: i.di };
  if (i.fase === "prima") {
    out.giorni = i.giorniAllaPartenza;
    const P = root.PIANO, ka = P && P.kit ? P.kit.find(k => k.id === "k-aperti") : null;
    out.daChiudere = ka ? ka.voci.filter(([t]) => !(imp && imp(M.chiaveChiuso(t)) === true)).map(([t, d]) => ({ t, d })) : [];
    out.primo = O.perData(O.PARTENZA); return out;
  }
  if (i.fase === "dopo") return out;
  const r = i.riga, g = giornoDi(r.id), sp = SPECIALI[r.d] || null, citta = r.notte || r.sera || r.mattina;
  out.titolo = g ? g.titolo : sp ? sp[0] : "", out.gancio = g ? g.gancio : sp ? sp[1] : "", out.giorno = g ? g.giorno : "", out.dataIt = ft(r.d), out.id = r.id;
  out.citta = r.sera || r.mattina || r.notte; out.luce = O.testoLuce(r.d); out.mov = r.mov ? FRASE_MOV[r.mov] || "" : "";
  out.notte = r.notte; out.inTreno = r.notte === null && r.mov === "treno";
  out.hotel = hotelDi(ris, r.notte); out.luoghi = luoghiDi(r.id);
  const dom = O.perData(new Date(Date.UTC(...r.d.split("-").map((x, k) => k === 1 ? x - 1 : +x)) + 86400000).toISOString().slice(0, 10));
  if (dom) { const gd = giornoDi(dom.id), sd = SPECIALI[dom.d]; out.domani = { dataIt: ft(dom.d), titolo: gd ? gd.titolo : sd ? sd[0] : "", citta: dom.mattina || dom.notte || "" }; }
  return out;
}
/* ---------- schermata ---------- */
function html(ms) {
  const D = root.Dati, S = root.Sync, ris = S && S.riservato ? S.riservato() : {};
  if (S && S.ospite && S.ospite()) return "";
  const m = modello(Number.isFinite(ms) ? ms : Date.now(), ris, k => (D && D.pronto) ? D.imp(k) : undefined);
  const tel = root.Sos && root.Sos.telHref;
  if (m.fase === "prima") {
    const p = m.primo, g = giornoDi(p && p.id);
    return `<section class="og"><div class="og-top"><div class="k">Prima di partire</div><div class="og-big">${esc(m.giorni)}</div><p class="og-s">${m.giorni === 1 ? "giorno" : "giorni"} alla partenza · 25.12</p></div>
      <div class="og-c"><h3>Da chiudere</h3>${m.daChiudere.length ? `<ul class="og-l">${m.daChiudere.map(x => `<li><b>${esc(x.t.replace(/^\d+\s*·\s*/, ""))}</b><span>${esc(x.d.length > 110 ? x.d.slice(0, 107).replace(/\s+\S*$/, "") + "…" : x.d)}</span></li>`).join("")}</ul>` : `<p>Tutto fatto.</p>`}<button type="button" class="btn s" data-og="kit">${ic("valigia")}Apri il kit</button></div>
      <div class="og-c"><h3>Primo giorno</h3><p><b>26.12 · Delhi</b></p><p>${esc(g ? g.gancio : "Arrivo a Delhi alle 03:15, poi la città vecchia.")}</p></div>${azioni(false)}</section>`;
  }
  if (m.fase === "dopo") return `<section class="og"><div class="og-top"><div class="k">Viaggio concluso</div><div class="og-big">Casa</div><p class="og-s">Grazie di averlo fatto insieme.</p></div><div class="og-c"><button type="button" class="btn s" data-og="ricordo">${ic("piu")}Aggiungi un ricordo</button></div></section>`;
  const meteo = root.Utile && Utile.rigaMeteo && m.id ? Utile.rigaMeteo(m.id) : "";
  const righe = [m.citta && ["Dove", m.citta], m.mov && ["Spostamento", m.mov], m.luce && ["Luce", m.luce]].filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("") + meteo;
  let notte = "";
  if (m.hotel) { const h = m.hotel, href = tel ? tel(h.ex.tel) : null, nomeH = String(h.ex.ind).split(",")[0];
    notte = `<div class="og-c"><h3>Dove dormiamo stanotte</h3><p><b>${esc(h.titolo.split("·")[1] ? h.titolo.split("·")[1].trim() : h.titolo)}</b> · ${esc(h.notti || "")}</p><p class="og-ind">${esc(h.ex.ind)}</p><div class="og-az">${href ? `<a class="btn s" href="${esc(href)}">${ic("telefono")}Chiama</a>` : ""}${h.ex.hi ? `<button type="button" class="btn s" data-kit-hi="${esc(h.ex.hi)}" data-kit-nome="${esc(nomeH)}" data-kit-ind="${esc(h.ex.ind)}">${ic("persona")}Mostra all’autista</button>` : ""}${M && M.linkHotel ? `<a class="btn s" href="${esc(M.linkHotel(h.titolo, h.ex))}" target="_blank" rel="noopener">${ic("posizione")}Mappa</a>` : ""}</div></div>`; }
  else if (m.inTreno) notte = `<div class="og-c"><h3>Stanotte</h3><p>Si dorme sul treno Agra → Varanasi.</p></div>`;
  else if (m.notte) notte = `<div class="og-c"><h3>Dove dormiamo stanotte</h3><p><b>${esc(m.notte)}</b></p><p class="og-ind">L’hotel compare qui dopo il primo scarico dei dati, con la rete.</p></div>`;
  const luoghi = m.luoghi.length ? `<div class="og-c"><h3>Oggi in programma</h3><ul class="og-l">${m.luoghi.map(l => `<li><b>${esc(l.nome)}</b><span>${esc(l.orario ? (l.orario.length > 70 ? l.orario.slice(0, 67).replace(/\s+\S*$/, "") + "…" : l.orario) : "")}${l.aperto ? "" : " · potrebbe non essere visitabile"}</span></li>`).join("")}</ul>${m.id ? `<button type="button" class="btn s" data-og="giorno" data-id="${esc(m.id)}">${ic("calendario")}Il giorno nel dettaglio</button>` : ""}</div>` : "";
  const dom = m.domani ? `<p class="og-dom">Domani · ${esc(m.domani.dataIt)}${m.domani.citta ? " · " + esc(m.domani.citta) : ""}${m.domani.titolo ? ": " + esc(m.domani.titolo) : ""}</p>` : "";
  return `<section class="og"><div class="og-top"><div class="k">${esc(m.dataIt)}${m.giorno ? " · " + esc(m.giorno) : ""} · giorno ${m.n} di ${m.di}</div><h2>${esc(m.titolo)}</h2><p class="og-s">${esc(m.gancio)}</p></div>
    <div class="og-c">${righe ? `<dl class="og-dl">${righe}</dl>` : ""}${dom}</div>${notte}${luoghi}${azioni(true)}</section>`;
}
function azioni(viaggio) {
  return `<div class="og-az og-fin"><button type="button" class="btn og-sos" data-og="sos">${ic("croce")}SOS</button><button type="button" class="btn s" data-og="spese">${ic("ricevuta")}Spese</button><button type="button" class="btn s" data-og="ricordo">${ic("piu")}Ricordo</button></div>`;
}
const API = { modello, html, giornoDi, luoghiDi, hotelDi };
if (typeof module !== "undefined" && module.exports) { module.exports = API; }
else {
  root.OggiUI = API;
  root.document.addEventListener("click", e => {
    const b = e.target.closest("[data-og]"); if (!b) return; const a = b.dataset.og, doc = root.document, nav = s => { const x = doc.querySelector(`.nav button[data-sez=${s}]`); if (x) x.click(); };
    if (a === "sos") { const s = doc.querySelector(".nav [data-sos=apri]"); if (s) s.click(); }
    else if (a === "spese") nav("spese");
    else if (a === "ricordo") { nav("diario"); if (root.DiarioUI && root.DiarioUI._s) root.DiarioUI._s.paginaRicordo(null); }
    else if (a === "kit") doc.dispatchEvent(new root.CustomEvent("piano-tab", { detail: "kit" }));
    else if (a === "giorno") doc.dispatchEvent(new root.CustomEvent("piano-giorno", { detail: b.dataset.id }));
  });
}
})(typeof window !== "undefined" ? window : globalThis);
