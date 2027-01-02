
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
["commissioni", "Commissioni", "carta"], ["tour", "Tour e anticipi", "documento"], ["altro", "Altro", "altro"],
];
const catLabel = id => (CATEGORIE.find(c => c[0] === id) || [0, id])[1];
const budget = () => { const v = D.imp("budget"); return Number.isInteger(v) && v > 0 ? v : M.BUDGET_GIORNO; };   // budget giornaliero per tutti e tre, in centesimi
const tourTot = () => { const v = D.imp("tour"); return Number.isInteger(v) && v > 0 ? v : 0; };   // prezzo del tour per tutti e tre, in centesimi (0 = non indicato)
/* v207 · ognuno sceglie sul proprio telefono se Shopping, Voli e Tour entrano nei totali. I saldi contano sempre tutto: i debiti non cambiano. */
const SCEGLIBILI = ["shopping", "voli", "tour"];
const fuori = () => { try { return SCEGLIBILI.filter(c => (localStorage.getItem("spese.fuori") || "").split(",").includes(c)); } catch { return []; } };
const esclusa = v => v.kind === "expense" && fuori().includes(v.category);
const contate = voci => voci.filter(v => !esclusa(v));
const senzaTxt = () => fuori().length ? "senza " + elenco(fuori().map(c => catLabel(c).toLowerCase())) : "";
const notaSenza = t => fuori().length ? `<p class="nota nota-m">${esc(t)}</p>` : "";
const sceltaTot = () => `<p class="nota" style="margin:12px 0 8px;padding:0">Nei totali che vedi tu</p><div class="pers-sel tot-sel" role="group" aria-label="Categorie nei totali">${SCEGLIBILI.map(c => { const si = !fuori().includes(c); return `<button type="button" class="pers-b${si ? " on" : ""}" aria-pressed="${si}" data-az="nel-totale" data-v="${c}">${c[0].toUpperCase() + c.slice(1)}</button>`; }).join("")}</div>`;
const stat = voci => M.statistiche(contate(voci), { oggi: oggi(), budget: budget(), tourTotale: fuori().includes("tour") ? 0 : tourTot() });
/* v208 · le cifre in primo piano sono quelle di chi usa il telefono (la sua parte in ogni spesa). Senza «chi sei» resta la media a testa. */
const vociMie = voci => chi() ? M.vociDiPersona(voci, chi()) : voci;
const quota = voci => {
if (chi()) return M.statistiche(vociMie(contate(voci)), { oggi: oggi(), budget: M.aTesta(budget()), tourTotale: fuori().includes("tour") ? 0 : M.aTesta(tourTot()) });
const s = stat(voci), T = M.aTesta;
return Object.assign({}, s, { totalEUR: T(s.totalEUR), mediaGiorno: T(s.mediaGiorno), budget: T(s.budget), stima: T(s.stima), tourTotale: T(s.tourTotale), tourResto: T(s.tourResto), inr: Object.assign({}, s.inr, { eur: T(s.inr.eur), orig: T(s.inr.orig) }) });
};
/* rupie della mia parte: la stessa frazione dell'importo originale */
const inrMie = voci => { const me = chi(); let eur = 0, orig = 0; for (const v of contate(voci)) if (v.kind === "expense" && !v.deleted && v.currency === "INR" && v.amountEUR) { const q = v.shares.filter(x => x.person === me).reduce((a, x) => a + x.eur, 0); eur += q; orig += Math.round(v.amountOrig * q / v.amountEUR); } return { eur, orig }; };
const persona = () => S.pers ?? (chi() || "");
/* cio' che hai tolto dai totali resta visibile, una riga per categoria (la tua parte, o la media a testa) */
const righeFuori = voci => fuori().map(c => { const me = chi(), t = vociMie(voci.filter(v => v.kind === "expense" && !v.deleted && v.category === c)).reduce((a, v) => a + v.amountEUR, 0), e = me ? t : M.aTesta(t); return datoRiga(`${c[0].toUpperCase() + c.slice(1)}<small class="sec bl">${me ? "La tua parte" : "A persona"}, fuori dal totale</small>`, `<span class="v-eur">${esc(M.fmtEUR(e))}</span>`); }).join("");
const catIcon = id => (CATEGORIE.find(c => c[0] === id) || [0, 0, "altro"])[2];
const MODI = [["equal", "In parti uguali"], ["exact", "Importi precisi"], ["percent", "Percentuali"], ["shares", "Quote"]];
const urlFoto = new Map();   // id foto -> data URL, per non rileggere l'archivio a ogni disegno
async function srcFoto(id) { if (!id) return null; if (urlFoto.has(id)) return urlFoto.get(id); const r = await D.foto(id); if (r) { urlFoto.set(id, r.data); if (urlFoto.size > 40) urlFoto.delete(urlFoto.keys().next().value); } return r ? r.data : null; }
const urlMini = new Map();   // miniature: poche migliaia di byte, si tengono tutte
async function srcMini(id) { if (urlMini.has(id)) return urlMini.get(id); const t = await D.miniatura(id); if (t) urlMini.set(id, t); return t; }
// le immagini con data-mini (elenchi) usano SOLO la miniatura; le altre (dettaglio, foto grande) la foto intera
async function caricaMiniature(radice) {
await Promise.all($$("img[data-foto]", radice).map(async img => {
const id = img.dataset.foto, src = img.hasAttribute("data-mini") ? await srcMini(id) : await srcFoto(id), box = img.closest(".mini, .foto-d, .lg-foto, .mod-live");
if (src) { img.src = src; if (box) box.classList.remove("manca"); } else if (box) box.classList.add("manca");
}));
}
function apriFotoGrande(id, titolo) {
const html = `<div class="top"><button type="button" class="cerchio" data-az="indietro" aria-label="Chiudi la foto">${ic("chiudi")}</button><span class="marchio"><span>${esc(titolo)}</span></span><span class="vc"></span></div><div class="foto-grande"><img data-foto="${esc(id)}" alt="Foto «${esc(titolo)}»"></div>`;
const el = apri(html, e => caricaMiniature(e)); el.classList.add("pg-foto"); return el;
}
const titoloVoce = v => v.kind === "settlement" ? `Rimborso ${nome(v.from)} → ${nome(v.to)}` : (v.description || catLabel(v.category));

const chi = () => { try { const v = localStorage.getItem("chi"); return M.IDS.includes(v) ? v : null; } catch { return null; } };
const impostaChi = id => { try { localStorage.setItem("chi", id); } catch {} try { document.dispatchEvent(new CustomEvent("chi-cambiato")); } catch {} };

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
/* chiusura: l'animazione inversa dell'apertura (la pagina scende e svanisce). La pagina esce subito dall'elenco delle pagine aperte e dal blocco dello scorrimento;
resta solo il tempo dell'animazione, senza ricevere tocchi. Con "riduci movimento" e con subito=true sparisce all'istante. */
function chiudi(el, subito) {
const i = pagine.indexOf(el); if (i >= 0) pagine.splice(i, 1);
if (!pagine.length) document.body.classList.remove("blocca");
if (!el.isConnected || el.classList.contains("esce")) return;
if (subito || riduciMov()) { el.remove(); return; }
el.classList.add("esce"); el.setAttribute("aria-hidden", "true");
el.querySelectorAll("audio").forEach(a => { try { a.pause(); } catch {} });
const via = () => el.remove();
el.addEventListener("animationend", e => { if (e.target === el) via(); });
setTimeout(via, 500);                                              // rete di sicurezza se l'evento non arriva
}
function chiudiTutte(subito) { [...pagine].forEach(p => chiudi(p, subito)); chiudiInfo(true); }
const topBar = (titolo, chiudibile = true) => `<div class="top">${chiudibile ? `<button type="button" class="cerchio" data-az="indietro" aria-label="Chiudi">${ic("chiudi")}</button>` : `<span></span>`}<span class="marchio"><span>${esc(titolo)}</span></span><span class="vc"></span></div>`;
const datoRiga = (k, v) => `<div class="dato"><span>${k}</span><b>${v}</b></div>`;
/* riquadro che si apre e si chiude (<details>): in vista restano i dati principali, i dettagli stanno sotto. Lo stato (aperto/chiuso) si ricorda per chiave, perche' la pagina si ridisegna a ogni modifica. titolo e valore sono gia' HTML sicuro. */
const ACC = {};
document.addEventListener("toggle", e => { const d = e.target; if (d && d.matches && d.matches("details[data-acc]")) ACC[d.dataset.acc] = d.open; }, true);
const accordion = (chiave, titolo, valore, corpo, cl = "") => `<details class="acc ${cl}" data-acc="${esc(chiave)}"${ACC[chiave] ? " open" : ""}><summary><span class="acc-t">${titolo}</span>${valore ? `<span class="acc-v">${valore}</span>` : ""}${ic("giu", "i acc-ch")}</summary><div class="acc-c">${corpo}</div></details>`;

