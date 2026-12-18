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
  stelle: "Modalità Notte (dall'iPhone 11) con l'iPhone fermo su un appoggio. Cielo sereno, lontano dalle luci.",
  luna: "Viene piccola e sovraesposta: tocca la Luna e abbassa la luminosità. Meglio con un po' di paesaggio.",
  blu: "Cielo blu e luci accese: appoggia l'iPhone; se compare la luna gialla, lascia fare alla Modalità Notte.",
  oro: "Luce calda e morbida: tocca il soggetto e abbassa un po' l'esposizione per non bruciare il cielo.",
  nd: "Scatta una Live Photo con l'iPhone fermo, poi in Foto scegli l'effetto Lunga esposizione."
};
/* v117: stessi consigli per Android generico (Davide). Le funzioni cambiano nome da marca a marca (Notte, Visione notturna, Pro, Lunga esposizione): si dice «se c'e'» e non si promette nulla di preciso. */
const ANDROID = {
  stelle: "Modalità Notte (o Visione notturna) con il telefono fermo su un appoggio. Cielo sereno, lontano dalle luci.",
  luna: IPHONE.luna,
  blu: "Cielo blu e luci accese: appoggia il telefono e prova la modalità Notte, se c'è.",
  oro: IPHONE.oro,
  nd: "Se la fotocamera ha «Lunga esposizione» o «Pro», usala col telefono fermo su un appoggio."
};
const senzaAttrezzatura = v => v === true || v === "generica" || v === "android";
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
  if (senzaAttrezzatura(generica)) return out.map(x => Object.assign({}, x, { s: (generica === "android" ? ANDROID : IPHONE)[x.k] || "", t: x.k === "nd" ? x.t.replace(/^ND 2000: /, "Acqua liscia: ") : x.t }));
  return out;
}
const API = { quando, lunaNotte, discoLuna, consigli, giorno, TUTTI, testoLuna, testoCielo, riepilogo, dataIt };

