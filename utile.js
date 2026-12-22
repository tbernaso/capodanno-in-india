/* utile.js · la scheda «Utile» del Piano (nebbia, meteo, piano B, prezzi e truffe) e la riga «Meteo» dentro ogni giorno.
   Due parti: LOGICA pura (si prova in Node) e SCHERMATE (solo nel browser). Dati in utile-dati.js (pubblici); previsioni da meteo.js.
   Non c'e' niente di riservato: voli, orari e telefoni stanno nel Kit e nelle pagine SOS. L'account ospite non vede ne' la scheda ne' il meteo. */
(function (root) {
"use strict";
const D = root.UTILE_DATI || (typeof require !== "undefined" ? require("./utile-dati.js") : null);
const M = root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null);
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const CAMBIO_BASE = 101.71;
const nf = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0, useGrouping: "always" });

/* ---------- logica ---------- */
const intervallo = (a, b) => a === b ? nf.format(a) : nf.format(a) + "–" + nf.format(b);
function eurIntervallo(a, b, cambio) {
  const c = cambio > 0 ? cambio : CAMBIO_BASE, x = Math.round(a / c * 100), y = Math.round(b / c * 100);
  return x === y ? M.fmtEUR(x) : M.fmtEUR(x).replace(" €", "") + "–" + M.fmtEUR(y);
}
/* «36–47 ₹ (≈ 0,35–0,46 €)», con «a persona» o «a barca» dove serve */
function prezzoTesto(t, cambio) {
  const per = t.per === "persona" ? " a persona" : t.per === "barca" ? " a barca" : "";
  return intervallo(t.min, t.max) + " ₹" + per + " (≈ " + eurIntervallo(t.min, t.max, cambio) + ")";
}
const tariffeDi = c => D.tariffe.filter(t => t.citta === c), truffeDi = c => D.truffe.filter(t => t.citta === c);
const climaDi = c => D.clima.find(x => x.citta === c) || null;
const CITTA = D ? D.clima.map(x => x.citta) : [];
const NEBBIA = { alta: "nebbia: rischio alto", media: "nebbia: rischio medio", bassa: "nebbia: rischio basso" };
/* quando c'e' la previsione: il giorno e' nei 16 giorni da oggi (data dell'India)? */
function inFinestra(iso, ms, giorni) {
  const oggi = O.dataIst(ms), n = O.giorniTra(oggi, iso); return n >= 0 && n <= (giorni || 16) - 1;
}
/* testo della riga «Meteo» di un giorno, dato il modulo Meteo (o un finto per provare) */
function testoMeteoGiorno(iso, Met, ms, cacheTs) {
  const t = Met.testoPerData(iso);
  if (t) { const d = Met.dati(); return t + (d && ms - d.ts > 24 * 3600000 ? " · salvato il " + Met.quandoIst(d.ts).replace(" alle ", " alle ") : ""); }
  if (O.giorniTra(O.dataIst(ms), iso) < 0) return "";
  return inFinestra(iso, ms) ? "non ancora scaricato: serve la rete" : "previsione dal " + Met.disponibileDa(iso);
}
const API = { CAMBIO_BASE, intervallo, eurIntervallo, prezzoTesto, tariffeDi, truffeDi, climaDi, CITTA, NEBBIA, inFinestra, testoMeteoGiorno };

