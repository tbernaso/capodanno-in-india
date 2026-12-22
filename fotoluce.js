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
  const due = g.cittaMattina && g.cittaSera && g.cittaMattina !== g.cittaSera, dove = (x, c) => x && due ? x + " " + c : x;
  const blu = unisci(m && dove(fmR(m.blu), g.cittaMattina), s && dove(fmR(s.blu), g.cittaSera));
  if (blu) out.push({ k: "blu", i: "camera", o: blu, t: "Ora blu", s: "26 mm sul cavalletto, con autoscatto." });
  const oro = unisci(m && dove(fmR(m.oro), g.cittaMattina), s && dove(fmR(s.oro), g.cittaSera));
  if (oro) out.push({ k: "oro", i: "sole", o: oro, t: "Luce dorata", s: "70-180 per i dettagli, 50 mm per la strada." });
  const c = ACQUA[g.cittaMattina] ? g.cittaMattina : ACQUA[g.cittaSera] ? g.cittaSera : null;
  if (c) {
    const da = m && m.oro ? m.oro[1] : null, aa = s && s.oro ? s.oro[0] : null;
    out.push({ k: "nd", i: "goccia", o: da !== null && aa !== null ? A.fmt(da) + "–" + A.fmt(aa) : "di giorno", t: "ND variabile: " + ACQUA[c], s: "1/125 s diventa " + X.fmtPosa(X.conND(1 / 125, 125)) + " con ×125 e " + X.fmtPosa(X.conND(1 / 125, 2000)) + " con ×2000: serve il cavalletto." });
  }
  /* v102: versione generica (Giuditta, Davide, nome non scelto): stesse fasce orarie, consigli per iPhone senza numeri precisi (dipendono dal modello: Modalita' Notte e Live Photo non ci sono su tutti). Mai attrezzatura. */
  if (senzaAttrezzatura(generica)) return out.map(x => Object.assign({}, x, { s: (generica === "android" ? ANDROID : IPHONE)[x.k] || "", t: x.k === "nd" ? x.t.replace(/^ND variabile: /, "Acqua liscia: ") : x.t }));
  return out;
}
const API = { quando, lunaNotte, discoLuna, consigli, giorno, TUTTI, testoLuna, testoCielo, riepilogo, dataIt };

/* ---------- schermata: dashboard ---------- */
const MESE = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
/* inizio = minuto da cui parte la barra (240 = 04:00 nella pagina «Giorno»; 0 = tutto il giorno in «Il mio scatto», cosi' ogni ora si puo' toccare).
   slider = { minuti }: la barra diventa il comando dell'ora (v121): si tocca o si trascina; foto-ui.js la collega. */
function barraLuce(g, segno, inizio, slider) {
  const P = Number.isFinite(inizio) ? inizio : 4 * 60, F = 24 * 60, pc = x => Math.max(0, Math.min(100, (x - P) / (F - P) * 100));
  const seg = (a, b, k) => a === null || b === null || b <= a ? "" : `<i class="fl-s ${k}" style="left:${pc(a).toFixed(1)}%;width:${(pc(b) - pc(a)).toFixed(1)}%"></i>`;
  const m = g.mattina, s = g.sera; let h = "";
  if (m) h += seg(m.blu[0], m.blu[1], "b") + seg(m.oro[0], m.oro[1], "o") + seg(m.oro[1], s ? s.oro[0] : F, "d");
  if (s) h += seg(s.oro[0], s.oro[1], "o") + seg(s.blu[0], s.blu[1], "b");
  const ore = (P === 0 ? [3, 6, 9, 12, 15, 18, 21] : [6, 9, 12, 15, 18, 21]).map(o => `<span style="left:${pc(o * 60).toFixed(1)}%">${o}</span>`).join("");
  const segnoH = Number.isFinite(segno) ? `<i class="fl-segno" style="left:${segno}%"></i>` : "";
  if (slider) { const mi = slider.minuti; return `<div class="fs-barra" data-fs-barra role="slider" tabindex="0" aria-label="Ora in India" aria-valuemin="0" aria-valuemax="${1440 - PASSO}" aria-valuenow="${mi}" aria-valuetext="${esc(A.fmt(mi))}"><div class="fl-bar">${h}${segnoH}</div></div><div class="fl-ore" aria-hidden="true">${ore}</div>`; }
  return `<div class="fl-bar" role="img" aria-label="Luce del giorno">${h}${segnoH}</div><div class="fl-ore" aria-hidden="true">${ore}</div>`;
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
/* ---------- v128 · «Dove scattare»: i luoghi del giorno (dalla guida) con la fascia consigliata dalla ricerca, tradotta in ORARI VERI con il Sole del posto ----------
   Il momento (alba, tardo pomeriggio, tramonto…) viene da pratico-dati.js (campo «m», ricerca del 2 dicembre); l'orario preciso e' calcolato con astro.js sulle coordinate del luogo, come nella pagina Luce.
   «mattina», «tardo mattino» e «pomeriggio» non hanno un evento del Sole: sono fasce a orologio e l'app le dice «indicative». Se la ricerca non da' un momento riconoscibile, il testo si mostra com'e'. */
const dmy = d => d.slice(8) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4);
const r5 = (m, su) => su ? Math.ceil(m / 5) * 5 : Math.floor(m / 5) * 5;
const FASCE = [   // [parola, finestra(L) -> [da, a] o null, a orologio?]; in quest'ordine: la parola trovata viene consumata (cosi' «mattina presto» non e' anche «mattina»)
  [/tardo pomeriggio/, L => L.oroSera && L.tramonto != null ? [L.oroSera[0], L.tramonto] : null, false],
  [/tardo mattino/, () => [630, 720], true],
  [/mattina presto/, L => L.alba != null ? [L.alba, L.alba + 90] : null, false],
  [/mattina/, () => [480, 660], true],
  [/alba/, L => L.alba != null ? [L.alba - 30, L.alba + 45] : null, false],
  [/tramonto/, L => L.tramonto != null ? [L.tramonto - 30, L.tramonto + 15] : null, false],
  [/pomeriggio/, () => [840, 990], true],
  [/\bsera\b/, L => L.bluSera && L.bluSera[0] != null ? [L.bluSera[0], L.bluSera[1] + 30] : null, false]
];
function finestreDa(m, d, L) {
  const utili = String(m || "").split(";").map(s => s.trim()).filter(Boolean).filter(p => { const dd = p.match(/\d{2}\/\d{2}\/\d{4}/g); return !dd || dd.includes(dmy(d)); });
  const out = [];
  for (const p of utili) {
    const esplicito = p.match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/), dopo = p.match(/dopo le (\d{1,2}):(\d{2})/);
    if (esplicito) { const a = +esplicito[1] * 60 + +esplicito[2], b = +esplicito[3] * 60 + +esplicito[4]; if (b > a) out.push({ da: a, a: b, orologio: true }); continue; }
    if (dopo) { const a = +dopo[1] * 60 + +dopo[2]; out.push({ da: a, a: a + 60, orologio: true }); continue; }
    for (const alt of p.toLowerCase().replace(/\d{2}\/\d{2}\/\d{4}/g, " ").split(/\bo\b|,/)) {
      let resto = alt, da = null, a = null, orologio = true;
      for (const [re, fn, ore] of FASCE) { if (!re.test(resto)) continue; resto = resto.replace(re, " "); const w = fn(L || {}); if (!w ||   /* senza luce (notte polare) le fasce a orologio restano; quelle del Sole no */ !Number.isFinite(w[0]) || !Number.isFinite(w[1])) continue; da = da === null ? w[0] : Math.min(da, w[0]); a = a === null ? w[1] : Math.max(a, w[1]); if (!ore) orologio = false; }
      if (da !== null && a > da) out.push({ da, a, orologio });
    }
  }
  return out.map(w => ({ da: Math.max(0, r5(w.da)), a: Math.min(1435, r5(w.a, true)), orologio: w.orologio })).filter((w, i, v) => w.a > w.da && v.findIndex(x => x.da === w.da && x.a === w.a) === i);
}
function cittaVicina(c) {   // la tappa del viaggio piu' vicina al luogo (per «Il mio scatto»)
  const R = Math.PI / 180, km = (a, b) => 6371 * Math.acos(Math.min(1, Math.sin(a[0] * R) * Math.sin(b[0] * R) + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.cos((a[1] - b[1]) * R)));
  let best = null; for (const [n, p] of Object.entries(O.CITTA)) { const k = km(c, p); if (!best || k < best.k) best = { n, k }; } return best ? best.n : null;
}
/* v137 · tipo di scena di ogni luogo (classificazione nostra, non della ricerca): e' lo scenario di «Il mio scatto» che quel posto richiama. «folla» = monumenti molto affollati: di giorno ha senso anche la lunga esposizione (filtro ND) per far sparire chi passa. */
const SCENA_LUOGO = {
  "l-jama": "architettura", "l-cittavecchia": "strada", "l-forterosso": "architettura", "l-rajghat": "paesaggio", "l-lotus": "architettura", "l-bangla": "architettura", "l-indiagate": "architettura", "l-parlamento": "architettura", "l-qutub": "architettura", "l-humayun": "architettura", "l-mercatodelhi": "strada", "l-khari": "strada", "l-chandni": "strada", "l-lodhi": "paesaggio", "l-dilli": "strada",
  "l-jsforte": "architettura", "l-haveli": "architettura", "l-gadi": "paesaggio", "l-deserto": "paesaggio", "l-jsliberoo": "strada", "l-badabagh": "paesaggio", "l-kuldhara": "architettura",
  "l-mehran": "architettura", "l-jaswant": "architettura", "l-bluecity": "strada", "l-ranakpur": "architettura", "l-udcity": "architettura", "l-jagdish": "architettura", "l-sahelion": "paesaggio", "l-miniature": "ritratto", "l-pichola": "paesaggio", "l-bagore": "architettura", "l-sardar": "strada", "l-toorji": "architettura", "l-ambrai": "paesaggio", "l-fateh": "paesaggio",
  "l-amber": "architettura", "l-hawa": "architettura", "l-citypalace": "architettura", "l-jantar": "architettura", "l-fatehpur": "architettura", "l-taj": "architettura", "l-agrafort": "architettura", "l-mercatojp": "strada", "l-galtaji": "architettura", "l-itimad": "architettura", "l-mehtab": "paesaggio", "l-sadar": "strada", "l-albert": "architettura", "l-panna": "architettura",
  "l-ghat": "strada", "l-aarti": "strada", "l-barcavara": "paesaggio", "l-yoga": "ritratto", "l-assi": "strada", "l-vicolivara": "strada", "l-sarnath": "architettura"
};
const FOLLA = new Set(["l-taj", "l-jama", "l-forterosso", "l-indiagate", "l-qutub", "l-humayun", "l-hawa", "l-amber", "l-citypalace", "l-mehran", "l-jsforte", "l-udcity", "l-agrafort", "l-fatehpur"]);
const nomeScena = id => { const s = X && X.SCENARI ? X.SCENARI.find(q => q.id === id) : null; return s ? s.nome : ""; };
function scenaDi(x) {
  const id = SCENA_LUOGO[x.id]; if (!id || !nomeScena(id)) return null;
  const altro = FOLLA.has(x.id) && ["giorno pieno", "luce dorata"].includes(x.luceNome) ? "lunga" : "";   // la lunga esposizione serve con la luce (di notte non c'e' la gente da cancellare ne' il filtro)
  return { id, nome: nomeScena(id), altro: altro ? nomeScena(altro) : "" };
}
let _motore; const motore = () => { if (_motore !== undefined) return _motore; try { _motore = root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null); } catch { _motore = null; } return _motore; };
function linkLuogo(l) { const M = motore(); return M && Array.isArray(l.coord) ? M.linkMappa(l.coord[0], l.coord[1], M.zoomLuogo(l)) : null; }   // lo stesso link «Apri in Guru Maps» delle schede dei luoghi
/* ---------- v139 · regole per chi fotografa e orari dei luoghi (da una ricerca su fonti pubbliche) ----------
   Entra SOLO cio' che la ricerca dava con affidabilita' alta o media, con una fonte, e senza fonti discordanti: il resto resta fuori (meglio nessuna nota di una nota sbagliata).
   Esclusi apposta: orari di Jama Masjid, Lotus Temple, Bada Bagh e Mehtab Bagh (fonti diverse tra loro o non ufficiali), il cavalletto alla Tomba di Humayun (solo un blog) e tutto cio' che la ricerca dava con affidabilita' bassa.
   cav/drone/extra = frasi mostrate nella riga del luogo; orari = apertura e chiusura in minuti (o in funzione di alba e tramonto); chiuso = giorni della settimana di chiusura (0 domenica ... 6 sabato). */
const REGOLE_LUOGO = {
  "l-taj": { cav: "cavalletto vietato, solo con autorizzazione ASI", drone: "drone vietato", extra: "niente foto dentro il mausoleo", orari: { da: L => L.alba - 30, a: L => L.tramonto - 30, testo: "da 30 minuti prima dell'alba a 30 minuti prima del tramonto" }, chiuso: [5] },
  "l-qutub": { cav: "cavalletto solo con permesso scritto ASI", drone: "drone vietato senza autorizzazione" },
  "l-forterosso": { cav: "cavalletto solo con permesso scritto ASI" },
  "l-lotus": { extra: "foto ok fuori, vietate nella sala di preghiera", chiuso: [1] },
  "l-mehran": { cav: "treppiede da lavoro: serve permesso preventivo", orari: { da: () => 540, a: () => 1020, testo: "09:00–17:00 (la biglietteria chiude alle 17:00)" } },
  "l-jama": { extra: "chiuso ai turisti durante le preghiere" },
  "l-bangla": { orari: { testo: "aperto 24 ore" } },
  "l-lodhi": { orari: { da: () => 360, a: () => 1200, testo: "06:00–20:00" } },
  "l-kuldhara": { orari: { da: () => 480, a: L => Math.min(1080, L.tramonto), testo: "08:00–18:00, il cancello chiude al tramonto" } },
  "l-ranakpur": { orari: { da: () => 720, a: () => 1020, testo: "turisti 12:00–17:00 (la mattina è riservata alla preghiera)" } },
  "l-amber": { orari: { da: () => 480, a: () => 1050, testo: "08:00–17:30" } },
  "l-yoga": { extra: "inizia circa alle 05:30, prima dell'alba" },
  "l-assi": { extra: "l'aarti del mattino è circa 05:30–06:00" }
};
const GIORNO_SETT = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
function noteLuogo(id, d, L) {   // le note di un luogo per un giorno: righe da mostrare, orari numerici (se ci sono) e se quel giorno e' chiuso
  const r = REGOLE_LUOGO[id]; if (!r) return null;
  const [y, m, g] = String(d).split("-").map(Number), dow = new Date(Date.UTC(y, m - 1, g)).getUTCDay(), chiusoOggi = !!(r.chiuso && r.chiuso.includes(dow));
  let orari = null;
  if (r.orari) { orari = { testo: r.orari.testo, da: null, a: null }; if (r.orari.da && L && Number.isFinite(L.alba) && Number.isFinite(L.tramonto)) { const da = r.orari.da(L), a = r.orari.a(L); if (Number.isFinite(da) && Number.isFinite(a) && a > da) { orari.da = Math.round(da); orari.a = Math.round(a); } } }
  const righe = [r.cav, r.drone, r.extra, orari ? (/^aperto/.test(orari.testo) ? "" : "orari: ") + orari.testo : "", r.chiuso ? "chiuso il " + r.chiuso.map(k => GIORNO_SETT[k]).join(" e il ") : ""].filter(Boolean);
  return { righe, orari, chiusoOggi, giorniChiuso: r.chiuso ? r.chiuso.map(k => GIORNO_SETT[k]) : [] };
}
/* la fascia consigliata dalla ricerca contro l'orario di apertura: dice se esce dall'orario (non la sposta) */
function avvisoOrario(w, orari) {
  if (!w || !orari || orari.da == null) return "";
  if (w.a <= orari.da || w.da >= orari.a) return "La fascia consigliata è fuori orario: apre alle " + A.fmt(orari.da) + ", chiude alle " + A.fmt(orari.a) + ".";
  if (w.da < orari.da - 4) return "La fascia comincia prima dell'apertura (" + A.fmt(orari.da) + ").";
  if (w.a > orari.a + 4) return "La fascia finisce dopo la chiusura (" + A.fmt(orari.a) + ").";
  return "";
}
/* ---------- v140 · facciate: a che ora il Sole le illumina ----------
   Per ogni monumento la direzione verso cui guarda la facciata (azimut: 0 = Nord, 90 = Est, 180 = Sud, 270 = Ovest) e il margine di errore (tol, in gradi).
   NON sono misurati sulla mappa e la ricerca (Perplexity) non li ha trovati: sono DEDOTTI da fatti d'architettura che si conoscono bene (mausoleo quadrato orientato sui punti cardinali, facciata sulla strada a est, ghat sulla riva ovest del fiume)
   e, per la moschea, dalla direzione della Mecca calcolata (da Delhi 266,6°: la sala di preghiera ha la facciata sul cortile a est, circa 87°). Sono in elenco solo i luoghi di cui si e' sicuri della direzione; gli altri non hanno facciata (nessun dato inventato).
   Un orientamento sbagliato di 10° sposta i confini della luce anche di un'ora: per questo c'e' il margine e gli orari sono «di massima». facce[0] e' la principale. */
