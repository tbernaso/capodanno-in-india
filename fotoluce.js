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
const fm = m => m === null || m === undefined ? "" : A.fmt(m);   // v99: niente «(giorno dopo)»: un intervallo come 18:45–05:24 passa da solo la mezzanotte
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
const IPHONE = {
  stelle: "Modalità Notte con l'iPhone fermo su un appoggio. Lontano dalle luci e col cielo sereno.",
  luna: "Viene piccola e sovraesposta: tocca la Luna e abbassa la luminosità. Meglio con un po' di paesaggio.",
  blu: "Cielo blu e luci accese: appoggia l'iPhone e lascia fare alla Modalità Notte.",
  oro: "Luce calda e morbida: tocca il soggetto e abbassa un po' l'esposizione per non bruciare il cielo.",
  nd: "Scatta una Live Photo con l'iPhone fermo, poi in Foto scegli l'effetto Lunga esposizione."
};
function consigli(g, generica) {
  if (!g || !X) return [];
  const out = [], a = X.ATTREZZATURA, t26 = X.posaStelle(26, 2.8, a.corpo.passoMicron), l = g.luna, m = g.mattina, s = g.sera;
  const unisci = (...v) => v.filter(Boolean).join(" · ");
  if (g.stelle && g.stelle.senzaLuna && g.stelle.senzaLuna[1] - g.stelle.senzaLuna[0] >= 60) {
    const scura = l && l.illum <= 0.25, [da, aa] = g.stelle.senzaLuna;
    out.push({ k: "stelle", i: "stella", o: A.fmt(da) + "–" + fm(aa), t: (scura ? "Notte buona per le stelle" : "Stelle: finestra senza Luna") + " · " + g.cittaCielo,
      s: "26 mm sul cavalletto: posa fino a " + X.fmtPosa(t26) + ", ISO 3200-6400." + (scura ? "" : " Luna " + pct(l.illum) + " fuori finestra.") });
  }
  if (l && l.illum >= 0.85 && l.sorge !== null) {
    const e = X.lunaEsposizione(100);
    out.push({ k: "luna", i: "luna", o: "dalle " + A.fmt(l.sorge + 120), t: "Luna quasi piena", s: "70-180 a 180 mm: f/11, " + X.fmtPosa(e.tempoS) + ", ISO 100. Aspetta che salga." });
  }
  const blu = unisci(m && fmR(m.blu), s && fmR(s.blu));
  if (blu) out.push({ k: "blu", i: "camera", o: blu, t: "Ora blu", s: "26 mm sul cavalletto, con autoscatto." });
  const oro = unisci(m && fmR(m.oro), s && fmR(s.oro));
  if (oro) out.push({ k: "oro", i: "sole", o: oro, t: "Luce dorata", s: "70-180 per i dettagli, 50 mm per la strada." });
  const c = ACQUA[g.cittaMattina] ? g.cittaMattina : ACQUA[g.cittaSera] ? g.cittaSera : null;
  if (c) {
    const da = m && m.oro ? m.oro[1] : null, aa = s && s.oro ? s.oro[0] : null;
    out.push({ k: "nd", i: "goccia", o: da !== null && aa !== null ? A.fmt(da) + "–" + A.fmt(aa) : "di giorno", t: "ND 2000: " + ACQUA[c], s: "1/125 s diventa " + X.fmtPosa(X.conND(1 / 125, 2000)) + ": acqua liscia, serve il cavalletto." });
  }
  /* v102: versione generica (Giuditta, Davide, nome non scelto): stesse fasce orarie, consigli per iPhone senza numeri precisi (dipendono dal modello: Modalita' Notte e Live Photo non ci sono su tutti). Mai attrezzatura. */
  if (generica) return out.map(x => Object.assign({}, x, { s: IPHONE[x.k] || "", t: x.k === "nd" ? x.t.replace(/^ND 2000: /, "Acqua liscia: ") : x.t }));
  return out;
}
const API = { quando, lunaNotte, discoLuna, consigli, giorno, TUTTI, testoLuna, testoCielo, riepilogo, dataIt };

