
"use strict";
const P = window.PIANO, SC = window.SCENE;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ic = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

/* ================= Ritagli di carta animati (dal sito) ================= */
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const trz = (box, fn) => window.UIKit && UIKit.transizione ? UIKit.transizione(box, fn) : fn();   // cambio di contenuto con dissolvenza (definita in spese.js)
const MOTION = { loop: 6, fps: 12, enter: .75, exitAt: 5.25, exitDur: .5, boil: .8, composed: 2.6 };
const clamp01 = v => Math.min(1, Math.max(0, v));
const backOut = p => { const s = 1.9; p -= 1; return p * p * ((s + 1) * p + s) + 1; };
const easeIn = p => p * p * p;
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
let scenes = [];

class Scene {
  constructor(svg) {
    this.svg = svg; this.t = MOTION.composed; this.playing = !reduce.matches; this.visible = false; this.frame = -1; this.seen = false;
    this.layers = [...svg.querySelectorAll(".L")].map((g, i) => {
      let b = { x: 0, y: 0, width: 0, height: 0 };
      try { b = g.getBBox(); } catch {}
      const f = (g.dataset.from || "0,0,0").split(",").map(Number);
      return { g, i, cx: b.x + b.width / 2, cy: b.y + b.height / 2, fx: f[0], fy: f[1], fr: f[2] || 0, at: +g.dataset.in || 0, amp: +(g.dataset.amp || 2) };
    });
    this.render(true);
  }
  render(force) {
    const fi = Math.floor(this.t * MOTION.fps);
    if (!force && fi === this.frame) return;
    this.frame = fi;
    const tq = fi / MOTION.fps, tl = tq % MOTION.loop, still = reduce.matches;
    for (const L of this.layers) {
      let k = still ? 0 : 1 - backOut(clamp01((tl - L.at) / MOTION.enter));
      if (!still) k += easeIn(clamp01((tl - MOTION.exitAt - L.at * .2) / MOTION.exitDur));
      const w = 2 * Math.PI * tq / MOTION.loop + L.i * 1.7;
      const dx = L.fx * k + (still ? 0 : L.amp * Math.sin(w));
      const dy = L.fy * k + (still ? 0 : L.amp * .6 * Math.cos(w * 1.3));
      const rot = L.fr * k + (still ? 0 : (hash(fi * 7.3 + L.i * 13) - .5) * MOTION.boil);
      L.g.setAttribute("transform", `translate(${dx.toFixed(1)} ${dy.toFixed(1)}) rotate(${rot.toFixed(2)} ${L.cx.toFixed(1)} ${L.cy.toFixed(1)})`);
    }
  }
  replay() { this.t = reduce.matches ? MOTION.composed : 0; this.playing = !reduce.matches; this.render(true); }
}
function avviaScene() {
  scenes = [...document.querySelectorAll("#v-piano svg.scene")].map(s => new Scene(s));
  const io = new IntersectionObserver(es => {
    for (const e of es) {
      const s = scenes.find(x => x.svg === e.target); if (!s) continue;
      s.visible = e.isIntersecting;
      if (e.isIntersecting && !s.seen) { s.seen = true; s.replay(); }
    }
  }, { threshold: .3 });
  scenes.forEach(s => io.observe(s.svg));
  document.querySelectorAll("#v-piano .ch-scene").forEach(f => f.addEventListener("click", () => {
    const s = scenes.find(x => x.svg === f.querySelector("svg")); if (s) s.replay();
  }));
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (state.sez === "piano" && !document.hidden && !reduce.matches)
    for (const s of scenes) if (s.playing && s.visible) { s.t += dt; s.render(); }
  requestAnimationFrame(tick);
}

