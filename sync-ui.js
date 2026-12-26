/* sync-ui.js · pallino di stato in ogni sezione e schermata "Sincronizzazione" (stato, accesso, sincronizza ora, esci).
   Non tocca i dati: legge solo lo stato da sync.js. Se la sincronizzazione non e' configurata il pallino non compare. */
(function () {
"use strict";
const S = window.Sync, K = window.UIKit, M = window.Motore;
if (!S || !K || !M) return;
const { $, $$, ic, apri, topBar, toast, datoRiga, tz } = K;
const CH_MAIL = "sync.ultimaEmail";   // ricorda solo l'email, mai la password
const lsGet = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const testo = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };   // si scrive solo se cambia: cosi' l'osservatore non gira a vuoto
const nMod = n => n === 1 ? "1 modifica" : n + " modifiche";
function quando(ms) {
  if (!ms) return "mai";
  const t = tz(), k = M.giornoChiave(ms, t);
  return k === M.giornoChiave(Date.now(), t) ? M.fmtOra(ms, t) : `${M.fmtGiornoBreve(k)}, ${M.fmtOra(ms, t)}`;
}
/* c = classe del colore, brev = scritta corta, t = titolo, d = spiegazione */
function descr(s) {
  const n = s.inAttesa;
  if (!s.configurato) return s.errore ? { c: "errore", brev: "Da sistemare", t: "Sincronizzazione da sistemare", d: s.errore }
    : { c: "off", brev: "Spenta", t: "Sincronizzazione spenta", d: "Non è ancora configurata: i dati restano su questo telefono." };
  switch (s.stato) {
    case "accesso": return { c: "accesso", brev: "Serve l’accesso", t: "Serve l’accesso", d: s.errore ? s.errore + "." : "Scrivi email e password per sincronizzare con gli altri telefoni. Intanto l’app funziona normalmente." };
    case "in-corso": return { c: "corso", brev: "Sincronizzo…", t: "Sincronizzo…", d: "Sto inviando e ricevendo i dati." };
    case "ok": return { c: "ok", brev: "Tutto sincronizzato", t: "Tutto sincronizzato", d: s.ospite ? "Vedi i ricordi e le spunte degli altri. Questo account è in sola lettura: non può modificare niente." : "Hai le stesse cose degli altri telefoni." };
    case "attesa": return n ? { c: "attesa", brev: nMod(n) + " da inviare", t: nMod(n) + " da inviare", d: "Partono da sole tra pochi secondi, oppure tocca «Sincronizza ora»." }
      : { c: "attesa", brev: "In attesa", t: "In attesa del primo controllo", d: "Parte da solo tra pochi secondi, oppure tocca «Sincronizza ora»." };
    case "offline": return { c: "offline", brev: "Senza rete", t: "Senza rete", d: n ? `${nMod(n)} aspett${n === 1 ? "a" : "ano"} la rete. Si inviano da sole appena torna.` : "Appena torna la rete si sincronizza da solo." };
    case "errore": return { c: "errore", brev: "Qualcosa non va", t: "Qualcosa non va", d: (s.errore || "Errore sconosciuto") + ". I dati sono al sicuro sul telefono: riproviamo da soli." };
    default: return { c: "off", brev: "Spenta", t: "Sincronizzazione spenta", d: "" };
  }
}

/* ---------- pallino ---------- */
function creaPallino() { const b = document.createElement("button"); b.type = "button"; b.className = "sync-dot"; b.innerHTML = "<i></i>"; return b; }
function pallini(d) {
  document.querySelectorAll(".vista .top .marchio, #v-piano .hb .k").forEach(el => { if (!el.querySelector(":scope > .sync-dot")) el.appendChild(creaPallino()); });
  document.querySelectorAll(".sync-dot").forEach(b => {
    const cl = "sync-dot sd-" + d.c; if (b.className !== cl) b.className = cl;
    b.hidden = d.c === "off";
    const a = `Sincronizzazione: ${d.t}. Tocca per aprire.`; if (b.getAttribute("aria-label") !== a) b.setAttribute("aria-label", a);
  });
}

/* v193 · account spettatore condiviso: al primo accesso su questo telefono ci si presenta con nome e cognome */
function chiSei(s) {
  if (!S.presentati) return;
  let el = document.querySelector(".sov-nome");
  if (!(s.ospite && s.sbloccato) || S.nomeSpettatore()) { if (el) { el.remove(); document.body.classList.remove("con-foglio"); } return; }
  if (el) return;
  el = document.createElement("div"); el.className = "sov sov-comm sov-nome";
  el.innerHTML = `<form class="sov-c" role="dialog" aria-modal="true" aria-label="Chi sei"><h2>Chi sei?</h2><p class="nota nota-m">I viaggiatori vedono il tuo nome, quando apri il diario e quali ricordi guardi.</p>
    <label class="campo"><span class="req">Nome</span><input name="nome" autocomplete="given-name" maxlength="38" required placeholder=" "></label>
    <label class="campo"><span class="req">Cognome</span><input name="cognome" autocomplete="family-name" maxlength="38" required placeholder=" "></label>
    <button type="submit" class="btn piu-b">Entra</button></form>`;
  el.querySelector("form").addEventListener("submit", e => {
    e.preventDefault(); const f = e.target, n = f.elements.nome.value.trim(), c = f.elements.cognome.value.trim();
    if (!n || !c) { toast("Scrivi nome e cognome.", true); return; }
    S.presentati(n + " " + c); el.remove(); document.body.classList.remove("con-foglio");
  });
  document.body.appendChild(el); document.body.classList.add("con-foglio");
}

/* ---------- aggiorna tutto (pallini, riga nelle Impostazioni, schermata aperta) ---------- */
function aggiorna() {
  const s = S.stato(), d = descr(s);
  bloccoAcc(s); chiSei(s); pallini(d);
  $$("[data-sx=stato-breve]").forEach(e => testo(e, d.brev));
  const sh = document.querySelector("[data-sx=sheet]"); if (!sh) return;
  const g = $("[data-sx=grande]", sh), cl = "sync-grande sd-" + d.c; if (g.className !== cl) g.className = cl;
  testo($("[data-sx=titolo]", sh), d.t); testo($("[data-sx=desc]", sh), d.d);
  testo($("[data-sx=mail]", sh), s.email || "—"); testo($("[data-sx=ultimo]", sh), quando(s.ultimaOk)); testo($("[data-sx=daInviare]", sh), s.configurato ? String(s.inAttesa) : "—");
  $("[data-sx=form-accesso]", sh).hidden = !(s.configurato && !s.connesso);
  $("[data-sx=azioni]", sh).hidden = !(s.configurato && s.connesso);
  const bo = $("[data-sx-az=ora]", sh); bo.disabled = !!s.inCorso; testo(bo, s.inCorso ? "Sincronizzo…" : "Sincronizza ora");
}

/* ---------- schermata di accesso: copre tutta l'app finche' su questo telefono non ci si e' collegati almeno una volta ---------- */
let ultimoBlocco = null;
function creaBlocco() {
  let el = document.querySelector(".blocco-acc:not(.esce)"); if (el) return el;
  el = document.createElement("div"); el.className = "blocco-acc"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Accesso");
  el.innerHTML = `<div class="ba-in"><img class="ba-ic" src="icon-192.png" alt=""><h1>Capodanno in India</h1><p class="ba-s">Accedi per aprire l’app.</p>
    <label class="campo"><span class="req">Email</span><input data-ba="email" type="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="email" placeholder=" "></label>
    <label class="campo"><span class="req">Password</span><input data-ba="pw" type="password" autocomplete="current-password" placeholder=" "></label>
    <p class="esito ko" data-ba="err" role="alert" hidden>${ic("avviso", "g")}<span data-ba="err-t"></span></p>
    <button type="button" class="btn" data-ba="accedi">Accedi</button>
    <p class="nota ba-n">Serve la rete solo questa prima volta. Poi l’app si apre anche senza rete.</p></div>`;
  document.body.appendChild(el);
  const m = el.querySelector("[data-ba=email]"), p = el.querySelector("[data-ba=pw]"), b = el.querySelector("[data-ba=accedi]"), er = el.querySelector("[data-ba=err]");
  m.value = lsGet(CH_MAIL);
  const vai = async () => {
    er.hidden = true; b.disabled = true; b.textContent = "Accedo…";
    const r = await S.accedi(m.value, p.value);
    b.disabled = false; b.textContent = "Accedi";
    if (!r.ok) { er.querySelector("[data-ba=err-t]").textContent = r.errore; er.hidden = false; return; }
    lsSet(CH_MAIL, m.value.trim()); p.value = "";
  };
  b.addEventListener("click", vai);
  el.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("[data-ba=email],[data-ba=pw]")) { e.preventDefault(); vai(); } });
  el.addEventListener("touchmove", e => { if (el.scrollHeight <= el.clientHeight + 1) e.preventDefault(); }, { passive: false });   // niente rimbalzo se sta tutto nello schermo
  return el;
}
function bloccoAcc(s) {
  const blocca = !!(s.configurato && !s.sbloccato);
  document.body.classList.toggle("bloccata", blocca);
  if (blocca) { if (K.chiudiTutte) K.chiudiTutte(true); creaBlocco(); }
  else { const el = document.querySelector(".blocco-acc:not(.esce)"); if (el) { el.classList.add("esce"); setTimeout(() => el.remove(), 450); } }
  if (ultimoBlocco === true && !blocca) document.dispatchEvent(new CustomEvent("sbloccato"));
  ultimoBlocco = blocca;
}