const FACCIATE = {
  /* v144: orientamenti MISURATI (ricerca del 19/12: contorni OpenStreetMap, Street View, satellite, punti A-B presi da te sulla mappa). m = come e' stato ottenuto; tol = margine d'errore in gradi.
     Esclusi apposta perche' la ricerca li dava con affidabilita' bassa o con l'assegnazione da confermare: India Gate, Bagore Ki Haveli, Delhi Gate di Agra (Toorji: confermato da te in v169, ma qui l'elenco e' storico). Nessuna facciata (scelta): Qutub Minar, Lotus Temple, Jantar Mantar, Sarnath, Kuldhara, Forte di Jaisalmer, Sahelion, City Palace di Jaipur.
     Fanno eccezione i ghat e City Palace di Udaipur: restano con un margine largo (il lato e' certo, l'angolo no). */
  "l-taj": { tol: 2, m: "osm", base: "il mausoleo è quadrato e segue gli assi del giardino; dal giardino si vede la faccia Sud", facce: [["Sud", 179.6], ["Est", 89.3], ["Ovest", 270.1], ["Nord", 359.6]] },
  "l-humayun": { tol: 3, m: "osm", base: "la tomba è quadrata sulla sua terrazza e l'ingresso è sul lato Ovest; l'angolo è quello della terrazza", facce: [["Ovest", 268.8], ["Sud", 178.8], ["Est", 88.8], ["Nord", 358.8]] },
  "l-jama": { tol: 4, m: "osm", base: "la porta Est e la sala di preghiera sul cortile guardano a Est; il complesso è ruotato di circa 4° dalla griglia Nord-Sud", facce: [["Est", 86.3]] },
  "l-forterosso": { tol: 3, m: "osm", base: "il Lahori Gate, ingresso principale, guarda a Ovest", facce: [["Ovest", 272.4]] },
  "l-hawa": { tol: 6, m: "osm", base: "la facciata dei mille finestrini guarda verso la strada a Est-Sud-Est: la griglia di Jaipur è ruotata di circa 14° dal Nord", facce: [["Est-Sud-Est", 103.8]] },
  "l-udcity": { tol: 15, m: "osm", base: "il palazzo si affaccia a Ovest, sul lago Pichola; l'angolo è misurato sul muro Est e assunto uguale a quello Ovest", facce: [["Ovest, sul lago", 265.5]] },
  "l-jagdish": { tol: 4, m: "osm", base: "il tempio è orientato Est-Ovest e la facciata guarda a Est (scheda ASI)", facce: [["Est", 88.8]] },
  "l-ranakpur": { tol: 5, m: "osm", base: "il portale Ovest è il più grande e il principale; il tempio ha un altro ingresso su ogni lato", facce: [["Ovest", 271.5]] },
  "l-jaswant": { tol: 3, m: "utente", base: "hai scelto il lato Sud come principale (le schede ASI non concordano: una dice Ovest, altre Est)", facce: [["Sud", 181.0], ["Est", 91.5], ["Ovest", 271.5], ["Nord", 1.5]] },
  "l-albert": { tol: 3, m: "utente", base: "hai scelto il lato Nord come principale", facce: [["Nord", 13.3], ["Est", 102.8], ["Sud", 192.8], ["Ovest", 282.8]] },
  "l-bangla": { tol: 3, m: "utente", base: "hai scelto il lato Nord-Nord-Est come principale", facce: [["Nord-Nord-Est", 33.3]] },
  "l-mehran": { tol: 10, m: "utente", vista: true, base: "il forte è su uno sperone senza una facciata unica: è la direzione di vista che hai scelto, non l'orientamento di un muro", facce: [["Sud-Ovest", 218.3]] },
  "l-amber": { tol: 10, m: "utente", vista: true, base: "il complesso ha più cortili e porte: è la direzione di vista che hai scelto, non l'orientamento di un muro", facce: [["Est-Sud-Est", 116.8]] },
  "l-haveli": { tol: 6, m: "utente", base: "hai scelto la facciata sulla via del Patwa Haveli; la via è stretta e la misura è su soli 15 m", facce: [["Sud-Sud-Ovest", 195.7]] },
  "l-fatehpur": { tol: 6, m: "street", base: "è il Buland Darwaza: la scalinata e l'arco principale guardano a Sud", facce: [["Sud", 181]] },
  "l-agrafort": { tol: 6, m: "street", base: "è l'Amar Singh Gate, ingresso dei visitatori, lato esterno; l'ingresso a gomito rende incerto il muro", facce: [["Sud-Sud-Ovest", 205]] },
  /* v162: dal file degli azimut (19/12). India Gate: contorno OSM senza nome, assunto come il monumento (affidabilita' bassa nel file); Toorji: due punti presi a mano che il file aveva etichettato Kuldhara ma cadono a Jodhpur, assegnati al pozzo per la posizione (v169: assegnazione e 180,9° confermati da te) */
  "l-indiagate": { tol: 4, m: "osm", base: "è il lato Ovest, da dove si arriva da Kartavya Path; il contorno in OpenStreetMap non ha nome ed è assunto come India Gate (affidabilità bassa)", facce: [["Ovest", 272.2], ["Est", 92.2]] },
  "l-toorji": { tol: 3, m: "utente", base: "hai misurato la facciata sul lato Sud del pozzo; i due punti erano stati assegnati per posizione a Toorji Ka Jhalra (assegnazione confermata da te) e distano solo 22 m", facce: [["Sud", 180.9]] },
  "l-itimad": { tol: 5, m: "sat", base: "la tomba è ruotata di circa 15° dal Nord; l'ingresso è a Est (Sahapedia), ma un testo del 1937 dice che solo la porta Sud è vera", facce: [["Est", 105.5]] },
  "l-ghat": { tol: 25, m: "dedotto", base: "i ghat sono sulla riva ovest del Gange e guardano a Est, verso il fiume e l'alba", facce: [["Est, sul fiume", 90]] },
  "l-assi": { tol: 25, m: "dedotto", base: "i ghat sono sulla riva ovest del Gange e guardano a Est, verso il fiume e l'alba", facce: [["Est, sul fiume", 90]] },
  "l-barcavara": { tol: 25, m: "dedotto", base: "dalla barca si guardano i ghat sulla riva ovest: guardano a Est e prendono il Sole che sorge", facce: [["Est, sul fiume", 90]] }
};
const FAC_COME = { osm: "misurato sul contorno dell'edificio in OpenStreetMap", utente: "misurato da te sulla mappa", street: "letto da Street View", sat: "letto dal satellite", dedotto: "dedotto dall'architettura, non misurato" };
/* dove l'orientamento e' una direzione di vista scelta (non un muro) le parole cambiano: «facciata» diventa «direzione di vista» */
const parolaFac = (id, t) => FACCIATE[id] && FACCIATE[id].vista ? String(t).replace(/Facciata/g, "Direzione di vista").replace(/facciata/g, "direzione di vista") : t;
const notaOrientamento = F0 => "Orientamento " + FAC_COME[F0.m] + " (±" + F0.tol + "°)";
const FAC_SOGLIE = { frontale: 35, trequarti: 70, radente: 90 }, FAC_NOME = { frontale: "luce frontale", trequarti: "luce di tre quarti", radente: "luce radente", ombra: "in ombra", basso: "Sole quasi all'orizzonte", buio: "buio" }, FAC_CORTO = { frontale: "frontale", trequarti: "di tre quarti", radente: "radente" };
const FAC_CONSIGLIO = { frontale: "Sole di fronte: colori pieni e poche ombre, ma il rilievo si appiattisce.", trequarti: "Sole di lato: ombre morbide che danno volume e colore alla pietra.", radente: "Luce radente: la superficie si riempie di texture, ma la facciata resta scura.", ombra: "Il Sole è alle spalle del monumento: la facciata è in ombra. Meglio la silhouette o i dettagli.", basso: "Il Sole è appena sopra l'orizzonte: la luce sulla facciata è debole e molto calda. Contano di più i colori del cielo.", buio: "Il Sole è sotto l'orizzonte: niente luce diretta sulla facciata." };
const angDiff = (a, b) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };
function luceFaccia(sole, az) {   // com'e' la luce su una facciata che guarda verso az: frontale / tre quarti / radente / ombra / buio (+ se e' vicina a un limite)
  if (!sole || !Number.isFinite(sole.az) || !Number.isFinite(sole.alt) || sole.alt <= -0.833) return { id: "buio", delta: null, limite: false };
  if (sole.alt <= 2) return { id: "basso", delta: null, limite: false };   // sopra l'orizzonte ma troppo basso per illuminare la facciata in modo utile: non e' «buio»
  const delta = angDiff(sole.az, az); if (delta >= 90) return { id: "ombra", delta, limite: false };
  const id = delta <= FAC_SOGLIE.frontale ? "frontale" : delta <= FAC_SOGLIE.trequarti ? "trequarti" : "radente";
  return { id, delta, limite: Object.values(FAC_SOGLIE).some(s => Math.abs(delta - s) < 5) };
}
function luogoPerId(id) { const G = root.GUIDA; if (!G) return null; for (const t of Object.values(G)) for (const l of t.luoghi) if (l.id === id && Array.isArray(l.coord) && l.coord.length === 2) return l; return null; }
const _facCache = new Map();
function finestreFaccia(id, d, k) {   // le fasce del giorno in cui il Sole illumina la faccia k: [{ c, da, a }] (a passi di 5 minuti, solo luce con il Sole sopra 2°)
  const F = FACCIATE[id], l = luogoPerId(id), faccia = F && F.facce[k || 0]; if (!F || !l || !faccia) return [];
  const key = id + "|" + d + "|" + (k || 0); if (_facCache.has(key)) return _facCache.get(key);
  const seq = []; for (let m = 0; m < 1440; m += 5) { const mo = A.momento(l.coord[0], l.coord[1], d, m, O.TZ); seq.push({ m, c: mo ? luceFaccia(mo.sole, faccia[1]).id : "buio" }); }
  const out = []; let cur = null;
  for (const s of seq) { if (cur && cur.c === s.c) cur.a = s.m + 5; else { if (cur) out.push(cur); cur = { c: s.c, da: s.m, a: s.m + 5 }; } } if (cur) out.push(cur);
  const fin = out.filter(w => ["frontale", "trequarti", "radente"].includes(w.c) && w.a - w.da >= 10); _facCache.set(key, fin); return fin;
}
function testoFinestreFaccia(fin) {   // «di tre quarti 08:30–09:50 e 14:15–16:50 · frontale 09:50–14:15»
  const gr = []; for (const w of fin) { let g = gr.find(x => x.c === w.c); if (!g) { g = { c: w.c, r: [] }; gr.push(g); } g.r.push(A.fmt(w.da) + "–" + A.fmt(Math.min(1435, w.a))); }
  return gr.map(g => FAC_CORTO[g.c] + " " + g.r.join(" e ")).join(" · ");
}
/* ---------- v143 · la facciata nella fascia consigliata: cosa trovi all'inizio, a meta' e alla fine, e se quella fascia e' la migliore per questa facciata ----------
   «Luce migliore» e' una REGOLA MIA, non un dato: facciata illuminata di lato (tre quarti) o di fronte, con il Sole tra 4° e 35° (luce calda, ombre lunghe che danno rilievo). Con il Sole piu' alto la pietra si appiattisce, con piu' basso la luce e' debole. */
const MIGLIORE = { alt0: 4, alt1: 35 };
function campioniFaccia(id, d, da, a, k) {   // il Sole e la luce sulla facciata ogni 5 minuti tra da e a
  const F0 = FACCIATE[id], l = luogoPerId(id), faccia = F0 && F0.facce[k || 0]; if (!F0 || !l || !faccia || !(a > da)) return [];
  const out = []; for (let m = Math.max(0, Math.floor(da / 5) * 5); m <= Math.min(1435, a); m += 5) { const mo = A.momento(l.coord[0], l.coord[1], d, m, O.TZ); if (!mo) continue; const lf = luceFaccia(mo.sole, faccia[1]); out.push({ m, az: mo.sole.az, alt: mo.sole.alt, c: lf.id, delta: lf.delta }); }
  return out;
}
function righeMomenti(id, d, w, k) {   // inizio, meta', fine della fascia (se la luce non cambia, un solo momento per stato)
  const s = campioniFaccia(id, d, w.da, w.a, k); if (!s.length) return [];
  const pick = [s[0], s[Math.floor((s.length - 1) / 2)], s[s.length - 1]], viste = [], out = [];
  for (const p of pick) { if (viste.includes(p.m)) continue; viste.push(p.m); out.push(p); }
  const rid = [], vistaC = new Set(); for (let i = 0; i < out.length; i++) { const p = out[i], ultimo = i === out.length - 1; if (vistaC.has(p.c) && !ultimo && i > 0) continue; vistaC.add(p.c); rid.push(p); }
  return rid.map(p => ({ m: p.m, c: p.c, ora: A.fmt(p.m), testo: parolaFac(id, A.fmt(p.m) + " · " + (p.alt > 0 ? "Sole a " + A.puntoCardinale(p.az) + ", " + Math.round(p.alt) + "° · " : "") + FAC_BREVE[p.c] + (["frontale", "trequarti", "radente"].includes(p.c) ? " · ombre verso " + A.puntoCardinale((p.az + 180) % 360) : "")) }));
}
function migliorFaccia(id, d, k) {   // le fasce del giorno con la luce migliore per la faccia k: [{ da, a }] (solo quelle di almeno 15 minuti)
  const key = "m|" + id + "|" + d + "|" + (k || 0); if (_facCache.has(key)) return _facCache.get(key);
  const s = campioniFaccia(id, d, 0, 1435, k), out = []; let cur = null;
  for (const p of s) { const ok = (p.c === "trequarti" || p.c === "frontale") && p.alt >= MIGLIORE.alt0 && p.alt <= MIGLIORE.alt1; if (ok) { if (cur) cur.a = p.m + 5; else cur = { da: p.m, a: p.m + 5 }; } else if (cur) { out.push(cur); cur = null; } }
  if (cur) out.push(cur); const fin = out.filter(w => w.a - w.da >= 15); _facCache.set(key, fin); return fin;
}
function verdettoFascia(id, d, w) {   // la fascia consigliata coincide con la luce migliore per questa facciata?  { esito: "si"|"parte"|"no"|"radente"|"mai", testo }
  if (!FACCIATE[id] || !w) return null; const best = migliorFaccia(id, d, 0), fin = finestreFaccia(id, d, 0), nome = FACCIATE[id].facce[0][0];
  if (!best.length) {
    if (!fin.length) return { esito: "mai", testo: parolaFac(id, "Questa facciata guarda a " + nome + ": in questi giorni il Sole non la illumina mai direttamente. La luce è morbida e senza ombre nette; contano il cielo e i colori.") };
    return { esito: "radente", testo: parolaFac(id, "Questa facciata guarda a " + nome + ": il Sole la prende solo di striscio (" + testoFinestreFaccia(fin) + "). Meglio lavorare con il cielo, le ombre e le altre facce.") };
  }
  const durata = Math.max(1, w.a - w.da), sov = best.reduce((t, b) => t + Math.max(0, Math.min(w.a, b.a) - Math.max(w.da, b.da)), 0), quota = sov / durata, lista = best.map(b => A.fmt(b.da) + "–" + A.fmt(Math.min(1435, b.a))).join(" e ");
  if (quota >= 0.6) return { esito: "si", testo: parolaFac(id, "La fascia consigliata è anche la luce migliore per questa facciata (" + lista + ").") };
  if (quota > 0) return { esito: "parte", testo: parolaFac(id, "La fascia consigliata coincide solo in parte con la luce migliore per questa facciata, che è " + lista + ".") };
  return { esito: "no", testo: parolaFac(id, "Per questa facciata la luce migliore è " + lista + ": la fascia consigliata è un altro momento, scelto per altri motivi.") };
}
function htmlFacciataDove(id, d) {   // una riga sotto il luogo in «Dove scattare»: la faccia principale
  const F = FACCIATE[id]; if (!F) return ""; const fin = finestreFaccia(id, d, 0); if (!fin.length) return "";
  return `<small class="fl-dv-fa"><b>${esc(parolaFac(id, "Facciata"))} ${esc(F.facce[0][0])}</b> (±${F.tol}°): ${esc(testoFinestreFaccia(fin))}</small>`;
}
function htmlFacciataScatto(mon, d, luogo, minuti) {   // in «Il mio scatto»: com'e' la luce sulla/e facciata/e a quell'ora; solo se arrivi da un luogo di «Dove scattare» e sei nella sua citta'
  const F = FACCIATE[mon], l = F ? luogoPerId(mon) : null; if (!F || !l || cittaVicina(l.coord) !== luogo) return "";
  const mo = A.momento(l.coord[0], l.coord[1], d, minuti, O.TZ); if (!mo) return "";
  const fc = F.facce.map(([nome, az]) => Object.assign({ nome }, luceFaccia(mo.sole, az))), prima = fc[0];
  const accese = fc.filter(x => ["frontale", "trequarti", "radente"].includes(x.id)).sort((a, b) => a.delta - b.delta);
  const T0 = s => parolaFac(mon, s);
  const testo = fc.length > 1 ? (accese.length ? accese.map(x => x.nome + ": " + FAC_NOME[x.id]).join(" · ") : FAC_NOME[prima.id]) : prima.nome + ": " + FAC_NOME[prima.id];
  const guida = accese.length ? accese[0].id : prima.id;
  return `<p class="fs-fac"><b>${esc(l.nome)}</b> · ${esc(T0(testo))}${prima.limite && fc.length === 1 ? " (al limite)" : ""}<small>${esc(T0(FAC_CONSIGLIO[guida]))} ${esc(F.base[0].toUpperCase() + F.base.slice(1))}. ${esc(notaOrientamento(F))}.</small></p>`;
}
function doveScattare(d) {
  const G = root.GUIDA, PR = root.PRATICO || {}, g = O.perData(d); if (!G || !g || !g.id) return [];
  const out = [];
  for (const t of Object.values(G)) for (const l of t.luoghi) {
    if (!(l.giorni || []).some(x => x[0] === g.id) || !Array.isArray(l.coord) || l.coord.length !== 2) continue;
    const p = PR[l.id] || {}, L = A.luce(l.coord[0], l.coord[1], d, O.TZ), citta = cittaVicina(l.coord);
    /* v128: la ricerca dice «alba» o «tardo pomeriggio» senza sapere dove sei in quel momento: si controlla con il programma. Prima di mezzogiorno vale la citta' dove ti svegli, dopo quella del tramonto (in volo o in treno non si puo' dire: va bene). Ranakpur e' una sosta della strada Jodhpur-Udaipur. */
    const doveSei = w => { const c = w.da < 720 ? g.mattina : g.sera; return c || null; };
    /* nei giorni di trasferimento (strada, volo, treno) una fascia «a orologio» (mattina, pomeriggio) puo' cadere lungo il viaggio, per esempio Fatehpur Sikri il giorno Jaipur-Agra: non si segnala. Una fascia legata al Sole (alba, tramonto, tardo pomeriggio) e' precisa: li' si sa dove sei. */
    const giornoTrasferimento = !!g.mov;
    const coer = w => { const c = doveSei(w); return !c || c === citta || (PASSAGGIO[citta] || []).includes(d) || (giornoTrasferimento && w.orologio); };
    const tutte = finestreDa(p.m, d, L), buone = tutte.filter(coer), fin = buone.length ? buone.concat(tutte.filter(w => !coer(w))) : tutte, w = fin[0] || null, coerente = !w || coer(w), ora = w ? Math.min(1435, Math.round((w.da + w.a) / 2 / 5) * 5) : null;
    const mo = w ? A.momento(l.coord[0], l.coord[1], d, ora, O.TZ) : null;
    out.push({ id: l.id, nome: l.nome, livello: l.livello, link: linkLuogo(l), regole: noteLuogo(l.id, d, L), citta, finestre: fin, ora, luceNome: mo ? mo.luceNome : "", testo: p.m || "", aperto: p.a !== false, conf: p.c || "", coerente, doveSei: w ? doveSei(w) : null });
  }
  return out.sort((a, b) => (a.coerente === b.coerente ? 0 : a.coerente ? -1 : 1) || (a.finestre[0] ? a.finestre[0].da : 9999) - (b.finestre[0] ? b.finestre[0].da : 9999) || a.nome.localeCompare(b.nome, "it"));
}
const fmFin = w => A.fmt(w.da) + "–" + A.fmt(w.a);
/* ---------- v131 · accordion e «Dove scattare» con la linea del tempo ----------
   Chiuso, «Dove scattare» dice solo cosa conviene ADESSO (o il prossimo luogo); aperto, elenca tutti i luoghi in ordine di orario con una linea del tempo a sinistra
   (il colore del punto e' la luce di quel momento) e il segno «Adesso» al suo posto. Il segno c'e' solo se guardi oggi: per gli altri giorni «adesso» non ha senso. */