/* ================= Navigazione ================= */
/* v70: testi lunghi -> riassunto + «Leggi tutto» (apre la finestra «i» di sempre) */
const corto = (s, n) => { s = String(s || ""); if (s.length <= n) return s; const c = s.slice(0, n), p = Math.max(c.lastIndexOf(". "), c.lastIndexOf("; ")); return p > n * 0.5 ? c.slice(0, p + 1) : c.replace(/\s+\S*$/, "") + "…"; };
const paragrafi = s => { const fr = String(s || "").replace(/([.!?;])\s+/g, "$1\n").split("\n"), out = []; let cur = ""; for (const f of fr) { if (cur && (cur + " " + f).length > 220) { out.push(cur); cur = f; } else cur = cur ? cur + " " + f : f; } if (cur) out.push(cur); return out; };
const piuBtn = (titolo, par, etichetta = "Leggi tutto") => `<button type="button" class="info-b kit-piu" data-info="${esc(JSON.stringify({ t: titolo, p: par }))}" aria-haspopup="dialog" aria-label="${esc(etichetta + ": " + titolo)}">${esc(etichetta)}</button>`;
const state = { sez: "piano", tab: store.get("piano.tab", "rotta") };
try { const OG = window.Oggi, ii = OG ? OG.info(Date.now()) : null; if (ii && ii.fase === "viaggio" && store.get("piano.oggiGiorno", "") !== ii.data) { state.tab = "oggi"; store.set("piano.tab", "oggi"); store.set("piano.oggiGiorno", ii.data); } } catch {}   // in viaggio, ogni giorno la prima volta si apre «Oggi»
const chiMemorizzato = () => { try { return localStorage.getItem("chi") || ""; } catch { return ""; } };
const fotoVisibile = () => !!(window.FotoUI && FotoUI.visibile(chiMemorizzato(), ospiteOra()));   // v101: la pagina Foto la vedono i tre viaggiatori (non l'ospite); l'attrezzatura solo a Tommaso
function aggiornaFoto() { const b = document.querySelector(".nav button[data-sez=foto]"); if (!b) return; const v = fotoVisibile(); b.hidden = !v; if (!v && state.sez === "foto") vai("piano"); }
const ospiteOra = () => !!(window.Sync && Sync.ospite && Sync.ospite());   // account in sola lettura: vede solo Piano e Diario
function vai(sez) {
  if (sez === "foto" && !fotoVisibile()) sez = "piano";
  if (ospiteOra()) sez = "diario";   // v193: lo spettatore vede solo il diario
  state.sez = sez;
  document.querySelectorAll(".vista").forEach(v => v.hidden = v.id !== "v-" + sez);
  document.querySelectorAll(".nav button").forEach(b => {
    if (b.dataset.sez === sez) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (window.UIKit && UIKit.gps) { if (sez === "diario" && !ospiteOra()) UIKit.gps.start(); else UIKit.gps.stop(); }   // GPS continuo solo nel Diario
  const vs = document.getElementById("v-" + sez);   // entrata animata della sezione (righe una dopo l'altra, numeri che salgono)
  if (vs) { vs.classList.remove("ent"); void vs.offsetWidth; vs.classList.add("ent"); clearTimeout(vs._ent); vs._ent = setTimeout(() => vs.classList.remove("ent"), 1500); }
  document.dispatchEvent(new CustomEvent("sezione", { detail: sez }));
  scrollTo(0, 0);
}
document.querySelectorAll(".nav button[data-sez]").forEach(b => b.addEventListener("click", () => vai(b.dataset.sez)));

/* ================= Piano ================= */
const TEMA_DI = {}; P.tappe.forEach(t => TEMA_DI[t.id] = t.tema);
const PUNTO = ["dp", "ds", "di", "dp", "di", "dk", "dk", "ds"];   // colore del punto per città (come nel sito)

function giorniAllaPartenza() {
  const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
  const [y, m, d] = P.partenza.split("-").map(Number);
  return Math.round((new Date(y, m - 1, d) - oggi) / 86400000);
}
function testata() {
  const g = giorniAllaPartenza();
  const [y, m, d] = P.ritorno.split("-").map(Number);
  const oggi = new Date(); oggi.setHours(0, 0, 0, 0);
  const fine = Math.round((new Date(y, m - 1, d) - oggi) / 86400000);
  let valore, etichetta;
  if (g > 0) { valore = String(g); etichetta = g === 1 ? "giorno alla partenza" : "giorni alla partenza"; }
  else if (fine >= 0) { valore = String(1 - g); etichetta = "giorno di viaggio"; }
  else { valore = "Casa"; etichetta = "viaggio concluso"; }
  const stats = P.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  /* v176: in viaggio la testata sta in una riga, così «Oggi» si vede senza scorrere */
  if (g <= 0 && fine >= 0) return `<header class="hb hb-viaggio" data-tema="zafferano"><div class="k">Capodanno 2026/27</div><div class="lbl">Giorno <b>${esc(valore)}</b> di viaggio</div></header>`;
  return `<header class="hb" data-tema="zafferano"><div><div class="k">Capodanno 2026/27 · 25.12 → 10.01</div>
    <div class="big${valore.length > 4 ? " testo" : ""}">${esc(valore)}</div><div class="lbl">${esc(etichetta)}</div></div>
    <div class="carta">${SC.hero}</div></header><dl class="stats">${stats}</dl>`;
}
function tabs() {
  const t = (ospiteOra() ? [] : [["oggi", "Oggi"]]).concat([["rotta", "Rotta"], ["tappe", "Tappe"], ["luoghi", "Luoghi"]]).concat(ospiteOra() ? [] : [["utile", "Utile"], ["kit", "Il kit"]]);
  return `<div class="tabs tabs-p" role="tablist">` + t.map(([id, l]) =>
    `<input class="sr" type="radio" name="pt" id="pt-${id}" value="${id}"${state.tab === id ? " checked" : ""}><label for="pt-${id}"${id === "oggi" ? ' class="tab-oggi"' : ""}>${id === "oggi" ? ic("sole") : ""}<span>${l}</span></label>`).join("") + `</div>`;
}

function rotta() {
  const M = P.mappa;
  const land = M.regioni.map(([k, d]) => `<path class="rg-${k}" d="${d}"/>`).join("");
  const etich = M.etichette.map(([t, x, y]) => `<text class="reg-t" x="${x}" y="${y}">${esc(t.toUpperCase())}</text>`).join("");
  const tratte = M.tratte.map(([d, k]) => `<path class="${k === "road" ? "road" : k}" d="${d}"/>`).join("");
  const punti = M.citta.map((c, i) => `<g class="pt" data-i="${i}" tabindex="0" role="button" aria-label="${esc(c[0])}">
    <circle class="hit" cx="${c[1]}" cy="${c[2]}" r="22"/><circle class="dot ${PUNTO[i]}" cx="${c[1]}" cy="${c[2]}" r="${c[0] === "Ranakpur" ? 6 : 8}"/>
    <text x="${c[3]}" y="${c[4]}" text-anchor="${c[5]}">${esc(c[0])}</text></g>`).join("");
  const l = (cl) => `<svg viewBox="0 0 28 8" aria-hidden="true"><line class="${cl}" x1="2" y1="4" x2="26" y2="4"/></svg>`;
  return `<div class="mappa"><svg viewBox="0 0 600 600" role="img" aria-label="Mappa orientativa del percorso"><g class="land">${land}</g>${etich}${tratte}${punti}</svg></div>
  <div class="legenda"><span>${l("road")}strada</span><span>${l("rail")}treno notturno</span><span>${l("air")}volo</span><span>mappa orientativa</span></div>
  <div id="dett"></div>`;
}
function dettaglio(i) {
  const c = P.mappa.citta[i];
  document.querySelectorAll(".mappa .pt").forEach(g => g.classList.toggle("sel", +g.dataset.i === i));
  const box = $("#dett");
  box.innerHTML = `<div class="dett" data-tema="${esc(TEMA_DI[c[6]] || "zafferano")}"><h3>${esc(c[0])} · ${esc(c[8])}</h3><p>${esc(c[9])}</p><p>${esc(c[10])}</p>
    <button class="btn" type="button" data-tappa="${esc(c[7])}">Apri la tappa</button></div>`;
  box.querySelector("[data-tappa]").addEventListener("click", e => vaiATappa(e.currentTarget.dataset.tappa));
}

function giorno(g) {
  const ch = g.chips.length ? `<div class="ch">${g.chips.map(c => `<span>${esc(c)}</span>`).join("")}</div>` : "";
  const testo = g.testo.map(p => `<p>${esc(p)}</p>`).join("");
  const su = g.su ? `<div class="su"><p class="lbl">${esc(g.su.titolo)}</p><p>${esc(g.su.testo)}</p></div>` : "";
  const ved = g.vediamo.length ? `<p class="lbl">Cosa vediamo</p><ul>${g.vediamo.map(v => `<li><b>${esc(v.t)}</b><span>${esc(v.d)}</span></li>`).join("")}</ul>` : "";
  const luce = window.Oggi ? Oggi.testoLuceId(g.id) : "", fl = g.fatti.concat(luce ? [["Luce", luce]] : []);
  const met = window.Utile ? Utile.rigaMeteo(g.id) : "", fatti = fl.length || met ? `<dl>${fl.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}${met}</dl>` : "";
  const dd = g.dadecidere ? `<p style="margin-top:12px"><span class="pill">${esc(g.dadecidere.tag)}</span>${esc(g.dadecidere.testo)}</p>` : "";
  return `<details class="giorno" id="${esc(g.id)}"><summary><span class="dd"><b>${esc(g.data.split(".")[0])}.<br>${esc(g.data.split(".")[1])}</b><span>${esc(g.giorno)}</span></span>
    <span><span class="tt2">${esc(g.titolo)}</span><span class="hk">${esc(g.gancio)}</span>${ch}</span><span class="ico" aria-hidden="true"></span></summary>
    <div class="gcorpo">${testo}${su}${ved}${fatti}${dd}</div></details>`;
}
function tappa(t) {
  const foto = t.foto.length ? `<div class="fotos">${t.foto.map(f => `<figure><div class="ph"><img loading="lazy" src="${esc(f.src)}" alt="${esc(f.alt)}" style="object-position:${esc(f.pos)}"></div><figcaption>${esc(f.didascalia)}</figcaption></figure>`).join("")}</div>` : "";
  return `<section class="tappa" id="t-${esc(t.id)}" data-tema="${esc(t.tema)}">
    <div class="band"><div class="k">${esc(t.n)} / 05 · ${esc(t.nome)} · ${esc(t.date)} · ${esc(t.notti)}</div>
    <div class="word">${esc(t.parola)}</div><div class="sub">${esc(t.sottotitolo)}</div>
    <figure class="ch-scene" role="button" tabindex="0" aria-label="Rivedi l’animazione">${SC[t.id]}</figure></div>
    <p class="lead">${esc(t.lead)}</p>${foto}
    <div class="gg-t"><h3>Giorno per giorno</h3><button class="apri-tutto" type="button" data-tutti="${esc(t.id)}">Apri tutto</button></div>
    ${t.giorni.map(giorno).join("")}</section>`;
}
function tappe() { return P.tappe.map(tappa).join(""); }

/* ================= Luoghi: guida ai posti da vedere, per tappa ================= */
/* La spunta "visto" e' condivisa dai tre telefoni: ogni luogo e' un'impostazione ("visto:<id>") che viaggia con la sincronizzazione. Se due telefoni spuntano luoghi diversi si sommano; sullo stesso luogo vince l'ultimo. */
const LIVELLI = [["top", "Da non perdere"], ["tempo", "Se avanza tempo"], ["locale", "Locale e meno turistico"]];
const ORIGINE = { programma: "Dal programma", idea: "Idea" };
const vistoKey = id => "visto:" + id;
const inAttesa = {};   // valore appena scelto ma non ancora scritto: i tocchi veloci si sommano nel modo giusto
let codaVisti = Promise.resolve();
const eVisto = id => id in inAttesa ? inAttesa[id] : !!(window.Dati && Dati.pronto && Dati.imp(vistoKey(id)) === true);
const chiSono = () => { try { const v = localStorage.getItem("chi"); return window.Motore && Motore.IDS.includes(v) ? v : (window.Motore ? Motore.IDS[0] : "tommaso"); } catch { return "tommaso"; } };
function curiositaHtml(l) {
  const c = (l.curiosita || []).filter(x => x && x.t); if (!c.length) return "";
  return `<p class="lbl">Curiosità</p><ul class="lg-cu">${c.map(x => `<li>${esc(x.t)}${x.fonte ? `<span class="lg-f"> · ${esc(x.fonte)}</span>` : ""}${x.verificata ? "" : `<span class="lg-f"> · da verificare</span>`}</li>`).join("")}</ul>`;
}
function mappaLuogo(l) {
  const c = l.coord, M = window.Motore, g = c && M ? M.linkMappa(c[0], c[1], M.zoomLuogo(l)) : null;
  return g ? `<a class="btn s lg-m" href="${esc(g)}">${ic("posizione")}Apri in Guru Maps</a>` : "";
}
/* v67: orari, chiusure, extra e regole sulle date del programma (pratico-dati.js, per ora solo Delhi) */
function praticoHtml(l) {
  const p = window.PRATICO && window.PRATICO[l.id]; if (!p) return "";
  const riga = (k, v) => v ? `<dt>${esc(k)}</dt><dd>${esc(corto(v, 90))}${v.length > 90 ? " " + piuBtn(k, paragrafi(v), "Leggi") : ""}</dd>` : "";
  const extraP = (p.x || []).map(([v, inr]) => [v, inr ? `circa ${inr} ₹` : "prezzo non trovato"]);
  const bott = [
    p.r && p.r.length ? piuBtn("Regole · " + l.nome, p.r, `Regole (${p.r.length})`) : "",
    extraP.length ? piuBtn("Extra a pagamento · " + l.nome, extraP.map(x => [x[0], x[1]]).concat([["Prima di accettare", "concorda il prezzo e cosa comprende."]]), `Extra a pagamento (${extraP.length})`) : "",
    p.cp || p.n ? piuBtn("Avvisi e note · " + l.nome, [p.cp && ["Da sapere", p.cp], p.n && ["Nota della ricerca", p.n]].filter(Boolean), "Avvisi e note") : ""
  ].filter(Boolean).join("");
  const dett = [p.o && ["Orario", p.o], p.cs && ["Chiusura", p.cs], p.cp && ["Da sapere", p.cp], p.n && ["Nota", p.n]].filter(Boolean);
  const avv = p.a === false ? `<p class="lg-v">${ic("avviso", "g")}<span>Nelle date del programma potrebbe non essere visitabile. ${piuBtn("Potrebbe non essere visitabile", dett.length ? dett : ["Chiedi alla guida."], "Dettagli")}</span></p>` : "";
  const basso = p.c === "bassa" ? `<span class="lg-pc">Dato poco sicuro</span>` : "";
  return `<p class="lbl">Orari e regole ${basso}</p>${avv}<dl class="lg-pr">${riga("Orario", p.o)}${riga("Chiusura", p.cs)}${riga("Prenotare", p.p)}${riga("Momento migliore", p.m)}</dl>${bott ? `<div class="lg-pb">${bott}</div>` : ""}<p class="nota lg-pr-f">Ricerca del 02.12.2026: indicativo, può cambiare.</p>`;
}
function luogoHtml(l) {
  const gg = (l.giorni || []).map(([id, et]) => `<button type="button" class="lg-gg" data-giorno="${esc(id)}">${esc(et)}</button>`).join("");
  const sap = (l.sapere || []).map(s => `<li>${esc(s)}</li>`).join(""), org = ORIGINE[l.origine] || "Idea", v = eVisto(l.id);
  return `<div class="luogo${v ? " visto" : ""}" id="${esc(l.id)}" data-luogo="${esc(l.id)}" data-liv="${esc(l.livello)}" data-sig="${esc(sigRicordi(l.id))}">
    <button type="button" class="lg-ck" data-visto="${esc(l.id)}" role="checkbox" aria-checked="${v}" aria-label="Visto: ${esc(l.nome)}"><i>${ic("spunta", "g")}</i></button>
    <details class="lg-det"><summary><span class="lg-s"><span class="lg-o lg-o-${esc(l.origine)}">${esc(org)}</span>${l.durata ? `<span class="lg-d">${ic("orologio", "g")}${esc(l.durata)}</span>` : ""}<span data-ricchip>${chipRicordo(l.id)}</span></span><span class="lg-n">${esc(l.nome)}</span><span class="lg-u">${esc(l.uno)}</span><span class="ico" aria-hidden="true"></span></summary>
    <div class="lg-c"><div class="lg-ric" data-ric>${ricordoLuogoHtml(l)}</div><p class="lg-p">${esc(l.perche)}</p><p class="lbl">Da sapere</p><ul>${sap}</ul>${praticoHtml(l)}${curiositaHtml(l)}${gg ? `<p class="lbl">Nel programma</p><div class="lg-gs">${gg}</div>` : ""}
    ${window.Posti ? Posti.htmlVicini(l.id, ic) : ""}${mappaLuogo(l)}
    ${l.verifica ? `<p class="lg-v">${ic("avviso", "g")}<span>Da verificare: ${esc(l.verifica.length > 70 ? corto(l.verifica, 60) : l.verifica)}${l.verifica.length > 70 ? " " + piuBtn("Da verificare", paragrafi(l.verifica), "Leggi") : ""}</span></p>` : ""}</div></details></div>`;
}
const LG_ETI = { delhi: "Delhi", jaisalmer: "Jaisalmer", jodhpur: "Jodhpur · Udaipur", jaipur: "Jaipur · Agra", varanasi: "Varanasi" };
const tappaLuoghi = () => { const s = store.get("piano.luogo", ""); return P.tappe.some(t => t.id === s) ? s : P.tappe[0].id; };
/* Luoghi: una tappa alla volta, scelta da un menu a pillole (come la dashboard dei costi) */
/* i crediti delle foto (autore e licenza, richiesti da Wikimedia Commons) stanno in fondo alla pagina, chiusi: non sotto le foto */
function creditiHtml(g) {
  const L = g ? g.luoghi.filter(l => l.foto && l.foto.src) : []; if (!L.length) return "";
  const riga = l => { const f = l.foto, t = f.autore ? [f.autore, f.licenza].filter(Boolean).join(", ") : (f.fonte || "Wikimedia Commons"); return `<li><b>${esc(l.nome)}</b>${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(t)}</a>` : `<span>${esc(t)}</span>`}</li>`; };
  return `<details class="lg-cred"><summary>Crediti delle foto <span>${L.length}</span></summary><ul>${L.map(riga).join("")}</ul></details>`;
}
function luoghiCorpo(sel) {
  const G = window.GUIDA || {}, ix = P.tappe.findIndex(t => t.id === sel), t = P.tappe[ix], g = G[t.id];
  const avv = g && window.UIKit && UIKit.infoBtn ? UIKit.infoBtn("Come leggere le schede", g.avviso.replace(/\.\s+(?=[«A-ZÀ-Ý])/g, ".\n").split("\n")) : "";   // niente lookbehind: su iPhone piu' vecchi non si carica
  const testa = `<div class="cap-h"><div class="k">${esc(t.n)} / 05 · ${esc(t.nome)} · ${esc(t.date)}</div><div class="cap-t">${esc(t.parola)}</div>${g ? `<div class="cap-pills"><div class="cap-v" data-capv="${esc(t.id)}"></div>${window.Posti && Posti.nPosti(t.id) ? `<button type="button" class="cap-pst" data-posti-vai="${esc(t.id)}" aria-label="${Posti.nPosti(t.id)} posti da conoscere">${ic("sacchetto")}<span class="cap-pst-t">${Posti.nPosti(t.id)} posti<span class="cap-pst-x"> da conoscere</span></span></button>` : ""}</div>` : ""}${avv}</div>`;
  let corpo;
  if (!g) corpo = `<section class="cap cap-vuoto" data-tema="${esc(t.tema)}">${testa}<p class="sec cap-p">Guida in preparazione.</p></section>`;
  else {
    const sez = LIVELLI.map(([k, nome]) => { const l = g.luoghi.filter(x => x.livello === k); return l.length ? `<h3 class="cap-s">${nome} <span>${l.length}</span></h3>${l.map(luogoHtml).join("")}` : ""; }).join("");
    corpo = `<section class="cap" id="c-${esc(t.id)}" data-tema="${esc(t.tema)}">${testa}
      <h3 class="cap-s">In breve</h3><dl class="inbreve">${g.inBreve.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${window.LuoghiMappa ? LuoghiMappa.htmlBlocco(t.id) : ""}${sez}${window.Posti ? Posti.htmlTappa(t.id, ic) : ""}</section>`;
  }
  const nx = P.tappe[ix + 1], prossima = nx ? `<button type="button" class="btn s lg-next" data-lgt="${esc(nx.id)}">Prossima tappa: ${esc(LG_ETI[nx.id] || nx.nome)}</button>` : "";
  return corpo + prossima + creditiHtml(g);
}
function luoghi() {
  const sel = tappaLuoghi();
  const nav = `<div class="dsub lg-nav" role="tablist" aria-label="Tappe del viaggio">${P.tappe.map(x => `<button type="button" role="tab" class="dsub-b${x.id === sel ? " on" : ""}" aria-selected="${x.id === sel}" data-lgt="${esc(x.id)}" data-tema="${esc(x.tema)}">${esc(LG_ETI[x.id] || x.nome)}</button>`).join("")}</div>`;
  return `<div class="luoghi">${nav}<div class="lg-corpo">${luoghiCorpo(sel)}</div></div>`;
}
function centraPillola(liscio) {
  const n = $(".lg-nav"), b = n && n.querySelector(".on"); if (!b) return;
  const x = Math.max(0, b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2);
  if (liscio && !reduce.matches && n.scrollTo) n.scrollTo({ left: x, behavior: "smooth" }); else n.scrollLeft = x;
}
/* le pillole non vengono ridisegnate: cambiano classe sul posto (cosi' la loro transizione di colore parte) e cambia solo il contenuto sotto, con dissolvenza.
   «Prossima tappa» (in fondo) porta in cima alla tappa nuova; le pillole lasciano la pagina dov'e'. */
function cambiaTappaLuoghi(id, avanti) {
  const box = $(".lg-corpo"); if (!box || !P.tappe.some(t => t.id === id) || (id === tappaLuoghi() && !avanti)) return;
  const y = scrollY; store.set("piano.luogo", id);
  document.querySelectorAll(".lg-nav [data-lgt]").forEach(b => { const on = b.dataset.lgt === id; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
  centraPillola(true);
  trz(box, () => {
    box.innerHTML = luoghiCorpo(id); agganciaLuoghi(box); aggiornaVisti();
    scrollTo(0, avanti ? Math.max(0, $("#pc").getBoundingClientRect().top + scrollY - 8) : y);
  });
}
function agganciaLuoghi(r) {
  if (window.LuoghiMappa) LuoghiMappa.monta(r, { luogo: vaiALuogoGuida, posto: vaiAPosto });
  r.querySelectorAll("[data-giorno]").forEach(b => b.addEventListener("click", () => vaiAGiorno(b.dataset.giorno)));
  r.querySelectorAll("[data-visto]").forEach(b => b.addEventListener("click", () => cambiaVisto(b.dataset.visto)));
  r.querySelectorAll("[data-posto-vai]").forEach(b => b.addEventListener("click", () => vaiAPosto(b.dataset.postoVai)));   // v160: dal luogo al posto vicino
  r.querySelectorAll("[data-luogo-vai]").forEach(b => b.addEventListener("click", () => vaiALuogoGuida(b.dataset.luogoVai)));   // e dal posto al luogo
  r.querySelectorAll("[data-posti-vai]").forEach(b => b.addEventListener("click", () => vaiASezionePosti(b.dataset.postiVai)));
  r.querySelectorAll(".lg-next[data-lgt]").forEach(b => b.addEventListener("click", () => cambiaTappaLuoghi(b.dataset.lgt, true)));
  r.querySelectorAll(".lg-det").forEach(d => d.addEventListener("toggle", () => { if (d.open) caricaCarosello(d); }));   // le foto intere si caricano solo quando la scheda si apre (e, nel carosello, solo quella visibile e le vicine)
}
/* v160 · i posti sono guida del viaggio: dal luogo si va al posto vicino (si apre la sua scheda), dal posto al luogo, dalla testata alla sezione */
function evidenzia(el) { if (!el || reduce.matches) return; el.classList.remove("evid"); void el.offsetWidth; el.classList.add("evid"); setTimeout(() => el.classList.remove("evid"), 1600); }
function vaiAPosto(id) { const d = document.getElementById("pst-" + id); if (!d) return; d.open = true; d.scrollIntoView({ block: "center", behavior: reduce.matches ? "auto" : "smooth" }); evidenzia(d); }
function vaiALuogoGuida(id) { const el = document.getElementById(id), dt = el && el.querySelector(".lg-det"); if (!el) return; if (dt) { dt.open = true; caricaCarosello(dt); } el.scrollIntoView({ block: "start", behavior: reduce.matches ? "auto" : "smooth" }); evidenzia(el); }
function vaiASezionePosti(tappa) { const s = document.getElementById("posti-" + tappa); if (s) s.scrollIntoView({ block: "start", behavior: reduce.matches ? "auto" : "smooth" }); }
/* aggiorna le spunte e i conteggi senza ridisegnare (le schede aperte restano aperte) */
function aggiornaVisti() {
  aggiornaRicordiLuoghi(); aggiornaChiusi();
  document.querySelectorAll(".luogo[data-luogo]").forEach(el => {
    const v = eVisto(el.dataset.luogo); el.classList.toggle("visto", v);
    const b = el.querySelector("[data-visto]"); if (b && b.getAttribute("aria-checked") !== String(v)) b.setAttribute("aria-checked", String(v));
  });
  document.querySelectorAll("[data-capv]").forEach(el => {
    const cap = el.closest(".cap"), tot = cap.querySelectorAll(".luogo").length, n = cap.querySelectorAll(".luogo.visto").length;
    const txt = n === tot && tot ? `Visti tutti (${tot})` : `${n} di ${tot} visti`; if (el.textContent !== txt) el.textContent = txt; el.classList.toggle("tutti", n === tot && tot > 0);
  });
}
function cambiaVisto(id) {
  if (!window.Dati || ospiteOra()) return;
  const nuovo = !eVisto(id), l = Object.values(window.GUIDA || {}).flatMap(g => g.luoghi).find(x => x.id === id);
  inAttesa[id] = nuovo; aggiornaVisti();
  codaVisti = codaVisti.then(() => Dati.init()).then(() => Dati.impostaK(vistoKey(id), nuovo, chiSono(), `${l ? l.nome : id}: ${nuovo ? "visto" : "da vedere"}`))
    .catch(e => console.log("visto", e)).then(() => { if (inAttesa[id] === nuovo) delete inAttesa[id]; aggiornaVisti(); });   // le scritture partono una dopo l'altra, nell'ordine dei tocchi
}
/* ================= Ricordi dei luoghi (v76): arrivano da soli dal Diario, in base al GPS (vedi Motore.luogoDiRicordo). Qui si sceglie solo la copertina. ================= */
const luogoDaId = id => Object.values(window.GUIDA || {}).flatMap(g => g.luoghi).find(x => x.id === id);
const tuttiLuoghi = () => Object.values(window.GUIDA || {}).flatMap(g => g.luoghi);
const copKey = id => "visto:cop:" + id;      // il prefisso «visto:» e' l'unico che l'account ospite puo' leggere: cosi' vede le stesse copertine
let cacheRL = { k: null, m: new Map() };
function mappaRicordi() {
  const rs = window.Dati && Dati.pronto ? Dati.ricordi() : [], k = rs.map(r => r.id + ":" + r.version + (r.deleted ? "d" : "")).join("|");
  if (k !== cacheRL.k) cacheRL = { k, m: Motore.ricordiPerLuogo(rs, tuttiLuoghi()) };
  return cacheRL.m;
}
function datiLuogo(id) {
  const lista0 = (mappaRicordi().get(id) || []).filter(Motore.haContenutoLuogo), scelto = window.Dati && Dati.pronto ? Dati.imp(copKey(id)) : undefined;
  const lista = Motore.ordinaConCopertina(lista0, scelto), cop = Motore.copertinaDi(lista, scelto);
  return { lista, cop, nImm: lista.filter(r => Motore.immagineRicordo(r)).length };
}
const ricordiDi = id => datiLuogo(id).lista;
const sigRicordi = id => { const d = datiLuogo(id); return d.lista.map(r => r.id + ":" + r.version).join("|") + "|c:" + (d.cop || "") + (ospiteOra() ? "o" : ""); };
const chipRicordo = id => { const n = ricordiDi(id).length; return n ? `<span class="lg-o lg-o-ric">${ic("camera", "g")}${n > 1 ? n + " ricordi" : "Ricordo"}</span>` : ""; };
const creditoFoto = f => { const t = f.autore ? [("Foto: " + f.autore), f.licenza].filter(Boolean).join(" · ") : ("Foto: " + (f.fonte || "Wikimedia Commons")); return f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t); };
/* la foto della guida (l.foto, con autore e licenza) si vede solo finche' nessuno ha caricato la propria.
   I ricordi del luogo sono un carosello: la copertina per prima, poi gli altri per data e ora. Si scorre col dito, con le frecce o con la tastiera. Le foto si leggono solo per la diapositiva visibile e le vicine. */
function diapositivaHtml(l, r, i, n, dl) {
  /* i puntini stanno sulla foto di ogni diapositiva (quello acceso e' la diapositiva stessa): si aggiornano da soli scorrendo, senza codice. Oltre 8 ricordi diventano «3/12». */
  const pt = n < 2 ? "" : n <= 8 ? `<span class="lg-pt" aria-hidden="true">${Array.from({ length: n }, (_, k) => `<i${k === i ? ' class="on"' : ""}></i>`).join("")}</span>` : `<span class="lg-pt num" aria-hidden="true">${i + 1}/${n}</span>`;
  const im = Motore.immagineRicordo(r), semplice = im && im.tipo === "foto", ovr = im && { video: "video", modello: "cubo", sfera: "giro" }[im.tipo];
  const foto = im ? `<button type="button" class="lg-foto" data-lr="foto" data-rid="${esc(r.id)}" data-pid="${semplice ? esc(im.id) : ""}" aria-label="${semplice ? "Ingrandisci la foto" : "Apri il ricordo"}"><img data-foto-l="${esc(im.id)}" alt="Foto di ${esc(l.nome)}"><span class="sec manca-t">Foto non presente su questo telefono.</span>${ovr ? `<span class="ic-ov">${ic(ovr, "g")}</span>` : ""}${pt}</button>` : "";
  const testo = r.text ? `<p class="lg-com">${esc(r.text)}</p>` : "";
  const eCop = dl.cop === r.id, cb = im && dl.nImm > 1 ? (ospiteOra() ? (eCop ? `<span class="lg-cop on">${ic("stella", "g")}Copertina</span>` : "")
    : `<button type="button" class="lg-cop${eCop ? " on" : ""}" data-lr="cop" data-lid="${esc(l.id)}" data-rid="${esc(r.id)}" aria-pressed="${eCop}">${ic("stella", "g")}${eCop ? "Copertina" : "Usa come copertina"}</button>`) : "";
  return `<div class="lg-sl${im ? "" : " solo"}" role="group" aria-roledescription="diapositiva" aria-label="${i + 1} di ${n}" data-rid="${esc(r.id)}">${foto}${testo}<p class="lg-by">${esc(Motore.nome(r.createdBy))} · ${esc(Motore.fmtGiornoBreve(Motore.giornoChiave(r.when, r.tzMin)))}, ${esc(Motore.fmtOra(r.when, r.tzMin))}</p>${cb}<button type="button" class="lg-apri" data-lr="apri" data-rid="${esc(r.id)}" aria-label="Apri il ricordo nel Diario">${ic("avanti", "g")}</button></div>`;
}
function caroselloHtml(l, dl) {
  const lista = dl.lista, n = lista.length;
  return `<div class="lg-cw"><div class="lg-car" data-i="0" tabindex="${n > 1 ? 0 : -1}" role="group" aria-roledescription="carosello" aria-label="Ricordi di ${esc(l.nome)}">${lista.map((r, k) => diapositivaHtml(l, r, k, n, dl)).join("")}</div></div>`;
}
function ricordoLuogoHtml(l) {
  const dl = datiLuogo(l.id); let h = "";
  if (!dl.nImm && l.foto && l.foto.src) h += `<figure class="lg-foto lg-stock"><img loading="lazy" src="${esc(l.foto.src)}" alt="${esc(l.foto.alt || l.nome)}"></figure>`;
  if (dl.lista.length) h += caroselloHtml(l, dl);
  else if (!ospiteOra()) h += `<p class="nota lg-vuoto">Nessun ricordo qui ancora: quelli che salvi nel Diario con la posizione di questo posto compaiono da soli.</p>`;
  return h;
}
/* carosello: si scorre col dito; qui si tiene la posizione e si caricano le foto vicine */
const indiceCar = car => { const w = car.clientWidth; return w ? Math.max(0, Math.min(car.children.length - 1, Math.round(car.scrollLeft / w))) : (+car.dataset.i || 0); };
function attivaVicine(car, i) {
  [i - 1, i, i + 1].forEach(k => {
    const s = car.children[k]; if (!s || s.dataset.car) return; s.dataset.car = "1";
    s.querySelectorAll("img[data-foto-l]").forEach(im => { im.dataset.foto = im.dataset.fotoL; im.removeAttribute("data-foto-l"); });
    if (window.UIKit) UIKit.caricaMiniature(s);
  });
}
function altezzaCar(car) { const s = car.children[indiceCar(car)]; if (s && s.offsetHeight) car.style.height = s.offsetHeight + "px"; }   // il carosello e' alto come la diapositiva che si vede, non come la piu' alta
function aggiornaCar(car, forza) {
  const i = indiceCar(car); if (!forza && String(i) === car.dataset.i) return;
  car.dataset.i = i; attivaVicine(car, i); altezzaCar(car);
}
function vaiACar(car, i, liscio) {
  i = Math.max(0, Math.min(car.children.length - 1, i)); car.dataset.i0 = i;
  if (!car.clientWidth) { car.dataset.i = i; car.dataset.pos = "1"; return; }          // scheda chiusa: ci si sposta quando si apre
  car.scrollTo({ left: i * car.clientWidth, behavior: liscio && !reduce.matches ? "smooth" : "auto" }); aggiornaCar(car);
}
function caricaCarosello(radice) {
  radice.querySelectorAll(".lg-car").forEach(car => { if (car.dataset.pos && car.clientWidth) { car.scrollLeft = (+car.dataset.i || 0) * car.clientWidth; delete car.dataset.pos; } aggiornaCar(car, true); });
}
addEventListener("resize", () => document.querySelectorAll(".lg-car").forEach(c => { if (c.clientWidth) { c.scrollLeft = indiceCar(c) * c.clientWidth; altezzaCar(c); } }));
/* quando una foto del carosello finisce di caricarsi la diapositiva diventa piu' alta: il carosello si riallinea (senza questo la prima diapositiva restava tagliata) */
document.addEventListener("load", e => { const im = e.target; if (im && im.tagName === "IMG" && im.closest) { const car = im.closest(".lg-car"); if (car) altezzaCar(car); } }, true);
document.addEventListener("scroll", e => { const t = e.target; if (t && t.classList && t.classList.contains("lg-car")) aggiornaCar(t); }, true);
document.addEventListener("keydown", e => {
  const car = e.target && e.target.classList && e.target.classList.contains("lg-car") ? e.target : null; if (!car || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
  e.preventDefault(); vaiACar(car, indiceCar(car) + (e.key === "ArrowRight" ? 1 : -1), true);
});
function aggiornaRicordiLuoghi() {
  if (!window.UIKit) return;
  document.querySelectorAll(".luogo[data-luogo]").forEach(el => {
    const id = el.dataset.luogo, sig = sigRicordi(id); if (el.dataset.sig === sig) return;
    const l = luogoDaId(id); if (!l) return; el.dataset.sig = sig;
    const c = el.querySelector("[data-ric]"), ch = el.querySelector("[data-ricchip]");
    const car0 = c && c.querySelector(".lg-car"), vecchi = new Set(car0 ? [...car0.children].map(s => s.dataset.rid) : []), qui = car0 ? (car0.children[indiceCar(car0)] || {}).dataset : null, ridQui = qui ? qui.rid : null;
    if (c) c.innerHTML = ricordoLuogoHtml(l); if (ch) ch.innerHTML = chipRicordo(id);
    const car = c && c.querySelector(".lg-car");
    if (car) {                                                      // resta sul ricordo che si stava guardando; se ne e' arrivato uno nuovo scritto da chi usa questo telefono, si va a quello
      const lista = ricordiDi(id), nuovo = vecchi.size ? lista.find(r => !vecchi.has(r.id) && r.createdBy === chiSono()) : null, k = lista.findIndex(r => r.id === (nuovo ? nuovo.id : ridQui));
      if (k > 0) vaiACar(car, k, false);
    }
    const d = el.querySelector(".lg-det"); if (d && d.open) caricaCarosello(d);
  });
}
/* «Mostra all'autista»: schermo pieno con l'indirizzo in hindi (e la frase «portami qui»), da far leggere a chi guida */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-kit-hi]"); if (!b || !window.UIKit) return;
  const U = UIKit, hi = String(b.dataset.kitHi || "").split("\n"), ind = b.dataset.kitInd || "";
  const pg = U.apri(`${U.topBar("Da mostrare")}<div class="voc-g kit-hg"><p class="voc-it">${esc(b.dataset.kitNome || "")}</p><p class="voc-hi l" lang="hi">${hi.map(r => esc(r)).join("<br>")}</p><p class="voc-pr">${esc(ind)}</p></div>`); if (pg) pg.classList.add("pg-voc");
});
/* scelta della copertina: e' una impostazione condivisa («visto:cop:<luogo>» = id del ricordo), come le spunte «visto» */
async function scegliCopertina(lid, rid) {
  if (!window.Dati || ospiteOra()) return; const l = luogoDaId(lid);
  try { await Dati.init(); await Dati.impostaK(copKey(lid), rid, chiSono(), `${l ? l.nome : lid}: copertina scelta`); if (window.UIKit) UIKit.toast("Copertina scelta."); }
  catch (e) { console.log("copertina", e); if (window.UIKit) UIKit.toast("Non riesco a salvare la scelta.", true); }
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-lr]"); if (!b || b.closest(".pagina")) return; const az = b.dataset.lr;
  if (az === "apri") { if (window.DiarioUI && DiarioUI.apriRicordo) DiarioUI.apriRicordo(b.dataset.rid); }
  else if (az === "foto") { const r = (window.Dati ? Dati.ricordi() : []).find(x => x.id === b.dataset.rid); if (!r) return; if (b.dataset.pid && window.UIKit) UIKit.apriFotoGrande(b.dataset.pid, r.title || "Foto"); else if (window.DiarioUI && DiarioUI.apriRicordo) DiarioUI.apriRicordo(r.id); }
  else if (az === "cop") scegliCopertina(b.dataset.lid, b.dataset.rid);
});
/* ===== Kit, «Da chiudere»: le spunte sono condivise tra i telefoni (impostazioni «chiuso:...», sincronizzate come le spunte dei luoghi) ===== */
const inAttesaC = {};
const eChiuso = k => k in inAttesaC ? inAttesaC[k] : !!(window.Dati && Dati.pronto && Dati.imp(k) === true);
const chiusoDa = k => { const i = window.Dati && Dati.pronto ? Dati.impInfo(k) : null; return i && i.valore === true && i.by ? Motore.nome(i.by) : ""; };
const valChiusi = (f, tot) => f === tot ? "Tutto fatto" : f === 0 ? `${tot} da fare` : `${tot - f} da fare su ${tot}`;
function aggiornaChiusi() {
  const cc = [...document.querySelectorAll("[data-chiuso]")]; if (!cc.length) return;
  cc.forEach(c => {
    const k = c.dataset.chiuso, v = eChiuso(k); if (c.checked !== v) c.checked = v;
    const w = c.closest("label").querySelector("[data-da]"), da = v ? (chiusoDa(k) ? "Fatto da " + chiusoDa(k) : "Fatto") : ""; if (w && w.textContent !== da) w.textContent = da;
  });
  const val = document.querySelector("[data-chiusi-val]"), t = valChiusi(cc.filter(c => c.checked).length, cc.length); if (val && val.textContent !== t) val.textContent = t;
}
function cambiaChiuso(k, nuovo, titolo) {
  if (!window.Dati || ospiteOra()) return;
  inAttesaC[k] = nuovo; aggiornaChiusi();
  codaVisti = codaVisti.then(() => Dati.init()).then(() => Dati.impostaK(k, nuovo, chiSono(), `Da chiudere · ${titolo}: ${nuovo ? "fatto" : "da fare"}`))
    .catch(e => console.log("chiuso", e)).then(() => { if (inAttesaC[k] === nuovo) delete inAttesaC[k]; aggiornaChiusi(); });
}
/* le spunte fatte prima, salvate solo su questo telefono, passano nella versione condivisa (una volta sola) */
async function migraChiusi() {
  const vecchie = store.get("piano.chiusi", null); if (!vecchie || typeof vecchie !== "object" || !window.Dati || ospiteOra()) return;
  const k = P.kit.find(x => x.id === "k-aperti"), voci = k ? k.voci : [];
  await Dati.init();
  for (const [i, v] of Object.entries(vecchie)) {
    const d = voci[+i]; if (v !== true || !d) continue; const chiave = Motore.chiaveChiuso(d[0]);
    if (Dati.imp(chiave) === undefined) await Dati.impostaK(chiave, true, chiSono(), `Da chiudere · ${d[0]}: fatto`);
  }
  store.set("piano.chiusi", null); aggiornaChiusi();
}
if (window.Dati) { Dati.onChange(aggiornaVisti); Dati.init().then(() => { aggiornaVisti(); migraChiusi().catch(e => console.log("migra", e)); }); }

const iconaSez = id => (P.kitIcone && P.kitIcone[id]) || "info";
const segnoVoce = (sez, t, ex) => { const s = Motore.kitSegno(iconaSez(sez), Motore.kitIcona(sez, t, ex, iconaSez(sez))); return s ? `<i class="kit-v">${ic(s)}</i>` : `<i class="kit-bar" aria-hidden="true"></i>`; };
/* v68: hotel con indirizzo, telefono e frase da mostrare all'autista (i dati stanno in Supabase, riga «k-hotel»: qui non c'e' niente di privato) */
const hotelHtml = ex => {
  if (!ex || !ex.ind) return "";
  const href = window.Sos && Sos.telHref ? Sos.telHref(ex.tel) : null, nomeH = String(ex.ind).split(",")[0];
  return `<small class="kit-ind">${esc(ex.ind)}</small><div class="kit-az">${href ? `<a class="kit-lk" href="${esc(href)}">${ic("telefono")}Chiama</a>` : ""}${ex.hi ? `<button type="button" class="kit-lk kit-au" data-kit-hi="${esc(ex.hi)}" data-kit-nome="${esc(nomeH)}" data-kit-ind="${esc(ex.ind)}">${ic("persona")}Mostra all’autista</button>` : ""}</div>`;
};
const kitVoce = (sez, v) => {
  const t = v[0], d = v[1], ex = v[2] && typeof v[2] === "object" ? v[2] : {}, url = sez === "k-hotel" ? Motore.linkHotel(t, ex) : null;
  const lungo = typeof d === "string" && d.length > 150, et = ex.t ? `<em class="kit-et${ex.k === "av" ? " av" : ""}">${esc(ex.t)}</em>` : "";
  return `<li>${segnoVoce(sez, t, ex)}<div>${et}<b>${esc(t)}</b><span>${esc(lungo ? corto(d, 130) : d)}</span>${lungo ? piuBtn(t, paragrafi(d)) : ""}${sez === "k-hotel" ? hotelHtml(ex) : ""}${url ? `<a class="kit-lk" href="${esc(url)}" target="_blank" rel="noopener">${ic("posizione")}Apri su Google Maps</a>` : ""}</div></li>`;
};
function kit() {
  const ris = (window.Sync && Sync.riservato) ? Sync.riservato() : {};
  const testa = (id, titolo, val) => `<summary><i class="kit-ic">${ic(iconaSez(id))}</i><span><span class="ktit">${esc(titolo)}</span>${val}</span><span class="ico" aria-hidden="true"></span></summary>`;
  const voce = k => {
    if (k.id === "k-aperti") {
      const righe = k.voci.map(([t, d]) => { const key = Motore.chiaveChiuso(t), v = eChiuso(key), da = v ? (chiusoDa(key) ? "Fatto da " + chiusoDa(key) : "Fatto") : "";
        return `<label><input type="checkbox" data-chiuso="${esc(key)}"${v ? " checked" : ""}><div><b>${esc(t)}</b><span>${esc(d)}</span><small data-da>${esc(da)}</small></div></label>`; });
      const fatti = k.voci.filter(([t]) => eChiuso(Motore.chiaveChiuso(t))).length;
      return `<details class="kit-i" id="${esc(k.id)}" data-k="${esc(k.id)}">${testa(k.id, k.titolo, `<span class="kval" data-chiusi-val>${esc(valChiusi(fatti, k.voci.length))}</span>`)}<div class="kit-c"><div class="chiudere">${righe.join("")}</div></div></details>`;
    }
    const r = k.pubblico ? k : ris[k.id], ok = !!(r && Array.isArray(r.voci)), titolo = (ok && r.titolo) || k.titolo, n = ok ? r.voci.length : 0;
    const valore = ok ? (r.valore || `${n} ${n === 1 ? "voce" : "voci"}`) : "", nota = ok ? r.nota : null;
    const voci = ok ? r.voci : [["Non ancora scaricato", "Si scarica da solo quando c’è la rete e resta poi sul telefono, anche senza rete.", { i: "scarica" }]];
    const corpo = `<ul>${voci.map(v => kitVoce(k.id, v)).join("")}</ul>` + (nota ? (nota.length > 170 ? `<p class="nt">${esc(corto(nota, 120))} ${piuBtn("Note e avvisi", paragrafi(nota))}</p>` : `<p class="nt">${esc(nota)}</p>`) : "");
    return `<details class="kit-i" id="${esc(k.id)}" data-k="${esc(k.id)}">${testa(k.id, titolo, valore ? `<span class="kval">${esc(valore)}</span>` : "")}<div class="kit-c">${corpo}</div></details>`;
  };
  const ordine = [...P.kit].sort((a, b) => (b.id === "k-aperti") - (a.id === "k-aperti"));
  const f = P.guard && P.guard.foto;
  const guard = `<section class="guard"><div class="k">Come guardiamo</div><h2>Fotografiamo da ospiti.</h2>
    ${f ? `<figure><div class="ph"><img loading="lazy" src="${esc(f.src)}" alt="${esc(f.alt)}"></div><figcaption>${esc(f.didascalia)}</figcaption></figure>` : ""}
    <ol class="regole">${P.regole.map(([t, d]) => `<li><div><b>${esc(t)}</b><span>${esc(d)}</span></div></li>`).join("")}</ol></section>`;
  return `<section class="kit"><div class="k">Il kit</div><h2>Le cose da sapere, prima di partire.</h2>${ordine.map(k => voce(k) + (k.id === "k-voli-regole" && window.DocumentiUI ? DocumentiUI.html() : "")).join("")}</section>` + guard;
}

function renderPiano() {
  const v = $("#v-piano");
  v.innerHTML = testata() + tabs() + `<div id="pc">${(ultimoHtml = contenuto())}</div>`;
  v.querySelectorAll("input[name=pt]").forEach(r => r.addEventListener("change", () => { state.tab = r.value; store.set("piano.tab", r.value); trz($("#pc"), aggiornaContenuto); setTimeout(() => { inVista(); barraPiano(); }, 260); }));
  sfumaSchede(v.querySelector(".tabs-p"));
  agganciaContenuto(); avviaScene();
}
const menoMoto = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
/* prima della partenza la testata è alta: scegliendo una sezione la si porta in vista */
function inVista() {
  const t = $("#v-piano .tabs-p"); if (!t || state.tab === "oggi") return;
  const y = t.getBoundingClientRect().top;
  if (y > innerHeight * .35) window.scrollTo({ top: window.scrollY + y - 8, behavior: menoMoto() ? "auto" : "smooth" });
}
/* quando le sezioni scorrono via resta una barra con il nome di quella aperta: il tasto SOS non copre più i contenuti, e un tocco riporta su */
let barraP = null;
function barraPiano() {
  const t = $("#v-piano .tabs-p"), su = state.sez === "piano" && !!t && t.getBoundingClientRect().bottom < 0;
  if (!barraP) {
    if (!su) return;
    barraP = document.createElement("button"); barraP.type = "button"; barraP.className = "pn-top";
    barraP.addEventListener("click", () => window.scrollTo({ top: 0, behavior: menoMoto() ? "auto" : "smooth" }));
    document.body.appendChild(barraP);
  }
  const nome = su ? (t.querySelector("input:checked+label span") || {}).textContent || "Piano" : null;
  if (nome && barraP.dataset.nome !== nome) { barraP.dataset.nome = nome; barraP.innerHTML = `<span>${esc(nome)}</span><i aria-hidden="true">↑</i>`; barraP.setAttribute("aria-label", nome + ": torna in cima"); }
  barraP.classList.toggle("su", su); barraP.tabIndex = su ? 0 : -1;
  document.body.classList.toggle("pn-su", su);
}
addEventListener("scroll", barraPiano, { passive: true }); document.addEventListener("sezione", () => setTimeout(barraPiano, 60));
/* se le schede non ci stanno, il bordo sfumato dice che si scorre */
function sfumaSchede(t) {
  if (!t) return;
  const agg = () => { t.classList.toggle("altro-dx", t.scrollLeft + t.clientWidth < t.scrollWidth - 2); t.classList.toggle("altro-sx", t.scrollLeft > 2); };
  t.addEventListener("scroll", agg, { passive: true }); requestAnimationFrame(agg);
}
function contenuto() { return state.tab === "oggi" ? (window.OggiUI ? OggiUI.html() : "") : state.tab === "rotta" ? rotta() : state.tab === "tappe" ? tappe() : state.tab === "luoghi" ? luoghi() : state.tab === "utile" ? (window.Utile ? Utile.html() : "") : kit(); }
let ultimoHtml = "", rimandato = false;
function aggiornaContenuto() { ultimoHtml = contenuto(); $("#pc").innerHTML = ultimoHtml; agganciaContenuto(); avviaScene(); }
/* dati arrivati dalla sincronizzazione: non si ridisegna se non cambia nulla, né mentre si sta scrivendo in Oggi (si chiuderebbe la tastiera) */
function arrivatiDati() {
  if (!(state.sez === "piano" && (state.tab === "kit" || state.tab === "oggi"))) return;
  const a = document.activeElement;
  if (a && a.matches && a.matches("#pc input")) {
    if (!rimandato) { rimandato = true; a.addEventListener("blur", () => setTimeout(() => { rimandato = false; arrivatiDati(); }, 400), { once: true }); }
    return;
  }
  if (contenuto() !== ultimoHtml) aggiornaContenuto();
}
function agganciaContenuto() {
  const pc = $("#pc");
  pc.querySelectorAll(".mappa .pt").forEach(g => {
    g.addEventListener("click", () => dettaglio(+g.dataset.i));
    g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dettaglio(+g.dataset.i); } });
  });
  if (state.tab === "rotta") dettaglio(0);
  pc.querySelectorAll("[data-tutti]").forEach(b => b.addEventListener("click", () => {
    const l = b.closest(".tappa").querySelectorAll("details"); const apri = [...l].some(d => !d.open);
    l.forEach(d => d.open = apri); b.textContent = apri ? "Chiudi tutto" : "Apri tutto";
  }));
  pc.querySelectorAll(".lg-nav [data-lgt]").forEach(b => b.addEventListener("click", () => cambiaTappaLuoghi(b.dataset.lgt, false)));
  agganciaLuoghi(pc); centraPillola(false);
  aggiornaVisti();
  if (window.DocumentiUI) DocumentiUI.aggancia(pc);
  pc.querySelectorAll("[data-chiuso]").forEach(c => c.addEventListener("change", () => { const b = c.closest("label").querySelector("b"); cambiaChiuso(c.dataset.chiuso, c.checked, b ? b.textContent : c.dataset.chiuso); }));
}
function vaiAGiorno(id) {
  state.tab = "tappe"; store.set("piano.tab", "tappe"); renderPiano();
  const el = document.getElementById(id); if (el) { el.open = true; el.scrollIntoView({ block: "start" }); }
}
function vaiATappa(id) {
  state.tab = "tappe"; store.set("piano.tab", "tappe"); renderPiano();
  const el = document.getElementById("t-" + id); if (el) el.scrollIntoView({ block: "start" });
}

/* ================= Spese e Diario: segnaposto ================= */
function vuoto(id, titolo, frase) { $(id).innerHTML = `<h1>${titolo}</h1><div class="vuoto"><p>${frase}</p></div>`; }
if (window.SpeseUI) SpeseUI.mount($("#v-spese")); else vuoto("#v-spese", "Spese", "Le spese non si sono caricate: riapri l’app.");
if (window.DiarioUI) DiarioUI.mount($("#v-diario")); else vuoto("#v-diario", "Diario", "Il diario non si è caricato: riapri l’app.");
if (window.FotoUI) FotoUI.mount($("#v-foto"));
if (window.VocabolarioUI) VocabolarioUI.mount($("#v-vocabolario")); else vuoto("#v-vocabolario", "Vocabolario", "Il vocabolario non si è caricato: riapri l’app.");

renderPiano(); vai("piano");
/* ruolo: l'account ospite vede solo Piano e Diario e non modifica niente */
let _osp = null;
function applicaRuolo() {
  const o = ospiteOra(); if (o === _osp) return; _osp = o;
  document.body.classList.toggle("ospite", o);
  if (o) { if (state.tab === "kit" || state.tab === "utile" || state.tab === "oggi") { state.tab = "rotta"; store.set("piano.tab", "rotta"); } vai("diario"); }
  renderPiano();
}
if (window.Sync) { Sync.onStato(applicaRuolo); applicaRuolo(); }
document.addEventListener("chi-cambiato", aggiornaFoto); if (window.Sync) Sync.onStato(aggiornaFoto); aggiornaFoto();
document.addEventListener("riservato", arrivatiDati);
document.addEventListener("piano-tab", e => { state.tab = e.detail; store.set("piano.tab", e.detail); if (state.sez !== "piano") vai("piano"); renderPiano(); });
document.addEventListener("piano-giorno", e => { if (state.sez !== "piano") vai("piano"); vaiAGiorno(e.detail); });
requestAnimationFrame(tick);

try { const o = screen.orientation; if (o && o.lock) o.lock("portrait").catch(() => {}); } catch (e) {}   // dove il sistema lo permette (Android); su iPhone il sito non puo' bloccare la rotazione
/* aggiornamenti: la nuova versione si scarica da sola in sottofondo e aspetta; parte quando tocchi «Aggiorna» (o alla prossima apertura dell'app).
   Il pulsante guarda SEMPRE la versione in attesa in quel momento (se nel frattempo ne e' arrivata una piu' nuova, parte quella). */
let aggiornaOra = false;
function barraAggiorna(reg) {
  if ($(".agg-bar")) return; const el = document.createElement("div"); el.className = "agg-bar"; el.setAttribute("role", "status");
  el.innerHTML = `<span>Aggiornamento pronto</span><button type="button">Aggiorna</button>`; document.body.appendChild(el);
  $("button", el).addEventListener("click", () => {
    const w = reg.waiting; if (!w) { location.reload(); return; }
    $("button", el).disabled = true; $("span", el).textContent = "Aggiorno…"; aggiornaOra = true; w.postMessage("salta"); setTimeout(() => location.reload(), 4000);
  });
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(reg => {
    const attesa = () => { if (reg.waiting && navigator.serviceWorker.controller) barraAggiorna(reg); };
    attesa();
    reg.addEventListener("updatefound", () => { const w = reg.installing; if (w) w.addEventListener("statechange", () => { if (w.state === "installed") attesa(); }); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (aggiornaOra) location.reload(); });
}

/* v193 · iPhone, app sulla Home (difetto di iOS 26): dopo la tastiera o al rientro nell'app lo schermo resta «corto» e tutto cio' che sta in basso finisce a meta'.
   Si confronta con l'altezza piena vista prima alla stessa larghezza: prima si spinge la pagina di 1 px (iOS rimisura), se non basta si abbassa a mano. */
(function () {
  if (window.navigator.standalone !== true) return;
  const vv = window.visualViewport, radice = document.documentElement;
  const chiave = () => "altezza-piena:" + window.innerWidth;
  const piena = () => +localStorage.getItem(chiave()) || 0;
  const scrive = () => { const a = document.activeElement; return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|file|button|range)$/.test(a.type)); };
  let t = 0;
  const posto = giu => { radice.classList.toggle("vp-corto", giu > 0); radice.style.setProperty("--giu", giu + "px"); };
  const manca = () => piena() - window.innerHeight;
  function guarda() {
    if (scrive() || (vv && vv.scale > 1.01)) return posto(0);
    if (window.innerHeight > piena()) localStorage.setItem(chiave(), window.innerHeight);
    if (manca() <= 40 && !(vv && vv.offsetTop > 1)) return posto(0);
    window.scrollBy(0, 1); window.scrollBy(0, -1);
    setTimeout(() => { if (!scrive()) posto(manca() > 40 ? manca() : 0); }, 200);
  }
  const chiedi = () => { clearTimeout(t); t = setTimeout(guarda, 250); };
  ["focusout", "focusin", "pageshow", "resize", "orientationchange"].forEach(n => window.addEventListener(n, chiedi));
  window.addEventListener("scroll", chiedi, { passive: true }); document.addEventListener("visibilitychange", chiedi);
  if (vv) vv.addEventListener("resize", chiedi);
  guarda();
})();
