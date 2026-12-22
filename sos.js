/* sos.js · pulsante SOS sempre visibile e pagina di emergenza: numeri da chiamare con un tocco, frasi in hindi da mostrare, posizione da inviare,
   ospedali della tappa, Ambasciata, schede sanitarie dei tre, contatti del tour. Funziona offline: i numeri sono nell'app, le schede sul telefono.
   Due parti: LOGICA pura (si prova in Node) e SCHERMATE (solo nel browser, dopo spese.js e rapide.js).
   Dati personali: impostazione «sos:<persona>» (sincronizzata solo tra i tre viaggiatori; l'ospite non la legge e non vede il pulsante). Mai nel riassunto della cronologia. */
(function (root) {
"use strict";
const M = root.Motore || require("./motore.js");
const O = root.Oggi || (typeof require !== "undefined" ? require("./oggi.js") : null);
const DATI = root.SOS_DATI || (typeof require !== "undefined" ? require("./sos-dati.js") : null);
const GS = ["", "0+", "0-", "A+", "A-", "B+", "B-", "AB+", "AB-"];
const LIM = { testo: 400, nome: 60, tel: 25, azienda: 60, polizza: 40 };
const AIUTO_HINDI = ["Aiuto!", "Ho bisogno di un medico", "Chiami un’ambulanza", "Chiami la polizia", "Dov’è l’ospedale?"];
const chiave = id => "sos:" + id;
const ATTESA_POS = 8000;

/* ---------- logica ---------- */
const pulisci = (s, n) => typeof s === "string" ? s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, n) : "";
/* "tel:+911126114355" oppure null. Ammessi cifre, spazi, trattini, punti e parentesi; il + solo all'inizio; da 3 a 15 cifre */
function telHref(s) {
  if (typeof s !== "string") return null;
  const t = s.trim(); if (!/^\+?\d[\d ()\-.]{1,24}$/.test(t)) return null;
  const cifre = t.replace(/\D/g, ""); if (cifre.length < 3 || cifre.length > 15) return null;
  return "tel:" + (t[0] === "+" ? "+" : "") + cifre;
}
const waHref = s => { const h = telHref(s); return h && h.startsWith("tel:+") ? "https://wa.me/" + h.slice(5) : null; };
const schedaVuota = () => ({ gs: "", allergie: "", farmaci: "", assic: { compagnia: "", polizza: "", tel: "" }, contatto: { nome: "", tel: "" }, note: "" });
function normalizza(x) {
  const s = schedaVuota(); if (!x || typeof x !== "object") return s;
  s.gs = GS.includes(x.gs) ? x.gs : ""; s.allergie = pulisci(x.allergie, LIM.testo); s.farmaci = pulisci(x.farmaci, LIM.testo); s.note = pulisci(x.note, LIM.testo);
  const a = x.assic && typeof x.assic === "object" ? x.assic : {}, c = x.contatto && typeof x.contatto === "object" ? x.contatto : {};
  s.assic = { compagnia: pulisci(a.compagnia, LIM.azienda), polizza: pulisci(a.polizza, LIM.polizza), tel: pulisci(a.tel, LIM.tel) };
  s.contatto = { nome: pulisci(c.nome, LIM.nome), tel: pulisci(c.tel, LIM.tel) };
  return s;
}
function erroreScheda(s) {
  if (s.assic.tel && !telHref(s.assic.tel)) return "Il telefono dell’assicurazione non è valido: usa cifre e, per l’estero, il + davanti (es. +39 02 1234567).";
  if (s.contatto.tel && !telHref(s.contatto.tel)) return "Il telefono del contatto in Italia non è valido: usa cifre e il + davanti (es. +39 333 1234567).";
  return "";
}
function stato(s) {
  const mancano = []; if (!s.gs) mancano.push("gruppo sanguigno"); if (!s.assic.polizza && !s.assic.tel) mancano.push("assicurazione"); if (!s.contatto.tel) mancano.push("contatto in Italia");
  return { compilata: mancano.length === 0, mancano };
}
const linkPosizione = p => "https://maps.google.com/?q=" + p.lat.toFixed(6) + "," + p.lon.toFixed(6);
const quandoIst = ms => { const d = new Date(ms + 330 * 60000).toISOString(); return d.slice(8, 10) + "." + d.slice(5, 7) + " " + d.slice(11, 16); };
function testoPosizione(o) {
  const nome = o.nome || "Io", q = quandoIst(o.ms), p = o.pos && typeof o.pos.lat === "number" && typeof o.pos.lon === "number" ? o.pos : null;
  if (!p) return "Posizione di " + nome + " (" + q + ", ora dell’India): non riesco a trovarla." + (o.citta ? "\nDa programma sono a " + o.citta + "." : "");
  return "Posizione di " + nome + " (" + q + ", ora dell’India)\n" + linkPosizione(p) + (p.acc != null ? "\nPrecisione ±" + Math.round(p.acc) + " m" : "") + (o.citta ? "\nDa programma: " + o.citta : "");
}
/* citta' in cui si e' da programma: mattina fino alle 13 (ora dell'India), poi sera; null prima/dopo il viaggio e il 25/12 (si e' ancora in Italia) */
function cittaOra(ms) {
  const i = O.info(ms); if (i.fase !== "viaggio" || !i.riga) return null;
  const h = Math.floor(((ms + 330 * 60000) % 86400000) / 3600000), r = i.riga;
  return (h < 13 ? r.mattina : r.sera) || r.mattina || r.sera || null;
}
const ospedaliDi = citta => DATI.ospedali.filter(o => o.citta === citta);
/* contatti del tour: riga «k-contatti» di Supabase (riservata ai viaggiatori). voci: [nome, descrizione, { tel, wa }]. Si scartano quelle senza telefono valido (anche i segnaposto non ancora compilati) */
function contattiTour(ris) {
  const r = ris && ris["k-contatti"]; if (!r || !Array.isArray(r.voci)) return [];
  const out = [];
  for (const v of r.voci) {
    if (!Array.isArray(v) || typeof v[0] !== "string") continue; const ex = v[2] && typeof v[2] === "object" ? v[2] : {}, href = telHref(ex.tel);
    if (!href) continue; out.push({ nome: pulisci(v[0], 60), descr: pulisci(typeof v[1] === "string" ? v[1] : "", 200), tel: ex.tel.trim(), href, wa: waHref(ex.wa || ex.tel) });
  }
  return out;
}
const API = { ATTESA_POS, GS, LIM, AIUTO_HINDI, chiave, pulisci, telHref, waHref, schedaVuota, normalizza, erroreScheda, stato, linkPosizione, testoPosizione, cittaOra, ospedaliDi, contattiTour, quandoIst };

/* ---------- schermate ---------- */
function avvia() {
  const K = root.UIKit, D = root.Dati, doc = root.document;
  if (!K || !D || !doc || !DATI) return;
  const { esc, ic, toast, apri, chiudi, topBar } = K;
  const ospite = () => !!(root.Sync && root.Sync.ospite && root.Sync.ospite());
  const sbloccata = () => { try { const s = root.Sync && root.Sync.stato ? root.Sync.stato() : null; return !(s && s.configurato && !s.sbloccato); } catch { return true; } };
  const multi = s => esc(s).replace(/\n/g, "<br>");
  const tel = (href, label, cl) => href ? `<a class="${cl || "sos-tel"}" href="${esc(href)}">${ic("telefono")}<span>${esc(label)}</span></a>` : "";
  const badge = '<span class="lg-o lg-o-verifica">Da verificare</span>';
  const riga = (k, v) => v ? K.datoRiga(esc(k), v) : "";
  const scheda = id => normalizza(D.pronto ? D.imp(chiave(id)) : undefined);
  let fab = null, sosPag = null;

  /* il tasto SOS e' un tondo rosso fisso in alto a destra, sopra le pagine di primo livello (le pagine che si aprono sopra lo coprono); solo dopo l'accesso e mai per l'ospite */
  function fabSync() {
    if (ospite() || !sbloccata()) { if (fab) { fab.remove(); fab = null; } return; }
    if (fab && fab.isConnected) return; fab = doc.createElement("button"); fab.type = "button"; fab.className = "sos-tondo"; fab.dataset.sos = "apri";
    fab.setAttribute("aria-label", "SOS: numeri di emergenza e scheda sanitaria"); fab.textContent = "SOS"; doc.body.appendChild(fab);
  }
  const indiceVoc = it => root.VOC ? root.VOC.VOCI.findIndex(v => v.it === it) : -1;

  function htmlNumeri() {
    const n = DATI.numeri, p = n[0], rapidi = n.filter(x => ["100", "101", "102"].includes(x.n)), altri = n.filter(x => !["112", "100", "101", "102"].includes(x.n));
    return `<a class="sos-112" href="tel:112"><b>112</b><span>${esc(p.nome)}</span></a>
      <div class="sos-ac">${rapidi.map(x => `<a class="sos-tel q" href="${esc(telHref(x.n))}"><b>${esc(x.n)}</b><span>${esc(x.nome.replace("Vigili del fuoco", "Fuoco"))}</span></a>`).join("")}</div>
      <p class="nota nota-m">${esc(p.nota)}</p>
      <div class="sos-l">${altri.map(x => `<div class="sos-r">${tel(telHref(x.n), x.n + " · " + x.nome)}${x.alt ? tel(telHref(x.alt), x.alt.replace(/^1800(\d\d)(\d+)$/, "1800-$1-$2"), "sos-tel s") : ""}<p class="nota">${esc(x.nota)}${x.verif ? " " + badge : ""}</p></div>`).join("")}</div>`;
  }
  function htmlHindi() {
    const b = AIUTO_HINDI.map(it => [it, indiceVoc(it)]).filter(x => x[1] >= 0);
    if (!b.length) return "";
    return `<section class="blocco"><h2 class="sez">Mostra in hindi</h2><p class="nota nota-m">Un tocco e lo schermo si riempie con la frase da mostrare a chi hai davanti.</p><div class="sos-l">${b.map(([it, i]) => `<button type="button" class="btn s sos-h" data-sos="hindi" data-i="${i}">${esc(it)}</button>`).join("")}</div></section>`;
  }
  function htmlPosizione() {
    return `<section class="blocco"><h2 class="sez">Dove sono</h2><div class="campi"><button type="button" class="btn s piu-b" data-sos="posizione">${ic("posizione")}Invia la mia posizione</button><div data-sos-pos></div></div></section>`;
  }
  const num = (href, n, label) => href ? `<a class="sos-tel n" href="${esc(href)}">${ic("telefono")}<span><b>${esc(n)}</b><small>${esc(label)}</small></span></a>` : "";
  function htmlOspedali() {
    const oggi = cittaOra(Date.now());
    const c = DATI.citta.map(cit => {
      const l = ospedaliDi(cit), corpo = l.length ? l.map(o => {
        const bott = [num(telHref(o.tel), o.tel, "Pronto soccorso"), num(telHref(o.centralino), o.centralino, "Centralino")].concat((o.altri || []).map(([lab, n]) => num(telHref(n), n, lab))).join(""), q = o.nome.replace(/\s*\(.*?\)\s*/g, " ").trim();
        return `<div class="sos-o"><b>${esc(o.nome)}</b> ${o.verif ? badge : ""}${o.indirizzo ? `<p class="nota">${esc(o.indirizzo)}</p>` : ""}<p class="nota">${esc(o.nota)}</p>
          <div class="sos-ac d2">${bott}<a class="sos-tel s" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q + ", " + cit)}">${ic("posizione")}<span>Cerca su Maps</span></a></div></div>`;
      }).join("") : `<p class="nota">Nessun ospedale verificato. Chiama il 112 e chiedi l’ospedale più vicino, oppure la guida o l’hotel.</p>`;
      return `<details class="sos-c"${cit === oggi ? " open" : ""}><summary>${esc(cit)}${cit === oggi ? " · oggi" : ""}<em>${l.length ? l.length : "—"}</em></summary>${corpo}</details>`;
    }).join("");
    return `<section class="blocco"><h2 class="sez">Ospedali</h2><p class="nota nota-m">Prima di tutto il 112. Molti ospedali privati chiedono un anticipo: tieni una carta e conserva tutte le ricevute per l’assicurazione. Appena puoi, avvisa l’assicurazione: molte polizze pagano le cure solo se l’hai chiamata prima.</p>${c}</section>`;
  }
  function htmlPersona(id) {
    const s = scheda(id), st = stato(s), me = K.chi() === id;
    const righe = riga("Gruppo sanguigno", esc(s.gs)) + riga("Allergie", multi(s.allergie)) + riga("Farmaci e patologie", multi(s.farmaci)) + riga("Assicurazione", esc([s.assic.compagnia, s.assic.polizza].filter(Boolean).join(" · ")))
      + (s.assic.tel ? `<div class="sos-r">${tel(telHref(s.assic.tel), "Assistenza " + s.assic.tel)}</div>` : "") + riga("Contatto in Italia", esc(s.contatto.nome))
      + (s.contatto.tel ? `<div class="sos-r">${tel(telHref(s.contatto.tel), (s.contatto.nome || "Contatto") + " · " + s.contatto.tel)}</div>` : "") + riga("Note", multi(s.note));
    return `<details class="sos-c"${me ? " open" : ""}><summary>${esc(M.nome(id))}${me ? " (tu)" : ""}<em class="${st.compilata ? "ok" : "no"}">${st.compilata ? "completa" : "da compilare"}</em></summary>
      ${righe || `<p class="nota">Ancora vuota.</p>`}${st.compilata || !righe ? "" : `<p class="nota">Mancano: ${esc(st.mancano.join(", "))}.</p>`}
      <button type="button" class="btn s piu-b" data-sos="scheda" data-id="${id}">${righe ? "Modifica la scheda di " : "Compila la scheda di "}${esc(M.nome(id))}</button></details>`;
  }
  function htmlPersone() { return M.IDS.map(htmlPersona).join(""); }
  function htmlAmbasciata() {
    const a = DATI.ambasciata, u = DATI.unitaCrisi;
    return `<section class="blocco"><h2 class="sez">Ambasciata e Farnesina</h2><div class="campi">
      <p class="nota nota-m"><b>${esc(a.nome)}</b><br>${esc(a.indirizzo)}</p>
      <div class="sos-ac d2">${num(telHref(a.tel), a.tel, "Ufficio")}${num(telHref(a.telEmergenza), a.telEmergenza, "Emergenze fuori orario")}</div>
      <p class="nota nota-m">${esc(a.nota)}</p>
      <div class="sos-ac d2"><a class="sos-tel s" href="mailto:${esc(a.email)}">${ic("posta")}<span>Scrivi</span></a><a class="sos-tel s" target="_blank" rel="noopener" href="${esc(a.sito)}">${ic("link")}<span>Sito</span></a></div>
      <p class="nota nota-m"><b>${esc(u.nome)}</b> ${u.verif ? badge : ""}</p>
      <div class="sos-ac d2">${num(telHref(u.tel), u.tel, "Centralino")}<a class="sos-tel s" href="mailto:${esc(u.email)}">${ic("posta")}<span>Scrivi</span></a></div>
      <p class="nota nota-m">${esc(u.nota)}</p></div></section>`;
  }
  function htmlAssicurazione(a) {
    if (!a) return "";
    const lista = v => `<ul class="ut-l">${v.map(x => `<li><b>${esc(x)}</b></li>`).join("")}</ul>`, det = (t, v, corpo) => `<details class="sos-c"><summary>${esc(t)}<em>${v}</em></summary>${corpo}</details>`;
    const cop = `<ul class="ut-l">${a.coperture.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ul>`;
    const att = a.attivita ? `<p class="lbl">Coperte</p>${lista(a.attivita.coperte)}<p class="lbl">Escluse</p>${lista(a.attivita.escluse)}<p class="lbl">Da chiedere all’assicurazione</p>${lista(a.attivita.chiedere)}` : "";
    const sin = a.sinistri ? `<a class="sos-tel s" target="_blank" rel="noopener" href="${esc(a.sinistri)}">${ic("link")}<span>Sinistri online</span></a>` : "";
    return `<section class="blocco"><h2 class="sez">${esc(a.titolo || "Assicurazione")}</h2><div class="campi">
      <p class="nota nota-m"><b>${esc(a.stato)}</b> ${esc(a.chi_nota)}</p>
      <div class="sos-ac d2">${num(telHref(a.tel), a.tel, "Assistenza e spese mediche")}${sin}</div>
      ${det("Se stai male o perdi qualcosa", a.passi.length, lista(a.passi))}${det("Cosa copre", a.coperture.length, cop)}${det("Chi è coperto", a.chi.length, lista(a.chi))}
      ${det("Condizioni", a.condizioni.length, lista(a.condizioni))}${a.attivita ? det("Attività del viaggio", a.attivita.coperte.length + a.attivita.escluse.length, att) : ""}${det("Cosa non è coperto", a.esclusioni.length, lista(a.esclusioni))}
      <p class="nota nota-m">Fonte: ${esc(a.fonte)}. Per i dettagli vale il testo della polizza.</p></div></section>`;
  }
  /* v176: le polizze sono nella riga riservata «k-polizze», non nei file pubblici */
  function htmlPolizze() {
    const r = (root.Sync && root.Sync.riservato ? root.Sync.riservato() : {})["k-polizze"] || {};
    const h = [r.assicurazione, r.assicurazioneGiuditta, r.assicurazioneDavide].filter(a => a && Array.isArray(a.coperture) && Array.isArray(a.passi) && Array.isArray(a.chi) && Array.isArray(a.condizioni) && Array.isArray(a.esclusioni)).map(htmlAssicurazione).join("");
    return h || `<section class="blocco"><h2 class="sez">Assicurazione</h2><p class="nota nota-m">Le polizze compaiono qui dopo lo scarico dei dati, con la rete. Intanto il numero di assistenza è sulla tua carta o sul certificato.</p></section>`;
  }
  function htmlTour() {
    const c = contattiTour(root.Sync && root.Sync.riservato ? root.Sync.riservato() : {});
    const corpo = c.length ? c.map(x => `<div class="sos-r"><p class="nota"><b>${esc(x.nome)}</b>${x.descr ? " · " + esc(x.descr) : ""}</p><div class="sos-ac d2">${tel(x.href, x.tel)}${x.wa ? `<a class="sos-tel s" target="_blank" rel="noopener" href="${esc(x.wa)}">${ic("messaggio")}<span>WhatsApp</span></a>` : ""}</div></div>`).join("")
      : `<p class="nota nota-m">Non ancora disponibili: i numeri dell’agenzia (assistenza 24 ore su 24, guida, autista) arrivano con la sincronizzazione appena li abbiamo.</p>`;
    return `<section class="blocco"><h2 class="sez">Contatti del tour</h2>${corpo}</section>`;
  }
  function paginaSos() {
    if (ospite()) return;
    const [a, m, g] = String(DATI.consultato).split("-"), pag = apri(`${topBar("SOS")}<div class="forma sos">
      <section class="blocco sos-top">${htmlNumeri()}</section>${htmlHindi()}${htmlPosizione()}
      <section class="blocco"><h2 class="sez">Schede dei tre</h2><div data-sos-persone>${htmlPersone()}</div></section>
      ${htmlTour()}${htmlPolizze()}${htmlOspedali()}${htmlAmbasciata()}
      <p class="nota nota-m">Numeri e Ambasciata presi da siti ufficiali il ${g}.${m}.${a}. Dove c’è «Da verificare» il dato non è confermato.</p></div>`);
    pag.classList.add("sos"); sosPag = pag;
  }
  const aggiornaPersone = () => { if (sosPag && sosPag.isConnected) { const b = sosPag.querySelector("[data-sos-persone]"); if (b) b.innerHTML = htmlPersone(); } };

  async function trovaPosizione(pag) {
    const box = pag.querySelector("[data-sos-pos]"); box.innerHTML = `<p class="nota nota-m" role="status">Cerco la posizione…</p>`;
    let p = null; try { p = K.posizione ? await Promise.race([K.posizione({ forza: true }), new Promise(r => setTimeout(() => r(null), ATTESA_POS))]) : null; } catch {}
    if (!(p && typeof p.lat === "number") && K.gps && K.gps.ultima) p = K.gps.ultima();
    const me = K.chi(), ms = Date.now(), txt = testoPosizione({ nome: me ? M.nome(me) : "", pos: p && typeof p.lat === "number" ? p : null, ms, citta: cittaOra(ms) });
    box._txt = txt;
    box.innerHTML = `<div class="sos-msg">${multi(txt)}</div><div class="sos-ac d3">${root.navigator && root.navigator.share ? `<button type="button" class="btn" data-sos="invia">Invia…</button>` : ""}<a class="btn s" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">WhatsApp</a><button type="button" class="btn s" data-sos="copia">Copia</button></div>${p && typeof p.lat === "number" ? "" : `<p class="nota nota-m">Non trovo il GPS: prova all’aperto e tocca di nuovo il pulsante. ${cittaOra(ms) ? " Il messaggio dice comunque dove dovreste essere da programma." : ""}</p>`}`;
  }

  /* scheda sanitaria: modulo */
  function paginaScheda(id) {
    const s = scheda(id), me = K.chi() || M.IDS[0];
    const campo = (k, et, v, extra) => `<label class="campo"><span>${et}</span><input data-sf="${k}" type="text" autocomplete="off" placeholder=" " value="${esc(v)}" ${extra || ""}></label>`;
    const area = (k, et, v) => `<label class="campo"><span>${et}</span><textarea data-sf="${k}" rows="2" maxlength="${LIM.testo}" placeholder=" ">${esc(v)}</textarea></label>`;
    const pag = apri(`${topBar("Scheda di " + M.nome(id))}<div class="forma"><p class="nota nota-m">Si vede solo sui telefoni dei tre viaggiatori e serve ai soccorsi. Puoi lasciare vuoto quello che non sai. ${id !== me ? "Stai compilando la scheda di " + esc(M.nome(id)) + "." : ""}</p>
      <section class="blocco"><h2 class="sez">Sanitario</h2><div class="campi"><label class="campo sel"><span>Gruppo sanguigno</span><select data-sf="gs">${GS.map(x => `<option value="${x}"${x === s.gs ? " selected" : ""}>${x || "Non lo so / non indicato"}</option>`).join("")}</select></label>
        ${area("allergie", "Allergie (farmaci, cibi, punture)", s.allergie)}${area("farmaci", "Farmaci che prendi e patologie", s.farmaci)}</div></section>
      <section class="blocco"><h2 class="sez">Assicurazione</h2><div class="campi">${campo("a-compagnia", "Compagnia o carta", s.assic.compagnia)}${campo("a-polizza", "Numero di polizza", s.assic.polizza)}${campo("a-tel", "Telefono assistenza 24 ore", s.assic.tel, 'inputmode="tel"')}</div></section>
      <section class="blocco"><h2 class="sez">Chi avvisare in Italia</h2><div class="campi">${campo("c-nome", "Nome", s.contatto.nome)}${campo("c-tel", "Telefono", s.contatto.tel, 'inputmode="tel"')}</div></section>
      <section class="blocco"><h2 class="sez">Altro</h2><div class="campi">${area("note", "Note per i soccorsi (lenti, pacemaker, lingua…)", s.note)}</div></section></div>
      <div class="barra-btn"><button type="button" class="btn" data-sos="salva-scheda">Salva</button></div>`);
    pag._sosId = id;
  }
  async function salvaScheda(pag) {
    const id = pag._sosId, v = k => { const e = pag.querySelector(`[data-sf="${k}"]`); return e ? e.value : ""; };
    const s = normalizza({ gs: v("gs"), allergie: v("allergie"), farmaci: v("farmaci"), note: v("note"), assic: { compagnia: v("a-compagnia"), polizza: v("a-polizza"), tel: v("a-tel") }, contatto: { nome: v("c-nome"), tel: v("c-tel") } });
    const e = erroreScheda(s); if (e) { toast(e, true); return; }
    if (JSON.stringify(s) === JSON.stringify(scheda(id))) { toast("Nessuna modifica da salvare."); chiudi(pag); return; }
    try { await D.impostaK(chiave(id), s, K.chi() || M.IDS[0], "Scheda SOS di " + M.nome(id) + " aggiornata"); }   // il riassunto non contiene dati sanitari
    catch (err) { console.log(err); toast("Non riesco a salvare: " + (err.message || err), true); return; }
    toast("Scheda salvata."); chiudi(pag); aggiornaPersone();
  }

  doc.addEventListener("click", e => {
    const b = e.target.closest ? e.target.closest("[data-sos]") : null; if (!b) return;
    const az = b.dataset.sos, pag = b.closest(".pagina");
    if (az === "apri") paginaSos();
    else if (az === "hindi") { const f = root.VocabolarioUI && root.VocabolarioUI._s && root.VocabolarioUI._s.mostra; if (f) f(+b.dataset.i); }
    else if (az === "posizione" && pag) trovaPosizione(pag);
    else if (az === "invia" && root.navigator && root.navigator.share) { const t = b.closest("[data-sos-pos]")._txt; root.navigator.share({ text: t }).catch(() => {}); }
    else if (az === "copia") { const t = b.closest("[data-sos-pos]")._txt; (root.navigator.clipboard ? root.navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Copiato."), () => toast("Non riesco a copiare: seleziona il testo a mano.", true)); }
    else if (az === "scheda") paginaScheda(b.dataset.id);
    else if (az === "salva-scheda" && pag) salvaScheda(pag);
  });
  fabSync(); if (root.Sync && root.Sync.onStato) root.Sync.onStato(fabSync); doc.addEventListener("sbloccato", fabSync);
  D.onChange(() => { aggiornaPersone(); });
  API.apri = paginaSos; API._s = { htmlPersona, htmlOspedali, htmlTour, fabSync, scheda };
}

if (typeof module !== "undefined" && module.exports) module.exports = API; else { root.Sos = API; if (root.document) avvia(); }
})(typeof window !== "undefined" ? window : globalThis);