/* ---------- schermate ---------- */
function avvia() {
  const K = root.UIKit, doc = root.document, Met = root.Meteo;
  if (!K || !doc || !D) return;
  const { esc, ic, toast } = K;
  const ospite = () => !!(root.Sync && root.Sync.ospite && root.Sync.ospite());
  const cambio = () => { try { return K.cambio(); } catch { return CAMBIO_BASE; } };
  const badge = '<span class="lg-o lg-o-verifica">Da verificare</span>';
  const [a, m, g] = String(D.consultato).split("-");
  const cittaOggi = () => root.Sos && root.Sos.cittaOra ? root.Sos.cittaOra(Date.now()) : null;

  const piu = (t, p, et) => `<button type="button" class="info-b kit-piu" data-info="${esc(JSON.stringify({ t, p }))}" aria-haspopup="dialog">${esc(et)}</button>`;
  const corto = (s, n) => { s = String(s || ""); if (s.length <= n) return s; const c = s.slice(0, n), p = Math.max(c.lastIndexOf(". "), c.lastIndexOf("; ")); return p > n * 0.5 ? c.slice(0, p + 1) : c.replace(/\s+\S*$/, "") + "…"; };
  const parti = s => { const f = String(s || "").replace(/([.!?;])\s+/g, "$1\n").split("\n"), out = []; let cur = ""; for (const x of f) { if (cur && (cur + " " + x).length > 220) { out.push(cur); cur = x; } else cur = cur ? cur + " " + x : x; } if (cur) out.push(cur); return out; };
  const sezione = (id, icona, titolo, sotto, corpo) => `<details class="ut-s" data-ut-s="${id}"><summary><i class="ut-ic">${ic(icona)}</i><span><span class="ut-t1">${esc(titolo)}</span><span class="ut-t2">${esc(sotto)}</span></span><span class="ico" aria-hidden="true"></span></summary><div class="ut-b">${corpo}</div></details>`;
  function htmlNebbia() {
    const n = D.nebbia, t9 = n.volo9.split(":")[0], t10 = n.rientro10.split(":")[0];
    return `<p class="ut-av">${ic("avviso", "g")}<span>${esc(corto(n.sintesi, 160))} ${piu("Nebbia: il rischio vero", parti(n.sintesi).concat(parti(n.ore)), "Leggi tutto")}</span></p>
      <div class="lg-pb">${piu(t9, parti(n.volo9.slice(n.volo9.indexOf(":") + 1).trim()), t9.length > 34 ? "Volo del 9 gennaio" : t9)}${piu(t10, parti(n.rientro10.slice(n.rientro10.indexOf(":") + 1).trim()), t10.length > 34 ? "Rientro del 10 gennaio" : t10)}</div>
      <details class="ut-c"><summary>Episodi degli ultimi inverni<em>${n.episodi.length}</em></summary>${n.episodi.map(e => `<p class="nota"><b>${esc(e.data)}</b> · ${esc(e.testo)} <i>(${esc(e.fonte)})</i></p>`).join("")}</details>`;
  }
  function stato() {
    if (!Met) return "";
    const d = Met.dati(), er = Met.errore();
    if (Met.inCorso()) return "Aggiorno le previsioni…";
    const base = !d ? "Previsioni non ancora scaricate: servono la rete e un po’ di pazienza. Appena c’è rete l’app le prende da sola."
      : "Previsioni aggiornate il " + Met.quandoIst(d.ts) + " (ora dell’India)" + (Met.vecchia() ? ". Sono vecchie: senza rete restano queste." : ".");
    return base + (er ? " Ultimo tentativo non riuscito: riprova con la rete." : "");
  }
  const mesiTxt = cl => { const r = Math.round, m = cl.mesi || {}, p = []; if (m.dic) p.push("dicembre " + r(m.dic[0]) + "–" + r(m.dic[1]) + " °C"); if (m.gen) p.push("gennaio " + r(m.gen[0]) + "–" + r(m.gen[1]) + " °C"); return p.join(" · "); };
  const nebbiaTxt = cl => { const g = cl.giorniNebbia || {}, p = []; if (g.dic != null) p.push("dicembre " + Math.round(g.dic)); if (g.gen != null) p.push("gennaio " + Math.round(g.gen)); return p.join(" · "); };
  /* minima e massima «di solito» per i mesi in cui si e' in quella citta' (dic/gen dalle date della visita); se non ci sono dati: la stima copiata da un'altra citta' */
  const mesiVisita = cl => { const d = String(cl.date || ""), p = []; if (/\/12\//.test(d)) p.push("dic"); if (/\/01\//.test(d)) p.push("gen"); return p; };
  function tempVisita(cl) {
    const m = cl.mesi || {}, usati = mesiVisita(cl).filter(k => m[k]), lista = usati.length ? usati : Object.keys(m).filter(k => m[k]);
    if (!lista.length) return cl.stima ? { min: cl.stima.tmin, max: cl.stima.tmax, stima: true } : null;
    return { min: Math.min(...lista.map(k => m[k][0])), max: Math.max(...lista.map(k => m[k][1])), stima: false };
  }
  const r0 = Math.round, NOME_MESE = { dic: "Dicembre", gen: "Gennaio" };
  function htmlCittaMeteo(c) {
    const cl = climaDi(c), prev = Met ? Met.perCitta(c) : [], tv = cl ? tempVisita(cl) : null, g = cl && cl.giorniNebbia || {}, m = cl && cl.mesi || {};
    const temp = tv ? `<span class="mc-t"><b>${tv.stima ? "~" : ""}${r0(tv.min)}–${r0(tv.max)}°</b><small>${tv.stima ? "stimato" : "di solito"}</small></span>` : `<span class="mc-t"><small>dati non trovati</small></span>`;
    const tiles = [["dic", m.dic], ["gen", m.gen]].filter(x => x[1]).map(([k, v]) => `<div class="mc-x"><small>${NOME_MESE[k]}</small><b>${r0(v[0])}–${r0(v[1])} °C</b></div>`).join("")
      + (cl && cl.stima && !Object.keys(m).length ? `<div class="mc-x mc-w"><small>Stima, non un dato</small><b>${esc(cl.stima.tmin + "–" + cl.stima.tmax)} °C</b><span>Per ${esc(c)} non ho trovato dati: valori copiati da ${esc(cl.stima.da)}. ${badge}</span></div>` : "");
    const fog = [g.dic != null && "dicembre " + Math.round(g.dic), g.gen != null && "gennaio " + Math.round(g.gen)].filter(Boolean).join(" · ");
    const nebbia = `<div class="mc-x mc-w"><small>Nebbia</small><b>${esc(NEBBIA[cl ? cl.nebbia : "bassa"].replace("nebbia: ", ""))}</b>${fog ? `<span>Giorni nebbiosi in media: ${esc(fog)}</span>` : ""}</div>`;
    const p = prev.length ? `<p class="mc-h">${ic("calendario")}Previsioni</p><ul class="mc-p">${prev.map(x => `<li><b>${esc(Met.etichettaGiorno(x.d))}</b><span>${esc(x.testo)}</span></li>`).join("")}</ul>` : `<p class="mc-no">Previsioni non ancora disponibili: compaiono circa 15 giorni prima.</p>`;
    return `<details class="ut-c mc" data-meteo-c="${esc(c)}"${c === cittaOggi() ? " open" : ""}><summary><span class="mc-n"><b>${esc(c)}</b><small>${esc(cl ? cl.date : "")}</small><em class="n-${esc(cl ? cl.nebbia : "bassa")}">${esc(NEBBIA[cl ? cl.nebbia : "bassa"])}</em></span>${temp}<span class="ico" aria-hidden="true"></span></summary>
      <div class="mc-b"><div class="mc-g">${tiles}${nebbia}</div><p class="mc-h">${ic("valigia")}Cosa mettere</p><p class="mc-v">${esc(cl ? cl.nota : "")}${cl && cl.conf === "bassa" && !cl.stima ? " " + badge : ""}</p>${p}<p class="mc-f">Fonte: ${esc(cl ? (cl.fonte || "—") : "—")}</p></div></details>`;
  }
  function htmlMeteo() {
    return `<p class="nota ut-st" data-meteo-stato>${esc(stato())}</p>
      <button type="button" class="btn s piu-b" data-ut="meteo">${ic("aggiorna")}Aggiorna ora</button>${CITTA.map(htmlCittaMeteo).join("")}
      <p class="nota">Previsioni: Open-Meteo.com; qualità dell’aria: CAMS ENSEMBLE via Open-Meteo. Coprono circa 16 giorni; per le date più lontane c’è solo il clima tipico. «Giorni nebbiosi» non vuol dire voli fermi: conta quanto è fitta.</p>`;
  }
  function htmlPianoB() {
    return D.pianoB.map(p => `<details class="ut-c"><summary>${esc(p.titolo)}</summary><ol class="ut-o">${p.passi.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      <p class="nota"><b>Costi:</b> ${esc(p.costi)} ${p.conf !== "alta" ? badge : ""}</p></details>`).join("");
  }
  function htmlPrezzi() {
    return `<p class="ut-av">${ic("avviso", "g")}<span><b>Regola unica:</b> fissa il prezzo e la destinazione PRIMA di salire. Se non vuoi trattare, usa il tassametro o un’app (Uber, Ola).</span></p>
      <p class="lbl">Prezzi giusti</p><ul class="ut-l">${D.prezzi.map(p => `<li><b>${esc(p.voce)}</b><span>${esc(prezzoTesto({ min: p.min, max: p.max, per: "" }, cambio()))}</span></li>`).join("")}</ul>
      ${CITTA.map(c => { const t = tariffeDi(c), r = truffeDi(c); return `<details class="ut-c"${c === cittaOggi() ? " open" : ""}><summary>${esc(c)}<em>${t.length}</em></summary>
        ${t.map(x => `<div class="ut-t"><b>${esc(x.mezzo)}</b><span class="nota">${esc(x.tratta)}</span><p>${esc(prezzoTesto(x, cambio()))} ${x.conf === "bassa" ? badge : ""}</p>${x.regola ? `<p class="nota">${esc(x.regola)}</p>` : ""}</div>`).join("")}
        <p class="lbl">Attenzione a</p><ul class="ut-l">${r.map(x => `<li><b>${esc(x.cosa)}</b><span>${esc(x.come)}</span></li>`).join("")}</ul></details>`; }).join("")}`;
  }
  function htmlSalute() {
    const s = D.salute, [a, m, g] = s.consultato.split("-"), lista = v => `<ul class="ut-l">${v.map(x => `<li><b>${esc(x)}</b></li>`).join("")}</ul>`;
    const vac = v => `<li><b>${esc(v.nome)} · ${esc(v.racc)}</b><span>${esc(v.tempo)}. ${esc(v.nota)}</span></li>`;
    return `<p class="lbl">Vaccinazioni: sei ancora in tempo</p><ul class="ut-l">${s.vaccini.filter(v => v.senso).map(vac).join("")}</ul>
      <p class="lbl">Non fanno in tempo a proteggerti del tutto</p><ul class="ut-l">${s.vaccini.filter(v => !v.senso).map(vac).join("")}</ul>
      <p class="nota">Fonti: ${esc(s.fonti)}.</p>
      <details class="ut-c"><summary>Stomaco e acqua<em>${s.stomaco.portare.length + s.stomaco.regole.length}</em></summary>
        <p class="lbl">Da portare</p>${lista(s.stomaco.portare)}<p class="lbl">Come ci si comporta</p>${lista(s.stomaco.regole)}<p class="nota">${esc(s.stomaco.allarme)}</p></details>
      <details class="ut-c"><summary>Aria e mascherina<em>1</em></summary><p class="nota">${esc(s.aria.testo)}</p><p class="nota">${esc(s.aria.mascherina)}</p><p class="nota">Fonte: ${esc(s.aria.fonte)}.</p></details>
      <details class="ut-c"><summary>Morso di cane o scimmia<em>${s.morso.length}</em></summary>${lista(s.morso)}</details>
      <details class="ut-c"><summary>Farmaci personali<em>${s.farmaci.length}</em></summary>${lista(s.farmaci)}</details>
      <p class="nota">Ricerca del ${esc(g + "." + m + "." + a)}. Dove manca la fonte non l’ho scritto.</p>`;
  }
  function html() {
    return `<section class="ut"><div class="k">Utile</div><h2>Consigli per il viaggio.</h2>
      ${sezione("nebbia", "avviso", "Nebbia", "il rischio vero per voli e treni", htmlNebbia())}
      ${sezione("meteo", "sole", "Meteo e vestiti", "previsioni e clima delle 7 città", `<div data-meteo-sez>${htmlMeteo()}</div>`)}
      ${sezione("pianob", "valigia", "Se qualcosa salta", D.pianoB.length + " scenari", `<p class="nota">Prima di tutto chiama l’agenzia: ha prenotato lei auto, hotel e treno.</p>${htmlPianoB()}`)}
      ${sezione("salute", "croce", "Salute", "vaccini, stomaco, aria e morsi", htmlSalute())}
      ${sezione("prezzi", "ricevuta", "Quanto costa", "prezzi giusti e come non farsi fregare", htmlPrezzi())}
      <p class="nota ut-f">Ricerca del ${esc(g + "." + m + "." + a)} su fonti pubbliche. «Da verificare» = senza fonte o non confermato. Le tariffe sono indicative, in rupie, con l’equivalente al cambio dell’app.</p></section>`;
  }
  function disegnaMeteo() {
    if (!Met) return;
    doc.querySelectorAll("[data-meteo-sez]").forEach(box => {
      const aperte = [...box.querySelectorAll("details[open]")].map(d => d.dataset.meteoC); box.innerHTML = htmlMeteo();
      box.querySelectorAll("details").forEach(d => { if (aperte.includes(d.dataset.meteoC)) d.open = true; });
    });
    aggiornaGiorni();
  }
  function rigaMeteo(id) {
    if (!Met || ospite() || !O) return ""; const r = O.perId(id); if (!r) return "";
    const t = testoMeteoGiorno(r.d, Met, Date.now()); return t ? `<dt>Meteo</dt><dd data-meteo="${esc(r.d)}">${esc(t)}</dd>` : "";
  }
  function aggiornaGiorni() {
    if (!Met) return; doc.querySelectorAll("[data-meteo]").forEach(e => { const t = testoMeteoGiorno(e.dataset.meteo, Met, Date.now()); if (t) e.textContent = t; });
  }
  doc.addEventListener("click", async e => {
    const b = e.target.closest ? e.target.closest("[data-ut=meteo]") : null; if (!b || !Met) return;
    b.disabled = true; const r = await Met.aggiorna({ forza: true }); b.disabled = false;
    toast(r.stato === "ok" ? "Previsioni aggiornate." : r.stato === "errore" ? "Non riesco ad aggiornare: restano le ultime previsioni." : "Senza rete: restano le ultime previsioni.", r.stato === "errore");
  });
  if (Met && Met.onCambia) Met.onCambia(disegnaMeteo);
  API.html = html; API.rigaMeteo = rigaMeteo; API.disegnaMeteo = disegnaMeteo; API.aggancia = () => {};
}

if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.Utile = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
