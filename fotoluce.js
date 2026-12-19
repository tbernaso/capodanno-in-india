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
  "l-taj": { tol: 5, base: "il mausoleo è quadrato, con quattro facce uguali, e guarda quasi esattamente ai punti cardinali; dal giardino si vede la faccia Sud", facce: [["Sud", 180], ["Est", 90], ["Ovest", 270], ["Nord", 0]] },
  "l-humayun": { tol: 5, base: "la tomba è quadrata e il giardino è orientato sui punti cardinali; si entra dal lato Ovest", facce: [["Ovest", 270], ["Sud", 180], ["Est", 90], ["Nord", 0]] },
  "l-hawa": { tol: 10, base: "la facciata dei mille finestrini guarda a Est, sulla strada", facce: [["Est", 90]] },
  "l-jama": { tol: 10, base: "la sala di preghiera guarda a Est, sul cortile: il muro opposto è verso la Mecca (267° da qui)", facce: [["Est", 87]] },
  "l-forterosso": { tol: 10, base: "il Lahori Gate, ingresso principale, guarda a Ovest", facce: [["Ovest", 270]] },
  "l-udcity": { tol: 20, base: "il palazzo si affaccia a Ovest, sul lago Pichola", facce: [["Ovest, sul lago", 270]] },
  "l-ghat": { tol: 25, base: "i ghat sono sulla riva ovest del Gange e guardano a Est, verso il fiume e l'alba", facce: [["Est, sul fiume", 90]] },
  "l-assi": { tol: 25, base: "i ghat sono sulla riva ovest del Gange e guardano a Est, verso il fiume e l'alba", facce: [["Est, sul fiume", 90]] },
  "l-barcavara": { tol: 25, base: "dalla barca si guardano i ghat sulla riva ovest: guardano a Est e prendono il Sole che sorge", facce: [["Est, sul fiume", 90]] }
};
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
function htmlFacciataDove(id, d) {   // una riga sotto il luogo in «Dove scattare»: la faccia principale
  const F = FACCIATE[id]; if (!F) return ""; const fin = finestreFaccia(id, d, 0); if (!fin.length) return "";
  return `<small class="fl-dv-fa"><b>Facciata ${esc(F.facce[0][0])}</b> (±${F.tol}°): ${esc(testoFinestreFaccia(fin))}</small>`;
}
function htmlFacciataScatto(mon, d, luogo, minuti) {   // in «Il mio scatto»: com'e' la luce sulla/e facciata/e a quell'ora; solo se arrivi da un luogo di «Dove scattare» e sei nella sua citta'
  const F = FACCIATE[mon], l = F ? luogoPerId(mon) : null; if (!F || !l || cittaVicina(l.coord) !== luogo) return "";
  const mo = A.momento(l.coord[0], l.coord[1], d, minuti, O.TZ); if (!mo) return "";
  const fc = F.facce.map(([nome, az]) => Object.assign({ nome }, luceFaccia(mo.sole, az))), prima = fc[0];
  const accese = fc.filter(x => ["frontale", "trequarti", "radente"].includes(x.id)).sort((a, b) => a.delta - b.delta);
  const testo = fc.length > 1 ? (accese.length ? accese.map(x => x.nome + ": " + FAC_NOME[x.id]).join(" · ") : FAC_NOME[prima.id]) : prima.nome + ": " + FAC_NOME[prima.id];
  const guida = accese.length ? accese[0].id : prima.id;
  return `<p class="fs-fac"><b>${esc(l.nome)}</b> · ${esc(testo)}${prima.limite && fc.length === 1 ? " (al limite)" : ""}<small>${esc(FAC_CONSIGLIO[guida])} ${esc(F.base[0].toUpperCase() + F.base.slice(1))}. Orientamento dedotto (±${F.tol}°), non misurato.</small></p>`;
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
function rigaDove(x, d, ad) {
  const w = x.finestre[0], dentro = ad !== null && x.finestre.some(f => ad >= f.da && ad <= f.a), altra = x.finestre[1] ? "oppure " + fmFin(x.finestre[1]) : "", fase = FASE_PUNTO[x.luceNome] || "d";
  const rail = c => `<span class="fl-dv-rail" aria-hidden="true"><i class="${c}"></i></span>`;
  const passata = ad !== null && x.finestre.length > 0 && x.finestre.every(f => f.a < ad);   // oggi e la fascia e' gia' finita: la riga si attenua
  if (!w || !x.citta) return `<li class="fl-dv-r">${rail("vuoto")}<div class="fl-dv-s"><b>${esc(x.nome)}</b><small>${esc(x.testo || "Nessun consiglio sul momento.")}</small></div></li>`;
  const sotto = [x.luceNome, w.orologio ? "orario indicativo" : "", altra, dentro ? "adesso" : "", passata ? "già passato" : "", x.aperto ? "" : "potrebbe non essere visitabile", x.conf === "bassa" ? "consiglio poco sicuro" : ""].filter(Boolean).join(" · ");
  const avv = x.coerente ? "" : `<small class="fl-dv-av">Non coincide con il programma: a quell'ora sei a ${esc(x.doveSei)}, non ${/^[AEIOU]/.test(x.citta) ? "ad " : "a "}${esc(x.citta)}.</small>`;
  const rg = x.regole, inf = rg && rg.righe.length ? `<small class="fl-dv-inf">${esc(rg.righe.join(" · "))}</small>` : "";
  const chi = rg && rg.chiusoOggi ? `<small class="fl-dv-av">Oggi è chiuso (${esc(GIORNO_SETT[new Date(d + "T00:00:00Z").getUTCDay()])}).</small>` : "", fuoriOr = avvisoOrario(w, rg && rg.orari), fo = fuoriOr ? `<small class="fl-dv-av">${esc(fuoriOr)}</small>` : "";
  const sc = scenaDi(x), pill = sc ? `<span class="fl-dv-sc"><i>${esc(sc.nome)}</i>${sc.altro ? `<i class="alt">+ ${esc(sc.altro.toLowerCase())}</i>` : ""}</span>` : "";
  const pin = x.link ? `<a class="fl-dv-go" href="${esc(x.link)}" aria-label="${esc("Apri " + x.nome + " in Guru Maps")}"><svg class="i" aria-hidden="true"><use href="#i-posizione"/></svg></a>` : "";
  return `<li class="fl-dv-r${passata ? " passata" : ""}">${rail(fase)}<div class="fl-dv-c"><button type="button" class="fl-dv-b${dentro ? " ora" : ""}" data-dv data-dv-l="${esc(x.citta)}" data-dv-g="${d}" data-dv-o="${x.ora}"${sc ? ` data-dv-s="${sc.id}"` : ""} data-dv-id="${esc(x.id)}" aria-label="${esc(x.nome + (sc ? ", " + sc.nome.toLowerCase() : "") + ", " + fmFin(w) + ". Tocca per vedere le condizioni a quell'ora in Il mio scatto.")}"><span class="fl-dv-o">${esc(A.fmt(w.da))}<small>${esc("–" + A.fmt(w.a))}</small></span><span class="fl-dv-t"><b>${esc(x.nome)}</b>${pill}${sotto ? `<small>${esc(sotto)}</small>` : ""}${inf}${htmlFacciataDove(x.id, d)}${chi}${fo}${avv}</span></button>${pin}</div></li>`;
}
function htmlDoveLista(d, ms) {
  const lista = doveScattare(d); if (!lista.length) return "";
  const t = Number.isFinite(ms) ? ms : Date.now(), ad = O.dataIst(t) === d ? adessoIndia(t) : null;
  const ord = lista.slice().sort((a, b) => daMin(a) - daMin(b) || a.nome.localeCompare(b.nome, "it")), righe = ord.map(x => rigaDove(x, d, ad));
  if (ad !== null) { let k = ord.findIndex(x => daMin(x) > ad); if (k < 0) k = ord.length; righe.splice(k, 0, `<li class="fl-dv-ora" role="status"><span class="fl-dv-rail" aria-hidden="true"><i></i></span><span class="fl-dv-oraT"><b>Adesso</b>${esc(A.fmt(Math.floor(ad)))}</span></li>`); }
  return `<ul class="fl-dv" data-dv-lista>${righe.join("")}</ul>`;
}
function widgetDove(d, I, ms, aperti) {
  const lista = htmlDoveLista(d, ms); if (!lista) return "";
  return accordion("dove", "Dove scattare", esc(sintesiDove(d, ms)), lista + `<p class="fs-nota">Il momento viene dalla ricerca sui luoghi, l'orario dal Sole del posto. Tocca un luogo per vedere luce e numeri a quell'ora; il pin lo apre in Guru Maps (coordinate da controllare). Regole e orari vengono da fonti pubbliche: riconfermali sul posto. Le facciate sono orientate secondo l'architettura nota, non misurate: gli orari della luce sono di massima.</p>`, aperti, "fl-dove", "data-dv-sint");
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
function htmlDashboard(ms, d, generica) {
  const t = Number.isFinite(ms) ? ms : Date.now(), oggi = O.dataIst(t), luogo = luogoDelGiorno(d), c = cit(luogo); if (!c) return "";
  const ad = adessoIndia(t), min = Math.floor(ad), mo = A.momento(c[0], c[1], oggi, min, O.TZ), L = A.luce(c[0], c[1], oggi, O.TZ); if (!mo || !L) return "";
  const gBar = { mattina: L.alba != null ? { alba: L.alba, blu: L.bluMattina, oro: L.oroMattina } : null, sera: L.tramonto != null ? { tramonto: L.tramonto, oro: L.oroSera, blu: L.bluSera, buio: L.notteInizio } : null };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "";
  const tile = (et, val, sub, attr, mod) => `<button type="button" class="db-t${mod ? " " + mod : ""}" ${attr}><span class="db-e">${esc(et)}</span><b>${esc(val)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
  // la luce adesso e tra quanto cambia
  const p = prossimiEventi(t, luogo), e = p && p.eventi[0], q = p && p.eventi[1];
  let tra = "";
  if (e) {
    const corpo = `<span class="db-tra-n">${esc(fmtTra(e.tra))}</span><span class="db-tra-t">${esc(e.t)} · ${esc(e.alle)}</span>${q ? `<small>poi ${esc(q.t)} ${esc(q.alle)}</small>` : ""}`;
    tra = giorniDi(luogo).includes(e.data) ? `<button type="button" class="db-tra" data-db-scatto data-db-l="${esc(luogo)}" data-db-g="${e.data}" data-db-o="${e.minuto}" aria-label="${esc(fmtTra(e.tra) + ": " + e.t + " alle " + e.alle + ". Tocca per vedere le condizioni a quell'ora.")}">${corpo}</button>` : `<div class="db-tra" role="status">${corpo}</div>`;
  }
  const hero = `<section class="db-h"><p class="db-e">Adesso · ${esc(nomeLuogo(luogo))} · ${esc(A.fmt(min))}</p><b class="db-luce">${esc(cap(mo.luceNome))}</b><div class="db-bar">${barraLuce(gBar, segnoOra(ad), 0)}</div>${tra}</section>`;
  // Sole, Luna, tramonto, stelle
  const so = mo.sole, lu = mo.luna, ill = Math.round(lu.illum * 100);
  const tSole = tile("Sole", so.sopra ? gradi(so.alt) : "Sotto", so.sopra ? "verso " + so.punto + " · sopra l'orizzonte" : gradi(-so.alt) + " sotto l'orizzonte", "data-db-scatto");
  const gl = (giorno(d) || {}).luna, tLuna = tile("Luna", (gl ? pct(gl.illum) : ill + "%"), (gl ? gl.nome : lu.nome) + " · " + (lu.sopra ? "alta " + gradi(Math.max(0, lu.alt)) : "sotto l'orizzonte"), 'data-db-acc="luce"');   // la percentuale e' quella dell'accordion «Luce, Luna e stelle» (stesso giorno), l'altezza e' di adesso
  const tTram = tile(L.tramonto != null && min < L.tramonto ? "Tramonto" : "Alba", A.fmt(L.tramonto != null && min < L.tramonto ? L.tramonto : (L.alba != null ? L.alba : 0)), (L.alba != null ? "alba " + A.fmt(L.alba) : "") + (L.oroSera ? " · dorata " + fmR(L.oroSera) : ""), 'data-db-acc="luce"');
  const C = A.stelle(c[0], c[1], oggi, O.TZ), qs = C && C.senzaLuna, [da, aa] = C ? (qs || C.buio) : [null, null];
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
  return `<div class="db" data-db data-db-g="${d}" aria-label="Adesso, in sintesi">${hero}<div class="db-g">${tSole}${tLuna}${tTram}${tStelle}</div>${tScena}${tesseraCielo(luogo, oggi, min, t)}${tDove}</div>`;
}
function htmlGiorno(d, I, generica, ms, aperti) {
  const g = giorno(d); if (!g) return "";
  return `<div class="fl-top"><h2>${esc(dataIt(d))} · ${esc(g.cittaSera || g.cittaMattina || "")}</h2></div>${accordion("luce", "Luce, Luna e stelle", esc(sintesiLuce(g)), widgetLuce(g) + `<div class="fl-r">${widgetLuna(g)}${widgetCielo(g, I)}</div>`, aperti)}${widgetConsigli(g, I, generica)}${widgetDove(d, I, ms, aperti)}`;
}
/* ---------- v110 · schermata «Il mio scatto» ---------- */
function giornoScelto(ms, scelto) { const oggi = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), { lista, sel } = giorniScelta(oggi); return lista.includes(scelto) ? scelto : sel; }
const selettoreModo = modo => `<div class="fl-modo" role="group" aria-label="Cosa vuoi vedere"><button type="button" data-fm="giorno" aria-pressed="${modo !== "scatto"}">Giorno</button><button type="button" data-fm="scatto" aria-pressed="${modo === "scatto"}">Il mio scatto</button></div>`;
/* v121: posizione dell'ora sulla barra di tutto il giorno (00:00 = 0%, 24:00 = 100%) */
const segnoOra = m => Math.round(Math.max(0, Math.min(100, m / 1440 * 100)) * 10) / 10;
function gruppiLuce(d, luogo, gps) { const c = cit(luogo, gps), L = c ? A.luce(c[0], c[1], d, O.TZ) : null; return L ? { mattina: { blu: L.bluMattina, oro: L.oroMattina }, sera: { oro: L.oroSera, blu: L.bluSera } } : null; }
/* ---------- v124 · conto alla rovescia: tra quanto cambia la luce (sempre rispetto a ADESSO in India, nel luogo scelto) ----------
   Gli eventi sono quelli della barra: ora blu, luce dorata, Sole che sorge e tramonta, buio per le stelle. Dopo l'ultimo evento di oggi si guarda domani. */