function accordion(id, titolo, sintesi, corpo, aperti, classe, attrSint) {
  const ap = Array.isArray(aperti) && aperti.includes(id);
  return `<details class="fl-w fl-acc${classe ? " " + classe : ""}" data-acc="${id}"${ap ? " open" : ""}><summary><span class="fl-acc-t"><b>${esc(titolo)}</b><small ${attrSint || "data-acc-sint"}>${sintesi}</small></span><i class="fl-acc-ch" aria-hidden="true"></i></summary><div class="fl-acc-c">${corpo}</div></details>`;
}
function sintesiLuce(g) {
  const p = [];
  if (g.sera && g.sera.tramonto != null) p.push("tramonto " + A.fmt(g.sera.tramonto)); else if (g.mattina && g.mattina.alba != null) p.push("alba " + A.fmt(g.mattina.alba));
  if (g.luna) p.push("Luna " + pct(g.luna.illum));
  if (g.stelle) { const q = g.stelle.senzaLuna, [da, aa] = q || g.stelle.buio; p.push("stelle " + A.fmt(da) + "–" + fm(aa)); }
  return p.join(" · ");
}
const FASE_PUNTO = { "giorno pieno": "d", "luce dorata": "o", "ora blu": "b", "crepuscolo": "nt", "notte": "nt" };
const daMin = x => x.finestre[0] ? x.finestre[0].da : Infinity;
const nomiCorti = a => { const n = a.map(x => x.nome); return n.slice(0, 2).join(", ") + (n.length > 2 ? " +" + (n.length - 2) : ""); };
const proxInizio = (x, ad) => { const v = x.finestre.map(w => w.da).filter(m => m > ad); return v.length ? Math.min(...v) : Infinity; };
/* il riepilogo da chiuso: oggi = cosa conviene adesso (o il prossimo); un altro giorno = quanti luoghi e in che fascia */
function sintesiDove(d, ms) {
  const lista = doveScattare(d); if (!lista.length) return "";
  const t = Number.isFinite(ms) ? ms : Date.now(), conF = lista.filter(x => x.finestre[0]);
  if (O.dataIst(t) !== d) { if (!conF.length) return lista.length + " luoghi"; return lista.length + " luoghi · " + A.fmt(Math.min(...conF.map(x => x.finestre[0].da))) + "–" + A.fmt(Math.max(...conF.map(x => x.finestre[0].a))); }
  const ad = adessoIndia(t), dentro = conF.filter(x => x.finestre.some(f => ad >= f.da && ad <= f.a));
  if (dentro.length) return "Adesso: " + nomiCorti(dentro);
  const dopo = conF.filter(x => proxInizio(x, ad) < Infinity); if (!dopo.length) return "Per oggi le fasce consigliate sono finite";
  const m = Math.min(...dopo.map(x => proxInizio(x, ad)));
  return "Prossimo alle " + A.fmt(m) + ": " + nomiCorti(dopo.filter(x => proxInizio(x, ad) === m));
}
/* ---------- v142 · scheda del luogo in «Dove scattare»: chiusa = solo l'essenziale (orario, nome, scena, verdetto sulla luce, avvisi); aperta = scatto consigliato, luce sulla facciata, regole e orari, tasti ---------- */
const FAC_BREVE = { frontale: "facciata frontale", trequarti: "facciata di tre quarti", radente: "luce radente sulla facciata", ombra: "facciata in ombra", basso: "Sole quasi all'orizzonte", buio: "Sole sotto l'orizzonte" };
const cap1 = s => s ? s[0].toUpperCase() + s.slice(1) : "";
function momentoLuogo(x, d) { const l = luogoPerId(x.id); return l && Number.isFinite(x.ora) ? A.momento(l.coord[0], l.coord[1], d, x.ora, O.TZ) : null; }
function verdettoLuogo(x, d) {   // una riga: com'e' la luce all'ora consigliata (e, se si conosce l'orientamento, la facciata)
  const F0 = FACCIATE[x.id], mo = F0 ? momentoLuogo(x, d) : null;
  return parolaFac(x.id, [cap1(x.luceNome), mo ? FAC_BREVE[luceFaccia(mo.sole, F0.facce[0][1]).id] : ""].filter(Boolean).join(" · "));
}
function scattoLuogo(x, d, generica) {   // lo scatto consigliato per quel luogo all'ora consigliata: valori per la Z7 II, frasi per il telefono
  const sc = scenaDi(x), mo = momentoLuogo(x, d); if (!sc || !mo || !X || !X.consiglio) return null;
  if (generica) { const r = X.consiglio(sc.id, { setup: "tel", telefono: generica === "android" ? "android" : "iphone", sole: mo.sole, luna: mo.luna }); return r && r.righe && r.righe.length ? { scena: sc.nome, ora: x.ora, valori: [], righe: r.righe.slice(0, 2) } : null; }
  const uno = (id, nd) => {
    const cav = !!(X.POSE_CAV && X.POSE_CAV[id]) || id === "lunga", r = X.consiglio(id, { setup: "z7", cavalletto: cav, nd: !!nd, sole: mo.sole, luna: mo.luna }); if (!r || r.adatto === false || !r.valori) return null;
    return { nome: (X.SCENARI.find(s => s.id === id) || {}).nome || id, testo: r.valori.f + " · " + r.valori.t + " · " + r.valori.iso, extra: [cav ? "con cavalletto" : "a mano", r.nd ? "filtro ND " + r.nd.testo : "", r.rumore ? r.rumore.nome.toLowerCase() : ""].filter(Boolean).join(" · ") };
  };
  const prima = uno(sc.id, false), seconda = sc.altro ? uno("lunga", true) : null;
  return prima || seconda ? { scena: sc.nome, ora: x.ora, valori: [prima, seconda ? Object.assign(seconda, { nome: "Lunga esposizione per cancellare le persone" }) : null].filter(Boolean), righe: [] } : null;
}
function rigaDove(x, d, ad, aperti, generica) {
  const w = x.finestre[0], dentro = ad !== null && x.finestre.some(f => ad >= f.da && ad <= f.a), altra = x.finestre[1] ? "oppure " + fmFin(x.finestre[1]) : "", fase = FASE_PUNTO[x.luceNome] || "d";
  const rail = c => `<span class="fl-dv-rail" aria-hidden="true"><i class="${c}"></i></span>`;
  const passata = ad !== null && x.finestre.length > 0 && x.finestre.every(f => f.a < ad);   // oggi e la fascia e' gia' finita: la riga si attenua
  if (!w || !x.citta) return `<li class="fl-dv-r">${rail("vuoto")}<div class="fl-dv-s"><b>${esc(x.nome)}</b><small>${esc(x.testo || "Nessun consiglio sul momento.")}</small></div></li>`;
  const apr = Array.isArray(aperti) && aperti.includes("dv:" + x.id), pid = "dvp-" + x.id;
  const sc = scenaDi(x), pill = sc ? `<span class="fl-dv-sc"><i>${esc(sc.nome)}</i>${sc.altro ? `<i class="alt">+ ${esc(sc.altro.toLowerCase())}</i>` : ""}</span>` : "";
  const rg = x.regole, chiusoOggi = !!(rg && rg.chiusoOggi), fuoriOr = avvisoOrario(w, rg && rg.orari);
  const chip = [dentro ? "adesso" : "", passata ? "già passato" : "", x.aperto ? "" : "potrebbe non essere visitabile", x.conf === "bassa" ? "consiglio poco sicuro" : ""].filter(Boolean).map(t => `<span class="fl-dv-ch">${esc(t)}</span>`).join("");
  const avv = x.coerente ? "" : `<small class="fl-dv-av">Non coincide con il programma: a quell'ora sei a ${esc(x.doveSei)}, non ${/^[AEIOU]/.test(x.citta) ? "ad " : "a "}${esc(x.citta)}.</small>`;
  const chi = chiusoOggi ? `<small class="fl-dv-av">Oggi è chiuso (${esc(GIORNO_SETT[new Date(d + "T00:00:00Z").getUTCDay()])}).</small>` : "", fo = fuoriOr ? `<small class="fl-dv-av">${esc(fuoriOr)}</small>` : "";
  const ver = verdettoLuogo(x, d), vf = FACCIATE[x.id] ? verdettoFascia(x.id, d, w) : null, chipF = vf ? `<span class="fl-dv-ch fl-dv-ch-${vf.esito}">${parolaFac(x.id, vf.esito === "si" ? "luce migliore per la facciata" : vf.esito === "parte" ? "luce migliore solo in parte" : vf.esito === "mai" ? "facciata mai in luce diretta" : vf.esito === "radente" ? "facciata solo di striscio" : "facciata meglio in un altro momento")}</span>` : "";
  // pannello (si apre toccando la scheda)
  const S = scattoLuogo(x, d, generica);
  const sezScatto = S ? `<section class="fl-dv-sx"><h4>Scatto consigliato · alle ${esc(A.fmt(S.ora))}</h4>${S.valori.length ? S.valori.map(v => `<p class="fl-dv-v"><b>${esc(v.nome)}</b><span>${esc(v.testo)}</span><small>${esc(v.extra)}</small></p>`).join("") : `<p class="fl-dv-v"><b>${esc(S.scena)}</b>${S.righe.map(r => `<small>${esc(r)}</small>`).join("")}</p>`}</section>` : "";
  const fac = htmlFacciataDove(x.id, d), momF = FACCIATE[x.id] ? righeMomenti(x.id, d, w, 0) : [], verF = verdettoFascia(x.id, d, w), F1 = FACCIATE[x.id];
  const sezFac = fac || momF.length ? `<section class="fl-dv-sx"><h4>${esc(parolaFac(x.id, "Luce sulla facciata"))}${F1 ? " · " + esc(F1.facce[0][0]) : ""}</h4>${momF.length ? `<div class="fl-dv-mo" role="group" aria-label="Cosa trovi nella fascia consigliata">${momF.map(m => `<p><b>${esc(m.ora)}</b><span>${esc(m.testo.slice(m.testo.indexOf(" · ") + 3))}</span></p>`).join("")}</div>` : ""}${verF ? `<p class="fl-dv-vd ${verF.esito}">${esc(verF.testo)}</p>` : ""}${fac ? `<small class="fl-dv-rs">Tutta la giornata</small>${fac}` : ""}${F1 ? `<small class="fl-dv-rs">${esc(notaOrientamento(F1))}: ${esc(F1.base)}.</small>` : ""}</section>` : "";
  const sezReg = rg && rg.righe.length ? `<section class="fl-dv-sx"><h4>Regole e orari</h4><small class="fl-dv-inf">${esc(rg.righe.join(" · "))}</small></section>` : "";
  const quando = [x.luceNome ? cap1(x.luceNome) : "", w.orologio ? "orario indicativo" : "", altra].filter(Boolean).join(" · "), sezQ = `<section class="fl-dv-sx"><h4>Quando</h4><small>${esc(quando)}</small>${x.testo ? `<small class="fl-dv-rs">Dalla ricerca: ${esc(x.testo)}</small>` : ""}</section>`;
  const az = `<div class="fl-dv-az">${x.link ? `<a class="fl-dv-go" href="${esc(x.link)}" aria-label="${esc("Apri " + x.nome + " in Guru Maps")}"><svg class="i" aria-hidden="true"><use href="#i-posizione"/></svg>Indicazioni</a>` : ""}<button type="button" class="fl-dv-sv" data-dv data-dv-l="${esc(x.citta)}" data-dv-g="${d}" data-dv-o="${x.ora}"${sc ? ` data-dv-s="${sc.id}"` : ""} data-dv-id="${esc(x.id)}" aria-label="${esc("Il mio scatto a " + x.nome + " alle " + A.fmt(x.ora))}">Il mio scatto</button><button type="button" class="fl-dv-sm" data-sim="${esc(x.id)}" data-sim-g="${d}">Simulazione del Sole</button></div>`;
  return `<li class="fl-dv-r${passata ? " passata" : ""}">${rail(fase)}<div class="fl-dv-c${dentro ? " ora" : ""}${apr ? " aperta" : ""}"><button type="button" class="fl-dv-b${dentro ? " ora" : ""}" data-dvt="${esc(x.id)}" aria-expanded="${apr}" aria-controls="${esc(pid)}" aria-label="${esc(x.nome + (sc ? ", " + sc.nome.toLowerCase() : "") + ", " + fmFin(w) + ". Tocca per " + (apr ? "chiudere" : "aprire") + " i dettagli.")}"><span class="fl-dv-o">${esc(A.fmt(w.da))}<small>${esc("–" + A.fmt(w.a))}</small></span><span class="fl-dv-t"><b>${esc(x.nome)}</b>${pill}${ver ? `<small class="fl-dv-ve">${esc(ver)}</small>` : ""}${chip || chipF ? `<span class="fl-dv-chs">${chipF}${chip}</span>` : ""}${chi}${fo}${avv}</span><i class="fl-dv-chv" aria-hidden="true"></i></button><div class="fl-dv-p" id="${esc(pid)}"${apr ? "" : " hidden"}>${sezScatto}${sezFac}${sezReg}${sezQ}${az}</div></div></li>`;
}
function htmlDoveLista(d, ms, aperti, generica) {
  const lista = doveScattare(d); if (!lista.length) return "";
  const t = Number.isFinite(ms) ? ms : Date.now(), ad = O.dataIst(t) === d ? adessoIndia(t) : null;
  const ord = lista.slice().sort((a, b) => daMin(a) - daMin(b) || a.nome.localeCompare(b.nome, "it")), righe = ord.map(x => rigaDove(x, d, ad, aperti, generica));
  if (ad !== null) { let k = ord.findIndex(x => daMin(x) > ad); if (k < 0) k = ord.length; righe.splice(k, 0, `<li class="fl-dv-ora" role="status"><span class="fl-dv-rail" aria-hidden="true"><i></i></span><span class="fl-dv-oraT"><b>Adesso</b>${esc(A.fmt(Math.floor(ad)))}</span></li>`); }
  return `<ul class="fl-dv" data-dv-lista>${righe.join("")}</ul>`;
}
function widgetDove(d, I, ms, aperti, generica) {
  const lista = htmlDoveLista(d, ms, aperti, generica); if (!lista) return "";
  return accordion("dove", "Dove scattare", esc(sintesiDove(d, ms)), lista + `<p class="fs-nota">Il momento viene dalla ricerca sui luoghi, l'orario dal Sole del posto. Tocca un luogo per aprirlo. Regole e orari vengono da fonti pubbliche e gli orientamenti delle facciate da mappe: riconfermali sul posto.</p>`, aperti, "fl-dove", "data-dv-sint");
}
/* ---------- v133 · «Le tue pose»: 5-6 impostazioni possibili per la luce di questo momento (Z7 II), con il filtro ND scelto in Attrezzatura ---------- */
function datiPose(d, luogo, minuti, gps, opz) {
  if (!X || !X.pose) return null; const c = cit(luogo, gps), mo = c ? A.momento(c[0], c[1], d, minuti, O.TZ) : null; if (!mo) return null;
  const P = X.pose({ sole: mo.sole, luna: mo.luna, nd: !!(opz && opz.nd), ndFattore: opz && opz.ndFattore }); if (!P || !P.pose.length) return null;
  return Object.assign(P, { d, luogo, minuti, gps });
}
const sintesiPose = P => P ? P.pose.length + " impostazioni · " + P.nome + " · " + P.pose[0].nome + " " + P.pose[0].valori.f + " " + P.pose[0].valori.t : "";
function righePose(P) {
  return `<ul class="fl-ps" data-ps-lista>${P.pose.map(s => {
    const iso = s.valori.iso.replace("ISO ", ""), extra = [s.cavalletto ? "con cavalletto" : "a mano", s.nd ? "ND ×" + s.nd.fattore : "", s.rumore ? s.rumore.nome.toLowerCase() : ""].filter(Boolean).join(" · ");
    return `<li><button type="button" class="fl-ps-b" data-pose="${s.scen}" aria-label="${esc(s.nome + ": diaframma " + s.valori.f + ", tempo " + s.valori.t + ", ISO " + iso + ". Tocca per vedere i dettagli.")}"><span class="fl-ps-n">${esc(s.nome)}</span><span class="fl-ps-v"><b>${esc(s.valori.f)}</b><b>${esc(s.valori.t)}</b><b class="${s.rumore ? "rum l" + s.rumore.liv : ""}">ISO ${esc(iso)}</b></span><small>${esc(extra)}</small></button></li>`;
  }).join("")}</ul>`;
}
const etichettaPoseGiorno = (d, ms) => O.dataIst(Number.isFinite(ms) ? ms : Date.now()) === d ? "Adesso · " : dataIt(d) + " · ";   // «Adesso» solo se guardi oggi: per un altro giorno si dice quale
const quandoPose = (P, etichetta) => (etichetta || "") + nomeLuogo(P.luogo) + " · " + A.fmt(P.minuti) + " · " + P.nome;
function widgetPoseNuovo(d, luogo, minuti, gps, opz, aperti, etichetta) {
  const P = datiPose(d, luogo, minuti, gps, opz); if (!P) return "";
  const a = X.ATTREZZATURA, st = X.stelleTabella(), tab = P.fascia === "notte" ? `<div class="fl-t"><b>Stelle · ${esc(a.corpo.nome)}</b>${st.map(o => `<span><em>${esc(o.nome.split(" f/")[0])}</em><b>${esc(X.fmtPosa(o.npf))}</b></span>`).join("")}</div>` : "";
  const quando = `<p class="fl-ps-q" data-ps-q>${esc(quandoPose(P, etichetta))}</p>`;
  return accordion("pose", "Le tue pose", esc(sintesiPose(P)), quando + righePose(P) + tab + `<p class="fs-nota">Punti di partenza per la Z7 II (45 MP): si aggiustano guardando lo schermo.</p>`, aperti, "fl-pose", "data-ps-sint");
}
function widgetPose() {
  if (!X) return "";
  const a = X.ATTREZZATURA, st = X.stelleTabella(), nd = [[2, 1 / 125], [64, 1 / 125], [1000, 1 / 125], [2000, 1 / 125]];
  return `<section class="fl-w"><h3>Le tue pose</h3>
    <div class="fl-t"><b>Stelle · ${esc(a.corpo.nome)}</b>${st.map(o => `<span><em>${esc(o.nome.split(" f/")[0])}</em><b>${esc(X.fmtPosa(o.npf))}</b></span>`).join("")}</div>
    <div class="fl-t"><b>ND · da 1/125 s</b>${nd.map(([fa, t]) => `<span><em>ND ${fa}</em><b>${esc(X.fmtPosa(X.conND(t, fa)))}</b></span>`).join("")}</div>
    <p class="fl-leg"><span>${a.obiettivi.map(o => esc(o.nome)).join(" · ")} · cavalletto</span></p></section>`;
}
function giorniScelta(oggi) { const t = dateViaggio(); return { lista: t, sel: t.includes(oggi) ? oggi : (oggi < t[0] ? t[0] : t[t.length - 1]) }; }
function selettore(lista, sel, oggi) {   // v137: sel nullo = nessun giorno scelto: e' acceso «Adesso» (la dashboard) e il giorno di oggi ha solo un puntino
  return `<div class="fl-sel" role="tablist" aria-label="Giorno"><button type="button" role="tab" class="fl-ora-ad" data-fl-now aria-selected="${sel === null}" aria-label="Adesso"><small>Adesso</small><b><svg class="i" aria-hidden="true"><use href="#i-orologio"/></svg></b></button>${lista.map(d => `<button type="button" role="tab" data-fl="${d}" aria-selected="${d === sel}"${d === oggi ? ' aria-current="date"' : ""}><small>${esc(dataIt(d).split(" ")[0])}</small><b>${esc(String(+d.slice(8)))}</b></button>`).join("")}</div>`;
}

/* ---------- v137 · dashboard «Adesso»: le informazioni chiave del momento, sopra gli accordion, finche' non scegli un giorno dalle card ----------
   Ogni elemento e' un tasto: porta nell'esperienza che c'era gia' («Il mio scatto» a quel momento, oppure apre l'accordion giusto). */
