/* rapide.js · spese rapide: un tocco salva una spesa in rupie (pagata da chi sei, divisa in parti uguali tra i tre), con «Cambia» e «Annulla» subito dopo.
   Due parti: la LOGICA (pura, senza schermata: si prova in Node) e le SCHERMATE (si attivano solo nel browser, dopo spese.js).
   I tasti (nome, importo in paise, categoria) stanno nell'impostazione «rapide», che si sincronizza come le altre; senza impostazione valgono i predefiniti.
   Le spese nascono con gli stessi strumenti del form completo (Motore.buildExpense e Dati.salva): niente conti nuovi, niente formati nuovi. */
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
function persone(o) { return o.solo ? [o.me] : M.IDS; }
/* la spesa di un tocco: in rupie, pagata da o.me, divisa in parti uguali */
function costruisci(t, o) {
  const e = M.buildExpense({ id: o.id, currency: "INR", amount: t.inr, rate: o.rate, category: t.cat, description: o.descr || t.nome,
    payers: [{ person: o.me }], split: { mode: "equal", entries: persone(o).map(person => ({ person })) } });
  return Object.assign(e, { when: o.now, tzMin: o.tzMin, pos: o.pos || null, deleted: false });
}
/* la stessa spesa con un altro importo (e, se serve, solo per chi paga): conserva data, posizione, cambio, descrizione e categoria */
function modifica(v, o) {
  const pagante = v.payers && v.payers.length === 1 ? v.payers[0].person : o.me;
  const e = M.buildExpense({ id: v.id, currency: "INR", amount: o.inr, rate: v.rate || o.rate, category: v.category, description: v.description,
    payers: [{ person: pagante }], split: { mode: "equal", entries: (o.solo ? [pagante] : M.IDS).map(person => ({ person })) } });
  return Object.assign(e, { when: v.when, tzMin: v.tzMin, pos: v.pos || null, deleted: false });
}
const eSolo = v => !!v && Array.isArray(v.shares) && v.shares.length === 1;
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
const API = { riferimento, PREDEFINITI, MAX_TASTI, MAX_NOME, MIN_INR, MAX_INR, CH, FISSE, erroreTasto, normalizza, costruisci, modifica, eSolo, speso, confronto, testoConfronto, pulisciNome };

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
  const nomeDi = id => M.nome(id);
  let barT = null, posCache = null;

  /* posizione: una lettura quando si apre Spese; un tocco usa l'ultima se ha meno di 15 minuti, senza mai aspettare */
  function scalda() { if (!K.posizione) return; K.posizione().then(p => { if (p && typeof p.lat === "number") posCache = { lat: p.lat, lon: p.lon, acc: p.acc, ts: p.ts || Date.now() }; }).catch(() => {}); }
  function posOra() { if (!posCache) return null; const age = Date.now() - posCache.ts; return age > 15 * 60000 ? null : Object.assign({}, posCache, { age }); }

  function tessera(t) {
    const c = catDi(t.cat);
    return `<button type="button" class="rp-t" data-rp="tocca" data-tid="${esc(t.id)}" aria-label="${esc(t.nome)} ${esc(M.fmtINR(t.inr))}: salva subito"><i class="rp-i">${ic(c ? c[2] : "altro")}</i><span class="rp-n">${esc(t.nome)}</span><b class="rp-v">${esc(M.fmtINR(t.inr))}</b></button>`;
  }
  function disegna(el) {
    const box = el && el.querySelector ? el.querySelector("[data-rapide]") : null; if (!box) return;
    if (ospite() || !D.pronto) { box.innerHTML = ""; return; }
    const voci = D.conti(), st = M.statistiche(voci, { oggi: oggi(), budget: K.budget(), tourTotale: K.tourTot() });
    const rif = riferimento(st), c = confronto(voci, { oggi: oggi(), media: rif.media, base: rif.base }), me = K.chi(), txt = testoConfronto(c);
    box.innerHTML = `<section class="rp"><div class="rp-h"><h2>Spesa rapida</h2><button type="button" class="rp-mod" data-rp="modifica-tasti">Modifica tasti</button></div>
      <div class="rp-g">${tasti().map(tessera).join("")}<button type="button" class="rp-t rp-altro" data-rp="altra"><i class="rp-i">${ic("piu")}</i><span class="rp-n">Altra spesa</span></button></div>
      <p class="nota rp-s">${me ? "Un tocco salva la spesa in rupie, pagata da " + esc(nomeDi(me)) + " e divisa in tre." : "Per usare i tasti scegli chi sei: tocca il cerchio in alto."}</p>
      ${txt ? `<p class="rp-av${c.sopra ? " su" : ""}">${c.sopra ? ic("avviso", "g") : ""}<span>${esc(txt)}</span></p>` : ""}</section>`;
  }

  /* barra «Salvata · Cambia · Annulla» */
  function barra(sp, avviso) {
    let el = doc.querySelector(".rp-bar");
    if (!el) { el = doc.createElement("div"); el.className = "rp-bar"; el.setAttribute("role", "status"); doc.body.appendChild(el); }
    el.innerHTML = `<span class="rp-bt"><b>${esc(sp.description)} · ${esc(M.fmtINR(sp.amountOrig))}</b><small>${esc(avviso || "Salvata")}</small></span><button type="button" data-rp="cambia" data-vid="${esc(sp.id)}">Cambia</button><button type="button" data-rp="annulla" data-vid="${esc(sp.id)}">Annulla</button>`;
    void el.offsetWidth; el.classList.add("on"); clearTimeout(barT); barT = setTimeout(() => el.classList.remove("on"), 7000);
  }
  const nascondiBarra = () => { const el = doc.querySelector(".rp-bar"); if (el) el.classList.remove("on"); clearTimeout(barT); };

  async function tocca(tid) {
    const t = tasti().find(x => x.id === tid); if (!t) return;
    const me = K.chi(); if (!me) { toast("Scegli prima chi sei: tocca il cerchio in alto.", true); return; }
    const voci = D.conti(), st = M.statistiche(voci, { oggi: oggi(), budget: K.budget(), tourTotale: K.tourTot() });
    const prima = speso(voci, oggi());
    if (!posCache || Date.now() - posCache.ts > 5 * 60000) scalda();
    const sp = costruisci(t, { id: D.uuid(), me, rate: K.cambio(), now: Date.now(), tzMin: K.tz(), pos: posOra() });
    try { await D.salva(sp, "crea", me, `Nuova spesa «${sp.description}» ${M.fmtVal("INR", sp.amountOrig)}`, []); }
    catch (err) { console.log(err); toast("Non riesco a salvare: " + (err.message || err), true); return; }
    const rif = riferimento(st), dopo = prima + sp.amountEUR, passa = rif.media > 0 && prima <= rif.media && dopo > rif.media;
    barra(sp, passa ? "Salvata · oggi sei sopra " + (rif.base === "media" ? "la media" : "il budget") : "Salvata");
  }
  async function annulla(id) {
    const att = D.voci().find(x => x.id === id); if (!att || att.deleted) { nascondiBarra(); return; }
    const me = K.chi() || M.IDS[0];
    try { await D.salva(Object.assign({}, att, { deleted: true }), "elimina", me, `Eliminata «${K.titoloVoce(att)}»`, []); nascondiBarra(); toast("Spesa annullata."); }
    catch (err) { console.log(err); toast("Non riesco ad annullare: " + (err.message || err), true); }
  }

  /* pagina «Cambia importo» (dopo un tocco) */
  function paginaCambia(id) {
    const v = D.voci().find(x => x.id === id); if (!v || v.deleted || v.kind !== "expense") { toast("Questa spesa non c’è più.", true); return; }
    nascondiBarra();
    const t = tasti().find(x => x.nome === v.description && x.cat === v.category), solo = eSolo(v);
    const html = `${topBar("Cambia importo")}<div class="forma"><section class="blocco"><h2 class="sez">${esc(v.description)}</h2><div class="campi">
      <label class="campo"><span class="req">Importo in rupie (₹)</span><input data-rp-f="inr" type="text" inputmode="decimal" autocomplete="off" placeholder=" " value="${esc(inpVal(v.amountOrig))}"></label>
      <div class="opz-w"><label class="opz"><input type="radio" name="rp-per" value="tutti"${solo ? "" : " checked"}><span>Divisa tra tutti e tre</span></label></div>
      <div class="opz-w"><label class="opz"><input type="radio" name="rp-per" value="solo"${solo ? " checked" : ""}><span>Solo per chi ha pagato</span></label></div>
      ${t ? `<div class="opz-w"><label class="opz"><input type="checkbox" data-rp-f="ricorda"><span>Usa questo importo per «${esc(t.nome)}» da ora</span></label></div>` : ""}</div></section></div>
      <div class="barra-btn"><button type="button" class="btn" data-rp="salva-cambia">Salva</button></div>`;
    const pag = apri(html); pag._rp = { id, tid: t ? t.id : null };
    const inp = pag.querySelector("[data-rp-f=inr]"); if (inp) { inp.focus(); inp.select(); }
  }
  async function salvaCambia(pag) {
    const { id, tid } = pag._rp || {}, v = D.voci().find(x => x.id === id); if (!v || v.deleted) { toast("Questa spesa non c’è più.", true); return; }
    const inr = M.parseImporto(pag.querySelector("[data-rp-f=inr]").value);
    if (inr == null || inr < MIN_INR || inr > MAX_INR) { toast("Importo non valido: usa cifre e una virgola (es. 35 o 12,50).", true); return; }
    const solo = (pag.querySelector("input[name=rp-per]:checked") || {}).value === "solo", ricorda = !!(pag.querySelector("[data-rp-f=ricorda]") || {}).checked;
    const me = K.chi() || M.IDS[0];
    try {
      if (inr !== v.amountOrig || solo !== eSolo(v)) {
        const nuova = modifica(v, { inr, solo, me, rate: K.cambio() }), dett = M.descriviModifica(v, nuova, K.catLabel);
        await D.salva(nuova, "modifica", me, `Modificata «${nuova.description}»`, dett);
      }
      if (ricorda && tid) {
        const lista = tasti().map(x => x.id === tid ? Object.assign({}, x, { inr }) : x);
        await D.impostaK(CH, lista, me, "Tasti rapidi: nuovo importo di «" + (lista.find(x => x.id === tid) || {}).nome + "» " + M.fmtINR(inr));
      }
    } catch (err) { console.log(err); toast("Non riesco a salvare: " + (err.message || err), true); return; }
    toast(ricorda && tid ? "Importo cambiato e ricordato per il tasto." : "Importo cambiato."); chiudi(pag);
  }

  /* pagina «Modifica tasti» */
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
    const pag = apri(`${topBar("Tasti rapidi")}<div class="forma"><p class="nota nota-m">Gli importi sono in rupie. Dopo ogni spesa puoi anche cambiare l’importo al volo con «Cambia». I tasti valgono per tutti e tre i telefoni.</p>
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
    try { await D.impostaK(CH, out, me, "Tasti rapidi: " + out.map(t => t.nome + " " + M.fmtINR(t.inr)).join(", ")); }
    catch (err) { console.log(err); toast("Non riesco a salvare: " + (err.message || err), true); return; }
    toast("Tasti salvati."); chiudi(pag);
  }

  doc.addEventListener("click", e => {
    const b = e.target.closest ? e.target.closest("[data-rp]") : null; if (!b) return;
    const az = b.dataset.rp, pag = b.closest(".pagina");
    if (az === "tocca") tocca(b.dataset.tid);
    else if (az === "altra") { if (root.SpeseUI && SpeseUI._s) SpeseUI._s.paginaSpesa(null); }
    else if (az === "modifica-tasti") paginaTasti();
    else if (az === "annulla") annulla(b.dataset.vid);
    else if (az === "cambia") paginaCambia(b.dataset.vid);
    else if (az === "salva-cambia" && pag) salvaCambia(pag);
    else if (az === "salva-tasti" && pag) salvaTasti(pag);
    else if (az === "aggiungi" && pag) { const l = leggiRighe(pag); if (l.length < MAX_TASTI) { l.push({ id: "r-" + Math.random().toString(36).slice(2, 8), nome: "", cat: "altro", inrTxt: "" }); ridisegnaRighe(pag, l); const ult = pag.querySelectorAll("[data-rp-riga]"); const n = ult[ult.length - 1].querySelector("[data-rp-f=nome]"); n.focus(); } }
    else if (az === "togli" && pag) { const r = b.closest("[data-rp-riga]"), l = leggiRighe(pag).filter(x => x.id !== r.dataset.tid); ridisegnaRighe(pag, l); }
    else if (az === "predef" && pag) ridisegnaRighe(pag, copia(PREDEFINITI));
  });
  doc.addEventListener("sezione", e => { if (e.detail === "spese") { scalda(); const r = doc.querySelector("#v-spese"); if (r) disegna(r); } });
  API.disegna = disegna; API._s = { tasti, tocca, annulla, paginaTasti, paginaCambia, posOra };
  const r0 = doc.querySelector("#v-spese"); if (r0 && r0.querySelector("[data-rapide]")) disegna(r0);
}

if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.Rapide = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
