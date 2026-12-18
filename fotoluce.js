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
  // stelle: serata con Luna scura (sotto il 25%) e almeno un'ora di buio senza Luna
  if (g.stelle && g.stelle.senzaLuna && g.stelle.senzaLuna[1] - g.stelle.senzaLuna[0] >= 60) {
    const [da, aa] = g.stelle.senzaLuna, scura = l && l.illum <= 0.25;
    out.push({ k: "stelle", t: (scura ? "Notte buona per le stelle" : "Stelle: c'è una finestra senza Luna") + " · " + g.cittaCielo,
      s: "Dalle " + A.fmt(da) + " alle " + fm(aa) + ". Con il 26 mm f/2.8 sul cavalletto: posa fino a " + X.fmtPosa(t26) + " (le stelle restano puntiformi), ISO alto (di solito 3200-6400)." + (scura ? "" : " La Luna è " + pct(l.illum) + ": fuori dalla finestra schiarisce il cielo.") });
  }
  // luna luminosa: da fotografare con il tele
  if (l && l.illum >= 0.85 && l.sorge !== null) {
    const e = X.lunaEsposizione(100);
    out.push({ k: "luna", t: "Luna quasi piena", s: "Sorge alle " + A.fmt(l.sorge) + " (" + pct(l.illum) + " illuminata). Con il 70-180 f/2.8 a 180 mm: punta da f/11 e " + X.fmtPosa(e.tempoS) + " a ISO 100 come punto di partenza." });
  }
  // luce del mattino/sera: ora blu col cavalletto, luce dorata col tele
  const blu = (g.mattina && g.mattina.blu) || (g.sera && g.sera.blu);
  if (blu && blu[0] !== null) {
    out.push({ k: "blu", t: "Ora blu: cavalletto", s: "Con il 26 mm per architetture e paesaggi. Poca luce: tempi lunghi, quindi cavalletto e scatto con autoscatto o telecomando." });
  }
  if ((g.sera && g.sera.oro && g.sera.oro[0] !== null) || (g.mattina && g.mattina.oro && g.mattina.oro[0] !== null)) {
    out.push({ k: "oro", t: "Luce dorata: tele e 50 mm", s: "Il 70-180 per dettagli, volti e architetture lontane; il 50 mm f/1.8 per scene di strada con poca luce." });
  }
  // ND: acqua di giorno
  const c = ACQUA[g.cittaMattina] ? g.cittaMattina : ACQUA[g.cittaSera] ? g.cittaSera : null;
  if (c) {
    out.push({ k: "nd", t: "Filtro ND: " + ACQUA[c], s: "Di giorno, con ND 2000 un tempo di 1/100 s diventa " + X.fmtPosa(X.conND(1 / 100, 2000)) + ": l'acqua si liscia e le persone che passano spariscono. Serve il cavalletto." });
  }
  return out;
}

const API = { htmlAttrezzatura, consigli, giorno, TUTTI, testoLuna, testoCielo, riepilogo, dataIt };

/* ---------- schermata ---------- */
function riga(t, s) { return `<li><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ""}</li>`; }
function htmlGiorno(g, aperto) {
  const righe = [];
  if (g.mattina) righe.push(riga("Mattina · " + g.cittaMattina + " · alba " + A.fmt(g.mattina.alba), [fmR(g.mattina.blu) && "ora blu " + fmR(g.mattina.blu), fmR(g.mattina.oro) && "luce dorata " + fmR(g.mattina.oro)].filter(Boolean).join(" · ")));
  if (g.sera) righe.push(riga("Sera · " + g.cittaSera + " · tramonto " + A.fmt(g.sera.tramonto), [fmR(g.sera.oro) && "luce dorata " + fmR(g.sera.oro), fmR(g.sera.blu) && "ora blu " + fmR(g.sera.blu)].filter(Boolean).join(" · ")));
  const L = testoLuna(g.luna), C = testoCielo(g.stelle, g.luna);
  if (L.t) righe.push(riga("Luna · " + L.t, L.s));
  if (C.t) righe.push(riga(C.t, C.s + (g.cittaCielo ? " · a " + g.cittaCielo : "")));
  for (const c of consigli(g)) righe.push(`<li class="fl-c"><b>${esc(c.t)}</b><span>${esc(c.s)}</span></li>`);
  const em = g.mattina ? "alba " + A.fmt(g.mattina.alba) : g.sera ? "tramonto " + A.fmt(g.sera.tramonto) : "";
  return `<details class="ut-c"${aperto ? " open" : ""}><summary>${esc(g.titolo + " · " + (g.cittaMattina || g.cittaSera))}<em>${esc(em)}</em></summary><ul class="ut-l">${righe.join("")}</ul></details>`;
}

