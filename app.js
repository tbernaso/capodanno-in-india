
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
const state = { sez: "piano", tab: store.get("piano.tab", "rotta") };
const ospiteOra = () => !!(window.Sync && Sync.ospite && Sync.ospite());   // account in sola lettura: vede solo Piano e Diario
function vai(sez) {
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
document.querySelectorAll(".nav button").forEach(b => b.addEventListener("click", () => vai(b.dataset.sez)));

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
  return `<header class="hb" data-tema="zafferano"><div><div class="k">Capodanno 2026/27 · 25.12 → 10.01</div>
    <div class="big${valore.length > 4 ? " testo" : ""}">${esc(valore)}</div><div class="lbl">${esc(etichetta)}</div></div>
    <div class="carta">${SC.hero}</div></header><dl class="stats">${stats}</dl>`;
}
function tabs() {
  const t = [["rotta", "Rotta"], ["tappe", "Tappe"], ["luoghi", "Luoghi"]].concat(ospiteOra() ? [] : [["kit", "Il kit"]]);
  return `<div class="tabs tabs-p" role="tablist">` + t.map(([id, l]) =>
    `<input class="sr" type="radio" name="pt" id="pt-${id}" value="${id}"${state.tab === id ? " checked" : ""}><label for="pt-${id}"><span>${l}</span></label>`).join("") + `</div>`;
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
  const fatti = g.fatti.length ? `<dl>${g.fatti.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : "";
  const dd = g.dadecidere ? `<p style="margin-top:12px"><span class="pill">${esc(g.dadecidere.tag)}</span>${esc(g.dadecidere.testo)}</p>` : "";
  return `<details class="giorno" id="${esc(g.id)}"><summary><span class="dd"><b>${esc(g.data)}</b><span>${esc(g.giorno)}</span></span>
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
function luogoHtml(l) {
  const gg = (l.giorni || []).map(([id, et]) => `<button type="button" class="lg-gg" data-giorno="${esc(id)}">${esc(et)}</button>`).join("");
  const sap = (l.sapere || []).map(s => `<li>${esc(s)}</li>`).join(""), org = ORIGINE[l.origine] || "Idea", v = eVisto(l.id);
  return `<div class="luogo${v ? " visto" : ""}" id="${esc(l.id)}" data-luogo="${esc(l.id)}" data-liv="${esc(l.livello)}">
    <button type="button" class="lg-ck" data-visto="${esc(l.id)}" role="checkbox" aria-checked="${v}" aria-label="Visto: ${esc(l.nome)}"><i>${ic("spunta", "g")}</i></button>
    <details class="lg-det"><summary><span class="lg-s"><span class="lg-o lg-o-${esc(l.origine)}">${esc(org)}</span>${l.durata ? `<span class="lg-d">${ic("orologio", "g")}${esc(l.durata)}</span>` : ""}</span><span class="lg-n">${esc(l.nome)}</span><span class="lg-u">${esc(l.uno)}</span><span class="ico" aria-hidden="true"></span></summary>
    <div class="lg-c"><p class="lg-p">${esc(l.perche)}</p><p class="lbl">Da sapere</p><ul>${sap}</ul>${curiositaHtml(l)}${gg ? `<p class="lbl">Nel programma</p><div class="lg-gs">${gg}</div>` : ""}
    <a class="btn s lg-m" href="https://maps.apple.com/?q=${encodeURIComponent(l.q)}" target="_blank" rel="noopener">${ic("posizione")}Apri in Mappe (serve la rete)</a>
    ${l.verifica ? `<p class="lg-v">${ic("avviso", "g")}<span>Da verificare: ${esc(l.verifica)}</span></p>` : ""}</div></details></div>`;
}
function luoghi() {
  const G = window.GUIDA || {};
  const cap = P.tappe.map(t => {
    const g = G[t.id], testa = `<div class="cap-h"><div class="k">${esc(t.n)} / 05 · ${esc(t.nome)} · ${esc(t.date)}</div><div class="cap-t">${esc(t.parola)}</div>${g ? `<div class="cap-v" data-capv="${esc(t.id)}"></div>` : ""}</div>`;
    if (!g) return `<section class="cap cap-vuoto" data-tema="${esc(t.tema)}">${testa}<p class="sec cap-p">Guida in preparazione.</p></section>`;
    const sez = LIVELLI.map(([k, nome]) => { const l = g.luoghi.filter(x => x.livello === k); return l.length ? `<h3 class="cap-s">${nome} <span>${l.length}</span></h3>${l.map(luogoHtml).join("")}` : ""; }).join("");
    return `<section class="cap" id="c-${esc(t.id)}" data-tema="${esc(t.tema)}">${testa}
      <p class="avv-p">${ic("avviso", "g")}<span>${esc(g.avviso)}</span></p>
      <h3 class="cap-s">In breve</h3><dl class="inbreve">${g.inBreve.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${sez}</section>`;
  }).join("");
  return `<div class="luoghi">${cap}</div>`;
}
/* aggiorna le spunte e i conteggi senza ridisegnare (le schede aperte restano aperte) */
function aggiornaVisti() {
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
  inAttesa[id] = nuovo; aggiornaVisti();                                               // la spunta cambia subito, anche con la scrittura ancora in corso
  codaVisti = codaVisti.then(() => Dati.init()).then(() => Dati.impostaK(vistoKey(id), nuovo, chiSono(), `${l ? l.nome : id}: ${nuovo ? "visto" : "da vedere"}`))
    .catch(e => console.log("visto", e)).then(() => { if (inAttesa[id] === nuovo) delete inAttesa[id]; aggiornaVisti(); });   // le scritture partono una dopo l'altra, nell'ordine dei tocchi
}
if (window.Dati) { Dati.onChange(aggiornaVisti); Dati.init().then(aggiornaVisti); }

function kit() {
  const chiusi = store.get("piano.chiusi", {});
  const ris = (window.Sync && Sync.riservato) ? Sync.riservato() : {};
  const voce = k => {
    let corpo;
    if (k.id === "k-aperti") {
      corpo = `<div class="chiudere">${k.voci.map(([t, d], i) => `<label><input type="checkbox" data-chiuso="${i}"${chiusi[i] ? " checked" : ""}><div><b>${esc(t)}</b><span>${esc(d)}</span></div></label>`).join("")}</div>`;
      return `<details class="kit-i" id="${esc(k.id)}"><summary><span><span class="ktit">${esc(k.titolo)}</span>${k.valore ? `<span class="kval">${esc(k.valore)}</span>` : ""}</span><span class="ico" aria-hidden="true"></span></summary><div class="kit-c">${corpo}</div></details>`;
    }
    const r = ris[k.id], ok = !!(r && Array.isArray(r.voci)), titolo = (ok && r.titolo) || k.titolo, valore = ok ? (r.valore || "") : "", nota = ok ? r.nota : null;
    const voci = ok ? r.voci : [["Non ancora scaricato", "Si scarica da solo quando c’è la rete e resta poi sul telefono, anche senza rete."]];
    corpo = `<ul>${voci.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ul>` + (nota ? `<p class="nt">${esc(nota)}</p>` : "");
    return `<details class="kit-i" id="${esc(k.id)}"><summary><span><span class="ktit">${esc(titolo)}</span>${valore ? `<span class="kval">${esc(valore)}</span>` : ""}</span><span class="ico" aria-hidden="true"></span></summary><div class="kit-c">${corpo}</div></details>`;
  };
  const ordine = [...P.kit].sort((a, b) => (b.id === "k-aperti") - (a.id === "k-aperti"));
  const f = P.guard && P.guard.foto;
  const guard = `<section class="guard"><div class="k">Come guardiamo</div><h2>Fotografiamo da ospiti.</h2>
    ${f ? `<figure><div class="ph"><img loading="lazy" src="${esc(f.src)}" alt="${esc(f.alt)}"></div><figcaption>${esc(f.didascalia)}</figcaption></figure>` : ""}
    <ol class="regole">${P.regole.map(([t, d]) => `<li><div><b>${esc(t)}</b><span>${esc(d)}</span></div></li>`).join("")}</ol></section>`;
  return `<section class="kit"><div class="k">Il kit</div><h2>Le cose da sapere, prima di partire.</h2>${ordine.map(voce).join("")}</section>` + guard;
}

function renderPiano() {
  const v = $("#v-piano");
  v.innerHTML = testata() + tabs() + `<div id="pc">${contenuto()}</div>`;
  v.querySelectorAll("input[name=pt]").forEach(r => r.addEventListener("change", () => { state.tab = r.value; store.set("piano.tab", r.value); aggiornaContenuto(); }));
  agganciaContenuto(); avviaScene();
}
function contenuto() { return state.tab === "rotta" ? rotta() : state.tab === "tappe" ? tappe() : state.tab === "luoghi" ? luoghi() : kit(); }
function aggiornaContenuto() { $("#pc").innerHTML = contenuto(); agganciaContenuto(); avviaScene(); }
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
  pc.querySelectorAll("[data-giorno]").forEach(b => b.addEventListener("click", () => vaiAGiorno(b.dataset.giorno)));
  pc.querySelectorAll("[data-visto]").forEach(b => b.addEventListener("click", () => cambiaVisto(b.dataset.visto)));
  aggiornaVisti();
  pc.querySelectorAll("[data-chiuso]").forEach(c => c.addEventListener("change", () => {
    const x = store.get("piano.chiusi", {}); x[c.dataset.chiuso] = c.checked; store.set("piano.chiusi", x);
  }));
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
if (window.VocabolarioUI) VocabolarioUI.mount($("#v-vocabolario")); else vuoto("#v-vocabolario", "Vocabolario", "Il vocabolario non si è caricato: riapri l’app.");

renderPiano(); vai("piano");
/* ruolo: l'account ospite vede solo Piano e Diario e non modifica niente */
let _osp = null;
function applicaRuolo() {
  const o = ospiteOra(); if (o === _osp) return; _osp = o;
  document.body.classList.toggle("ospite", o);
  if (o) { if (state.tab === "kit") { state.tab = "rotta"; store.set("piano.tab", "rotta"); } if (state.sez === "spese" || state.sez === "vocabolario") vai("piano"); }
  renderPiano();
}
if (window.Sync) { Sync.onStato(applicaRuolo); applicaRuolo(); }
document.addEventListener("riservato", () => { if (state.sez === "piano" && state.tab === "kit") aggiornaContenuto(); });
requestAnimationFrame(tick);

try { const o = screen.orientation; if (o && o.lock) o.lock("portrait").catch(() => {}); } catch (e) {}   // dove il sistema lo permette (Android); su iPhone il sito non puo' bloccare la rotazione
if ("serviceWorker" in navigator) { navigator.serviceWorker.register("sw.js").catch(() => {}); }
