/* visore3d-ui.js · pagina «Modello 3D»: mostra un modello e lo fa girare con le dita.
   Formati: GLB; SPZ (scene a macchie di Scaniverse, motore splat.js); OBJ (da scegliere insieme al suo .mtl e alle immagini); PLY (con colori); ZIP con dentro uno di questi.
   Il motore (visore3d.js, circa 700 KB, con three.js) si carica solo alla prima apertura; il modello arriva come file, mai da internet.
   Alla chiusura della pagina libera tutta la memoria grafica (su iPhone e' poca). */
(function () {
"use strict";
const K = window.UIKit; if (!K) return;
const { esc, ic, apri, topBar, toast } = K;
const MAX_BYTES = 80 * 1048576, MB_PESANTE = 15, SOGLIA_PUNTI = 8 * 1048576, MAX_APERTO = 280 * 1048576, MAX_RICORDO = 40 * 1048576;
const caricati = {};
function caricaScript(file, glob) {
  if (window[glob]) return Promise.resolve();
  if (caricati[file]) return caricati[file];
  return (caricati[file] = new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = file; s.async = true;
    s.onload = () => window[glob] ? ok() : (delete caricati[file], ko(new Error("MOTORE")));
    s.onerror = () => { delete caricati[file]; s.remove(); ko(new Error("MOTORE")); };
    document.head.appendChild(s);
  }));
}
const caricaMotore = () => caricaScript("visore3d.js", "Visore3D"), caricaSplat = () => caricaScript("splat.js", "Splat");
const mb = b => (b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace(".", ",") + " MB";
const num = n => Number(n).toLocaleString("it-IT");
const TESTI = {
  WEBGL: "Questo telefono non riesce a disegnare il 3D in questo momento. Chiudi e riapri l’app, poi riprova.",
  FORMATO: "Questo file non è un modello che so aprire. Servono GLB, SPZ (le scene di Scaniverse), oppure OBJ (scelto insieme al suo file .mtl e alle immagini), oppure PLY, oppure uno ZIP con dentro il modello.",
  USDZ: "I file USDZ non si aprono qui. Esporta la scansione come GLB oppure come OBJ.",
  MANCA: "Manca il file del modello. Scegli insieme il file .obj, il .mtl e le immagini, oppure uno ZIP.",
  ZIP: "Non riesco ad aprire lo ZIP. Il file potrebbe essere rovinato: prova a esportarlo di nuovo.",
  VUOTO: "Il modello è vuoto: non c’è niente da mostrare.",
  GRANDE_R: `Il modello pesa troppo per un ricordo (oltre ${MAX_RICORDO / 1048576} MB). Esporta una versione più leggera: meglio sotto i 15 MB.`,
  GRANDE: `I file sono troppo pesanti (oltre ${MAX_BYTES / 1048576} MB in tutto) per aprirli qui. Esporta una versione più leggera.`,
  BROWSER: "Per aprire le scene SPZ serve un iPhone con iOS 16.4 o più recente.",
  MOTORE: "Non riesco a caricare il visualizzatore. Controlla la connessione e riprova.",
  LEGGI: "Non riesco a leggere il file. Riprova a sceglierlo.",
  ALTRO: "Non riesco ad aprire questo modello. Il file potrebbe essere rovinato: prova a esportarlo di nuovo."
};
const codice = e => { const m = e && e.message; return TESTI[m] ? m : (e && e.name === "NotFoundError" ? "LEGGI" : "ALTRO"); };
const ext = n => (String(n || "").split(".").pop() || "").toLowerCase();
const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

/* dalla scelta dell'utente (uno o piu' file, anche ZIP) al modello da aprire: { tipo, buf | obj/mtl/tex, bytes } */
async function leggiSelezione(lista) {
  let voci = lista.map(f => ({ nome: String(f.name || ""), size: f.size || 0, buf: () => f.arrayBuffer() }));
  const zips = voci.filter(v => ext(v.nome) === "zip");
  if (zips.length) {
    await caricaMotore(); voci = voci.filter(v => ext(v.nome) !== "zip");
    for (const z of zips) {
      let dentro; try { dentro = window.Visore3D.apriZip(await z.buf(), MAX_APERTO); } catch (e) { throw new Error(e && e.message === "GRANDE" ? "GRANDE" : "ZIP"); }
      for (const it of dentro) voci.push({ nome: it.nome, size: it.dati.length, buf: () => Promise.resolve(it.dati.buffer.slice(it.dati.byteOffset, it.dati.byteOffset + it.dati.byteLength)) });
    }
  }
  const per = (...es) => voci.filter(v => es.includes(ext(v.nome))).sort((a, b) => b.size - a.size);
  const glb = per("glb"), obj = per("obj"), ply = per("ply"), mtl = per("mtl"), img = per("jpg", "jpeg", "png", "webp");
  if (glb.length) { const b = await glb[0].buf(); return { tipo: "glb", buf: b, bytes: b.byteLength }; }
  if (obj.length) {
    const testo = new TextDecoder("utf-8").decode(await obj[0].buf());
    if (!/^\s*v\s+-?[\d.]/m.test(testo) || !/^\s*f\s+/m.test(testo)) throw new Error("FORMATO");
    const rif = (/^\s*mtllib\s+(.+?)\s*$/m.exec(testo) || [])[1], base = rif ? rif.split(/[\\/]/).pop().toLowerCase() : "";
    const m = mtl.find(x => x.nome.toLowerCase() === base) || mtl[0];
    const mtlT = m ? new TextDecoder("utf-8").decode(await m.buf()) : null, tex = new Map(); let bytes = obj[0].size + (m ? m.size : 0);
    for (const it of img) { const b = await it.buf(); tex.set(it.nome.toLowerCase(), new Blob([b], { type: MIME[ext(it.nome)] })); bytes += it.size; }
    return { tipo: "obj", obj: testo, mtl: mtlT, tex, bytes };
  }
  if (ply.length) { const b = await ply[0].buf(); return { tipo: "ply", buf: b, bytes: b.byteLength }; }
  const spz = per("spz");
  if (spz.length) { const b = await spz[0].buf(); return { tipo: "spz", buf: b, bytes: b.byteLength }; }
  if (voci.some(v => ext(v.nome) === "usdz")) throw new Error("USDZ");
  if (mtl.length || img.length) throw new Error("MANCA");
  throw new Error("FORMATO");
}
function valida(d) {
  if (!d || d.bytes > (d.tipo === "obj" ? MAX_APERTO : MAX_BYTES)) throw new Error("GRANDE");   // un OBJ scompattato pesa molto più del suo ZIP
 
  if (d.tipo === "glb" && (!(d.buf instanceof ArrayBuffer) || d.buf.byteLength < 32 || new Uint8Array(d.buf, 0, 4).join() !== "103,108,84,70")) throw new Error("FORMATO");     // «glTF»: l'inizio di ogni file GLB
  if (d.tipo === "spz") { const u = new Uint8Array(d.buf, 0, Math.min(4, d.buf.byteLength)); if (d.buf.byteLength < 64 || !((u[0] === 0x1f && u[1] === 0x8b) || (u[0] === 0x4e && u[1] === 0x47 && u[2] === 0x53 && u[3] === 0x50))) throw new Error("FORMATO"); }   // gzip (come li esporta Scaniverse) oppure «NGSP» non compresso
  if (d.tipo === "ply" && (d.buf.byteLength < 20 || new TextDecoder().decode(new Uint8Array(d.buf, 0, 3)) !== "ply")) throw new Error("FORMATO");
}
function infoModello(s, titolo) {
  if (s.splat) {
    const pes = s.vertici > 900000 || s.bytes > MB_PESANTE * 1048576, righe = [["Formato", "SPZ (scena a macchie, come Scaniverse)"], ["Peso del file", mb(s.bytes)], ["Macchie", num(s.vertici)], ["Memoria sul telefono", `circa ${num(s.memoriaMB)} MB`], ["Ingombro", `circa ${num(Math.round(s.diag))} m`]];
    righe.push(pes ? "Scena pesante: su iPhone potrebbe muoversi a scatti. Quando ti muovi l’immagine si abbassa un po’ di qualità, poi torna nitida." : "Scena leggera: va bene per l’app. La valutazione è indicativa.");
    return { t: titolo, p: righe };
  }
  const pesante = s.bytes > MB_PESANTE * 1048576 || s.memoriaMB > 300 || s.triangoli > 800000 || s.vertici > 2500000;
  const righe = [["Formato", String(s.tipo || "glb").toUpperCase()], ["Peso dei file", mb(s.bytes)], s.punti ? ["Punti", num(s.vertici)] : ["Triangoli", num(s.triangoli)],
    ["Texture", s.texture ? `${s.texture} · fino a ${num(s.texMax)} px` : "nessuna"], ["Memoria delle texture", `circa ${num(s.memoriaMB)} MB`]];
  if (s.mancano && s.mancano.length) righe.push(["Immagini mancanti", s.mancano.slice(0, 4).join(", ") + (s.mancano.length > 4 ? ` e altre ${s.mancano.length - 4}` : "")]);
  if (s.saltate && s.saltate.length) righe.push(["Immagini non aperte", `${s.saltate.length} oltre ${num(s.salta || 5120)} px: il modello si vede senza i colori di ${s.saltate.length === 1 ? "quell’immagine" : "quelle immagini"}`]);
  if (s.ridotte) righe.push(["Immagini ridotte", `${s.ridotte} da più di ${s.maxTex || 4096} px a ${s.maxTex || 4096} px`]);
  if (s.scena) righe.push(["Tipo", s.scena === "stanza" ? `Stanza (${Math.round((s.interno || 0) * 100)}% delle superfici guarda verso l’interno): si parte da dentro` : `Oggetto (${Math.round((s.interno || 0) * 100)}% delle superfici guarda verso l’interno): si gira intorno`]);
  righe.push(pesante ? "Modello pesante: su iPhone potrebbe essere lento o far chiudere la pagina. Meglio una scansione più leggera (sotto circa 15 MB)." : "Modello leggero: va bene per l’app. La valutazione è indicativa.");
  return { t: titolo, p: righe };
}
function setup(el, o, titolo) {
  el.classList.add("pg-3d");
  const q = s => el.querySelector(s), stage = q("[data-v3-stage]"), stato = q("[data-v3-stato]"), hint = q("[data-v3-hint]");
  let v = null, dati = null, info = null, vivo = true, corsa = 0, tHint = 0, tNasc = 0; const SUGG = hint.textContent;
  const SUGG_D = "Trascina per guardarti intorno · tocca un punto per andarci · pizzica per avanzare", SUGG_S = "Trascina per guardarti intorno · pizzica per avanzare · joystick per muoverti";
  const suggD = () => (info && info.splat) ? SUGG_S : SUGG_D;
  const GIRO = { GIRO_NO: "Questo telefono non ha il giroscopio, o il browser non lo permette.", GIRO_PERMESSO: "Permesso negato. Su iPhone: Impostazioni, Safari, Movimento e orientamento.", GIRO_MUTO: "Il giroscopio non invia dati. Prova a chiudere e riaprire l’app." };
  const joys = [...el.querySelectorAll(".v3-joy")];
  const vistaOra = () => (v && v.stato().vista) || "fuori";
  function resetJoy() { joys.forEach(j => { j.querySelector(".v3-knob").style.transform = ""; j._id = null; j.classList.remove("att"); }); if (v) { v.joy("m", 0, 0); v.joy("g", 0, 0); } }
  function uiVista(d) {
    el.classList.toggle("dentro", d); q("[data-v3-joys]").hidden = !d; q("[data-v3-rot]").hidden = !d; q("[data-v3-zoom]").hidden = !d;
    el.querySelectorAll("[data-v3-vista] button").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.v3 === "dentro") === d)));
    q("[data-v3=gira]").hidden = d; const g = q("[data-v3=giro]"); g.hidden = !d; g.setAttribute("aria-pressed", "false");
    q("[data-v3-inq]").textContent = d ? "Inizio" : "Inquadra"; hint.classList.toggle("alto", d); resetJoy();
  }
  function impostaVista(n, muto) { if (!v) return; const r = v.vista(n); uiVista(r === "dentro"); if (!muto) nota(r === "dentro" ? suggD() : SUGG, 7000); }
  function toggleGiro(b) {
    if (b.getAttribute("aria-pressed") === "true") { v.giroscopio(false); b.setAttribute("aria-pressed", "false"); nota("Giroscopio spento.", 2000); return; }
    v.giroscopio().then(ok => { if (!vivo) return; b.setAttribute("aria-pressed", String(!!ok)); if (ok) nota("Giroscopio acceso: muovi il telefono per guardarti intorno.", 5000); })
      .catch(err => { b.setAttribute("aria-pressed", "false"); nota(GIRO[err && err.message] || "Non riesco ad attivare il giroscopio.", 8000); });     // la richiesta parte direttamente dal tocco: su iPhone il permesso si chiede solo cosi'
  }
  joys.forEach(j => {
    const knob = j.querySelector(".v3-knob"), quale = j.dataset.joy; let R = 30, cx = 0, cy = 0;
    const applica = (x, y) => { knob.style.transform = `translate(${x * R}px, ${y * R}px)`; if (v) { const m = Math.hypot(x, y), f = m < 0.14 ? 0 : Math.pow((m - 0.14) / 0.86, 1.4) / m; v.joy(quale, x * f, -y * f); } };
    const muovi = e => { let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } applica(dx, dy); };
    j.addEventListener("pointerdown", e => { if (j._id != null) return; j._id = e.pointerId; try { j.setPointerCapture(e.pointerId); } catch {} const r = j.getBoundingClientRect(); R = Math.max(r.width / 2 - knob.offsetWidth / 2, 10); cx = r.left + r.width / 2; cy = r.top + r.height / 2; nascondiHint(); j.classList.add("att"); muovi(e); e.preventDefault(); });
    j.addEventListener("pointermove", e => { if (e.pointerId === j._id) muovi(e); });
    const fine = e => { if (e.pointerId !== j._id) return; j._id = null; j.classList.remove("att"); applica(0, 0); };
    j.addEventListener("pointerup", fine); j.addEventListener("pointercancel", fine); j.addEventListener("lostpointercapture", fine);
  });
  /* rotella dell'altezza: si trascina su (si sale) o giu (si scende); le tacche scorrono col dito. Funziona anche con le frecce della tastiera. */
  const rot = q("[data-v3-rot]"), rotT = rot.querySelector(".v3-rot-t"); let rId = null, rY = 0, rOff = 0;
  rot.addEventListener("pointerdown", e => { if (rId != null) return; rId = e.pointerId; rY = e.clientY; try { rot.setPointerCapture(e.pointerId); } catch {} rot.classList.add("att"); nascondiHint(); e.preventDefault(); });
  rot.addEventListener("pointermove", e => { if (e.pointerId !== rId || !v) return; const dy = rY - e.clientY; rY = e.clientY; v.altezza(dy / 480); rOff = (rOff + dy) % 14; rotT.style.backgroundPosition = `0 ${rOff}px`; });
  const rotFine = e => { if (e.pointerId !== rId) return; rId = null; rot.classList.remove("att"); };
  rot.addEventListener("pointerup", rotFine); rot.addEventListener("pointercancel", rotFine); rot.addEventListener("lostpointercapture", rotFine);
  rot.addEventListener("keydown", e => { if (!v || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return; e.preventDefault(); v.altezza((e.key === "ArrowUp" ? 1 : -1) * 0.04); });
  /* rotella dell'obiettivo (sopra il joystick di destra): a sinistra grandangolo, a destra zoom; le tacche scorrono col dito */
  const zm = q("[data-v3-zoom]"), zmT = zm.querySelector(".v3-zoom-t"); let zId = null, zX = 0, zOff = 0;
  zm.addEventListener("pointerdown", e => { if (zId != null) return; zId = e.pointerId; zX = e.clientX; try { zm.setPointerCapture(e.pointerId); } catch {} zm.classList.add("att"); nascondiHint(); e.preventDefault(); });
  zm.addEventListener("pointermove", e => { if (e.pointerId !== zId || !v) return; const dx = e.clientX - zX; zX = e.clientX; v.zoom(dx / (zm.clientWidth * 1.7)); /* tutta la rotella = circa un terzo del campo visivo */ zOff = (zOff + dx) % 14; zmT.style.backgroundPosition = `${zOff}px 0`; });
  const zmFine = e => { if (e.pointerId !== zId) return; zId = null; zm.classList.remove("att"); };
  zm.addEventListener("pointerup", zmFine); zm.addEventListener("pointercancel", zmFine); zm.addEventListener("lostpointercapture", zmFine);
  zm.addEventListener("keydown", e => { if (!v || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return; e.preventDefault(); v.zoom((e.key === "ArrowRight" ? 1 : -1) * 0.08); });
  const abilita = on => el.querySelectorAll(".v3-bar button").forEach(b => { b.disabled = !on; });
  function mostra(tipo, testo, az) {
    stato.hidden = false; stato.className = "v3-stato " + tipo; stato.setAttribute("role", tipo === "errore" ? "alert" : "status");
    stato.innerHTML = (tipo === "carica" ? `<span class="v3-spin" aria-hidden="true"></span>` : "") + `<p>${esc(testo)}</p>` + (az ? `<button type="button" class="btn" data-v3="${az[0]}">${esc(az[1])}</button>` : "");
  }
  function nascondiHint() { clearTimeout(tHint); clearTimeout(tNasc); if (hint.hidden) return; hint.classList.add("via"); tNasc = setTimeout(() => { hint.hidden = true; }, 450); }
  function nota(t, ms = 2200) { clearTimeout(tHint); clearTimeout(tNasc); hint.textContent = t; hint.classList.remove("via"); hint.hidden = false; tHint = setTimeout(nascondiHint, ms); }
  function scarta() { if (v) { try { v.joy("m", 0, 0); v.joy("g", 0, 0); v.dispose(); } catch {} v = null; } uiVista(false); q("[data-v3-vista]").hidden = true; }
  function perso() { if (!vivo) return; scarta(); abilita(false); mostra("errore", "Il telefono ha liberato la memoria grafica. Tocca per riaprire il modello.", ["riprova", "Riapri"]); }
  async function avvia() {
    const n = ++corsa; abilita(false); hint.hidden = true; mostra("carica", "Apro il modello…");
    try {
      if (!dati) dati = await o.leggi();
      if (!vivo || n !== corsa) return;
      valida(dati);
      const spz = dati.tipo === "spz"; await (spz ? caricaSplat() : caricaMotore()); if (!vivo || n !== corsa) return;
      scarta();
      v = (spz ? window.Splat : window.Visore3D).crea(stage, { etichetta: titolo + (spz ? ", scena 3D" : ", modello 3D"), suInizio: nascondiHint, suPerso: perso });
      info = spz ? await v.caricaSpz(dati.buf) : dati.tipo === "obj" ? await v.caricaObj(dati) : dati.tipo === "ply" ? v.caricaPly(dati.buf) : await v.carica(dati.buf); if (!vivo || n !== corsa) return;
      info.bytes = dati.bytes; info.tipo = dati.tipo;
      stato.hidden = true; q("[data-v3=luce]").hidden = !!info.splat || !!info.punti;      // le scene a macchie hanno la loro luce nei colori: niente «Con luce»
      stato.innerHTML = ""; abilita(true); q("[data-v3-vista]").hidden = false; const iniz = (o.vista === "dentro" || o.vista === "fuori") ? o.vista : (info.scena === "stanza" ? "dentro" : "fuori"); if (iniz === "dentro") impostaVista("dentro", true);       // senza una scelta esplicita: una stanza scansionata si guarda da dentro, un oggetto da fuori
      const mancano = info.mancano && info.mancano.length, punti = info.punti;
      if (info.saltate && info.saltate.length) nota(`${info.saltate.length === 1 ? "Un’immagine è" : info.saltate.length + " immagini sono"} troppo grand${info.saltate.length === 1 ? "e" : "i"} (oltre ${num(info.salta || 5120)} px): il modello si vede senza i suoi colori. Esporta di nuovo con immagini più piccole.`, 9000);
      else if (mancano) nota(`Mancano ${mancano} ${mancano === 1 ? "immagine" : "immagini"}: il modello si vede senza i suoi colori. Scegli insieme anche le immagini.`, 8000);
      else if (info.ridotte) nota(`${info.ridotte === 1 ? "Un’immagine era" : info.ridotte + " immagini erano"} troppo grand${info.ridotte === 1 ? "e" : "i"}: ${info.ridotte === 1 ? "è stata ridotta" : "sono state ridotte"} per non appesantire il telefono.`, 6000);
      else if (punti) nota("Nuvola di punti: non ha superfici, solo punti colorati.", 5000);
      else nota(vistaOra() === "dentro" ? suggD() : SUGG, 6000);
    } catch (e) {
      if (!vivo || n !== corsa) return; scarta(); abilita(false);
      const c = codice(e); mostra("errore", TESTI[c], ["MOTORE", "LEGGI", "WEBGL"].includes(c) ? ["riprova", "Riprova"] : null);
      if (c === "ALTRO") console.log("visore3d", e);
    }
  }
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-v3]"); if (!b || b.disabled) return; const az = b.dataset.v3;
    if (az === "riprova") { avvia(); return; }
    if (!v) return; nascondiHint();
    if (az === "fuori" || az === "dentro") impostaVista(az);
    else if (az === "giro") toggleGiro(b);
    else if (az === "inquadra") v.reset();
    else if (az === "gira") b.setAttribute("aria-pressed", String(v.gira()));
    else if (az === "luce") { const p = v.luce(); b.setAttribute("aria-pressed", String(p)); q("[data-v3-luce]").textContent = p ? "Senza luce" : "Con luce"; }
    else if (az === "ruota") { const p = v.ruota(); nota(p ? `Girato di ${p * 90}°` : "Posizione originale"); }
    else if (az === "info" && info) K.info(infoModello(info, titolo), b);
  });
  const obs = new MutationObserver(() => { if (!el.isConnected) { vivo = false; corsa++; clearTimeout(tHint); scarta(); dati = null; obs.disconnect(); if (o.suChiusura) { try { o.suChiusura(); } catch {} } } });
  obs.observe(document.body, { childList: true });
  avvia();
}
function apriVisore(o) {
  const titolo = String(o.titolo || "Modello 3D");
  const html = `${topBar(titolo)}<div class="v3-stage" data-v3-stage><div class="v3-stato" data-v3-stato role="status"></div><p class="v3-hint" data-v3-hint role="status" hidden>Trascina per girare · pizzica per ingrandire</p>
    <div class="v3-vista" data-v3-vista role="group" aria-label="Come guardare il modello" hidden><button type="button" data-v3="fuori" aria-pressed="true">Fuori</button><button type="button" data-v3="dentro" aria-pressed="false">Dentro</button></div>
    <div class="v3-joys" data-v3-joys hidden><div class="v3-joy" data-joy="m" role="application" aria-label="Joystick per muoverti nella stanza"><i class="v3-knob">${ic("muovi")}</i></div><div class="v3-joy" data-joy="g" role="application" aria-label="Joystick per guardarti intorno"><i class="v3-knob">${ic("guarda")}</i></div></div>
    <div class="v3-rot" data-v3-rot role="application" aria-label="Altezza del punto di vista: trascina su o giu" tabindex="0" hidden>${ic("su")}<i class="v3-rot-t"></i>${ic("giu")}</div>
    <div class="v3-zoom" data-v3-zoom role="application" aria-label="Obiettivo: trascina a sinistra per il grandangolo, a destra per lo zoom" tabindex="0" hidden>${ic("meno")}<i class="v3-zoom-t"></i>${ic("piu")}</div></div>
    <div class="v3-bar" role="toolbar" aria-label="Controlli del modello">
    <button type="button" data-v3="inquadra" disabled>${ic("inquadra")}<span data-v3-inq>Inquadra</span></button>
    <button type="button" data-v3="gira" aria-pressed="false" disabled>${ic("orbita")}<span>Gira</span></button>
    <button type="button" data-v3="giro" aria-pressed="false" disabled hidden>${ic("giro")}<span>Giroscopio</span></button>
    <button type="button" data-v3="luce" aria-pressed="false" disabled>${ic("lampadina")}<span data-v3-luce>Con luce</span></button>
    <button type="button" data-v3="ruota" disabled>${ic("ruota90")}<span>Raddrizza</span></button>
    <button type="button" data-v3="info" disabled>${ic("info")}<span>Info</span></button></div>`;
  return apri(html, el => setup(el, o, titolo));
}
/* Dal form del ricordo: dai file scelti si ricava il file da conservare (GLB, PLY o ZIP) e un'anteprima quadrata del modello visto da fuori.
   Il modello si apre davvero (come nel visore): cosi' i file rotti, senza immagini o troppo pesanti si scoprono subito, prima di salvare.
   L'anteprima si disegna su una pagina WebGL nascosta; se il telefono non riesce, si usa un riquadro grigio con scritto «3D» (il modello resta apribile). */