/* v138 · il cielo (nuvole, visibilita') dalle previsioni di Open-Meteo: solo per le 7 citta' del programma, solo dove c'e' la previsione oraria (circa 16 giorni, serve la rete almeno una volta) */
const meteo = () => root.Meteo && root.Meteo.cielo && root.Meteo.CITTA ? root.Meteo : null;
function cieloDi(luogo, d, minuti) { const Met = meteo(); if (!Met || !Met.CITTA.includes(luogo)) return null; const c = Met.cielo(luogo, d, minuti); return c ? Object.assign({ lettura: Met.letturaCielo(c) }, c) : null; }
function htmlCieloScatto(d, luogo, minuti) {   // una riga in «Il mio scatto»: com'e' il cielo previsto in quel momento (vuota se non c'e')
  const c = cieloDi(luogo, d, minuti); return c && c.lettura ? `<p class="fs-cielo"><b>Cielo previsto:</b> ${esc(c.lettura.titolo)}${c.lettura.dati ? " · " + esc(c.lettura.dati) : ""}</p>` : "";
}
function tesseraCielo(luogo, oggi, min, ms) {
  const Met = meteo(); if (!Met || !Met.CITTA.includes(luogo)) return "";
  const dati = Met.dati ? Met.dati() : null, c = cieloDi(luogo, oggi, min);
  const box = (b, sub) => `<div class="db-t db-w db-cielo" role="group" aria-label="Cielo adesso"><span class="db-e">Cielo adesso</span><b>${esc(b)}</b>${sub.map(s => `<small>${esc(s)}</small>`).join("")}</div>`;
  if (!dati) return box("Non ancora scaricato", ["Serve la rete: si scarica da solo appena c'è."]);
  if (!c || !c.lettura) return box("Previsione oraria non ancora scaricata", ["Si aggiorna alla prossima connessione."]);
  const sub = [c.lettura.dati, c.lettura.testo];
  // il prossimo momento che conta per la luce: alba, tramonto o l'alba di domani
  const cc = cit(luogo), L0 = cc ? A.luce(cc[0], cc[1], oggi, O.TZ) : null, dom = A.dataSuccessiva(oggi), L1 = cc && dom ? A.luce(cc[0], cc[1], dom, O.TZ) : null;
  const ev = [[L0 && L0.alba, "All'alba", oggi], [L0 && L0.tramonto, "Al tramonto", oggi], [L1 && L1.alba, "All'alba di domani", dom]].find(e => Number.isFinite(e[0]) && e[0] > min);
  if (ev) { const k = cieloDi(luogo, ev[2], ev[0]); if (k && k.lettura) sub.push(ev[1] + " (" + A.fmt(ev[0]) + "): " + k.lettura.titolo.toLowerCase() + (k.lettura.dati ? " · " + k.lettura.dati : "")); }
  if (dati && Number.isFinite(dati.ts) && ms - dati.ts > 24 * 3600000 && Met.quandoIst) sub.push("Previsione salvata il " + Met.quandoIst(dati.ts));
  return box(c.lettura.titolo, sub);
}
function partenzaRiga(oggi) {   // v141: prima del viaggio, quanto manca
  const n = O.giorniTra(oggi, O.PARTENZA), t = n <= 0 ? "Si parte oggi" : n === 1 ? "Si parte domani" : "Partenza tra " + n + " giorni";
  return `<p class="db-part">${esc(t)} · ${esc(dataIt(O.PARTENZA))}</p>`;
}
/* v141 · prima del viaggio il meteo di «adesso» non c'e' (le previsioni salvate sono solo quelle dei giorni del viaggio): si mostra quello del primo giorno, all'alba e al tramonto */
function tesseraCieloAnteprima(luogo, d) {
  const Met = meteo(); if (!Met || !Met.CITTA.includes(luogo)) return "";
  const dati = Met.dati ? Met.dati() : null, c = cit(luogo), L = c ? A.luce(c[0], c[1], d, O.TZ) : null; if (!L) return "";
  const et = "Cielo previsto · " + dataIt(d) + " · " + luogo, box = (b, sub) => `<div class="db-t db-w db-cielo" role="group" aria-label="Cielo previsto"><span class="db-e">${esc(et)}</span><b>${esc(b)}</b>${sub.map(s => `<small>${esc(s)}</small>`).join("")}</div>`;
  if (!dati) return box("Non ancora scaricato", ["Serve la rete: si scarica da solo appena c'è."]);
  const al = Number.isFinite(L.alba) ? cieloDi(luogo, d, L.alba) : null, tr = Number.isFinite(L.tramonto) ? cieloDi(luogo, d, L.tramonto) : null;
  if (!(al && al.lettura) && !(tr && tr.lettura)) return box("Non ancora disponibile", [Met.disponibileDa ? "La previsione per questo giorno arriva dal " + Met.disponibileDa(d) + "." : "La previsione per questo giorno non è ancora disponibile."]);
  const riga = (n, m, k) => k && k.lettura ? n + " (" + A.fmt(m) + "): " + k.lettura.titolo.toLowerCase() + (k.lettura.dati ? " · " + k.lettura.dati : "") : "";
  return box((tr && tr.lettura ? tr : al).lettura.titolo, [riga("Alba", L.alba, al), riga("Tramonto", L.tramonto, tr), (tr && tr.lettura ? tr : al).lettura.testo].filter(Boolean));
}
function htmlDashboard(ms, d, generica) {
  const t = Number.isFinite(ms) ? ms : Date.now(), oggi = O.dataIst(t), luogo = cittaAdesso(d, t), c = cit(luogo); if (!c) return "";
  const prima = oggi < dateViaggio()[0];   // v141: prima della partenza e' un'anteprima: Delhi com'e' adesso
  const ad = adessoIndia(t), min = Math.floor(ad), mo = A.momento(c[0], c[1], oggi, min, O.TZ), L = luceViaggio(oggi) || A.luce(c[0], c[1], oggi, O.TZ); if (!mo || !L) return "";
  const due = L.cittaMattina && L.cittaMattina !== L.cittaSera, diM = due ? L.cittaMattina + " " : "", diS = due ? L.cittaSera + " " : "";
  const gBar = { mattina: L.alba != null ? { alba: L.alba, blu: L.bluMattina, oro: L.oroMattina } : null, sera: L.tramonto != null ? { tramonto: L.tramonto, oro: L.oroSera, blu: L.bluSera, buio: L.notteInizio } : null };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "";
  const tile = (et, val, sub, attr, mod) => `<button type="button" class="db-t${mod ? " " + mod : ""}" ${attr}><span class="db-e">${esc(et)}</span><b>${esc(val)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
  // la luce adesso e tra quanto cambia
  const p = prossimiEventi(t, luogo, null, true), e = p && p.eventi[0], q = p && p.eventi[1];
  let tra = "";
  if (e) {
    const lv = luceViaggio(e.data), le = lv ? (e.m % 1440 < 720 ? lv.cittaMattina : lv.cittaSera) : luogo;
    const corpo = `<span class="db-tra-n">${esc(fmtTra(e.tra))}</span><span class="db-tra-t">${esc(e.t)} · ${esc(e.alle)}${due ? " · " + esc(le) : ""}</span>${q ? `<small>poi ${esc(q.t)} ${esc(q.alle)}</small>` : ""}`;
    tra = giorniDi(le).includes(e.data) ? `<button type="button" class="db-tra" data-db-scatto data-db-l="${esc(le)}" data-db-g="${e.data}" data-db-o="${e.minuto}" aria-label="${esc(fmtTra(e.tra) + ": " + e.t + " alle " + e.alle + ". Tocca per vedere le condizioni a quell'ora.")}">${corpo}</button>` : `<div class="db-tra" role="status">${corpo}</div>`;
  }
  const hero = `<section class="db-h"><p class="db-e">${prima ? "Anteprima · " + esc(nomeLuogo(luogo)) + " adesso" : "Adesso · " + esc(nomeLuogo(luogo))} · ${esc(A.fmt(min))}</p><b class="db-luce">${esc(cap(mo.luceNome))}</b><div class="db-bar">${barraLuce(gBar, segnoOra(ad), 0)}</div>${tra}${prima ? partenzaRiga(oggi) : ""}</section>`;
  // Sole, Luna, tramonto, stelle
  const so = mo.sole, lu = mo.luna, ill = Math.round(lu.illum * 100);
  const tSole = tile("Sole", so.sopra ? gradi(so.alt) : "Sotto", so.sopra ? "verso " + so.punto + " · sopra l'orizzonte" : gradi(-so.alt) + " sotto l'orizzonte", "data-db-scatto");
  const gl = prima ? null : (giorno(d) || {}).luna, tLuna = tile("Luna", (gl ? pct(gl.illum) : ill + "%"), (gl ? gl.nome : lu.nome) + " · " + (lu.sopra ? "alta " + gradi(Math.max(0, lu.alt)) : "sotto l'orizzonte"), 'data-db-acc="luce"');   // la percentuale e' quella dell'accordion «Luce, Luna e stelle» (stesso giorno), l'altezza e' di adesso
  const tTram = tile(L.tramonto != null && min < L.tramonto ? "Tramonto" + (due ? " " + L.cittaSera : "") : "Alba", A.fmt(L.tramonto != null && min < L.tramonto ? L.tramonto : (L.alba != null ? L.alba : 0)), [L.alba != null && L.tramonto != null && min < L.tramonto ? "alba " + diM + A.fmt(L.alba) : "", L.oroSera ? "dorata " + fmR(L.oroSera) : ""].filter(Boolean).join(" · "), 'data-db-acc="luce"');
  const cs = cit(L.cittaSera) || c, C = A.stelle(cs[0], cs[1], oggi, O.TZ), qs = C && C.senzaLuna, [da, aa] = C ? (qs || C.buio) : [null, null];
  const tStelle = C ? tile("Stelle", A.fmt(da) + "–" + fm(aa), qs ? "senza Luna" : "con Luna", 'data-db-acc="luce"') : "";
  // che scena conviene adesso (e i numeri, per chi ha la Z7 II)
  const scen = scenarioPerMomento({ luce: mo.luce, lunaSopra: lu.sopra, lunaDati: lu }), nomeSc = nomeScena(scen);
  let subSc = "Tocca per i consigli";
  if (X && X.consiglio) {
    const r = X.consiglio(scen, { setup: generica ? "tel" : "z7", cavalletto: true, sole: so, luna: lu });
    if (r && r.valori && !generica) subSc = r.valori.f + " · " + r.valori.t + " · " + r.valori.iso;
    else if (r && r.contesto) subSc = r.contesto.testo;
  }
  const tScena = nomeSc ? tile("Adesso conviene", nomeSc, subSc, `data-db-scatto data-db-s="${scen}"`, "db-w") : "";
  const dove = sintesiDove(d, t), lista = doveScattare(d);
  const tDove = lista.length ? tile("Dove scattare", dove, O.dataIst(t) === d ? "" : dataIt(d), 'data-db-acc="dove"', "db-w") : "";
  return `<div class="db" data-db data-db-g="${d}" aria-label="Adesso, in sintesi">${hero}<div class="db-g">${tSole}${tLuna}${tTram}${tStelle}</div>${tScena}${prima ? tesseraCieloAnteprima(luogo, d) : tesseraCielo(luogo, oggi, min, t)}${tDove}</div>`;
}
/* ---------- v146 · «Simulazione»: dove sta il Sole, come cadono le ombre e quali facce sono in luce, ora per ora, per un luogo ----------
   Pianta dall'alto, NON in scala: le facce sono disegnate dove guardano (la forma dell'edificio non la conosciamo), il Sole sta sull'anello nella sua direzione, l'ombra va dalla parte opposta e la sua lunghezza e' un multiplo dell'altezza (che non conosciamo).
   Per i luoghi senza orientamento si vedono solo Sole e ombra. */