/* ---------- schermata: dashboard ---------- */
const MESE = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
function barraLuce(g, segno) {
  const P = 4 * 60, F = 24 * 60, pc = x => Math.max(0, Math.min(100, (x - P) / (F - P) * 100));
  const seg = (a, b, k) => a === null || b === null || b <= a ? "" : `<i class="fl-s ${k}" style="left:${pc(a).toFixed(1)}%;width:${(pc(b) - pc(a)).toFixed(1)}%"></i>`;
  const m = g.mattina, s = g.sera; let h = "";
  if (m) h += seg(m.blu[0], m.blu[1], "b") + seg(m.oro[0], m.oro[1], "o") + seg(m.oro[1], s ? s.oro[0] : F, "d");
  if (s) h += seg(s.oro[0], s.oro[1], "o") + seg(s.blu[0], s.blu[1], "b");
  const ore = [6, 9, 12, 15, 18, 21].map(o => `<span style="left:${pc(o * 60).toFixed(1)}%">${o}</span>`).join("");
  return `<div class="fl-bar" role="img" aria-label="Luce del giorno">${h}${Number.isFinite(segno) ? `<i class="fl-segno" style="left:${segno}%"></i>` : ""}</div><div class="fl-ore" aria-hidden="true">${ore}</div>`;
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
function widgetConsigli(g, I, generica) {   // generica: false, true / "generica" (iPhone) o "android"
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
/* ---------- v110 · schermata «Il mio scatto» ---------- */
function giornoScelto(ms, scelto) { const oggi = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), { lista, sel } = giorniScelta(oggi); return lista.includes(scelto) ? scelto : sel; }
const selettoreModo = modo => `<div class="fl-modo" role="group" aria-label="Cosa vuoi vedere"><button type="button" data-fm="giorno" aria-pressed="${modo !== "scatto"}">Giorno</button><button type="button" data-fm="scatto" aria-pressed="${modo === "scatto"}">Il mio scatto</button></div>`;
function htmlControlliScatto(d, luogo, minuti) {
  const opz = LUOGHI().map(l => `<option value="${esc(l)}"${l === luogo ? " selected" : ""}>${esc(l)}</option>`).join("");
  const sc = scorciatoie(d, luogo).map(x => `<button type="button" data-fs-sc="${x.m}" aria-pressed="${x.m === minuti}">${esc(x.t)}</button>`).join("");
  return `<section class="fl-w fs-c"><label class="campo sel"><span>Luogo</span><select data-fs="luogo" aria-label="Luogo">${opz}</select></label>
    <div class="fs-o"><span class="fs-et">Ora in India</span><b data-fs-ora>${esc(A.fmt(minuti))}</b><input type="range" min="0" max="${1440 - PASSO}" step="${PASSO}" value="${minuti}" data-fs="ora" aria-label="Ora in India"></div>
    <div class="fs-sc" role="group" aria-label="Scorciatoie">${sc}</div></section>`;
}
function htmlRisultatoScatto(d, luogo, minuti, I) {
  const x = scatto(d, luogo, minuti), c = O.CITTA[luogo]; if (!x || !c) return `<p class="fs-nota">Nessun dato per questo momento.</p>`;
  const L = A.luce(c[0], c[1], d, O.TZ), g = L ? { mattina: { blu: L.bluMattina, oro: L.oroMattina }, sera: { oro: L.oroSera, blu: L.bluSera } } : null;
  const ic = n => I ? I(n) : "";
  return `<section class="fl-w fs-ris"><h3>${esc(luogo)} · ${esc(x.ora)}</h3><b class="fs-luce">${esc(x.luceNome)}</b>${g ? barraLuce(g, x.segno) : ""}
    <ul class="fs-l"><li><span class="fl-ic">${ic("sole")}</span><div><b>Sole</b><small>${esc(x.sole)}</small></div></li>
    <li><span class="fl-lu">${discoLuna(x.lunaDati)}</span><div><b>Luna</b><small>${esc(x.lunaFase)}</small><small>${esc(x.luna)}</small></div></li></ul></section>`;
}
/* ---------- v113 · scheda «Cosa scatto»: setup + scenario -> punto di partenza (diaframma, tempo, ISO) per il momento scelto ---------- */
const NOMI_OBI = { "26": "26 mm", "50": "50 mm", "70180": "70-180 mm" };
/* scenario di partenza: quello che meglio si adatta al momento (stelle di notte, ora blu, luce dorata, Luna alta di notte, altrimenti strada) */
function scenarioPerMomento(x) {
  if (!x) return "strada";
  if (x.luce === "notte") return x.lunaSopra && x.lunaDati && x.lunaDati.illum > 0.5 ? "luna" : "stelle";
  if (x.luce === "blu") return "blu"; if (x.luce === "dorata") return "dorata"; return "strada";
}
function opzCosa(opz, versione, x) {
  const o = Object.assign({}, opz || {}), tel = senzaAttrezzatura(versione);
  o.setup = tel ? "tel" : (o.setup === "tel" ? "tel" : "z7"); o.obiettivo = X && X.ATTREZZATURA.obiettivi.some(l => l.id === o.obiettivo) ? o.obiettivo : null;
  o.cavalletto = o.cavalletto === undefined ? true : !!o.cavalletto; o.nd = o.nd === undefined ? false : !!o.nd;
  o.scenario = X && X.SCENARI.some(s => s.id === o.scenario) ? o.scenario : scenarioPerMomento(x); return o;
}
function htmlCosaScatto(d, luogo, minuti, opz, versione) {
  if (!X) return "";
  const c = O.CITTA[luogo], mo = c ? A.momento(c[0], c[1], d, minuti, O.TZ) : null, x = scatto(d, luogo, minuti); if (!mo || !x) return "";
  const o = opzCosa(opz, versione, x), z7 = o.setup === "z7";
  const r = X.consiglio(o.scenario, { telefono: versione === "android" ? "android" : versione === "generica" ? "iphone" : undefined, setup: o.setup, obiettivo: o.obiettivo, cavalletto: o.cavalletto, nd: o.nd, sole: mo.sole, luna: mo.luna }); if (!r) return "";
  const sc = X.SCENARI.map(s => `<button type="button" data-fc-sc="${s.id}" aria-pressed="${s.id === o.scenario}">${esc(s.nome)}</button>`).join("");
  const set = senzaAttrezzatura(versione) ? "" : `<div class="fc-set" role="group" aria-label="Attrezzatura"><button type="button" data-fc-set="z7" aria-pressed="${z7}">Z7 II</button><button type="button" data-fc-set="tel" aria-pressed="${!z7}">Telefono</button></div>`;
  const obi = z7 ? `<div class="fc-obi" role="group" aria-label="Obiettivo">${[...X.ATTREZZATURA.obiettivi].sort((a, b) => a.focaleMin - b.focaleMin).map(l => `<button type="button" data-fc-obi="${l.id}" aria-pressed="${l.id === (o.obiettivo || X.CONSIGLIATO[o.scenario])}">${esc(NOMI_OBI[l.id])}</button>`).join("")}</div>
    <div class="fc-opz"><label><input type="checkbox" data-fc-cav ${o.cavalletto ? "checked" : ""}> Cavalletto</label><label><input type="checkbox" data-fc-nd ${o.nd ? "checked" : ""}> Filtro ND</label></div>` : "";
  const val = r.valori ? `<div class="fc-v"><span><small>Diaframma</small><b>${esc(r.valori.f)}</b></span><span><small>Tempo</small><b>${esc(r.valori.t)}</b></span><span><small>ISO</small><b>${esc(r.valori.iso.replace("ISO ", ""))}</b></span></div>` : "";
  const mon = r.montare.length ? `<p class="fc-m"><b>Monta:</b> ${esc(r.montare.join(" · "))}</p>` : "";
  const nd = r.nd ? `<p class="fc-m"><b>ND:</b> circa ${esc(String(r.nd.stop))} stop (×${esc(String(r.nd.fattore))})</p>` : "";
  const righe = r.righe.length ? `<ul class="fc-r">${r.righe.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const avvisi = r.avvisi.map(t => `<p class="fc-a">${esc(t)}</p>`).join("");
  return `<section class="fl-w fc"><h3>Cosa scatto</h3>${set}<div class="fc-s" role="group" aria-label="Scenario">${sc}</div>${obi}<div class="fc-ris">${avvisi}${val}${mon}${nd}${righe}</div>${z7 ? `<p class="fs-nota">${esc(X.NOTA_ESPOSIZIONE)}</p>` : ""}</section>`;
}
function htmlScatto(d, I, opz, versione) {
  opz = opz || {}; const luogo = O.CITTA[opz.luogo] ? opz.luogo : luogoDelGiorno(d), minuti = Number.isFinite(opz.ora) ? Math.min(1440 - PASSO, Math.max(0, Math.round(opz.ora / PASSO) * PASSO)) : oraAttuale(opz.ms);
  return `${htmlControlliScatto(d, luogo, minuti)}<div data-fs-ris>${htmlRisultatoScatto(d, luogo, minuti, I)}</div><div data-fc>${htmlCosaScatto(d, luogo, minuti, opz, versione)}</div><p class="fs-nota">${esc(NOTA_SCATTO)}</p>`;
}
function html(ms, I, scelto, versione, opz) {
  I = I || (n => ""); const d = giornoScelto(ms, scelto), generica = versione === "android" ? "android" : versione === "generica", scatto_ = opz && opz.modo === "scatto";   // v101: Giuditta e Davide (e chi non ha scelto un nome): niente attrezzatura
  return `${selettoreModo(scatto_ ? "scatto" : "giorno")}${selettore(giorniScelta(O.dataIst(Number.isFinite(ms) ? ms : Date.now())).lista, d)}${scatto_ ? htmlScatto(d, I, Object.assign({ ms }, opz), versione) : `<div data-fl-corpo>${htmlGiorno(d, I, generica)}</div>${generica ? "" : widgetPose(I)}`}`;
}
/* ---------- v109 · «Il mio scatto»: giorno + luogo + ora -> luce, Sole e Luna in quel momento (solo logica, la schermata viene dopo) ----------
   Scelte di Tommaso: luoghi = tutte e 8 le tappe; l'ora di partenza e' SEMPRE l'ora attuale in India (anche per i giorni diversi da oggi). Altezze geometriche, senza rifrazione. */
const LUOGHI = () => Object.keys(O.CITTA);
const PASSO = 5;
/* città in cui ci si trova al tramonto di quel giorno (se in volo o in treno: dove ci si sveglia); altrimenti Delhi */
function luogoDelGiorno(d) { const r = O.perData(d); return (r && (r.sera || r.mattina)) || "Delhi"; }
/* ora attuale in India in minuti dalla mezzanotte, a passi di 5 (0-1435) */
function oraAttuale(ms) { const t = Number.isFinite(ms) ? ms : Date.now(), m = Math.floor((((t + O.TZ * 60000) % 86400000) + 86400000) % 86400000 / 60000); return Math.min(1435, Math.floor(m / PASSO) * PASSO); }
const arrotonda = m => Math.min(1435, Math.max(0, Math.round(m / PASSO) * PASSO));
/* cinque scorciatoie in ordine di orario: Alba, Dorata (meta' della luce dorata della sera), Tramonto, Blu (meta' dell'ora blu della sera), Buio (inizio del buio vero). Se un valore manca la scorciatoia non c'e'. */
function scorciatoie(d, luogo) {
  const c = O.CITTA[luogo]; if (!c) return [];
  const L = A.luce(c[0], c[1], d, O.TZ); if (!L) return [];
  const medio = r => r && r[0] !== null && r[1] !== null ? (r[0] + r[1]) / 2 : null;
  const v = [["alba", "Alba", L.alba], ["dorata", "Dorata", medio(L.oroSera)], ["tramonto", "Tramonto", L.tramonto], ["blu", "Blu", medio(L.bluSera)], ["buio", "Buio", L.notteInizio]];
  return v.filter(x => x[2] !== null && Number.isFinite(x[2]) && x[2] >= 0 && x[2] < 1440).map(x => ({ k: x[0], t: x[1], m: x[0] === "buio" ? Math.min(1435, Math.ceil(x[2] / PASSO) * PASSO) : arrotonda(x[2]) }));   // v111: «Buio» per eccesso, cosi' la fascia e' sempre «notte»
}
const gradi = x => Math.round(x) + "°";
/* tutto cio' che la schermata mostra per un momento; null se luogo, giorno o ora non sono validi */
function scatto(d, luogo, minuti) {
  const c = O.CITTA[luogo]; if (!c || !O.perData(d)) return null;
  const x = A.momento(c[0], c[1], d, minuti, O.TZ); if (!x) return null;
  const sole = x.sole.sopra ? gradi(x.sole.alt) + " sopra l'orizzonte · verso " + x.sole.punto + " (" + gradi(x.sole.az) + ")" : "sotto l'orizzonte (" + gradi(-x.sole.alt) + ")";
  const luna = x.luna.sopra ? gradi(Math.max(0, x.luna.alt)) + " sopra l'orizzonte · verso " + x.luna.punto + " (" + gradi(x.luna.az) + ")" : "sotto l'orizzonte";
  const pc = Math.max(0, Math.min(100, (minuti - 240) / (1440 - 240) * 100));
  return { data: d, luogo, minuti, ora: A.fmt(minuti), luce: x.luce, luceNome: x.luceNome, sole, luna, lunaFase: x.luna.nome + " · " + pct(x.luna.illum), lunaDati: { illum: x.luna.illum, crescente: x.luna.crescente, nome: x.luna.nome }, soleSopra: x.sole.sopra, lunaSopra: x.luna.sopra, segno: Math.round(pc * 10) / 10 };
}
const NOTA_SCATTO = "Altezze calcolate senza l'effetto dell'aria: vicino all'orizzonte possono differire di circa mezzo grado.";
Object.assign(API, { LUOGHI, PASSO, luogoDelGiorno, oraAttuale, scorciatoie, scatto, NOTA_SCATTO });
Object.assign(API, { htmlCosaScatto, scenarioPerMomento, opzCosa, fmtOra: m => A.fmt(m), giornoScelto, htmlScatto, htmlRisultatoScatto, htmlControlliScatto, selettoreModo });
API.html = html; API.htmlGiorno = htmlGiorno; API.selettore = selettore; API.giorniScelta = giorniScelta;
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoLuce = API;
})(typeof window !== "undefined" ? window : globalThis);