const EVENTI_LUCE = [["bluMattina", 0, "inizia l'ora blu"], ["oroMattina", 0, "inizia la luce dorata"], ["alba", null, "sorge il Sole"], ["oroMattina", 1, "finisce la luce dorata"], ["oroSera", 0, "inizia la luce dorata"], ["tramonto", null, "tramonta il Sole"], ["bluSera", 0, "inizia l'ora blu"], ["bluSera", 1, "finisce l'ora blu"], ["notteInizio", null, "inizia il buio per le stelle"], ["notteFine", null, "finisce il buio per le stelle"]];
const adessoIndia = ms => (((ms + O.TZ * 60000) % 86400000) + 86400000) % 86400000 / 60000;
function prossimiEventi(ms, luogo, gps) {
  const c = cit(luogo, gps); if (!c || !Number.isFinite(ms)) return null;
  const oggi = O.dataIst(ms), dom = A.dataSuccessiva(oggi), adesso = adessoIndia(ms), tutti = [];
  for (const [d, off] of [[oggi, 0], [dom, 1440]]) {
    const L = d ? A.luce(c[0], c[1], d, O.TZ) : null; if (!L) continue;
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
  return minuti === oraAttuale(t) && d === oggi && luogo === luogoIniziale(oggi, gps);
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
  I = I || (n => ""); const generica = versione === "android" ? "android" : versione === "generica", scatto_ = !!(opz && opz.modo === "scatto");   // v101: Giuditta e Davide (e chi non ha scelto un nome): niente attrezzatura
  let d = giornoScelto(ms, scelto); const oggiD = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), lstD = giorniScelta(oggiD).lista, dash = !scatto_ && !lstD.includes(scelto) && lstD.includes(oggiD);   // la dashboard c'e' solo se oggi e' un giorno del viaggio   // v137: nessun giorno scelto dalle card = dashboard «Adesso»
  if (scatto_ && !scelto && opz.luogo && luogoValido(opz.luogo, opz.gps)) d = giornoPerLuogo(opz.luogo, ms);   // v119: un luogo scelto porta al suo giorno (oggi, se ci si e'; altrimenti il primo)
  return `${selettoreModo(scatto_ ? "scatto" : "giorno")}${scatto_ ? htmlScatto(d, I, Object.assign({ ms }, opz), versione) : `${selettore(giorniScelta(O.dataIst(Number.isFinite(ms) ? ms : Date.now())).lista, dash ? null : d, O.dataIst(Number.isFinite(ms) ? ms : Date.now()))}${dash ? htmlDashboard(ms, d, generica) : ""}<div data-fl-corpo>${htmlGiorno(d, I, generica, ms, opz && opz.aperti)}</div>`}`;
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
const luogoIniziale = (d, gps) => gpsValido(gps) ? GPS_ID : luogoDelGiorno(d);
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
Object.assign(API, { FACCIATE, FAC_NOME, luceFaccia, finestreFaccia, testoFinestreFaccia, htmlFacciataDove, htmlFacciataScatto, REGOLE_LUOGO, noteLuogo, avvisoOrario, htmlCieloScatto, tesseraCielo, cieloDi, htmlDashboard, scenaDi, SCENA_LUOGO, FOLLA, passoManuale, etichettaPoseGiorno, quandoPose, datiPose, sintesiPose, righePose, widgetPoseNuovo, htmlCosaEPose, accordion, sintesiLuce, sintesiDove, htmlDoveLista, finestreDa, cittaVicina, doveScattare, widgetDove, MSG_BUSSOLA, rotta, scarto, testoDirezione, posRosa, rosaHtml, htmlDirezione, adessoVale, prossimiEventi, fmtTra, htmlTra, adessoIndia, EVENTI_LUCE, segnoOra, gruppiLuce, GPS_ID, gpsValido, luogoValido, luogoIniziale, nomeLuogo, soggiorno, giorniDi, intervalli, etichettaLuogo, giornoPerLuogo });
API.html = html; API.htmlGiorno = htmlGiorno; API.selettore = selettore; API.giorniScelta = giorniScelta;
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoLuce = API;
})(typeof window !== "undefined" ? window : globalThis);