const SIM = { C: 150, R: 112 };
const SIM_PAROLE = { frontale: "luce frontale", trequarti: "luce di tre quarti", radente: "luce radente", ombra: "in ombra", basso: "Sole quasi all'orizzonte: luce debole", buio: "Sole sotto l'orizzonte" };
const simN1 = n => String(Math.round(n * 10) / 10).replace(".", ",");
function simulazione(id, d, minuti) {
  const l = luogoPerId(id); if (!l || !Number.isFinite(minuti)) return null;
  const mo = A.momento(l.coord[0], l.coord[1], d, minuti, O.TZ); if (!mo) return null;
  const F0 = FACCIATE[id], s = mo.sole, alt = s.alt;
  const facce = F0 ? F0.facce.map(([nome, az], k) => { const lf = luceFaccia(s, az); return { nome, az, k, stato: lf.id, delta: lf.delta }; }) : [];
  const ombra = alt > 2 ? { az: (s.az + 180) % 360, punto: A.puntoCardinale((s.az + 180) % 360), rapporto: 1 / Math.tan(alt * Math.PI / 180) } : null;
  return { id, nome: l.nome, d, minuti, ora: A.fmt(minuti), luceNome: mo.luceNome, sole: { az: s.az, alt, punto: s.punto, sopra: !!s.sopra }, ombra, facce, orient: F0 ? { tol: F0.tol, vista: !!F0.vista, nota: notaOrientamento(F0), base: F0.base } : null };
}
function stricciaSim(id, d) {   // la giornata a strisce: luce sulla faccia principale (se c'e' l'orientamento) oppure fasi della luce
  const l = luogoPerId(id); if (!l) return [];
  const F0 = FACCIATE[id], seq = [], passo = F0 ? 5 : 10;
  if (F0) for (const p of campioniFaccia(id, d, 0, 1435, 0)) seq.push({ m: p.m, c: "st-" + p.c });
  else for (let m = 0; m < 1440; m += passo) { const mo = A.momento(l.coord[0], l.coord[1], d, m, O.TZ); if (mo) seq.push({ m, c: "lc-" + (FASE_PUNTO[mo.luceNome] || "d") }); }
  const out = []; let cur = null;
  for (const s of seq) { if (cur && cur.c === s.c) cur.a = s.m + passo; else { if (cur) out.push(cur); cur = { c: s.c, da: s.m, a: s.m + passo }; } } if (cur) out.push(cur);
  return out;
}
function htmlStrisciaSim(id, d, minuti) {
  const seg = stricciaSim(id, d), pn = m => Math.max(0, Math.min(100, m / 1440 * 100)), F0 = FACCIATE[id];
  const ore = [3, 6, 9, 12, 15, 18, 21].map(o => `<span style="left:${pn(o * 60).toFixed(2)}%">${o}</span>`).join("");
  const leg = F0 ? [["frontale", "frontale"], ["trequarti", "di tre quarti"], ["radente", "radente"], ["ombra", "in ombra"], ["basso", "Sole basso"], ["buio", "notte"]].map(([c, t]) => `<span><i class="sim-s st-${c}"></i>${esc(t)}</span>`).join("") : [["d", "giorno"], ["o", "dorata"], ["b", "blu"], ["nt", "notte"]].map(([c, t]) => `<span><i class="sim-s lc-${c}"></i>${esc(t)}</span>`).join("");
  return `<div class="sim-str" role="img" aria-label="${esc(F0 ? "Luce sulla faccia principale durante la giornata" : "Luce durante la giornata")}">${seg.map(s => `<i class="sim-s ${s.c}" style="left:${pn(s.da).toFixed(2)}%;width:${(pn(Math.min(1440, s.a)) - pn(s.da)).toFixed(2)}%"></i>`).join("")}<i class="sim-segno" style="left:${pn(minuti).toFixed(2)}%"></i></div><div class="sim-ore" aria-hidden="true">${ore}</div><p class="sim-leg">${leg}</p>`;
}
function svgSim(S) {
  const C = SIM.C, R = SIM.R, rad = Math.PI / 180, pt = (az, r) => [C + r * Math.sin(az * rad), C - r * Math.cos(az * rad)], n = v => v.toFixed(1);
  let g = `<circle class="sim-an" cx="${C}" cy="${C}" r="${R}"/><circle class="sim-an2" cx="${C}" cy="${C}" r="${R / 2}"/>`;
  for (const [t, az] of [["N", 0], ["E", 90], ["S", 180], ["O", 270]]) { const [x, y] = pt(az, R + 17); g += `<text class="sim-pt" x="${n(x)}" y="${n(y + 4)}" text-anchor="middle">${t}</text>`; }
  if (S.ombra) { const len = Math.min(R - 24, 22 + 13 * S.ombra.rapporto), [ex, ey] = pt(S.ombra.az, len); g += `<line class="sim-om" x1="${C}" y1="${C}" x2="${n(ex)}" y2="${n(ey)}"/><circle class="sim-om-p" cx="${n(ex)}" cy="${n(ey)}" r="4"/>`; }
  for (const fc of S.facce) {
    const [px, py] = pt(fc.az, 40), vx = Math.cos(fc.az * rad) * 30, vy = Math.sin(fc.az * rad) * 30, [lx, ly] = pt(fc.az, 66);
    g += `<line class="sim-f ${fc.stato}" x1="${n(px + vx)}" y1="${n(py + vy)}" x2="${n(px - vx)}" y2="${n(py - vy)}"/><text class="sim-fn" x="${n(lx)}" y="${n(ly + 4)}" text-anchor="middle">${esc(fc.nome.split(",")[0])}</text>`;
  }
  g += `<circle class="sim-c" cx="${C}" cy="${C}" r="4"/>`;
  const [sx, sy] = pt(S.sole.az, R);
  if (S.sole.sopra) { const [tx, ty] = pt(S.sole.az, R - 26); g += `<line class="sim-rg" x1="${n(sx)}" y1="${n(sy)}" x2="${C}" y2="${C}"/><circle class="sim-sole" cx="${n(sx)}" cy="${n(sy)}" r="11"/><text class="sim-alt" x="${n(tx)}" y="${n(ty + 4)}" text-anchor="middle">${Math.round(S.sole.alt)}°</text>`; }
  else g += `<circle class="sim-sole sotto" cx="${n(sx)}" cy="${n(sy)}" r="9"/>`;
  const lab = "Pianta dall'alto: " + (S.sole.sopra ? "il Sole è a " + S.sole.punto + ", " + Math.round(S.sole.alt) + "° sopra l'orizzonte" : "il Sole è sotto l'orizzonte") + (S.ombra ? ", le ombre vanno verso " + S.ombra.punto : "");
  return `<svg class="sim-svg" viewBox="0 0 300 300" role="img" aria-label="${esc(lab)}">${g}</svg>`;
}
/* ---------- v155 · la mappa del luogo: strade, edifici, Sole, ombre, punti di vista, GPS ---------- */
const haMappa = id => !!(root.MAPPE && root.MAPPE[id] && root.Mappa);
const mappaPronta = id => { if (!haMappa(id)) return null; const md = root.MODELLI3D && root.MODELLI3D[id]; try { return root.Mappa.prepara(root.MAPPE[id], md && Array.isArray(md.centro) ? md.centro : null); } catch { return null; } };
const corpiDi = id => { const md = root.MODELLI3D && root.MODELLI3D[id]; try { return md && root.Modello3D ? root.Modello3D.corpiLocali(md) : []; } catch { return []; } };
function lucePunto(p, sole) {   // dal punto di vista, guardando il monumento: dov'e' il Sole rispetto a te
  if (!sole || !(sole.alt > 2)) return sole && sole.alt > -0.833 ? "Sole quasi all'orizzonte: luce debole" : "Sole sotto l'orizzonte";
  const rel = ((sole.az - p.guardaVerso + 540) % 360) - 180, a = Math.abs(rel);
  if (a <= 45) return "Sole di fronte a te: controluce sul monumento";
  if (a >= 135) return "Sole alle tue spalle: il monumento è in piena luce";
  return rel > 0 ? "Sole sulla destra: luce di lato" : "Sole sulla sinistra: luce di lato";
}
const mappaGenerica = id => { const l = luogoPerId(id); return l && root.Mappa && root.Mappa.generica ? root.Mappa.generica(l.coord, l.precisione) : null; };
/* la mappa da disegnare: la piantina offline (6 monumenti) oppure, con internet, una mappa vuota su cui vanno le tessere di OpenStreetMap */
const mappaSim = (id, opz) => mappaPronta(id) || (opz && opz.rete ? mappaGenerica(id) : null);
const haMappaSim = (id, rete) => !!(mappaPronta(id) || (rete && mappaGenerica(id)));
function statoLucePunto(p, sole) {   /* dove sta il Sole rispetto a chi guarda il monumento da p */
  if (!sole || !(sole.alt > 2)) return sole && sole.alt > -0.833 ? "basso" : "buio";
  const rel = ((sole.az - p.guardaVerso + 540) % 360) - 180, a = Math.abs(rel);
  return a <= 45 ? "contro" : a >= 135 ? "spalle" : rel > 0 ? "destra" : "sinistra";
}
const LUCE_PUNTO = { contro: "Sole di fronte a te: controluce sul monumento", spalle: "Sole alle tue spalle: il monumento è in piena luce", destra: "Sole sulla destra: luce di lato", sinistra: "Sole sulla sinistra: luce di lato", basso: "Sole quasi all'orizzonte: luce debole", buio: "Sole sotto l'orizzonte" };
const LUCE_BREVE = { contro: "controluce", spalle: "Sole alle spalle", destra: "luce da destra", sinistra: "luce da sinistra", basso: "Sole quasi all'orizzonte", buio: "Sole sotto l'orizzonte" };
function lucePunto(p, sole) { return LUCE_PUNTO[statoLucePunto(p, sole)]; }
function frazionePunto(id, i) {   /* dove sta il punto di vista i sulla mappa intera: frazioni 0..1 con l'origine in alto a sinistra (fuori raggio: tenuto sul bordo, come il segnaposto) */
  const mp = mappaPronta(id), p = mp && mp.pv[i]; if (!p) return null; let x = p.x, y = p.y; const R = mp.R;
  if (Math.abs(x) > R * .93 || Math.abs(y) > R * .93) { const s = R * .9 / Math.max(Math.abs(x), Math.abs(y)); x *= s; y *= s; }
  return { fx: (x + R) / (2 * R), fy: (R - y) / (2 * R) };
}
function zoomIniziale(id) {   /* la mappa si apre ingrandita sul monumento (che occupa circa due terzi della cornice); «mappa intera» la mostra tutta. Senza monumento: tutta l'area */
  const mp = mappaPronta(id); if (!mp) return 1; const e = root.Mappa.raggiVista(mp, corpiDi(id)).monumento; if (!(e > 0)) return 1;
  const z = Math.round(Math.min(6, Math.max(1, mp.R / (1.5 * Math.max(e, 40)))) * 10) / 10, f = mp.pv && mp.pv.length ? frazionePunto(id, 0) : null;
  const d = f ? Math.max(Math.abs(f.fx - .5), Math.abs(f.fy - .5)) : 0;   // v176: il punto di vista 1 si vede all'apertura
  return d > .45 / z ? Math.max(1, Math.floor(.45 / d * 10) / 10) : z;
}
function svgDiMappa(id, mp, S, opz) {
  const corpi = corpiDi(id), senza3d = !corpi.length, RV = root.Mappa.raggiVista(mp, corpi);   // v158: dove non c'e' il modello 3D si mostrano le facce come nella pianta di prima (barrette colorate), fuori dal contorno del monumento
  return root.Mappa.svg(mp, corpi, S.sole, { pv: Number.isInteger(opz.pv) ? opz.pv : undefined, gps: opz.gps, facce: mp.generica || senza3d ? S.facce : null, raggioFacce: RV.monumento, sfondo: !mp.generica });
}
function svgMappaSolo(id, d, minuti, opz) {   /* solo il disegno sopra (Sole, ombre, facce, punti): e' l'unica cosa che cambia quando muovi l'ora */
  opz = opz || {}; const mp = mappaSim(id, opz), S = mp && simulazione(id, d, minuti); return mp && S ? svgDiMappa(id, mp, S, opz) : "";
}
function htmlTessere(mp) {
  const T = root.Mappa.tessere(mp.origine, mp.R); if (!T) return "";
  const R = mp.R, im = T.tessere.map(t => `<image class="tl" href="${esc(t.url)}" x="${t.e.toFixed(2)}" y="${(-t.n).toFixed(2)}" width="${(t.w + .6).toFixed(2)}" height="${(t.w + .6).toFixed(2)}" preserveAspectRatio="none"/>`).join("");
  return `<svg class="sim-tl" viewBox="${-R} ${-R} ${2 * R} ${2 * R}" aria-hidden="true"><rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" fill="#E8E1D0"/>${im}</svg>`;
}
function htmlCornice(id, mp, S, opz) {
  const Mp = root.Mappa, sc = Mp.scala(mp.R, 340, 1), ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  return `<div class="dmap-in sim-fr" data-sim-cornice data-raggio="${mp.R}"><div class="dmap-z">${mp.generica ? htmlTessere(mp) : ""}${svgDiMappa(id, mp, S, opz)}</div><div class="sim-nord" aria-hidden="true"><svg viewBox="0 0 24 34"><path d="M12 2L19 18H5Z" fill="#121212"/><text x="12" y="31" text-anchor="middle" font-size="12" font-weight="700" fill="#121212">N</text></svg></div><div class="sim-scala" data-sim-scala aria-hidden="true"><span>${esc(sc.testo)}</span><i style="width:${sc.px.toFixed(1)}px"></i></div>${mp.generica ? `<div class="sim-attr">© OpenStreetMap</div>` : ""}<div class="dmap-zc" role="group" aria-label="Zoom della mappa"><button type="button" data-zm="piu" aria-label="Ingrandisci">${ic("piu")}</button><button type="button" data-zm="meno" aria-label="Riduci" disabled>${ic("meno")}</button><button type="button" data-zm="reset" aria-label="Mappa intera">${ic("inquadra")}</button></div></div>`;
}
function htmlMappa(id, d, minuti, opz) {
  opz = opz || {}; const mp = mappaSim(id, opz), S = mp && simulazione(id, d, minuti); if (!mp || !S) return "";
  const corpi = corpiDi(id), stima = corpi.some(c => c.stimato), senzaH = !mp.generica && mp.edifici.some(e => e.height === null || e.height === undefined);
  const leg = mp.generica
    ? `<p class="sim-nd">Mappa di OpenStreetMap (serve internet). L'altezza degli edifici non la so: le ombre non sono disegnate, la loro lunghezza la trovi scritta qui sotto.</p><p class="sim-nd" data-sim-offline hidden>Le tessere della mappa non si caricano: restano il Sole e le facce.</p>`
    : `<p class="sim-leg2"><span><i class="lg lg-l"></i>lato al Sole</span><span><i class="lg lg-o"></i>lato in ombra</span><span><i class="lg lg-s"></i>ombra a terra</span>${stima ? `<span><i class="lg lg-b"></i>altezza stimata</span>` : ""}</p>${senzaH ? `<p class="sim-nd">Gli edifici intorno senza altezza nota non hanno ombra.</p>` : ""}${(mp.avvertenze || []).map(x => `<p class="sim-nd">${esc(x)}</p>`).join("")}`;
  return `<div class="sim-fig sim-map">${htmlCornice(id, mp, S, opz)}</div>${leg}<p class="sim-ora" data-sim-ora>${htmlSimOra(id, d, minuti)}</p>`;
}
/* i punti di vista: li scegli tu. Per ognuno: i dati (distanza, direzione, accesso, fonte) e, calcolato, dove sta il Sole rispetto a te che guardi il monumento */
function htmlPunti(id, d, minuti, opz) {
  const mp = mappaPronta(id), S = simulazione(id, d, minuti); if (!mp || !S || !mp.pv.length) return "";
  const sel = opz && Number.isInteger(opz.pv) && opz.pv >= 0 && opz.pv < mp.pv.length ? opz.pv : -1, Mo = motore();
  const li = mp.pv.map((p, i) => {
    const on = i === sel, lk = Mo && Mo.linkMappa ? Mo.linkMappa(p.punto[0], p.punto[1], 18) : null, st = statoLucePunto(p, S.sole), stimato = /stimat/i.test((p.note || "") + " " + (p.fonte || ""));
    const det = on ? `<div class="sim-pvd">${p.cosa_si_vede ? `<p>${esc(p.cosa_si_vede)}</p>` : ""}<p><b>${esc(LUCE_PUNTO[st])}</b></p>${p.luce ? `<p>Luce migliore, secondo la fonte: ${esc(p.luce)}</p>` : ""}${p.note ? `<p>${esc(p.note)}</p>` : ""}${lk ? `<a class="sim-go" href="${esc(lk)}">Indicazioni fin qui</a>` : ""}${p.fonte ? `<small>Fonte: ${esc(p.fonte)}</small>` : ""}</div>` : "";
    return `<li><button type="button" class="sim-pvb" data-sim-pvl="${i}" aria-pressed="${on}"><span class="sim-pvn">${i + 1}</span><span class="sim-pvt"><b>${esc(p.nome)}</b><small>a ${Math.round(p.dist)} m · da ${esc(root.Mappa.punto(p.daAz))} · ${esc(p.accesso)}${stimato ? " · posizione stimata" : ""}</small><small class="sim-lp">${esc(LUCE_BREVE[st])}</small></span></button>${det}</li>`; }).join("");
  return `<section class="sim-pvs"><h4 class="sim-h">Punti di vista</h4><p class="sim-nd">Li scegli tu. L'etichetta colorata sotto il nome è un calcolo: dice dove sta il Sole rispetto a te che guardi il monumento da lì, a quest'ora. Non è un giudizio sul posto.</p><ul class="sim-pvl">${li}</ul></section>`;
}
function scena3d(id) {   // il modello 3D con, se c'e' la mappa: il terreno a colori (strade, acqua, verde) e gli edifici intorno di cui si conosce l'altezza (con ombra)
  const md = root.MODELLI3D && root.MODELLI3D[id]; if (!md) return null; const mp = mappaPronta(id), Mp = root.Mappa;
  if (!mp) return { dati: md, discoMin: 0, terreno: null, contesto: 0 };
  const grezzi = (root.MAPPE[id].edifici || []).filter(e => e && Array.isArray(e.vertici) && e.vertici.length >= 3 && e.height > 0), dist = e => { const L = Mp.loc(e.vertici[0], md.centro); return Math.hypot(L[0], L[1]); };
  const ctx = grezzi.slice().sort((a, b) => dist(a) - dist(b)).slice(0, 60).map((e, i) => ({ nome: e.nome || "Edificio " + (i + 1), forma: "prisma", vertici: e.vertici, min_height: 0, height: e.height, contesto: true, affidabilita: "OSM", fonte: "mappa" }));
  const e = Mp.raggiVista(mp, corpiDi(id)).monumento, Rt = Math.max(90, Math.min(260, e * 2.4)), ter = Mp.terreno(mp, { N: 640, R: Rt });   // v155: il terreno e' largo in proporzione al monumento
   return { dati: Object.assign({}, md, { corpi: md.corpi.concat(ctx) }), discoMin: ter.R * 1.02, terreno: ter, contesto: ctx.length };
}
const ha3D = id => !!(root.MODELLI3D && root.MODELLI3D[id]);
function htmlSimOra(id, d, minuti) {
  const S = simulazione(id, d, minuti); if (!S) return "";
  const so = S.sole, sole = so.sopra ? "Sole a " + so.punto + ", " + Math.round(so.alt) + "° sopra l'orizzonte" : "Sole sotto l'orizzonte";
  return `<b>${esc(S.ora)}</b><span>${esc(cap1(S.luceNome))} · ${esc(sole)}</span>`;
}
function htmlSimFig(id, d, minuti, vista, opz) {
  const S = simulazione(id, d, minuti); if (!S) return `<p class="fs-nota">Nessun dato per questo momento.</p>`;
  if (vista === "3d" && ha3D(id)) return `<div class="sim-fig"><canvas class="sim-cv" data-sim-cv width="340" height="272" role="img" aria-label="${esc("Modello 3D di " + S.nome + ", con il Sole e le ombre alle " + S.ora)}"></canvas></div><div class="sim-gira"><button type="button" data-sim-gira="-30" aria-label="Gira il modello a sinistra">⟲</button><small>Trascina per girare · N = Nord · ● = da dove viene il Sole</small><button type="button" data-sim-gira="30" aria-label="Gira il modello a destra">⟳</button></div><p class="sim-ora" data-sim-ora>${htmlSimOra(id, d, minuti)}</p>`;
  { const m = htmlMappa(id, d, minuti, opz); if (m) return m; }
  if (opz && opz.rete === false && !haMappa(id)) return `<div class="sim-fig">${svgSim(S)}</div><p class="sim-nd">Senza internet la mappa non c'è: ecco la pianta con il Sole e le facce.</p><p class="sim-ora" data-sim-ora>${htmlSimOra(id, d, minuti)}</p>`;
  return `<div class="sim-fig">${svgSim(S)}</div><p class="sim-ora" data-sim-ora>${htmlSimOra(id, d, minuti)}</p>`;
}
function htmlSimDet(id, d, minuti, generica, opz) {
  const S = simulazione(id, d, minuti); if (!S) return "";
  const x = doveScattare(d).find(y => y.id === id), w = x && x.finestre[0], so = S.sole, vista = !!(S.orient && S.orient.vista), pre = vista ? "Direzione di vista" : "Faccia";
  const rap = S.ombra ? S.ombra.rapporto : null;
  const omOld = S.ombra ? "Le ombre vanno verso " + S.ombra.punto + " e sono lunghe " + (rap > 10 ? "oltre 10 volte l'altezza" : rap < 1.15 ? "circa quanto l'altezza" : "circa " + simN1(rap) + " volte l'altezza") + "." : so.sopra ? "Sole quasi all'orizzonte: le ombre sono lunghissime." : "Sole sotto l'orizzonte: niente ombre nette.";
  const Hm = root.Mappa && root.Mappa.altezzaMassima ? root.Mappa.altezzaMassima(corpiDi(id)) : 0, om = Hm > 0 && S.ombra ? "Il punto più alto (" + Math.round(Hm) + " m) proietta un'ombra di circa " + Math.round(Hm * rap) + " m verso " + S.ombra.punto + "." : omOld;
  const facce = S.facce.length ? `<ul class="sim-fl">${S.facce.map(fc => `<li><i class="sim-sw ${fc.stato}"></i><span><b>${esc(pre)} ${esc(fc.nome)}</b> · ${esc(SIM_PAROLE[fc.stato])}</span></li>`).join("")}</ul>` : `<p class="sim-nd">Per questo luogo non c'è un orientamento da mostrare (nessuna facciata unica, oppure non ancora misurato): vedi il Sole e le ombre, ma non quali facce sono in luce.</p>`;
  const dentro = w && minuti >= w.da && minuti <= w.a, v = w ? verdettoFascia(id, d, w) : null;
  const fascia = w ? `<p class="sim-fa">Fascia consigliata <b>${esc(fmFin(w))}</b>${dentro ? " · ci sei dentro" : ""}</p>` : "";
  const verd = v ? `<p class="fl-dv-vd ${v.esito}">${esc(v.testo)}</p>` : "";
  const nota = S.orient ? `<p class="fs-nota">${esc(notaOrientamento(FACCIATE[id]))}. Disegno schematico: le facce sono dove guardano, non in scala.</p>` : `<p class="fs-nota">Disegno schematico, non in scala: l'altezza dell'edificio non è nota, per questo l'ombra è un multiplo dell'altezza.</p>`;
  return `${htmlPunti(id, d, minuti, opz)}${facce}<p class="sim-omt">${esc(om)}</p>${fascia}${verd}<h4 class="sim-h">La giornata</h4>${htmlStrisciaSim(id, d, minuti)}${nota}`;
}
function htmlSimulazione(id, d, minuti, generica, vista, opz) {
  const l = luogoPerId(id), x = doveScattare(d).find(y => y.id === id); if (!l || !x) return "";
  const m = Number.isFinite(minuti) ? Math.min(1435, Math.max(0, Math.round(minuti / 5) * 5)) : (Number.isFinite(x.ora) ? x.ora : 600), sc = scenaDi(x), oggi = O.dataIst(Date.now()) === d;
  const top = `<div class="sim-top"><button type="button" class="sim-x" data-sim-chiudi aria-label="Chiudi la simulazione"><svg class="i" aria-hidden="true"><use href="#i-chiudi"/></svg></button><div class="sim-tit"><b>${esc(l.nome)}</b><small>${esc(dataIt(d))} · ${esc(x.citta || "")}${sc ? " · " + esc(sc.nome) : ""}</small></div></div>`;
  const ctrl = `<div class="sim-ctrl"><input type="range" class="sim-r" data-sim-r min="0" max="1435" step="5" value="${m}" aria-label="Ora in India" aria-valuetext="${esc(A.fmt(m))}"><div class="sim-btns"><button type="button" data-sim-passo="-60">−1 h</button><button type="button" data-sim-passo="60">+1 h</button>${x.finestre[0] ? `<button type="button" data-sim-fascia="${x.ora}">Fascia consigliata</button>` : ""}${oggi ? `<button type="button" data-sim-adesso>Adesso</button>` : ""}</div></div>`;
  const az = `<div class="sim-az">${x.link ? `<a class="sim-go" href="${esc(x.link)}">Indicazioni</a>` : ""}<button type="button" class="sim-sv" data-sim-scatto data-sl="${esc(x.citta)}" data-sg="${d}"${sc ? ` data-ss="${sc.id}"` : ""} data-sid="${esc(id)}">Il mio scatto a quest'ora</button></div>`;
  return `${top}${ha3D(id) ? `<div class="sim-vista" role="group" aria-label="Come vedere il luogo"><button type="button" data-sim-vista="pianta" aria-pressed="${vista !== "3d"}">${haMappa(id) || (opz && opz.rete) ? "Mappa" : "Pianta"}</button><button type="button" data-sim-vista="3d" aria-pressed="${vista === "3d"}">Modello 3D</button></div>` : ""}<div data-sim-fig>${htmlSimFig(id, d, m, vista, opz)}</div>${ctrl}<div data-sim-det>${htmlSimDet(id, d, m, generica, opz)}</div>${az}`;
}
/* ---------- v145 · «Luoghi»: tutti i luoghi del viaggio, divisi per giorno ----------
   Un accordion per giorno (si apre quello di oggi, o il primo se il viaggio non e' cominciato); dentro, i luoghi in ordine di orario con scena e luce. Il tocco porta a «Il mio scatto» a quell'ora (come in «Dove scattare»). */
const giornoLuoghiIniziale = ms => giorniScelta(O.dataIst(Number.isFinite(ms) ? ms : Date.now())).sel;
/* ---------- v159 · «Luoghi»: una dashboard in alto (luce adesso, quali luoghi sono in fascia, quali stanno per arrivarci), icone e segni nelle righe, legenda ----------
   Niente numeri nuovi: la luce, le fasce, le regole e il 3D sono quelli che l'app aveva gia'. Qui si leggono insieme e si mettono in ordine. */
