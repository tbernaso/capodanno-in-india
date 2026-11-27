
/* spese.js · schermate delle Spese. Parla con Motore (conti) e Dati (archivio). */
(function () {
"use strict";
const M = window.Motore, D = window.Dati;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ic = (n, cl = "i") => `<svg class="${cl}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const nome = M.nome;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const elenco = a => a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a[a.length - 1];
const tz = () => -new Date().getTimezoneOffset();
const CAMBIO_BASE = 101.71;
const cambio = () => { const c = D.imp("cambio"); return typeof c === "number" && c > 0 ? c : CAMBIO_BASE; };
const inpVal = v => v % 100 === 0 ? String(v / 100) : M.importoInput(v);
// equivalente indicativo in rupie (a rupie intere) di un importo in centesimi di euro
const rup = eur => Math.round(eur * cambio() / 100) * 100;
const dop = (eur, inr, ap) => `<span class="dop"><span class="v-eur">${M.fmtEUR(eur)}</span><span class="v-inr">${ap ? "≈ " : ""}${M.fmtINR(inr)}</span></span>`;
const dopSegno = eur => `<span class="dop"><span class="v-eur">${M.fmtSegno(eur)}</span><span class="v-inr">≈ ${eur > 0 ? "+" : eur < 0 ? "−" : ""}${M.fmtINR(Math.abs(rup(eur)))}</span></span>`;
function coppie(v) {
  const inr = v.currency === "INR";
  const so = inr ? (v.shares.every(x => Number.isInteger(x.orig)) ? v.shares.map(x => x.orig) : M.allocate(v.amountOrig, v.shares.map(x => x.eur))) : v.shares.map(x => rup(x.eur));
  return {
    tot: dop(v.amountEUR, inr ? v.amountOrig : rup(v.amountEUR), !inr),
    payers: (v.payers || []).map(p => ({ person: p.person, h: dop(p.eur, inr ? p.orig : rup(p.eur), !inr) })),
    shares: v.shares.map((x, i) => ({ person: x.person, h: dop(x.eur, so[i], !inr) })),
  };
}

const CATEGORIE = [
  ["alloggio", "Alloggio", "casa"], ["ristoranti", "Ristoranti", "tazza"], ["street", "Street food e bar", "sacchetto"], ["spesa", "Spesa e acqua", "carrello"],
  ["voli", "Voli", "valigia"], ["treni", "Treni e bus", "camion"], ["taxi", "Taxi e tuk-tuk", "posizione"], ["ingressi", "Ingressi e attività", "camera"],
  ["shopping", "Shopping e regali", "scatola"], ["salute", "Pratiche e salute", "croce"], ["sim", "SIM e dati", "telefono"], ["mance", "Mance", "cuore"],
  ["commissioni", "Commissioni", "carta"], ["altro", "Altro", "altro"],
];
const catLabel = id => (CATEGORIE.find(c => c[0] === id) || [0, id])[1];
const catIcon = id => (CATEGORIE.find(c => c[0] === id) || [0, 0, "altro"])[2];
const MODI = [["equal", "In parti uguali"], ["exact", "Importi precisi"], ["percent", "Percentuali"], ["shares", "Quote"]];
const titoloVoce = v => v.kind === "settlement" ? `Rimborso ${nome(v.from)} → ${nome(v.to)}` : (v.description || catLabel(v.category));

const chi = () => { try { const v = localStorage.getItem("chi"); return M.IDS.includes(v) ? v : null; } catch { return null; } };
const impostaChi = id => { try { localStorage.setItem("chi", id); } catch {} };

let toastT;
function toast(t, err) {
  let el = $(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = t; el.className = "toast on" + (err ? " err" : "");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 3600);
}
const pagine = [];
function apri(html, setup) {
  const el = document.createElement("div");
  el.className = "pagina"; el.dataset.tema = "zafferano"; el.setAttribute("role", "dialog");
  el.innerHTML = html; document.body.appendChild(el); document.body.classList.add("blocca"); pagine.push(el);
  el.addEventListener("click", e => { const b = e.target.closest("[data-az=indietro]"); if (b) chiudi(el); });
  setup && setup(el); return el;
}
function chiudi(el) { const i = pagine.indexOf(el); if (i >= 0) pagine.splice(i, 1); el.remove(); if (!pagine.length) document.body.classList.remove("blocca"); }
function chiudiTutte() { [...pagine].forEach(chiudi); }
const topBar = (titolo, chiudibile = true) => `<div class="top">${chiudibile ? `<button type="button" class="cerchio" data-az="indietro" aria-label="Chiudi">${ic("chiudi")}</button>` : `<span></span>`}<span class="marchio"><span>${esc(titolo)}</span></span><span class="vc"></span></div>`;
const datoRiga = (k, v) => `<div class="dato"><span>${k}</span><b>${v}</b></div>`;

function posizione() {
  return new Promise(res => {
    if (!navigator.geolocation) return res(null);
    try {
      navigator.geolocation.getCurrentPosition(
        p => res({ lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6), acc: p.coords.accuracy, ts: p.timestamp, age: Math.max(0, Date.now() - p.timestamp) }),
        () => res(null), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    } catch { res(null); }
  });
}

/* ================= SCHERMATA PRINCIPALE ================= */
const S = { tab: "spese", filtro: { persona: "", cat: "" }, limite: 30, eliminate: false };
let root = null;
const oggi = () => M.giornoChiave(Date.now(), tz());

function riga(v) {
  const s = v.kind === "settlement";
  const chiPaga = s ? "Rimborso" : "Pagato da " + elenco(v.payers.map(p => nome(p.person)));
  const luogo = v.pos ? M.luogoDi(v.pos) : "senza posizione";
  const sub = `${M.fmtOra(v.when, v.tzMin)} · ${chiPaga} · ${luogo}`;
  const orig = `<span class="v-inr">${v.currency === "INR" ? M.fmtINR(v.amountOrig) : "≈ " + M.fmtINR(rup(v.amountEUR))}</span>`;
  const el = v.deleted ? `<span class="stato r-allerta">${ic("avviso", "g")}Eliminata</span>` : "";
  return `<div class="riga${v.deleted ? " elim" : ""}" role="button" tabindex="0" data-id="${esc(v.id)}"><span class="ic">${ic(s ? "freccia" : catIcon(v.category))}</span><div class="m"><b>${esc(titoloVoce(v))}</b><span class="sec">${esc(sub)}</span></div><div class="dx"><span class="imp v-eur">${M.fmtEUR(v.amountEUR)}</span>${orig}${el}</div>${ic("avanti", "chev")}</div>`;
}
function passa(v) {
  const f = S.filtro;
  if (f.persona) {
    const ok = v.kind === "expense" ? v.payers.some(p => p.person === f.persona) : (v.from === f.persona || v.to === f.persona);
    if (!ok) return false;
  }
  if (f.cat && (v.kind !== "expense" || v.category !== f.cat)) return false;
  return true;
}
function tabSpese(voci) {
  const lista = voci.filter(v => (S.eliminate || !v.deleted) && passa(v)).sort((a, b) => b.when - a.when);
  const nElim = voci.filter(v => v.deleted).length;
  const capsule = [S.filtro.persona && `Pagate da ${nome(S.filtro.persona)}`, S.filtro.cat && catLabel(S.filtro.cat)].filter(Boolean).map(t => `<span class="capsule">${esc(t)}</span>`).join("");
  let h = `<div class="barra-filtri"><button type="button" class="btn s sm" data-az="filtri">${ic("filtri")}Filtri</button>${capsule}</div>`;
  if (!lista.length) {
    h += `<div class="vuoto"><p>${voci.some(v => !v.deleted) ? "Nessuna spesa con questi filtri." : "Nessuna spesa ancora. Aggiungi la prima con il pulsante qui sotto."}</p></div>`;
  } else {
    const vis = lista.slice(0, S.limite), perGiorno = new Map();
    for (const v of lista) if (!v.deleted && v.kind === "expense") { const k = M.giornoChiave(v.when, v.tzMin); perGiorno.set(k, (perGiorno.get(k) || 0) + v.amountEUR); }
    let giorno = null, aperto = false;
    for (const v of vis) {
      const k = M.giornoChiave(v.when, v.tzMin);
      if (k !== giorno) {
        if (aperto) h += `</div>`;
        giorno = k; aperto = true;
        h += `<h2 class="gh"><span>${esc(M.fmtGiorno(k))}</span><span class="sec">${M.fmtEUR(perGiorno.get(k) || 0)}</span></h2><div class="lista">`;
      }
      h += riga(v);
    }
    if (aperto) h += `</div>`;
    if (lista.length > vis.length) h += `<button type="button" class="btn s piu-b" data-az="altre">Mostra altre ${lista.length - vis.length}</button>`;
  }
  if (nElim) h += `<button type="button" class="btn t piu-b" data-az="eliminate">${S.eliminate ? "Nascondi" : "Mostra"} le eliminate (${nElim})</button>`;
  return h;
}
function tabSaldi(voci) {
  const bal = M.computeBalances(voci), st = M.statistiche(voci, { oggi: oggi() }), tr = M.minimalTransfers(bal);
  let h = `<h2>Saldi</h2>`;
  for (const id of M.IDS) {
    const b = bal[id], pp = st.perPersona[id], et = b > 0 ? "deve ricevere" : b < 0 ? "deve dare" : "è in pari";
    h += `<div class="dato"><span>${esc(nome(id))}<small class="sec bl">${et} · ha pagato ${M.fmtEUR(pp.pagato)}, doveva ${M.fmtEUR(pp.dovuto)}</small></span><b>${dopSegno(b)}</b></div>`;
  }
  h += `<h2>Per pareggiare</h2>`;
  if (!tr.length) h += `<div class="vuoto"><p>${voci.some(v => !v.deleted) ? "Siete in pari." : "Nessun saldo da pareggiare."}</p></div>`;
  tr.forEach((t, i) => { h += `<div class="trasf"><div><b>${esc(nome(t.from))} → ${esc(nome(t.to))}</b>${dop(t.amountEUR, rup(t.amountEUR), true)}</div><button type="button" class="btn s sm" data-az="trasf" data-i="${i}">Registra</button></div>`; });
  h += `<button type="button" class="btn s piu-b" data-az="nuovo-rimborso">Nuovo rimborso</button>`;
  const rimb = voci.filter(v => v.kind === "settlement" && !v.deleted).sort((a, b) => b.when - a.when);
  if (rimb.length) h += `<h2>Rimborsi registrati</h2><div class="lista">${rimb.map(riga).join("")}</div>`;
  return h;
}
function barre(items, fmt) {
  const max = Math.max(1, ...items.map(i => i.total));
  return items.map(i => `<div class="bar"><div class="bt"><span>${esc(i.label)}</span><b>${fmt(i.total)}</b></div><div class="bb"><i style="width:${Math.max(2, Math.round(i.total / max * 100))}%"></i></div></div>`).join("");
}
function tabDashboard(voci) {
  const st = M.statistiche(voci, { oggi: oggi() });
  if (!st.numSpese) return `<div class="vuoto"><p>Quando ci sono spese, qui trovi i dati chiave.</p></div>`;
  let h = `<h2>In sintesi</h2>` + datoRiga("Totale speso", dop(st.totalEUR, rup(st.totalEUR), true)) + datoRiga("Media al giorno", dop(st.mediaGiorno, rup(st.mediaGiorno), true)) +
    (st.stima != null ? datoRiga("Stima a fine viaggio", dop(st.stima, rup(st.stima), true)) : "") + datoRiga("Spese registrate", String(st.numSpese));
  h += `<h2>Per persona</h2>` + M.IDS.map(id => { const p = st.perPersona[id]; return `<div class="dato"><span>${esc(nome(id))}<small class="sec bl">doveva ${M.fmtEUR(p.dovuto)}</small></span><b>${dop(p.pagato, rup(p.pagato), true)}</b></div>`; }).join("") +
    `<p class="nota nota-m">Il numero a destra è quanto ha pagato.</p>`;
  h += `<h2>Per categoria</h2>` + barre(st.perCategoria.map(c => ({ label: catLabel(c.key), total: c.total })), M.fmtEUR);
  const gg = [...st.perGiorno].sort((a, b) => a.key.localeCompare(b.key));
  h += `<h2>Per giorno</h2>` + barre(gg.map(g => ({ label: M.fmtGiornoBreve(g.key), total: g.total })), M.fmtEUR);
  h += `<h2>Per luogo</h2>` + barre(st.perLuogo.map(l => ({ label: l.key, total: l.total })), M.fmtEUR);
  if (st.inr.count) h += `<h2>Rupie ed euro</h2>` + datoRiga("Speso in rupie", M.fmtINR(st.inr.orig)) + datoRiga("Equivalente in euro", M.fmtEUR(st.inr.eur)) +
    datoRiga("Cambio medio", `${M.fmtTasso(st.inr.tassoMedio)} ₹ per 1 €`) + datoRiga("Quota sul totale", M.fmtPerc(Math.round(st.inr.quota * 10000)));
  h += `<h2>Le spese più alte</h2><div class="lista">${st.top.map(riga).join("")}</div>`;
  return h;
}
function render() {
  if (!root || !D.pronto) return;
  try {
    const voci = D.voci(), st = M.statistiche(voci, { oggi: oggi() }), tot = M.fmtEUR(st.totalEUR);
    const sotto = st.numSpese ? `${M.fmtEUR(st.mediaGiorno)} al giorno` + (st.stima != null ? ` · stima a fine viaggio ${M.fmtEUR(st.stima)}` : "") : "Nessuna spesa registrata";
    const tabs = [["spese", "Spese"], ["saldi", "Saldi"], ["dash", "Dashboard"]], me = chi();
    const avv = D.persistente ? "" : `<p class="avv-p">${ic("avviso", "g")}Questo telefono non permette di salvare i dati qui. Apri l’app dall’icona sulla Home.</p>`;
    const corpo = S.tab === "spese" ? tabSpese(voci) : S.tab === "saldi" ? tabSaldi(voci) : tabDashboard(voci);
    root.innerHTML = `<div class="top"><span class="marchio"><span>Spese</span></span><div class="gr">
      <button type="button" class="cerchio av" data-az="impostazioni" aria-label="Impostazioni, ${esc(me ? nome(me) : "scegli chi sei")}">${esc(me ? nome(me)[0] : "?")}</button></div></div>
      ${avv}
      <section class="hero"><div class="kk"><span>02 / Spese</span><span>${st.numSpese} ${st.numSpese === 1 ? "voce" : "voci"}</span></div>
      <div class="num${tot.length > 12 ? " lungo" : ""}" style="--c:${tot.length}"><span>${esc(tot)}</span><small>speso in totale</small></div>
      <p class="sec hero-s">${esc(sotto)}</p>${st.numSpese ? `<p class="hero-s"><span class="v-inr">≈ ${M.fmtINR(rup(st.totalEUR))}</span> <span class="sec">al cambio attuale</span></p>` : ""}</section>
      <div class="tabs tabs-s" role="tablist">${tabs.map(([id, l]) => `<input class="sr" type="radio" name="st" id="st-${id}" value="${id}"${S.tab === id ? " checked" : ""}><label for="st-${id}"><span>${l}</span></label>`).join("")}</div>
      <div class="corpo-s">${corpo}</div>
      <div class="barra-btn"><button type="button" class="btn" data-az="nuova-spesa">${ic("piu")}Aggiungi spesa</button></div>`;
  } catch (e) { console.log("errore render", e); }
}
function azione(az, b) {
  switch (az) {
    case "nuova-spesa": paginaSpesa(null); break;
    case "impostazioni": paginaImpostazioni(); break;
    case "filtri": paginaFiltri(); break;
    case "altre": S.limite += 30; render(); break;
    case "eliminate": S.eliminate = !S.eliminate; render(); break;
    case "nuovo-rimborso": paginaRimborso(null); break;
    case "trasf": { const t = M.minimalTransfers(M.computeBalances(D.voci()))[+b.dataset.i]; if (t) paginaRimborso(t); break; }
  }
}
function mount(el) {
  root = el; root.classList.add("sp");
  root.addEventListener("click", e => {
    const row = e.target.closest("[data-id]"); if (row && root.contains(row)) { apriDettaglio(row.dataset.id); return; }
    const b = e.target.closest("[data-az]"); if (b && root.contains(b)) azione(b.dataset.az, b);
  });
  root.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-id]")) { e.preventDefault(); apriDettaglio(e.target.dataset.id); } });
  root.addEventListener("change", e => { if (e.target.name === "st") { S.tab = e.target.value; S.limite = 30; render(); } });
  D.onChange(render);
  D.init().then(() => { render(); if (!chi()) paginaIdentita(); });
}

/* ================= CAMPI COMUNI ================= */
const cambioDi = v => ({ rate: v && v.currency === "INR" && v.rate ? v.rate : cambio(), override: v && v.rateOverride ? v.amountEUR : null, orig: v ? v.amountOrig : null });
const esito = r => `<p class="esito ${r.neutro ? "nt" : "ko"}">${r.neutro ? "" : ic("avviso", "g")}<span>${esc(r.errore)}</span></p>`;
function bloccoImporto(num, titolo, cur, importo) {
  const inr = cur === "INR";
  return `<section class="blocco"><h2 class="sez"><span class="ix">${num}</span>${esc(titolo)}</h2><div class="campi">
    <div class="tabs val" role="tablist"><input class="sr" type="radio" name="val" id="v-inr" value="INR"${inr ? " checked" : ""}><label for="v-inr"><span>Rupie</span></label><input class="sr" type="radio" name="val" id="v-eur" value="EUR"${inr ? "" : " checked"}><label for="v-eur"><span>Euro</span></label></div>
    <label class="campo"><span data-et="importo"></span><input data-f="importo" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(importo)}"></label>
    <p class="nota nota-m" data-cambio-nota></p></div></section>`;
}
function leggiImporto(el) {
  const cur = $("input[name=val]:checked", el).value, raw = $("[data-f=importo]", el).value.trim();
  if (!raw) return { errore: "Scrivi l’importo per continuare.", neutro: true };
  const amount = M.parseImporto(raw);
  if (amount == null || amount <= 0) return { errore: "L’importo non è valido: usa cifre e una virgola (es. 12,50), senza punti delle migliaia." };
  if (cur === "EUR") return { cur, amount };
  const c = el._cb;
  if (c.override != null && amount === c.orig) return { cur, amount, eurOverride: c.override };
  return { cur, amount, rate: c.rate };
}
function syncValuta(el) {
  const inr = $("input[name=val]:checked", el).value === "INR";
  $("[data-et=importo]", el).textContent = inr ? "Importo in rupie" : "Importo in euro";
  const n = $("[data-cambio-nota]", el);
  if (n) { n.hidden = !inr; n.textContent = `Cambio ${M.fmtTasso(el._cb.rate)} ₹ per 1 € · si cambia in Impostazioni`; }
  $$("[data-vl]", el).forEach(s => { s.textContent = s.dataset.vl.replace("%", inr ? "₹" : "€"); });
}
function bloccoQuando(num, tzMin, ms) {
  const k = M.giornoChiave(ms, tzMin);
  return `<section class="blocco" data-g><h2 class="sez"><span class="ix">${num}</span>Quando e dove</h2><div class="campi">
    <div class="dato"><span>Data e ora</span><b>${esc(M.fmtGiornoBreve(k))}, ${esc(M.fmtOra(ms, tzMin))}</b></div>
    <button type="button" class="btn t" data-az="cambia-quando">Cambia data e ora</button>
    <label class="campo" data-w="quando" hidden><span>Data e ora (${esc(M.fmtFuso(tzMin))})</span><input data-f="quando" type="datetime-local" value="${esc(M.msToWall(ms, tzMin))}" required></label>
    <div class="dato dato-pos"><span data-pos>Cerco la posizione…</span><button type="button" class="btn t" data-az="pos-riprova" hidden>Riprova</button></div></div></section>`;
}
function statoPos(el, pos, cerco) {
  const s = $("[data-pos]", el), b = $("[data-az=pos-riprova]", el); if (!s) return;
  s.textContent = cerco ? "Cerco la posizione…" : pos ? `Posizione presa, precisione ±${Math.round(pos.acc)} m` : "Posizione non disponibile: si salva comunque, puoi aggiungerla dopo.";
  if (b) b.hidden = cerco || !!pos;
}
function gestisciPos(el, nuovo, st) {
  if (nuovo) { const lancia = () => { statoPos(el, null, true); st.p = posizione().then(p => { st.pos = p; statoPos(el, p, false); return p; }); }; lancia(); el._riprova = lancia; }
  else $("[data-pos]", el).textContent = st.pos ? `Posizione salvata, precisione ±${Math.round(st.pos.acc)} m` : "Non c’è una posizione salvata.";
}
function clickComune(el, b) {
  const az = b.dataset.az;
  if (az === "cambia-quando") { $("[data-w=quando]", el).hidden = false; b.hidden = true; return true; }
  if (az === "pos-riprova" && el._riprova) { el._riprova(); return true; }
  return false;
}

/* ================= FORM SPESA ================= */
const modoDi = el => $("[data-f=modo]", el).value;
const parti = el => M.IDS.filter(p => $(`[data-part="${p}"]`, el).checked);
const pagan = el => M.IDS.filter(p => $(`[data-pay="${p}"]`, el).checked);
const resetPay = el => $$("[data-payamt]", el).forEach(i => { delete i.dataset.man; i.value = ""; });
const resetPart = el => $$("[data-partval]", el).forEach(i => { delete i.dataset.man; i.value = ""; });
// Completa da sola i campi non toccati: il resto va diviso tra quelli che l'utente non ha ancora scritto
const modoPay = el => ($("input[name=pm]:checked", el) || { value: "exact" }).value;
function ricalcola(el, tipo) {
  const imp = leggiImporto(el); if (imp.errore) return;
  const modo = tipo === "pay" ? modoPay(el) : modoDi(el);
  if (tipo === "part" && (modo === "equal" || modo === "shares")) return;
  const ids = tipo === "pay" ? pagan(el) : parti(el);
  if (tipo === "pay" && ids.length < 2) return;
  const sel = id => $(tipo === "pay" ? `[data-payamt="${id}"]` : `[data-partval="${id}"]`, el);
  const totale = modo === "percent" ? 10000 : imp.amount, parse = modo === "percent" ? M.parsePerc : M.parseImporto, fmt = modo === "percent" ? M.percInput : inpVal;
  const man = ids.filter(id => sel(id).dataset.man === "1"), aut = ids.filter(id => sel(id).dataset.man !== "1");
  if (!aut.length) return;
  let usato = 0;
  for (const id of man) { const v = parse(sel(id).value); if (v == null) return; usato += v; }
  const resto = totale - usato;
  if (resto < 0) { aut.forEach(id => { sel(id).value = fmt(0); }); return; }
  const w = M.allocate(resto, aut.map(() => 1), 0);
  aut.forEach((id, k) => { sel(id).value = fmt(w[k]); });
}
function seminaPart(el) {
  if (modoDi(el) === "shares") parti(el).forEach(p => { const i = $(`[data-partval="${p}"]`, el); if (!M.parseIntero(i.value)) i.value = "1"; });
  else ricalcola(el, "part");
}
function sincronizza(el) {
  const modo = modoDi(el), nPay = pagan(el).length, inr = $("input[name=val]:checked", el).value === "INR";
  M.IDS.forEach(p => {
    $(`[data-w="pay-${p}"]`, el).hidden = !($(`[data-pay="${p}"]`, el).checked && nPay > 1);
    const w = $(`[data-w="part-${p}"]`, el), chk = $(`[data-part="${p}"]`, el).checked; w.hidden = !(chk && modo !== "equal");
    $(`[data-pl="${p}"]`, w).textContent = modo === "shares" ? `Quote di ${nome(p)}` : modo === "percent" ? `Percentuale di ${nome(p)}` : `Importo di ${nome(p)} (${inr ? "₹" : "€"})`;
    $(`[data-partval="${p}"]`, w).inputMode = modo === "shares" ? "numeric" : "decimal";
  });
  const nd = $("[data-nota-div]", el); if (nd) nd.hidden = !(modo === "exact" || modo === "percent");
  const np = $("[data-nota-pay]", el); if (np) np.hidden = nPay < 2;
  const pmw = $("[data-w=paymode]", el); if (pmw) pmw.hidden = nPay < 2;
  const mp = modoPay(el);
  M.IDS.forEach(p => { const lab = $(`[data-pp="${p}"]`, el); if (lab) lab.textContent = mp === "percent" ? `Percentuale pagata da ${nome(p)}` : `Importo pagato da ${nome(p)} (${inr ? "₹" : "€"})`; });
  syncValuta(el);
}
function leggiPagatori(el, imp) {
  const pag = pagan(el); if (!pag.length) return { errore: "Scegli chi ha pagato." };
  if (pag.length === 1) return { payers: [{ person: pag[0] }] };
  if (modoPay(el) === "percent") {
    const ws = []; let tp = 0;
    for (const p of pag) { const v = M.parsePerc($(`[data-payamt="${p}"]`, el).value); if (v == null) return { errore: `Scrivi la percentuale pagata da ${nome(p)} (es. 50).` }; tp += v; ws.push(v); }
    if (tp !== 10000) return { errore: tp < 10000 ? `Percentuali al ${M.fmtPerc(tp)}: mancano ${M.fmtPerc(10000 - tp)}.` : `Percentuali al ${M.fmtPerc(tp)}: ${M.fmtPerc(tp - 10000)} in più.` };
    const am = M.allocate(imp.amount, ws, 0), con = pag.map((p, i) => ({ person: p, amount: am[i] })).filter(p => p.amount > 0);
    if (!con.length) return { errore: "Scegli chi ha pagato." };
    return { payers: con };
  }
  const payers = []; let tot = 0;
  for (const p of pag) {
    const v = M.parseImporto($(`[data-payamt="${p}"]`, el).value);
    if (v == null) return { errore: `Scrivi quanto ha pagato ${nome(p)}.` };
    tot += v; payers.push({ person: p, amount: v });
  }
  if (tot !== imp.amount) return { errore: tot < imp.amount ? `Mancano ${M.fmtVal(imp.cur, imp.amount - tot)} tra chi ha pagato.` : `Chi ha pagato supera il totale di ${M.fmtVal(imp.cur, tot - imp.amount)}.` };
  const con = payers.filter(p => p.amount > 0);
  if (!con.length) return { errore: "Scegli chi ha pagato." };
  return { payers: con };
}
function leggiDivisione(el) {
  const ps = parti(el); if (!ps.length) return { errore: "Scegli per chi è la spesa." };
  const mode = modoDi(el), entries = [];
  for (const p of ps) {
    const raw = $(`[data-partval="${p}"]`, el).value; let value;
    if (mode === "shares") { value = M.parseIntero(raw); if (value == null) return { errore: `Scrivi la quota di ${nome(p)} (numero intero, es. 2).` }; }
    else if (mode === "percent") { value = M.parsePerc(raw); if (value == null) return { errore: `Scrivi la percentuale di ${nome(p)} (es. 33,33).` }; }
    else if (mode === "exact") { value = M.parseImporto(raw); if (value == null) return { errore: `Scrivi l’importo di ${nome(p)} (anche 0).` }; }
    entries.push({ person: p, value });
  }
  return { split: { mode, entries } };
}
function leggiSpesa(el, id) {
  const imp = leggiImporto(el); if (imp.errore) return imp;
  const pg = leggiPagatori(el, imp); if (pg.errore) return pg;
  const dv = leggiDivisione(el); if (dv.errore) return dv;
  try {
    return { spesa: M.buildExpense({ id, currency: imp.cur, amount: imp.amount, rate: imp.rate, amountEURoverride: imp.eurOverride, payers: pg.payers,
      description: $("[data-f=descr]", el).value.trim(), category: $("[data-f=cat]", el).value, split: dv.split }) };
  } catch (e) { if (e.name === "ErroreValidazione") return { errore: e.message + "." }; throw e; }
}
function riepilogoHtml(s) {
  const c = coppie(s), inr = s.currency === "INR";
  let h = datoRiga("Totale", c.tot);
  h += datoRiga("Cambio", `${M.fmtTasso(inr ? s.rate : cambio())} ₹ per 1 €${inr ? "" : '<small class="sec bl">indicativo: la spesa è in euro</small>'}`);
  h += datoRiga("Descrizione", esc(s.description || "—"));
  h += `<p class="rl">Pagato da</p>` + c.payers.map(p => datoRiga(esc(nome(p.person)), p.h)).join("");
  h += `<p class="rl">Ognuno deve</p>` + c.shares.map(p => datoRiga(esc(nome(p.person)), p.h)).join("");
  return h + `<p class="esito ok">${ic("spunta", "g")}<span>I conti tornano.</span></p>`;
}
// totale fisso in alto: importo scritto e controvalore
function aggTot(el) {
  const bx = $("[data-tot]", el); if (!bx) return;
  const imp = leggiImporto(el);
  if (imp.errore) { bx.innerHTML = `<span class="tl">Totale</span><b class="tv">—</b>`; return; }
  const inr = imp.cur === "INR", eur = M.converti(imp.cur, imp.amount, imp.rate, imp.eurOverride).amountEUR;
  bx.innerHTML = `<span class="tl">Totale</span><b class="v-${inr ? "inr" : "eur"}">${inr ? M.fmtINR(imp.amount) : M.fmtEUR(imp.amount)}</b><b class="v-${inr ? "eur" : "inr"}">${inr ? M.fmtEUR(eur) : "≈ " + M.fmtINR(rup(eur))}</b>`;
}
const PASSI = ["Quanto e cosa", "Chi ha pagato", "Come dividere", "Riepilogo"];
function aggiorna(el, id) {
  sincronizza(el); aggTot(el);
  const p = el._p, imp = leggiImporto(el);
  $$("[data-passo]", el).forEach(s => { s.hidden = +s.dataset.passo !== p; });
  $$(".passi i", el).forEach((i, k) => { i.className = k + 1 < p ? "fatto" : k + 1 === p ? "on" : ""; });
  $("[data-pt]", el).textContent = `Passo ${p} di 4 · ${PASSI[p - 1]}`;
  let ok = false, err = null, sp = null;
  if (p === 1) { ok = !imp.errore; err = imp.errore ? imp : null; }
  else if (p === 2) { const x = imp.errore ? imp : leggiPagatori(el, imp); ok = !x.errore; err = x.errore ? x : null; }
  else { const x = leggiSpesa(el, id); ok = !!x.spesa; err = x.spesa ? null : x; sp = x.spesa || null; }
  const m = $(`[data-passo="${p}"] [data-msg]`, el); if (m) m.innerHTML = err ? esito(err) : "";
  if (p === 3) $("[data-prev]", el).innerHTML = sp ? `<p class="rl">Ognuno deve</p>` + coppie(sp).shares.map(x => datoRiga(esc(nome(x.person)), x.h)).join("") : "";
  if (p === 4) {
    $("[data-riep]", el).innerHTML = sp ? riepilogoHtml(sp) : esito(err || { errore: "Controlla i passi precedenti." });
  }
  const b = $("[data-az=avanti]", el), bi = $("[data-az=indietro-p]", el);
  b.textContent = p < 4 ? (el._ret ? "Fatto" : "Avanti") : (el._nuovo ? "Salva spesa" : "Salva modifiche");
  b.disabled = !ok; bi.hidden = p === 1 || el._ret;
}
function paginaSpesa(vecchio) {
  const nuovo = !vecchio, me = chi() || M.IDS[0];
  const id = vecchio ? vecchio.id : D.uuid(), tzMin = vecchio ? vecchio.tzMin : tz(), ms = vecchio ? vecchio.when : Date.now();
  const inp = vecchio ? vecchio.input : null, cur = vecchio ? vecchio.currency : "INR";
  const payers = inp ? inp.payers : [{ person: me }];
  const split = inp ? inp.split : { mode: "equal", entries: M.IDS.map(p => ({ person: p })) };
  const valFmt = (mode, v) => v == null ? "" : mode === "shares" ? String(v) : mode === "percent" ? M.percInput(v) : inpVal(v);
  const man = nuovo ? "" : ' data-man="1"';
  const html = `<div class="pg-head">${topBar(nuovo ? "Nuova spesa" : "Modifica spesa")}
    <div class="passi" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="passo-t" data-pt></p><div class="tot-fisso" data-tot></div></div>
    <div class="forma passo">
    <div data-passo="1">
      ${bloccoImporto("01", "Quanto", cur, vecchio ? inpVal(vecchio.amountOrig) : "")}
      <section class="blocco"><h2 class="sez"><span class="ix">02</span>Cosa</h2><div class="campi">
        <label class="campo"><span>Descrizione (facoltativa)</span><textarea data-f="descr" rows="1" placeholder=" ">${esc(vecchio ? vecchio.description : "")}</textarea></label>
        <label class="campo sel"><span>Categoria</span><select data-f="cat">${CATEGORIE.map(c => `<option value="${c[0]}"${(vecchio ? vecchio.category : "ristoranti") === c[0] ? " selected" : ""}>${esc(c[1])}</option>`).join("")}</select></label></div></section>
      <div data-msg></div></div>
    <div data-passo="2" hidden>
      <section class="blocco"><h2 class="sez"><span class="ix">01</span>Chi ha pagato</h2><div class="campi">
        <div class="tabs val" data-w="paymode" hidden role="tablist"><input class="sr" type="radio" name="pm" id="pm-ex" value="exact" checked><label for="pm-ex"><span>Importo esatto</span></label><input class="sr" type="radio" name="pm" id="pm-pc" value="percent"><label for="pm-pc"><span>Percentuale</span></label></div>
        ${M.IDS.map(p => { const e = payers.find(x => x.person === p); return `<div class="opz-w"><label class="opz"><input type="checkbox" data-pay="${p}"${e ? " checked" : ""}><span>${esc(nome(p))}${p === me ? " (tu)" : ""}</span></label></div>
          <label class="campo" data-w="pay-${p}" hidden><span data-pp="${p}"></span><input data-payamt="${p}"${e && payers.length > 1 && e.amount != null ? man : ""} type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${e && payers.length > 1 && e.amount != null ? esc(inpVal(e.amount)) : ""}"></label>`; }).join("")}
        <p class="nota nota-m" data-nota-pay hidden>Scrivi quanto ha pagato ciascuno: l’ultimo valore si compila da solo.</p></div></section>
      <div data-msg></div></div>
    <div data-passo="3" hidden>
      <section class="blocco"><h2 class="sez"><span class="ix">01</span>Come dividere</h2><div class="campi">
        <label class="campo sel"><span>Divisione</span><select data-f="modo">${MODI.map(m => `<option value="${m[0]}"${split.mode === m[0] ? " selected" : ""}>${m[1]}</option>`).join("")}</select></label>
        ${M.IDS.map(p => { const e = split.entries.find(x => x.person === p); return `<div class="opz-w"><label class="opz"><input type="checkbox" data-part="${p}"${e ? " checked" : ""}><span>${esc(nome(p))}</span></label></div>
          <label class="campo" data-w="part-${p}" hidden><span data-pl="${p}"></span><input data-partval="${p}"${e && split.mode !== "equal" ? man : ""} type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${e ? esc(valFmt(split.mode, e.value)) : ""}"></label>`; }).join("")}
        <p class="nota nota-m" data-nota-div hidden>Scrivi i valori che conosci: l’ultimo si compila da solo.</p></div></section>
      <div data-msg></div><div data-prev></div></div>
    <div data-passo="4" hidden>
      <section class="blocco"><h2 class="sez"><span class="ix">01</span>Riepilogo</h2><div class="riep" data-riep></div></section>
      ${bloccoQuando("02", tzMin, ms)}
      <section class="blocco"><h2 class="sez"><span class="ix">03</span>Cambia qualcosa</h2><div class="campi">
        <button type="button" class="btn t" data-az="vai" data-p="1">Importo, descrizione, categoria</button>
        <button type="button" class="btn t" data-az="vai" data-p="2">Chi ha pagato</button>
        <button type="button" class="btn t" data-az="vai" data-p="3">Come dividere</button></div></section></div>
    </div>
    <div class="barra-btn due"><button type="button" class="btn t" data-az="indietro-p" hidden>Indietro</button><button type="button" class="btn" data-az="avanti" disabled>Avanti</button></div>`;
  const st = { pos: vecchio ? vecchio.pos : null, p: Promise.resolve(vecchio ? vecchio.pos : null) };
  apri(html, el => {
    el._cb = cambioDi(vecchio); el._nuovo = nuovo; el._ret = !nuovo; el._p = nuovo ? 1 : 4;
    sincronizza(el); gestisciPos(el, nuovo, st); aggiorna(el, id);
    const g = $("[data-f=descr]", el); g.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); g.blur(); } });
    el.addEventListener("input", e => {
      const t = e.target;
      if (t.matches("[data-f=importo]")) { resetPay(el); if (modoDi(el) === "exact") resetPart(el); ricalcola(el, "pay"); ricalcola(el, "part"); }
      else if (t.matches("[data-partval]")) { t.dataset.man = "1"; ricalcola(el, "part"); }
      else if (t.matches("[data-payamt]")) { t.dataset.man = "1"; ricalcola(el, "pay"); }
      aggiorna(el, id);
    });
    el.addEventListener("change", e => {
      const t = e.target;
      if (t.name === "val") { syncValuta(el); resetPay(el); if (modoDi(el) === "exact") resetPart(el); ricalcola(el, "pay"); ricalcola(el, "part"); }
      if (t.name === "pm") { resetPay(el); sincronizza(el); ricalcola(el, "pay"); }
      if (t.matches("[data-pay]")) { resetPay(el); sincronizza(el); ricalcola(el, "pay"); }
      if (t.matches("[data-part],[data-f=modo]")) { resetPart(el); sincronizza(el); seminaPart(el); }
      aggiorna(el, id);
    });
    const vai = n => { el._p = n; if (n === 4) el._ret = false; el.scrollTop = 0; aggiorna(el, id); };
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b || clickComune(el, b)) return;
      const az = b.dataset.az, p = el._p;
      if (az === "vai") { el._ret = true; el._p = +b.dataset.p; el.scrollTop = 0; aggiorna(el, id); }
      else if (az === "indietro-p") vai(Math.max(1, p - 1));
      else if (az === "avanti") { if (p < 4) vai(el._ret ? 4 : p + 1); else await salvaSpesa(el, vecchio, id, tzMin, st); }
    });
  });
}
async function salvaSpesa(el, vecchio, id, tzMin, st) {
  const btn = $("[data-az=avanti]", el); btn.disabled = true;
  try {
    const r = leggiSpesa(el, id); if (!r.spesa) { aggiorna(el, id); return; }
    const quando = M.wallToMs($("[data-f=quando]", el).value, tzMin); if (quando == null) { toast("Scegli data e ora.", true); btn.disabled = false; return; }
    if (!vecchio && !st.pos) await Promise.race([st.p, sleep(2500)]);
    const sp = Object.assign(r.spesa, { when: quando, tzMin, pos: st.pos || null, deleted: false });
    const me = chi() || M.IDS[0], desc = titoloVoce(sp);
    if (!vecchio) { await D.salva(sp, "crea", me, `Nuova spesa «${desc}» ${M.fmtVal(sp.currency, sp.amountOrig)}`, []); toast("Spesa salvata."); chiudiTutte(); }
    else {
      const dett = M.descriviModifica(vecchio, sp, catLabel);
      if (!dett.length) { toast("Nessuna modifica da salvare."); chiudi(el); return; }
      await D.salva(sp, "modifica", me, `Modificata «${desc}»`, dett); toast("Modifiche salvate."); chiudiTutte(); apriDettaglio(id);
    }
  } catch (e) { console.log(e); toast("Non riesco a salvare: " + (e.message || e), true); btn.disabled = false; }
}

/* ================= FORM RIMBORSO ================= */
function paginaRimborso(sugg, vecchio) {
  const me = chi() || M.IDS[0], nuovo = !vecchio;
  const id = vecchio ? vecchio.id : D.uuid(), tzMin = vecchio ? vecchio.tzMin : tz(), ms = vecchio ? vecchio.when : Date.now();
  const da = vecchio ? vecchio.from : sugg ? sugg.from : me, a = vecchio ? vecchio.to : sugg ? sugg.to : M.IDS.find(p => p !== me);
  const cur = vecchio ? vecchio.currency : sugg ? "EUR" : "INR";
  const opt = sel => M.IDS.map(p => `<option value="${p}"${p === sel ? " selected" : ""}>${esc(nome(p))}</option>`).join("");
  const html = `${topBar(nuovo ? "Nuovo rimborso" : "Modifica rimborso")}<div class="forma">
    <section class="blocco"><h2 class="sez"><span class="ix">01</span>Chi restituisce</h2><div class="campi">
      <label class="campo sel"><span>Chi dà i soldi</span><select data-f="da">${opt(da)}</select></label>
      <label class="campo sel"><span>Chi li riceve</span><select data-f="a">${opt(a)}</select></label></div></section>
    ${bloccoImporto("02", "Quanto", cur, vecchio ? inpVal(vecchio.amountOrig) : sugg ? inpVal(sugg.amountEUR) : "")}
    ${bloccoQuando("03", tzMin, ms)}
    <section class="blocco"><h2 class="sez"><span class="ix">04</span>Riepilogo</h2><div class="riep" data-riep></div></section></div>
    <div class="barra-btn"><button type="button" class="btn" data-az="salva" disabled>${nuovo ? "Salva rimborso" : "Salva modifiche"}</button></div>`;
  const st = { pos: vecchio ? vecchio.pos : null, p: Promise.resolve(vecchio ? vecchio.pos : null) };
  const leggi = el => {
    const imp = leggiImporto(el); if (imp.errore) return imp;
    try { return { rimb: M.buildSettlement({ id, from: $("[data-f=da]", el).value, to: $("[data-f=a]", el).value, currency: imp.cur, amount: imp.amount, rate: imp.rate, amountEURoverride: imp.eurOverride }) }; }
    catch (e) { if (e.name === "ErroreValidazione") return { errore: e.message + "." }; throw e; }
  };
  const agg = el => {
    syncValuta(el); const r = leggi(el), box = $("[data-riep]", el);
    box.innerHTML = r.rimb ? datoRiga(esc(`${nome(r.rimb.from)} → ${nome(r.rimb.to)}`), dop(r.rimb.amountEUR, r.rimb.currency === "INR" ? r.rimb.amountOrig : rup(r.rimb.amountEUR), r.rimb.currency !== "INR")) + datoRiga("Cambio", `${M.fmtTasso(r.rimb.currency === "INR" ? r.rimb.rate : cambio())} ₹ per 1 €`) + `<p class="esito ok">${ic("spunta", "g")}<span>Pronto da salvare.</span></p>` : esito(r);
    $("[data-az=salva]", el).disabled = !r.rimb;
  };
  apri(html, el => {
    el._cb = cambioDi(vecchio);
    syncValuta(el); gestisciPos(el, nuovo, st); agg(el);
    el.addEventListener("input", () => agg(el)); el.addEventListener("change", () => agg(el));
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b || clickComune(el, b)) return;
      if (b.dataset.az !== "salva") return;
      b.disabled = true;
      try {
        const r = leggi(el); if (!r.rimb) { b.disabled = false; return; }
        const quando = M.wallToMs($("[data-f=quando]", el).value, tzMin); if (quando == null) { toast("Scegli data e ora.", true); b.disabled = false; return; }
        if (nuovo && !st.pos) await Promise.race([st.p, sleep(2500)]);
        const rb = Object.assign(r.rimb, { when: quando, tzMin, pos: st.pos || null, deleted: false }), me2 = chi() || M.IDS[0];
        if (nuovo) { await D.salva(rb, "crea", me2, `Rimborso ${nome(rb.from)} → ${nome(rb.to)} ${M.fmtVal(rb.currency, rb.amountOrig)}`, []); toast("Rimborso salvato."); chiudiTutte(); }
        else { const dett = M.descriviModifica(vecchio, rb, catLabel); if (!dett.length) { toast("Nessuna modifica da salvare."); chiudi(el); return; } await D.salva(rb, "modifica", me2, `Modificato il rimborso ${nome(rb.from)} → ${nome(rb.to)}`, dett); toast("Modifiche salvate."); chiudiTutte(); apriDettaglio(id); }
      } catch (err) { console.log(err); toast("Non riesco a salvare: " + (err.message || err), true); b.disabled = false; }
    });
  });
}

/* ================= DETTAGLIO ================= */
const VERBI = { crea: "ha aggiunto", modifica: "ha modificato", elimina: "ha eliminato", ripristina: "ha ripristinato", posizione: "ha aggiunto la posizione a" };
const quandoTxt = (ms, tzMin) => { const k = M.giornoChiave(ms, tzMin); return `${M.fmtGiorno(k)} ${k.slice(0, 4)}, ${M.fmtOraSec(ms, tzMin)} (${M.fmtFuso(tzMin)})`; };
function cronologiaHtml(ref) {
  const righe = D.log().filter(e => e.ref === ref).sort((a, b) => b.at - a.at);
  if (!righe.length) return "";
  return `<h2>Cronologia</h2><div class="cron">${righe.map(e => `<div class="cr"><b>${esc(nome(e.author))} ${esc(VERBI[e.action] || e.action)} la voce</b><span class="sec">${esc(quandoTxt(e.at, e.tzMin))}</span>${(e.dettagli || []).map(d => `<span class="dt">${esc(d)}</span>`).join("")}</div>`).join("")}</div>`;
}
function posHtml(v) {
  if (!v.pos) return datoRiga("Posizione", "mancante") + `<button type="button" class="btn s piu-b" data-az="pos-ora">Aggiungi la posizione attuale</button>`;
  const p = v.pos;
  return datoRiga("Posizione", `${esc(M.luogoDi(p))}<small class="sec bl">${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} · ±${Math.round(p.acc)} m${p.age > 60000 ? " · fix vecchio" : ""}</small>`) +
    `<a class="lnk" href="https://maps.apple.com/?ll=${p.lat},${p.lon}" target="_blank" rel="noopener">${ic("link", "g")}Apri in Mappe (serve la rete)</a>`;
}
function apriDettaglio(id) {
  const v = D.voci().find(x => x.id === id); if (!v) return;
  chiudiTutte();
  const s = v.kind === "settlement", tot = M.fmtEUR(v.amountEUR);
  let corpo = `<section class="hero"><div class="kk"><span>${s ? "Rimborso" : esc(catLabel(v.category))}</span><span>${v.deleted ? "eliminata" : "versione " + v.version}</span></div>
    <div class="num${tot.length > 12 ? " lungo" : ""}" style="--c:${tot.length}"><span>${esc(tot)}</span><small>${v.currency === "INR" ? esc(M.fmtINR(v.amountOrig)) + " al cambio " + esc(M.fmtTasso(v.rate)) : "in euro"}</small></div></section>`;
  if (s) corpo += datoRiga("Da", esc(nome(v.from))) + datoRiga("A", esc(nome(v.to))) + datoRiga("Importo", dop(v.amountEUR, v.currency === "INR" ? v.amountOrig : rup(v.amountEUR), v.currency !== "INR"));
  else {
    corpo += datoRiga("Descrizione", esc(v.description || "—")) + datoRiga("Categoria", esc(catLabel(v.category)));
    corpo += `<h2>Chi ha pagato</h2>` + coppie(v).payers.map(p => datoRiga(esc(nome(p.person)), p.h)).join("");
    corpo += `<h2>Come si divide <span class="sec">(${esc((MODI.find(m => m[0] === v.mode) || [0, v.mode])[1].toLowerCase())})</span></h2>` + coppie(v).shares.map(p => datoRiga(esc(nome(p.person)), p.h)).join("");
  }
  corpo += `<h2>Quando e dove</h2>` + datoRiga("Quando", esc(quandoTxt(v.when, v.tzMin))) + posHtml(v);
  corpo += `<h2>Chi l’ha inserita</h2>` + datoRiga("Inserita da", esc(nome(v.createdBy))) + (v.version > 1 ? datoRiga("Ultima modifica", esc(nome(v.updatedBy))) : "");
  corpo += cronologiaHtml(id);
  const html = `${topBar(s ? "Rimborso" : "Spesa")}<div class="corpo-d">${corpo}
    ${v.deleted ? `<button type="button" class="btn t piu-b" data-az="ripristina">Ripristina questa voce</button>` : `<button type="button" class="btn t piu-b" data-az="elimina">Elimina questa voce</button>`}</div>
    ${v.deleted ? "" : `<div class="barra-btn"><button type="button" class="btn" data-az="modifica">Modifica</button></div>`}`;
  apri(html, el => el.addEventListener("click", async e => {
    const b = e.target.closest("[data-az]"); if (!b) return; const az = b.dataset.az, me = chi() || M.IDS[0];
    try {
      if (az === "modifica") { chiudi(el); s ? paginaRimborso(null, v) : paginaSpesa(v); }
      else if (az === "elimina") { if (!confirm("Eliminare questa voce? Resta nel registro e si può ripristinare.")) return; await D.salva(Object.assign({}, v, { deleted: true }), "elimina", me, `Eliminata «${titoloVoce(v)}»`, []); toast("Voce eliminata."); chiudiTutte(); }
      else if (az === "ripristina") { await D.salva(Object.assign({}, v, { deleted: false }), "ripristina", me, `Ripristinata «${titoloVoce(v)}»`, []); toast("Voce ripristinata."); apriDettaglio(id); }
      else if (az === "pos-ora") { b.disabled = true; b.textContent = "Cerco la posizione…"; const p = await posizione(); if (!p) { toast("Posizione non disponibile.", true); b.disabled = false; b.textContent = "Aggiungi la posizione attuale"; return; } await D.salva(Object.assign({}, v, { pos: p }), "posizione", me, "Posizione aggiunta", ["Posizione aggiunta (quella attuale del telefono)"]); toast("Posizione aggiunta."); apriDettaglio(id); }
    } catch (err) { console.log(err); toast("Operazione non riuscita: " + (err.message || err), true); }
  }));
}

/* ================= FILTRI, REGISTRO, IMPOSTAZIONI ================= */
function paginaFiltri() {
  const html = `${topBar("Filtri")}<div class="forma"><div class="campi">
    <label class="campo sel"><span>Pagate da</span><select data-f="persona"><option value="">Tutti</option>${M.IDS.map(p => `<option value="${p}"${S.filtro.persona === p ? " selected" : ""}>${esc(nome(p))}</option>`).join("")}</select></label>
    <label class="campo sel"><span>Categoria</span><select data-f="cat"><option value="">Tutte</option>${CATEGORIE.map(c => `<option value="${c[0]}"${S.filtro.cat === c[0] ? " selected" : ""}>${esc(c[1])}</option>`).join("")}</select></label></div>
    <button type="button" class="btn t piu-b" data-az="azzera">Azzera i filtri</button></div>
    <div class="barra-btn"><button type="button" class="btn" data-az="applica">Applica</button></div>`;
  apri(html, el => el.addEventListener("click", e => {
    const b = e.target.closest("[data-az]"); if (!b) return;
    if (b.dataset.az === "azzera") { S.filtro = { persona: "", cat: "" }; S.limite = 30; chiudi(el); render(); }
    if (b.dataset.az === "applica") { S.filtro = { persona: $("[data-f=persona]", el).value, cat: $("[data-f=cat]", el).value }; S.limite = 30; S.tab = "spese"; chiudi(el); render(); }
  }));
}
function paginaRegistro() {
  const st = { p: "", t: "" }, N = 60; let lim = N;
  const html = `${topBar("Registro delle modifiche")}<div class="forma">
    <label class="campo sel"><span>Persona</span><select data-f="p"><option value="">Tutte</option>${M.IDS.map(p => `<option value="${p}">${esc(nome(p))}</option>`).join("")}</select></label>
    <label class="campo sel"><span>Tipo</span><select data-f="t"><option value="">Tutti</option><option value="spesa">Spese</option><option value="rimborso">Rimborsi</option><option value="impostazione">Impostazioni</option></select></label>
    <div data-lista></div></div>`;
  apri(html, el => {
    const disegna = () => {
      const l = D.log().filter(e => (!st.p || e.author === st.p) && (!st.t || e.kind === st.t)).sort((a, b) => b.at - a.at);
      $("[data-lista]", el).innerHTML = (l.length ? l.slice(0, lim).map(e => `<div class="cr"><b>${esc(nome(e.author))} · ${esc(e.action)} · ${esc(e.kind)}</b><span class="sec">${esc(quandoTxt(e.at, e.tzMin))}</span><span>${esc(e.summary)}</span>${(e.dettagli || []).map(d => `<span class="dt">${esc(d)}</span>`).join("")}</div>`).join("") : `<div class="vuoto"><p>Nessuna voce nel registro.</p></div>`) +
        (l.length > lim ? `<button type="button" class="btn s piu-b" data-az="altre-r">Mostra altre ${l.length - lim}</button>` : "");
    };
    disegna();
    el.addEventListener("change", e => { if (e.target.dataset.f) { st[e.target.dataset.f] = e.target.value; lim = N; disegna(); } });
    el.addEventListener("click", e => { if (e.target.closest("[data-az=altre-r]")) { lim += N; disegna(); } });
  });
}
async function condividi(files) {
  const fl = files.map(f => new File([f.testo], f.nome, { type: f.tipo }));
  if (navigator.canShare && navigator.canShare({ files: fl })) { try { await navigator.share({ files: fl }); return "ok"; } catch (e) { if (e && e.name === "AbortError") return "annullato"; } }
  for (const f of fl) { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); await sleep(250); }
  return "scaricato";
}
function paginaImpostazioni() {
  const me = chi(), voci = D.voci(), nDemo = voci.filter(v => v.demo).length;
  const html = `${topBar("Impostazioni")}<div class="forma">
    <section class="blocco"><h2 class="sez"><span class="ix">01</span>Chi sei</h2><div class="campi">${M.IDS.map(p => `<div class="opz-w"><label class="opz"><input type="radio" name="chi" value="${p}"${p === me ? " checked" : ""}><span>${esc(nome(p))}</span></label></div>`).join("")}
      <p class="nota nota-m">Ogni modifica porta il nome di chi l’ha fatta.</p></div></section>
    <section class="blocco"><h2 class="sez"><span class="ix">02</span>Cambio rupie ed euro</h2><div class="campi">
      <label class="campo"><span>Rupie per 1 euro</span><input data-f="cambio" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(String(cambio()).replace(".", ","))}"></label>
      <p class="nota nota-m">È il cambio unico per tutte le nuove spese in rupie: nelle spese non si scrive più. Quelle già salvate tengono il loro cambio.</p></div></section>
    <section class="blocco"><h2 class="sez"><span class="ix">03</span>Dati</h2><div class="campi">
      ${datoRiga("Voci registrate", String(voci.filter(v => !v.deleted).length))}${datoRiga("Salvataggio su questo telefono", D.persistente ? "attivo" : "non attivo")}
      <p class="avv-p">${ic("avviso", "g")}Per ora i dati restano su questo telefono. Per unire i tre telefoni: esporta il backup da uno e importalo sugli altri. Le voci si fondono senza duplicati e vince la modifica più recente.</p>
      <button type="button" class="btn s piu-b" data-az="csv">Esporta i dati in CSV</button>
      <button type="button" class="btn s piu-b" data-az="backup">Esporta il backup completo</button>
      <label class="btn s piu-b" for="imp-file">Importa un backup</label><input class="sr" type="file" id="imp-file" accept=".json,application/json,text/plain">
      <button type="button" class="btn s piu-b" data-az="registro">Registro delle modifiche</button></div></section>
    <section class="blocco"><h2 class="sez"><span class="ix">04</span>Prova</h2><div class="campi">
      <button type="button" class="btn s piu-b" data-az="demo">Inserisci spese d’esempio</button>
      ${nDemo ? `<button type="button" class="btn s piu-b" data-az="demo-via">Rimuovi le spese d’esempio (${nDemo})</button>` : ""}</div></section></div>`;
  apri(html, el => {
    el.addEventListener("change", async e => {
      if (e.target.name === "chi") { impostaChi(e.target.value); toast(`Ora sei ${nome(e.target.value)}.`); render(); }
      if (e.target.matches("[data-f=cambio]")) {
        const v = M.parseTasso(e.target.value); if (v == null) { toast("Cambio non valido.", true); return; }
        if (v !== cambio()) { const prima = cambio(); await D.impostaK("cambio", v, chi() || M.IDS[0], `Cambio predefinito ${M.fmtTasso(prima)} → ${M.fmtTasso(v)}`); toast("Cambio aggiornato."); }
      }
      if (e.target.id === "imp-file" && e.target.files[0]) {
        try { const t = await e.target.files[0].text(); const r = await D.importa(JSON.parse(t)); toast(`Backup unito: ${r.nuove} nuove, ${r.aggiornate} aggiornate${r.scartate ? ", " + r.scartate + " scartate" : ""}.`); chiudi(el); }
        catch (err) { toast("Backup non valido: " + (err.message || err), true); }
        e.target.value = "";
      }
    });
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-az]"); if (!b) return; const az = b.dataset.az, data = M.giornoChiave(Date.now(), tz());
      try {
        if (az === "registro") paginaRegistro();
        else if (az === "csv") { const r = await condividi([["spese", M.csvSpese(D.voci())], ["rimborsi", M.csvRimborsi(D.voci())], ["saldi", M.csvSaldi(D.voci())], ["registro", M.csvLog(D.log())]].map(([n, t]) => ({ nome: `india-${n}-${data}.csv`, testo: "\ufeff" + t, tipo: "text/csv" }))); if (r !== "annullato") toast("Esportazione pronta."); }
        else if (az === "backup") { const r = await condividi([{ nome: `india-backup-${chi() || "x"}-${data}.json`, testo: JSON.stringify(D.esporta()), tipo: "application/json" }]); if (r !== "annullato") toast("Backup pronto."); }
        else if (az === "demo") { const n = await inserisciDemo(); toast(n ? `Inserite ${n} voci d’esempio.` : "Le voci d’esempio ci sono già."); chiudi(el); }
        else if (az === "demo-via") { const n = await D.rimuoviDemo(); toast(`Rimosse ${n} voci d’esempio.`); chiudi(el); }
      } catch (err) { console.log(err); toast("Operazione non riuscita: " + (err.message || err), true); }
    });
  });
}
function paginaIdentita() {
  const html = `${topBar("Chi sei?", false)}<div class="forma"><p class="intro-i">Scegli il tuo nome: serve a firmare le spese che inserisci. Puoi cambiarlo dopo in Impostazioni.</p>
    <div class="campi">${M.IDS.map((p, i) => `<div class="opz-w"><label class="opz"><input type="radio" name="chi" value="${p}"${i === 0 ? " checked" : ""}><span>${esc(nome(p))}</span></label></div>`).join("")}</div></div>
    <div class="barra-btn"><button type="button" class="btn" data-az="continua">Continua</button></div>`;
  apri(html, el => el.addEventListener("click", e => { if (e.target.closest("[data-az=continua]")) { impostaChi($("input[name=chi]:checked", el).value); chiudi(el); render(); toast(`Ciao ${nome(chi())}.`); } }));
}

/* ================= SPESE D'ESEMPIO ================= */
async function inserisciDemo() {
  const T = "tommaso", G = "giuditta", Dv = "davide", tutti = M.IDS.map(person => ({ person }));
  const dt = (g, h, m, tzm) => Date.UTC(2026, 11, g, h, m) - tzm * 60000;
  const pos = (lat, lon, acc) => ({ lat, lon, acc, ts: 0, age: 800 });
  const DE = [28.6562, 77.231], JA = [26.9157, 70.9083];
  const lista = [
    ["d1", "Caffè in aeroporto", "street", "EUR", 1250, T, 25, 12, 20, 60, pos(45.63, 8.72, 18), { mode: "equal", entries: tutti }],
    ["d2", "Colazione a Chandni Chowk", "street", "INR", 85000, Dv, 26, 9, 40, 330, pos(DE[0], DE[1], 14), { mode: "equal", entries: tutti }],
    ["d3", "Pranzo nella città vecchia", "ristoranti", "INR", 240000, G, 26, 13, 10, 330, pos(DE[0], DE[1], 11), { mode: "equal", entries: tutti }],
    ["d4", "Risciò", "taxi", "INR", 60000, T, 26, 16, 0, 330, null, { mode: "equal", entries: [{ person: T }, { person: Dv }] }],
    ["d5", "Ingressi Qutub Minar", "ingressi", "INR", 190000, T, 27, 11, 20, 330, pos(28.5245, 77.1855, 9), { mode: "equal", entries: tutti }],
    ["d6", "Cena", "ristoranti", "INR", 520000, null, 27, 20, 30, 330, pos(DE[0], DE[1], 12), { mode: "equal", entries: tutti }, [{ person: G, amount: 300000 }, { person: Dv, amount: 220000 }]],
    ["d7", "Acqua e snack", "spesa", "INR", 31000, Dv, 28, 15, 0, 330, pos(JA[0], JA[1], 20), { mode: "percent", entries: [{ person: T, value: 5000 }, { person: G, value: 2500 }, { person: Dv, value: 2500 }] }],
    ["d8", "Escursione in jeep nel deserto", "ingressi", "EUR", 4500, T, 29, 17, 30, 330, pos(26.85, 70.8, 25), { mode: "shares", entries: [{ person: T, value: 2 }, { person: G, value: 1 }, { person: Dv, value: 1 }] }],
    ["d9", "Mance alla guida", "mance", "INR", 100000, G, 30, 10, 0, 330, pos(JA[0], JA[1], 10), { mode: "equal", entries: tutti }],
    ["d10", "Souvenir al mercato", "shopping", "INR", 380000, Dv, 30, 17, 45, 330, pos(JA[0], JA[1], 13), { mode: "equal", entries: [{ person: G }, { person: Dv }] }],
  ];
  let n = 0; const esiste = new Set(D.voci().map(v => v.id));
  for (const [k, desc, cat, cur, amount, pagatore, g, h, mi, tzm, p, split, multi] of lista) {
    const id = "demo-" + k; if (esiste.has(id)) continue;
    const e = M.buildExpense({ id, currency: cur, amount, rate: cur === "INR" ? 101.71 : undefined, description: desc, category: cat, payers: multi || [{ person: pagatore }], split });
    Object.assign(e, { when: dt(g, h, mi, tzm), tzMin: tzm, pos: p });
    await D.salva(e, "crea", multi ? multi[0].person : pagatore, `Nuova spesa «${desc}» ${M.fmtVal(cur, amount)}`, [], { demo: true }); n++;
  }
  if (!esiste.has("demo-r1")) {
    const r = Object.assign(M.buildSettlement({ id: "demo-r1", from: Dv, to: G, currency: "EUR", amount: 2000 }), { when: dt(30, 21, 0, 330), tzMin: 330, pos: pos(JA[0], JA[1], 12) });
    await D.salva(r, "crea", Dv, "Rimborso Davide → Giuditta 20,00 €", [], { demo: true }); n++;
  }
  return n;
}

window.SpeseUI = { mount, _s: { S, render, paginaSpesa, apriDettaglio, inserisciDemo, chi, CATEGORIE } };
})();
