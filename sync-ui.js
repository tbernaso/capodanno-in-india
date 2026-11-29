/* sync-ui.js · pallino di stato in ogni sezione e schermata "Sincronizzazione" (stato, accesso, sincronizza ora, esci).
   Non tocca i dati: legge solo lo stato da sync.js. Se la sincronizzazione non e' configurata il pallino non compare. */
(function () {
"use strict";
const S = window.Sync, K = window.UIKit, M = window.Motore;
if (!S || !K || !M) return;
const { $, $$, ic, apri, topBar, toast, datoRiga, tz } = K;
const CH_MAIL = "sync.ultimaEmail";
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
    case "ok": return { c: "ok", brev: "Tutto sincronizzato", t: "Tutto sincronizzato", d: "Hai le stesse cose degli altri telefoni." };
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

/* ---------- aggiorna tutto (pallini, riga nelle Impostazioni, schermata aperta) ---------- */
function aggiorna() {
  const s = S.stato(), d = descr(s);
  pallini(d);
  $$("[data-sx=stato-breve]").forEach(e => testo(e, d.brev));
  const sh = document.querySelector("[data-sx=sheet]"); if (!sh) return;
  const g = $("[data-sx=grande]", sh), cl = "sync-grande sd-" + d.c; if (g.className !== cl) g.className = cl;
  testo($("[data-sx=titolo]", sh), d.t); testo($("[data-sx=desc]", sh), d.d);
  testo($("[data-sx=mail]", sh), s.email || "—"); testo($("[data-sx=ultimo]", sh), quando(s.ultimaOk)); testo($("[data-sx=daInviare]", sh), s.configurato ? String(s.inAttesa) : "—");
  $("[data-sx=form-accesso]", sh).hidden = !(s.configurato && !s.connesso);
  $("[data-sx=azioni]", sh).hidden = !(s.configurato && s.connesso);
  const bo = $("[data-sx-az=ora]", sh); bo.disabled = !!s.inCorso; testo(bo, s.inCorso ? "Sincronizzo…" : "Sincronizza ora");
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
    <p class="nota nota-m">I dati restano sempre su questo telefono: senza rete o senza accesso l’app funziona uguale. La sincronizzazione ne tiene una copia online e porta qui quelle degli altri due telefoni.</p></div>`;
  apri(html, el => {
    $("[data-sx=email]", el).value = lsGet(CH_MAIL) || S.stato().email || "";
    el.addEventListener("click", async e => {
      const b = e.target.closest("[data-sx-az]"); if (!b) return; const az = b.dataset.sxAz;
      if (az === "accedi") accedi(el);
      else if (az === "ora") { b.disabled = true; const x = await S.ora(); toast(descr(x).t, x.stato === "errore" || x.stato === "offline" || x.stato === "accesso"); aggiorna(); }
      else if (az === "esci") { if (!window.confirm("Uscire dall’account? I dati restano su questo telefono, ma non si sincronizzano finché non rientri.")) return; S.esci(); toast("Sei uscito. I dati restano su questo telefono."); }
    });
    el.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("[data-sx=email],[data-sx=pw]")) { e.preventDefault(); accedi(el); } });
    aggiorna();
  });
}
document.addEventListener("click", e => { if (e.target.closest(".sync-dot, [data-az=sync-apri]")) apriSheet(); });
S.onStato(aggiorna);
let pend = false;
new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; aggiorna(); }); }).observe(document.body, { childList: true, subtree: true });
aggiorna();
window.SyncUI = { apri: apriSheet, descr };
})();