const SCENA_ICONA = { architettura: "edificio", paesaggio: "foglia", strada: "persone", ritratto: "persona" };
const iconaLuogo = x => SCENA_ICONA[SCENA_LUOGO[x.id]] || "sole";
function luDist(a, b) { const R = 6371008.8, r = Math.PI / 180, p1 = a[0] * r, p2 = b[0] * r, dp = p2 - p1, dl = (b[1] - a[1]) * r, h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
const luKm = m => m < 950 ? Math.max(10, Math.round(m / 10) * 10) + " m" : m < 9500 ? String(Math.round(m / 100) / 10).replace(".", ",") + " km" : Math.round(m / 1000) + " km";
function statoFascia(x, ad) {
  const F = (x && x.finestre) || []; if (!F.length || !Number.isFinite(ad)) return { s: "nd" };
  const d = F.find(w => ad >= w.da && ad <= w.a); if (d) return { s: "dentro", fino: d.a, resta: d.a - ad, w: d };
  const p = F.filter(w => w.da > ad).sort((u, v) => u.da - v.da)[0]; if (p) return { s: "dopo", da: p.da, tra: p.da - ad, w: p };
  return { s: "finita", fino: Math.max(...F.map(w => w.a)) };
}
function chipLuogo(x, mo, I) {
  const ic = n => I ? I(n) : "", out = [], F0 = FACCIATE[x.id], rg = REGOLE_LUOGO[x.id], ch = (cl, n, t) => `<span class="lu-ch${cl ? " " + cl : ""}">${n ? ic(n) : ""}${esc(t)}</span>`;
  if (F0 && mo) { const lf = luceFaccia(mo.sole, F0.facce[0][1]).id; out.push(`<span class="lu-ch"><i class="sim-sw ${lf}"></i>${esc(parolaFac(x.id, FAC_BREVE[lf] || ""))}</span>`); }
  if (ha3D(x.id)) out.push(ch("", "cubo", "Modello 3D"));
  if (rg && rg.cav) out.push(ch("lu-av", "avviso", /vietat/.test(rg.cav) ? "cavalletto vietato" : "cavalletto con permesso")); if (rg && rg.drone && /vietat/.test(rg.drone)) out.push(ch("lu-av", "avviso", "drone vietato"));
  return out.join("");
}
function rigaLuogo(x, d, I, ad) {
  const w = x.finestre[0], sc = scenaDi(x), rg = x.regole, ic = n => I ? I(n) : "", ico = iconaLuogo(x);
  if (!w || !x.citta) return `<li><div class="lu-b lu-nd"><span class="lu-l0"><i class="lu-ic">${ic(ico)}</i><span class="lu-o">—</span></span><span class="lu-t"><b>${esc(x.nome)}</b><small>${esc(x.testo || "Nessun consiglio sul momento.")}</small></span></div></li>`;
  const mo = momentoLuogo(x, d), fase = FASE_PUNTO[x.luceNome] || "d", st = Number.isFinite(ad) ? statoFascia(x, ad) : null;
  const riga2 = [sc ? sc.nome : "", x.luceNome ? cap1(x.luceNome) : ""].filter(Boolean).join(" · ");
  const pill = !st ? "" : st.s === "dentro" ? `<span class="lu-st lu-st-si">Adesso</span>` : st.s === "dopo" ? `<span class="lu-st">${esc(fmtTra(st.tra))}</span>` : st.s === "finita" ? `<span class="lu-st lu-st-no">finita</span>` : "";
  const chiuso = rg && rg.chiusoOggi ? `<span class="lu-ch fl-dv-ch-no">${ic("lucchetto")}chiuso questo giorno</span>` : "", chips = pill + chiuso + chipLuogo(x, mo, I);
  const lab = x.nome + (sc ? ", " + sc.nome.toLowerCase() : "") + ", " + fmFin(w) + (st && st.s === "dentro" ? ", in fascia adesso" : "") + ". Tocca per vedere dove sta il Sole e come cadono luce e ombre.";
  return `<li><button type="button" class="lu-b" data-sim="${esc(x.id)}" data-sim-g="${d}" aria-label="${esc(lab)}"><span class="lu-l0"><i class="lu-ic ${fase}">${ic(ico)}</i><span class="lu-o">${esc(A.fmt(w.da))}</span></span><span class="lu-t"><b>${esc(x.nome)}</b>${riga2 ? `<small>${esc(riga2)}</small>` : ""}${chips ? `<span class="lu-chs">${chips}</span>` : ""}</span><i class="lu-chv" aria-hidden="true"></i></button></li>`;
}
const MSG_GPS_LU = { no: "Non riesco a leggere la posizione (controlla i permessi).", fuori: "Sei fuori dall'India: niente distanze." };
function htmlDashLuoghi(ms, generica, I, gps, gpsStato) {
  const t = Number.isFinite(ms) ? ms : Date.now(), oggi = O.dataIst(t), d = giornoLuoghiIniziale(t), live = d === oggi, ic = n => I ? I(n) : "", g = O.perData(d); if (!g) return "";
  const ad = live ? adessoIndia(t) : null, min = live ? Math.floor(ad) : null, cittaOra = live ? ((ad < 720 ? g.mattina : g.sera) || g.sera || g.mattina) : (g.mattina || g.sera), c = cit(cittaOra); if (!c) return "";
  const L = A.luce(c[0], c[1], d, O.TZ), lista = doveScattare(d), mo = live ? A.momento(c[0], c[1], d, min, O.TZ) : null; if (!L || (live && !mo)) return "";
  const gBar = { mattina: L.alba != null ? { alba: L.alba, blu: L.bluMattina, oro: L.oroMattina } : null, sera: L.tramonto != null ? { tramonto: L.tramonto, oro: L.oroSera, blu: L.bluSera, buio: L.notteInizio } : null };
  const prima = oggi < d, etich = live ? "Adesso · " + nomeLuogo(cittaOra) + " · " + A.fmt(min) : (prima ? "Anteprima · " : "Ultimo giorno del viaggio · ") + dataIt(d) + " · " + nomeLuogo(cittaOra);
  let tra = ""; if (live) { const p = prossimiEventi(t, cittaOra), e = p && p.eventi[0], q = p && p.eventi[1]; if (e) { const corpo = `<span class="db-tra-n">${esc(fmtTra(e.tra))}</span><span class="db-tra-t">${esc(e.t)} · ${esc(e.alle)}</span>${q ? `<small>poi ${esc(q.t)} ${esc(q.alle)}</small>` : ""}`; tra = giorniDi(cittaOra).includes(e.data) ? `<button type="button" class="db-tra" data-db-scatto data-db-l="${esc(cittaOra)}" data-db-g="${e.data}" data-db-o="${e.minuto}" aria-label="${esc(fmtTra(e.tra) + ": " + e.t + " alle " + e.alle + ". Tocca per vedere le condizioni a quell'ora.")}">${corpo}</button>` : `<div class="db-tra" role="status">${corpo}</div>`; } }
  const titolo = live ? esc(cap1(mo.luceNome)) : `<span class="lu-sm">Alba ${esc(A.fmt(L.alba))} · Tramonto ${esc(A.fmt(L.tramonto))}</span>`;
  const hero = `<section class="db-h"><p class="db-e">${esc(etich)}</p><b class="db-luce">${titolo}</b><div class="db-bar">${barraLuce(gBar, live ? segnoOra(ad) : null, 0)}</div>${tra}${!live && prima ? partenzaRiga(oggi) : ""}</section>`;
  const gOk = gpsValido(gps), chiusi = lista.filter(x => x.regole && x.regole.chiusoOggi).length;
  const voci = lista.filter(x => x.finestre[0] && x.coerente !== false && !(x.regole && x.regole.chiusoOggi)).map(x => { const l = luogoPerId(x.id), st = live ? statoFascia(x, ad) : { s: "dopo", da: x.finestre[0].da, tra: null, w: x.finestre[0] }, m = l ? A.momento(l.coord[0], l.coord[1], d, live ? min : (Number.isFinite(x.ora) ? x.ora : 720), O.TZ) : null; return { x, st, mo: m, dist: gOk && l ? luDist([gps.lat, gps.lon], l.coord) : null }; });
  const RANGO = { dentro: 0, dopo: 1, finita: 2, nd: 3 };
  voci.sort((a, b) => RANGO[a.st.s] - RANGO[b.st.s] || (a.st.s === "dentro" ? (a.dist != null && b.dist != null ? a.dist - b.dist : a.st.resta - b.st.resta) : (a.st.da || 0) - (b.st.da || 0)) || a.x.nome.localeCompare(b.x.nome, "it"));
  const vive = voci.filter(v => v.st.s !== "finita"), top = vive.slice(0, 4), nDentro = voci.filter(v => v.st.s === "dentro").length;
  const carta = v => {
    const { x, st, mo: m, dist } = v, sc = scenaDi(x), fase = m ? (FASE_PUNTO[m.luceNome] || "d") : "d";
    const stato = st.s === "dentro" ? "In fascia adesso · finisce alle " + A.fmt(st.fino) + " (" + fmtTra(st.resta) + ")" : live ? "Alle " + A.fmt(st.da) + " · " + fmtTra(st.tra) : "Dalle " + A.fmt(st.da);
    const luce = m ? cap1(m.luceNome) + (m.sole.sopra ? " · Sole a " + m.sole.punto + ", " + gradi(m.sole.alt) : " · Sole sotto l'orizzonte") : "";
    const chips = (dist != null ? `<span class="lu-ch">${ic("posizione")}${esc(luKm(dist))}</span>` : "") + chipLuogo(x, m, I);
    return `<button type="button" class="lu-hc${st.s === "dentro" ? " dentro" : ""}" data-sim="${esc(x.id)}" data-sim-g="${d}" aria-label="${esc(x.nome + ". " + stato + ". Tocca per vedere dove sta il Sole.")}"><i class="lu-ic ${fase}">${ic(iconaLuogo(x))}</i><span class="lu-ht"><span class="lu-hs">${esc(stato)}</span><b>${esc(x.nome)}</b><small>${esc([sc ? sc.nome : "", luce].filter(Boolean).join(" · "))}</small>${chips ? `<span class="lu-chs">${chips}</span>` : ""}</span><i class="lu-chv" aria-hidden="true"></i></button>`;
  };
  let lista_ = "";
  if (!lista.length) lista_ = `<p class="lu-vuoto">In questo giorno non ci sono luoghi in programma.</p>`;
  else if (!top.length) lista_ = `<p class="lu-vuoto">Per oggi le fasce consigliate sono finite.</p>`;
  else lista_ = `<h3 class="lu-h">${live ? (nDentro ? "In luce adesso" : "I prossimi luoghi") : "I primi luoghi del giorno"}</h3><div class="lu-hl">${top.map(carta).join("")}</div>`;
  const tr = L.tramonto, oroS = L.oroSera && L.oroSera[0] != null ? L.oroSera : null;
  const t1 = live ? `<div class="db-t"><span class="db-e">In fascia adesso</span><b>${nDentro} di ${voci.length}</b><small>${esc(chiusi ? chiusi + (chiusi === 1 ? " luogo chiuso oggi" : " luoghi chiusi oggi") : "luoghi con la luce consigliata")}</small></div>` : `<div class="db-t"><span class="db-e">Luoghi del giorno</span><b>${lista.length}</b><small>${esc(chiusi ? chiusi + (chiusi === 1 ? " chiuso" : " chiusi") : "tutti aperti")}</small></div>`;
  const t2 = tr != null ? `<div class="db-t"><span class="db-e">Tramonto</span><b>${esc(A.fmt(tr))}</b><small>${esc(live && tr > ad ? fmtTra(tr - ad) + (oroS && oroS[0] > ad ? " · dorata dalle " + A.fmt(oroS[0]) : "") : oroS ? "dorata " + A.fmt(oroS[0]) + "–" + A.fmt(oroS[1]) : "")}</small></div>` : "";
  const cielo = live ? tesseraCielo(cittaOra, oggi, min, t) : "";
  const msg = gpsStato && MSG_GPS_LU[gpsStato] ? `<p class="lu-nota">${esc(MSG_GPS_LU[gpsStato])}</p>` : "";
  const bGps = gOk ? `<p class="lu-nota">${ic("posizione")}Distanze dalla tua posizione. Resta sul telefono.</p>` : `<button type="button" class="lu-gps" data-lu-gps>${ic("posizione")}Mostra le distanze da me</button>${msg}`;
  return `<section class="lu-db" data-lu-db aria-label="I luoghi, in sintesi">${hero}${lista_}<div class="db-g">${t1}${t2}</div>${cielo}${bGps}</section>`;
}
function htmlLegendaLuoghi(I, aperti) {
  const ic = n => I ? I(n) : "", sc = ["architettura", "paesaggio", "strada", "ritratto"].map(k => `<li><i class="lu-ic">${ic(SCENA_ICONA[k])}</i><span>${esc(nomeScena(k) || cap1(k))}</span></li>`).join("");
  const fasi = [["d", "giorno pieno"], ["o", "luce dorata"], ["b", "ora blu"], ["nt", "buio"]].map(([k, t]) => `<li><i class="lu-ic ${k}">${ic("sole")}</i><span>${t}</span></li>`).join("");
  const segni = [["cubo", "ha un modello 3D"], ["avviso", "regole da sapere (cavalletto, drone)"], ["lucchetto", "chiuso quel giorno"], ["posizione", "distanza da te, se la chiedi"]].map(([n, t]) => `<li><span class="lu-ch">${ic(n)}</span><span>${t}</span></li>`).join("");
  return accordion("lu-leg", "Legenda", "icone e colori", `<p class="lu-lt">L'icona dice che tipo di scena è</p><ul class="lu-leg">${sc}</ul><p class="lu-lt">Il colore dell'icona è la luce all'ora consigliata</p><ul class="lu-leg">${fasi}</ul><p class="lu-lt">I segni sotto il nome</p><ul class="lu-leg lu-leg1">${segni}</ul>`, aperti, "fl-lu-g");
}
function htmlLuoghi(ms, generica, aperti, I, gps, gpsStato) {
  const t = Number.isFinite(ms) ? ms : Date.now(), oggi = O.dataIst(t), adNow = adessoIndia(t); let tot = 0;
  const giorni = TUTTI().map(g => {
    const lista = doveScattare(g.data); if (!lista.length) return "";
    const ord = lista.slice().sort((a, b) => daMin(a) - daMin(b) || a.nome.localeCompare(b.nome, "it")); tot += lista.length;
    const citta = [...new Set([g.cittaMattina, g.cittaSera].filter(Boolean))].join(" → "), tit = dataIt(g.data) + (g.data === oggi ? " · oggi" : "");
    return accordion("lu:" + g.data, tit, esc(lista.length + (lista.length === 1 ? " luogo" : " luoghi") + (citta ? " · " + citta : "")), `<ul class="lu-l">${ord.map(x => rigaLuogo(x, g.data, I, g.data === oggi ? adNow : null)).join("")}</ul>`, aperti, "fl-lu-g");
  }).join("");
  return `<div class="fl-top"><h2>Luoghi del viaggio</h2></div>${htmlDashLuoghi(ms, generica, I, gps, gpsStato)}<p class="fs-nota lu-in">Giorno per giorno, in ordine di orario. Tocca un luogo per vedere dove sta il Sole e come cadono luce e ombre alle varie ore.</p>${htmlLegendaLuoghi(I, aperti)}${giorni}`;
}
function htmlGiorno(d, I, generica, ms, aperti) {
  const g = giorno(d); if (!g) return "";
  return `<div class="fl-top"><h2>${esc(dataIt(d))} · ${esc(g.cittaSera || g.cittaMattina || "")}</h2></div>${accordion("luce", "Luce, Luna e stelle", esc(sintesiLuce(g)), widgetLuce(g) + `<div class="fl-r">${widgetLuna(g)}${widgetCielo(g, I)}</div>`, aperti)}${widgetConsigli(g, I, generica)}${widgetDove(d, I, ms, aperti, generica)}`;
}
/* ---------- v110 · schermata «Il mio scatto» ---------- */
function giornoScelto(ms, scelto) { const oggi = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), { lista, sel } = giorniScelta(oggi); return lista.includes(scelto) ? scelto : sel; }
const selettoreModo = modo => `<div class="fl-modo" role="group" aria-label="Cosa vuoi vedere"><button type="button" data-fm="giorno" aria-pressed="${modo !== "scatto" && modo !== "luoghi" && modo !== "mappa"}">Giorno</button><button type="button" data-fm="luoghi" aria-pressed="${modo === "luoghi"}">Luoghi</button><button type="button" data-fm="mappa" aria-pressed="${modo === "mappa"}">Mappa</button><button type="button" data-fm="scatto" aria-pressed="${modo === "scatto"}">Il mio scatto</button></div>`;
/* v121: posizione dell'ora sulla barra di tutto il giorno (00:00 = 0%, 24:00 = 100%) */
const segnoOra = m => Math.round(Math.max(0, Math.min(100, m / 1440 * 100)) * 10) / 10;
function gruppiLuce(d, luogo, gps) { const c = cit(luogo, gps), L = c ? A.luce(c[0], c[1], d, O.TZ) : null; return L ? { mattina: { blu: L.bluMattina, oro: L.oroMattina }, sera: { oro: L.oroSera, blu: L.bluSera } } : null; }
/* ---------- v124 · conto alla rovescia: tra quanto cambia la luce (sempre rispetto a ADESSO in India, nel luogo scelto) ----------
   Gli eventi sono quelli della barra: ora blu, luce dorata, Sole che sorge e tramonta, buio per le stelle. Dopo l'ultimo evento di oggi si guarda domani. */