/* ---------- schermata: dashboard ---------- */
const MESE = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
function barraLuce(g) {
  const P = 4 * 60, F = 24 * 60, pc = x => Math.max(0, Math.min(100, (x - P) / (F - P) * 100));
  const seg = (a, b, k) => a === null || b === null || b <= a ? "" : `<i class="fl-s ${k}" style="left:${pc(a).toFixed(1)}%;width:${(pc(b) - pc(a)).toFixed(1)}%"></i>`;
  const m = g.mattina, s = g.sera; let h = "";
  if (m) h += seg(m.blu[0], m.blu[1], "b") + seg(m.oro[0], m.oro[1], "o") + seg(m.oro[1], s ? s.oro[0] : F, "d");
  if (s) h += seg(s.oro[0], s.oro[1], "o") + seg(s.blu[0], s.blu[1], "b");
  const ore = [6, 9, 12, 15, 18, 21].map(o => `<span style="left:${pc(o * 60).toFixed(1)}%">${o}</span>`).join("");
  return `<div class="fl-bar" role="img" aria-label="Luce del giorno">${h}</div><div class="fl-ore" aria-hidden="true">${ore}</div>`;
}
const cel = (v, e) => `<div class="fl-c"><b>${esc(v)}</b><small>${esc(e)}</small></div>`;
function widgetLuce(g) {
  const m = g.mattina, s = g.sera, celle = [];
  if (m) celle.push(cel(A.fmt(m.alba), "alba · " + g.cittaMattina));
  if (m) celle.push(cel(fmR(m.oro), "dorata · mattina"));
  if (s) celle.push(cel(fmR(s.oro), "dorata · sera"));
  if (s) celle.push(cel(A.fmt(s.tramonto), "tramonto · " + g.cittaSera));
  const blu = [m && fmR(m.blu), s && fmR(s.blu)].filter(Boolean).join(" e ");
  return `<section class="fl-w"><h3>Luce</h3>${barraLuce(g)}<div class="fl-g">${celle.join("")}</div>
    <p class="fl-leg"><i class="b"></i>blu <i class="o"></i>dorata <i class="d"></i>giorno${blu ? "<span>ora blu " + esc(blu) + "</span>" : ""}</p></section>`;
}
/* disco della Luna (emisfero nord): crescente = parte chiara a destra, calante = a sinistra; il bordo tra chiaro e scuro e' una curva (terminatore) */
function discoLuna(l) {
  const r = 22, c = 24, k = Math.max(0, Math.min(1, l.illum)), rx = (r * Math.abs(1 - 2 * k)).toFixed(2);
  if (k < 0.01) return `<svg viewBox="0 0 48 48" role="img" aria-label="${esc(l.nome)}"><circle cx="${c}" cy="${c}" r="${r}" fill="#2A2C2F"/></svg>`;
  if (k > 0.99) return `<svg viewBox="0 0 48 48" role="img" aria-label="${esc(l.nome)}"><circle cx="${c}" cy="${c}" r="${r}" fill="#F3F0E8"/></svg>`;
  const sweep = k > 0.5 ? 1 : 0, d = `M${c} ${c - r} A${r} ${r} 0 0 1 ${c} ${c + r} A${rx} ${r} 0 0 ${sweep} ${c} ${c - r}Z`;
  return `<svg viewBox="0 0 48 48" role="img" aria-label="${esc(l.nome)}"><circle cx="${c}" cy="${c}" r="${r}" fill="#2A2C2F"/><path d="${d}" fill="#F3F0E8"${l.crescente ? "" : ` transform="translate(48 0) scale(-1 1)"`}/></svg>`;
}
/* la Luna come serve a chi fotografa di notte: quando sorge o tramonta DENTRO la notte (stessa logica della finestra «senza Luna» delle Stelle). Il sorgere del giorno di calendario puo' cadere in un'altra notte e sembrava contraddire le Stelle. */
function quando(m) { const h = ((Math.round(m) % 1440) + 1440) % 1440 / 60; return h < 6 ? "dopo mezzanotte" : h < 22 ? "stasera" : "di notte"; }
function lunaNotte(g) {
  const C = g.stelle, q = C && C.senzaLuna; if (!C) return null;
  if (!q) return "In cielo quasi tutta la notte";
  const tardi = q[0] > C.buio[0] + 15, presto = q[1] < C.buio[1] - 15;
  if (tardi && presto) return "Tramonta alle " + A.fmt(q[0]) + " e risorge alle " + A.fmt(q[1]);
  if (presto) return "Sorge alle " + A.fmt(q[1]) + " (" + quando(q[1]) + ")";
  if (tardi) return "Tramonta alle " + A.fmt(q[0]) + " (" + quando(q[0]) + ")";
  return "Sotto l'orizzonte tutta la notte";
}
function widgetLuna(g) {
  const l = g.luna; if (!l) return "";
  const T = testoLuna(l), ill = Math.round(l.illum * 100);
  return `<section class="fl-w fl-w2"><span class="fl-lu">${discoLuna(l)}</span><div><h3>Luna</h3><b class="fl-n">${ill}%</b><small>${esc(l.nome)}</small><small>${esc(lunaNotte(g) || T.s)}</small></div></section>`;
}
function widgetCielo(g, I) {
  const C = g.stelle; if (!C) return "";
  const q = C.senzaLuna, [da, aa] = q || C.buio, buio = A.fmt(C.buio[0]) + "–" + fm(C.buio[1]);
  const tutta = q && Math.abs(q[0] - C.buio[0]) <= 15 && Math.abs(q[1] - C.buio[1]) <= 15;   // la finestra coincide con tutto il buio
  const perche = tutta ? "Tutto il buio, " + buio + ", è senza Luna." : q ? "Buio " + buio + ". Fuori fascia c'è la Luna." : "Buio " + buio + ". La Luna c'è quasi sempre.";
  return `<section class="fl-w fl-w2"><span class="fl-ic">${I("stella")}</span><div><h3>Stelle</h3><b class="fl-n">${esc(A.fmt(da) + "–" + fm(aa))}</b><small>${esc((q ? "senza Luna" : "con Luna") + " · " + g.cittaCielo)}</small><small>${esc(perche)}</small></div></section>`;
}
function widgetConsigli(g, I, generica) {
  const c = consigli(g, generica); if (!c.length) return "";
  return `<section class="fl-w"><h3>Cosa fare</h3><ul class="fl-k">${c.map(x => `<li><span class="fl-ic">${I(x.i)}</span><div><b>${esc(x.t)}</b><em class="fl-o">${esc(x.o || "")}</em>${x.s ? `<small>${esc(x.s)}</small>` : ""}</div></li>`).join("")}</ul></section>`;
}
function widgetPose() {
  if (!X) return "";
  const a = X.ATTREZZATURA, st = X.stelleTabella(), nd = [[2, 1 / 125], [64, 1 / 125], [1000, 1 / 125], [2000, 1 / 125]];
  return `<section class="fl-w"><h3>Le tue pose</h3>
    <div class="fl-t"><b>Stelle · ${esc(a.corpo.nome)}</b>${st.map(o => `<span><em>${esc(o.nome.split(" f/")[0])}</em><b>${esc(X.fmtPosa(o.npf))}</b></span>`).join("")}</div>
    <div class="fl-t"><b>ND · da 1/125 s</b>${nd.map(([fa, t]) => `<span><em>ND ${fa}</em><b>${esc(X.fmtPosa(X.conND(t, fa)))}</b></span>`).join("")}</div>
    <p class="fl-leg"><span>${a.obiettivi.map(o => esc(o.nome)).join(" · ")} · cavalletto</span></p></section>`;
}
function giorniScelta(oggi) { const t = TUTTI().map(g => g.data); return { lista: t, sel: t.includes(oggi) ? oggi : (oggi < t[0] ? t[0] : t[t.length - 1]) }; }
function selettore(lista, sel) {
  return `<div class="fl-sel" role="tablist" aria-label="Giorno">${lista.map(d => `<button type="button" role="tab" data-fl="${d}" aria-selected="${d === sel}"><small>${esc(dataIt(d).split(" ")[0])}</small><b>${esc(String(+d.slice(8)))}</b></button>`).join("")}</div>`;
}
function htmlGiorno(d, I, generica) {
  const g = giorno(d); if (!g) return "";
  return `<div class="fl-top"><h2>${esc(dataIt(d))} · ${esc(g.cittaSera || g.cittaMattina || "")}</h2></div>${widgetLuce(g)}<div class="fl-r">${widgetLuna(g)}${widgetCielo(g, I)}</div>${widgetConsigli(g, I, generica)}`;
}
function html(ms, I, scelto, versione) {
  I = I || (n => ""); const oggi = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), { lista, sel } = giorniScelta(oggi), d = lista.includes(scelto) ? scelto : sel;
  const generica = versione === "generica";   // v101: Giuditta e Davide (e chi non ha scelto un nome): niente attrezzatura, solo luce, Luna e cielo
  return `${selettore(lista, d)}<div data-fl-corpo>${htmlGiorno(d, I, generica)}</div>${generica ? "" : widgetPose(I)}`;
}
API.html = html; API.htmlGiorno = htmlGiorno; API.selettore = selettore; API.giorniScelta = giorniScelta;
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoLuce = API;
})(typeof window !== "undefined" ? window : globalThis);
