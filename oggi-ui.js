/* oggi-ui.js · la scheda «Oggi» del Piano: cosa c'e' oggi (o quanto manca alla partenza). Il giorno e' quello dell'India (oggi.js), non quello del telefono.
   Due parti: modello(ms, ris, imp) = pura logica (si prova in Node), html(ms) = la scheda. Hotel, voli e contatti arrivano da «riservato» (Supabase): qui non c'e' niente di privato. */
(function (root) {
"use strict";
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const M = root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const piu = (t, p, et) => `<button type="button" class="info-b kit-piu" data-info="${esc(JSON.stringify({ t, p }))}" aria-haspopup="dialog">${esc(et)}</button>`;
const corto = (s, n) => { s = String(s || ""); if (s.length <= n) return s; const c = s.slice(0, n), p = Math.max(c.lastIndexOf("; "), c.lastIndexOf(", "), c.lastIndexOf(". ")); return (p > n * 0.5 ? c.slice(0, p) : c.replace(/\s+\S*$/, "")) + "…"; };
const FRASE_MOV = { aereo: "Si vola", strada: "In auto", treno: "In treno" }, ICONA_MOV = { aereo: "aereo", strada: "auto", treno: "treno" };
const SPECIALI = { "2026-12-25": ["Si parte", "Volo di notte per Delhi: atterriamo alle 03:15 del 26."], "2027-01-10": ["Si torna a casa", "Ultimo giorno: volo di rientro per Milano."] };
const ft = d => { const [, m, g] = d.split("-"); return g + "." + m; };
function giornoDi(id) { const P = root.PIANO; if (!P || !id) return null; for (const t of P.tappe) for (const g of t.giorni) if (g.id === id) return Object.assign({ tappa: t.nome }, g); return null; }
function luoghiDi(id) {
  const G = root.GUIDA, PR = root.PRATICO || {}; if (!G || !id) return [];
  return Object.values(G).flatMap(t => t.luoghi).filter(l => (l.giorni || []).some(x => x[0] === id)).map(l => { const p = PR[l.id] || {}; return { id: l.id, nome: l.nome, orario: p.o || "", aperto: p.a !== false }; });
}
/* «Cosa serve»: le regole d'ingresso dei posti del giorno (dalle schede dei luoghi). Dalle 18 in India si guarda già a domani.
   In vista restano le prime due (i droni per ultimi: si ripetono ovunque); il resto si apre. */
function cosaServe(ms, data, oggiId, domaniId) {
  const sera = new Date(ms + 19800000).getUTCHours() >= 18 && new Date(ms + 19800000).toISOString().slice(0, 10) === data && !!domaniId;
  const PR = root.PRATICO || {};
  const posti = luoghiDi(sera ? domaniId : oggiId).map(l => { const r = ((PR[l.id] || {}).r || []).filter(Boolean); return { nome: l.nome, tutte: r, prime: r.filter(x => !/dron/i.test(x)).slice(0, 2) }; }).filter(x => x.prime.length);
  return posti.length ? { domani: sera, posti } : null;
}
function hotelDi(ris, citta) {
  const r = ris && ris["k-hotel"]; if (!citta || !r || !Array.isArray(r.voci)) return null;
  const v = r.voci.find(x => Array.isArray(x) && typeof x[0] === "string" && x[0].startsWith(citta + " ·") && x[2] && typeof x[2] === "object" && x[2].ind);
  return v ? { titolo: v[0], notti: v[1], ex: v[2] } : null;
}
/* i voli del giorno: le voci di «k-voli» il cui titolo contiene la data (es. «lun 28/12»). I codici di prenotazione non hanno data: non compaiono mai qui. */
function voliDi(ris, d) {
  const r = ris && ris["k-voli"]; if (!r || !Array.isArray(r.voci) || !d) return [];
  const [, mm, gg] = d.split("-"), re = new RegExp("(^|[^0-9])" + (+gg) + "/" + mm + "(?![0-9])");
  return r.voci.filter(v => Array.isArray(v) && typeof v[0] === "string" && re.test(v[0]) && /aereo/.test(JSON.stringify(v[2] || {})))
    .map(v => { const parti = v[0].split(" · "); return { titolo: v[0], tipo: parti[0], rotta: parti.length > 2 ? parti.slice(2).join(" · ") : v[0], righe: String(v[1] || "").split("\n").map(x => x.trim()).filter(Boolean), conferma: !!(v[2] && v[2].k === "cf") }; });
}
/* le prenotazioni del giorno (cena, barca, spettacolo...): le voci di «k-prenotazioni» il cui titolo contiene la data (es. «gio 31/12»). Stesso criterio dei voli. */
function prenotazioniDi(ris, d) {
  const r = ris && ris["k-prenotazioni"]; if (!r || !Array.isArray(r.voci) || !d) return [];
  const [, mm, gg] = d.split("-"), re = new RegExp("(^|[^0-9])" + (+gg) + "/" + mm + "(?![0-9])");
  return r.voci.filter(v => Array.isArray(v) && typeof v[0] === "string" && re.test(v[0]))
    .map(v => { const parti = v[0].split(" · "); return { titolo: v[0], tipo: parti[0], luogo: parti.length > 2 ? parti.slice(2).join(" · ") : "", righe: String(v[1] || "").split("\n").map(x => x.trim()).filter(Boolean), conferma: !!(v[2] && v[2].k === "cf") }; });
}
/* minima e massima «di solito» del mese per la citta' di oggi (clima tipico, utile-dati.js): serve finche' non ci sono le previsioni vere */
function climaGiorno(citta, data) {
  const U = root.Utile; if (!U || !U.climaDi || !citta || !data) return "";
  const cl = U.climaDi(citta); if (!cl) return ""; const k = data.slice(5, 7) === "12" ? "dic" : data.slice(5, 7) === "01" ? "gen" : null, v = k && cl.mesi && cl.mesi[k];
  if (v) return "di solito " + Math.round(v[0]) + "–" + Math.round(v[1]) + " °C"; if (cl.stima) return "stima ~" + cl.stima.tmin + "–" + cl.stima.tmax + " °C"; return "";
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
  const r = i.riga, g = giornoDi(r.id), sp = SPECIALI[r.d] || null;
  out.titolo = g ? g.titolo : sp ? sp[0] : "", out.gancio = g ? g.gancio : sp ? sp[1] : "", out.giorno = g ? g.giorno : "", out.dataIt = ft(r.d), out.id = r.id;
  out.citta = r.sera || r.mattina || r.notte; out.luce = O.testoLuce(r.d); out.mov = r.mov ? FRASE_MOV[r.mov] || "" : ""; out.movTipo = r.mov || null;
  out.notte = r.notte; out.inTreno = r.notte === null && r.mov === "treno";
  out.hotel = hotelDi(ris, r.notte); out.luoghi = luoghiDi(r.id); out.voli = voliDi(ris, r.d); out.prenotazioni = prenotazioniDi(ris, r.d);
  const dom = O.perData(new Date(Date.UTC(...r.d.split("-").map((x, k) => k === 1 ? x - 1 : +x)) + 86400000).toISOString().slice(0, 10));
  out.serve = cosaServe(ms, r.d, r.id, dom ? dom.id : null);
  if (dom) { const gd = giornoDi(dom.id), sd = SPECIALI[dom.d]; out.domani = { dataIt: ft(dom.d), titolo: gd ? gd.titolo : sd ? sd[0] : "", citta: dom.mattina || dom.notte || "" }; }
  return out;
}
/* v176: controllo «Pronti a partire» (logica pura): ogni riga e' [ok, testo, cosa manca] */
function pronti(ris, imp, amb) {
  const out = [], S = root.Sos, voci = k => ris && ris[k] && Array.isArray(ris[k].voci) && ris[k].voci.length > 0;
  if (amb.configurato) out.push([!!amb.accesso, "Accesso fatto", "Entra con la tua email"]);
  const mancano = [!voci("k-hotel") && "hotel", !voci("k-voli") && "voli", !(ris && ris["k-polizze"]) && "polizze", !(S && S.contattiTour && S.contattiTour(ris || {}).length) && "contatti dell’agenzia"].filter(Boolean);
  out.push([!mancano.length, "Dati del viaggio scaricati", "Mancano: " + mancano.join(", ")]);
  out.push([!!amb.offline, "App salvata per l’uso senza rete" + (amb.versione ? " · " + amb.versione : ""), "Riaprila una volta con la rete"]);
  if (S && S.stato && S.normalizza) M.IDS.forEach(id => { const s = S.stato(S.normalizza(imp ? imp(S.chiave(id)) : undefined)); out.push([s.compilata, "Scheda SOS di " + ((M.PERSONE || []).find(p => p.id === id) || { nome: id }).nome, "Manca: " + s.mancano.join(", ")]); });
  return out;
}
let versione = "";
function htmlPronti(ris, imp) {
  const S = root.Sync, st = S && S.stato ? S.stato() : null, sw = root.navigator && root.navigator.serviceWorker;
  const righe = pronti(ris, imp, { configurato: !!(st && st.configurato), accesso: !!(st && st.sbloccato), offline: !!(sw && sw.controller), versione });
  const n = righe.filter(r => !r[0]).length;
  return `<div class="og-c"><h3>${ic("spunta")}Pronti a partire</h3><p class="og-ind">${n ? (n === 1 ? "Manca una cosa" : "Mancano " + n + " cose") + " su questo telefono." : "Questo telefono è pronto."}</p>
    <ul class="og-l og-pronti">${righe.map(([ok, t, m]) => `<li class="${ok ? "si" : "no"}"><i>${ic(ok ? "spunta" : "avviso")}</i><span><b>${esc(t)}</b>${ok ? "" : `<small class="og-av">${esc(m)}</small>`}</span></li>`).join("")}</ul>
    <button type="button" class="btn s" data-og="sos">${ic("croce")}Apri le schede SOS</button></div>`;
}
/* ---------- schermata ---------- */
const chip = (icona, k, v, largo) => `<div class="og-chip${largo ? " og-w" : ""}"><i>${ic(icona)}</i><span><small>${esc(k)}</small>${v}</span></div>`;
const tile = (icona, testo, extra) => `<${extra.tag || "button"} ${extra.attr || ""} class="og-t${extra.cls ? " " + extra.cls : ""}">${ic(icona)}<span>${esc(testo)}</span></${extra.tag || "button"}>`;
function azioni() {
  return `<div class="og-fin">${tile("croce", "SOS", { attr: 'type="button" data-og="sos"', cls: "og-sos" })}${tile("ricevuta", "Spese", { attr: 'type="button" data-og="spese"' })}${tile("piu", "Ricordo", { attr: 'type="button" data-og="ricordo"' })}</div>`;
}
function html(ms) {
  const D = root.Dati, S = root.Sync, ris = S && S.riservato ? S.riservato() : {};
  if (S && S.ospite && S.ospite()) return "";
  const m = modello(Number.isFinite(ms) ? ms : Date.now(), ris, k => (D && D.pronto) ? D.imp(k) : undefined);
  const tel = root.Sos && root.Sos.telHref;
  if (m.fase === "prima") {
    const p = m.primo, g = giornoDi(p && p.id);
    return `<section class="og"><div class="og-top og-doppio"><div class="k">Prima di partire</div><div class="og-big">${esc(m.giorni)}</div><p class="og-s">${m.giorni === 1 ? "giorno" : "giorni"} alla partenza · 25.12</p></div>
      ${htmlPronti(ris, k => (D && D.pronto) ? D.imp(k) : undefined)}
      <div class="og-c"><h3>${ic("valigia")}Da chiudere</h3>${m.daChiudere.length ? `<ul class="og-l og-chk">${m.daChiudere.map(x => `<li><i></i><b>${esc(x.t.replace(/^\d+\s*·\s*/, ""))}</b></li>`).join("")}</ul>` : `<p class="og-ok">${ic("spunta")}Tutto fatto</p>`}<button type="button" class="btn s" data-og="kit">${ic("valigia")}Apri il kit</button></div>
      <div class="og-c"><h3>${ic("calendario")}Primo giorno · 26.12 · Delhi</h3><p>${esc(g ? g.gancio : "Arrivo a Delhi alle 03:15, poi la città vecchia.")}</p></div>${azioni()}</section>`;
  }
  if (m.fase === "dopo") return `<section class="og"><div class="og-top"><div class="k">Viaggio concluso</div><div class="og-big">Casa</div><p class="og-s">Grazie di averlo fatto insieme.</p></div><div class="og-fin"><button type="button" class="og-t" data-og="ricordo">${ic("piu")}<span>Aggiungi un ricordo</span></button></div></section>`;
  const mt = root.Utile && Utile.rigaMeteo && m.id ? /data-meteo="([^"]*)">([^<]*)</.exec(Utile.rigaMeteo(m.id)) : null;
  const clima = mt && /^(previsione dal|non ancora)/.test(mt[2]) ? climaGiorno(m.citta, m.data) : "";
  const aria = root.Aria && m.citta ? root.Aria.testo(m.citta, Number.isFinite(ms) ? ms : Date.now()) : "";
  const chips = [m.citta && chip("posizione", "Dove", esc(m.citta)), m.mov && chip(ICONA_MOV[m.movTipo] || "aereo", "Oggi", esc(m.mov)), m.luce && chip("sole", "Luce", esc(m.luce.replace("alba ", "alba ").replace(" · ", " · ")), true), clima ? chip("goccia", "Temperature", esc(clima), true) : mt && chip("goccia", "Meteo", `<span data-meteo="${mt[1]}">${mt[2]}</span>`, true), aria && chip("avviso", "Aria", esc(aria), true)].filter(Boolean).join("");
  let voli = "";
  if (m.voli.length) voli = `<div class="og-c"><h3>${ic("aereo")}Volo di oggi</h3>${m.voli.map(v => `<p class="og-vt">${esc(v.rotta)}</p>${v.conferma ? `<p class="og-cf">${ic("avviso", "g")}Compagnia e numero da confermare con l’agenzia</p>` : ""}<ul class="og-vl">${v.righe.slice(0, 3).map(r => `<li>${esc(r)}</li>`).join("")}</ul>${v.righe.length > 3 ? piu(v.titolo, v.righe, "Tutti i dettagli") : ""}`).join("")}</div>`;
  const pren = (m.prenotazioni || []).map(v => `<div class="og-c"><h3>${ic("tazza")}Stasera · ${esc(v.tipo)}</h3>${v.luogo ? `<p class="og-vt">${esc(v.luogo)}</p>` : ""}${v.conferma ? `<p class="og-cf">${ic("avviso", "g")}Orario e dettagli da confermare</p>` : ""}<ul class="og-vl">${v.righe.slice(0, 3).map(r => `<li>${esc(r)}</li>`).join("")}</ul>${v.righe.length > 3 ? piu(v.titolo, v.righe, "Tutti i dettagli") : ""}</div>`).join("");
  let notte = "";
  if (m.hotel) { const h = m.hotel, href = tel ? tel(h.ex.tel) : null, nomeH = String(h.ex.ind).split(",")[0], nome = h.titolo.includes("·") ? h.titolo.split("·")[1].trim() : h.titolo;
    notte = `<div class="og-c"><h3>${ic("letto")}Stanotte dormiamo</h3><p class="og-hn"><b>${esc(nome)}</b><span>${esc(h.notti || "")}</span></p><p class="og-ind">${esc(corto(h.ex.ind, 48))} ${piu("Indirizzo · " + nome, [h.ex.ind], "Indirizzo completo")}</p>
      <div class="og-ab">${href ? `<a class="og-t og-b" href="${esc(href)}">${ic("telefono")}<span>Chiama</span></a>` : ""}${h.ex.hi ? `<button type="button" class="og-t og-b" data-kit-hi="${esc(h.ex.hi)}" data-kit-nome="${esc(nomeH)}" data-kit-ind="${esc(h.ex.ind)}">${ic("persona")}<span>All’autista</span></button>` : ""}${M && M.linkHotel ? `<a class="og-t og-b" href="${esc(M.linkHotel(h.titolo, h.ex))}" target="_blank" rel="noopener">${ic("posizione")}<span>Mappa</span></a>` : ""}</div></div>`; }
  else if (m.inTreno) notte = `<div class="og-c"><h3>${ic("treno")}Stanotte</h3><p>Si dorme sul treno Agra → Varanasi.</p></div>`;
  else if (m.notte) notte = `<div class="og-c"><h3>${ic("letto")}Stanotte dormiamo</h3><p class="og-hn"><b>${esc(m.notte)}</b></p><p class="og-ind">L’hotel compare qui dopo il primo scarico dei dati, con la rete.</p></div>`;
  const tutti = m.luoghi, mostrati = tutti.slice(0, 5);
  const luoghi = tutti.length ? `<div class="og-c"><h3>${ic("calendario")}Oggi in programma</h3><ul class="og-l og-lg">${mostrati.map(l => `<li><i>${ic("posizione")}</i><span><b>${esc(l.nome)}</b>${l.aperto ? (l.orario ? `<small>${esc(corto(l.orario, 38))}</small>` : "") : `<small class="og-av">potrebbe non essere visitabile</small>`}</span></li>`).join("")}</ul>${tutti.length > 5 ? `<p class="og-ind">e altri ${tutti.length - 5} luoghi</p>` : ""}${m.id ? `<button type="button" class="btn s" data-og="giorno" data-id="${esc(m.id)}">${ic("calendario")}Il giorno nel dettaglio</button>` : ""}</div>` : "";
  const serve = m.serve ? `<div class="og-c og-serve"><h3>${ic("valigia")}Cosa serve ${m.serve.domani ? "domani" : "oggi"}</h3><ul>${m.serve.posti.map(p => `<li><b>${esc(p.nome)}</b><span>${p.prime.map(esc).join(" · ")}</span>${p.tutte.length > p.prime.length ? piu("Cosa serve · " + p.nome, p.tutte, "Tutte le regole") : ""}</li>`).join("")}</ul></div>` : "";
  const V = root.Viaggio, av = V && V.avvisoDi(m.data);
  const avviso = av ? `<div class="og-c"><h3>${ic("avviso")}${esc(av.titolo)}</h3><p>${esc(av.testo)}</p></div>` : "";
  const extra = V && V.htmlSpazioPieno ? V.htmlSpazioPieno() : "";
  const dom = m.domani ? `<div class="og-dom"><i>${ic("avanti")}</i><span><small>Domani · ${esc(m.domani.dataIt)}</small>${m.domani.citta ? esc(m.domani.citta) : ""}${m.domani.titolo ? " · " + esc(m.domani.titolo) : ""}</span></div>` : "";
  return `<section class="og"><div class="og-top"><div class="k">${esc(m.dataIt)}${m.giorno ? " · " + esc(m.giorno) : ""} · giorno ${m.n} di ${m.di}</div><h2>${esc(m.titolo)}</h2><p class="og-s">${esc(m.gancio)}</p></div>
    ${chips ? `<div class="og-chips">${chips}</div>` : ""}${avviso}${voli}${notte}${luoghi}${serve}${pren}${extra}${dom}${azioni()}</section>`;
}
const API = { cosaServe, modello, pronti, html, giornoDi, luoghiDi, hotelDi, voliDi, prenotazioniDi };
if (typeof module !== "undefined" && module.exports) { module.exports = API; }
else {
  root.OggiUI = API;
  if (root.caches) root.caches.keys().then(k => { const c = k.filter(x => /^india-v\d+$/.test(x)).sort().pop(); if (c) versione = c.slice(6); }).catch(() => {});
  root.document.addEventListener("click", e => {
    const b = e.target.closest("[data-og]"); if (!b) return; const a = b.dataset.og, doc = root.document, nav = s => { const x = doc.querySelector(`.nav button[data-sez=${s}]`); if (x) x.click(); };
    if (a === "sos") { const s = doc.querySelector("[data-sos=apri]"); if (s) s.click(); }
    else if (a === "spese") nav("spese");
    else if (a === "ricordo") { nav("diario"); if (root.DiarioUI && root.DiarioUI._s) root.DiarioUI._s.paginaRicordo(null); }
    else if (a === "kit") doc.dispatchEvent(new root.CustomEvent("piano-tab", { detail: "kit" }));
    else if (a === "giorno") doc.dispatchEvent(new root.CustomEvent("piano-giorno", { detail: b.dataset.id }));
  });
}
})(typeof window !== "undefined" ? window : globalThis);