/* scheda «La mia attrezzatura»: cosa l'app sa e come lo usa; piu' una tabellina ND (tempo senza filtro -> con filtro) e le pose per le stelle */
function htmlAttrezzatura() {
  if (!X) return "";
  const a = X.ATTREZZATURA, st = X.stelleTabella();
  const stelle = st.map(o => `<li><b>${esc(o.nome)}</b><span>stelle puntiformi fino a ${esc(X.fmtPosa(o.npf))} (la regola del 500 darebbe ${esc(X.fmtPosa(o.r500))}: con 45 MP è troppo)</span></li>`).join("");
  const nd = [[2, 1 / 125], [64, 1 / 125], [1000, 1 / 125], [2000, 1 / 60]].map(([f, t]) => `<li><b>ND ${f} (${Math.round(X.stopND(f) * 10) / 10} stop)</b><span>${esc(X.fmtPosa(t))} diventa ${esc(X.fmtPosa(X.conND(t, f)))}</span></li>`).join("");
  return `<details class="ut-c"><summary>La mia attrezzatura<em>${a.obiettivi.length + 3}</em></summary><ul class="ut-l"><li><b>${esc(a.corpo.nome)}</b><span>45,7 MP, pieno formato · dati da ricontrollare</span></li>${a.obiettivi.map(o => `<li><b>${esc(o.nome)}</b></li>`).join("")}<li><b>${esc(a.nd.nome)}</b></li><li><b>Cavalletto</b></li></ul>
    <p class="nota">L'app usa questi dati per i consigli di ogni giorno (stelle, Luna, ora blu, acqua).</p>
    <p class="lbl">Stelle: posa massima</p><ul class="ut-l">${stelle}</ul>
    <p class="lbl">Filtro ND: tempi</p><ul class="ut-l">${nd}</ul></details>`;
}
function html(ms) {
  const oggi = O.dataIst(Number.isFinite(ms) ? ms : Date.now()), tutti = TUTTI(), r = riepilogo();
  const aperto = tutti.some(g => g.data === oggi) ? oggi : null;
  const lun = r ? `<p class="nota">La Luna nel viaggio: più luminosa ${esc(r.piena.titolo)} (${pct(r.piena.illum)}), più scura ${esc(r.nuova.titolo)} (${pct(r.nuova.illum)}). Per le stelle contano le sere con la Luna bassa o già tramontata.</p>` : "";
  return `<p class="nota">Orari dell’India, calcolati sul telefono: funzionano anche senza rete. La città è quella dove ti svegli (mattina) e dove sei al tramonto (sera).</p>${lun}
    ${htmlAttrezzatura()}
    ${tutti.map(g => htmlGiorno(g, g.data === aperto)).join("")}
    <p class="nota ut-f">Ora blu: Sole tra 4° e 8° sotto l’orizzonte. Luce dorata: tra 4° sotto e 6° sopra. Sono convenzioni: la luce cambia in modo graduale. Luna: orari con errore di pochi minuti. La Via Lattea non c’è: tra dicembre e gennaio il suo centro è nel cielo di giorno.</p>`;
}
API.html = html;
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoLuce = API;
})(typeof window !== "undefined" ? window : globalThis);
