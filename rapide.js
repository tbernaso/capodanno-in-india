/* rapide.js · «spese tipiche»: il PRIMO passo di «Aggiungi spesa». Si sceglie tra una spesa precompilata (chai, acqua, mancia, tuk-tuk, ingresso, street food, o quelle che si sono create) e «Da zero».
   La scelta apre il solito modulo di spesa gia' compilato (importo in rupie, descrizione, categoria) direttamente sul RIEPILOGO: un tocco su «Salva spesa», oppure
   «Importo, descrizione, categoria» per cambiare al volo (e «Fatto» per tornare al riepilogo). I conti, la posizione, la data e la foto sono quelli del modulo normale: niente formati nuovi.
   I tasti (nome, importo in paise, categoria) stanno nell'impostazione «rapide» (si sincronizza come le altre); senza impostazione valgono i predefiniti.
   Due parti: LOGICA pura (si prova in Node) e SCHERMATE (solo nel browser, dopo spese.js). Sotto il totale delle Spese resta una sola riga: quanto si e' speso oggi rispetto alla media. */
(function (root) {
"use strict";
const M = root.Motore || (typeof require !== "undefined" ? require("./motore.js") : null);
const MAX_TASTI = 8, MAX_NOME = 18, MIN_INR = 100, MAX_INR = 9999900, CH = "rapide";
const FISSE = ["tour", "voli"];
const PREDEFINITI = [
  { id: "r-chai", nome: "Chai", cat: "street", inr: 2000 },
  { id: "r-acqua", nome: "Acqua", cat: "spesa", inr: 2000 },
  { id: "r-mancia", nome: "Mancia", cat: "mance", inr: 5000 },
  { id: "r-tuktuk", nome: "Tuk-tuk", cat: "taxi", inr: 15000 },
  { id: "r-ingresso", nome: "Ingresso", cat: "ingressi", inr: 50000 },
  { id: "r-street", nome: "Street food", cat: "street", inr: 15000 }
];
const copia = a => a.map(t => Object.assign({}, t));

/* ---------- logica ---------- */
function pulisciNome(s) { return typeof s === "string" ? s.replace(/\s+/g, " ").trim() : ""; }
/* "" se il tasto va bene, altrimenti il motivo (in italiano, per chi modifica) */
function erroreTasto(t, catIds) {
  if (!t || typeof t !== "object") return "Tasto non valido.";
  const nome = pulisciNome(t.nome);
  if (!nome) return "Scrivi un nome per il tasto.";
  if (nome.length > MAX_NOME) return "Il nome «" + nome + "» è troppo lungo (al massimo " + MAX_NOME + " lettere).";
  if (typeof t.id !== "string" || !/^r-[a-z0-9-]{1,20}$/.test(t.id)) return "Tasto senza identificativo valido.";
  if (!Number.isInteger(t.inr) || t.inr < MIN_INR || t.inr > MAX_INR) return "L’importo di «" + nome + "» deve stare tra 1 e 99.999 rupie.";
  if (typeof t.cat !== "string" || (catIds && !catIds.includes(t.cat))) return "Categoria di «" + nome + "» non valida.";
  return "";
}
/* dall'impostazione (anche sporca o arrivata da un altro telefono) ai tasti buoni; se non ne resta nessuno, i predefiniti */
function normalizza(x, catIds) {
  if (!Array.isArray(x)) return copia(PREDEFINITI);
  const visti = new Set(), out = [];
  for (const t of x) {
    if (out.length >= MAX_TASTI) break;
    if (erroreTasto(t, catIds) || visti.has(t.id)) continue;
    visti.add(t.id); out.push({ id: t.id, nome: pulisciNome(t.nome), cat: t.cat, inr: t.inr });
  }
  return out.length ? out : copia(PREDEFINITI);
}
/* i valori con cui si apre il modulo di spesa: importo in paise di rupia, descrizione e categoria */
const preCompila = t => ({ inr: t.inr, descr: t.nome, cat: t.cat });
/* speso in un giorno (centesimi di euro, per tutti e tre), senza le categorie fisse: stessa regola della media di Motore.statistiche */
function speso(voci, giorno) {
  let s = 0;
  for (const v of voci) if (v && v.kind === "expense" && !v.deleted && !FISSE.includes(v.category) && M.giornoChiave(v.when, v.tzMin) === giorno) s += v.amountEUR;
  return s;
}
/* con la «media» a zero (nessuna spesa nei primi giorni) il confronto non direbbe niente: si usa il budget */
function riferimento(st) { return st && st.base === "media" && st.mediaGiorno > 0 ? { media: st.mediaGiorno, base: "media" } : { media: st ? st.budget : 0, base: "budget" }; }
function confronto(voci, o) {
  const s = speso(voci, o.oggi), rif = o.media;
  return { speso: s, riferimento: rif, base: o.base === "media" ? "media" : "budget", sopra: rif > 0 && s > rif };
}
function testoConfronto(c) {
  if (!c || !c.speso) return "";
  const f = M.fmtEUR, r = c.base === "media" ? "della media" : "del budget";
  return c.sopra ? "Oggi hai speso " + f(c.speso) + ": più " + r + " di " + f(c.riferimento) + " al giorno (tutti e tre)."
    : "Oggi " + f(c.speso) + " · " + (c.base === "media" ? "media" : "budget") + " " + f(c.riferimento) + " al giorno (tutti e tre).";
}
const API = { riferimento, PREDEFINITI, MAX_TASTI, MAX_NOME, MIN_INR, MAX_INR, CH, FISSE, erroreTasto, normalizza, preCompila, speso, confronto, testoConfronto, pulisciNome };

/* ---------- schermate ---------- */
function avvia() {
  const K = root.UIKit, D = root.Dati, doc = root.document;
  if (!K || !D || !doc) return;
  const { esc, ic, toast, apri, chiudi, topBar } = K;
  const ospite = () => !!(root.Sync && root.Sync.ospite && root.Sync.ospite());
  const catIds = () => K.CATEGORIE.map(c => c[0]);
  const catDi = id => K.CATEGORIE.find(c => c[0] === id);
  const tasti = () => normalizza(D.pronto ? D.imp(CH) : undefined, catIds());
  const oggi = () => M.giornoChiave(Date.now(), K.tz());
  const inpVal = v => v % 100 === 0 ? String(v / 100) : M.importoInput(v).replace(".", ",");
  let sceltaPag = null;

  /* la riga «oggi hai speso…»: sotto il totale delle Spese e in cima alla scelta */
  function rigaOggi() {
    if (ospite() || !D.pronto) return "";
    const voci = D.conti(), st = M.statistiche(voci, { oggi: oggi(), budget: K.budget(), tourTotale: K.tourTot() });
    const rif = riferimento(st), c = confronto(voci, { oggi: oggi(), media: rif.media, base: rif.base }), txt = testoConfronto(c);
    return txt ? `<p class="rp-av${c.sopra ? " su" : ""}">${c.sopra ? ic("avviso", "g") : ""}<span>${esc(txt)}</span></p>` : "";
  }
  function disegna(el) { const box = el && el.querySelector ? el.querySelector("[data-rapide]") : null; if (box) box.innerHTML = rigaOggi(); }

  function tessera(t) {
    const c = catDi(t.cat);
    return `<button type="button" class="rp-t" data-rp="preset" data-tid="${esc(t.id)}" aria-label="${esc(t.nome)} ${esc(M.fmtINR(t.inr))}: parti da questa spesa"><i class="rp-i">${ic(c ? c[2] : "altro")}</i><span class="rp-n">${esc(t.nome)}</span><b class="rp-v">${esc(M.fmtINR(t.inr))}</b></button>`;
  }
  function griglia() { return tasti().map(tessera).join(""); }
  /* il primo passo di «Aggiungi spesa» */
  function scelta() {
    if (ospite()) return;
    const pag = apri(`${topBar("Nuova spesa")}<div class="forma rp-sc"><p class="rp-q">Da dove vuoi partire?</p>
      <section class="blocco"><h2 class="sez">Spese tipiche</h2><p class="nota nota-m">Importo, descrizione e categoria sono già scritti: li controlli nel riepilogo e li cambi se serve.</p>
        <div class="rp-g" data-rp-griglia>${griglia()}</div>
        <button type="button" class="btn t piu-b" data-rp="modifica-tasti">Modifica le spese tipiche</button></section>
      <div data-rp-oggi>${rigaOggi()}</div></div>
      <div class="barra-btn"><button type="button" class="btn" data-rp="zero">${ic("piu")}Da zero</button></div>`);
    sceltaPag = pag;
  }
  function aggiornaScelta() { if (sceltaPag && sceltaPag.isConnected) { const g = sceltaPag.querySelector("[data-rp-griglia]"); if (g) g.innerHTML = griglia(); } }
  const spesa = pre => { if (root.SpeseUI && root.SpeseUI._s && root.SpeseUI._s.paginaSpesa) root.SpeseUI._s.paginaSpesa(null, pre || undefined); };

  /* pagina «Modifica le spese tipiche» */
  const riga = (t, i) => `<section class="blocco" data-rp-riga data-tid="${esc(t.id)}"><h2 class="sez">Tasto ${i + 1}</h2><div class="campi">
      <label class="campo"><span class="req">Nome</span><input data-rp-f="nome" type="text" maxlength="${MAX_NOME}" autocomplete="off" placeholder=" " value="${esc(t.nome)}"></label>
      <label class="campo"><span class="req">Importo in rupie (₹)</span><input data-rp-f="inr" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(t.inrTxt !== undefined ? t.inrTxt : inpVal(t.inr))}"></label>
      <label class="campo sel"><span class="req">Categoria</span><select data-rp-f="cat">${K.CATEGORIE.map(c => `<option value="${c[0]}"${c[0] === t.cat ? " selected" : ""}>${esc(c[1])}</option>`).join("")}</select></label>
      <button type="button" class="btn t piu-b" data-rp="togli">Togli questo tasto</button></div></section>`;
  function leggiRighe(pag) {
    return [...pag.querySelectorAll("[data-rp-riga]")].map(r => ({ id: r.dataset.tid, nome: r.querySelector("[data-rp-f=nome]").value, inrTxt: r.querySelector("[data-rp-f=inr]").value, cat: r.querySelector("[data-rp-f=cat]").value }));
  }
  function ridisegnaRighe(pag, lista) {
    pag.querySelector("[data-rp-lista]").innerHTML = lista.map(riga).join("");
    const a = pag.querySelector("[data-rp=aggiungi]"); if (a) a.hidden = lista.length >= MAX_TASTI;
  }
  function paginaTasti() {
    const lista = tasti();
    const pag = apri(`${topBar("Spese tipiche")}<div class="forma"><p class="nota nota-m">Gli importi sono in rupie. Valgono per tutti e tre i telefoni. Il chai a 20 ₹ è solo il punto di partenza: scrivi quello che paghi davvero.</p>
      <div data-rp-lista></div>
      <button type="button" class="btn s piu-b" data-rp="aggiungi">Aggiungi un tasto</button>
      <button type="button" class="btn t piu-b" data-rp="predef">Ripristina i predefiniti</button></div>
      <div class="barra-btn"><button type="button" class="btn" data-rp="salva-tasti">Salva</button></div>`);
    ridisegnaRighe(pag, lista);
  }
  async function salvaTasti(pag) {
    const righe = leggiRighe(pag), out = [];
    if (!righe.length) { toast("Serve almeno un tasto.", true); return; }
    for (const r of righe) {
      const inr = M.parseImporto(r.inrTxt), t = { id: r.id, nome: pulisciNome(r.nome), cat: r.cat, inr };
      const e = inr == null ? "L’importo di «" + (t.nome || "?") + "» non è valido: usa cifre e una virgola." : erroreTasto(t, catIds());
      if (e) { toast(e, true); return; }
      out.push(t);
    }
    const me = K.chi() || M.IDS[0], prima = tasti();
    if (JSON.stringify(prima) === JSON.stringify(out)) { toast("Nessuna modifica da salvare."); chiudi(pag); return; }
    try { await D.impostaK(CH, out, me, "Spese tipiche: " + out.map(t => t.nome + " " + M.fmtINR(t.inr)).join(", ")); }
    catch (err) { console.log(err); toast("Non riesco a salvare: " + (err.message || err), true); return; }
    toast("Spese tipiche salvate."); chiudi(pag); aggiornaScelta();
  }

  doc.addEventListener("click", e => {
    const b = e.target.closest ? e.target.closest("[data-rp]") : null; if (!b) return;
    const az = b.dataset.rp, pag = b.closest(".pagina");
    if (az === "preset") { const t = tasti().find(x => x.id === b.dataset.tid); if (t) spesa(preCompila(t)); }
    else if (az === "zero") spesa(null);
    else if (az === "modifica-tasti") paginaTasti();
    else if (az === "salva-tasti" && pag) salvaTasti(pag);
    else if (az === "aggiungi" && pag) { const l = leggiRighe(pag); if (l.length < MAX_TASTI) { l.push({ id: "r-" + Math.random().toString(36).slice(2, 8), nome: "", cat: "altro", inrTxt: "" }); ridisegnaRighe(pag, l); const ult = pag.querySelectorAll("[data-rp-riga]"); ult[ult.length - 1].querySelector("[data-rp-f=nome]").focus(); } }
    else if (az === "togli" && pag) { const r = b.closest("[data-rp-riga]"), l = leggiRighe(pag).filter(x => x.id !== r.dataset.tid); ridisegnaRighe(pag, l); }
    else if (az === "predef" && pag) ridisegnaRighe(pag, copia(PREDEFINITI));
  });
  API.disegna = disegna; API.scelta = scelta; API._s = { tasti, scelta, griglia, rigaOggi, paginaTasti };
  const r0 = doc.querySelector("#v-spese"); if (r0 && r0.querySelector("[data-rapide]")) disegna(r0);
}

if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.Rapide = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
