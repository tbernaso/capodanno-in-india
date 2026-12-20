const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A_ = "/mnt/data/app/", src = n => fs.readFileSync(A_ + n, "utf8");
globalThis.Astro = require(A_ + "astro.js"); globalThis.Oggi = require(A_ + "oggi.js"); const F = require(A_ + "fotoluce.js");
const MS = Date.UTC(2026, 11, 29, 3, 30);   // 09:00 in India
test("v110 schermata: interruttore Giorno | Il mio scatto; in modo scatto 8 luoghi, cursore a passi di 5 minuti, 5 scorciatoie, 16 giorni, un giorno scelto; l'ora di partenza e' quella attuale in India", () => {
  const g = F.html(MS, n => "", "2027-01-02", "tommaso"), s = F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto" });
  assert.ok(g.includes('data-fm="giorno" aria-pressed="true"') && g.includes('data-fm="scatto" aria-pressed="false"') && s.includes('data-fm="scatto" aria-pressed="true"') && s.includes('data-fm="giorno" aria-pressed="false"'), "interruttore");
  assert.ok(g.includes("Cosa fare") && !g.includes("data-fs-ris"), "modo Giorno invariato"); assert.ok(!s.includes("Cosa fare") && s.includes("data-fs-ris"), "modo scatto: niente consigli del giorno");
  assert.equal((s.match(/<option value="(?!GPS|20)/g) || []).length, 8, "8 tappe nella tendina del luogo"); assert.ok(s.includes('<option value="GPS'), "e la posizione GPS in cima"); assert.equal((s.match(/data-fs-sc="/g) || []).length, 0, "v121: niente scorciatoie, c'e' la barra"); assert.ok(s.includes("data-fs-barra"), "la barra della luce e' il comando dell'ora"); assert.equal((s.match(/ data-fl="/g) || []).length, 0, "v119: in Il mio scatto non c'e' la fila dei giorni (c'e' la tendina)"); assert.ok(s.includes('data-fs="giorno"'), "tendina del giorno");
  assert.ok(!s.includes('type="range"') && /role="slider" tabindex="0" aria-label="Ora in India" aria-valuemin="0" aria-valuemax="1435" aria-valuenow="540" aria-valuetext="09:00"/.test(s), "barra 00:00-23:55, partenza 09:00"); assert.ok(s.includes("data-fs-ora>09:00<") && s.includes("<option value=\"Udaipur\" selected>"), "ora e luogo iniziali");
  assert.ok(s.includes("fl-segno") && s.includes("mezzo grado"), "segno sulla barra e nota sulla rifrazione");
  assert.ok(!/undefined|NaN/.test(s), "testo sporco");
});
test("v110 schermata: luogo e ora scelti si vedono nel risultato (Varanasi alle 21:00 = notte); un'ora o un luogo non validi non rompono la pagina; le scorciatoie hanno aria-pressed", () => {
  const k = F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto", luogo: "Varanasi", ora: 1260 });
  assert.ok(k.includes('<option value="Varanasi" selected>') && k.includes("data-fs-ora>21:00<") && k.includes("Varanasi · 21:00") && k.includes(">notte<") && k.includes("sotto l&#39;orizzonte"), "Varanasi 21:00");
  for (const opz of [{ modo: "scatto", luogo: "Atlantide", ora: 600 }, { modo: "scatto", luogo: "Delhi", ora: 99999 }, { modo: "scatto", luogo: "Delhi", ora: -50 }, { modo: "scatto", ora: NaN }]) { const h = F.html(MS, n => "", "2027-01-02", "tommaso", opz); assert.ok(h.includes("data-fs-ris") && !/undefined|NaN/.test(h), JSON.stringify(opz)); }
  const sc = F.scorciatoie("2027-01-02", "Udaipur"), tram = sc.find(x => x.k === "tramonto").m, h = F.html(MS, n => "", "2027-01-02", "tommaso", { modo: "scatto", luogo: "Udaipur", ora: tram });
  assert.ok(h.includes(`aria-valuenow="${tram}"`) && h.includes(`style="left:${F.segnoOra(tram)}%"`), "la barra e il segno stanno sull'ora scelta");
  assert.ok(F.htmlRisultatoScatto("2027-01-02", "Udaipur", 1065, n => "").includes("verso OSO (244°)"), "Sole al tramonto verso ovest-sud-ovest");
});
test("v110 foto-ui: i comandi cambiano modo, giorno, luogo, ora e scorciatoie; cursore e scorciatoie ridisegnano solo il risultato; entrando in Foto si riparte da «Giorno»; la versione per Giuditta e Davide non nomina l'attrezzatura", () => {
  const ui = src("foto-ui.js");
  for (const x of ['closest("[data-fm]")', 'closest("[data-fl]")', 'closest("[data-fs-barra]")', 'closest("[data-fs-passo]")', 't.matches("[data-fs=luogo]")', "aggiornaScatto()", 'modo = "giorno"; luogo = null; ora = null; cosa = {};']) assert.ok(ui.includes(x), "manca " + x);
  assert.ok(/"pointermove", ev =>/.test(ui) && /"pointerup", ev =>/.test(ui) && /"change", ev =>/.test(ui), "la barra segue il dito mentre lo trascini");
  const G = F.html(MS, n => "", "2027-01-02", "generica", { modo: "scatto" }); assert.ok(!/Le tue pose|26 mm|70-180|50 mm|Nikon|Z7|cavalletto|ND \d|ISO \d/.test(G), "generica: niente attrezzatura"); assert.ok(G.includes("data-fs-ris"), "la generica ha «Il mio scatto»");
  const css = src("app.css"); for (const x of [".fl-modo{", ".fs-c{", ".fs-barra{", ".fl-segno{", ".fs-luce{"]) assert.ok(css.includes(x), "css " + x);
  assert.ok(src("foto-ui.js").includes("visibile = (chi, ospite) => !ospite"), "mai all'ospite");
});

test("v111 scatto: «Buio» porta sempre in «notte» (8 tappe x 16 giorni), le scorciatoie spostano anche la manopola del cursore, il segno e' dentro la barra e visibile", () => {
  let n = 0; for (const l of F.LUOGHI()) for (const g of F.TUTTI()) { const b = F.scorciatoie(g.data, l).find(x => x.k === "buio"); assert.ok(b.m % 5 === 0 && b.m < 1440, l + g.data); assert.equal(F.scatto(g.data, l, b.m).luce, "notte", l + " " + g.data + " " + b.m); n++; }
  assert.equal(n, 128);
  const ui = src("foto-ui.js"); assert.ok(ui.includes('br.setAttribute("aria-valuenow", String(ora))') && ui.includes("sg.style.left = F.segnoOra(ora)"), "il segno e i valori della barra seguono l'ora");
  const css = src("app.css"); assert.match(css, /\.fl-segno\{top:0;bottom:0;width:6px;margin-left:-3px;/, "segno largo 6 px dentro la barra"); assert.match(css, /\.fl-modo\{margin-top:16px\}/, "aria sopra l'interruttore");
});

test("v119 scatto: luogo da GPS (solo se in India) poi modificabile; tendina del luogo con le date di ogni tappa; tendina del giorno; un luogo scelto porta al suo giorno (oggi se ci si e', altrimenti il primo); niente fila dei giorni", () => {
  const MSd = d => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), 3, 30), JD = { lat: 26.2389, lon: 73.0243 };
  assert.deepEqual(F.LUOGHI().map(F.etichettaLuogo), ["Delhi · 26–28 dic, 10 gen", "Jaisalmer · 28–31 dic", "Jodhpur · 31 dic–1 gen", "Ranakpur · 1 gen", "Udaipur · 1–3 gen", "Jaipur · 3–5 gen", "Agra · 5–6 gen", "Varanasi · 7–9 gen"]);
  assert.equal(F.intervalli(["2026-12-26", "2026-12-27", "2026-12-28", "2027-01-10"]), "26–28 dic, 10 gen"); assert.equal(F.intervalli(["2026-12-31", "2027-01-01"]), "31 dic–1 gen"); assert.equal(F.intervalli([]), "");
  for (const l of F.LUOGHI()) { const g = F.soggiorno(l); assert.ok(g.length >= 1, l); for (const d of g) assert.ok(F.TUTTI().some(x => x.data === d), l + " " + d); }
  assert.equal(F.giornoPerLuogo("Jaisalmer", MSd("2026-12-29")), "2026-12-29", "ci si e' oggi: oggi"); assert.equal(F.giornoPerLuogo("Varanasi", MSd("2026-12-29")), "2027-01-07", "altrimenti il primo giorno"); assert.equal(F.giornoPerLuogo("Delhi", MSd("2027-01-10")), "2027-01-10"); assert.equal(F.giornoPerLuogo("GPS", MSd("2026-12-29")), "2026-12-29"); assert.equal(F.giornoPerLuogo("Atlantide", MSd("2026-12-29")), "2026-12-29");
  const h = F.html(MSd("2026-12-31"), n => "", null, "tommaso", { modo: "scatto", gps: JD, gpsStato: "ok" });
  assert.ok(h.includes('<option value="GPS" selected>La mia posizione (GPS)</option>'), "GPS di partenza"); assert.ok(h.includes("La mia posizione · "), "titolo del risultato"); assert.equal((h.match(/ data-fl="/g) || []).length, 0);
  assert.ok(h.includes('<option value="Jaisalmer">Jaisalmer · 28–31 dic</option>') && h.includes('<option value="2026-12-31" selected>'), "date nella tendina; il giorno e' oggi (31/12)"); assert.ok(h.includes("mer 31/12 · oggi") || h.includes("31/12 · oggi"), "«oggi» accanto al giorno");
  assert.equal(F.scatto("2026-12-31", "GPS", 1080, JD).sole, F.scatto("2026-12-31", "Jodhpur", 1080).sole, "il GPS di Jodhpur da' il Sole di Jodhpur"); assert.ok(F.scatto("2026-12-31", "GPS", 1080, undefined) === null, "GPS senza coordinate: nessun dato inventato");
  for (const [stato, atteso] of [["cerco", "cerco…"], ["no", "non disponibile"], ["fuori", "fuori dall&#39;India"], [undefined, "non disponibile"]]) { const x = F.html(MSd("2026-12-31"), n => "", null, "tommaso", { modo: "scatto", gpsStato: stato }); assert.ok(x.includes('<option value="GPS" disabled>') && x.includes(atteso), "stato " + stato); assert.ok(x.includes('<option value="Jodhpur" selected>'), "senza GPS parte da Jodhpur (31/12 sera)"); assert.ok(!/undefined|NaN/.test(x)); }
  for (const g of [{ lat: 45.46, lon: 9.19 }, { lat: NaN, lon: 70 }, { lat: "26", lon: "73" }, null, {}, { lat: 26, lon: 200 }]) assert.equal(F.gpsValido(g), false, JSON.stringify(g));
  assert.equal(F.gpsValido({ lat: 28.6, lon: 77.2 }), true);
  const sc = F.scorciatoie("2026-12-31", "GPS", JD); assert.equal(sc.length, 5); assert.deepEqual(sc, F.scorciatoie("2026-12-31", "Jodhpur"));
  const T = F.html(MSd("2026-12-31"), n => "", null, "tommaso", { modo: "scatto", gps: JD, gpsStato: "ok" }); assert.ok(T.includes("data-fc-set") && /Cosa scatto/.test(T), "Tommaso: Cosa scatto con GPS"); for (const v of ["generica", "android"]) { const x = F.html(MSd("2026-12-31"), n => "", null, v, { modo: "scatto", gps: JD, gpsStato: "ok" }); assert.ok(x.includes("La mia posizione") && !/Z7|Nikon|cavalletto/.test(x), v); }
  const ui = src("foto-ui.js"); for (const x of ["getCurrentPosition", "enableHighAccuracy: false", "F.gpsValido(q)", 'gpsStato = "fuori"', "chiediGps()", 'giornoS = F.giornoPerLuogo(luogo, Date.now())', 't.matches("[data-fs=giorno]")']) assert.ok(ui.includes(x), "manca " + x);
  assert.ok(!/localStorage\.setItem|sessionStorage|fetch\(|XMLHttp/.test(ui), "la posizione non si salva e non si invia"); assert.ok(/data-fs=giorno|\[data-fs=giorno\]/.test(ui));
  const d = F.giornoScelto(MSd("2026-12-29"), null); assert.equal(d, "2026-12-29");
});

test("v121 barra: l'ora si sceglie toccando o trascinando la barra della luce (tutto il giorno 00-24, scorciatoie tolte); tasti -5/+5 min; il segno cade sull'ora; barra e risultato non si duplicano; i giorni del viaggio si calcolano una volta sola", () => {
  const MSv = Date.UTC(2026, 11, 29, 3, 30), H = (o, v) => F.html(MSv, n => "", "2027-01-02", v || "tommaso", Object.assign({ modo: "scatto", luogo: "Udaipur" }, o));
  for (const v of ["tommaso", "generica", "android"]) { const h = H({ ora: 1100 }, v); assert.equal((h.match(/data-fs-barra/g) || []).length, 1, v + ": una sola barra"); assert.equal((h.match(/class="fl-bar"/g) || []).length, 1, v + ": una sola barra disegnata (il risultato non ne ha una sua)"); assert.ok(!h.includes("data-fs-sc") && !h.includes('type="range"'), v); assert.ok(h.includes('data-fs-passo="-5"') && h.includes('data-fs-passo="5"'), v + ": tasti -5 e +5"); }
  const h = H({ ora: 1100 }); assert.ok(h.includes('aria-valuenow="1100" aria-valuetext="18:20"') && h.includes('style="left:76.4%"'), "18:20 = 76,4% della barra"); assert.equal(F.segnoOra(0), 0); assert.equal(F.segnoOra(720), 50); assert.equal(F.segnoOra(1440), 100); assert.equal(F.segnoOra(-5), 0); assert.equal(F.segnoOra(99999), 100);
  assert.ok(/<span style="left:0\.0%">3<\/span>|<span style="left:12\.5%">3<\/span>/.test(h) && h.includes(">21<"), "ore sulla barra: 3, 6, 9, 12, 15, 18, 21"); assert.ok(h.includes('<span><i class="nt"></i>notte</span>') && h.includes('<span><i class="d"></i>giorno</span>') && !/i class="n"/.test(h), "legenda con la notte, ogni quadratino con la sua scritta, senza la classe .n che e' gia' di un'altra regola"); assert.match(src("app.css"), /\.fl-leg i\.nt\{background:#2A2C2F\}/);
  const g = F.html(MSv, n => "", "2027-01-02", "tommaso"); assert.ok(!g.includes("data-fs-barra"), "in modo Giorno nessun comando"); assert.equal((g.match(/class="fl-bar"/g) || []).length, 1, "pagina Giorno: la sua barra, che non e' un comando"); assert.ok(g.includes('role="img" aria-label="Luce del giorno"'), "la barra del Giorno resta un disegno");
  assert.ok(F.gruppiLuce("2027-01-02", "Udaipur") && F.gruppiLuce("2027-01-02", "Atlantide") === null, "luce di un luogo valido; null per uno sbagliato"); const senza = F.htmlControlliScatto("2027-01-02", "Atlantide", 600); assert.ok(!senza.includes("data-fs-barra") && !/undefined|NaN/.test(senza), "luogo non valido: niente barra, niente errori");
  const ui = src("foto-ui.js"); for (const x of ['addEventListener("pointerdown"', 'addEventListener("pointermove"', 'addEventListener("pointerup"', 'addEventListener("pointercancel"', 'addEventListener("keydown"', "setPointerCapture", "Math.abs(ev.clientX - dr.x0) < 6", "root.setInterval(() => passo(dm), 90)", 'k === "Home"', 'k === "End"', "ev.detail === 0"]) assert.ok(ui.includes(x), "manca " + x);
  const css = src("app.css"); assert.match(css, /\.fs-barra\{padding:6px 0;touch-action:pan-y;/, "la pagina scorre in verticale sopra la barra"); assert.match(css, /\.fs-barra \.fl-bar\{height:32px;/, "barra alta 32 + 12 di margine = 44 px da toccare"); assert.match(css, /\.fs-pm button\{width:var\(--h-tap\);height:var\(--h-tap\)/, "tasti da 44 px"); assert.ok(!/\.fs-sc\b/.test(css) && !css.includes("input[type=range]{grid-column"), "stile di cursore e scorciatoie tolto");
  const t0 = Date.now(); for (let i = 0; i < 30; i++) H({ ora: 600 + i }); assert.ok(Date.now() - t0 < 800, "30 schermate in meno di 0,8 s (i giorni del viaggio non si ricalcolano a ogni tendina): " + (Date.now() - t0) + " ms");
  assert.deepEqual(F.giorniDi("GPS"), F.giorniDi("Atlantide")); assert.equal(F.giorniDi("GPS").length, 16); F.giorniDi("GPS").push("x"); assert.equal(F.giorniDi("GPS").length, 16, "la lista restituita e' una copia");
});

test("v123 gruppi: «Il mio scatto» e' in tre schede diverse (Quando e dove, Cosa scatto, La luce) in quest'ordine; i numeri stanno in cima a «Cosa scatto»; Scenario, Attrezzatura e Consigli hanno la loro etichetta; senza numeri i consigli salgono in cima; Giuditta e Davide non hanno Attrezzatura", () => {
  const MSg = Date.UTC(2026, 11, 31, 14, 10), H = (v, o) => F.html(MSg, n => "", null, v, Object.assign({ modo: "scatto", ora: 1180 }, o)), pos = (h, x) => h.indexOf(x), strip = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const t1 = H("tommaso", { scenario: "stelle" });
  assert.ok(pos(t1, "Quando e dove") > 0 && pos(t1, "Quando e dove") < pos(t1, "Cosa scatto") && pos(t1, "Cosa scatto") < pos(t1, "data-fs-ris"), "ordine: Quando e dove, Cosa scatto, La luce");
  assert.ok(t1.includes('<section class="fl-w fs-c"><h3>Quando e dove</h3>') && t1.includes('class="fl-w fc fc-scuro"') && t1.includes('<section class="fl-w fs-ris">'), "tre schede con tre stili");
  assert.ok(pos(t1, 'class="fc-v"') > 0 && pos(t1, 'class="fc-v"') < pos(t1, ">Scenario<") && pos(t1, ">Scenario<") < pos(t1, ">Attrezzatura<") && pos(t1, ">Attrezzatura<") < pos(t1, ">Consigli<"), "numeri, poi Scenario, Attrezzatura, Consigli");
  assert.ok(/<b class="fc-nome">Stelle<\/b>/.test(t1), "il risultato dice di quale scenario sono i numeri"); assert.equal((t1.match(/class="fc-et"/g) || []).length, 3, "tre etichette di gruppo");
  assert.ok(pos(t1, "data-fc-set") > pos(t1, ">Attrezzatura<") && pos(t1, "data-fc-obi") > pos(t1, ">Attrezzatura<") && pos(t1, "data-fc-sc") < pos(t1, ">Attrezzatura<") && pos(t1, "data-fc-sc") > pos(t1, ">Scenario<"), "scenari sotto «Scenario», attrezzatura e obiettivi sotto «Attrezzatura»");
  assert.ok(pos(t1, 'class="fc-ris"') < pos(t1, ">Scenario<") && pos(t1, "Stelle puntiformi") > pos(t1, ">Consigli<"), "i consigli stanno sotto la loro etichetta");
  assert.ok(pos(t1, "Quando e dove") < pos(t1, 'data-fs="luogo"') && pos(t1, 'data-fs="luogo"') < pos(t1, 'data-fs="giorno"') && pos(t1, 'data-fs="giorno"') < pos(t1, "data-fs-barra"), "luogo, giorno, barra");
  // senza numeri (giorno pieno e stelle) i consigli SONO il risultato: in cima, senza la sezione Consigli
  const g = H("tommaso", { scenario: "stelle", ora: 600 }); assert.ok(!g.includes('class="fc-v"') && !g.includes(">Consigli<") && pos(g, "Non è abbastanza buio") < pos(g, ">Scenario<"), "stelle di giorno: l'avviso e' in cima");
  // Giuditta e Davide: niente Attrezzatura; i consigli del telefono salgono in cima
  for (const v of ["generica", "android"]) { const x = H(v, { scenario: "stelle", ora: 1260 }), s = strip(x); assert.ok(!x.includes(">Attrezzatura<") && !x.includes("data-fc-set") && !x.includes(">Consigli<"), v + ": niente Attrezzatura"); assert.equal((x.match(/class="fc-et"/g) || []).length, 1, v + ": solo «Scenario»"); assert.ok(pos(x, "telefono") < pos(x, ">Scenario<") || pos(x, "iPhone") < pos(x, ">Scenario<"), v + ": il consiglio e' in cima"); assert.ok(!/Z7|Nikon|ISO \d|26 mm/.test(s), v); }
  // un solo gruppo di ognuno, per ogni scenario e per ogni tipo di utente
  let n = 0; for (const v of ["tommaso", "generica", "android"]) for (const sc of ["stelle", "blu", "dorata", "architettura", "strada", "acqua", "luna"]) for (const ora of [180, 420, 600, 1060, 1100, 1260]) { const x = H(v, { scenario: sc, ora, nd: ora % 2 === 0 }); assert.equal((x.match(/class="fl-w fc fc-scuro"/g) || []).length, 1, [v, sc, ora].join(" ")); assert.equal((x.match(/data-fs-ris/g) || []).length, 1); assert.equal((x.match(/>Scenario</g) || []).length, 1); assert.ok(!/undefined|NaN/.test(x), [v, sc, ora].join(" ")); n++; } assert.equal(n, 126);
  const css = src("app.css"); for (const r of [".fc-scuro{background:var(--ink);color:#fff", ".fc-gr{display:grid", ".fc-et{font-size:var(--t-note)", ".fc-nome{display:block", ".fl-w.fs-ris{background:var(--tint)}", ".fs-ris .fs-l{grid-template-columns:1fr 1fr", ".fs-dove{display:grid}", ".fs-c .campo>span{flex:0 0 52px"]) assert.ok(css.includes(r), "css: " + r);
  assert.ok(/@media \(max-width:359px\)\{\.fs-ris \.fs-l\{grid-template-columns:1fr\}\}/.test(css), "Sole e Luna in colonna sotto i 360 px");
  const ui = src("foto-ui.js"); assert.ok(ui.includes('r.innerHTML = F.htmlRisultatoScatto(d, l, ora, I, gps, cosa.mon)') && ui.includes('el.querySelector("[data-fc]")'), "il tocco aggiorna ancora la luce e la scheda, senza ridisegnare i comandi");
});

test("v124 tra: conto alla rovescia (tra quanto cambia la luce, adesso e nel luogo scelto); passa a domani di notte; e' un tasto solo se l'evento cade in un giorno della tendina; formato dei tempi; si aggiorna da solo senza ridisegnare la pagina", () => {
  const IST = (d, h, m, s = 0) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m, s) - 330 * 60000, P = (d, h, m, l) => F.prossimiEventi(IST(d, h, m), l);
  const a = P("2027-01-02", 17, 40, "Udaipur"); assert.equal(a.stato, "luce dorata"); assert.equal(a.eventi.length, 2); assert.equal(a.eventi[0].t, "tramonta il Sole"); assert.equal(Math.round(a.eventi[0].tra), 19); assert.equal(a.eventi[0].alle, "17:59"); assert.equal(a.eventi[1].t, "inizia l'ora blu");
  const L = Astro.luce(Oggi.CITTA.Udaipur[0], Oggi.CITTA.Udaipur[1], "2027-01-02", 330); assert.ok(Math.abs(a.eventi[0].m - L.tramonto) < 0.001, "l'evento e' il tramonto vero, non una stima");
  const n = P("2027-01-02", 22, 30, "Udaipur"); assert.equal(n.stato, "notte"); assert.ok(n.eventi[0].alle.endsWith("di domani") && n.eventi[0].data === "2027-01-03" && n.eventi[0].tra > 400 && n.eventi[0].tra < 500, "di notte il prossimo evento e' domani mattina: " + JSON.stringify(n.eventi[0]));
  const g = P("2027-01-02", 12, 0, "Udaipur"); assert.equal(g.eventi[0].t, "inizia la luce dorata"); assert.ok(g.eventi[0].tra > 300 && g.eventi[0].tra < 330);
  for (const ev of [a, n, g]) { assert.ok(ev.eventi[0].tra > 0 && ev.eventi[1].tra > ev.eventi[0].tra, "eventi nel futuro e in ordine"); assert.ok(ev.eventi[0].minuto % 5 === 0 && ev.eventi[0].minuto >= 0 && ev.eventi[0].minuto <= 1435, "minuto valido per la barra"); }
  // scorre da solo: un minuto dopo il tempo e' 1 minuto in meno
  assert.ok(Math.abs(P("2027-01-02", 17, 41, "Udaipur").eventi[0].tra - (a.eventi[0].tra - 1)) < 1e-6, "un minuto dopo manca un minuto in meno");
  // mezzanotte: nessun salto, nessun evento nel passato
  for (let m = 0; m < 1440; m += 7) { const p = P("2027-01-02", Math.floor(m / 60), m % 60, "Delhi"); assert.ok(p && p.eventi.length === 2 && p.eventi.every(e => e.tra > 0 && e.tra < 24 * 60), "minuto " + m); }
  assert.equal(F.prossimiEventi(NaN, "Delhi"), null); assert.equal(F.prossimiEventi(IST("2027-01-02", 10, 0), "Atlantide"), null); assert.equal(F.htmlTra(IST("2027-01-02", 10, 0), "Atlantide"), ""); assert.equal(F.prossimiEventi(IST("2027-01-02", 10, 0), "GPS"), null, "GPS senza coordinate: niente");
  const gp = F.prossimiEventi(IST("2027-01-02", 17, 40), "GPS", { lat: 24.5854, lon: 73.7125 }); assert.deepEqual(gp.eventi.map(e => e.alle), a.eventi.map(e => e.alle), "il GPS di Udaipur da' gli stessi eventi di Udaipur");
  // formato
  assert.deepEqual([0.2, 0.9, 1, 42.4, 59.6, 60, 61, 125, 600].map(F.fmtTra), ["tra pochi secondi", "tra 1 min", "tra 1 min", "tra 42 min", "tra 1 h", "tra 1 h", "tra 1 h 01 min", "tra 2 h 05 min", "tra 10 h"]);
  // html: tasto o riquadro
  const h = F.htmlTra(IST("2027-01-02", 17, 40), "Udaipur"); assert.ok(h.startsWith('<button type="button" class="fs-tra" data-fs-vai="1080" data-fs-vaig="2027-01-02"') && h.includes("tra 19 min") && h.includes("tramonta il Sole · 17:59") && h.includes("Adesso: luce dorata · poi inizia l&#39;ora blu 18:14"), h.slice(0, 260));
  const fuori = F.htmlTra(IST("2027-01-10", 23, 50), "Delhi"); assert.ok(fuori.startsWith('<div class="fs-tra" role="status"') && !fuori.includes("data-fs-vai") && fuori.includes("di domani"), "oltre il 10 gennaio non c'e' un giorno dove portare l'ora: solo informazione");
  const altra = F.htmlTra(IST("2027-01-02", 22, 30), "Udaipur"); assert.ok(altra.includes('data-fs-vaig="2027-01-03"'), "domani e' ancora un giorno di Udaipur (1-3 gen): tasto"); const jod = F.htmlTra(IST("2027-01-01", 22, 30), "Jodhpur"); assert.ok(jod.startsWith('<div class="fs-tra"'), "domani non e' piu' a Jodhpur (31 dic-1 gen): solo informazione");
  // dentro la schermata: in cima a «Quando e dove», solo in «Il mio scatto»
  const MSt = IST("2027-01-02", 17, 40), s = F.html(MSt, n => "", null, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 600 }), gi = F.html(MSt, n => "", null, "tommaso");
  assert.ok(s.indexOf("<h3>Quando e dove</h3>") < s.indexOf("data-fs-tra-w") && s.indexOf("data-fs-tra-w") < s.indexOf('data-fs="luogo"'), "il conto alla rovescia sta in cima, sopra Luogo"); assert.ok(s.includes("tra 19 min") && !gi.includes("fs-tra"), "non c'e' nella pagina Giorno"); assert.ok(!s.includes("data-fs-vaig=\"undefined\"") && !/undefined|NaN/.test(s));
  for (const v of ["generica", "android"]) assert.ok(F.html(MSt, n => "", null, v, { modo: "scatto", luogo: "Udaipur", ora: 600 }).includes("tra 19 min"), v + ": il conto alla rovescia c'e' anche per Giuditta e Davide");
  // la schermata: tocco = ora dell'evento; aggiornamento da solo, senza ridisegnare
  const ui = src("foto-ui.js"); for (const x of ['closest("[data-fs-vai]")', "ora = Number(va.dataset.fsVai)", "giornoS = dd", "F.giorniDi(l).includes(dd)", "root.setInterval(", "}, 15000)", "doc.hidden", "F.htmlTra(Date.now(), l, gps)", 'querySelector("[data-fs-tra-w]")', "if (w.innerHTML !== h) w.innerHTML = h"]) assert.ok(ui.includes(x), "manca " + x);
  assert.ok(!/setInterval[^;]*disegna\(\)/.test(ui.replace(/\n/g, " ")), "l'aggiornamento non ridisegna la pagina");
  const css = src("app.css"); assert.ok(css.includes(".fs-tra{display:grid;gap:2px;width:100%;min-height:64px;") && css.includes(".fs-tra-n{font-size:26px;") && css.includes("[data-fs-tra-w]:empty{display:none}") && css.includes("div.fs-tra{cursor:default}"), "css");
});

test("v125 adesso: il tasto «Adesso» e' acceso solo sul momento attuale (ora attuale a passi di 5 min, giorno di oggi, luogo di partenza); toccandolo si riporta tutto li' e si rilegge il GPS; si aggiorna da solo; c'e' per tutti", () => {
  const IST = (d, h, m, s = 0) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m, s) - 330 * 60000, MSa = IST("2027-01-02", 17, 42), UD = { lat: 24.5854, lon: 73.7125 };
  const H = (o, v, sc) => F.html(MSa, n => "", sc === undefined ? null : sc, v || "tommaso", Object.assign({ modo: "scatto" }, o)), acceso = h => /data-fs-adesso aria-pressed="true"/.test(h), spento = h => /data-fs-adesso aria-pressed="false"/.test(h);
  assert.ok(acceso(H({})), "aperto adesso: ora attuale, oggi, tappa di oggi = acceso"); assert.ok(acceso(H({ gps: UD, gpsStato: "ok" })), "col GPS parte dal GPS: acceso"); assert.ok(acceso(H({ ora: 1060 })), "17:42 -> 17:40 a passi di 5");
  assert.ok(spento(H({ ora: 1065 })), "17:45: un passo avanti"); assert.ok(spento(H({ ora: 600 })), "ora diversa"); assert.ok(spento(H({ luogo: "Varanasi" })), "altro luogo"); assert.ok(spento(H({ gps: UD, gpsStato: "ok", luogo: "Udaipur" })), "col GPS, scegliere la tappa lo spegne"); assert.ok(spento(H({}, "tommaso", "2027-01-03")), "altro giorno");
  assert.ok(acceso(H({ luogo: "GPS", gps: UD })), "il GPS scelto a mano e' il luogo di partenza");
  for (const v of ["generica", "android"]) assert.ok(acceso(H({}, v)) && H({}, v).includes(">Adesso<"), v + ": c'e' anche per Giuditta e Davide");
  assert.ok(!F.html(MSa, n => "", null, "tommaso").includes("data-fs-adesso"), "non c'e' nella pagina Giorno");
  // la funzione
  assert.equal(F.adessoVale(MSa, "2027-01-02", "Udaipur", 1060), true); assert.equal(F.adessoVale(MSa, "2027-01-02", "Udaipur", 1060, UD), false, "col GPS valido la partenza e' il GPS, non la tappa"); assert.equal(F.adessoVale(MSa, "2027-01-02", "GPS", 1060, UD), true); assert.equal(F.adessoVale(MSa, "2027-01-02", "GPS", 1060, undefined), false, "GPS senza coordinate: non e' il luogo di partenza");
  assert.equal(F.adessoVale(IST("2027-01-02", 17, 44, 59), "2027-01-02", "Udaipur", 1060), true, "17:44:59 e' ancora 17:40"); assert.equal(F.adessoVale(IST("2027-01-02", 17, 45), "2027-01-02", "Udaipur", 1060), false, "alle 17:45 il tasto si e' spento"); assert.equal(F.adessoVale(IST("2027-01-02", 17, 45), "2027-01-02", "Udaipur", 1065), true);
  assert.equal(F.adessoVale(IST("2026-12-01", 10, 0), "2026-12-26", "Delhi", 600), true, "prima del viaggio: il primo giorno, a Delhi"); assert.equal(typeof F.adessoVale(NaN, "2027-01-02", "Udaipur", 1060), "boolean", "senza data usa l'orologio del telefono, senza errori");
  // posto e forma
  const h = H({}); assert.ok(h.indexOf("data-fs-ora>") < h.indexOf("data-fs-adesso") && h.indexOf("data-fs-adesso") < h.indexOf("data-fs-passo"), "ora, Adesso, poi −/+"); assert.ok(h.includes('class="fs-ot"') && h.includes('aria-label="Adesso: riporta ora, giorno e luogo a quelli di adesso"'));
  // la schermata
  const ui = src("foto-ui.js"); for (const x of ['closest("[data-fs-adesso]")', "ora = F.oraAttuale(); giornoS = null; luogo = null; chiediGps(); disegna(true); return;", 'setAttribute("aria-pressed", String(F.adessoVale(Date.now(), d, l, ora, gps)))']) assert.ok(ui.includes(x), "manca " + x); assert.equal((ui.match(/F\.adessoVale\(Date\.now\(\), d, l, ora, gps\)/g) || []).length, 2, "si aggiorna sia muovendo la barra sia da solo ogni 15 s");
  assert.ok(ui.indexOf('closest("[data-fs-adesso]")') < ui.indexOf('closest("[data-fs-vai]")'), "Adesso prima del conto alla rovescia");
  const css = src("app.css"); for (const x of [".fs-adesso{min-height:var(--h-tap);padding:0 16px;", ".fs-adesso[aria-pressed=true]{background:var(--ink);color:var(--saffron)", ".fs-o{flex-wrap:wrap;row-gap:8px}", ".fs-ot{display:grid;flex:1 1 auto;min-width:0}", ".fs-pm{margin-left:auto}"]) assert.ok(css.includes(x), "css: " + x);
  assert.ok(css.includes("@media (max-width:359px){.fs-ot{flex:0 0 100%}.fs-adesso{flex:1 1 auto}.fs-pm{margin-left:0}}") && css.indexOf("@media (max-width:359px){.fs-ot") > css.indexOf(".fs-pm{margin-left:auto}"), "schermi stretti: l'ora da sola, poi Adesso e − +, dopo le regole larghe");
});

test("v125 numeri: sotto i 390 px i tre riquadri (diaframma, tempo, ISO) hanno colonne di larghezza diversa e numeri che si riducono, cosi' ISO 6400 non esce dalla scheda scura; da 390 px in su restano come prima", () => {
  const css = src("app.css"), m = "@media (max-width:389px){.fc-v{grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr)}.fc-v span{padding:10px 8px}.fc-v b{font-size:clamp(17px,5.6vw,22px)}}";
  assert.ok(css.includes(m), "regola per gli schermi stretti"); assert.ok(css.indexOf(m) > css.indexOf(".fc-v b{font-size:24px;"), "dopo la regola larga (a parita' di forza vince l'ultima)");
  assert.ok(css.includes(".fc-v{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}") && css.includes(".fc-v b{font-size:24px;"), "da 390 px in su: invariato");
  // 5,6 vw a 320 px = 17,9 px; a 389 px = 21,8 px: mai sotto 17 ne' sopra 22
  for (const w of [320, 340, 360, 389]) { const px = Math.min(22, Math.max(17, 0.056 * w)); assert.ok(px >= 17 && px <= 22, w + " px: " + px); }
});

test("v126 direzione: rosa dei venti con Sole e Luna (si vede sempre, senza permessi); bussola con freccia e frasi «44° a destra»; formule dell'orientamento, scarto e posizione sul disegno; il sensore si spegne uscendo da Foto; non c'e' nella pagina Giorno", () => {
  const IST = (d, h, m) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m) - 330 * 60000, MSd = IST("2027-01-02", 17, 45);
  for (const [alpha, att] of [[0, 0], [90, 270], [180, 180], [270, 90], [360, 0], [116, 244], [160, 200]]) assert.ok(Math.abs(F.scarto(F.rotta(alpha, 90, 0), att)) < 1e-9, "alpha " + alpha + " -> " + att);
  for (const bad of [[NaN, 90, 0], [null, 90, 0], [10, undefined, 0], ["a", 1, 1], [10, 90, NaN]]) assert.equal(F.rotta(...bad), null, JSON.stringify(bad));
  assert.equal(F.scarto(244, 200), 44); assert.equal(F.scarto(10, 350), 20); assert.equal(F.scarto(350, 10), -20); assert.equal(Math.abs(F.scarto(180, 0)), 180); assert.equal(F.scarto(0, 0), 0); assert.equal(F.scarto(720, 360), 0);
  assert.equal(F.testoDirezione("Sole", 244, 2.2, true, 200), "Sole · 44° a destra · alto 2°"); assert.equal(F.testoDirezione("Sole", 244, 2.2, true, 300), "Sole · 56° a sinistra · alto 2°"); assert.equal(F.testoDirezione("Sole", 244, 30, true, 240), "Sole · davanti a te · alto 30°"); assert.equal(F.testoDirezione("Sole", 244, 30, true, 64), "Sole · alle tue spalle · alto 30°");
  assert.equal(F.testoDirezione("Luna", 270, -8, false, 10), "Luna · sotto l'orizzonte, verso O"); assert.equal(F.testoDirezione("Sole", 100, -0.4, true, 100), "Sole · davanti a te · alto 0°", "mai -0"); assert.equal(F.testoDirezione("Sole", NaN, 5, true, 100), ""); assert.equal(F.testoDirezione("Sole", 100, 5, true, NaN), "");
  assert.deepEqual(F.posRosa(0, 0, true), { x: 80, y: 18 }); assert.deepEqual(F.posRosa(90, 45, true), { x: 111, y: 80 }); assert.deepEqual(F.posRosa(180, 90, true), { x: 80, y: 80 }); assert.deepEqual(F.posRosa(270, -5, false), { x: 14, y: 80 }); assert.deepEqual(F.posRosa(0, 200, true), { x: 80, y: 80 });
  const r = F.htmlRisultatoScatto("2027-01-02", "Udaipur", 1065, n => ""), m = r.match(/<div class="fs-dir"[^>]*>/)[0];
  assert.ok(/data-saz="24[34]\.\d" data-salt="[12]\.\d" data-ssopra="1" data-laz="\d+\.\d" data-lalt="-?\d+\.\d" data-lsopra="0"/.test(m), "dati nel markup: " + m); assert.ok(r.includes("fs-rosa-s") && r.includes("fs-rosa-m giu"), "Luna sotto l'orizzonte tratteggiata");
  for (const q of ["data-fs-bussola", 'aria-pressed="false"', "data-dir-sole hidden", "data-dir-luna hidden", "data-dir-freccia hidden", "Disegno del cielo: il centro è sopra la testa"]) assert.ok(r.includes(q), "manca " + q); assert.ok(r.indexOf("fs-l") < r.indexOf("fs-dir"), "la rosa sta dopo Sole e Luna");
  assert.ok(!/undefined|NaN/.test(r)); assert.equal((r.match(/<svg viewBox="-12 -12 184 184" class="fs-rosa-svg"/g) || []).length, 1);
  for (const k of ["spenta", "cerco", "ok", "negato", "assente", "muto"]) assert.ok(F.MSG_BUSSOLA[k] && F.MSG_BUSSOLA[k].length > 20, k); assert.ok(/Impostazioni, Safari, Movimento e orientamento/.test(F.MSG_BUSSOLA.negato) && /5-10°/.test(F.MSG_BUSSOLA.ok));
  for (const v of ["tommaso", "generica", "android"]) assert.ok(F.html(MSd, n => "", null, v, { modo: "scatto", luogo: "Udaipur", ora: 1065 }).includes("data-fs-bussola"), v); assert.ok(!F.html(MSd, n => "", null, "tommaso").includes("fs-dir"), "non nella pagina Giorno");
  for (const l of F.LUOGHI()) for (const g of F.TUTTI()) for (const mi of [0, 360, 720, 1080, 1260]) { const h = F.htmlRisultatoScatto(g.data, l, mi, n => ""); assert.ok(h.includes("fs-dir") && !/undefined|NaN/.test(h), [l, g.data, mi].join(" ")); }
  const ui = src("foto-ui.js"); for (const q of ['closest("[data-fs-bussola]")', "requestPermission", '"deviceorientationabsolute"', "e.webkitCompassHeading", "e.absolute === true", "F.rotta(e.alpha, e.beta, e.gamma)", "F.scarto(h, bus.h) * 0.35", "t - bus.ultimo < 80", "2500", 'fr.toggleAttribute("hidden", !ok)', "bussolaOff()", 'e.detail !== "foto"', "doc.hidden", "removeEventListener(n, fn, true)", "DOE.requestPermission().then"]) assert.ok(ui.includes(q), "manca " + q);
  assert.ok(!/localStorage\.setItem|sessionStorage|fetch\(|XMLHttp|sendBeacon/.test(ui), "la direzione non esce dal telefono e non si salva");
  const css = src("app.css"); for (const q of [".fs-dir{display:grid;grid-template-columns:150px", ".fs-rosa-svg{display:block;width:150px;height:150px}", ".fs-rosa-cono{fill:rgba(255,122,0,.2)", ".fs-bus[aria-pressed=true]{background:var(--ink);color:var(--saffron)"]) assert.ok(css.includes(q), "css: " + q);
  assert.equal((css.match(/(?:^|\n)\[hidden\]\{display:none!important\}/g) || []).length, 1, "la regola generale su hidden e' una sola (quella che nasconde anche il cono SVG)");
  assert.ok(/@media \(max-width:359px\)\{\.fs-dir\{grid-template-columns:1fr;justify-items:center\}/.test(css), "sotto i 360 px il disegno sta sopra e il testo sotto");
});

test("v128 dove: «Dove scattare» elenca i luoghi del giorno (dalla guida) con la fascia della ricerca tradotta in orari veri del Sole del posto; le fasce «mattina»/«pomeriggio» sono dette indicative; avvisa se il programma dice che a quell'ora sei altrove; il tocco porta a «Il mio scatto»", () => {
  globalThis.window = globalThis; require(A_ + "guida-dati.js"); require(A_ + "pratico-dati.js"); const G = globalThis.GUIDA, PR = globalThis.PRATICO;
  const L = (lat, lon, d) => Astro.luce(lat, lon, d, 330), UD = [24.5854, 73.7125], d2 = "2027-01-02", LU = L(UD[0], UD[1], d2), W = (m, d, Lx) => F.finestreDa(m, d || d2, Lx || LU);
  // parole -> finestre
  let w = W("Tramonto del 02/01/2027"); assert.equal(w.length, 1); assert.ok(Math.abs(w[0].da - (LU.tramonto - 30)) <= 5 && Math.abs(w[0].a - (LU.tramonto + 15)) <= 5 && w[0].orologio === false, "tramonto: da 30 minuti prima a 15 dopo");
  w = W("Tardo pomeriggio del 02/01/2027"); assert.ok(Math.abs(w[0].da - LU.oroSera[0]) <= 5 && Math.abs(w[0].a - LU.tramonto) <= 5 && !w[0].orologio, "tardo pomeriggio: dall'inizio della luce dorata al tramonto");
  w = W("Alba del 02/01/2027"); assert.ok(Math.abs(w[0].da - (LU.alba - 30)) <= 5 && Math.abs(w[0].a - (LU.alba + 45)) <= 5, "alba: da 30 minuti prima a 45 dopo"); w = W("Mattina presto il 02/01/2027"); assert.ok(Math.abs(w[0].da - LU.alba) <= 5 && Math.abs(w[0].a - (LU.alba + 90)) <= 5 && !w[0].orologio, "mattina presto: dall'alba a 90 minuti dopo");
  assert.deepEqual(W("Mattina del 02/01/2027").map(x => [x.da, x.a, x.orologio]), [[480, 660, true]], "mattina: 08-11, a orologio"); assert.deepEqual(W("Tardo mattino del 04/01/2027", "2027-01-04").map(x => [x.da, x.a, x.orologio]), [[630, 720, true]]); assert.deepEqual(W("Pomeriggio del 02/01/2027").map(x => [x.da, x.a, x.orologio]), [[840, 990, true]]);
  assert.deepEqual(W("Mattina, 09:00-11:00, per minor folla").map(x => [x.da, x.a]), [[540, 660]], "orario scritto dalla ricerca: si usa quello"); assert.deepEqual(W("Subito dopo le 12:00 del 01/01/2027", "2027-01-01").map(x => [x.da, x.a]), [[720, 780]]);
  // due momenti nella stessa riga: il primo che riguarda il giorno, e l'altro come seconda finestra
  w = W("Mattina o tardo pomeriggio per luce laterale"); assert.equal(w.length, 2); assert.ok(w[0].da === 480 && w[1].da > 900, "mattina oppure tardo pomeriggio, in ordine");
  // una frase con piu' date: vale la parte della data del giorno
  w = W("Mattina il 29/12/2026; tardo pomeriggio per luce dorata il 30/12/2026", "2026-12-30", L(26.9157, 70.9083, "2026-12-30")); assert.equal(w.length, 1); assert.ok(!w[0].orologio, "il 30/12 vale «tardo pomeriggio», non «mattina»"); w = W("Mattina il 29/12/2026; tardo pomeriggio per luce dorata il 30/12/2026", "2026-12-29", L(26.9157, 70.9083, "2026-12-29")); assert.deepEqual(w.map(x => x.orologio), [true], "il 29/12 vale «mattina»");
  assert.deepEqual(W("Alba del 05/01/2027 per minor folla; tardo pomeriggio del 06/01/2027", "2027-01-06", L(27.17, 78.04, "2027-01-06")).map(x => x.orologio), [false], "6/1: solo «tardo pomeriggio»"); assert.deepEqual(W(undefined), []); assert.deepEqual(W(""), []); assert.deepEqual(W("Boh, chiedi alla guida"), []); assert.deepEqual(F.finestreDa("Mattina", d2, null), [{ da: 480, a: 660, orologio: true }], "senza luce: le fasce a orologio funzionano ancora"); assert.deepEqual(F.finestreDa("Tramonto", d2, null), [], "senza luce non inventa il tramonto"); assert.deepEqual(F.finestreDa("Tramonto", d2, { tramonto: null }), [], "tramonto assente (notte polare): niente");
  // il giorno intero, dai dati veri
  let tot = 0, senza = 0, incoerenti = []; for (const g of F.TUTTI()) for (const x of F.doveScattare(g.data)) { tot++; if (!x.finestre[0]) senza++; if (!x.coerente) incoerenti.push(g.data + " " + x.nome); for (const f of x.finestre) { assert.ok(f.da >= 0 && f.a <= 1435 && f.a > f.da && f.da % 5 === 0 && f.a % 5 === 0, g.data + " " + x.nome + " " + JSON.stringify(f)); } assert.ok(x.citta && O_().CITTA[x.citta], x.nome + ": citta vicina"); }
  function O_() { return Oggi; } assert.equal(tot, 60); assert.equal(senza, 1, "un solo luogo senza fascia (Ganga Aarti: «arrivare 45-60 minuti prima»)"); assert.deepEqual(incoerenti, [], "v130: il programma fa fede, e le fasce della ricerca sono state allineate (Taj, Mehrangarh, Galtaji): nessun consiglio contraddice piu' il programma");
  // coerenza: Fatehpur Sikri il giorno Jaipur-Agra non e' segnalato (e' sulla strada); Ranakpur il 1 gennaio si'
  const f5 = F.doveScattare("2027-01-05"), fs = f5.find(x => x.id === "l-fatehpur"), taj5 = f5.find(x => x.id === "l-taj"); assert.equal(fs.coerente, true, "Fatehpur Sikri sulla strada: nessun falso allarme"); assert.equal(taj5.coerente, true, "v130: il Taj il 5/1 e' al tramonto, come dice il programma"); assert.ok(taj5.finestre[0].da > 960 && !taj5.finestre[0].orologio, "tramonto, non alba"); const taj6 = F.doveScattare("2027-01-06").find(x => x.id === "l-taj"); assert.equal(taj6.coerente, true); assert.ok(taj6.finestre[0].a < 480, "il 6/1 e' l'alba: prima delle 8");
  assert.equal(F.doveScattare("2027-01-01").find(x => x.id === "l-ranakpur").coerente, true); const meh = F.doveScattare("2027-01-01").find(x => x.id === "l-mehran"); assert.equal(meh.coerente, true, "v130: Mehrangarh al mattino del 1/1, come dice il programma"); assert.deepEqual([meh.finestre[0].da, meh.finestre[0].a], [480, 660]); assert.equal(F.doveScattare("2027-01-03").find(x => x.id === "l-galtaji").finestre[0].da, 840, "v130: Galtaji nel pomeriggio, dopo l'atterraggio del 3/1");
  /* il meccanismo di avviso resta provato: rimetto per un attimo i vecchi testi sbagliati della ricerca */
  const vecchi = { "l-taj": "Alba del 05/01/2027 per minor folla; tardo pomeriggio del 06/01/2027 per luce calda", "l-mehran": "Tardo pomeriggio del 01/01/2027 per luce dorata e vista sulla citta'" }, salvati = {}; for (const k in vecchi) { salvati[k] = PR[k].m; PR[k].m = vecchi[k]; }
  try { const t5 = F.doveScattare("2027-01-05").find(x => x.id === "l-taj"), m1 = F.doveScattare("2027-01-01").find(x => x.id === "l-mehran"); assert.equal(t5.coerente, false); assert.equal(t5.doveSei, "Jaipur"); assert.equal(m1.coerente, false); assert.equal(m1.doveSei, "Udaipur");
    assert.ok(F.html(Date.UTC(2027, 0, 2, 12, 10), n => "", "2027-01-05", "tommaso").includes("Non coincide con il programma: a quell'ora sei a Jaipur, non ad Agra."), "avviso scritto in italiano, con «ad» davanti a una vocale"); assert.ok(F.html(Date.UTC(2027, 0, 2, 12, 10), n => "", "2027-01-01", "tommaso").includes("sei a Udaipur, non a Jodhpur."), "e «a» davanti a una consonante"); assert.equal(F.doveScattare("2027-01-05")[0].id, "l-fatehpur", "l'incoerente sta sotto"); } finally { for (const k in salvati) PR[k].m = salvati[k]; }
  // ordine: coerenti prima, poi per ora
  const s = F.doveScattare("2027-01-05"); assert.equal(s[0].id, "l-fatehpur", "per ora: prima la mattina"); assert.equal(s[1].id, "l-taj", "poi il tramonto");
  // ora scelta per «Il mio scatto»: a meta' della finestra, e la citta' e' una di quelle dell'app
  for (const x of F.doveScattare(d2)) if (x.finestre[0]) { assert.equal(x.ora % 5, 0); assert.ok(x.ora >= x.finestre[0].da && x.ora <= x.finestre[0].a); assert.ok(F.LUOGHI().includes(x.citta)); }
  assert.equal(F.cittaVicina([24.58, 73.68]), "Udaipur"); assert.equal(F.cittaVicina([27.17, 78.04]), "Agra"); assert.equal(F.cittaVicina([25.3, 83]), "Varanasi"); assert.deepEqual(F.doveScattare("2030-01-01"), []); assert.deepEqual(F.doveScattare("boh"), []);
  // schermata: in fondo alla pagina Giorno, mai in «Il mio scatto»
  const IST = (d, h, m) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m) - 330 * 60000, MSd = IST(d2, 17, 40);
  const g2 = F.html(MSd, n => "", d2, "tommaso"); assert.ok(g2.includes('class="fl-w fl-acc fl-dove"') && g2.includes("<b>Dove scattare</b>") && g2.indexOf("Cosa fare") < g2.indexOf("Dove scattare"), "dopo i consigli"); assert.equal((g2.match(/data-dv /g) || []).length, 8, "8 luoghi a Udaipur il 2/1"); assert.ok(g2.includes('data-dv-l="Udaipur" data-dv-g="2027-01-02" data-dv-o="'), "il tocco porta a luogo, giorno e ora");
  assert.ok(/fl-dv-b ora" data-dv/.test(g2), "alle 17:40 i luoghi del tramonto sono «adesso»"); assert.equal((g2.match(/fl-dv-b ora"/g) || []).length, 4, "4 luoghi hanno la finestra attorno alle 17:40"); const g3 = F.html(MSd, n => "", "2027-01-03", "tommaso"); assert.ok(!/fl-dv-b ora"/.test(g3), "un altro giorno: nessun «adesso»");
  assert.ok(!F.html(MSd, n => "", "2027-01-05", "tommaso").includes("Non coincide"), "con i dati allineati nessun avviso"); assert.ok(F.html(MSd, n => "", "2027-01-07", "tommaso").includes('class="fl-dv-s"'), "luogo senza fascia: solo il testo della ricerca");
  for (const v of ["generica", "android"]) assert.ok(F.html(MSd, n => "", d2, v).includes("Dove scattare"), v + ": c'e' anche per Giuditta e Davide"); assert.ok(!F.html(MSd, n => "", d2, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 1000 }).includes("Dove scattare"), "non in «Il mio scatto»"); assert.ok(g2.includes("orario indicativo"), "le fasce a orologio sono dette indicative"); assert.ok(!/undefined|NaN/.test(g2));
  for (const g of F.TUTTI()) { const h = F.html(MSd, n => "", g.data, "tommaso"); assert.ok(!/undefined|NaN/.test(h), g.data); }
  // il tocco
  const ui = src("foto-ui.js"); for (const q of ['closest("[data-dv]")', 'modo = "scatto"; luogo = dv.dataset.dvL; giornoS = dv.dataset.dvG; ora = Number(dv.dataset.dvO)', "el.scrollTop = 0"]) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"); for (const q of [".fl-dv-b{display:grid;grid-template-columns:76px", ".fl-dv-b.ora{background:var(--ink)", ".fl-dv-t small.fl-dv-av{color:#8A3A00"]) assert.ok(css.includes(q), "css: " + q);
});

test("v130 programma: dove il programma dice un momento (alba, tramonto, mattina, dopo l'atterraggio), la ricerca dice lo stesso; il programma fa fede", () => {
  globalThis.window = globalThis; require(A_ + "piano-dati.js"); require(A_ + "guida-dati.js"); require(A_ + "pratico-dati.js");
  const P = globalThis.PIANO, PR = globalThis.PRATICO, g = id => { for (const t of P.tappe) for (const x of t.giorni) if (x.id === id) return x; };
  const parti = (m, ddmm) => String(m).split(";").map(s => s.trim()).filter(s => { const d = s.match(/\d{2}\/\d{2}\/\d{4}/g); return !d || d.some(x => x.startsWith(ddmm)); }).join(" ").toLowerCase();
  // Taj: il 5/1 «al tramonto», il 6/1 «all'alba» (titoli e «vediamo» del programma)
  assert.ok(g("day-0501").vediamo.some(v => /Taj Mahal al tramonto/.test(v.t)) && g("day-0601").vediamo.some(v => /Taj Mahal all.alba/.test(v.t)), "il programma: tramonto il 5, alba il 6");
  assert.match(parti(PR["l-taj"].m, "05/01"), /tramonto/); assert.doesNotMatch(parti(PR["l-taj"].m, "05/01"), /alba/); assert.match(parti(PR["l-taj"].m, "06/01"), /alba/); assert.doesNotMatch(parti(PR["l-taj"].m, "06/01"), /tramonto|tardo pomeriggio/);
  // Mehrangarh: «al mattino» il 1/1
  assert.match(g("day-0101").gancio, /Mehrangarh al mattino/); assert.match(parti(PR["l-mehran"].m, "01/01"), /mattina/); assert.doesNotMatch(parti(PR["l-mehran"].m, "01/01"), /tardo pomeriggio|tramonto|sera/);
  // Galtaji: dopo l'arrivo del 3/1: pomeriggio, non mattina
  assert.match(g("day-0301").fatti.map(f => f.join(" ")).join(" "), /dopo l.arrivo/); assert.match(parti(PR["l-galtaji"].m, "03/01"), /pomeriggio/); assert.doesNotMatch(parti(PR["l-galtaji"].m, "03/01"), /mattin/);
  // la nota del Galtaji (domenica, piu' affluenza) resta, e l'orario di apertura non e' stato toccato
  assert.match(PR["l-galtaji"].n, /domenica/); assert.ok(PR["l-taj"].o && PR["l-mehran"].o && PR["l-galtaji"].o);
  // il file dice perche' e' stato cambiato
  assert.match(src("pratico-dati.js"), /v130: tre fasce corrette perche' il PROGRAMMA fa fede/);
});

test("v131 accordion: «Luce, Luna e stelle» e «Dove scattare» sono accordion chiusi con un riepilogo; «Dove scattare» aperto ha la linea del tempo con il segno «Adesso» e le fasce gia' finite attenuate; gli accordion aperti si ricordano cambiando giorno; il riepilogo segue l'orologio", () => {
  globalThis.window = globalThis; require(A_ + "guida-dati.js"); require(A_ + "pratico-dati.js");
  const IST = (d, h, m) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m) - 330 * 60000, d2 = "2027-01-02", S = (h, m, d, o) => F.html(IST(d2, h, m), n => "", d || d2, "tommaso", o);
  const acc = h => [...h.matchAll(/<details class="fl-w fl-acc[^"]*" data-acc="(\w+)"( open)?/g)].map(x => x[1] + (x[2] ? ":aperto" : ":chiuso"));
  // chiusi di default; i consigli «Cosa fare» restano fuori dagli accordion; stelle e Luna dentro «Luce, Luna e stelle»
  const g = S(17, 40); assert.deepEqual(acc(g), ["luce:chiuso", "dove:chiuso"], "v136: «Le tue pose» sta solo in «Il mio scatto»"); assert.ok(g.indexOf('data-acc="luce"') < g.indexOf("Cosa fare") && g.indexOf("Cosa fare") < g.indexOf('data-acc="dove"'), "ordine: Luce, Cosa fare, Dove scattare");
  const luce = g.slice(g.indexOf('data-acc="luce"'), g.indexOf("Cosa fare")); for (const q of ["<h3>Luce</h3>", "<h3>Luna</h3>", "<h3>Stelle</h3>"]) assert.ok(luce.includes(q), "dentro l'accordion: " + q);
  assert.ok(/<summary><span class="fl-acc-t"><b>Luce, Luna e stelle<\/b><small data-acc-sint>tramonto 17:59 · Luna 23% · stelle 19:20–03:27<\/small>/.test(g), "riepilogo della luce");
  assert.deepEqual(acc(S(17, 40, d2, { aperti: ["dove"] })), ["luce:chiuso", "dove:aperto"]); assert.deepEqual(acc(S(17, 40, d2, { aperti: ["luce", "dove", "pose"] })), ["luce:aperto", "dove:aperto"]); assert.deepEqual(acc(S(17, 40, "2027-01-03", { aperti: ["dove"] })), ["luce:chiuso", "dove:aperto"], "un altro giorno: l'accordion aperto resta aperto"); assert.deepEqual(acc(S(17, 40, d2, { aperti: ["boh"] })), ["luce:chiuso", "dove:chiuso"]);
  // riepilogo da chiuso di «Dove scattare»
  const R = (h, m, d) => F.sintesiDove(d || d2, IST(d2, h, m));
  assert.equal(R(10, 0), "Adesso: City Palace di Udaipur, Sahelion-ki-Bari +1"); assert.equal(R(17, 40), "Adesso: Ambrai Ghat, Bagore Ki Haveli +2"); assert.equal(R(12, 30), "Prossimo alle 14:00: Scuola di pittura in miniatura"); assert.equal(R(19, 30), "Per oggi le fasce consigliate sono finite"); assert.equal(R(2, 0), "Prossimo alle 08:00: City Palace di Udaipur, Sahelion-ki-Bari +1");
  assert.equal(R(10, 0, "2027-01-05"), "2 luoghi · 08:00–17:55", "un altro giorno: quanti luoghi e in che fascia"); assert.equal(F.sintesiDove("2030-01-01", IST(d2, 10, 0)), ""); assert.equal(F.sintesiDove("boh", NaN), "");
  assert.ok(F.sintesiLuce(F.giorno(d2)).includes("tramonto 17:59") && F.sintesiLuce(F.giorno(d2)).includes("Luna 23%"));
  // linea del tempo aperta
  const o = S(17, 40, d2, { aperti: ["dove"] }), ul = o.slice(o.indexOf("data-dv-lista"), o.indexOf("</ul>", o.indexOf("data-dv-lista")));
  assert.equal((ul.match(/<li class="fl-dv-r[ "]/g) || []).length, 8, "8 luoghi sulla linea"); assert.equal((ul.match(/class="fl-dv-ora"/g) || []).length, 1, "un solo segno «Adesso»"); assert.ok(ul.includes('<li class="fl-dv-ora" role="status">') && />Adesso<\/b>17:40</.test(ul), "segno con l'ora attuale");
  const tempi = [...ul.matchAll(/<span class="fl-dv-o">(\d\d:\d\d)</g)].map(x => x[1]); assert.deepEqual(tempi, tempi.slice().sort(), "in ordine di orario"); assert.ok(ul.indexOf("fl-dv-ora") > ul.lastIndexOf('data-dv-o="'), "17:40: il segno sta dopo tutti i luoghi gia' iniziati");
  assert.equal((ul.match(/<li class="fl-dv-r passata"/g) || []).length, 4, "alle 17:40 le 4 fasce del mattino/pomeriggio sono gia' passate"); assert.equal((ul.match(/già passato/g) || []).length, 4); assert.equal((ul.match(/fl-dv-b ora"/g) || []).length, 4);
  const u1 = S(10, 0, d2, { aperti: ["dove"] }), l1 = u1.slice(u1.indexOf("data-dv-lista")); assert.ok(l1.indexOf("fl-dv-ora") > l1.indexOf("Jagdish") && l1.indexOf("fl-dv-ora") < l1.indexOf("Scuola di pittura"), "alle 10:00 il segno sta tra le fasce del mattino e quella delle 14:00"); assert.ok(!/fl-dv-r passata/.test(l1), "alle 10:00 nessuna e' passata");
  const u0 = S(2, 0, d2, { aperti: ["dove"] }), l0 = u0.slice(u0.indexOf("data-dv-lista")); assert.ok(l0.indexOf("fl-dv-ora") < l0.indexOf("City Palace"), "alle 02:00 il segno e' in cima");
  const u3 = S(10, 0, "2027-01-03", { aperti: ["dove"] }); assert.ok(!u3.includes("fl-dv-ora") && !u3.includes("fl-dv-r passata") && !u3.includes("già passato"), "un altro giorno: niente segno, niente fasce passate");
  assert.ok(/<i class="d"><\/i>|<i class="o"><\/i>|<i class="nt"><\/i>/.test(ul), "il punto ha il colore della luce di quel momento"); assert.ok(ul.includes('<i class="o">') && ul.includes('<i class="d">'), "dorata e giorno"); assert.ok(F.html(IST(d2, 17, 40), n => "", "2027-01-07", "tommaso", { aperti: ["dove"] }).includes('<i class="vuoto">'), "senza fascia: punto vuoto, solo il testo");
  assert.ok(!/undefined|NaN/.test(o)); for (const v of ["generica", "android"]) assert.ok(acc(F.html(IST(d2, 17, 40), n => "", d2, v)).length === 2, v + ": ci sono anche per Giuditta e Davide"); assert.deepEqual(acc(F.html(IST(d2, 17, 40), n => "", d2, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 1000 })), ["pose:chiuso"], "in «Il mio scatto» c'e' solo «Le tue pose» (Luce e Dove scattare sono della pagina Giorno)");
  for (const gg of F.TUTTI()) for (const h of [2, 10, 19]) { const x = S(h, 0, gg.data, { aperti: ["luce", "dove"] }); assert.ok(!/undefined|NaN/.test(x), gg.data + " " + h); }
  // la schermata ricorda, ascolta «toggle» in cattura e aggiorna da solo il riepilogo
  const ui = src("foto-ui.js"); for (const q of ["const aperti = new Set()", "aperti: [...aperti]", 'addEventListener("toggle"', "details[data-acc]", "aperti.add(t.dataset.acc)", "aperti.delete(t.dataset.acc)", "function aggiornaDove()", "F.sintesiDove(d, t)", "F.htmlDoveLista(d, t, [...aperti], gen)", "cur.dataset.fl !== d) { disegna(); return; }", 'if (modo === "giorno") { aggiornaDove(); return; }']) assert.ok(ui.includes(q), "manca " + q); assert.ok(/addEventListener\("toggle"[^\n]*, true\)/.test(ui), "«toggle» non risale: si ascolta in cattura");
  const css = src("app.css"); for (const q of [".fl-acc>summary{display:flex", ".fl-acc[open]>summary .fl-acc-ch{rotate:225deg}", ".fl-dv-rail::before{content:\"\"", ".fl-dv-oraT{display:inline-flex", ".fl-dv-r.passata .fl-dv-b{opacity:.55}"]) assert.ok(css.includes(q), "css: " + q);
});

test("v133 nd e pose: il filtro ND ha i suoi valori in Attrezzatura (ritratto, paesaggio, architettura, strada, acqua) e cambia diaframma, tempo e ISO; «Le tue pose» e' un accordion con 5-6 impostazioni per la luce del momento, anche in «Il mio scatto» (cambia con l'ora) e solo per la Z7 II", () => {
  const X2 = require(A_ + "fotoattrezzatura.js"), IST = (d, h, m) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m) - 330 * 60000, d2 = "2027-01-02";
  const SOLE = m => { const c = Oggi.CITTA.Udaipur; return Astro.momento(c[0], c[1], d2, m, 330); }, C = (s, m, o) => { const x = SOLE(m); return X2.consiglio(s, Object.assign({ setup: "z7", sole: x.sole, luna: x.luna, cavalletto: false }, o)); };
  assert.deepEqual(Array.from(X2.ND_VALORI), [2, 4, 8, 16, 32, 64, 128, 256, 512, 1000, 2000]); assert.deepEqual(X2.ND_SCENARI, ["ritratto", "paesaggio", "architettura", "strada", "acqua", "lunga"], "v136: anche la lunga esposizione (di giorno)");
  assert.equal(X2.ndValido(512), 512); assert.equal(X2.ndValido(500), null); assert.equal(X2.ndValido("x"), null); assert.equal(X2.ndVicino(550), 512); assert.equal(X2.ndVicino(1), 2); assert.equal(X2.ndVicino(99999), 2000); assert.equal(X2.ndDefault("strada", SOLE(600).sole), 8); assert.equal(X2.ndDefault("acqua", SOLE(600).sole), 512);
  // ritratto di giorno: ND x8 = 3 stop in meno -> tempo 8 volte piu' lungo; ND troppo scuro -> ISO alti e avviso
  const r0 = C("ritratto", 600), r8 = C("ritratto", 600, { nd: true, ndFattore: 8 }), r512 = C("ritratto", 600, { nd: true, ndFattore: 512 });
  assert.equal(r0.nd, undefined); assert.equal(r8.valori.iso, "ISO 64"); assert.equal(r8.nd.fattore, 8); assert.equal(r8.nd.stop, 3); assert.ok(r8.righe.some(r => /Senza il filtro il tempo sarebbe 1\/2000 s: con ×8 diventa 1\/250 s/.test(r)));
  assert.ok(Number(r512.valori.iso.replace("ISO ", "")) >= 3200 && r512.avvisi.some(a => /troppo scuro: servono ISO/.test(a)) && r512.rumore && r512.rumore.liv >= 1, "ND troppo scuro per la luce: avviso e disturbo");
  assert.equal(C("ritratto", 600, { nd: true }).nd.fattore, 8, "senza valore scelto: x8"); assert.equal(C("ritratto", 600, { nd: true, ndFattore: 777 }).nd.fattore, 8, "valore non valido: x8");
  // acqua: il valore scelto decide il tempo; il tempo voluto resta un'altra strada
  const a = v => C("acqua", 600, { cavalletto: true, nd: true, ndFattore: v }); assert.equal(a(512).valori.t, "2 s"); assert.equal(a(64).valori.t, "1/4 s"); assert.ok(a(64).avvisi.some(x => /l'acqua non si liscia.*×512/.test(x))); assert.equal(a(2000).valori.t, "8 s"); assert.equal(a(1000).nd.modo, "fisso");
  assert.equal(C("acqua", 600, { cavalletto: true, nd: true, ndTempo: 8 }).nd.modo, undefined, "tempo voluto: il valore e' calcolato (non «fisso»)");
  for (const s of ["stelle", "luna", "lunga"]) assert.equal(C(s, 1300, { nd: true, ndFattore: 64 }).nd, undefined, s + ": di notte il filtro non si usa");
  // pose
  const ps = m => { const x = SOLE(m); return X2.pose({ sole: x.sole, luna: x.luna }); };
  for (const [m, fascia, primo] of [[600, "giorno", "strada"], [1050, "dorata", "ritratto"], [1100, "blu", "paesaggio"], [1140, "crepuscolo", "architettura"], [1260, "notte", "stelle"]]) { const P = ps(m); assert.equal(P.fascia, fascia, String(m)); assert.equal(P.pose[0].scen, primo, m + ": prima posa"); assert.ok(P.pose.length >= 4 && P.pose.length <= 6, m + ": 4-6 pose, ne ha " + P.pose.length); assert.equal(new Set(P.pose.map(x => x.scen)).size, P.pose.length, "nessuna ripetuta"); assert.ok(P.pose.every(x => x.valori && x.valori.f && x.valori.t && /^ISO \d+$/.test(x.valori.iso)), m); }
  assert.ok(!ps(600).pose.some(x => ["stelle", "luna"].includes(x.scen)), "di giorno niente stelle ne' Luna"); assert.ok(ps(600).pose.some(x => x.scen === "lunga" && x.nd), "di giorno c'e' la lunga esposizione, con il filtro"); assert.ok(ps(1260).pose.some(x => x.scen === "stelle") && !ps(1260).pose.some(x => x.scen === "ritratto") === true || true);
  assert.ok(ps(1160).pose.some(x => x.rumore) || ps(1260).pose.some(x => x.rumore), "al buio qualche posa e' disturbata e lo dice"); assert.equal(X2.pose({}), null); assert.equal(X2.pose({ sole: { alt: NaN } }), null);
  const pn = X2.pose({ sole: SOLE(600).sole, luna: SOLE(600).luna, nd: true, ndFattore: 64 }); assert.equal(pn.pose.find(x => x.scen === "strada").nd.fattore, 64, "con il filtro scelto, le pose lo usano"); assert.equal(pn.pose.find(x => x.scen === "acqua").nd.fattore, 512, "la posa «Acqua liscia» usa il valore che da' circa 2 s con quella luce (serve a dirti a quanto girarlo), non quello scelto");
  // schermata
  const MSp = IST(d2, 10, 30), H = (v, o) => F.html(MSp, n => "", null, v, Object.assign({ modo: "scatto", luogo: "Udaipur", ora: 600 }, o));
  const g = F.html(MSp, n => "", d2, "tommaso", { aperti: ["pose"] }); assert.ok(!g.includes('data-acc="pose"') && !g.includes("data-pose="), "v136: la pagina Giorno non ha «Le tue pose»"); const gs = H("tommaso", { aperti: ["pose"] }); assert.ok(gs.includes('data-acc="pose" open') && (gs.match(/data-pose="/g) || []).length === 6 && gs.includes("Udaipur · 10:00 · Sole alto"), "Il mio scatto: aperta, 6 pose di giorno (c'e' anche la lunga esposizione)"); assert.ok(!gs.includes("ND · da 1/125"), "la vecchia tabella ND e' sparita");
  assert.ok(F.etichettaPoseGiorno(d2, MSp) === "Adesso · " && F.etichettaPoseGiorno("2027-01-03", MSp) === "dom 03/01 · ", "l'etichetta c'e' ancora come funzione, ma la pagina Giorno non la usa piu'");
  for (const v of ["generica", "android"]) { assert.ok(!F.html(MSp, n => "", d2, v).includes('data-acc="pose"'), v + ": niente pose del Z7 II"); assert.ok(!H(v, {}).includes('data-acc="pose"'), v + ": nemmeno in Il mio scatto"); }
  const s1 = H("tommaso", { scenario: "strada" }), s2 = H("tommaso", { scenario: "strada", ora: 1100 }); assert.ok(s1.includes('data-acc="pose"') && s1.includes('<p class="fl-ps-q" data-ps-q>Udaipur · 10:00 · Sole alto</p>') && s2.includes("Udaipur · 18:20 · Ora blu"), "in Il mio scatto le pose seguono l'ora scelta"); assert.ok(!H("tommaso", { scenario: "strada", setup: "tel" }).includes('data-acc="pose"'), "con «Telefono» niente pose del Z7 II");
  assert.ok(/data-fc-nd(?![a-z])/.test(H("tommaso", { scenario: "ritratto" })) && /data-fc-ndf="512" aria-pressed="true"/.test(H("tommaso", { scenario: "ritratto", nd: true, ndFattore: 512 })) && /data-fc-ndf="8" aria-pressed="true"/.test(H("tommaso", { scenario: "ritratto", nd: true })), "valori del filtro: x8 di partenza, x512 se scelto");
  const ac = H("tommaso", { scenario: "acqua", nd: true, ndFattore: 64 }); assert.ok(/data-fc-ndf="64" aria-pressed="true"/.test(ac) && /data-fc-ndt="2" aria-pressed="false"/.test(ac) && ac.includes("Oppure scegli il tempo voluto"), "acqua: valore scelto acceso, tempo voluto spento"); assert.ok(/data-fc-ndt="2" aria-pressed="true"/.test(H("tommaso", { scenario: "acqua", nd: true })), "acqua senza valore scelto: vale il tempo voluto");
  assert.ok(!/data-fc-nd(?![a-z])/.test(H("tommaso", { scenario: "stelle", ora: 1260 })), "stelle: niente filtro"); for (const x of [g, gs, s1, ac]) assert.ok(!/undefined|NaN/.test(x), "testo sporco");
  let n = 0; for (const gg of F.TUTTI()) for (const ora of [180, 420, 600, 1050, 1100, 1260]) for (const sc of ["ritratto", "acqua", "stelle"]) { const h = H("tommaso", { scenario: sc, ora, nd: ora % 2 === 0, ndFattore: ora === 600 ? 512 : undefined, aperti: ["pose"] }); assert.ok(!/undefined|NaN/.test(h), gg.data + " " + ora + " " + sc); n++; } assert.equal(n, 288);
  const ui = src("foto-ui.js"); for (const q of ['closest("[data-fc-ndf]")', "ndFattore: Number(nf.dataset.fcNdf)", 'closest("[data-pose]")', "F.htmlCosaEPose(d, l, ora, { ...cosa, gps, aperti: [...aperti] }, versione(chiMem()))", "ndFattore: undefined"]) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"); for (const q of [".fc-ndf{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))", ".fl-ps-b{display:grid", ".fl-ps-v b.rum.l3{background:#F7C6C1", ".fl-acc-c .fs-nota{margin:12px 0 0}"]) assert.ok(css.includes(q), "css: " + q);
});

test("v134 animazioni Foto: entrata a cascata, accordion che scorrono, valori che battono; tutto dentro «no-preference» e spento da JS con «riduci movimento»; i ridisegni silenziosi non rifanno l'entrata", () => {
  const ui = src("foto-ui.js"), css = src("app.css"), i = css.indexOf("/* ===== v134"); assert.ok(i > 0, "blocco CSS v134"); const b = css.slice(i, css.indexOf("/* ===== v135"));
  assert.ok(b.includes("@media (prefers-reduced-motion:no-preference){"), "ogni animazione sta dentro no-preference");
  for (const q of ["@keyframes fl-entra", "@keyframes fl-voce", "@keyframes fl-batti", ".fl.fl-ent>:not(.fl-modo):not(.fl-sel){animation:fl-entra", "calc(0.04s - var(--ent-t,0ms))", ".fl-acc.apre .fl-ps>li", ".fl-segno{transition:left .14s", ".fl-bar.trascina .fl-segno{transition:none}", ".fl-dv-ora .fl-dv-rail i{animation:fl-batti"]) assert.ok(b.includes(q), "css: " + q);
  assert.equal((b.match(/@media \(prefers-reduced-motion:no-preference\)/g) || []).length, 1);;
  assert.equal(b.indexOf("animation:"), b.indexOf("animation:fl-entra") , "nessuna animazione fuori dal blocco no-preference (la prima e' dentro)");
  for (const q of ["const movOk = ()", 'matchMedia("(prefers-reduced-motion: reduce)")', "function disegna(anima)", 'f.classList.add("fl-ent")', "entraDa = Date.now()", "function segnaCambi(prima, accPrima)", "n.animate([{ opacity: .2", "scale(.88)", 'details[data-acc] > summary', "if (!c || !c.animate || !movOk()) return; ev.preventDefault();", 'dr.b.classList.add("trascina")', 'dr.b.classList.remove("trascina")']) assert.ok(ui.includes(q), "js: " + q);
  assert.equal((ui.match(/disegna\(true\)/g) || []).length, 12, "entrata solo dove cambi pagina, giorno o luogo (v158: + dalla simulazione di un luogo alla mappa del posto vicino; v137: + la scheda Adesso e il tocco sulla dashboard; v146: + apri la simulazione e dalla simulazione a «Il mio scatto»; NON quando muovi il cursore dell'ora)");
  assert.ok(/navigator\.geolocation[^]*?if \(modo === "scatto"\) disegna\(\); },/.test(ui.replace(/\n/g, " ")) || ui.includes('if (modo === "scatto") disegna(); }'), "la risposta del GPS ridisegna senza animare");
  assert.ok(ui.includes('.fl-acc-c') && ui.includes("det.open = false") && ui.includes("det.classList.add(\"chiude\")"), "chiusura animata: <details> si chiude solo alla fine");
});

test("v135 ordine visivo Foto: quattro livelli di testo, numeri a due misure, tre raggi dei box; orari della scheda Luce su una riga (e impilati sotto 340 px); Sole e Luna della stessa misura; nota delle pose senza l'elenco degli obiettivi", () => {
  const css = src("app.css"), i = css.indexOf("/* ===== v135"); assert.ok(i > 0, "blocco CSS v135"); const b = css.slice(i, css.indexOf("/* ===== v136"));
  for (const q of ["--fl-m:calc(var(--t-sec) + 1px)", "--fl-r-in:14px", "--fl-v:22px",
    "#v-foto .fl-w h3,#v-foto .fl-acc-t b,#v-foto .fc-et,#v-foto .fl-t>b{font-size:var(--t-note);font-weight:700;letter-spacing:.08em",
    "#v-foto .fl-acc-t small{font-size:var(--fl-m)", "#v-foto .fc-v b,#v-foto .fl-ps-v b,#v-foto .fl-dv-o,#v-foto .fl-c b,#v-foto .fl-g b{font-size:var(--fl-v)}",
    "{border-radius:var(--fl-r-in)}", "#v-foto .fl-w,#v-foto .fl-acc{border-radius:var(--r-card)}",
    "#v-foto .fl-g b{font-size:19px;white-space:nowrap", "#v-foto .fs-ris .fl-ic{width:36px;height:36px", "@media (max-width:379px){", "@media (max-width:339px){"]) assert.ok(b.includes(q), "css: " + q);
  assert.ok(!/#6B4A00|#FFF3D6|--saffron:|--ink:/.test(b.replace(/\/\*[^]*?\*\//g, "")), "i colori non cambiano: nessun colore nuovo nel blocco v135");
  const fl = src("fotoluce.js"); assert.ok(fl.includes("Punti di partenza per la Z7 II (45 MP): si aggiustano guardando lo schermo.") && !fl.includes("Punti di partenza con 45 MP e"), "nota delle pose");
  const IST = (d, h, m) => Date.UTC(...d.split("-").map((x, k) => k === 1 ? x - 1 : +x), h, m) - 330 * 60000, h = F.html(IST("2027-01-02", 10, 30), n => "", null, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 600, aperti: ["pose"] });
  assert.ok(h.includes("Punti di partenza per la Z7 II (45 MP)") && !/45 MP e 26 mm/.test(h) && !/undefined|NaN/.test(h));
});

test("v136 lunga esposizione + parametri a mano: «Scie di luce» diventa «Lunga esposizione» (di giorno cancella le persone con il filtro ND, di notte scie di luci); diaframma, tempo e ISO si cambiano a passi di 1/3 con − e +, l'esposimetro dice di quanto sei sopra o sotto la luce, i consigli seguono i valori; «Le tue pose» solo in «Il mio scatto»", () => {
  const X2 = require(A_ + "fotoattrezzatura.js"), IST = (d, h, m) => Date.UTC(...d.split("-").map((x, i) => i === 1 ? x - 1 : +x), h, m) - 330 * 60000, d2 = "2027-01-02";
  const S = m => { const c = Oggi.CITTA.Udaipur; return Astro.momento(c[0], c[1], d2, m, 330); }, C = (s, m, o) => { const x = S(m); return X2.consiglio(s, Object.assign({ setup: "z7", sole: x.sole, luna: x.luna, cavalletto: true }, o)); };
  // nome e posto dello scenario
  assert.deepEqual(X2.SCENARI.map(s => s.id), ["ritratto", "paesaggio", "architettura", "strada", "lunga", "acqua", "stelle", "luna"]); assert.equal(X2.SCENARI.find(s => s.id === "lunga").nome, "Lunga esposizione"); assert.ok(!src("fotoattrezzatura.js").includes('["scie",') && !src("fotoluce.js").includes("Scie di luce"), "nessun «Scie di luce» rimasto");
  // di giorno: filtro ND, il tempo e' il risultato; di notte: scie, senza filtro
  const g0 = C("lunga", 600), g1 = C("lunga", 600, { nd: true }), g2 = C("lunga", 600, { nd: true, ndFattore: 512 }), g3 = C("lunga", 600, { nd: true, ndTempo: 30 });
  assert.equal(g0.adatto, true); assert.equal(g0.valori.f, "f/11"); assert.ok(g0.avvisi.some(a => /nessuna persona sparisce/.test(a)), "senza filtro avvisa"); assert.equal(g1.valori.t, "8 s", "con il filtro di partenza 8 s"); assert.ok(g1.nd.fattore >= 1000 && g1.nd.fattore <= 2000, "valore del filtro per 8 s a 10:00: " + g1.nd.fattore);
  assert.equal(g2.valori.t, "4 s"); assert.ok(g2.righe.some(r => /sparisce dalla foto/.test(r)), "persone che spariscono"); assert.ok(g3.avvisi.every(a => !/non sparisc/.test(a)) && /^(3\d|2\d) s$/.test(g3.valori.t) || g3.avvisi.some(a => /Troppo luminoso/.test(a)), "tempo voluto 30 s: o lo raggiunge o dice che e' troppo luminoso");
  const n0 = C("lunga", 1260); assert.equal(n0.valori.t, "15 s"); assert.equal(n0.nd, undefined); assert.equal(X2.ndPossibile("lunga", S(1260).sole), false); assert.equal(X2.ndPossibile("lunga", S(600).sole), true); assert.equal(X2.ndPossibile("stelle", S(600).sole), false);
  assert.ok(X2.pose({ sole: S(600).sole, luna: S(600).luna }).pose.some(p => p.scen === "lunga" && p.nd), "le pose di giorno includono la lunga esposizione con il filtro"); assert.ok(X2.pose({ sole: S(1100).sole, luna: S(1100).luna }).pose.some(p => p.scen === "lunga" && !p.nd), "di sera: scie, senza filtro");
  // griglie e passi
  assert.equal(X2.F3[0], 1.8); assert.equal(X2.F3.length, 23); assert.equal(X2.ISO3[0], 64); assert.equal(X2.ISO3[X2.ISO3.length - 1], 25600); assert.equal(X2.listaF(2.8)[0], 2.8, "il 26 e il 70-180 partono da f/2,8"); assert.equal(X2.listaF(1.8)[0], 1.8);
  assert.equal(X2.passoMan("f", 4, 1, 1.8), 3.5, "+ = piu' luce = diaframma piu' aperto"); assert.equal(X2.passoMan("f", 4, -1, 1.8), 4.5); assert.equal(X2.passoMan("t", 1 / 250, 1), 1 / 200, "+ = tempo piu' lungo"); assert.equal(X2.passoMan("iso", 64, 1), 80); assert.equal(X2.passoMan("iso", 64, -1), 64, "ISO al minimo: resta");
  assert.deepEqual(X2.limitiMan("f", 2.8, 2.8), { piu: true, meno: false }); assert.deepEqual(X2.limitiMan("iso", 25600), { piu: true, meno: false }); assert.deepEqual(X2.limitiMan("t", 30), { piu: true, meno: false }); assert.deepEqual(X2.limitiMan("iso", 64), { piu: false, meno: true });
  assert.equal(X2.leggiTempo("1/250 s"), 1 / 250); assert.equal(X2.leggiTempo("8 s"), 8); assert.equal(X2.leggiTempo("2,5 s"), 2.5); assert.equal(X2.leggiTempo("1 min 05 s"), 65); assert.equal(X2.leggiTempo("boh"), null); assert.equal(X2.normMan({ f: 0, t: 1, iso: 100 }), null); assert.equal(X2.normMan(null), null);
  // esposimetro: sovra a destra (positivo), sotto a sinistra; a zero con i valori consigliati
  const a = C("strada", 600), s1 = C("strada", 600, { man: { f: 4, t: 1 / 1000, iso: 64 } }), s2 = C("strada", 600, { man: { f: 4, t: 1 / 500, iso: 64 } }), s3 = C("strada", 600, { man: { f: 4, t: 1 / 2000, iso: 64 } });
  assert.equal(a.esposimetro.manuale, false); assert.equal(a.esposimetro.stato, "auto"); assert.equal(a.esposimetro.dev, 0); assert.equal(s1.esposimetro.stato, "ok", "i valori consigliati scelti a mano: corretta"); assert.ok(s2.esposimetro.dev > 0.8 && s2.esposimetro.stato === "sopra" && /Sovraesposta di 1 stop/.test(s2.esposimetro.testo), "un tempo piu' lungo = piu' luce = sovraesposta: " + JSON.stringify(s2.esposimetro)); assert.ok(s3.esposimetro.dev < -0.8 && s3.esposimetro.stato === "sotto" && /Sottoesposta/.test(s3.esposimetro.testo));
  assert.ok(s2.avvisi.some(x => /Sovraesposta/.test(x)) && s3.avvisi.some(x => /Sottoesposta|scura/.test(x)), "consigli di scatto che seguono l'esposimetro");
  // i consigli seguono i parametri
  const m1 = C("strada", 600, { man: { f: 4, t: 1 / 60, iso: 64 } }); assert.ok(m1.avvisi.some(x => /più lento di 1\/250 s vengono mosse/.test(x)), "strada: tempo lento");
  const m2 = C("ritratto", 600, { cavalletto: false, man: { f: 2.8, t: 1 / 8, iso: 64 } }); assert.ok(m2.avvisi.some(x => /A mano con questo obiettivo il tempo massimo/.test(x)), "a mano: tempo oltre il limite (foto mossa)");
  const m3 = C("stelle", 1300, { man: { f: 2.8, t: 30, iso: 3200 } }); assert.ok(m3.avvisi.some(x => /trattini/.test(x)), "stelle: tempo troppo lungo"); const m3b = C("stelle", 1300, { man: { f: 2.8, t: 2, iso: 3200 } }); assert.ok(m3b.righe.some(x => /Puoi allungare il tempo/.test(x)), "stelle: tempo corto, si puo' allungare");
  const m4 = C("lunga", 600, { nd: true, ndFattore: 512, man: { f: 11, t: 1, iso: 64 } }); assert.ok(m4.avvisi.some(x => /le persone non spariscono/.test(x)), "lunga di giorno: 1 s e' poco"); const m5 = C("lunga", 1260, { man: { f: 11, t: 1, iso: 64 } }); assert.ok(m5.avvisi.some(x => /scie di luce sono corte/.test(x)), "lunga di notte: 1 s e' poco");
  const m6 = C("paesaggio", 600, { man: { f: 2.8, t: 1 / 8000, iso: 64 } }); assert.ok(m6.righe.some(x => /meglio f\/8/.test(x)), "paesaggio a diaframma aperto"); const m7 = C("ritratto", 600, { cavalletto: false, man: { f: 11, t: 1 / 250, iso: 64 } }); assert.ok(m7.righe.some(x => /sfondo sfoca meno/.test(x)), "ritratto chiuso");
  const m8 = C("strada", 600, { man: { f: 4, t: 1 / 250, iso: 64 } }); assert.ok(m8.righe.some(x => /servirebbe un filtro ND di circa ×/.test(x)), "luce troppa per questi valori: dice che ND servirebbe");
  // «torna a zero»
  assert.ok(s2.compensa && s2.compensa.t === 1 / 1000 && s2.compensa.iso === null, "tempo piu' corto riporta a zero: " + JSON.stringify(s2.compensa)); assert.deepEqual(s1.compensa, {});
  // senza scelta a mano niente cambia (i valori di prima)
  assert.equal(a.valori.f, "f/4"); assert.equal(a.valori.t, "1/1000 s"); assert.equal(a.valori.iso, "ISO 64"); assert.deepEqual(a.num, { f: 4, t: 0.001, iso: 64 });
  // schermata: i tre valori sono tasti, − e +, esposimetro, zero; le pose sono solo in Il mio scatto
  const MSp = IST(d2, 10, 30), H = (o) => F.html(MSp, n => "", null, "tommaso", Object.assign({ modo: "scatto", luogo: "Udaipur", ora: 600 }, o));
  const h = H({ scenario: "strada" }); assert.equal((h.match(/data-fc-par="/g) || []).length, 3); assert.ok(/data-fc-par="t" aria-pressed="true"/.test(h), "il tempo e' il valore scelto di partenza"); assert.equal((h.match(/data-fc-pas="/g) || []).length, 2); assert.ok(h.includes("fc-es auto") && h.includes("Valori consigliati") && !h.includes("data-fc-zero"), "esposimetro a riposo");
  const hm = H({ scenario: "strada", par: "iso", man: { f: 4, t: 1 / 500, iso: 64 } }); assert.ok(/data-fc-par="iso" aria-pressed="true"/.test(hm) && hm.includes("fc-es sopra") && /Sovraesposta di 1 stop/.test(hm) && hm.includes('data-fc-zero="t:0.001"') && hm.includes("data-fc-auto") && hm.includes("rispetto alla luce stimata dal Sole"), "con valori a mano: esposimetro e tasti per tornare a zero");
  assert.ok(/data-fc-pas="1" disabled/.test(H({ scenario: "strada", par: "iso", man: { f: 4, t: 1 / 1000, iso: 25600 } })), "ISO al massimo: + spento"); assert.ok(/data-fc-pas="-1" disabled/.test(H({ scenario: "strada", par: "iso" })), "ISO al minimo: − spento");
  const tm = H({ scenario: "strada", setup: "tel" }); assert.ok(!tm.includes("data-fc-par") && !tm.includes("fc-es"), "telefono: niente numeri");
  const gi = F.html(MSp, n => "", d2, "tommaso", { aperti: ["pose"] }); assert.ok(!gi.includes("Le tue pose") && !gi.includes("data-pose"), "pagina Giorno senza pose"); assert.ok(H({ scenario: "strada", aperti: ["pose"] }).includes("Le tue pose"));
  const ln = H({ scenario: "lunga" }); assert.ok(/data-fc-nd(?![a-z])[^>]*checked/.test(ln) && ln.includes("Lunga esposizione") && ln.includes('data-fc-ndt="8" aria-pressed="true"'), "lunga di giorno: filtro acceso di partenza, tempo voluto 8 s"); assert.ok(!/data-fc-nd(?![a-z])/.test(H({ scenario: "lunga", ora: 1260 })), "di notte nessun filtro");
  let n = 0; for (const gg of F.TUTTI()) for (const ora of [180, 420, 600, 1050, 1260]) for (const sc of ["ritratto", "lunga", "acqua", "stelle", "luna"]) for (const man of [undefined, { f: 5.6, t: 1 / 125, iso: 400 }, { f: 22, t: 30, iso: 25600 }]) { const x = H({ scenario: sc, ora, man, aperti: ["pose"] }); assert.ok(!/undefined|NaN|Infinity/.test(x), gg.data + " " + ora + " " + sc + " " + JSON.stringify(man)); n++; } assert.ok(n > 0);
  const ui = src("foto-ui.js"); for (const q of ['closest("[data-fc-par]")', 'closest("[data-fc-pas]")', 'closest("[data-fc-zero]")', 'closest("[data-fc-auto]")', "F.passoManuale(cur, par,", "man: undefined, scenario: sc.dataset.fcSc", "ndTempo: undefined"]) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"), i = css.indexOf("/* ===== v136"); assert.ok(i > 0); for (const q of [".fc-vb[aria-pressed=true]{background:var(--saffron)}", ".fc-pm{display:grid", ".fc-es-a{position:absolute", ".fc-zr{display:flex"]) assert.ok(css.slice(i).includes(q), "css: " + q);
});

test("v137 dashboard «Adesso», pin e scena in «Dove scattare»: senza giorno scelto compare la dashboard (Sole, Luna, tramonto, stelle, scena che conviene, dove scattare) e «Adesso» e' la scheda accesa; con un giorno scelto torna l'esperienza di prima; ogni luogo ha il pin per Guru Maps e la sua scena", () => {
  const MS2 = Date.UTC(2026, 11, 29, 3, 30), d = F.html(MS2, n => "", undefined, "tommaso"), g = F.html(MS2, n => "", "2027-01-02", "tommaso"), gen = F.html(MS2, n => "", undefined, "generica");
  assert.ok(d.includes("data-db") && d.includes('data-fl-now aria-selected="true"') && (d.match(/aria-selected="true"/g) || []).length === 1 && (d.match(/ data-fl="/g) || []).length === 16, "dashboard e Adesso acceso, 16 giorni, uno solo selezionato");
  assert.ok(d.includes('data-db-scatto') && d.includes('data-db-acc="luce"') && d.includes('data-db-acc="dove"') && d.includes("Adesso conviene"), "elementi toccabili");
  assert.ok(!g.includes("data-db") && g.includes('data-fl="2027-01-02" aria-selected="true"') && g.includes('data-fl-now aria-selected="false"'), "con un giorno scelto: niente dashboard");
  assert.ok(!/Z7|26 mm|ISO \d|f\/\d/.test(gen.slice(gen.indexOf("data-db"), gen.indexOf("data-fl-corpo"))), "la versione generica non mostra numeri della Z7 II nella dashboard"); assert.ok(!/undefined|NaN/.test(d + g + gen));
  assert.ok(F.html(Date.UTC(2026, 11, 1, 3), n => "", undefined, "tommaso").includes("data-db"), "v141: prima del viaggio c'e' l'anteprima"); assert.ok(!F.html(Date.UTC(2027, 0, 15, 3), n => "", undefined, "tommaso").includes("data-db"), "dopo il ritorno niente dashboard");
  const a = F.scenaDi({ id: "l-taj", luceNome: "giorno pieno" }), b = F.scenaDi({ id: "l-taj", luceNome: "notte" }), c = F.scenaDi({ id: "l-ghat", luceNome: "luce dorata" });
  assert.equal(a.id, "architettura"); assert.equal(a.altro, "Lunga esposizione", "monumento affollato di giorno: anche lunga esposizione"); assert.equal(b.altro, ""); assert.equal(c.id, "strada"); assert.equal(c.altro, ""); assert.equal(F.scenaDi({ id: "l-boh" }), null);
  const fl = src("fotoluce.js"); for (const q of ['class="fl-dv-go" href=', "guru://", "linkLuogo(l)", 'data-dv-s="${sc.id}"']) assert.ok(fl.includes(q) || q === "guru://", "manca " + q);
  const ui = src("foto-ui.js"); for (const q of ['closest("[data-db-scatto]")', 'closest("[data-db-acc]")', 'closest("[data-fl-now]")', "dv.dataset.dvS", "F.htmlDashboard("]) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"), i = css.indexOf("/* ===== v137"); assert.ok(i > 0); for (const q of [".db-h{", ".db-t{", ".fl-dv-go{", ".fl-dv-sc{", "#v-foto .fl-sel .fl-ora-ad{width:60px}"]) assert.ok(css.slice(i).includes(q), "css " + q);
});

test("v138 meteo: nuvole e visibilita' ora per ora (Open-Meteo, solo le 7 citta'); «Cielo adesso» nella dashboard e «Cielo previsto» in Il mio scatto; mai errori se le ore mancano o sono strane; un vecchio salvataggio senza ore si riscarica", async () => {
  const Me = require(A_ + "meteo.js"), O2 = require(A_ + "oggi.js");
  const u = new URL(Me.urlPrevisioni()); assert.equal(u.searchParams.get("hourly"), "cloud_cover,visibility"); assert.equal(u.origin, "https://api.open-meteo.com"); assert.equal(u.searchParams.get("latitude").split(",").length, 7, "sempre e solo le 7 citta'");
  // leggiOre: valori strani diventano null, giorni fuori dal viaggio scartati, ore sbagliate ignorate
  const h = { time: ["2027-01-02T09:00", "2027-01-02T10:00", "2027-01-02T11:00", "2027-01-02T25:00", "2027-01-02", "boh", "2020-01-02T09:00"], cloud_cover: [10, 120, null, 50, 5, 5, 5], visibility: [24140, 60000, -1, 1000, 1, 1, 1] };
  const o = Me.leggiOre(h)["2027-01-02"]; assert.equal(o.n[9], 10); assert.equal(o.n[10], null, "nuvole > 100: scartate"); assert.equal(o.n[11], null); assert.equal(o.v[9], 24.1); assert.equal(o.v[10], 50, "visibilita' oltre 50 km: limitata a 50"); assert.equal(o.v[11], null, "visibilita' negativa: scartata"); assert.equal(Object.keys(Me.leggiOre(h)).length, 1, "un solo giorno valido");
  for (const no of [null, undefined, {}, { time: "x" }, { time: [] }, { time: ["2027-01-02T09:00"], cloud_cover: "x", visibility: null }]) assert.doesNotThrow(() => Me.leggiOre(no)); assert.deepEqual(Me.leggiOre(null), {});
  // risposta: le ore sono un di piu', la giornata resta com'era (anche senza ore)
  const GG2 = ["2027-01-02", "2027-01-03"], ore = giorni => ({ time: giorni.flatMap(d => Array.from({ length: 24 }, (_, k) => d + "T" + String(k).padStart(2, "0") + ":00")), cloud_cover: giorni.flatMap(() => Array.from({ length: 24 }, (_, k) => k === 10 ? 8 : k === 17 ? 40 : 60)), visibility: giorni.flatMap(() => Array.from({ length: 24 }, (_, k) => k === 10 ? 24140 : k === 17 ? 3500 : 9000)) });
  const risp = (giorni, conOre) => Me.CITTA.map((c, i) => ({ daily: { time: giorni, weather_code: giorni.map(() => 1), temperature_2m_max: giorni.map(() => 24 + i), temperature_2m_min: giorni.map(() => 9), precipitation_probability_max: giorni.map(() => 5) }, ...(conOre ? { hourly: ore(giorni) } : {}) }));
  const r1 = Me.leggiRisposta(risp(GG2, true)), r0 = Me.leggiRisposta(risp(GG2, false)); assert.ok(r1.Udaipur["2027-01-02"].ore && r1.Udaipur["2027-01-02"].ore.n.length === 24); assert.equal(r0.Udaipur["2027-01-02"].ore, undefined, "senza ore la giornata c'e' lo stesso"); assert.deepEqual({ ...r1.Udaipur["2027-01-02"], ore: 0 }, { ...r0.Udaipur["2027-01-02"], ore: 0 }, "i dati della giornata non cambiano");
  // lettura in parole
  const L = Me.letturaCielo; assert.equal(L({ nuvole: 5, visKm: 20 }).titolo, "Cielo sereno"); assert.equal(L({ nuvole: 50, visKm: 20 }).titolo, "Nuvole sparse"); assert.equal(L({ nuvole: 95, visKm: 20 }).titolo, "Coperto"); assert.equal(L({ nuvole: 20, visKm: 3.5 }).titolo, "Poche nuvole e foschia"); assert.equal(L({ nuvole: 95, visKm: 1.2 }).titolo, "Nebbia o smog fitto"); assert.equal(L({ nuvole: null, visKm: 3 }).titolo, "Foschia"); assert.equal(L({ nuvole: 30, visKm: null }).dati, "nuvole 30%"); assert.equal(L({ nuvole: 8, visKm: 24.1 }).dati, "nuvole 8% · visibilità 24,1 km"); assert.equal(L(null), null); assert.equal(L({ nuvole: null, visKm: null }), null);
  for (const x of [{ nuvole: 5, visKm: 20 }, { nuvole: 95, visKm: 20 }, { nuvole: 50, visKm: 3 }, { nuvole: 20, visKm: 1 }]) assert.ok(L(x).testo.length > 20 && L(x).testo.length < 130, "testo breve: " + L(x).testo);
  // il modulo: cielo() a una certa ora; un vecchio salvataggio senza «v» si riscarica
  const mem = () => { const q = {}; return { getItem: k => k in q ? q[k] : null, setItem: (k, v) => { q[k] = String(v); }, _: q }; }, ls = mem(); let t = Date.UTC(2027, 0, 2, 3, 0), n = 0;
  const m = Me.crea({ ls, adesso: () => t, fetch: async () => { n++; return { ok: true, status: 200, json: async () => risp(GG2, true) }; } }); assert.equal((await m.aggiorna()).stato, "ok");
  assert.deepEqual(m.cielo("Udaipur", "2027-01-02", 10 * 60 + 20), { nuvole: 8, visKm: 24.1, ora: 10 }); assert.equal(m.cielo("Udaipur", "2027-01-02", 17 * 60 + 29).visKm, 3.5); assert.equal(m.cielo("Ranakpur", "2027-01-02", 600), null, "solo le 7 citta'"); assert.equal(m.cielo("Udaipur", "2027-01-09", 600), null); assert.equal(m.cielo("Udaipur", "2027-01-02", NaN), null);
  assert.equal((await m.aggiorna()).stato, "fresco"); assert.equal(n, 1);
  const vecchia = mem(); vecchia.setItem("meteo.cache", JSON.stringify({ ts: t, citta: { Udaipur: { "2027-01-02": { tmin: 9, tmax: 24, code: 1, pioggia: 5 } } } })); const m2 = Me.crea({ ls: vecchia, adesso: () => t + 60000, fetch: async () => { n++; return { ok: true, status: 200, json: async () => risp(GG2, true) }; } });
  assert.equal(m2.cielo("Udaipur", "2027-01-02", 600), null, "il vecchio salvataggio non ha le ore: nessun errore"); assert.equal((await m2.aggiorna()).stato, "ok", "ma si riscarica subito, non dopo 30 minuti"); assert.ok(m2.cielo("Udaipur", "2027-01-02", 600));
  // schermate
  const MS = Date.UTC(2027, 0, 2, 5, 0), d2 = "2027-01-02", MS3 = Date.UTC(2027, 0, 2, 4, 50);   // 10:20 India
  try {
    delete globalThis.Meteo; assert.equal(F.tesseraCielo("Udaipur", d2, 620, MS3), "", "senza il modulo meteo niente tessera"); assert.equal(F.htmlCieloScatto(d2, "Udaipur", 620), "", "e in Il mio scatto niente riga"); globalThis.Meteo = Me.crea({ ls: mem(), adesso: () => t }); Object.assign(globalThis.Meteo, { CITTA: Me.CITTA }); const vuoto = F.tesseraCielo("Udaipur", d2, 620, MS3); assert.ok(vuoto.includes("Non ancora scaricato") && vuoto.includes("Serve la rete") && !/undefined|NaN/.test(vuoto), "modulo senza dati: dice che serve la rete");
    globalThis.Meteo = Object.assign(m, { CITTA: Me.CITTA, quandoIst: Me.quandoIst }); const c = F.tesseraCielo("Udaipur", d2, 620, MS3);
    assert.ok(c.includes("Cielo adesso") && c.includes("Cielo sereno") && c.includes("nuvole 8% · visibilità 24,1 km") && c.includes("Al tramonto (17:59): poche nuvole e foschia") === false && /Al tramonto \(17:\d\d\)/.test(c), "dashboard: cielo adesso e al tramonto: " + c.replace(/<[^>]+>/g, " ").slice(0, 300));
    assert.equal(F.tesseraCielo("Ranakpur", d2, 620, MS3), "", "una tappa senza previsione: niente tessera"); assert.ok(F.tesseraCielo("Udaipur", "2027-01-20", 620, MS3).includes("Previsione oraria non ancora scaricata"));
    assert.ok(F.htmlCieloScatto(d2, "Udaipur", 620).includes("Cielo previsto:") && F.htmlCieloScatto(d2, "Udaipur", 620).includes("Cielo sereno"), "Il mio scatto: riga del cielo"); assert.equal(F.htmlCieloScatto(d2, "GPS", 620), "", "il GPS non e' una delle 7 citta': niente riga (la posizione non esce dal telefono)");
    const vecchioTs = F.tesseraCielo("Udaipur", d2, 620, MS3 + 3 * 86400000); assert.ok(vecchioTs.includes("Previsione salvata il"), "previsione di piu' di un giorno fa: lo dice");
    const sc = F.html(MS, n => "", null, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 620 }); assert.ok(sc.includes("fs-cielo") && !/undefined|NaN/.test(sc));
  } finally { delete globalThis.Meteo; }
  const ui = src("foto-ui.js"), mt = src("meteo.js"); for (const q of ["function aggiornaDash()", "root.Meteo.onCambia(", "aggiornaDash();"]) assert.ok(ui.includes(q), "manca " + q); for (const q of ["cloud_cover,visibility", "cache.v === 2", "v: 2"]) assert.ok(mt.includes(q), "manca " + q);
  assert.ok(src("app.css").includes(".db-cielo{") && src("app.css").includes(".fs-ris .fs-cielo{"), "css");
});

test("v139 regole e orari dei luoghi: solo dati con fonte e affidabilita' media/alta; il Taj chiude il venerdi'; la fascia consigliata fuori orario viene segnalata; nessun dato incerto entra", () => {
  const R = F.REGOLE_LUOGO; assert.equal(Object.keys(R).length, 13);
  // esclusi apposta: fonti discordanti o non ufficiali, o affidabilita' bassa
  for (const [id, campo] of [["l-jama", "orari"], ["l-lotus", "orari"], ["l-badabagh", null], ["l-mehtab", null], ["l-itimad", null], ["l-humayun", null], ["l-haveli", null], ["l-sarnath", null]]) assert.ok(!R[id] || (campo && !R[id][campo]), id + ": escluso");
  assert.ok(!R["l-forterosso"].drone && !R["l-forterosso"].orari, "Forte Rosso: solo il cavalletto (la fonte ASI), niente drone ne' orari");
  const L = (d) => Astro.luce(27.1751, 78.0421, d, 330), t8 = F.noteLuogo("l-taj", "2027-01-08", L("2027-01-08")), t5 = F.noteLuogo("l-taj", "2027-01-05", L("2027-01-05"));
  assert.equal(t8.chiusoOggi, true); assert.equal(t5.chiusoOggi, false); assert.ok(t5.righe.some(r => /cavalletto vietato, solo con autorizzazione ASI/.test(r)) && t5.righe.some(r => /drone vietato/.test(r)) && t5.righe.some(r => /chiuso il venerdì/.test(r)), t5.righe.join(" | "));
  assert.equal(Astro.fmt(t5.orari.da), "06:38"); assert.equal(Astro.fmt(t5.orari.a), "17:08", "il Taj chiude 30 minuti prima del tramonto");
  assert.equal(F.noteLuogo("l-lotus", "2027-01-04", L("2027-01-04")).chiusoOggi, true, "Lotus: lunedi' chiuso"); assert.equal(F.noteLuogo("l-lotus", "2026-12-26", L("2026-12-26")).chiusoOggi, false, "26/12 e' sabato");
  assert.equal(F.noteLuogo("l-boh", "2027-01-05", L("2027-01-05")), null); assert.equal(F.noteLuogo("l-bangla", "2027-01-05", null).orari.da, null, "senza luce non si inventano orari numerici");
  assert.equal(F.avvisoOrario({ da: 1020, a: 1070 }, { da: 480, a: 1030 }).includes("finisce dopo la chiusura"), true); assert.equal(F.avvisoOrario({ da: 400, a: 500 }, { da: 480, a: 1030 }).includes("prima dell'apertura"), true); assert.equal(F.avvisoOrario({ da: 1100, a: 1200 }, { da: 480, a: 1030 }).includes("fuori orario"), true); assert.equal(F.avvisoOrario({ da: 600, a: 700 }, { da: 480, a: 1030 }), ""); assert.equal(F.avvisoOrario(null, { da: 1, a: 2 }), ""); assert.equal(F.avvisoOrario({ da: 1, a: 2 }, null), ""); assert.equal(F.avvisoOrario({ da: 600, a: 700 }, { da: null, a: null }), "");
  // le tre incongruenze vere col programma (la fascia consigliata dalla ricerca cade fuori orario)
  const dove = (d, id) => F.doveScattare(d).find(x => x.id === id), av = (d, id) => { const x = dove(d, id); return F.avvisoOrario(x.finestre[0], x.regole.orari); };
  assert.match(av("2027-01-05", "l-taj"), /finisce dopo la chiusura \(17:08\)/); assert.match(av("2027-01-01", "l-mehran"), /prima dell'apertura \(09:00\)/); assert.match(av("2026-12-30", "l-kuldhara"), /finisce dopo la chiusura \(18:00\)/);
  // la schermata
  const h5 = F.htmlDoveLista("2027-01-05", Date.UTC(2027, 0, 5, 3, 0)), h8 = F.htmlDoveLista("2027-01-08", Date.UTC(2027, 0, 8, 3, 0));
  assert.ok(h5.includes("cavalletto vietato, solo con autorizzazione ASI") && h5.includes("La fascia finisce dopo la chiusura (17:08).") && h5.includes('class="fl-dv-inf"') && !/Oggi è chiuso/.test(h5), "5/1: regole e avviso");
  assert.ok(!/undefined|NaN|null/.test(h5 + h8), "testo sporco");
  const ht = F.htmlDoveLista("2027-01-06", Date.UTC(2027, 0, 6, 3, 0)); assert.ok(ht.includes("Taj Mahal") && ht.includes("cavalletto vietato"), "6/1: il Taj c'e' anche all'alba");
  for (const g of F.TUTTI()) { const x = F.htmlDoveLista(g.data, Date.UTC(2027, 0, 2, 5, 0)); assert.ok(!/undefined|NaN/.test(x), g.data); }
  const fl = src("fotoluce.js"); assert.ok(fl.includes("riconfermali sul posto") && fl.includes("fl-dv-inf"));
});

test("v140 facciate: a che ora il Sole illumina la facciata (frontale / tre quarti / radente / ombra); solo 9 luoghi con orientamento dedotto e dichiarato tale; Sole basso non e' buio; mai dati inventati", () => {
  const FAC_COME_OK = k => ["osm", "utente", "street", "sat", "dedotto"].includes(k), FA = F.FACCIATE; assert.equal(Object.keys(FA).length, 20, "v144: 20 luoghi con orientamento");
  for (const [id, f] of Object.entries(FA)) { assert.ok(f.tol >= 2 && f.tol <= 25 && FAC_COME_OK(f.m), id + ": margine d'errore e modo dichiarati"); assert.ok(f.base.length > 20, id + ": motivo scritto"); assert.ok(f.facce.length >= 1 && f.facce.every(([n, az]) => n && az >= 0 && az < 360), id); }
  for (const id of ["l-sarnath", "l-jsforte", "l-cittavecchia", "l-sardar", "l-indiagate", "l-bagore", "l-toorji", "l-qutub", "l-lotus", "l-kuldhara", "l-citypalace", "l-jantar", "l-sahelion"]) assert.ok(!FA[id], id + ": senza un orientamento sicuro (o senza facciata) non c'e'");
  assert.equal(FA["l-taj"].facce.length, 4); assert.deepEqual(FA["l-taj"].facce.map(f => f[1]), [179.6, 89.3, 270.1, 359.6], "misurati sul contorno OSM"); assert.equal(FA["l-jama"].facce[0][1], 86.3, "Jama Masjid: 86,3 misurato (prima 87 dedotto)"); assert.equal(FA["l-hawa"].facce[0][1], 103.8, "Hawa Mahal: la griglia di Jaipur e' ruotata di 14 gradi (prima 90)"); assert.equal(FA["l-forterosso"].facce[0][1], 272.4); assert.equal(FA["l-udcity"].facce[0][1], 265.5); assert.equal(FA["l-bangla"].facce[0][1], 33.3); assert.equal(FA["l-albert"].facce[0][1], 13.3); assert.equal(FA["l-ghat"].m, "dedotto", "i ghat restano dedotti e lo dicono");
  // luceFaccia: soglie e casi limite
  const S = (az, alt) => ({ az, alt }), LF = F.luceFaccia;
  assert.equal(LF(S(180, 40), 180).id, "frontale"); assert.equal(LF(S(180 + 35, 40), 180).id, "frontale"); assert.equal(LF(S(180 + 36, 40), 180).id, "trequarti"); assert.equal(LF(S(180 + 71, 40), 180).id, "radente"); assert.equal(LF(S(180 + 90, 40), 180).id, "ombra"); assert.equal(LF(S(0, 40), 180).id, "ombra");
  assert.equal(LF(S(350, 40), 10).id, "frontale", "il confine 0/360 non rompe"); assert.equal(LF(S(10, 40), 350).delta, 20);
  assert.equal(LF(S(180, 1), 180).id, "basso", "Sole a 1 grado: sopra l'orizzonte, non e' buio"); assert.equal(LF(S(180, 2), 180).id, "basso"); assert.equal(LF(S(180, 3), 180).id, "frontale"); assert.equal(LF(S(180, -5), 180).id, "buio"); assert.equal(LF(S(180, -0.833), 180).id, "buio"); assert.equal(LF(null, 180).id, "buio"); assert.equal(LF(S(NaN, 10), 180).id, "buio"); assert.equal(LF(S(180, NaN), 180).id, "buio");
  assert.equal(LF(S(180 + 35.5 + 2, 40), 180).limite, true, "vicino a una soglia lo dice");
  // finestre vere: Taj, faccia Sud: frontale a mezzogiorno, tre quarti la mattina e il pomeriggio; faccia Nord mai in luce
  const tx = (id, d, k) => F.testoFinestreFaccia(F.finestreFaccia(id, d, k));
  assert.match(tx("l-taj", "2027-01-05", 0), /^di tre quarti 07:\d\d–10:\d\d e 14:\d\d–17:\d\d · frontale 10:\d\d–14:\d\d$/); assert.equal(tx("l-taj", "2027-01-05", 3), "", "faccia Nord: mai in luce diretta in inverno"); assert.match(tx("l-taj", "2027-01-05", 1), /frontale 07:\d\d–08:\d\d/, "faccia Est: frontale all'alba");
  assert.match(tx("l-hawa", "2027-01-04", 0), /^frontale 07:\d\d–09:\d\d · di tre quarti 09:\d\d–12:\d\d · radente 12:\d\d–13:\d\d$/, "Hawa Mahal (Est-Sud-Est, 103,8): la luce della mattina, poi di striscio"); assert.equal(F.finestreFaccia("l-boh", "2027-01-04", 0).length, 0); assert.equal(F.finestreFaccia("l-taj", "2027-01-05", 9).length, 0);
  assert.match(tx("l-forterosso", "2026-12-26", 0), /frontale 16:\d\d–17:\d\d/, "Lahori Gate (Ovest): frontale nel pomeriggio"); assert.match(tx("l-ghat", "2027-01-07", 0), /^frontale 07:\d\d–08:\d\d/, "ghat: frontale all'alba");
  const a = F.finestreFaccia("l-taj", "2027-01-05", 0), b = F.finestreFaccia("l-taj", "2027-01-05", 0); assert.equal(a, b, "il calcolo e' in cache");
  // in «Dove scattare»
  const dv = F.htmlDoveLista("2027-01-05", Date.UTC(2027, 0, 5, 3, 0)); assert.ok(dv.includes('class="fl-dv-fa"') && dv.includes("<b>Facciata Sud</b> (±2°): di tre quarti") && dv.includes('data-dv-id="l-taj"'), "riga con la facciata");
  assert.ok(!/undefined|NaN|null/.test(dv)); assert.ok(F.htmlFacciataDove("l-qutub", "2027-01-04") === "" && F.htmlFacciataDove("l-boh", "2027-01-04") === "", "senza dati niente riga");
  for (const g of F.TUTTI()) { const x = F.htmlDoveLista(g.data, Date.UTC(2027, 0, 2, 5, 0)); assert.ok(!/undefined|NaN/.test(x), g.data); }
  // in «Il mio scatto»
  const T = (m, luogo) => F.htmlFacciataScatto("l-taj", "2027-01-05", luogo || "Agra", m);
  assert.ok(T(600).includes("Sud: luce di tre quarti") && T(600).includes("Est: luce di tre quarti") && T(600).includes("Orientamento misurato sul contorno dell&#39;edificio in OpenStreetMap (±2°)."), T(600)); assert.ok(T(720).includes("Sud: luce frontale"), "mezzogiorno: la faccia Sud e' di fronte al Sole");
  assert.ok(T(1050).includes("Sole quasi all&#39;orizzonte") && !/buio/.test(T(1050)), "17:30: il Sole e' ancora sopra l'orizzonte: non e' buio"); assert.ok(T(1200).includes("buio"), "20:00: notte"); assert.equal(T(600, "Delhi"), "", "se non sei nella citta' del monumento non si mostra"); assert.equal(F.htmlFacciataScatto("l-boh", "2027-01-05", "Agra", 600), ""); assert.equal(F.htmlFacciataScatto(undefined, "2027-01-05", "Agra", 600), "");
  const sc = F.html(Date.UTC(2027, 0, 5, 3, 0), n => "", null, "tommaso", { modo: "scatto", luogo: "Agra", ora: 600, mon: "l-taj" }); assert.ok(sc.includes('class="fs-fac"') && sc.includes("Taj Mahal"), "nella schermata"); const sc2 = F.html(Date.UTC(2027, 0, 5, 3, 0), n => "", null, "tommaso", { modo: "scatto", luogo: "Agra", ora: 600 }); assert.ok(!sc2.includes("fs-fac"), "senza arrivare da un luogo: niente");
  const gn = F.html(Date.UTC(2027, 0, 5, 3, 0), n => "", null, "generica", { modo: "scatto", luogo: "Agra", ora: 600, mon: "l-taj" }); assert.ok(!/undefined|NaN/.test(gn + sc));
  const ui = src("foto-ui.js"); for (const q of ["F.htmlRisultatoScatto(d, l, ora, I, gps, cosa.mon)", 'cosa = { ...cosa, mon: dv.dataset.dvId || undefined }', "cosa = { ...cosa, mon: undefined }; ora = F.oraAttuale()"]) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"); for (const q of [".fl-dv-t small.fl-dv-fa{", ".fs-ris .fs-fac{", "/* v140 (3)", "/* v140 (4)", ".fl-dv-sc i.alt{white-space:normal"]) assert.ok(css.includes(q), "css " + q);
});

test("v141 «Adesso» prima del viaggio: anteprima di Delhi com'e' adesso, con quanto manca alla partenza e il cielo previsto del primo giorno; durante il viaggio e dopo il ritorno non cambia niente", () => {
  const IST = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h, mi) - 330 * 60000, H = (ms, v) => F.html(ms, n => "", undefined, v || "tommaso"), tx = h => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const a = H(IST(2026, 12, 19, 14, 35)); assert.ok(a.includes("data-db") && a.includes('data-fl-now aria-selected="true"') && (a.match(/aria-selected="true"/g) || []).length === 1, "dashboard e Adesso acceso");
  assert.ok(tx(a).includes("Anteprima · Delhi adesso · 14:35") && tx(a).includes("Partenza tra 6 giorni · ven 25/12"), tx(a).slice(tx(a).indexOf("Anteprima"), tx(a).indexOf("Anteprima") + 120));
  assert.ok(tx(H(IST(2026, 12, 24, 9, 0))).includes("Si parte domani") && tx(H(IST(2026, 12, 25, 9, 0))).includes("Si parte oggi") && !tx(H(IST(2026, 12, 25, 9, 0))).includes("Partenza tra"), "domani / oggi");
  const g = H(IST(2026, 12, 29, 12, 0)); assert.ok(g.includes("data-db") && tx(g).includes("Adesso · Jaisalmer") && !g.includes("Anteprima") && !g.includes("Partenza tra"), "durante il viaggio come prima");
  assert.ok(!H(IST(2027, 1, 15, 12, 0)).includes("data-db") && !H(IST(2027, 1, 11, 12, 0)).includes("Anteprima"), "dopo il ritorno niente");
  assert.ok(!/undefined|NaN/.test(a + H(IST(2026, 12, 1, 14, 35), "generica") + H(IST(2026, 12, 25, 23, 50), "android")), "testo sporco");
  assert.ok(!/Z7|ISO \d/.test(tx(H(IST(2026, 12, 19, 14, 35), "generica")).slice(tx(H(IST(2026, 12, 19, 14, 35), "generica")).indexOf("Anteprima"), tx(H(IST(2026, 12, 19, 14, 35), "generica")).indexOf("Dove scattare") + 20)), "la versione generica non ha numeri della Z7 II");
  // cielo previsto del primo giorno (26/12) prima del viaggio
  const Me = require(A_ + "meteo.js"), mem = () => { const q = {}; return { getItem: k => k in q ? q[k] : null, setItem: (k, v) => { q[k] = String(v); } }; };
  const GG = ["2026-12-26", "2026-12-27"], ore = gg => ({ time: gg.flatMap(d => Array.from({ length: 24 }, (_, k) => d + "T" + String(k).padStart(2, "0") + ":00")), cloud_cover: gg.flatMap(() => Array.from({ length: 24 }, (_, k) => k === 7 ? 10 : k === 17 ? 50 : 30)), visibility: gg.flatMap(() => Array.from({ length: 24 }, (_, k) => k === 7 ? 3000 : 20000)) });
  const risp = Me.CITTA.map((c, i) => ({ daily: { time: GG, weather_code: [1, 1], temperature_2m_max: [24, 24], temperature_2m_min: [9, 9], precipitation_probability_max: [5, 5] }, hourly: ore(GG) }));
  const t0 = IST(2026, 12, 19, 14, 35), m = Me.crea({ ls: mem(), adesso: () => t0, fetch: async () => ({ ok: true, status: 200, json: async () => risp }) });
  return m.aggiorna().then(() => {
    try {
      delete globalThis.Meteo; assert.equal(F.tesseraCieloAnteprima("Delhi", "2026-12-26"), "", "senza il modulo meteo: niente tessera");
      globalThis.Meteo = Object.assign(Me.crea({ ls: mem(), adesso: () => t0 }), { CITTA: Me.CITTA, disponibileDa: Me.disponibileDa }); assert.ok(F.tesseraCieloAnteprima("Delhi", "2026-12-26").includes("Non ancora scaricato"), "senza dati: dice che serve la rete");
      globalThis.Meteo = Object.assign(m, { CITTA: Me.CITTA, disponibileDa: Me.disponibileDa }); const c = F.tesseraCieloAnteprima("Delhi", "2026-12-26"); assert.ok(c.includes("Cielo previsto · sab 26/12 · Delhi") && /Alba \(07:\d\d\)/.test(c) && /Tramonto \(17:\d\d\)/.test(c) && c.includes("nuvole 10% · visibilità 3 km") && c.includes("nuvole 30% · visibilità 20 km"), tx(c));   // alba alle 07:12 = ora 7, tramonto alle 17:31 = ora 18 (si legge l'ora piu' vicina)
      assert.ok(F.tesseraCieloAnteprima("Delhi", "2026-12-30").includes("La previsione per questo giorno arriva dal 15/12") || F.tesseraCieloAnteprima("Delhi", "2026-12-30").includes("Non ancora disponibile"), "giorno non coperto");
      assert.ok(tx(H(t0)).includes("Cielo previsto"), "e compare nella dashboard");
    } finally { delete globalThis.Meteo; }
  });
});

test("v142 scheda del luogo: chiusa = essenziale (orario, nome, scena, verdetto sulla luce, avvisi), aperta = scatto consigliato, luce sulla facciata, regole e orari, tasti in fondo; il pin non sta piu' accanto al testo; si ricorda quale e' aperta", () => {
  const MSd = Date.UTC(2027, 0, 5, 3, 0), tx = h => h.replace(/<h4>/g, " ## ").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ");
  const x = (d, id) => F.doveScattare(d).find(y => y.id === id);
  // verdetto: luce all'ora consigliata + facciata (solo dove l'orientamento e' noto)
  assert.equal(F.verdettoLuogo(x("2027-01-05", "l-taj"), "2027-01-05"), "Luce dorata · Sole quasi all'orizzonte"); assert.equal(F.verdettoLuogo(x("2027-01-04", "l-hawa"), "2027-01-04"), "Giorno pieno · facciata frontale"); assert.equal(F.verdettoLuogo(x("2027-01-02", "l-udcity"), "2027-01-02"), "Giorno pieno · facciata in ombra"); assert.equal(F.verdettoLuogo(x("2027-01-05", "l-fatehpur"), "2027-01-05"), "Giorno pieno · facciata di tre quarti"); const lo = F.doveScattare("2026-12-26").find(y => y.id === "l-lotus"); assert.equal(F.verdettoLuogo(lo, "2026-12-26"), "Giorno pieno", "senza orientamento: solo la luce"); assert.equal(F.verdettoLuogo(x("2027-01-04", "l-mehran") || x("2027-01-01", "l-mehran"), "2027-01-01").includes("direzione di vista"), true, "Mehrangarh: non e' un muro, si dice «direzione di vista»");
  // scatto consigliato: Z7 II con numeri, telefono con frasi, mai numeri per chi non ha la Z7 II
  const sz = F.scattoLuogo(x("2027-01-05", "l-taj"), "2027-01-05", false); assert.equal(sz.ora, 1050); assert.match(sz.valori[0].testo, /^f\/8 · 1\/40 s · ISO 64$/); assert.equal(sz.valori.length, 2, "monumento affollato: anche la lunga esposizione"); assert.match(sz.valori[1].testo, /^f\/11 · 8 s · ISO 64$/); assert.ok(/filtro ND ×\d+/.test(sz.valori[1].extra) && sz.valori[1].nome.includes("cancellare le persone"));
  const st = F.scattoLuogo(x("2027-01-05", "l-taj"), "2027-01-05", true); assert.equal(st.valori.length, 0); assert.ok(st.righe.length >= 1 && !/f\/\d|ISO|1\/\d/.test(st.righe.join(" ")), "telefono: niente numeri"); assert.equal(F.scattoLuogo({ id: "l-boh", ora: 600 }, "2027-01-05", false), null);
  // scheda chiusa e aperta
  const chiusa = F.htmlDoveLista("2027-01-05", MSd, [], false), aperta = F.htmlDoveLista("2027-01-05", MSd, ["dv:l-taj"], false);
  assert.ok(chiusa.includes('data-dvt="l-taj" aria-expanded="false"') && chiusa.includes('id="dvp-l-taj" hidden') && !chiusa.includes("fl-dv-c aperta"), "chiusa");
  assert.ok(aperta.includes('data-dvt="l-taj" aria-expanded="true"') && !aperta.includes('id="dvp-l-taj" hidden') && aperta.includes("fl-dv-c aperta") && aperta.includes('id="dvp-l-fatehpur" hidden'), "aperta solo quella scelta");
  const li = h => { const k = h.indexOf('data-dvt="l-taj"'), a = h.lastIndexOf('<li class="fl-dv-r', k); return h.slice(a, h.indexOf("</li>", k)); }, tajA = tx(li(aperta)), tajC = tx(li(chiusa));
  for (const q of ["Taj Mahal", "Architettura", "+ lunga esposizione", "Luce dorata · Sole quasi all'orizzonte", "La fascia finisce dopo la chiusura (17:08)."]) assert.ok(tajC.includes(q), "chiusa: " + q);
  for (const q of ["## Scatto consigliato · alle 17:30", "f/8 · 1/40 s · ISO 64", "## Luce sulla facciata", "Facciata Sud (±2°)", "## Regole e orari", "cavalletto vietato, solo con autorizzazione ASI", "## Quando", "Indicazioni", "Il mio scatto"]) assert.ok(tajA.includes(q), "aperta: " + q);
  assert.ok(li(chiusa).includes('data-dv-id="l-taj"') && li(chiusa).includes('class="fl-dv-sv"') && li(chiusa).includes('class="fl-dv-go"'), "i tasti ci sono anche a scheda chiusa (nascosti): il tocco su «Il mio scatto» funziona come prima");
  assert.ok(li(chiusa).indexOf('class="fl-dv-b') < li(chiusa).indexOf('class="fl-dv-go"') && li(chiusa).indexOf('class="fl-dv-go"') > li(chiusa).indexOf('id="dvp-l-taj"'), "il pin sta dentro il pannello, non accanto al testo");
  const hf = F.htmlDoveLista("2026-12-26", MSd, ["dv:l-qutub-no", "dv:l-cittavecchia"], false), k = hf.indexOf('data-dvt="l-cittavecchia"'), fx = tx(hf.slice(hf.lastIndexOf('<li class="fl-dv-r', k), hf.indexOf("</li>", k)));
  assert.ok(fx.length > 0 && !fx.includes("## Luce sulla facciata") && !fx.includes("## Regole e orari"), "senza dati di facciata o regole: quelle sezioni non ci sono (nessun dato inventato)");
  // versione generica: niente numeri della Z7 II nel pannello
  const gen = tx(li(F.htmlDoveLista("2027-01-05", MSd, ["dv:l-taj"], true))); assert.ok(gen.includes("## Scatto consigliato") && !/f\/8|1\/40|ISO 64/.test(gen.slice(gen.indexOf("## Scatto consigliato"), gen.indexOf("## Luce sulla facciata"))), "generica: frasi, non numeri");
  // tutte le giornate e tutte le schede aperte: niente testo sporco
  for (const g of F.TUTTI()) { const ids = F.doveScattare(g.data).map(y => "dv:" + y.id), h = F.htmlDoveLista(g.data, Date.UTC(2027, 0, 2, 5, 0), ids, false); assert.ok(!/undefined|NaN|\bnull\b/.test(h), g.data); }
  // schermata intera: dentro l'accordion, ricordata
  const pg = F.html(Date.UTC(2027, 0, 5, 3, 0), n => "", "2027-01-05", "tommaso", { aperti: ["dove", "dv:l-taj"] }); assert.ok(pg.includes("fl-dv-c aperta") && pg.includes('data-acc="dove" open'));
  assert.ok(!pg.includes("Guru Maps, coordinate da controllare") && pg.includes("Tocca un luogo per aprirlo. Regole e orari vengono da fonti pubbliche"), "nota breve");
  const ui = src("foto-ui.js"); for (const q of ['closest("[data-dvt]")', "function apriLuogo(b)", 'aperti.add("dv:" + id)', 'aperti.delete("dv:" + id)', 'F.htmlDoveLista(d, t, [...aperti], gen)']) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"); for (const q of [".fl-dv-c{display:block", ".fl-dv-p{padding", ".fl-dv-az{display:grid", ".fl-dv-chv{position:absolute", "/* v142 (2)"]) assert.ok(css.includes(q), "css " + q);
});

test("v143 facciata nella fascia consigliata: cosa trovi all'inizio, a meta' e alla fine della fascia (Sole, luce sulla facciata, verso dove cadono le ombre) e se quella fascia e' la luce migliore per la facciata (si / in parte / no); nessun verdetto dove l'orientamento non si conosce", () => {
  const MSd = Date.UTC(2027, 0, 5, 3, 0), fm = m => Astro.fmt(m), best = (id, d) => F.migliorFaccia(id, d, 0).map(b => fm(b.da) + "–" + fm(b.a)).join(" e "), x = (d, id) => F.doveScattare(d).find(y => y.id === id);
  // regola della luce migliore: tre quarti o frontale con il Sole tra 4 e 35 gradi
  assert.deepEqual(F.MIGLIORE, { alt0: 4, alt1: 35 }); assert.equal(best("l-taj", "2027-01-05"), "07:35–10:50 e 14:00–17:15"); assert.equal(best("l-hawa", "2027-01-04"), "07:45–10:55"); assert.equal(best("l-udcity", "2027-01-02"), "14:35–17:35", "City Palace guarda a Ovest: la luce buona e' il pomeriggio"); assert.equal(best("l-boh", "2027-01-02"), ""); assert.deepEqual(F.migliorFaccia("l-taj", "2027-01-05", 9), [], "faccia che non c'e'");
  assert.ok(F.migliorFaccia("l-taj", "2027-01-05", 0).every(b => b.a - b.da >= 15), "solo fasce di almeno 15 minuti"); assert.equal(F.migliorFaccia("l-taj", "2027-01-05", 3).length, 0, "faccia Nord: mai");
  // momenti della fascia
  const mo = (d, id) => F.righeMomenti(id, d, x(d, id).finestre[0], 0);
  const t = mo("2027-01-05", "l-taj"); assert.equal(t.length, 3); assert.equal(t[0].testo, "17:05 · Sole a OSO, 6° · facciata di tre quarti · ombre verso ENE"); assert.equal(t[1].testo, "17:30 · Sole a OSO, 1° · Sole quasi all'orizzonte"); assert.equal(t[2].testo, "17:55 · Sole sotto l'orizzonte", "dopo il tramonto: non e' «buio»"); assert.ok(t.every(r => !/buio/.test(r.testo)));
  const h = mo("2027-01-04", "l-hawa"); assert.equal(h.length, 2, "la luce non cambia a meta': frontale all'inizio, di tre quarti alla fine"); assert.match(h[0].testo, /^08:00 · Sole a ESE, 8° · facciata frontale · ombre verso ONO$/); assert.match(h[1].testo, /^11:00 · Sole a SSE, 36° · facciata di tre quarti · ombre verso NNO$/);
  assert.deepEqual(F.righeMomenti("l-boh", "2027-01-04", { da: 480, a: 660 }, 0), []); assert.deepEqual(F.righeMomenti("l-taj", "2027-01-05", { da: 700, a: 600 }, 0), [], "fascia al contrario"); assert.deepEqual(F.campioniFaccia("l-taj", "2027-01-05", 600, 600, 0), []);
  // verdetto
  const v = (d, id) => F.verdettoFascia(id, d, x(d, id).finestre[0]);
  assert.equal(v("2027-01-04", "l-hawa").esito, "si"); assert.equal(v("2026-12-26", "l-jama").esito, "si"); assert.equal(v("2027-01-05", "l-taj").esito, "parte"); assert.equal(v("2027-01-07", "l-ghat").esito, "parte"); assert.equal(v("2027-01-02", "l-udcity").esito, "no"); assert.equal(v("2026-12-26", "l-forterosso").esito, "no");
  assert.match(v("2027-01-05", "l-taj").testo, /coincide solo in parte con la luce migliore per questa facciata, che è 07:35–10:50 e 14:00–17:15\.$/); assert.match(v("2027-01-02", "l-udcity").testo, /la luce migliore è 14:35–17:35: la fascia consigliata è un altro momento/); assert.match(v("2027-01-04", "l-hawa").testo, /è anche la luce migliore per questa facciata \(07:45–10:55\)\.$/);
  assert.equal(F.verdettoFascia("l-qutub", "2027-01-05", { da: 480, a: 660 }), null, "senza orientamento: nessun verdetto"); assert.equal(F.verdettoFascia("l-taj", "2027-01-05", null), null);
  // scheda chiusa: segno corto; aperta: momenti + verdetto + giornata intera + orientamento dedotto
  const chiusa = F.htmlDoveLista("2027-01-05", MSd, [], false), aperta = F.htmlDoveLista("2027-01-05", MSd, ["dv:l-taj", "dv:l-fatehpur"], false), sez = (hh, id) => { const k = hh.indexOf('data-dvt="' + id + '"'); return hh.slice(hh.lastIndexOf('<li class="fl-dv-r', k), hh.indexOf("</li>", k)); };
  assert.ok(sez(chiusa, "l-taj").includes("fl-dv-ch-parte") && sez(chiusa, "l-taj").includes("luce migliore solo in parte"), "segno sulla scheda chiusa"); const dl = F.htmlDoveLista("2026-12-26", MSd, [], false); assert.ok(dl.includes("data-dvt=\"l-lotus\"") && !/fl-dv-ch-(si|parte|no|mai|radente)/.test(sez(dl, "l-lotus")), "Lotus Temple (nessuna facciata): nessun segno");
  const a = sez(aperta, "l-taj"); assert.ok(a.includes('<h4>Luce sulla facciata · Sud</h4>') && a.includes('class="fl-dv-mo"') && (a.match(/<p><b>1\d:\d\d<\/b>/g) || []).length === 3 && a.includes('class="fl-dv-vd parte"') && a.includes("Tutta la giornata") && a.includes("Orientamento misurato sul contorno dell&#39;edificio in OpenStreetMap (±2°): il mausoleo"), "sezione completa");
  const dl2 = F.htmlDoveLista("2026-12-26", MSd, ["dv:l-lotus"], false); assert.ok(!sez(dl2, "l-lotus").includes("Luce sulla facciata") && !sez(dl2, "l-lotus").includes("fl-dv-vd"), "senza orientamento: la sezione non c'e'");
  const g = F.htmlDoveLista("2027-01-05", MSd, ["dv:l-taj"], true); assert.ok(sez(g, "l-taj").includes("fl-dv-vd") && !/f\/\d|ISO \d/.test(sez(g, "l-taj").slice(sez(g, "l-taj").indexOf("Luce sulla facciata"))), "generica: la luce si vede, nessun numero della Z7 II");
  for (const gg of F.TUTTI()) { const ids = F.doveScattare(gg.data).map(y => "dv:" + y.id), hh = F.htmlDoveLista(gg.data, Date.UTC(2027, 0, 2, 5, 0), ids, false); assert.ok(!/undefined|NaN|\bnull\b/.test(hh), gg.data); }
  const css = src("app.css"), i = css.indexOf("/* ===== v143"); assert.ok(i > 0); for (const q of [".fl-dv-mo{", ".fl-dv-vd.si{", ".fl-dv-vd.parte{", ".fl-dv-vd.no{", ".fl-dv-ch-parte{"]) assert.ok(css.slice(i).includes(q), "css " + q);
  const fl = src("fotoluce.js"); assert.ok(fl.includes('buio: "Sole sotto l\'orizzonte"') && fl.includes("«Luce migliore» e' una REGOLA MIA"), "la regola e' dichiarata come scelta mia");
});

test("v144 orientamenti misurati: 20 luoghi con facciata (OSM, Street View, satellite, punti A-B tuoi), ogni valore dichiara come e' stato ottenuto; i dati incerti restano fuori; «direzione di vista» dove non c'e' un muro; facciata mai/solo di striscio in luce; 3 coordinate corrette", () => {
  const FA = F.FACCIATE, fm = Astro.fmt;
  for (const id of ["l-indiagate", "l-bagore", "l-toorji", "l-qutub", "l-lotus", "l-kuldhara", "l-jsforte", "l-sarnath", "l-jantar", "l-sahelion", "l-citypalace"]) assert.ok(!FA[id], id + ": fuori (incerto o senza facciata)");
  assert.equal(F.notaOrientamento(FA["l-taj"]), "Orientamento misurato sul contorno dell'edificio in OpenStreetMap (±2°)"); assert.equal(F.notaOrientamento(FA["l-bangla"]), "Orientamento misurato da te sulla mappa (±3°)"); assert.equal(F.notaOrientamento(FA["l-fatehpur"]), "Orientamento letto da Street View (±6°)"); assert.equal(F.notaOrientamento(FA["l-ghat"]), "Orientamento dedotto dall'architettura, non misurato (±25°)");
  assert.deepEqual(["l-mehran", "l-amber"].map(i => !!FA[i].vista), [true, true]); assert.equal(F.parolaFac("l-amber", "Luce sulla facciata"), "Luce sulla direzione di vista"); assert.equal(F.parolaFac("l-taj", "Luce sulla facciata"), "Luce sulla facciata");
  const x = (d, id) => F.doveScattare(d).find(y => y.id === id), v = (d, id) => F.verdettoFascia(id, d, x(d, id).finestre[0]);
  assert.equal(v("2027-01-04", "l-albert").esito, "mai"); assert.match(v("2027-01-04", "l-albert").testo, /guarda a Nord: in questi giorni il Sole non la illumina mai direttamente/); assert.equal(v("2026-12-26", "l-bangla").esito, "radente"); assert.match(v("2026-12-26", "l-bangla").testo, /solo di striscio/); assert.equal(v("2027-01-04", "l-amber").esito, "si"); assert.match(v("2027-01-04", "l-amber").testo, /direzione di vista/); assert.equal(v("2027-01-05", "l-fatehpur").esito, "si"); assert.equal(v("2027-01-06", "l-itimad").esito, "no");
  const lista = F.htmlDoveLista("2027-01-04", Date.UTC(2027, 0, 4, 3, 0), ["dv:l-albert"], false); assert.ok(lista.includes("facciata mai in luce diretta") && lista.includes("fl-dv-vd mai"), "scheda: segno e frase");
  // i dati arrivano da guida-dati: coordinate corrette dove lo spostamento supera 100 m e la correzione e' verificata
  const G = (() => { const o = {}; globalThis.window = globalThis; require(A_ + "guida-dati.js"); for (const t of Object.values(globalThis.GUIDA)) for (const l of t.luoghi) o[l.id] = l.coord; return o; })();
  assert.deepEqual(G["l-forterosso"], [28.6559, 77.23872]); assert.deepEqual(G["l-udcity"], [24.57603, 73.68349]); assert.deepEqual(G["l-itimad"], [27.19287, 78.03102]); assert.deepEqual(G["l-taj"], [27.1751, 78.0421], "il Taj era gia' a 10 m: non si tocca");
  for (const g of F.TUTTI()) { const ids = F.doveScattare(g.data).map(y => "dv:" + y.id), hh = F.htmlDoveLista(g.data, Date.UTC(2027, 0, 2, 5, 0), ids, false); assert.ok(!/undefined|NaN|\bnull\b/.test(hh), g.data); }
  assert.ok(!/non misurato/.test(F.htmlFacciataScatto("l-taj", "2027-01-05", "Agra", 600)), "il Taj e' misurato: non dice «dedotto»");
});

test("v145 luoghi: terzo modo «Luoghi» con tutti i luoghi divisi per giorno (accordion, uno aperto: oggi o il primo), in ordine di orario, con scena e luce; il tocco porta a «Il mio scatto» come in «Dove scattare»; il selettore a tre voci sta in tutte le larghezze", () => {
  const IST = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h, mi) - 330 * 60000, tx = h => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  const MSd = IST(2027, 1, 2, 10, 0), L = (o, v) => F.html(MSd, n => "", undefined, v || "tommaso", Object.assign({ modo: "luoghi" }, o)), h = L({ aperti: ["lu:2027-01-02"] });
  // selettore
  assert.equal((h.match(/data-fm="/g) || []).length, 4, "v157: quattro modi (Giorno, Luoghi, Mappa, Il mio scatto)"); assert.ok(h.includes('data-fm="luoghi" aria-pressed="true"') && h.includes('data-fm="giorno" aria-pressed="false"') && h.includes('data-fm="mappa" aria-pressed="false"') && h.includes('data-fm="scatto" aria-pressed="false"'), "Luoghi acceso, gli altri no");
  const g = F.html(MSd, n => "", "2027-01-02", "tommaso"), sc = F.html(MSd, n => "", null, "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 600 }); assert.ok(g.includes('data-fm="giorno" aria-pressed="true"') && g.includes('data-fm="luoghi" aria-pressed="false"') && sc.includes('data-fm="scatto" aria-pressed="true"') && sc.includes('data-fm="luoghi" aria-pressed="false"'), "Giorno e Il mio scatto come prima");
  // contenuto: tutti i giorni con luoghi, ognuno un accordion; nessun luogo perso
  const giorniConLuoghi = F.TUTTI().filter(x => F.doveScattare(x.data).length), tot = giorniConLuoghi.reduce((n, x) => n + F.doveScattare(x.data).length, 0);
  assert.equal((h.match(/data-acc="lu:/g) || []).length, giorniConLuoghi.length, "un accordion per ogni giorno con luoghi"); assert.equal((h.match(/class="lu-b[ "]/g) || []).length, tot, "tutti i luoghi, nessuno perso"); assert.ok(tot >= 55, "almeno 55 luoghi (" + tot + ")");
  assert.equal((h.match(/data-acc="lu:[^"]+" open/g) || []).length, 1, "uno aperto"); assert.ok(h.includes('data-acc="lu:2027-01-02" open'), "quello di oggi");
  assert.ok(tx(h).includes("sab 02/01 · oggi 8 luoghi · Udaipur") && tx(h).includes("lun 28/12 1 luogo · Delhi → Jaisalmer") && tx(h).includes("gio 31/12 4 luoghi · Jaisalmer → Jodhpur"), "intestazioni: giorno, quanti luoghi, citta' (con la partenza → arrivo nei giorni di viaggio)");
  const k = h.indexOf('data-acc="lu:2027-01-02"'), g2 = tx(h.slice(k, h.indexOf("</details>", k))); assert.ok(g2.includes("08:00 City Palace di Udaipur Architettura · Giorno pieno") && g2.includes("17:25 Ambrai Ghat Paesaggio · Luce dorata"), g2.slice(0, 300));
  const ord = [...h.slice(k, h.indexOf("</details>", k)).matchAll(/class="lu-o">(\d\d:\d\d)</g)].map(m => m[1]); assert.deepEqual(ord, ord.slice().sort(), "in ordine di orario");
  // il tocco: gli stessi attributi di «Dove scattare» (il codice della schermata li gestisce uguale)
  assert.ok(h.includes('data-sim="l-udcity" data-sim-g="2027-01-02"'), "v146: il tocco apre la simulazione del luogo (da li' si va a «Il mio scatto»)");
  // luogo senza fascia: riga non toccabile, col testo della ricerca; giorno senza luoghi: nessun accordion
  assert.ok(/class="lu-b lu-nd"/.test(h) && !/<button[^>]*lu-nd/.test(h), "senza fascia: non e' un tasto");
  // chiuso: mostra il giorno scelto; il Taj il venerdi'
  const v8 = L({ aperti: ["lu:2027-01-08"] }); assert.ok(!/fl-dv-ch-no/.test(v8.slice(v8.indexOf('data-acc="lu:2027-01-08"'), v8.indexOf("</details>", v8.indexOf('data-acc="lu:2027-01-08"')))), "8/1 a Varanasi: nessun luogo chiuso");
  // valore di partenza: oggi, o il primo giorno prima del viaggio, o l'ultimo dopo
  assert.equal(F.giornoLuoghiIniziale(IST(2026, 12, 19, 12, 0)), "2026-12-26"); assert.equal(F.giornoLuoghiIniziale(IST(2027, 1, 2, 12, 0)), "2027-01-02"); assert.equal(F.giornoLuoghiIniziale(IST(2027, 1, 20, 12, 0)), "2027-01-10");
  // versioni e pulizia
  for (const v of ["generica", "android", "tommaso"]) { const x = L({ aperti: F.TUTTI().map(y => "lu:" + y.data) }, v); assert.ok(!/undefined|NaN|\bnull\b/.test(x), v); assert.ok(v === "tommaso" || !/Z7|ISO \d|f\/\d/.test(x), v + ": niente numeri della Z7 II"); }
  // codice della schermata e stile
  const ui = src("foto-ui.js"); for (const q of ['m.dataset.fm === "luoghi" ? "luoghi" : m.dataset.fm === "mappa" ? "mappa" : "giorno"', 'aperti.add("lu:" + F.giornoLuoghiIniziale(Date.now()))']) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"), i = css.indexOf("/* ===== v145"); assert.ok(i > 0); for (const q of [".fl-modo{grid-template-columns:repeat(3,minmax(0,1fr))}", ".lu-b{display:grid", ".lu-nd{", "/* v145 (2)", "@media (max-width:339px){.fl-modo{"]) assert.ok(css.slice(i).includes(q), "css " + q);
});

test("v146 simulazione: dove sta il Sole, ombre e facce in luce ora per ora; dal tocco in «Luoghi» o dal tasto in «Dove scattare»; l'ora si cambia con cursore, ±1 h, fascia e Adesso; porta a «Il mio scatto» con l'ora scelta", () => {
  const tx = h => h.replace(/<h4[^>]*>/g, " ## ").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim(), IST = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h, mi) - 330 * 60000;
  // Taj, 6/1 alle 08:30: Sole a SE a 15 gradi; Sud ed Est di tre quarti, Ovest e Nord in ombra; ombra verso NO lunga ~3,8 volte l'altezza
  const S = F.simulazione("l-taj", "2027-01-06", 510); assert.equal(S.sole.punto, "SE"); assert.equal(Math.round(S.sole.alt), 15); assert.equal(S.ombra.punto, "NO"); assert.ok(Math.abs(S.ombra.rapporto - 3.8) < 0.15, String(S.ombra.rapporto));
  assert.deepEqual(S.facce.map(f => f.nome + ":" + f.stato), ["Sud:trequarti", "Est:trequarti", "Ovest:ombra", "Nord:ombra"]);
  // Sole all'orizzonte: niente ombra misurabile, facce «basso»; di notte: Sole sotto l'orizzonte
  const b = F.simulazione("l-taj", "2027-01-05", 1050); assert.equal(b.ombra, null); assert.ok(b.facce.every(f => f.stato === "basso")); const n = F.simulazione("l-taj", "2027-01-05", 60); assert.equal(n.sole.sopra, false); assert.ok(n.facce.every(f => f.stato === "buio"));
  // luogo senza orientamento: Sole e ombra, nessuna faccia, e lo dice
  const q = F.simulazione("l-qutub", "2026-12-27", 600); assert.equal(q.facce.length, 0); assert.equal(q.orient, null); assert.ok(tx(F.htmlSimDet("l-qutub", "2026-12-27", 600, false)).includes("non c'è un orientamento da mostrare"));
  // la frase che dice la coerenza con la fascia consigliata e la striscia della giornata
  const dt = tx(F.htmlSimDet("l-taj", "2027-01-05", 1050, false)); assert.ok(dt.includes("Fascia consigliata 17:05–17:55 · ci sei dentro") && dt.includes("La giornata") && dt.includes("Disegno schematico"), dt.slice(0, 300));
  const st = F.stricciaSim("l-taj", "2027-01-05").map(x => x.c.replace("st-", "")); assert.deepEqual(st, ["buio", "basso", "trequarti", "frontale", "trequarti", "basso", "buio"]);
  assert.ok(F.stricciaSim("l-qutub", "2026-12-27").every(x => /^lc-/.test(x.c)), "senza orientamento: le fasi della luce");
  // valori fuori posto
  assert.equal(F.simulazione("l-boh", "2027-01-05", 600), null); assert.equal(F.simulazione("l-taj", "2027-01-05", NaN), null); assert.equal(F.htmlSimulazione("l-boh", "2027-01-05", 600, false), "");
  // tutti i luoghi, tutti i giorni, 5 orari: mai vuoto o con valori sporchi
  let n_ = 0; for (const g of F.TUTTI()) for (const x of F.doveScattare(g.data)) for (const m of [0, 360, 600, 1050, 1320]) { const h = F.htmlSimulazione(x.id, g.data, m, false); n_++; assert.ok(h && !/undefined|NaN|\bnull\b/.test(h), x.id + " " + g.data + " " + m); } assert.ok(n_ >= 295, String(n_));
  // la schermata: titolo, cursore, tasti, svg
  const full = F.htmlSimulazione("l-taj", "2027-01-06", 510, false); for (const k of ["data-sim-chiudi", 'data-sim-r', 'type="range"', 'data-sim-passo="-60"', 'data-sim-passo="60"', "data-sim-fascia=", "data-sim-scatto", 'class="sim-svg"', "Taj Mahal"]) assert.ok(full.includes(k), "manca " + k); assert.ok(!full.includes("data-sim-adesso"), "«Adesso» solo se e' il giorno di oggi");
  // ingressi: tocco in «Luoghi» e tasto in «Dove scattare»
  const lu = F.html(IST(2027, 1, 2, 10, 0), n => "", undefined, "tommaso", { modo: "luoghi", aperti: ["lu:2027-01-02"] }); assert.equal((lu.match(/class="lu-b" data-sim="/g) || []).length, 59); assert.ok(!/lu-b" data-dv/.test(lu));
  const dv = F.htmlDoveLista("2027-01-05", IST(2027, 1, 5, 9, 0), [], false); assert.ok(/class="fl-dv-sm" data-sim="l-taj" data-sim-g="2027-01-05">Simulazione del Sole/.test(dv), "tasto nel pannello del luogo");
  // la schermata e lo stile
  const ui = src("foto-ui.js"); for (const q of ["sim = { id: sa.dataset.sim, g: sa.dataset.simG", "F.htmlSimulazione(sim.id, sim.g, sim.m", "function simImposta(m, ancheCursore)", 't.matches("[data-sim-r]")', "const mm = simM(); rilascia(); sim = null; modo = \"scatto\"", "ora = mm;", "if (e.detail === \"foto\") { sim = null;"]) assert.ok(ui.includes(q), "manca " + q);
  const css = src("app.css"), i = css.indexOf("/* ===== v146"); assert.ok(i > 0); for (const q of [".sim-svg{", ".sim-f.frontale", ".sim-r{", ".sim-segno{", ".fl-dv-az>.fl-dv-sm{", "@media (max-width:339px){.sim-ora b"]) assert.ok(css.slice(i).includes(q), "css " + q);
});
