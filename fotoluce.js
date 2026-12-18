/* fotoluce.js · sezione «Foto» dentro «Utile»: luce (ora blu, luce dorata, alba, tramonto), Luna e cielo buio per ogni giorno del viaggio.
   Tutto calcolato sul telefono con astro.js, senza rete e senza dati personali. Citta' e giorni sono quelli del programma (oggi.js): al mattino la citta' dove ci si sveglia, alla sera quella dove si e' al tramonto.
   Convenzioni (sono una guida, la luce non ha confini netti): ora blu = sole tra 4 e 8 gradi sotto l'orizzonte; luce dorata = sole tra 4 gradi sotto e 6 gradi sopra l'orizzonte; buio = sole a 18 gradi sotto (crepuscolo astronomico).
   Luna: algoritmo semplificato, errore di pochi minuti sugli orari. La Via Lattea non c'e': a dicembre-gennaio il suo centro e' nel cielo di giorno. */
(function (root) {
"use strict";
const A = root.Astro || (typeof require !== "undefined" ? require("./astro.js") : null);
const X = root.FotoAttrezzatura || (typeof require !== "undefined" ? require("./fotoattrezzatura.js") : null);
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const GG = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fm = m => m === null || m === undefined ? "" : A.fmt(m) + (m >= 1440 ? " (giorno dopo)" : "");
const fmR = (r) => r && r[0] !== null && r[1] !== null ? A.fmt(r[0]) + "–" + A.fmt(r[1]) : "";
const dataIt = d => { const [y, m, g] = d.split("-").map(Number), w = GG[new Date(Date.UTC(y, m - 1, g)).getUTCDay()]; return w + " " + String(g).padStart(2, "0") + "/" + String(m).padStart(2, "0"); };
const pct = x => Math.round(x * 100) + "%";

/* tutto cio' che serve per un giorno del viaggio, o null (giorno di solo volo o fuori dal viaggio) */
function giorno(d) {
  const r = O.perData(d); if (!r || (!r.mattina && !r.sera)) return null;
  const pos = c => c ? O.CITTA[c] : null, m = pos(r.mattina), s = pos(r.sera), l = s || m;
  const out = { data: d, titolo: dataIt(d), mattina: null, sera: null, luna: null, stelle: null, cittaMattina: r.mattina, cittaSera: r.sera };
  if (m) { const x = A.luce(m[0], m[1], d, O.TZ); if (x) out.mattina = { alba: x.alba, blu: x.bluMattina, oro: x.oroMattina }; }
  if (s) { const x = A.luce(s[0], s[1], d, O.TZ); if (x) out.sera = { tramonto: x.tramonto, oro: x.oroSera, blu: x.bluSera, buio: x.notteInizio }; }
  if (l) {
    out.luna = A.luna(l[0], l[1], d, O.TZ); out.cittaCielo = s ? r.sera : r.mattina;
    if (s) out.stelle = A.stelle(l[0], l[1], d, O.TZ);          // il cielo di notte solo se la sera e' in una citta' (non in volo)
  }
  return out;
}
const TUTTI = () => O.GIORNI.map(g => giorno(g.d)).filter(Boolean);
/* la Luna in due righe: «Luna piena · 99% illuminata» e «sorge 17:20 · tramonta 06:40» */
function testoLuna(q) {
  if (!q) return { t: "", s: "" };
  const t = q.nome + " · " + pct(q.illum) + " illuminata";
  const p = []; if (q.sorge !== null) p.push("sorge " + A.fmt(q.sorge)); if (q.tramonta !== null) p.push("tramonta " + A.fmt(q.tramonta));
  return { t, s: p.length ? p.join(" · ") : "in questo giorno non sorge e non tramonta" };
}
function testoCielo(st, q) {
  if (!st) return { t: "", s: "" };
  const buio = "buio dalle " + A.fmt(st.buio[0]) + " alle " + fm(st.buio[1]);
  if (st.senzaLuna) return { t: "Stelle: senza Luna dalle " + A.fmt(st.senzaLuna[0]) + " alle " + fm(st.senzaLuna[1]), s: buio };
  return { t: "Stelle: la Luna c'è quasi tutta la notte", s: buio + (q ? ". Luce lunare forte: poche stelle, ma buona per i paesaggi di notte." : "") };
}
/* le date piu' scure e piu' luminose del viaggio (per la Luna al Taj o per le stelle) */
function riepilogo() {
  const g = TUTTI().filter(x => x.luna); if (!g.length) return null;
  const piena = g.reduce((a, b) => b.luna.illum > a.luna.illum ? b : a), nuova = g.reduce((a, b) => b.luna.illum < a.luna.illum ? b : a);
  return { piena: { data: piena.data, titolo: piena.titolo, illum: piena.luna.illum }, nuova: { data: nuova.data, titolo: nuova.titolo, illum: nuova.luna.illum } };
}

/* ---------- v91 · consigli in base all'attrezzatura di Tommaso (fotoattrezzatura.js) ----------
   Sono suggerimenti di partenza, mai obblighi. Ogni consiglio ha un titolo e una riga con i numeri calcolati. */
const ACQUA = { Udaipur: "il Lago Pichola", Varanasi: "il Gange" };
function consigli(g) {
  if (!g || !X) return [];
  const out = [], a = X.ATTREZZATURA, t26 = X.posaStelle(26, 2.8, a.corpo.passoMicron), l = g.luna;
  if (g.stelle && g.stelle.senzaLuna && g.stelle.senzaLuna[1] - g.stelle.senzaLuna[0] >= 60) {
    const scura = l && l.illum <= 0.25;
    out.push({ k: "stelle", i: "stella", t: (scura ? "Notte buona per le stelle" : "Stelle: finestra senza Luna") + " · " + g.cittaCielo,
      s: "26 mm sul cavalletto: posa fino a " + X.fmtPosa(t26) + ", ISO 3200-6400." + (scura ? "" : " Luna " + pct(l.illum) + " fuori finestra.") });
  }
  if (l && l.illum >= 0.85 && l.sorge !== null) {
    const e = X.lunaEsposizione(100);
    out.push({ k: "luna", i: "luna", t: "Luna quasi piena", s: "70-180 a 180 mm: f/11, " + X.fmtPosa(e.tempoS) + ", ISO 100." });
  }
  const blu = (g.mattina && g.mattina.blu) || (g.sera && g.sera.blu);
  if (blu && blu[0] !== null) out.push({ k: "blu", i: "camera", t: "Ora blu", s: "26 mm sul cavalletto, con autoscatto." });
  if ((g.sera && g.sera.oro && g.sera.oro[0] !== null) || (g.mattina && g.mattina.oro && g.mattina.oro[0] !== null)) out.push({ k: "oro", i: "sole", t: "Luce dorata", s: "70-180 per i dettagli, 50 mm per la strada." });
  const c = ACQUA[g.cittaMattina] ? g.cittaMattina : ACQUA[g.cittaSera] ? g.cittaSera : null;
  if (c) out.push({ k: "nd", i: "goccia", t: "ND 2000: " + ACQUA[c], s: "1/100 s diventa " + X.fmtPosa(X.conND(1 / 100, 2000)) + ": acqua liscia, serve il cavalletto." });
  return out;
}
const API = { consigli, giorno, TUTTI, testoLuna, testoCielo, riepilogo, dataIt };


/* ---------- schermata: dashboard ----------
   In alto: un selettore di giorno (ieri/oggi/domani e i 16 giorni) e i widget del giorno scelto: luce (alba, ora d'oro, tramonto, ora blu su una barra), Luna (fase, % e orari),
   cielo (finestra buia), consigli corti con l'attrezzatura. In fondo, le tue pose (stelle e ND). Pochi testi, numeri in grande. */
const MESE = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const breve = d => { const [, m, g] = d.split("-").map(Number); return g + " " + MESE[m - 1]; };
/* barra del giorno 04:00 -> 24:00: segmenti per notte, ora blu, luce dorata, giorno; il segno e' l'alba/tramonto */
function barraLuce(g) {
  const P = 4 * 60, F = 24 * 60, pc = m => Math.max(0, Math.min(100, (m - P) / (F - P) * 100));
  const seg = (a, b, k) => a === null || b === null || b <= a ? "" : `<i class="fl-s ${k}" style="left:${pc(a).toFixed(1)}%;width:${(pc(b) - pc(a)).toFixed(1)}%"></i>`;
  const m = g.mattina, s = g.sera; let h = "";
  if (m) { h += seg(m.blu[0], m.blu[1], "b") + seg(m.oro[0], m.oro[1], "o") + seg(m.oro[1], s ? s.oro[0] : F, "d"); }
  if (s) { h += seg(s.oro[0], s.oro[1], "o") + seg(s.blu[0], s.blu[1], "b"); }
  const ore = [6, 9, 12, 15, 18, 21].map(o => `<span style="left:${pc(o * 60).toFixed(1)}%">${o}</span>`).join("");
  return `<div class="fl-bar" role="img" aria-label="Luce del giorno">${h}</div><div class="fl-ore" aria-hidden="true">${ore}</div>`;
}
const cel = (ic, v, e) => `<div class="fl-c"><span class="fl-i">${ic}</span><b>${esc(v)}</b><small>${esc(e)}</small></div>`;
function widgetLuce(g, I) {
  const m = g.mattina, s = g.sera;
  const celle = [];
  if (m) celle.push(cel(I("sole"), A.fmt(m.alba), "alba · " + g.cittaMattina));
  if (m) celle.push(cel(I("camera"), fmR(m.oro), "luce dorata"));
  if (s) celle.push(cel(I("camera"), fmR(s.oro), "luce dorata"));
  if (s) celle.push(cel(I("sole"), A.fmt(s.tramonto), "tramonto · " + g.cittaSera));
  return `<section class="fl-w"><h3>Luce</h3>${barraLuce(g)}<div class="fl-g">${celle.join("")}</div>
    <p class="fl-leg"><i class="b"></i>blu <i class="o"></i>dorata ${m && m.blu ? "<span>ora blu " + fmR(m.blu) + (s ? " e " + fmR(s.blu) : "") + "</span>" : ""}</p></section>`;
}
function widgetLuna(g, I) {
  const l = g.luna; if (!l) return "";
  const T = testoLuna(l), ill = Math.round(l.illum * 100);
  const disco = `<span class="fl-lu" style="--p:${ill}"><i></i></span>`;
  return `<section class="fl-w fl-w2">${disco}<div><h3>Luna</h3><b class="fl-n">${ill}%</b><small>${esc(l.nome)}</small><small>${esc(T.s)}</small></div></section>`;
}
function widgetCielo(g, I) {
  const C = g.stelle; if (!C) return "";
  const q = C.senzaLuna;
  const [da, aa] = q || C.buio, tit = q ? "senza Luna" : "con Luna";
  return `<section class="fl-w fl-w2"><span class="fl-ic">${I("stella")}</span><div><h3>Stelle</h3><b class="fl-n">${esc(A.fmt(da) + "–" + A.fmt(aa))}</b><small>${esc(tit)} · ${esc(g.cittaCielo)}</small></div></section>`;
}
function widgetConsigli(g, I) {
  const c = consigli(g); if (!c.length) return "";
  return `<section class="fl-w"><h3>Cosa fare</h3><ul class="fl-k">${c.map(x => `<li><span class="fl-ic">${I(x.i)}</span><div><b>${esc(x.t)}</b><small>${esc(x.s)}</small></div></li>`).join("")}</ul></section>`;
}
function widgetPose(I) {
  if (!X) return "";
  const a = X.ATTREZZATURA, st = X.stelleTabella();
  const nd = [[2, 1 / 125], [64, 1 / 125], [1000, 1 / 125], [2000, 1 / 60]];
  return `<section class="fl-w"><h3>Le tue pose</h3>
    <div class="fl-t"><b>Stelle · ${esc(a.corpo.nome)}</b>${st.map(o => `<span><em>${esc(o.nome.split(" f/")[0])}</em><b>${esc(X.fmtPosa(o.npf))}</b></span>`).join("")}</div>
    <div class="fl-t"><b>ND · da 1/125 s</b>${nd.slice(0, 3).map(([f, t]) => `<span><em>ND ${f}</em><b>${esc(X.fmtPosa(X.conND(t, f)))}</b></span>`).join("")}</div>
    <p class="fl-leg"><span>${a.obiettivi.map(o => esc(o.nome)).join(" · ")} · cavalletto</span></p></section>`;
}
function giorniScelta(oggi) {
  const t = TUTTI().map(g => g.data); return { lista: t, sel: t.includes(oggi) ? oggi : (oggi < t[0] ? t[0] : t[t.length - 1]) };
}
function selettore(lista, sel) {
  return `<div class="fl-sel" role="tablist" aria-label="Giorno">${lista.map(d => `<button type="button" role="tab" data-fl="${d}" aria-selected="${d === sel}"><small>${esc(dataIt(d).split(" ")[0])}</small><b>${esc(String(+d.slice(8)))}</b></button>`).join("")}</div>`;
}
function htmlGiorno(d, I) {
  const g = giorno(d); if (!g) return "";
  return `<div class="fl-top"><h2>${esc(dataIt(d))} · ${esc(g.cittaSera || g.cittaMattina || "")}</h2></div>${widgetLuce(g, I)}<div class="fl-r">${widgetLuna(g, I)}${widgetCielo(g, I)}</div>${widgetConsigli(g, I)}`;
}
function html(ms, I, scelto) {
  I = I || (n => ""); const oggi = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), { lista, sel } = giorniScelta(oggi), d = lista.includes(scelto) ? scelto : sel;
  return `${selettore(lista, d)}<div data-fl-corpo>${htmlGiorno(d, I)}</div>${widgetPose(I)}`;
}
API.html = html; API.htmlGiorno = htmlGiorno; API.selettore = selettore; API.giorniScelta = giorniScelta;
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoLuce = API;
})(typeof window !== "undefined" ? window : globalThis);