/* ---------- schermata ---------- */
async function accedi(el) {
  const b = $("[data-sx-az=accedi]", el), err = $("[data-sx=err]", el), m = $("[data-sx=email]", el), p = $("[data-sx=pw]", el);
  err.hidden = true; b.disabled = true; testo(b, "Accedo…");
  const r = await S.accedi(m.value, p.value);
  b.disabled = false; testo(b, "Accedi");
  if (!r.ok) { testo($("[data-sx=err-t]", el), r.errore); err.hidden = false; return; }
  lsSet(CH_MAIL, m.value.trim()); p.value = ""; toast("Accesso eseguito.");
}
function apriSheet() {
  if (document.querySelector(".pagina:not(.esce) [data-sx=sheet]")) return;
  const html = `${topBar("Sincronizzazione")}<div class="forma sync-g" data-sx="sheet">
    <section class="sync-hero"><i class="sync-grande sd-off" data-sx="grande"></i><p class="sync-t" data-sx="titolo"></p><p class="sync-d" data-sx="desc"></p></section>
    ${datoRiga("Account", `<span data-sx="mail">—</span>`)}${datoRiga("Ultimo controllo", `<span data-sx="ultimo">mai</span>`)}${datoRiga("Da inviare", `<span data-sx="daInviare">—</span>`)}
    <section data-sx="form-accesso" hidden>
      <label class="campo"><span class="req">Email</span><input data-sx="email" type="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="email" placeholder=" "></label>
      <label class="campo"><span class="req">Password</span><input data-sx="pw" type="password" autocomplete="current-password" placeholder=" "></label>
      <p class="esito ko" data-sx="err" role="alert" hidden>${ic("avviso", "g")}<span data-sx="err-t"></span></p>
      <button type="button" class="btn piu-b" data-sx-az="accedi">Accedi</button>
    </section>
    <section data-sx="azioni" hidden>
      <button type="button" class="btn piu-b" data-sx-az="ora">Sincronizza ora</button>
      <button type="button" class="btn t piu-b" data-sx-az="esci">Esci dall’account</button>
    </section>
    <section data-sx="visite" hidden><h2 class="sez">Chi ha guardato</h2><div data-sx="visite-l"><p class="nota nota-m">Carico…</p></div></section>
    <p class="nota nota-m">I dati restano sempre su questo telefono: senza rete o senza accesso l’app funziona uguale. La sincronizzazione ne tiene una copia online e porta qui quelle degli altri due telefoni.</p></div>`;
  apri(html, el => {
    $("[data-sx=email]", el).value = lsGet(CH_MAIL) || S.stato().email || "";
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-sx-az]"); if (!b) return; const az = b.dataset.sxAz;
      if (az === "accedi") accedi(el);
      else if (az === "ora") { b.disabled = true; const x = await S.ora(); toast(descr(x).t, x.stato === "errore" || x.stato === "offline" || x.stato === "accesso"); aggiorna(); }
      else if (az === "esci") { if (!window.confirm("Uscire dall’account? L’app si richiude e serve la password per riaprirla. I dati restano su questo telefono.")) return; S.esci(); toast("Sei uscito. I dati restano su questo telefono."); }
    });
    el.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("[data-sx=email],[data-sx=pw]")) { e.preventDefault(); accedi(el); } });
    aggiorna(); visite(el);
  });
}
async function visite(el) {
  const s = S.stato(); if (s.ospite || !s.connesso || !S.accessi) return;
  const box = $("[data-sx=visite-l]", el); $("[data-sx=visite]", el).hidden = false;
  try {
    const per = new Map(), chiave = x => String(x || "").trim().toLowerCase(); (await S.accessi()).forEach(r => { const p = per.get(chiave(r.nome)) || { n: 0, ultima: Date.parse(r.at) }; p.n++; p.nome = p.nome || r.nome; per.set(chiave(r.nome), p); });
    box.innerHTML = "";
    if (!per.size) { box.innerHTML = `<p class="nota nota-m">Ancora nessuno spettatore.</p>`; return; }
    per.forEach(p => { box.insertAdjacentHTML("beforeend", datoRiga("", "")); const r = box.lastElementChild; r.innerHTML = `<span></span><span></span>`; r.firstElementChild.textContent = p.nome || "—"; r.lastElementChild.textContent = `${p.n} ${p.n === 1 ? "volta" : "volte"} · ${quando(p.ultima)}`; });
  } catch (e) { console.log("visite", e); box.innerHTML = `<p class="nota nota-m">Non disponibile: serve la rete e la tabella degli accessi su Supabase.</p>`; }
}
document.addEventListener("click", e => { if (e.target.closest(".sync-dot, [data-az=sync-apri]")) apriSheet(); });
S.onStato(aggiorna);
let pend = false;
new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; aggiorna(); }); }).observe(document.body, { childList: true, subtree: true });
aggiorna();
window.SyncUI = { apri: apriSheet, descr };
})();