const EVENTI_LUCE = [["bluMattina", 0, "inizia l'ora blu"], ["oroMattina", 0, "inizia la luce dorata"], ["alba", null, "sorge il Sole"], ["oroMattina", 1, "finisce la luce dorata"], ["oroSera", 0, "inizia la luce dorata"], ["tramonto", null, "tramonta il Sole"], ["bluSera", 0, "inizia l'ora blu"], ["bluSera", 1, "finisce l'ora blu"], ["notteInizio", null, "inizia il buio per le stelle"], ["notteFine", null, "finisce il buio per le stelle"]];
const adessoIndia = ms => (((ms + O.TZ * 60000) % 86400000) + 86400000) % 86400000 / 60000;
function prossimiEventi(ms, luogo, gps, viaggio) {
  const c = cit(luogo, gps); if (!c || !Number.isFinite(ms)) return null;
  const oggi = O.dataIst(ms), dom = A.dataSuccessiva(oggi), adesso = adessoIndia(ms), tutti = [];
  for (const [d, off] of [[oggi, 0], [dom, 1440]]) {
    const L = d ? (viaggio && luceViaggio(d)) || A.luce(c[0], c[1], d, O.TZ) : null; if (!L) continue;
    for (const [k, i, t] of EVENTI_LUCE) { const v = i === null ? L[k] : (L[k] || [])[i]; if (Number.isFinite(v)) tutti.push({ m: v + off, d, t }); }
  }
  const futuri = tutti.filter(e => e.m > adesso).sort((a, b) => a.m - b.m);
  const mo = A.momento(c[0], c[1], oggi, Math.floor(adesso), O.TZ);
  return { adesso, stato: mo ? mo.luceNome : "", eventi: futuri.slice(0, 2).map(e => ({ tra: e.m - adesso, m: e.m, data: e.d, minuto: Math.min(1440 - PASSO, Math.round((e.m % 1440) / PASSO) * PASSO), t: e.t, alle: A.fmt(e.m % 1440) + (e.m >= 1440 ? " di domani" : "") })) };
}
function fmtTra(min) { const n = Math.round(min); if (!(n >= 1)) return "tra pochi secondi"; if (n < 60) return "tra " + n + " min"; const h = Math.floor(n / 60), r = n % 60; return "tra " + h + " h" + (r ? " " + String(r).padStart(2, "0") + " min" : ""); }
function htmlTra(ms, luogo, gps) {
  const p = prossimiEventi(ms, luogo, gps); if (!p || !p.eventi.length) return "";
  const e = p.eventi[0], q = p.eventi[1], tra = fmtTra(e.tra), poi = q ? " · poi " + q.t + " " + q.alle : "";
  const corpo = `<span class="fs-tra-n">${esc(tra)}</span><span class="fs-tra-t">${esc(e.t)} · ${esc(e.alle)}</span><small>${esc(p.stato ? "Adesso: " + p.stato : "")}${esc(poi)}</small>`;
  /* e' un tasto solo se il giorno dell'evento e' nella tendina del luogo (oltre il 10 gennaio, o in un'altra tappa, non c'e' un giorno dove portare l'ora) */
  if (!giorniDi(luogo).includes(e.data)) return `<div class="fs-tra" role="status" aria-label="${esc(tra + ": " + e.t + " alle " + e.alle)}">${corpo}</div>`;
  return `<button type="button" class="fs-tra" data-fs-vai="${e.minuto}" data-fs-vaig="${e.data}" aria-label="${esc(tra + ": " + e.t + " alle " + e.alle + ". Tocca per vedere le condizioni a quell'ora.")}">${corpo}</button>`;
}
/* v125: «Adesso» = la schermata e' ferma sul momento attuale: ora attuale in India (a passi di 5 minuti), giorno di oggi e luogo di partenza (GPS se c'e', altrimenti la tappa di oggi) */
function adessoVale(ms, d, luogo, minuti, gps) {
  const t = Number.isFinite(ms) ? ms : Date.now(), oggi = giornoScelto(t, null);
  return minuti === oraAttuale(t) && d === oggi && luogo === luogoIniziale(oggi, gps, t);
}
function htmlControlliScatto(d, luogo, minuti, gps, opz) {
  const ms = opz && Number.isFinite(opz.ms) ? opz.ms : Date.now(), oggi = O.dataIst(ms), stato = opz && opz.gpsStato, okGps = gpsValido(gps);
  /* v119: la tendina del luogo dice anche QUANDO si e' in ogni luogo; in cima c'e' la posizione GPS (usata di partenza se c'e') */
  const g0 = `<option value="${GPS_ID}"${luogo === GPS_ID ? " selected" : ""}${okGps ? "" : " disabled"}>${esc(okGps ? "La mia posizione (GPS)" : stato === "cerco" ? "La mia posizione · cerco…" : stato === "fuori" ? "La mia posizione · fuori dall'India" : "La mia posizione · non disponibile")}</option>`;
  const opz2 = g0 + LUOGHI().map(l => `<option value="${esc(l)}"${l === luogo ? " selected" : ""}>${esc(etichettaLuogo(l))}</option>`).join("");
  const gg = giorniDi(luogo).map(x => `<option value="${x}"${x === d ? " selected" : ""}>${esc(dataIt(x))}${x === oggi ? " · oggi" : ""}</option>`).join("");
  const gl = gruppiLuce(d, luogo, gps), ad = adessoVale(ms, d, luogo, minuti, gps);
  return `<section class="fl-w fs-c"><h3>Quando e dove</h3><div data-fs-tra-w>${htmlTra(ms, luogo, gps)}</div><div class="fs-dove"><label class="campo sel"><span>Luogo</span><select data-fs="luogo" aria-label="Luogo">${opz2}</select></label>
    <label class="campo sel"><span>Giorno</span><select data-fs="giorno" aria-label="Giorno">${gg}</select></label></div>
    <div class="fs-o"><div class="fs-ot"><span class="fs-et">Ora in India</span><b data-fs-ora>${esc(A.fmt(minuti))}</b></div><button type="button" class="fs-adesso" data-fs-adesso aria-pressed="${ad}" aria-label="Adesso: riporta ora, giorno e luogo a quelli di adesso">Adesso</button><span class="fs-pm" role="group" aria-label="Ritocco dell'ora"><button type="button" data-fs-passo="-5" aria-label="5 minuti prima">−</button><button type="button" data-fs-passo="5" aria-label="5 minuti dopo">+</button></span></div>
    ${gl ? barraLuce(gl, segnoOra(minuti), 0, { minuti }) : ""}
    <p class="fl-leg fs-leg"><span><i class="b"></i>blu</span><span><i class="o"></i>dorata</span><span><i class="d"></i>giorno</span><span><i class="nt"></i>notte</span></p></section>`;
}
/* ---------- v126 · Direzione: dove sono Sole e Luna rispetto a dove guarda il telefono ----------
   Il disegno (rosa dei venti con il cielo visto dall'alto) si vede sempre e non chiede permessi: il centro e' sopra la testa, il bordo e' l'orizzonte.
   Il tasto «Bussola» usa il sensore del telefono (foto-ui.js) e aggiunge la freccia di dove guardi e le frasi «40° a destra». Nessun dato lascia il telefono. */