/* ---- Posizione: lettura continua solo mentre si e' nel Diario (la avvia e la ferma app.js) ---- */
const FRESCO_MS = 15000;   // una lettura piu' recente di cosi' si usa subito, senza chiederne un'altra
const GPS = (() => {
let id = null, last = null, vuole = false, negato = false;
const conv = p => ({ lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6), acc: p.coords.accuracy, ts: p.timestamp });
function avvia() {
if (id !== null || negato || !navigator.geolocation) return;
try { id = navigator.geolocation.watchPosition(p => { last = conv(p); }, e => { if (e && e.code === 1) { negato = true; ferma(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 }); }
catch { id = null; }
}
function ferma() { if (id !== null) { try { navigator.geolocation.clearWatch(id); } catch {} id = null; } last = null; }
document.addEventListener("visibilitychange", () => { if (document.hidden) ferma(); else if (vuole) avvia(); });
return {
start() { vuole = true; avvia(); }, stop() { vuole = false; ferma(); },
attivo: () => id !== null,
recente(max) { return last && Date.now() - last.ts <= max ? Object.assign({}, last, { age: Math.max(0, Date.now() - last.ts) }) : null; },
ultima() { return last ? Object.assign({}, last, { age: Math.max(0, Date.now() - last.ts) }) : null; }
};
})();
function posizione(o) {
const forza = !!(o && o.forza), r = forza ? null : GPS.recente(FRESCO_MS);
if (r) return Promise.resolve(r);
return new Promise(res => {
if (!navigator.geolocation) return res(GPS.ultima());
try {
navigator.geolocation.getCurrentPosition(
p => { const x = { lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6), acc: p.coords.accuracy, ts: p.timestamp, age: Math.max(0, Date.now() - p.timestamp) }; const l = GPS.ultima(); res(l && l.ts > x.ts ? l : x); },
() => res(GPS.ultima()), { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
} catch { res(GPS.ultima()); }
});
}

/* ================= SCHERMATA PRINCIPALE ================= */
const S = { tab: "spese", dsub: "sintesi", pers: null, filtro: { persona: "", cat: "" }, limite: 30, eliminate: false };
let root = null;
const oggi = () => M.giornoChiave(Date.now(), tz());

/* palette dei colori (testo, tinta chiara): la stessa in Spese, Diario e Vocabolario */
const PAL = [["#C44A00", "#FFE2C7"], ["#2B30C4", "#DDDDF3"], ["#B51F5B", "#FDDBE8"], ["#1B7F4B", "#D9F0E1"], ["#8A5A00", "#F9E3A3"], ["#B3261E", "#F9D9D6"], ["#121212", "#E3E0D8"]];
const CAT_COL = { alloggio: 1, ristoranti: 0, street: 0, spesa: 3, voli: 1, treni: 4, taxi: 4, ingressi: 2, shopping: 2, salute: 5, sim: 1, mance: 3, commissioni: 6, tour: 6, altro: 6 };
const colDi = i => PAL[((i % PAL.length) + PAL.length) % PAL.length];
const stileCol = c => `--cc:${c[0]};--ct:${c[1]}`;
const catCol = id => colDi(CAT_COL[id] ?? 6);
/* numeri che salgono fino al valore (si fermano subito con "riduci movimento") */
const riduciMov = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const ULT = {}, CORSA = {};
/* chiave: se la schermata viene ridisegnata mentre il numero sale, l'animazione continua sul nuovo elemento */
function conta(el, da, a, fmt, ms = 900, chiave = "") {
if (!el) return;
const fin = fmt(a), c = chiave && CORSA[chiave];
if (riduciMov()) { el.textContent = fin; if (chiave) delete CORSA[chiave]; return; }
let t0 = performance.now();
if (c && c.attiva) { const p = Math.min(1, (t0 - c.t0) / c.ms), e = 1 - Math.pow(1 - p, 3), ora = Math.round(c.da + (c.a - c.da) * e); if (c.a === a) { da = c.da; t0 = c.t0; ms = c.ms; } else da = ora; }
if (da === a) { el.textContent = fin; return; }
const tk = (c ? c.tk : 0) + 1, st = { da, a, t0, ms, tk, attiva: true };
if (chiave) CORSA[chiave] = st;
el.textContent = fmt(da);
const passo = now => {
if (chiave ? CORSA[chiave] !== st : false) return;
if (!el.isConnected) { if (chiave) return; else return; }
const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
el.textContent = p >= 1 ? fin : fmt(Math.round(da + (a - da) * e));
if (p < 1) requestAnimationFrame(passo); else st.attiva = false;
};
requestAnimationFrame(passo);
}
/* nome del posto: quello vero (OpenStreetMap, quando c'e' rete) oppure, finche' non arriva, il nome offline (citta' vicina); quando arriva si aggiorna sul posto, senza ridisegnare */
const luogoTxt = pos => (window.Luoghi && Luoghi.nome(pos)) || M.luogoVicino(pos);
const luogoSpan = pos => { if (!pos || pos.lat == null) return "senza posizione"; const k = window.Luoghi ? Luoghi.chiave(pos) : null; return `<span${k ? ` data-lk="${esc(k)}"` : ""}>${esc(luogoTxt(pos))}</span>`; };
document.addEventListener("luoghi", e => { const d = e.detail || {}; $$("[data-lk]").forEach(el => { if (el.dataset.lk === d.key) el.textContent = d.label; }); });
/* «Oggi»: quanto si e' speso oggi in tre, confrontato con la media (o il budget). Il testo dell'avviso sta in una finestra («i»), mai sulla pagina. */
function oggiInfo(voci, st) {
const R = window.Rapide; if (!R || !R.confronto || !R.riferimento) return null;
const rif = R.riferimento(quota(voci)), c = R.confronto(vociMie(voci), { oggi: oggi(), media: rif.media, base: rif.base }), t = R.testoConfronto(c), txt = chi() ? t.replace(" (tutti e tre)", "") : t;
return txt ? { c, txt } : null;
}
function oggiRiga(voci, st) {
const o = oggiInfo(voci, st); if (!o) return "";
const t = o.c.sopra ? "Oggi sei sopra" + (o.c.base === "media" ? " la media" : " il budget") : "Spesa di oggi";
return `<div class="dato dato-oggi${o.c.sopra ? " su" : ""}"><span>${o.c.sopra ? ic("avviso", "g") : ""}${chi() ? "Oggi, la tua parte" : "Oggi, tutti e tre"}</span><b class="v-eur">${esc(M.fmtEUR(o.c.speso))}</b>${infoBtn(t, [o.txt])}</div>`;
}
function riga(v) {
const s = v.kind === "settlement";
const chiPaga = s ? "Rimborso" : "Pagato da " + elenco(v.payers.map(p => nome(p.person)));
const sub = `${esc(M.fmtOra(v.when, v.tzMin))} · ${esc(chiPaga)} · ${luogoSpan(v.pos)}${esclusa(v) ? " · fuori dal totale" : ""}`;
const orig = `<span class="v-inr">${v.currency === "INR" ? M.fmtINR(v.amountOrig) : "≈ " + M.fmtINR(rup(v.amountEUR))}</span>`;
const el = v.deleted ? `<span class="stato r-allerta">${ic("avviso", "g")}Eliminata</span>` : "";
const icona = ic(s ? "freccia" : catIcon(v.category));
const lead = v.photo && v.photo.id ? `<span class="mini"><img data-foto="${esc(v.photo.id)}" data-mini alt=""><span class="ic-ov">${icona}</span></span>` : `<span class="ic">${icona}</span>`;   // con la foto: l'icona va in un cerchio nell'angolo
const canc = v.deleted ? "" : `<button type="button" class="cw-del" data-az="sw-elimina" data-sw-id="${esc(v.id)}" tabindex="-1" aria-hidden="true">${ic("cestino")}<span>Elimina</span></button>`;
return `<div class="cw">${canc}<div class="riga${v.deleted ? " elim" : ""}" style="${stileCol(s ? PAL[3] : catCol(v.category))}" role="button" tabindex="0" data-id="${esc(v.id)}">${lead}<div class="m"><b>${esc(titoloVoce(v))}</b><span class="sec">${sub}</span></div><div class="dx"><span class="imp v-eur">${M.fmtEUR(v.amountEUR)}</span>${orig}${el}</div>${ic("avanti", "chev")}</div></div>`;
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
for (const v of vociMie(lista)) if (!v.deleted && v.kind === "expense" && !esclusa(v)) { const k = M.giornoChiave(v.when, v.tzMin); perGiorno.set(k, (perGiorno.get(k) || 0) + v.amountEUR); }
let giorno = null, aperto = false;
for (const v of vis) {
const k = M.giornoChiave(v.when, v.tzMin);
if (k !== giorno) {
if (aperto) h += `</div>`;
giorno = k; aperto = true;
h += `<h2 class="gh"><span>${esc(M.fmtGiorno(k))}</span><span class="sec">${chi() ? "A te" : "A persona"} ${M.fmtEUR(chi() ? perGiorno.get(k) || 0 : M.aTesta(perGiorno.get(k) || 0))}</span></h2><div class="lista">`;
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
const eurInr = x => `${M.fmtEUR(Math.abs(x))} · ≈ ${M.fmtINR(Math.abs(rup(x)))}`, segno = x => `${M.fmtSegno(x)} · ≈ ${x > 0 ? "+" : x < 0 ? "−" : ""}${M.fmtINR(Math.abs(rup(x)))}`;
let h = `<h2>Saldi</h2>` + notaSenza("I saldi comprendono sempre tutte le spese, anche quelle che hai tolto dai totali.");
for (const id of M.IDS) {
const b = bal[id], pp = st.perPersona[id], et = b > 0 ? "deve ricevere" : b < 0 ? "deve dare" : "è in pari", rimb = b - (pp.pagato - pp.dovuto);
const par = [["Ha pagato", eurInr(pp.pagato)], ["A suo carico", eurInr(pp.dovuto)]];
if (rimb) par.push(["Rimborsi già registrati", segno(rimb)]);
par.push(["Saldo", b ? `${et} ${eurInr(b)}` : "è in pari"], `«A suo carico» è la parte di ${nome(id)} in ogni spesa di gruppo, comprese quelle pagate da altri.`);
h += `<div class="dato saldo"><span>${esc(nome(id))}<small class="sec bl">${et}</small></span><b><span class="v-eur">${esc(b ? M.fmtSegno(b) : M.fmtEUR(0))}</span></b>${infoBtn("Saldo di " + nome(id), par)}</div>`;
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
/* ---------- grafici: scelti in base al tipo di dato ---------- */
const COL = ["var(--indigo)", "var(--saffron)", "var(--pink)", "var(--ink)", "var(--indigo-light)", "var(--mute)"];
const pctTxt = p => p === 0 ? "<1%" : p + "%";
const lbl = it => it.key === "__altre" ? `Altre (${it.n})` : catLabel(it.key);
const dopIn = (eur, inr, ap) => `<span class="v-eur">${M.fmtEUR(eur)}</span> <span class="v-inr">${ap ? "≈ " : ""}${M.fmtINR(inr)}</span>`;
// parti di un totale -> ciambella (max 6 parti, il resto in "Altre")
function ciambella(items, totale, et = "speso") {
const parti = M.raggruppaTop(items, 6), tot = parti.reduce((a, x) => a + x.total, 0) || 1;
const pc = M.allocate(100, parti.map(x => x.total));
let off = 0, segs = "";
parti.forEach((it, i) => {
const p = it.total / tot * 100;
segs += `<circle class="seg" cx="21" cy="21" r="15.9155" pathLength="100" stroke="${COL[i]}" stroke-dasharray="${p.toFixed(3)} ${(100 - p).toFixed(3)}" stroke-dashoffset="${(-off).toFixed(3)}" data-v="${it.total}" data-az="seg" data-i="${i}" data-n="${esc(lbl(it))}" data-e="${esc(M.fmtEUR(it.total))}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(lbl(it))}, ${esc(M.fmtEUR(it.total))}, ${esc(pctTxt(pc[i]))}"/>`; off += p;
});
const desc = parti.map((it, i) => `${lbl(it)} ${pc[i]}%`).join(", ");
const svg = `<svg class="donut" viewBox="0 0 42 42" role="group" aria-label="Spesa per categoria: ${esc(desc)}. Tocca una fetta per vedere il dettaglio" data-t0="${esc(M.fmtEUR(totale))}" data-e0="${esc(et)}"><circle class="anello" cx="21" cy="21" r="15.9155"/><g transform="rotate(-90 21 21)">${segs}</g><circle class="foro" cx="21" cy="21" r="12.4" data-az="seg-off"/><text class="dc1" x="21" y="21.6" text-anchor="middle" data-az="seg-off">${esc(M.fmtEUR(totale))}</text><text class="dc2" x="21" y="26" text-anchor="middle" data-az="seg-off">${esc(et)}</text></svg>`;
const leg = parti.map((it, i) => `<div class="leg" role="button" tabindex="0" aria-pressed="false" data-az="seg" data-i="${i}" style="--c:${COL[i]}"><i style="background:${COL[i]}"></i><span>${esc(lbl(it))}<small class="sec bl">${pctTxt(pc[i])} del totale</small></span><b>${dop(it.total, rup(it.total), true)}</b></div>`).join("");
return `<div class="grafico">${svg}</div>${leg}`;
}
/* tocco su una fetta (o sulla sua riga): la fetta si ingrossa, le altre si attenuano, la riga sotto si evidenzia e il centro mostra nome e importo.
Un secondo tocco sulla stessa fetta, o sul centro, toglie la selezione. Solo sul posto: la pagina non si ridisegna e non scorre. */
function selFetta(sec, i, daGrafico) {
const svg = sec && sec.querySelector("svg.donut"); if (!svg) return;
const segs = [...svg.querySelectorAll(".seg")], legs = [...sec.querySelectorAll(".leg")];
if (i === segs.findIndex(x => x.classList.contains("sel"))) i = -1;
segs.forEach((x, k) => { x.classList.toggle("sel", k === i); x.setAttribute("aria-pressed", String(k === i)); });
legs.forEach((l, k) => { l.classList.toggle("sel", k === i); l.setAttribute("aria-pressed", String(k === i)); });
svg.toggleAttribute("data-sel", i >= 0); sec.classList.toggle("tsel", i >= 0);
const t1 = svg.querySelector(".dc1"), t2 = svg.querySelector(".dc2"), n = i >= 0 ? segs[i].dataset.n : svg.dataset.e0;
t1.textContent = i >= 0 ? segs[i].dataset.e : svg.dataset.t0; t2.textContent = n.length > 17 ? n.slice(0, 16) + "…" : n; t2.classList.toggle("lungo", n.length > 11);
if (i >= 0 && daGrafico && legs[i]) { const r = legs[i].getBoundingClientRect(), lim = innerHeight - 110; if (r.bottom > lim) scrollBy({ top: r.bottom - lim + 8, behavior: riduciMov() ? "auto" : "smooth" }); }   // la riga sotto deve vedersi
}
// serie nel tempo -> colonne, con la linea della media
function colonne(serie, media) {
const W = 340, H = 150, pl = 4, pr = 4, pt = 12, pb = 24, n = serie.length, ah = H - pt - pb;
const max = Math.max(1, ...serie.map(x => x.total), media), bw = (W - pl - pr) / n, g = Math.min(4, bw * .25);
let bars = "", lab = "";
serie.forEach((x, i) => {
const h = x.total ? Math.max(3, x.total / max * ah) : 2, xx = pl + i * bw + g / 2;
bars += `<rect x="${xx.toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${(bw - g).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${x.total ? "var(--indigo)" : "var(--mute)"}" data-g="${x.key}" data-v="${x.total}" style="--i:${i}"/>`;
});
const passo = n > 12 ? 4 : n > 7 ? 2 : 1;
for (let i = 0; i < n; i += passo) lab += `<text class="gx" x="${(pl + i * bw + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(M.fmtGiornoBreve(serie[i].key))}</text>`;
const ym = H - pb - media / max * ah;
const top = [...serie].sort((a, b) => b.total - a.total)[0];
const svg = `<svg class="colonne" viewBox="0 0 ${W} ${H}" role="img" aria-label="Spesa per giorno, ${n} giorni. Giorno più caro: ${esc(M.fmtGiornoBreve(top.key))}, ${esc(M.fmtEUR(top.total))}. Media ${esc(M.fmtEUR(media))} al giorno"><line class="base" x1="${pl}" y1="${H - pb}" x2="${W - pr}" y2="${H - pb}"/>${bars}<line class="media" x1="${pl}" y1="${ym.toFixed(1)}" x2="${W - pr}" y2="${ym.toFixed(1)}"/>${lab}</svg>`;
return `<div class="grafico">${svg}</div><div class="dato"><span>Giorno più caro</span><b>${esc(M.fmtGiornoBreve(top.key))} · <span class="v-eur">${M.fmtEUR(top.total)}</span></b></div><div class="dato"><span>Linea tratteggiata: media</span><b class="v-eur">${M.fmtEUR(media)}</b></div>`;
}
// due quantita' confrontate per persona -> coppie di barre
function pagatoDovuto(st) {
const ps = M.IDS.map(id => ({ id, ...st.perPersona[id] })), max = Math.max(1, ...ps.map(p => Math.max(p.pagato, p.dovuto)));
const riga = (cl, et, v) => `<div class="pd"><span class="pdl">${et}</span><div class="bb ${cl}"><i style="width:${Math.max(v ? 2 : 0, Math.round(v / max * 100))}%"></i></div><span class="pdv">${dopIn(v, rup(v), true)}</span></div>`;
return ps.map(p => `<div class="bar"><b class="pdn">${esc(nome(p.id))}</b>${riga("p", "Ha pagato", p.pagato)}${riga("d", "A suo carico", p.dovuto)}</div>`).join("") +
`<p class="nota nota-m"><span class="sw sw-p"></span> pagato · <span class="sw sw-d"></span> a suo carico (la sua parte di ogni spesa, anche se l’ha pagata un altro)</p>`;
}
// due categorie di un tutto -> barra divisa
function barraDivisa(inrEur, totale) {
const e = totale - inrEur, pi = Math.round(inrEur / totale * 100);
return `<div class="divisa" role="img" aria-label="${pi}% in rupie, ${100 - pi}% in euro"><i class="d-inr" style="flex:${Math.max(inrEur, 1)}"></i><i class="d-eur" style="flex:${Math.max(e, e ? 1 : 0)}"></i></div>
  <div class="dato"><span><span class="sw sw-r"></span> Pagato in rupie</span><b>${M.fmtPerc(pi * 100)}</b></div><div class="dato"><span><span class="sw sw-e"></span> Pagato in euro</span><b>${M.fmtPerc((100 - pi) * 100)}</b></div>`;
}
/* dati dei grafici: «A testa» = il totale diviso per tre; altrimenti la parte di quella persona in ogni spesa */
function datiGrafico(voci) {
const st = stat(voci), T = M.aTesta, p = persona();
if (!p) return { totale: T(st.totalEUR), media: T(st.mediaGiorno), base: st.base, cat: st.perCategoria.map(x => ({ key: x.key, total: T(x.total) })), luogo: st.perLuogo.map(x => ({ key: x.key, total: T(x.total) })), serie: M.serieGiorni(voci).map(x => ({ key: x.key, total: T(x.total) })) };
const vp = M.vociDiPersona(contate(voci), p), sp = M.statistiche(vp, { oggi: oggi(), budget: T(budget()) });
return { totale: sp.totalEUR, media: sp.mediaGiorno, base: sp.base, cat: sp.perCategoria.filter(x => x.total > 0), luogo: sp.perLuogo.filter(x => x.total > 0), serie: M.serieGiorni(vp) };
}
const persSel = () => `<div class="pers-sel" role="group" aria-label="Per chi">${[["", "Media"], ...M.IDS.map(p => [p, nome(p)])].map(([k, l]) => `<button type="button" class="pers-b${persona() === k ? " on" : ""}" aria-pressed="${persona() === k}" data-az="pers" data-v="${k}">${esc(l)}</button>`).join("")}</div>`;
function dashSez(voci, st, sel) {
const sez = (t, c, cl = "") => `<section class="dsez${cl}"><h2>${t}</h2>${c}</section>`;
const T = M.aTesta, dp = v => dop(v, rup(v), true);
if (sel === "sintesi") {
const q = quota(voci), mio = !!chi(), qi = mio ? inrMie(voci) : q.inr, di = mio ? " (la tua parte)" : " (a persona)", etMedia = q.base === "media" ? "Media al giorno (reale)" : "Budget medio al giorno (stima)";
const altri = (st.tourTotale > 0 ? datoRiga("Tour ancora da pagare" + di, q.tourResto > 0 ? dp(q.tourResto) : "Tutto pagato") : "") + datoRiga("Spese registrate", String(st.numSpese)) + datoRiga("Totale speso (tutti e tre)", dp(st.totalEUR)) +
(st.tourTotale > 0 || fuori().includes("tour") ? "" : `<p class="nota nota-m">La previsione non comprende la parte di tour ancora da pagare: scrivi il prezzo del tour in Impostazioni.</p>`);
let h = sez("In sintesi", datoRiga(mio ? "La tua spesa" : "Spesa a persona", dp(q.totalEUR)) + datoRiga(etMedia, dp(q.mediaGiorno)) + datoRiga("Prevista a fine viaggio" + di, dp(q.stima)) + accordion("sint", "Altri dati", "", altri, "acc-pill"));
if (st.inr.count) h += sez("Rupie ed euro", barraDivisa(st.inr.eur, st.totalEUR) + datoRiga("Speso in rupie" + di, `${dopIn(qi.eur, qi.orig, false).replace(/^(.*?) (<span class="v-inr">.*)$/, "$2 · $1")}`) + datoRiga("Cambio medio", `${M.fmtTasso(st.inr.tassoMedio)} ₹ per 1 €`));
return h + sez("Le spese più alte", `<div class="lista">${st.top.map(riga).join("")}</div>`, " lib");
}
if (sel === "pers") return sez("Pagato e a carico di ciascuno", pagatoDovuto(st));
const g = datiGrafico(voci), p = persona(), chiE = p ? nome(p) : "A persona";
if (sel === "cat") return g.cat.length ? sez(`Per categoria · ${esc(chiE)}`, ciambella(g.cat, g.totale, p ? "speso" : "a persona")) + sez(`Per luogo · ${esc(chiE)}`, barre(g.luogo.map(l => ({ label: l.key, total: l.total })), M.fmtEUR))
: sez(`Per categoria · ${esc(chiE)}`, `<div class="vuoto"><p>Nessuna spesa a carico di ${esc(chiE)}.</p></div>`);
return sez(`Giorno per giorno · ${esc(chiE)}`, colonne(g.serie, g.media) + `<p class="nota nota-m">La linea tratteggiata è il ${g.base === "media" ? "valore medio" : "budget al giorno"}. Voli, tour e shopping non sono nel grafico.</p>`);
}
/* la scelta «per chi» sta fuori dalla parte che cambia con le sezioni dei grafici: cosi' le pillole restano e cambiano colore sul posto */
const dashInner = (voci, sel) => (sel === "cat" || sel === "gg" ? persSel() : "") + `<div class="dsez-w">${dashSez(voci, stat(voci), sel)}</div>`;
function tabDashboard(voci) {
const st = stat(voci);
if (!st.numSpese && !voci.some(v => v.kind === "expense" && !v.deleted)) return `<div class="vuoto"><p>Quando ci sono spese, qui trovi i dati chiave.</p></div>`;
const SUB = [["sintesi", "Sintesi"], ["cat", "Categorie"], ["pers", "Persone"], ["gg", "Giorni"]], sel = SUB.some(x => x[0] === S.dsub) ? S.dsub : "sintesi";
const nav = `<div class="dsub" role="tablist" aria-label="Parti della dashboard">${SUB.map(([k, l]) => `<button type="button" role="tab" class="dsub-b${k === sel ? " on" : ""}" aria-selected="${k === sel}" data-az="dsub" data-v="${k}">${l}</button>`).join("")}</div>`;
return nav + notaSenza("Dati " + senzaTxt() + ".") + `<div class="dsub-corpo">${dashInner(voci, sel)}</div>`;
}
const corpoHtml = voci => S.tab === "spese" ? tabSpese(voci) : S.tab === "saldi" ? tabSaldi(voci) : tabDashboard(voci);
/* cambio di scheda/pillola senza ridisegnare tutto: tab e pillole restano (la loro transizione parte), cambia solo il contenuto sotto, con dissolvenza */
function cambiaVista(mut) {
mut();
const box = root && $(".corpo-s", root);
if (!box || !D.pronto) { render(); return; }
transizione(box, () => { box.innerHTML = corpoHtml(D.conti()); caricaMiniature(box); });
}
function render() {
if (!root || !D.pronto) return;
try {
const voci = D.conti(), st = stat(voci), q = quota(voci), pt = q.totalEUR, tot = M.fmtEUR(pt);
const baseTxt = q.base === "media" ? `in base alla media di ${M.fmtEUR(q.mediaGiorno)} al giorno` : `in base a ${M.fmtEUR(q.budget)} al giorno (stima iniziale)`;
const tabs = [["spese", "Spese"], ["saldi", "Saldi"], ["dash", "Grafici"]], me = chi();
const avv = D.persistente ? "" : `<p class="avv-p">${ic("avviso", "g")}Questo telefono non permette di salvare i dati qui. Apri l’app dall’icona sulla Home.</p>`;
const corpo = corpoHtml(voci);
root.innerHTML = `<div class="top"><span class="marchio"><span>Spese</span></span><div class="gr">
      <button type="button" class="cerchio av" data-az="impostazioni" aria-label="Impostazioni, ${esc(me ? nome(me) : "scegli chi sei")}">${esc(me ? nome(me)[0] : "?")}</button></div></div>
      ${avv}
      <section class="hero"><div class="kk"><span>02 / Spese</span><span>${st.numSpese} ${st.numSpese === 1 ? "voce" : "voci"}</span></div>
      <div class="num${tot.length > 12 ? " lungo" : ""}" style="--c:${tot.length}"><span>${esc(tot)}</span>${me ? "<small>la tua spesa</small>" : "<small>spesa a persona</small>"}${fuori().length ? `<small>${esc(senzaTxt())}</small>` : ""}</div>
      ${accordion("hero", `Scopri di più${(o => o && o.c.sopra ? `<i class="acc-dot" role="img" aria-label="Oggi sei sopra la media"></i>` : "")(oggiInfo(voci, st))}`, "",
datoRiga(`Prevista a fine viaggio<small class="sec bl">${me ? "La tua parte" : "A persona"}, ${esc(baseTxt)}</small>`, `<span class="v-eur">≈ ${esc(M.fmtEUR(q.stima))}</span>`) +
(q.tourResto > 0 ? datoRiga(`Tour ancora da pagare<small class="sec bl">${me ? "La tua parte" : "A persona"}, già nella previsione</small>`, `<span class="v-eur">${esc(M.fmtEUR(q.tourResto))}</span>`) : "") +
(st.numSpese ? datoRiga("In rupie, al cambio attuale", `<span class="v-inr">≈ ${M.fmtINR(rup(pt))}</span>`) : "") + oggiRiga(voci, st) + righeFuori(voci) + sceltaTot(), "acc-pill")}
      </section>
      <div data-rapide hidden></div>
      <div class="tabs tabs-s" role="tablist">${tabs.map(([id, l]) => `<input class="sr" type="radio" name="st" id="st-${id}" value="${id}"${S.tab === id ? " checked" : ""}><label for="st-${id}"><span>${l}</span></label>`).join("")}</div>
      <div class="corpo-s">${corpo}</div>
      <div class="barra-btn con-conv"><button type="button" class="cerchio conv-apri" data-az="convertitore" aria-label="Converti rupie ed euro"><span aria-hidden="true">₹<i>⇄</i>€</span></button><button type="button" class="btn" data-az="nuova-spesa">${ic("piu")}Aggiungi spesa</button></div>`;
caricaMiniature(root); if (window.Rapide && Rapide.disegna) Rapide.disegna(root);
const nEl = $(".hero .num>:first-child", root), prec = ULT.spese; ULT.spese = pt;
if (!root.hidden) conta(nEl, prec === undefined ? pt : prec, pt, M.fmtEUR, 900, "spese");
} catch (e) { console.log("errore render", e); }
}
function azione(az, b) {
switch (az) {
case "nel-totale": { const c = b.dataset.v, l = fuori(), n = l.includes(c) ? l.filter(x => x !== c) : [...l, c]; try { localStorage.setItem("spese.fuori", n.join(",")); } catch {} const y = scrollY; render(); scrollTo(0, y); break; }
case "nuova-spesa": if (window.Rapide && Rapide.scelta) Rapide.scelta(); else paginaSpesa(null); break;
case "dsub": {
const k = b.dataset.v; if (k === S.dsub) break; const y = scrollY; S.dsub = k;
b.closest(".dsub").querySelectorAll(".dsub-b").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-selected", String(on)); });   // la pillola cambia sul posto: la transizione dei colori parte
const box = $(".dsub-corpo", root); if (!box) { render(); scrollTo(0, y); break; }
transizione(box, () => { box.innerHTML = dashInner(D.conti(), S.dsub); caricaMiniature(box); scrollTo(0, y); }); break;
}
case "pers": {
const v = M.IDS.includes(b.dataset.v) ? b.dataset.v : ""; if (v === persona()) break; const y = scrollY; S.pers = v;
b.closest(".pers-sel").querySelectorAll(".pers-b").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", String(on)); });
const box = $(".dsez-w", root); if (!box) { render(); scrollTo(0, y); break; }
transizione(box, () => { const voci = D.conti(); box.innerHTML = dashSez(voci, stat(voci), S.dsub); scrollTo(0, y); }); break;
}
case "seg": selFetta(b.closest(".dsez"), +b.dataset.i, !!b.closest("svg")); break;
case "seg-off": selFetta(b.closest(".dsez"), -1); break;
case "sw-elimina": eliminaSwipe(b.dataset.swId); break;
case "convertitore": if (window.Viaggio && Viaggio.apri) Viaggio.apri(); break;
case "impostazioni": paginaImpostazioni(); break;
case "filtri": paginaFiltri(); break;
case "altre": S.limite += 30; render(); break;
case "eliminate": S.eliminate = !S.eliminate; render(); break;
case "nuovo-rimborso": paginaRimborso(null); break;
case "trasf": { const t = M.minimalTransfers(M.computeBalances(D.voci()))[+b.dataset.i]; if (t) paginaRimborso(t); break; }
}
}
/* ================= SWIPE VERSO SINISTRA PER ELIMINARE ================= */
/* Trascinando una scheda a sinistra compare il tasto rosso "Elimina" (primo gesto); toccarlo conferma (secondo gesto).
Dopo compare "Spesa eliminata · Annulla" per 6 secondi. L'eliminazione e' quella solita: la voce resta nel registro e si puo' ripristinare. */
const SW = (() => {
const RIV = 96, SOGLIA = RIV / 2;
let s = null, ultimo = 0, attivo = false;
function posiziona(w, x, aperto) {
const r = w.querySelector(":scope > .riga"), b = w.querySelector(".cw-del"); if (!r) return;
r.style.transform = x ? `translateX(${x}px)` : "";
if (aperto !== undefined) { w.classList.toggle("open", aperto); if (b) { b.setAttribute("aria-hidden", aperto ? "false" : "true"); b.tabIndex = aperto ? 0 : -1; } }
}
function chiudiTutte(tranne) { document.querySelectorAll(".cw.open").forEach(w => { if (w !== tranne) posiziona(w, 0, false); }); }
function attivaSu(rt) {
if (attivo) return; attivo = true;
rt.addEventListener("pointerdown", e => {
if (e.target.closest(".cw-del")) return;                       // il tocco sul tasto rosso non deve richiudere la scheda
const r = e.target.closest(".cw > .riga");
if (!r || !rt.contains(r) || r.classList.contains("elim") || (e.pointerType === "mouse" && e.button !== 0)) { chiudiTutte(null); s = null; return; }
const w = r.parentElement; chiudiTutte(w);
s = { w, r, id: e.pointerId, x0: e.clientX, y0: e.clientY, base: w.classList.contains("open") ? -RIV : 0, dir: null, x: null };
});
rt.addEventListener("pointermove", e => {
if (!s || e.pointerId !== s.id) return;
const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
if (s.dir === null) {
if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
s.dir = Math.abs(dx) > Math.abs(dy) * 1.5 ? "h" : "v";       // gesto quasi orizzontale = swipe; altrimenti e' lo scorrimento della pagina
if (s.dir === "h") { s.w.classList.add("trascina"); try { s.r.setPointerCapture(e.pointerId); } catch {} }
}
if (s.dir !== "h") return;
let x = s.base + dx; if (x > 0) x = 0; if (x < -RIV) x = -RIV - (-RIV - x) * 0.25;   // oltre il tasto si frena
s.x = x; s.r.style.transform = `translateX(${x}px)`;
});
const fine = e => {
if (!s || (e.pointerId !== undefined && e.pointerId !== s.id)) return;
const k = s; s = null; if (k.dir !== "h") return;
k.w.classList.remove("trascina"); ultimo = Date.now();
const aperto = k.x !== null && k.x < -SOGLIA; posiziona(k.w, aperto ? -RIV : 0, aperto);
};
rt.addEventListener("pointerup", fine); rt.addEventListener("pointercancel", fine);
window.addEventListener("scroll", () => chiudiTutte(null), { passive: true });
}
/* dopo uno swipe, o con la scheda aperta, il tocco sulla scheda non deve aprire il dettaglio */
function blocca(r) { const w = r.parentElement; if (Date.now() - ultimo < 400) return true; if (w && w.classList && w.classList.contains("open")) { posiziona(w, 0, false); return true; } return false; }
return { attivaSu, blocca, chiudiTutte };
})();
let annT = null;
async function eliminaSwipe(id) {
const v = D.voci().find(x => x.id === id); if (!v || v.deleted) return;
const me = chi() || M.IDS[0], rimb = v.kind === "settlement";
try { await D.salva(Object.assign({}, v, { deleted: true }), "elimina", me, `Eliminata «${titoloVoce(v)}»`, []); }
catch (err) { console.log(err); toast("Non riesco a eliminare: " + (err.message || err), true); return; }
let el = $(".annulla-bar");
if (!el) { el = document.createElement("div"); el.className = "annulla-bar"; el.setAttribute("role", "status"); document.body.appendChild(el); }
el.innerHTML = `<span></span><button type="button">Annulla</button>`; $("span", el).textContent = rimb ? "Rimborso eliminato" : "Spesa eliminata";
void el.offsetWidth; el.classList.add("on"); clearTimeout(annT); annT = setTimeout(() => el.classList.remove("on"), 6000);
$("button", el).onclick = async () => {
el.classList.remove("on"); clearTimeout(annT);
const att = D.voci().find(x => x.id === id); if (!att || !att.deleted) return;
try { await D.salva(Object.assign({}, att, { deleted: false }), "ripristina", me, `Ripristinata «${titoloVoce(att)}»`, []); toast(rimb ? "Rimborso ripristinato." : "Spesa ripristinata."); }
catch (err) { toast("Non riesco a ripristinare: " + (err.message || err), true); }
};
}

function mount(el) {
root = el; root.classList.add("sp"); SW.attivaSu(root);
root.addEventListener("click", e => {
const row = e.target.closest("[data-id]"); if (row && root.contains(row)) { if (SW.blocca(row)) return; apriDettaglio(row.dataset.id); return; }
const b = e.target.closest("[data-az]"); if (b && root.contains(b)) azione(b.dataset.az, b);
});
root.addEventListener("keydown", e => {
if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-id]")) { e.preventDefault(); apriDettaglio(e.target.dataset.id); }
else if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-az=seg]")) { e.preventDefault(); azione("seg", e.target); }
});
root.addEventListener("change", e => { if (e.target.name === "st") cambiaVista(() => { S.tab = e.target.value; S.limite = 30; }); });
D.onChange(render);
function identitaSeServe() {
const s = window.Sync ? Sync.stato() : null;
if (s && s.configurato && !s.sbloccato) { document.addEventListener("sbloccato", identitaSeServe, { once: true }); return; }   // prima l'accesso
if (!chi() && !(s && s.ospite)) paginaIdentita();
}
D.init().then(() => { render(); identitaSeServe(); });
}

/* ================= CAMPI COMUNI ================= */
const cambioDi = v => ({ rate: v && v.currency === "INR" && v.rate ? v.rate : cambio(), override: v && v.rateOverride ? v.amountEUR : null, orig: v ? v.amountOrig : null });
const esito = r => `<p class="esito ${r.neutro ? "nt" : "ko"}">${r.neutro ? "" : ic("avviso", "g")}<span>${esc(r.errore)}</span></p>`;
function bloccoImporto(num, titolo, cur, importo) {
const inr = cur === "INR";
return `<section class="blocco"><h2 class="sez"><span class="ix">${num}</span>${esc(titolo)}</h2><div class="campi">
    <div class="tabs val" role="tablist"><input class="sr" type="radio" name="val" id="v-inr" value="INR"${inr ? " checked" : ""}><label for="v-inr"><span>Rupie</span></label><input class="sr" type="radio" name="val" id="v-eur" value="EUR"${inr ? "" : " checked"}><label for="v-eur"><span>Euro</span></label></div>
    <label class="campo"><span class="req" data-et="importo"></span><input data-f="importo" aria-required="true" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(importo)}"></label>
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
    <div class="dato"><span class="req">Data e ora</span><b>${esc(M.fmtGiornoBreve(k))}, ${esc(M.fmtOra(ms, tzMin))}</b></div>
    <button type="button" class="btn t" data-az="cambia-quando">Cambia data e ora</button>
    <label class="campo" data-w="quando" hidden><span class="req">Data e ora (${esc(M.fmtFuso(tzMin))})</span><input data-f="quando" type="datetime-local" value="${esc(M.msToWall(ms, tzMin))}" required></label>
    <div class="dato dato-pos"><span data-pos>Cerco la posizione…</span><button type="button" class="btn t" data-az="pos-riprova" hidden>Riprova</button></div></div></section>`;
}
function statoPos(el, pos, cerco) {
const t = $("[data-pos]", el), b = $("[data-az=pos-riprova]", el); if (!t) return;
const d = M.descriviPos(pos);
t.textContent = cerco ? "Cerco la posizione…" : d.testo; t.dataset.stato = cerco ? "cerco" : d.stato;
t.classList.remove("cambia"); if (!cerco) { void t.offsetWidth; t.classList.add("cambia"); }
if (b) b.hidden = cerco || !d.riprova;
}
function gestisciPos(el, nuovo, st) {
if (nuovo) {
const lancia = forza => { statoPos(el, null, true); st.p = posizione({ forza }).then(p => { if (p) st.pos = p; statoPos(el, st.pos || null, false); return st.pos || null; }); };
lancia(false); el._riprova = () => lancia(true);
} else $("[data-pos]", el).textContent = st.pos ? st.pos.fonte === "luogo" ? "Posizione del luogo (non quella del telefono)" : st.pos.fonte === "foto" ? "Posizione presa dalla foto" : `Posizione salvata, precisione ±${Math.round(st.pos.acc)} m` : "Non c’è una posizione salvata.";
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
h += s._foto ? datoRiga("Foto", "allegata") : "";
h += `<p class="rl">Ognuno deve</p>` + c.shares.map(p => datoRiga(esc(nome(p.person)), p.h)).join("");
return h + `<p class="esito ok">${ic("spunta", "g")}<span>I conti tornano.</span></p>`;
}
// totale fisso in alto: importo scritto e controvalore
function aggTot(el) {
const bx = $("[data-tot]", el); if (!bx) return; bx.hidden = true;
const imp = leggiImporto(el);
if (imp.errore) { bx.innerHTML = `<span class="tl">Totale</span><b class="tv">—</b>`; return; }
const inr = imp.cur === "INR", eur = M.converti(imp.cur, imp.amount, imp.rate, imp.eurOverride).amountEUR;
bx.hidden = false; bx.innerHTML = `<span class="tl">Totale</span><b class="v-${inr ? "inr" : "eur"}">${inr ? M.fmtINR(imp.amount) : M.fmtEUR(imp.amount)}</b><b class="v-${inr ? "eur" : "inr"}">${inr ? M.fmtEUR(eur) : "≈ " + M.fmtINR(rup(eur))}</b>`;
}
const PASSI = ["Quanto e cosa", "Chi ha pagato", "Come dividere", "Riepilogo"];
function aggiorna(el, id) {
sincronizza(el); aggTot(el);
const p = el._p, imp = leggiImporto(el);
const cambiaPasso = el._pv !== undefined && el._pv !== p; el._pv = p;
$$("[data-passo]", el).forEach(x => { const mostra = +x.dataset.passo === p; x.hidden = !mostra; if (mostra && cambiaPasso) anima(x); });
$$(".passi i", el).forEach((i, k) => { i.className = k + 1 < p ? "fatto" : k + 1 === p ? "on" : ""; });
$("[data-pt]", el).textContent = `Passo ${p} di 4 · ${PASSI[p - 1]}`;
let ok = false, err = null, sp = null;
if (p === 1) { ok = !imp.errore; err = imp.errore ? imp : null; }
else if (p === 2) { const x = imp.errore ? imp : leggiPagatori(el, imp); ok = !x.errore; err = x.errore ? x : null; }
else { const x = leggiSpesa(el, id); ok = !!x.spesa; err = x.spesa ? null : x; sp = x.spesa || null; }
const m = $(`[data-passo="${p}"] [data-msg]`, el); if (m) m.innerHTML = err ? esito(err) : "";
if (p === 3) $("[data-prev]", el).innerHTML = sp ? `<p class="rl">Ognuno deve</p>` + coppie(sp).shares.map(x => datoRiga(esc(nome(x.person)), x.h)).join("") : "";
if (p === 4) {
if (sp) sp._foto = !!fotoCorrente(el);
$("[data-riep]", el).innerHTML = sp ? riepilogoHtml(sp) : esito(err || { errore: "Controlla i passi precedenti." });
}
const b = $("[data-az=avanti]", el), bi = $("[data-az=indietro-p]", el);
b.textContent = p < 4 ? (el._ret ? "Fatto" : "Avanti") : (el._nuovo ? "Salva spesa" : "Salva modifiche");
b.disabled = !ok; bi.hidden = p === 1 || el._ret;
}
function fotoCorrente(el) { return el._foto === undefined ? el._fotoVecchia : el._foto; }   // scheda o { id, data, w, h } o null
async function disegnaFoto(el) {
const f = fotoCorrente(el), box = $("[data-fbox]", el); if (!box) return;
const src = f ? (f.data || await srcFoto(f.id)) : null;
box.innerHTML = f ? `<div class="foto-prev">${src ? `<img src="${esc(src)}" alt="Anteprima della foto">` : `<span class="sec">Foto non disponibile su questo telefono.</span>`}</div><p class="nota nota-m">${f.w} × ${f.h} px · ${Math.round((f.bytes || Foto.byteDi(f.data)) / 1024)} KB</p>` : "";
$("[data-fscelte]", el).hidden = !!f; $("[data-fcambia]", el).hidden = !f;
}
async function sceltaFoto(el, file) {
const m = $("[data-fmsg]", el); m.innerHTML = "";
if (!file) return;
m.innerHTML = `<p class="esito nt"><span>Riduco la foto…</span></p>`;
try {
const o = await Foto.comprimi(file);
el._foto = { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes };
m.innerHTML = ""; await disegnaFoto(el);
} catch (e) { m.innerHTML = `<p class="esito ko">${ic("avviso", "g")}<span>${esc(e.message || "Non riesco a usare questa foto.")}</span></p>`; }
}
function paginaSpesa(vecchio, pre) {
const nuovo = !vecchio, me = chi() || M.IDS[0];
const id = vecchio ? vecchio.id : D.uuid(), tzMin = vecchio ? vecchio.tzMin : tz(), ms = vecchio ? vecchio.when : Date.now();
const inp = vecchio ? vecchio.input : null, cur = vecchio ? vecchio.currency : "INR";
const payers = inp ? inp.payers : [];   // chi paga si sceglie sempre: nessuno preselezionato
const split = inp ? inp.split : { mode: "equal", entries: M.IDS.map(p => ({ person: p })) };
const valFmt = (mode, v) => v == null ? "" : mode === "shares" ? String(v) : mode === "percent" ? M.percInput(v) : inpVal(v);
const man = nuovo ? "" : ' data-man="1"';
const html = `<div class="pg-head">${topBar(nuovo ? "Nuova spesa" : "Modifica spesa")}
    <div class="passi" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="passo-t" data-pt></p><div class="tot-fisso" data-tot></div></div>
    <div class="forma passo">
    <div data-passo="1">
      ${bloccoImporto("01", "Quanto", cur, vecchio ? inpVal(vecchio.amountOrig) : pre ? inpVal(pre.inr) : "")}
      <section class="blocco"><h2 class="sez"><span class="ix">02</span>Cosa</h2><div class="campi">
        <label class="campo"><span>Descrizione</span><textarea data-f="descr" rows="1" placeholder=" ">${esc(vecchio ? vecchio.description : pre ? pre.descr : "")}</textarea></label>
        <label class="campo sel"><span class="req">Categoria</span><select data-f="cat">${CATEGORIE.map(c => `<option value="${c[0]}"${(vecchio ? vecchio.category : pre ? pre.cat : "ristoranti") === c[0] ? " selected" : ""}>${esc(c[1])}</option>`).join("")}</select></label></div></section>
      <section class="blocco"><h2 class="sez"><span class="ix">03</span>Foto</h2><div class="campi">
        <div class="foto-box" data-fbox></div>
        <div class="foto-az" data-fscelte>
          <label class="btn s" for="ft-cam">${ic("camera")}Scatta</label><input class="sr" type="file" id="ft-cam" accept="image/*" capture="environment" data-fin>
          <label class="btn s" for="ft-gal">${ic("immagine")}Dal rullino</label><input class="sr" type="file" id="ft-gal" accept="image/*" data-fin></div>
        <div class="foto-az" data-fcambia hidden><label class="btn s" for="ft-gal">Cambia foto</label><button type="button" class="btn t" data-az="foto-togli">Togli foto</button></div>
        <p class="nota nota-m">Facoltativa, una per spesa (per esempio lo scontrino).</p><div data-fmsg></div></div></section>
      <div data-msg></div></div>
    <div data-passo="2" hidden>
      <section class="blocco"><h2 class="sez"><span class="ix">01</span><span class="req">Chi ha pagato</span></h2><div class="campi">
        <div class="tabs val" data-w="paymode" hidden role="tablist"><input class="sr" type="radio" name="pm" id="pm-ex" value="exact" checked><label for="pm-ex"><span>Importo esatto</span></label><input class="sr" type="radio" name="pm" id="pm-pc" value="percent"><label for="pm-pc"><span>Percentuale</span></label></div>
        ${M.IDS.map(p => { const e = payers.find(x => x.person === p); return `<div class="opz-w"><label class="opz"><input type="checkbox" data-pay="${p}"${e ? " checked" : ""}><span>${esc(nome(p))}</span></label></div>
          <label class="campo" data-w="pay-${p}" hidden><span class="req" data-pp="${p}"></span><input data-payamt="${p}"${e && payers.length > 1 && e.amount != null ? man : ""} type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${e && payers.length > 1 && e.amount != null ? esc(inpVal(e.amount)) : ""}"></label>`; }).join("")}
        <p class="nota nota-m" data-nota-pay hidden>Scrivi quanto ha pagato ciascuno: l’ultimo valore si compila da solo.</p></div></section>
      <div data-msg></div></div>
    <div data-passo="3" hidden>
      <section class="blocco"><h2 class="sez"><span class="ix">01</span>Come dividere</h2><div class="campi">
        <label class="campo sel"><span class="req">Divisione</span><select data-f="modo">${MODI.map(m => `<option value="${m[0]}"${split.mode === m[0] ? " selected" : ""}>${m[1]}</option>`).join("")}</select></label>
        ${M.IDS.map(p => { const e = split.entries.find(x => x.person === p); return `<div class="opz-w"><label class="opz"><input type="checkbox" data-part="${p}"${e ? " checked" : ""}><span>${esc(nome(p))}</span></label></div>
          <label class="campo" data-w="part-${p}" hidden><span class="req" data-pl="${p}"></span><input data-partval="${p}"${e && split.mode !== "equal" ? man : ""} type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${e ? esc(valFmt(split.mode, e.value)) : ""}"></label>`; }).join("")}
        <p class="nota nota-m" data-nota-div hidden>Scrivi i valori che conosci: l’ultimo si compila da solo.</p></div></section>
      <div data-msg></div><div data-prev></div></div>
    <div data-passo="4" hidden>
      ${pre && !pre.daInizio ? `<button type="button" class="btn s piu-b rp-cambia" data-az="vai" data-p="1">Cambia importo, descrizione o categoria</button>` : ""}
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
el._cb = cambioDi(vecchio); el._nuovo = nuovo; el._ret = !nuovo || (!!pre && !pre.daInizio); el._p = !nuovo ? 4 : !pre || pre.daInizio ? 1 : 2;   // precompilata: resta solo da dire chi ha pagato, poi il riepilogo
el._foto = undefined; el._fotoVecchia = vecchio && vecchio.photo ? vecchio.photo : null; disegnaFoto(el);
sincronizza(el); gestisciPos(el, nuovo, st); aggiorna(el, id);
const g = $("[data-f=descr]", el); g.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); g.blur(); } });
el.addEventListener("input", e => {
const t = e.target;
if (t.matches("[data-f=importo]")) { resetPay(el); if (modoDi(el) === "exact") resetPart(el); ricalcola(el, "pay"); ricalcola(el, "part"); }
else if (t.matches("[data-partval]")) { t.dataset.man = "1"; ricalcola(el, "part"); }
else if (t.matches("[data-payamt]")) { t.dataset.man = "1"; ricalcola(el, "pay"); }
aggiorna(el, id);
});
el.addEventListener("change", async e => {
const t = e.target;
if (t.matches("[data-fin]")) { const file = t.files && t.files[0]; t.value = ""; await sceltaFoto(el, file); return; }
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
if (az === "vai") { el._ret = true; el._p = +b.dataset.p; el.scrollTop = 0; aggiorna(el, id); if (el._p === 1) { const i = $("[data-f=importo]", el); if (i) { i.focus(); i.select(); } } }
else if (az === "foto-togli") { el._foto = null; disegnaFoto(el); $("[data-fmsg]", el).innerHTML = ""; }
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
const me = chi() || M.IDS[0], desc = titoloVoce(sp), nf = el._foto;       // undefined = invariata
if (nf) sp.photo = { id: nf.id, w: nf.w, h: nf.h, bytes: nf.bytes }; else if (nf === null) sp.photo = null; else if (vecchio && vecchio.photo) sp.photo = vecchio.photo;
if (!vecchio) { await D.salva(sp, "crea", me, `Nuova spesa «${desc}» ${M.fmtVal(sp.currency, sp.amountOrig)}`, nf ? ["Foto aggiunta"] : [], undefined, nf || undefined); toast("Spesa salvata."); chiudiTutte(); }
else {
const dett = M.descriviModifica(vecchio, sp, catLabel);
if (!dett.length) { toast("Nessuna modifica da salvare."); chiudi(el); return; }
await D.salva(sp, "modifica", me, `Modificata «${desc}»`, dett, undefined, nf === undefined ? undefined : nf); toast("Modifiche salvate."); chiudiTutte(); apriDettaglio(id);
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
const html = `${topBar(nuovo ? "Nuovo rimborso" : "Modifica rimborso")}<p class="passo-t">* obbligatorio</p><div class="forma">
    <section class="blocco"><h2 class="sez"><span class="ix">01</span>Chi restituisce</h2><div class="campi">
      <label class="campo sel"><span class="req">Chi dà i soldi</span><select data-f="da">${opt(da)}</select></label>
      <label class="campo sel"><span class="req">Chi li riceve</span><select data-f="a">${opt(a)}</select></label></div></section>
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
const VERBI = { crea: "ha aggiunto", modifica: "ha modificato", elimina: "ha eliminato", ripristina: "ha ripristinato" };
const frase = (azione, ric) => azione === "posizione" ? `ha aggiunto la posizione ${ric ? "al ricordo" : "alla voce"}` : `${VERBI[azione] || azione} ${ric ? "il ricordo" : "la voce"}`;
const quandoTxt = (ms, tzMin) => { const k = M.giornoChiave(ms, tzMin); return `${M.fmtGiorno(k)} ${k.slice(0, 4)}, ${M.fmtOraSec(ms, tzMin).slice(0, 5)} (${M.fmtFuso(tzMin)})`; };
function cronologiaHtml(ref) {
const righe = D.log().filter(e => e.ref === ref).sort((a, b) => b.at - a.at);
if (!righe.length) return "";
return `<h2>Cronologia</h2><div class="cron">${righe.map(e => `<div class="cr"><b>${esc(nome(e.author))} ${esc(frase(e.action, e.kind === "ricordo"))}</b><span class="sec">${esc(quandoTxt(e.at, e.tzMin))}</span>${(e.dettagli || []).map(d => `<span class="dt">${esc(d)}</span>`).join("")}</div>`).join("")}</div>`;
}
function posHtml(v) {
if (!v.pos) return datoRiga("Posizione", "mancante") + `<button type="button" class="btn s piu-b" data-az="pos-ora">Aggiungi la posizione attuale</button>`;
const p = v.pos;
return datoRiga("Posizione", `${luogoSpan(p)}<small class="sec bl">${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} · ${p.fonte === "luogo" ? "posizione del luogo, non del telefono" : `±${Math.round(p.acc)} m${p.age != null ? " · posizione di " + M.fmtEta(p.age) + (p.age > M.SOGLIA_FIX ? " (vecchia)" : "") : ""}`}</small>`) +
(M.linkMappa(p.lat, p.lon) ? `<a class="btn s piu-b" href="${esc(M.linkMappa(p.lat, p.lon, M.zoomPos(p.acc)))}">${ic("posizione")}Apri in Guru Maps</a>` : "");
}
function apriDettaglio(id) {
const v = D.voci().find(x => x.id === id); if (!v || v.purged) return;
chiudiTutte(true);
const s = v.kind === "settlement", tot = M.fmtEUR(v.amountEUR);
let corpo = `<section class="hero"><div class="kk"><span>${s ? "Rimborso" : esc(catLabel(v.category))}</span><span>${v.deleted ? "eliminata" : "versione " + v.version}</span></div>
    <div class="num${tot.length > 12 ? " lungo" : ""}" style="--c:${tot.length}"><span>${esc(tot)}</span><small>${v.currency === "INR" ? esc(M.fmtINR(v.amountOrig)) + " al cambio " + esc(M.fmtTasso(v.rate)) : "in euro"}</small></div></section>`;
if (s) corpo += datoRiga("Da", esc(nome(v.from))) + datoRiga("A", esc(nome(v.to))) + datoRiga("Importo", dop(v.amountEUR, v.currency === "INR" ? v.amountOrig : rup(v.amountEUR), v.currency !== "INR"));
else {
corpo += datoRiga("Descrizione", esc(v.description || "—")) + datoRiga("Categoria", esc(catLabel(v.category)));
corpo += `<h2>Chi ha pagato</h2>` + coppie(v).payers.map(p => datoRiga(esc(nome(p.person)), p.h)).join("");
}
corpo += v.photo ? `<h2>Foto</h2><button type="button" class="foto-d" data-az="foto-grande" aria-label="Ingrandisci la foto"><img data-foto="${esc(v.photo.id)}" alt="Foto della spesa «${esc(titoloVoce(v))}»"><span class="sec manca-t">Foto non presente su questo telefono.</span></button>` : (s ? "" : `<h2>Foto</h2><label class="btn s piu-b" for="ft-dett">${ic("camera")}Aggiungi una foto</label><input class="sr" type="file" id="ft-dett" accept="image/*" data-fdet>`);
const modo = s ? "" : (MODI.find(m => m[0] === v.mode) || [0, v.mode])[1].toLowerCase();
corpo += `<div class="accs">` + (s ? "" : accordion(`d:${id}:div`, "Come si divide", esc(modo), coppie(v).shares.map(p => datoRiga(esc(nome(p.person)), p.h)).join(""), "acc-card")) +
accordion(`d:${id}:qd`, "Quando e dove", esc(M.fmtGiornoBreve(M.giornoChiave(v.when, v.tzMin))), datoRiga("Quando", esc(quandoTxt(v.when, v.tzMin))) + posHtml(v), "acc-card") +
accordion(`d:${id}:ins`, "Inserimento e modifiche", esc(nome(v.createdBy)), datoRiga("Inserita da", esc(nome(v.createdBy))) + (v.version > 1 ? datoRiga("Ultima modifica", esc(nome(v.updatedBy))) : "") + cronologiaHtml(id).replace("<h2>Cronologia</h2>", `<p class="acc-h">Cronologia</p>`), "acc-card") + `</div>`;
const html = `${topBar(s ? "Rimborso" : "Spesa")}<div class="corpo-d">${corpo}
    ${v.deleted ? `<button type="button" class="btn t piu-b" data-az="ripristina">Ripristina questa voce</button>${chi() === "tommaso" ? `<button type="button" class="btn t piu-b pericolo" data-az="elimina-sempre">Elimina per sempre</button>` : ""}` : `<button type="button" class="btn t piu-b" data-az="elimina">Elimina questa voce</button>`}</div>
    ${v.deleted ? "" : `<div class="barra-btn"><button type="button" class="btn" data-az="modifica">Modifica</button></div>`}`;
apri(html, el => { caricaMiniature(el);
el.addEventListener("change", async e => {
if (!e.target.matches("[data-fdet]")) return; const file = e.target.files && e.target.files[0]; e.target.value = ""; if (!file) return;
try { toast("Riduco la foto…"); const o = await Foto.comprimi(file); const nf = { id: D.uuid(), data: o.data, thumb: o.thumb, w: o.w, h: o.h, bytes: o.bytes };
const me = chi() || M.IDS[0]; await D.salva(Object.assign({}, v, { photo: { id: nf.id, w: nf.w, h: nf.h, bytes: nf.bytes } }), "modifica", me, `Foto aggiunta a «${titoloVoce(v)}»`, ["Foto aggiunta"], undefined, nf);
toast("Foto aggiunta."); apriDettaglio(id);
} catch (err) { toast(err.message || "Non riesco a usare questa foto.", true); }
});
el.addEventListener("click", async e => {
const b = e.target.closest("[data-az]"); if (!b) return; const az = b.dataset.az, me = chi() || M.IDS[0];
try {
if (az === "foto-grande") apriFotoGrande(v.photo.id, titoloVoce(v));
else if (az === "modifica") { chiudi(el); s ? paginaRimborso(null, v) : paginaSpesa(v); }
else if (az === "elimina") { if (!confirm("Eliminare questa voce? Resta nel registro e si può ripristinare.")) return; await D.salva(Object.assign({}, v, { deleted: true }), "elimina", me, `Eliminata «${titoloVoce(v)}»`, []); toast("Voce eliminata."); chiudiTutte(); }
else if (az === "elimina-sempre") {
if (chi() !== "tommaso") return; if (!confirm("Eliminare PER SEMPRE questa voce? Sparisce anche dagli altri telefoni, con foto e cronologia. Non si può annullare.")) return;
try { await D.eliminaPerSempre(id, "tommaso"); toast("Eliminata per sempre."); chiudiTutte(); } catch (e) { toast(e.message || "Non riesco a eliminare.", true); }
}
else if (az === "ripristina") { await D.salva(Object.assign({}, v, { deleted: false }), "ripristina", me, `Ripristinata «${titoloVoce(v)}»`, []); toast("Voce ripristinata."); apriDettaglio(id); }
else if (az === "pos-ora") { b.disabled = true; b.textContent = "Cerco la posizione…"; const p = await posizione(); if (!p) { toast("Posizione non disponibile.", true); b.disabled = false; b.textContent = "Aggiungi la posizione attuale"; return; } await D.salva(Object.assign({}, v, { pos: p }), "posizione", me, "Posizione aggiunta", ["Posizione aggiunta (quella attuale del telefono)"]); toast("Posizione aggiunta."); apriDettaglio(id); }
} catch (err) { console.log(err); toast("Operazione non riuscita: " + (err.message || err), true); }
}); });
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
/* Registro delle modifiche: testata fissa con i due filtri affiancati; ogni riga ha il titolo dell'azione, poi persona · tipo · data breve, poi i dettagli rientrati */
const TIPO_REG = { spesa: "Spesa", rimborso: "Rimborso", ricordo: "Ricordo", impostazione: "Impostazione" };
const quandoBreve = (ms, tzMin) => `${M.fmtGiornoBreve(M.giornoChiave(ms, tzMin))}, ${M.fmtOra(ms, tzMin)}`;
const rigaRegistro = e => {
const titolo = e.summary || `${nome(e.author)} ${frase(e.action, e.kind === "ricordo")}`, det = (e.dettagli || []).filter(Boolean);
return `<div class="rm-r"><b class="rm-t">${esc(titolo)}</b><span class="rm-m">${esc(nome(e.author))} · ${esc(TIPO_REG[e.kind] || e.kind)} · ${esc(quandoBreve(e.at, e.tzMin))}</span>${det.map(d => `<span class="rm-d">${esc(d)}</span>`).join("")}</div>`;
};
function paginaRegistro() {
const st = { p: "", t: "" }, N = 60; let lim = N;
const html = `<div class="pg-head">${topBar("Registro")}<div class="rm-f">
      <select data-f="p" aria-label="Filtra per persona"><option value="">Chiunque</option>${M.IDS.map(p => `<option value="${p}">${esc(nome(p))}</option>`).join("")}</select>
      <select data-f="t" aria-label="Filtra per tipo"><option value="">Ogni tipo</option><option value="spesa">Spese</option><option value="rimborso">Rimborsi</option><option value="ricordo">Ricordi</option><option value="impostazione">Impostazioni</option></select></div></div>
    <p class="rm-c" data-conta role="status"></p><div class="rm-l" data-lista></div>`;
apri(html, el => {
const disegna = () => {
const l = D.log().filter(e => (!st.p || e.author === st.p) && (!st.t || e.kind === st.t)).sort((a, b) => b.at - a.at);
$("[data-conta]", el).textContent = l.length ? `${l.length} ${l.length === 1 ? "voce" : "voci"}, dalla più recente` : "";
$("[data-lista]", el).innerHTML = (l.length ? l.slice(0, lim).map(rigaRegistro).join("") : `<div class="vuoto"><p>Nessuna voce nel registro.</p></div>`) +
(l.length > lim ? `<button type="button" class="btn s piu-b" data-az="altre-r">Mostra altre ${Math.min(N, l.length - lim)}</button>` : "");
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
if (window.Viaggio) Viaggio.misura();
const me = chi(), voci = D.conti(), nDemo = D.voci().filter(v => v.demo).length;
const html = `${topBar("Impostazioni")}<div class="forma">
    <section class="blocco"><h2 class="sez"><span class="ix">01</span>Chi sei${infoBtn("Chi sei", ["Ogni modifica porta il nome di chi l’ha fatta."])}</h2><div class="campi">${M.IDS.map(p => `<div class="opz-w"><label class="opz"><input type="radio" name="chi" value="${p}"${p === me ? " checked" : ""}><span>${esc(nome(p))}</span></label></div>`).join("")}</div></section>
    <section class="blocco"><h2 class="sez"><span class="ix">02</span>Cambio e budget${infoBtn("Cambio, budget e tour", [["Cambio", "È il cambio unico per tutte le nuove spese in rupie: nelle spese non si scrive più. Quelle già salvate tengono il loro cambio."], ["Budget al giorno", "Serve per la stima del totale a fine viaggio nei primi giorni. Dopo i primi 3 giorni l’app usa la media di quanto spendete davvero. Voli, tour e shopping non contano."], ["Prezzo del tour", "Serve alla previsione: dal prezzo toglie quello che hai già registrato come «Tour e anticipi» e somma il resto da pagare. Scrivi le cifre senza il punto delle migliaia. Lascia vuoto per non contarlo."]])}</h2><div class="campi">
      <label class="campo"><span class="req">Rupie per 1 euro</span><input data-f="cambio" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(String(cambio()).replace(".", ","))}"></label>
      <label class="campo"><span class="req">Budget al giorno per tutti e tre (€)</span><input data-f="budget" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(String(budget() / 100).replace(".", ","))}"></label>
      <label class="campo"><span>Prezzo del tour per tutti e tre (€)</span><input data-f="tour" type="text" inputmode="decimal" autocomplete="off" placeholder="Non indicato" value="${tourTot() ? esc(inpVal(tourTot()).replace(".", ",")) : ""}"></label></div></section>
    <section class="blocco"><h2 class="sez"><span class="ix">03</span>Sincronizzazione</h2><div class="campi">
      <div class="dato"><span>Stato</span><b data-sx="stato-breve">—</b></div>
      <button type="button" class="btn s piu-b" data-az="sync-apri">Apri la sincronizzazione</button></div></section>
    ${window.Luoghi ? `<section class="blocco"><h2 class="sez"><span class="ix">04</span>Nome dei luoghi${infoBtn("Nome dei luoghi", ["Quando c’è la rete, l’app chiede a OpenStreetMap il nome del posto (monumento, quartiere, città) e se lo ricorda. Invia solo la posizione, arrotondata a circa 10 metri: mai il testo dei ricordi né i nomi. Senza rete, o con questa opzione spenta, vedi la città più vicina."])}</h2><div class="campi">
      <div class="opz-w"><label class="opz"><input type="checkbox" data-f="luoghi"${Luoghi.attivo ? " checked" : ""}><span>Mostra il nome dei posti</span></label></div></div></section>` : ""}
    <section class="blocco"><h2 class="sez"><span class="ix">05</span>Dati${infoBtn("Dati e copie di sicurezza", ["I dati restano sempre su questo telefono e la sincronizzazione ne tiene una copia online. In più, per fare una copia di sicurezza o unire i telefoni a mano: esporta il backup da uno e importalo sugli altri. Le voci si fondono senza duplicati e vince la modifica più recente.", "Nel file ci sono spese, note, foto e audio. Video e modelli 3D non ci sono, perché pesano troppo: restano sul telefono e nella copia online."])}</h2><div class="campi">
      ${datoRiga("Voci registrate", String(voci.filter(v => !v.deleted).length))}${window.Viaggio ? datoRiga("Foto, audio e video", `<span data-spazio>${Viaggio.spazioTesto()}</span>`) : ""}${datoRiga("Salvataggio su questo telefono", D.persistente ? "attivo" : "non attivo")}
      <button type="button" class="btn s piu-b" data-az="csv">Esporta i dati in CSV</button>
      <button type="button" class="btn s piu-b" data-az="backup">Esporta il backup (senza video e 3D)</button>
      <label class="btn s piu-b" for="imp-file">Importa un backup</label><input class="sr" type="file" id="imp-file" accept=".json,application/json,text/plain">
      <button type="button" class="btn s piu-b" data-az="registro">Registro delle modifiche</button>
      ${nDemo ? `<button type="button" class="btn s piu-b" data-az="demo-via">Rimuovi i dati d’esempio (${nDemo})</button>` : ""}</div></section>
    ${window.Visore3DUI ? `<section class="blocco"><h2 class="sez"><span class="ix">06</span>Modelli 3D${infoBtn("Modelli 3D", [["Che file", "GLB (il più comodo), oppure SPZ (le scene di Scaniverse), oppure OBJ, oppure PLY, oppure uno ZIP con dentro il modello."], ["OBJ", "Scegli insieme tutti i file della scansione: il .obj, il .mtl e le immagini (.jpg o .png). Senza le immagini il modello si vede senza colori."], ["Privacy", "Il file resta sul telefono: non viene caricato da nessuna parte."]])}</h2><div class="campi">
      <label class="btn s piu-b" for="v3-file">${ic("cartella")}Apri un modello dal telefono</label><input class="sr" type="file" id="v3-file" data-v3-file multiple></div></section>` : ""}</div>`;
apri(html, el => {
el.addEventListener("change", async e => {
if (e.target.matches("[data-v3-file]")) { const lista = e.target.files ? Array.from(e.target.files) : []; e.target.value = ""; if (lista.length && window.Visore3DUI) Visore3DUI.apriFile(lista); return; }
if (e.target.name === "chi") { impostaChi(e.target.value); toast(`Ora sei ${nome(e.target.value)}.`); render(); }
if (e.target.matches("[data-f=luoghi]")) { Luoghi.abilita(e.target.checked); toast(e.target.checked ? "I nomi dei posti sono attivi." : "I nomi dei posti sono spenti."); }
if (e.target.matches("[data-f=budget]")) {
const v = M.parseImporto(e.target.value); if (v == null || v <= 0) { toast("Budget non valido.", true); return; }
if (v !== budget()) { const prima = budget(); await D.impostaK("budget", v, chi() || M.IDS[0], `Budget giornaliero ${M.fmtEUR(prima)} → ${M.fmtEUR(v)}`); toast("Budget aggiornato."); }
}
if (e.target.matches("[data-f=tour]")) {
const raw = e.target.value.trim(), v = raw === "" ? 0 : M.parseImporto(raw); if (v == null || v < 0) { toast("Prezzo del tour non valido.", true); return; }
if (v !== tourTot()) { const prima = tourTot(); await D.impostaK("tour", v, chi() || M.IDS[0], `Prezzo del tour ${prima ? M.fmtEUR(prima) : "non indicato"} → ${v ? M.fmtEUR(v) : "non indicato"}`); toast(v ? "Prezzo del tour aggiornato." : "Prezzo del tour tolto."); }
}
if (e.target.matches("[data-f=cambio]")) {
const v = M.parseTasso(e.target.value); if (v == null) { toast("Cambio non valido.", true); return; }
if (v !== cambio()) { const prima = cambio(); await D.impostaK("cambio", v, chi() || M.IDS[0], `Cambio predefinito ${M.fmtTasso(prima)} → ${M.fmtTasso(v)}`); toast("Cambio aggiornato."); }
}
if (e.target.id === "imp-file" && e.target.files[0]) {
try { const t = await e.target.files[0].text(); const r = await D.importa(JSON.parse(t)); toast(`Backup unito: ${r.nuove} nuove, ${r.aggiornate} aggiornate${r.foto ? ", " + r.foto + " foto" : ""}${r.scartate ? ", " + r.scartate + " scartate" : ""}${r.fotoMancanti ? ". Mancano " + r.fotoMancanti + " foto nel file" : ""}.`); chiudi(el); }
catch (err) { toast("Backup non valido: " + (err.message || err), true); }
e.target.value = "";
}
});
el.addEventListener("click", async e => {
const b = e.target.closest("[data-az]"); if (!b) return; const az = b.dataset.az, data = M.giornoChiave(Date.now(), tz());
try {
if (az === "registro") paginaRegistro();
else if (az === "csv") { const r = await condividi([["spese", M.csvSpese(D.voci().filter(v => !v.purged))], ["rimborsi", M.csvRimborsi(D.voci().filter(v => !v.purged))], ["saldi", M.csvSaldi(D.voci().filter(v => !v.purged))], ["registro", M.csvLog(D.log())], ["ricordi", M.csvRicordi(D.ricordi())]].map(([n, t]) => ({ nome: `capodanno-in-india-${n}-${data}.csv`, testo: "\ufeff" + t, tipo: "text/csv" }))); if (r !== "annullato") toast("Esportazione pronta."); }
else if (az === "backup") { const r = await condividi([{ nome: `capodanno-in-india-backup-${chi() || "x"}-${data}.json`, testo: JSON.stringify(await D.esporta()), tipo: "application/json" }]); if (r !== "annullato") toast("Backup pronto."); }
else if (az === "demo-via") { const n = await D.rimuoviDemo(); toast(`Rimossi ${n} dati d’esempio.`); chiudi(el); }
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

/* ricordi d'esempio per vedere come appaiono pin, colori e foto: coordinate APPROSSIMATIVE di luoghi dell'itinerario, solo per provare. Non vanno online e si tolgono con "Rimuovi i dati d'esempio". */
async function inserisciRicordiDemo() {
const T = "tommaso", G = "giuditta", Dv = "davide", dt = (g, m, h, mi) => Date.UTC(m === 1 ? 2027 : 2026, m - 1, g, h, mi) - 330 * 60000;
const L = [
["r1", "Chandni Chowk all’alba", "Profumo di dolci fritti e fili elettrici ovunque.", T, 26, 12, 8, 30, 28.6562, 77.2310],
["r2", "Jama Masjid", "Salita al minareto: tutta Delhi sotto di noi.", G, 27, 12, 10, 15, 28.6507, 77.2334],
["r3", "India Gate al tramonto", "", Dv, 27, 12, 17, 40, 28.6129, 77.2295],
["r4", "Il forte dorato", "La città vive ancora dentro le mura.", T, 28, 12, 11, 0, 26.9124, 70.9126],
["r5", "Notte tra le dune", "Cena sotto le stelle e canti accanto al fuoco.", G, 29, 12, 21, 30, 26.8240, 70.5240],
["r6", "Havelis di Jaisalmer", "", Dv, 30, 12, 15, 20, 26.9166, 70.9126],
["r7", "Capodanno sotto la fortezza", "Mezzanotte con i tamburi, tutta la città blu accesa.", T, 31, 12, 23, 50, 26.2976, 73.0187],
["r8", "Torre dell’orologio", "Spezie, sari e un chai da ricordare.", G, 1, 1, 10, 20, 26.2958, 73.0192],
["r9", "Jaswant Thada", "", Dv, 1, 1, 15, 5, 26.3003, 73.0245],
["r10", "Tempio di Ranakpur", "Colonne scolpite una a una, nessuna uguale.", T, 2, 1, 11, 30, 25.1186, 73.4709],
["r11", "Lago Pichola", "Barca al tramonto.", G, 2, 1, 18, 0, 24.5700, 73.6800],
["r12", "Hawa Mahal", "La facciata rosa dalla terrazza di fronte.", Dv, 3, 1, 9, 40, 26.9239, 75.8267],
["r13", "Salita ad Amber", "", T, 4, 1, 10, 10, 26.9855, 75.8513],
["r14", "City Palace", "Il cortile dei pavoni.", G, 4, 1, 15, 30, 26.9255, 75.8236],
["r15", "Jantar Mantar", "Le meridiane giganti funzionano davvero.", Dv, 4, 1, 16, 20, 26.9248, 75.8246],
["r16", "Sosta a Pushkar", "Fuori dall’itinerario: un lago e tanti fiori.", T, 3, 1, 16, 0, 26.4899, 74.5511],
["r17", "Il Taj Mahal", "All’alba, senza folla.", G, 5, 1, 17, 15, 27.1751, 78.0421],
["r18", "Aarti al Dashashwamedh Ghat", "Fuoco, campane e una barca ogni metro.", Dv, 7, 1, 18, 40, 25.3070, 83.0104],
["r19", "Alba dalla barca", "", T, 8, 1, 6, 50, 25.2882, 83.0066],
["r20", "Sarnath", "Il parco dove tutto è silenzio.", G, 9, 1, 9, 30, 25.3813, 83.0242],
["r21", "Partenza da Malpensa", "Si parte!", Dv, 25, 12, 18, 0, 45.63, 8.72],
["r22", "Appunti sul volo", "Cose da fare appena atterriamo.", T, 25, 12, 22, 0, null, null],
];
const esiste = new Set(D.voci().map(v => v.id)); let n = 0;
for (const [k, titolo, testo, autore, g, m, h, mi, la, lo] of L) {
const id = "demo-" + k; if (esiste.has(id)) continue;
const r = M.buildMemory({ id, title: titolo, text: testo, when: dt(g, m, h, mi), tzMin: 330, pos: la == null ? null : { lat: la, lon: lo, acc: 12, age: 3000 } });
await D.salva(r, "crea", autore, `Nuovo ricordo «${titolo}»`, [], { demo: true }); n++;
}
return n;
}

/* cambio di contenuto con una dissolvenza: il vecchio esce in fretta, il nuovo entra dal basso. Con «riduci movimento» il cambio e' immediato. */
const trTok = new WeakMap();
function transizione(box, fn) {
if (!box || riduciMov()) { fn(); return; }
const tok = (trTok.get(box) || 0) + 1; trTok.set(box, tok);
box.classList.remove("tr-in"); box.classList.add("tr-out");
setTimeout(() => {
if (trTok.get(box) !== tok) return;                      // nel frattempo e' partito un altro cambio: vale l'ultimo
box.classList.remove("tr-out");
if (!box.isConnected) return;                             // la pagina e' stata ridisegnata: il contenuto nuovo c'e' gia'
fn(); void box.offsetWidth; box.classList.add("tr-in"); setTimeout(() => { if (trTok.get(box) === tok) box.classList.remove("tr-in"); }, 450);
}, 140);
}
function anima(el) { if (!el || riduciMov()) return; el.classList.remove("tr-in"); void el.offsetWidth; el.classList.add("tr-in"); setTimeout(() => el.classList.remove("tr-in"), 450); }
/* ===== Note informative: un'icona piccola e tonda; al tocco il testo si apre in una finestra (si chiude con la X, toccando fuori o con Esc) ===== */
const infoBtn = (titolo, par) => `<button type="button" class="info-b" data-info="${esc(JSON.stringify({ t: titolo, p: par }))}" aria-label="${esc("Informazioni: " + titolo)}" aria-haspopup="dialog"><span aria-hidden="true">i</span></button>`;
let modaleEl = null, modaleFuoco = null;
function tastiInfo(e) {
if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); chiudiInfo(); }
else if (e.key === "Tab" && modaleEl) { e.preventDefault(); const b = modaleEl.querySelector("button"); if (b) b.focus(); }
}
function chiudiInfo(subito) {
const el = modaleEl; if (!el) return; modaleEl = null;
document.removeEventListener("keydown", tastiInfo, true); document.body.classList.remove("blocca-m");
const f = modaleFuoco; modaleFuoco = null; if (f && f.isConnected) { try { f.focus({ preventScroll: true }); } catch {} }
if (subito || riduciMov()) { el.remove(); return; }
el.classList.add("esce"); setTimeout(() => el.remove(), 200);
}
function apriInfo(d, da) {
if (modaleEl) chiudiInfo(true);
const par = (Array.isArray(d.p) ? d.p : [d.p]).filter(Boolean).map(x => Array.isArray(x) ? `<p><b>${esc(x[0])}</b>${esc(x[1])}</p>` : `<p>${esc(x)}</p>`).join("");
const el = document.createElement("div"); el.className = "modale"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "modale-t");
el.innerHTML = `<div class="modale-c"><div class="modale-h"><h2 id="modale-t">${esc(d.t)}</h2><button type="button" class="cerchio" data-az-info="chiudi" aria-label="Chiudi">${ic("chiudi")}</button></div><div class="modale-b">${par}</div></div>`;
el.addEventListener("click", e => { if (e.target === el || e.target.closest("[data-az-info=chiudi]")) chiudiInfo(); });
modaleFuoco = da || document.activeElement; document.body.appendChild(el); document.body.classList.add("blocca-m"); modaleEl = el;
document.addEventListener("keydown", tastiInfo, true); const b = el.querySelector("button"); if (b) b.focus({ preventScroll: true });
}
document.addEventListener("click", e => { const b = e.target.closest(".info-b"); if (!b) return; e.preventDefault(); let d = null; try { d = JSON.parse(b.dataset.info); } catch {} if (d && d.t) apriInfo(d, b); });
window.UIKit = { CATEGORIE, budget, tourTot, cambio, titoloVoce, catLabel, infoBtn, info: apriInfo, transizione, anima, luogoTxt, luogoSpan, conta, PAL, colDi, stileCol, gps: GPS, apriFotoGrande, caricaMiniature, cronologiaHtml, posHtml, quandoTxt, $, $$, esc, ic, apri, chiudi, chiudiTutte, topBar, toast, posizione, chi, datoRiga, sleep, tz, bloccoQuando, statoPos, gestisciPos, clickComune };
document.addEventListener("sezione", e => { if (e.detail === "spese" && ULT.spese !== undefined) conta($(".hero .num>:first-child", root), 0, ULT.spese, M.fmtEUR, 900, "spese-ent"); });
window.SpeseUI = { mount, _s: { S, render, paginaSpesa, apriDettaglio, inserisciDemo, chi, CATEGORIE } };
})();