function riquadro3D(l) {
  const c = document.createElement("canvas"); c.width = c.height = l; const x = c.getContext("2d");
  x.fillStyle = "#e9e6de"; x.fillRect(0, 0, l, l); x.fillStyle = "#17181a"; x.font = `700 ${Math.round(l / 4)}px Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("3D", l / 2, l / 2);
  const d = c.toDataURL("image/jpeg", 0.8); c.width = c.height = 1; return d;
}
/* Una scena SPZ: si toglie il superfluo (macchie invisibili e sfumature di colore secondarie: il file cala di un terzo e si vede uguale); se e' ancora sopra TARGET (12 MB) si dirada, sempre le stesse macchie, e si ingrandiscono un po' le altre. Mai piu' pesante dell'originale. */
async function preparaSpz(dati, nome) {
  await caricaSplat(); const S = window.Splat; let buf = dati.buf, alleggerito = null;
  const d = S.leggi(await S.gunzip(buf));
  if (d.sh > 0 || buf.byteLength > S.TARGET) {
    const r = await S.alleggerisci(d);
    if (r.buf.byteLength < buf.byteLength) { alleggerito = { da: buf.byteLength, a: r.buf.byteLength, macchie: r.n, di: d.n }; buf = r.buf.buffer.slice(r.buf.byteOffset, r.buf.byteOffset + r.buf.byteLength); }
  }
  if (buf.byteLength > MAX_RICORDO) throw new Error("GRANDE_R");
  const host = document.createElement("div"); host.setAttribute("aria-hidden", "true"); host.style.cssText = "position:fixed;left:-9999px;top:0;width:384px;height:384px;pointer-events:none";
  document.body.appendChild(host);
  let v = null, data = null, info = null, vera = true;
  try {
    try { v = S.crea(host, { etichetta: "Anteprima" }); info = await v.caricaSpz(buf); data = v.anteprima(384); } catch (e) { if (e && e.message === "WEBGL") { data = null; } else throw e; }
  } finally { if (v) { try { v.dispose(); } catch {} } host.remove(); }
  if (!data) { data = riquadro3D(384); vera = false; }
  return { tipo: "spz", buf, bytes: buf.byteLength, nome, prev: { data, w: 384, h: 384 }, vera, info, alleggerito };
}
async function prepara(scelta, opz) {
  const lista = Array.from(scelta && scelta.length !== undefined ? scelta : (scelta ? [scelta] : [])).filter(Boolean);
  if (!lista.length) throw new Error("MANCA");
  if (lista.reduce((s, f) => s + (f.size || 0), 0) > MAX_BYTES) throw new Error("GRANDE");
  const principale = lista.find(f => ["glb", "obj", "ply", "spz", "zip"].includes(ext(f.name))) || lista[0];
  const nome = String(principale.name || "").replace(/\.[^.]*$/, "").trim().slice(0, 40) || "Modello 3D";
  const dati = await leggiSelezione(lista); valida(dati);
  if (dati.tipo === "spz") return preparaSpz(dati, nome);
  await caricaMotore();
  let tipo, buf;
  const zips = lista.filter(f => ext(f.name) === "zip"), sciolti = lista.filter(f => ["obj", "mtl", "jpg", "jpeg", "png", "webp"].includes(ext(f.name)));
  if (dati.tipo === "glb" || dati.tipo === "ply") { tipo = dati.tipo; buf = dati.buf; }
  else if (zips.length === 1 && !sciolti.length) { tipo = "zip"; buf = await zips[0].arrayBuffer(); }                  // uno ZIP solo: si conserva com'e'
  else {                                                                                                                // OBJ: tutto quello che e' stato scelto (file sciolti e contenuto degli ZIP) in un solo ZIP, senza perdere niente
    tipo = "zip"; const parti = new Map();
    for (const z of zips) for (const it of window.Visore3D.apriZip(await z.arrayBuffer())) parti.set(it.nome, it.dati);
    for (const f of sciolti) parti.set(String(f.name).split(/[\\/]/).pop(), new Uint8Array(await f.arrayBuffer()));   // i file sciolti valgono piu' di quelli nello ZIP
    buf = window.Visore3D.impacchetta([...parti].map(([nome, d]) => ({ nome, dati: d })));
  }
  const troppo = buf.byteLength > MAX_RICORDO, scelta_p = opz ? opz.punti : undefined, chiesti = scelta_p === true || (scelta_p === undefined && buf.byteLength > SOGLIA_PUNTI);    // senza una scelta: sopra 8 MB si tengono i punti, nel database pesano circa 6 MB
  if (troppo && dati.tipo === "ply") throw new Error("GRANDE_R");
  const host = document.createElement("div"); host.setAttribute("aria-hidden", "true"); host.style.cssText = "position:fixed;left:-9999px;top:0;width:384px;height:384px;pointer-events:none";
  document.body.appendChild(host);
  let v = null, data = null, info = null, vera = true, mesh = false, punti = false;
  try {
    try { v = window.Visore3D.crea(host, { etichetta: "Anteprima" }); } catch (e) { if (e && e.message === "WEBGL") v = null; else throw e; }
    if (v) {
      info = dati.tipo === "obj" ? await v.caricaObj(dati) : dati.tipo === "ply" ? v.caricaPly(dati.buf) : await v.carica(dati.buf);
      mesh = !info.punti && info.triangoli > 0;
      if (mesh && (chiesti || troppo)) {                  // superfici -> punti: richiesto, oppure il file e' troppo pesante per tenerlo com'e'
        const r = window.Punti.nuvola(v.modello()); try { v.dispose(); } catch {}
        v = null; v = window.Visore3D.crea(host, { etichetta: "Anteprima" });
        tipo = "ply"; buf = r.buf; info = v.caricaPly(buf); punti = true;
      }
      if (buf.byteLength > MAX_RICORDO) throw new Error("GRANDE_R");
      data = v.anteprima(384);
    } else if (troppo) throw new Error("GRANDE_R");
  } finally { if (v) { try { v.dispose(); } catch {} } host.remove(); }
  if (!data) { data = riquadro3D(384); vera = false; }
  return { tipo, buf, bytes: buf.byteLength, nome, prev: { data, w: 384, h: 384 }, vera, info, mesh, punti, troppo };
}
/* un modello gia' salvato in un ricordo: { buf, tipo, nome } */
function apriModello(rec, opz) {
  const nome = String(rec.nome || "Modello 3D"), file = { name: nome + "." + rec.tipo, size: rec.buf.byteLength, arrayBuffer: () => Promise.resolve(rec.buf) };
  return apriVisore({ titolo: nome, vista: opz && opz.vista, suChiusura: opz && opz.suChiusura, leggi: () => leggiSelezione([file]) });
}
function apriProva() {
  return apriVisore({ titolo: "Modello d’esempio", leggi: async () => { const r = await fetch("modello-prova.glb"); if (!r.ok) throw new Error("LEGGI"); const b = await r.arrayBuffer(); return { tipo: "glb", buf: b, bytes: b.byteLength }; } });
}
/* uno o piu' file scelti insieme (un FileList, una lista o un file solo) */
function apriFile(scelta, opz) {
  const lista = Array.from(scelta && scelta.length !== undefined ? scelta : (scelta ? [scelta] : [])).filter(Boolean);
  if (!lista.length) return null;
  if (lista.reduce((s, f) => s + (f.size || 0), 0) > MAX_BYTES) { toast(TESTI.GRANDE, true); return null; }
  const principale = lista.find(f => ["glb", "obj", "ply", "spz", "zip"].includes(ext(f.name))) || lista[0];
  const nome = String(principale.name || "").replace(/\.[^.]*$/, "").trim().slice(0, 40) || "Modello 3D";
  return apriVisore({ titolo: nome, vista: opz && opz.vista, leggi: () => leggiSelezione(lista) });
}
/* Il modello dentro una pagina (anteprima che si puo' girare): una stanza si guarda da dentro, un oggetto ci si gira intorno. Sfondo chiaro, come l'anteprima.
   opz: { vivo: () => bool (se la pagina e' ancora aperta), suInizio, suPerso }. Restituisce { v, info, dispose } oppure null se nel frattempo la pagina e' stata chiusa. */
async function incorpora(host, rec, opz) {
  opz = opz || {}; const nome = String(rec.nome || "Modello 3D");
  const file = { name: nome + "." + rec.tipo, size: rec.buf.byteLength, arrayBuffer: () => Promise.resolve(rec.buf) };
  const dati = await leggiSelezione([file]); valida(dati);
  if (dati.tipo === "spz") {
    await caricaSplat(); if (opz.vivo && !opz.vivo()) return null;
    const s = window.Splat.crea(host, { etichetta: nome + ", scena 3D", suInizio: opz.suInizio, suPerso: opz.suPerso }); let inf;
    try { inf = await s.caricaSpz(dati.buf); } catch (e) { try { s.dispose(); } catch {} throw e; }
    if (opz.vivo && !opz.vivo()) { s.dispose(); return null; }
    return { v: s, info: inf, dispose() { try { s.dispose(); } catch {} } };
  }
  await caricaMotore();
  if (opz.vivo && !opz.vivo()) return null;
  const v = window.Visore3D.crea(host, { etichetta: nome + ", modello 3D", sfondo: 0xe9e6de, suInizio: opz.suInizio, suPerso: opz.suPerso });
  let info;
  try { info = dati.tipo === "obj" ? await v.caricaObj(dati) : dati.tipo === "ply" ? v.caricaPly(dati.buf) : await v.carica(dati.buf); }
  catch (e) { try { v.dispose(); } catch {} throw e; }
  if (opz.vivo && !opz.vivo()) { v.dispose(); return null; }
  if (info.scena === "stanza") v.vista("dentro");
  return { v, info, dispose() { try { v.dispose(); } catch {} } };
}
window.Visore3DUI = { apriVisore, apriProva, apriFile, prepara, apriModello, incorpora, testo: e => TESTI[codice(e)], MAX_BYTES, MAX_RICORDO, _s: { caricaMotore, infoModello, leggiSelezione } };
})();