const MSG_BUSSOLA = {
  spenta: "Disegno del cielo: il centro è sopra la testa, il bordo è l'orizzonte. Con la bussola ti dico dove girarti.",
  cerco: "Cerco la bussola… tieni il telefono in mano e muovilo un poco.",
  ok: "Bussola magnetica: può sbagliare di 5-10°, soprattutto vicino a metalli, magneti o cavalletti.",
  negato: "Permesso negato. Su iPhone: Impostazioni, Safari, Movimento e orientamento.",
  assente: "Questo telefono non ha la bussola, o il browser non la dà.",
  muto: "La bussola non invia dati. Prova a chiudere e riaprire l'app."
};
const norm360 = a => ((a % 360) + 360) % 360;
/* direzione verso cui guarda il retro del telefono (gradi, 0 = nord), dagli angoli alpha/beta/gamma del sensore (formula W3C); null se non sono numeri */
function rotta(alpha, beta, gamma) {
  if (![alpha, beta, gamma].every(Number.isFinite)) return null;
  const r = Math.PI / 180, z = alpha * r, x = beta * r, y = gamma * r;
  const vx = -Math.cos(z) * Math.sin(y) - Math.sin(z) * Math.sin(x) * Math.cos(y), vy = -Math.sin(z) * Math.sin(y) + Math.cos(z) * Math.sin(x) * Math.cos(y);
  return norm360(Math.atan2(vx, vy) / r);
}
/* di quanti gradi sta a destra (+) o a sinistra (-) dell'oggetto verso cui guardi, da -180 a 180 */
const scarto = (az, rotta_) => ((norm360(az - rotta_) + 180) % 360) - 180;
function testoDirezione(nome, az, alt, sopra, rotta_) {
  if (![az, alt, rotta_].every(Number.isFinite)) return "";
  if (!sopra) return nome + " · sotto l'orizzonte, verso " + A.puntoCardinale(az);
  const d = scarto(az, rotta_), a = Math.abs(d), dove = a <= 8 ? "davanti a te" : a >= 160 ? "alle tue spalle" : Math.round(a) + "° a " + (d > 0 ? "destra" : "sinistra");
  return nome + " · " + dove + " · alto " + Math.round(Math.max(0, alt)) + "°";
}
/* rosa dei venti: nord in alto; il cielo visto dall'alto (raggio = distanza dallo zenit: 0° di altezza = bordo, 90° = centro); sotto l'orizzonte il simbolo sta fuori dal bordo, tratteggiato */
function posRosa(az, alt, sopra) { const R = 62, r = sopra ? R * (1 - Math.max(0, Math.min(90, alt)) / 90) : 66, a = az * Math.PI / 180; return { x: +(80 + r * Math.sin(a)).toFixed(1), y: +(80 - r * Math.cos(a)).toFixed(1) }; }
function rosaHtml(x) {
  const s = posRosa(x.soleAz, x.soleAlt, x.soleSopra), l = posRosa(x.lunaAz, x.lunaAlt, x.lunaSopra), cono = "M80 80 L62.9 16.2 A66 66 0 0 1 97.1 16.2 Z";
  const tacche = [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="80" y1="${a % 90 ? 17 : 15}" x2="80" y2="21" transform="rotate(${a} 80 80)"/>`).join("");
  const fig = (p, sopra, cls, r) => `<circle class="fs-rosa-${cls}${sopra ? "" : " giu"}" cx="${p.x}" cy="${p.y}" r="${r}"/>`;
  return `<svg viewBox="-12 -12 184 184" class="fs-rosa-svg" role="img" aria-label="Cielo visto dall'alto con Sole e Luna"><circle class="fs-rosa-c" cx="80" cy="80" r="66"/><circle class="fs-rosa-c2" cx="80" cy="80" r="33"/><g class="fs-rosa-t">${tacche}</g>`
    + `<g data-dir-freccia hidden><path class="fs-rosa-cono" d="${cono}"/></g>`
    + `<text class="fs-rosa-n" x="80" y="0" text-anchor="middle">N</text><text class="fs-rosa-l" x="161" y="84" text-anchor="middle">E</text><text class="fs-rosa-l" x="80" y="167" text-anchor="middle">S</text><text class="fs-rosa-l" x="-1" y="84" text-anchor="middle">O</text>`
    + fig(s, x.soleSopra, "s", 9) + fig(l, x.lunaSopra, "m", 7.5) + `</svg>`;
}
function htmlDirezione(x) {
  const ds = `data-saz="${+x.soleAz.toFixed(1)}" data-salt="${+x.soleAlt.toFixed(1)}" data-ssopra="${x.soleSopra ? 1 : 0}" data-laz="${+x.lunaAz.toFixed(1)}" data-lalt="${+x.lunaAlt.toFixed(1)}" data-lsopra="${x.lunaSopra ? 1 : 0}"`;
  return `<div class="fs-dir" ${ds}><div class="fs-rosa">${rosaHtml(x)}</div><div class="fs-dir-t"><button type="button" class="fs-bus" data-fs-bussola aria-pressed="false">Bussola</button><p class="fs-dir-r" data-dir-sole hidden></p><p class="fs-dir-r" data-dir-luna hidden></p><small data-dir-stato>${esc(MSG_BUSSOLA.spenta)}</small><span class="fs-dir-l"><span><i class="s"></i>Sole</span><span><i class="m"></i>Luna</span></span></div></div>`;
}
function htmlRisultatoScatto(d, luogo, minuti, I, gps, mon) {
  const x = scatto(d, luogo, minuti, gps), c = cit(luogo, gps); if (!x || !c) return `<p class="fs-nota">Nessun dato per questo momento.</p>`;
  const ic = n => I ? I(n) : "";
  return `<section class="fl-w fs-ris"><h3>${esc(nomeLuogo(luogo))} · ${esc(x.ora)}</h3><b class="fs-luce">${esc(x.luceNome)}</b>
    <ul class="fs-l"><li><span class="fl-ic">${ic("sole")}</span><div><b>Sole</b><small>${esc(x.sole)}</small></div></li>
    <li><span class="fl-lu">${discoLuna(x.lunaDati)}</span><div><b>Luna</b><small>${esc(x.lunaFase)}</small><small>${esc(x.luna)}</small></div></li></ul>${htmlDirezione(x)}${mon ? htmlFacciataScatto(mon, d, luogo, minuti) : ""}${htmlCieloScatto(d, luogo, minuti)}</section>`;
}
/* ---------- v113 · scheda «Cosa scatto»: setup + scenario -> punto di partenza (diaframma, tempo, ISO) per il momento scelto ---------- */
const NOMI_OBI = { "26": "26 mm", "50": "50 mm", "70180": "70-180 mm" };
/* scenario di partenza: quello che meglio si adatta al momento (stelle di notte, ora blu, luce dorata, Luna alta di notte, altrimenti strada) */
function scenarioPerMomento(x) {
  if (!x) return "strada";
  /* v132: lo scenario di partenza e' il risultato piu' probabile per quella luce (si puo' cambiare): buio = stelle o Luna; ora blu = paesaggio; luce dorata = ritratto; giorno = persone e strada */
  if (x.luce === "notte") return x.lunaSopra && x.lunaDati && x.lunaDati.illum > 0.5 ? "luna" : "stelle";
  if (x.luce === "blu" || x.luce === "crepuscolo") return "paesaggio"; if (x.luce === "dorata") return "ritratto"; return "strada";
}
function opzCosa(opz, versione, x) {
  const o = Object.assign({}, opz || {}), tel = senzaAttrezzatura(versione);
  o.setup = tel ? "tel" : (o.setup === "tel" ? "tel" : "z7"); o.obiettivo = X && X.ATTREZZATURA.obiettivi.some(l => l.id === o.obiettivo) ? o.obiettivo : null;
  o.cavalletto = o.cavalletto === undefined ? true : !!o.cavalletto; o.nd = o.nd === undefined ? false : !!o.nd; o.ndFattore = X && X.ndValido(o.ndFattore) ? Number(o.ndFattore) : undefined; o.ndTempo = X && X.TEMPI_ND.includes(Number(o.ndTempo)) ? Number(o.ndTempo) : undefined; o.par = ["f", "t", "iso"].includes(o.par) ? o.par : "t"; o.man = o.man && Number(o.man.f) > 0 && Number(o.man.t) > 0 && Number(o.man.iso) > 0 ? { f: Number(o.man.f), t: Number(o.man.t), iso: Number(o.man.iso) } : undefined; o.distanza = X && X.DIST_LISTA.includes(Number(o.distanza)) ? Number(o.distanza) : undefined; o.coc = o.coc === "pix" ? "pix" : "norm"; o.focale = X && X.FOCALI_ZOOM.includes(Number(o.focale)) ? Number(o.focale) : undefined;
  o.scenario = X && X.SCENARI.some(s => s.id === o.scenario) ? o.scenario : scenarioPerMomento(x);
  if (opz && opz.nd === undefined && o.scenario === "lunga") o.nd = true;   // v136: la lunga esposizione di giorno (cancellare le persone) senza filtro non funziona: parte acceso
  return o;
}
function htmlCosaScatto(d, luogo, minuti, opz, versione) {
  if (!X) return "";
  const gps = opz && opz.gps, c = cit(luogo, gps), mo = c ? A.momento(c[0], c[1], d, minuti, O.TZ) : null, x = scatto(d, luogo, minuti, gps); if (!mo || !x) return "";
  const o = opzCosa(opz, versione, x), z7 = o.setup === "z7";
  const r = X.consiglio(o.scenario, { telefono: versione === "android" ? "android" : versione === "generica" ? "iphone" : undefined, setup: o.setup, obiettivo: o.obiettivo, cavalletto: o.cavalletto, nd: o.nd, ndFattore: o.ndFattore, ndTempo: o.ndTempo, man: o.man, sole: mo.sole, luna: mo.luna }); if (!r) return "";
  const sc = X.SCENARI.map(s => `<button type="button" data-fc-sc="${s.id}" aria-pressed="${s.id === o.scenario}">${esc(s.nome)}</button>`).join("");
  const set = senzaAttrezzatura(versione) ? "" : `<div class="fc-set" role="group" aria-label="Attrezzatura"><button type="button" data-fc-set="z7" aria-pressed="${z7}">Z7 II</button><button type="button" data-fc-set="tel" aria-pressed="${!z7}">Telefono</button></div>`;
  const obi = z7 ? `<div class="fc-obi" role="group" aria-label="Obiettivo">${[...X.ATTREZZATURA.obiettivi].sort((a, b) => a.focaleMin - b.focaleMin).map(l => `<button type="button" data-fc-obi="${l.id}" aria-pressed="${l.id === (o.obiettivo || X.CONSIGLIATO[o.scenario])}">${esc(NOMI_OBI[l.id])}</button>`).join("")}</div>
    <div class="fc-opz"><label><input type="checkbox" data-fc-cav ${o.cavalletto ? "checked" : ""}> Cavalletto</label>${X.ndPossibile(o.scenario, mo.sole) ? `<label><input type="checkbox" data-fc-nd ${o.nd ? "checked" : ""}> Filtro ND</label>` : ""}</div>${X.ndPossibile(o.scenario, mo.sole) && o.nd ? `<div class="fc-ndv"><small class="fc-dist-c">Valore montato (×${X.ATTREZZATURA.nd.fattoreMin}–×${X.ATTREZZATURA.nd.fattoreMax})</small><div class="fc-ndf" role="group" aria-label="Valore del filtro ND">${X.ND_VALORI.map(v => `<button type="button" data-fc-ndf="${v}" aria-pressed="${!!(r.nd && r.nd.modo === "fisso" && r.nd.fattore === v)}">×${v}</button>`).join("")}</div></div>` : ""}${(o.scenario === "acqua" || (o.scenario === "lunga" && X.ndPossibile(o.scenario, mo.sole))) && o.nd ? `<div class="fc-ndt" role="group" aria-label="Tempo voluto"><span>Oppure scegli il tempo voluto e ti dico il valore</span>${X.TEMPI_ND.map(s => `<button type="button" data-fc-ndt="${s}" aria-pressed="${!(r.nd && r.nd.modo === "fisso") && s === r.ndTempoVoluto}">${s} s</button>`).join("")}</div>` : ""}` : "";
  const manuale = z7 && r.valori && r.num, es = r.esposimetro, PN = { f: "Diaframma", t: "Tempo", iso: "ISO" }, PV = r.valori ? { f: r.valori.f, t: r.valori.t, iso: String(r.valori.iso).replace("ISO ", "") } : {};
  const val = r.valori ? (manuale
    ? `<div class="fc-v" data-f="${r.num.f}" data-t="${r.num.t}" data-iso="${r.num.iso}" data-fmin="${r.fmin}" role="group" aria-label="Valori: tocca quello che vuoi cambiare">${["f", "t", "iso"].map(p => `<button type="button" class="fc-vb" data-fc-par="${p}" aria-pressed="${p === o.par}" aria-label="${PN[p]} ${esc(PV[p])}: tocca per cambiarlo"><small>${PN[p]}</small><b>${esc(PV[p])}</b></button>`).join("")}</div>`
    : `<div class="fc-v"><span><small>Diaframma</small><b>${esc(r.valori.f)}</b></span><span><small>Tempo</small><b>${esc(r.valori.t)}</b></span><span><small>ISO</small><b>${esc(r.valori.iso.replace("ISO ", ""))}</b></span></div>`) : "";
  const lim = manuale ? X.limitiMan(o.par, r.num[o.par], r.fmin) : null, VERBO = { f: ["chiude", "apre"], t: ["accorcia", "allunga"], iso: ["abbassa", "alza"] }[o.par];
  const pm = manuale ? `<div class="fc-pm" role="group" aria-label="Cambia ${PN[o.par]}"><button type="button" data-fc-pas="-1" ${lim.meno ? "disabled" : ""} aria-label="${PN[o.par]}: ${VERBO[0]} (meno luce)">−</button><span class="fc-pm-t"><b>${PN[o.par]}</b><small>− ${VERBO[0]} · + ${VERBO[1]} (più luce) · passi di 1/3</small></span><button type="button" data-fc-pas="1" ${lim.piu ? "disabled" : ""} aria-label="${PN[o.par]}: ${VERBO[1]} (più luce)">+</button></div>` : "";
  const dv = es && Number.isFinite(es.dev) ? Math.max(-3, Math.min(3, es.dev)) : 0, stEs = es ? es.stato : "auto";
  const esH = manuale && es ? `<div class="fc-es ${stEs}" role="img" aria-label="Esposimetro: ${esc(es.testo)}"><div class="fc-es-s"><i class="fc-es-a" style="left:${((dv + 3) / 6 * 100).toFixed(1)}%"></i></div><div class="fc-es-n" aria-hidden="true">${["−3", "−2", "−1", "0", "+1", "+2", "+3"].map(n => `<span>${n}</span>`).join("")}</div><p class="fc-es-t"><b>${esc(es.testo)}</b>${es.manuale ? `<small>${es.riferimento === "sole" ? "rispetto alla luce stimata dal Sole" : "rispetto ai valori consigliati"} · sovraesposta a destra</small>` : `<small>Tocca un valore e usa − e + per cambiarlo</small>`}</p></div>` : "";
  const zero = r.compensa && es && es.manuale && es.stato !== "ok" ? Object.entries({ t: r.compensa.t, iso: r.compensa.iso, f: r.compensa.f }).filter(([, v]) => v != null).map(([p, v]) => `<button type="button" data-fc-zero="${p}:${v}">${p === "t" ? "Tempo " + esc(X.fmtPosa(v)) : p === "iso" ? "ISO " + v : esc("f/" + String(v).replace(".", ","))}</button>`).join("") : "";
  const zeroH = manuale && es && es.manuale ? `<div class="fc-zr" role="group" aria-label="Per riportare l'esposimetro a zero">${es.stato === "ok" ? "" : `<span>${zero ? "Per tornare a zero cambia solo uno:" : "Con gli altri due fermi non torna a zero: cambia più valori."}</span>${zero}`}<button type="button" class="fc-auto" data-fc-auto>Torna ai consigliati</button></div>` : "";
  const mon = r.montare.length ? `<p class="fc-m"><b>Monta:</b> ${esc(r.montare.join(" · "))}</p>` : "";
  const nd = r.nd ? `<p class="fc-m"><b>ND:</b> gira il filtro a circa ${esc(r.nd.testo)} (${esc(String(r.nd.stop))} stop) · il tuo va da ×${r.nd.min} a ×${r.nd.max}</p>` : "";
  const righe = r.righe.length ? `<ul class="fc-r">${r.righe.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const avvisi = r.avvisi.map(t => `<p class="fc-a">${esc(t)}</p>`).join("");
  const ctx = r.contesto ? `<p class="fc-ctx"><b>${esc(r.contesto.nome)}</b>${esc(r.contesto.testo)}</p>` : "";
  const rum = r.rumore ? `<p class="fc-rum l${r.rumore.liv}" role="note"><b>${esc(r.rumore.nome)}</b> · ISO ${r.rumore.iso}<small>${esc(r.rumore.testo)}</small></p>` : "";
  /* v123: tre gruppi riconoscibili. «Cosa scatto» e' la scheda scura: in cima il risultato (i numeri che servono col dito sulla fotocamera), sotto, ognuno con la sua etichetta, Scenario, Attrezzatura (solo Tommaso) e Consigli.
     Senza numeri (telefono, o troppo luce per le stelle) i consigli SONO il risultato e stanno in cima. */
  const fu = z7 && r.valori && X.SCENARI_FUOCO.includes(o.scenario) ? X.fuoco(o.scenario, o.obiettivo || X.CONSIGLIATO[o.scenario], r.valori.f, o.distanza, o.coc, o.focale) : null;
  const fuHtml = fu ? `<p class="fc-fu-t">${esc(fu.testa)}</p>${fu.zoom ? `<div class="fc-foc" role="group" aria-label="Focale">${X.FOCALI_ZOOM.map(m => `<button type="button" data-fc-foc="${m}" aria-pressed="${m === fu.focale}">${m} mm</button>`).join("")}</div>` : ""}<small class="fc-dist-c">Distanza del soggetto, in metri</small><div class="fc-dist" role="group" aria-label="Distanza del soggetto">${X.DIST_LISTA.map(m => `<button type="button" data-fc-dist="${m}" aria-pressed="${m === fu.dist}" aria-label="${esc(X.fmtDist(m * 1000))}">${String(m).replace(".", ",")}</button>`).join("")}</div><p class="fc-fu-r"><b>${esc(fu.riga)}</b></p><p class="fc-fu-i">${esc(fu.iper)}</p>${fu.diffr ? `<p class="fc-a">${esc(fu.diffr)}</p>` : ""}<div class="fc-coc" role="group" aria-label="Nitidezza"><button type="button" data-fc-coc="norm" aria-pressed="${fu.modo === "norm"}">Normale</button><button type="button" data-fc-coc="pix" aria-pressed="${fu.modo === "pix"}">Al 100%</button></div><small>${esc(fu.nota)}</small>` : "";
  const gr = (et, corpo) => corpo ? `<div class="fc-gr"><span class="fc-et">${et}</span>${corpo}</div>` : "";
  const nomeSc = (X.SCENARI.find(s => s.id === o.scenario) || {}).nome || "", inRis = !r.valori;
  const att = senzaAttrezzatura(versione) ? "" : gr("Attrezzatura", set + obi);
  return `<section class="fl-w fc fc-scuro"><h3>Cosa scatto</h3><div class="fc-ris"><b class="fc-nome">${esc(nomeSc)}</b>${ctx}${val}${pm}${esH}${zeroH}${avvisi}${rum}${mon}${nd}${inRis ? righe : ""}</div>${gr("Scenario", `<div class="fc-s" role="group" aria-label="Scenario">${sc}</div>`)}${gr("Messa a fuoco", fuHtml)}${att}${inRis ? "" : gr("Consigli", righe)}${z7 ? `<p class="fs-nota">${esc(X.NOTA_ESPOSIZIONE)}</p>` : ""}</section>`;
}
function htmlCosaEPose(d, luogo, minuti, opz, versione) {
  const c = htmlCosaScatto(d, luogo, minuti, opz, versione); if (!c || senzaAttrezzatura(versione)) return c;
  const o = opzCosa(opz, versione, scatto(d, luogo, minuti, opz && opz.gps)); if (o.setup !== "z7") return c;
  return c + widgetPoseNuovo(d, luogo, minuti, opz && opz.gps, Object.assign({}, o, { nd: !!(opz && opz.nd) }), opz && opz.aperti, "");
}
function htmlScatto(d, I, opz, versione) {
  opz = opz || {}; const gps = opz.gps, luogo = luogoValido(opz.luogo, gps) ? opz.luogo : luogoIniziale(d, gps), minuti = Number.isFinite(opz.ora) ? Math.min(1440 - PASSO, Math.max(0, Math.round(opz.ora / PASSO) * PASSO)) : oraAttuale(opz.ms);
  return `${htmlControlliScatto(d, luogo, minuti, gps, opz)}<div data-fc>${htmlCosaEPose(d, luogo, minuti, opz, versione)}</div><div data-fs-ris>${htmlRisultatoScatto(d, luogo, minuti, I, gps, opz.mon)}</div><p class="fs-nota">${esc(NOTA_SCATTO)}</p>`;
}
function html(ms, I, scelto, versione, opz) {
  I = I || (n => ""); const generica = versione === "android" ? "android" : versione === "generica", scatto_ = !!(opz && opz.modo === "scatto"), luoghi_ = !!(opz && opz.modo === "luoghi"), mappa_ = !!(opz && opz.modo === "mappa");   // v101: Giuditta e Davide (e chi non ha scelto un nome): niente attrezzatura
  let d = giornoScelto(ms, scelto); const oggiD = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), lstD = giorniScelta(oggiD).lista, dash = !scatto_ && !luoghi_ && !mappa_ && !lstD.includes(scelto) && (lstD.includes(oggiD) || oggiD < lstD[0]);   // v141: c'e' durante il viaggio e, come anteprima, prima della partenza (non dopo il ritorno)   // v137: nessun giorno scelto dalle card = dashboard «Adesso»
  if (scatto_ && !scelto && opz.luogo && luogoValido(opz.luogo, opz.gps)) d = giornoPerLuogo(opz.luogo, ms);   // v119: un luogo scelto porta al suo giorno (oggi, se ci si e'; altrimenti il primo)
  return `${selettoreModo(mappa_ ? "mappa" : luoghi_ ? "luoghi" : scatto_ ? "scatto" : "giorno")}${mappa_ ? (root.MappaLibera ? root.MappaLibera.html(ms) : "") : luoghi_ ? htmlLuoghi(ms, generica, opz && opz.aperti, I, opz && opz.gps, opz && opz.gpsStato) : scatto_ ? htmlScatto(d, I, Object.assign({ ms }, opz), versione) : `${selettore(giorniScelta(O.dataIst(Number.isFinite(ms) ? ms : Date.now())).lista, dash ? null : d, O.dataIst(Number.isFinite(ms) ? ms : Date.now()))}${dash ? htmlDashboard(ms, d, generica) : ""}<div data-fl-corpo>${htmlGiorno(d, I, generica, ms, opz && opz.aperti)}</div>`}`;
}
/* ---------- v109 · «Il mio scatto»: giorno + luogo + ora -> luce, Sole e Luna in quel momento (solo logica, la schermata viene dopo) ----------
   Scelte di Tommaso: luoghi = tutte e 8 le tappe; l'ora di partenza e' SEMPRE l'ora attuale in India (anche per i giorni diversi da oggi). Altezze geometriche, senza rifrazione. */
const LUOGHI = () => Object.keys(O.CITTA);
/* ---------- v119 · luogo = posizione GPS oppure una tappa; ogni tappa ha i suoi giorni ----------
   GPS_ID e' un «luogo» speciale: le coordinate arrivano dal telefono (foto-ui.js) e non si salvano da nessuna parte. */
const GPS_ID = "GPS";
/* il GPS vale solo se cade in India (l'ora e' quella indiana): da casa, in Italia, resta il luogo del programma */
const gpsValido = g => !!g && typeof g === "object" && Number.isFinite(g.lat) && Number.isFinite(g.lon) && g.lat >= 6 && g.lat <= 37.5 && g.lon >= 68 && g.lon <= 98;
const cit = (l, gps) => l === GPS_ID ? (gpsValido(gps) ? [gps.lat, gps.lon] : null) : (typeof l === "string" && Object.prototype.hasOwnProperty.call(O.CITTA, l) ? O.CITTA[l] : null);
const luogoValido = (l, gps) => !!cit(l, gps);
const nomeLuogo = l => l === GPS_ID ? "La mia posizione" : l;
/* v176: oggi, prima di mezzogiorno, si e' ancora nella citta' dove ci si e' svegliati. */
const cittaAdesso = (d, ms) => { const t = Number.isFinite(ms) ? ms : Date.now(), r = O.perData(d); return r && r.mattina && O.dataIst(t) === d && adessoIndia(t) < 720 ? r.mattina : luogoDelGiorno(d); };
const luogoIniziale = (d, gps, ms) => gpsValido(gps) ? GPS_ID : cittaAdesso(d, ms);
/* v176: la luce di un giorno di viaggio: mattina nella citta' del risveglio, sera in quella di arrivo. */
function luceViaggio(d) {
  const r = O.perData(d); if (!r) return null; const m = r.mattina || r.sera, s = r.sera || r.mattina; if (!m || !s) return null;
  const Lm = A.luce(O.CITTA[m][0], O.CITTA[m][1], d, O.TZ), Ls = A.luce(O.CITTA[s][0], O.CITTA[s][1], d, O.TZ); if (!Lm || !Ls) return null;
  return Object.assign({}, Ls, { alba: Lm.alba, bluMattina: Lm.bluMattina, oroMattina: Lm.oroMattina, notteFine: Lm.notteFine, cittaMattina: m, cittaSera: s });
}
/* Ranakpur e' una sosta nella giornata Jodhpur-Udaipur (1 gennaio): non e' ne' «mattina» ne' «sera» di nessun giorno, quindi si dice qui */
const PASSAGGIO = { Ranakpur: ["2027-01-01"] };
/* v121: l'elenco dei giorni del viaggio si calcola una volta sola (prima TUTTI() rifaceva i calcoli astronomici di tutti i giorni a ogni tendina: la schermata era 4 volte piu' lenta) */
let DATE_VIAGGIO = null;
const dateViaggio = () => DATE_VIAGGIO || (DATE_VIAGGIO = TUTTI().map(g => g.data));
function soggiorno(l) { const lista = dateViaggio(), s = new Set(PASSAGGIO[l] || []); for (const g of O.GIORNI) if (g.mattina === l || g.sera === l) s.add(g.d); return [...s].filter(x => lista.includes(x)).sort(); }
const giorniDi = l => l === GPS_ID || !O.CITTA[l] ? dateViaggio().slice() : soggiorno(l);
function intervalli(giorni) {
  const gm = x => +x.slice(8), mm = x => MESE[+x.slice(5, 7) - 1], out = []; let i = 0;
  while (i < giorni.length) { let j = i; while (j + 1 < giorni.length && O.giorniTra(giorni[j], giorni[j + 1]) === 1) j++; const a = giorni[i], b = giorni[j];
    out.push(a === b ? gm(a) + " " + mm(a) : mm(a) === mm(b) ? gm(a) + "–" + gm(b) + " " + mm(a) : gm(a) + " " + mm(a) + "–" + gm(b) + " " + mm(b)); i = j + 1; }
  return out.join(", ");
}
const etichettaLuogo = l => l + " · " + intervalli(soggiorno(l));
/* il giorno di un luogo scelto: oggi se ci si e' oggi, altrimenti il primo giorno del soggiorno; con la posizione GPS: oggi */
function giornoPerLuogo(l, ms) {
  const oggi = O.dataIst(Number.isFinite(ms) ? ms : Date.now());
  if (l === GPS_ID || !O.CITTA[l]) return giornoScelto(ms, null);
  const g = soggiorno(l); return g.includes(oggi) ? oggi : (g[0] || giornoScelto(ms, null));
}
const PASSO = 5;
/* città in cui ci si trova al tramonto di quel giorno (se in volo o in treno: dove ci si sveglia); altrimenti Delhi */
function luogoDelGiorno(d) { const r = O.perData(d); return (r && (r.sera || r.mattina)) || "Delhi"; }
/* ora attuale in India in minuti dalla mezzanotte, a passi di 5 (0-1435) */
function oraAttuale(ms) { const t = Number.isFinite(ms) ? ms : Date.now(), m = Math.floor((((t + O.TZ * 60000) % 86400000) + 86400000) % 86400000 / 60000); return Math.min(1435, Math.floor(m / PASSO) * PASSO); }
const arrotonda = m => Math.min(1435, Math.max(0, Math.round(m / PASSO) * PASSO));
/* cinque scorciatoie in ordine di orario: Alba, Dorata (meta' della luce dorata della sera), Tramonto, Blu (meta' dell'ora blu della sera), Buio (inizio del buio vero). Se un valore manca la scorciatoia non c'e'. */
function scorciatoie(d, luogo, gps) {
  const c = cit(luogo, gps); if (!c) return [];
  const L = A.luce(c[0], c[1], d, O.TZ); if (!L) return [];
  const medio = r => r && r[0] !== null && r[1] !== null ? (r[0] + r[1]) / 2 : null;
  const v = [["alba", "Alba", L.alba], ["dorata", "Dorata", medio(L.oroSera)], ["tramonto", "Tramonto", L.tramonto], ["blu", "Blu", medio(L.bluSera)], ["buio", "Buio", L.notteInizio]];
  return v.filter(x => x[2] !== null && Number.isFinite(x[2]) && x[2] >= 0 && x[2] < 1440).map(x => ({ k: x[0], t: x[1], m: x[0] === "buio" ? Math.min(1435, Math.ceil(x[2] / PASSO) * PASSO) : arrotonda(x[2]) }));   // v111: «Buio» per eccesso, cosi' la fascia e' sempre «notte»
}
const gradi = x => Math.round(x) + "°";
/* tutto cio' che la schermata mostra per un momento; null se luogo, giorno o ora non sono validi */
function scatto(d, luogo, minuti, gps) {
  const c = cit(luogo, gps); if (!c || !O.perData(d)) return null;
  const x = A.momento(c[0], c[1], d, minuti, O.TZ); if (!x) return null;
  const sole = x.sole.sopra ? gradi(x.sole.alt) + " sopra l'orizzonte · verso " + x.sole.punto + " (" + gradi(x.sole.az) + ")" : "sotto l'orizzonte (" + gradi(-x.sole.alt) + ")";
  const luna = x.luna.sopra ? gradi(Math.max(0, x.luna.alt)) + " sopra l'orizzonte · verso " + x.luna.punto + " (" + gradi(x.luna.az) + ")" : "sotto l'orizzonte";
  return { data: d, luogo, minuti, ora: A.fmt(minuti), luce: x.luce, luceNome: x.luceNome, sole, luna, lunaFase: x.luna.nome + " · " + pct(x.luna.illum), lunaDati: { illum: x.luna.illum, crescente: x.luna.crescente, nome: x.luna.nome }, soleSopra: x.sole.sopra, lunaSopra: x.luna.sopra, soleAz: x.sole.az, soleAlt: x.sole.alt, lunaAz: x.luna.az, lunaAlt: x.luna.alt, segno: segnoOra(minuti) };
}
const NOTA_SCATTO = "Altezze calcolate senza l'effetto dell'aria: vicino all'orizzonte possono differire di circa mezzo grado.";
Object.assign(API, { LUOGHI, PASSO, luogoDelGiorno, oraAttuale, scorciatoie, scatto, NOTA_SCATTO });
Object.assign(API, { htmlCosaScatto, scenarioPerMomento, opzCosa, fmtOra: m => A.fmt(m), giornoScelto, htmlScatto, htmlRisultatoScatto, htmlControlliScatto, selettoreModo });
function passoManuale(man, par, dir, fmin) {   // v136: un passo di 1/3 di stop su uno dei tre valori (dir +1 = piu' luce)
  if (!X || !man || !["f", "t", "iso"].includes(par)) return man; const m = Object.assign({}, man); m[par] = X.passoMan(par, m[par], dir, fmin); return m;
}
Object.assign(API, { fmt: m => A.fmt(m), htmlDashLuoghi, statoFascia, rigaLuogo, luDist, luKm, haMappa, haMappaSim, frazionePunto, zoomIniziale, mappaPronta, mappaSim, htmlMappa, htmlPunti, svgMappaSolo, lucePunto, statoLucePunto, scena3d, ha3D, htmlSimOra, SIM, simulazione, stricciaSim, htmlStrisciaSim, svgSim, htmlSimFig, htmlSimDet, htmlSimulazione, giornoLuoghiIniziale, rigaLuogo, htmlLuoghi, parolaFac, FAC_COME, notaOrientamento, MIGLIORE, campioniFaccia, righeMomenti, migliorFaccia, verdettoFascia, scattoLuogo, verdettoLuogo, partenzaRiga, tesseraCieloAnteprima, FACCIATE, FAC_NOME, luceFaccia, finestreFaccia, testoFinestreFaccia, htmlFacciataDove, htmlFacciataScatto, REGOLE_LUOGO, noteLuogo, avvisoOrario, htmlCieloScatto, tesseraCielo, cieloDi, htmlDashboard, scenaDi, SCENA_LUOGO, FOLLA, passoManuale, etichettaPoseGiorno, quandoPose, datiPose, sintesiPose, righePose, widgetPoseNuovo, htmlCosaEPose, accordion, sintesiLuce, sintesiDove, htmlDoveLista, finestreDa, cittaVicina, doveScattare, widgetDove, MSG_BUSSOLA, rotta, scarto, testoDirezione, posRosa, rosaHtml, htmlDirezione, adessoVale, prossimiEventi, fmtTra, htmlTra, adessoIndia, EVENTI_LUCE, segnoOra, gruppiLuce, GPS_ID, gpsValido, luogoValido, luogoIniziale, nomeLuogo, soggiorno, giorniDi, intervalli, etichettaLuogo, giornoPerLuogo });
API.html = html; API.htmlGiorno = htmlGiorno; API.selettore = selettore; API.giorniScelta = giorniScelta;
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoLuce = API;
})(typeof window !== "undefined" ? window : globalThis);
