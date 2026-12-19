const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const Astro = require(A + "astro.js"); globalThis.Astro = Astro; const O = require(A + "oggi.js"); globalThis.Oggi = O; const F = require(A + "fotoluce.js");
/* riferimento: PyEphem (libreria astronomica indipendente) - minuti dalla mezzanotte locale dell'India. Sole: ora blu/dorata/crepuscolo astronomico. Luna: sorgere e tramonto (bordo superiore, rifrazione standard), illuminazione alle 21:00 */
const RIF = [
  ["Delhi", 28.6139, 77.209, "2026-12-26", 1210.1, 560.7, 0.9022, 395.9, 1087.3, 415.8, 1067.4, 467.2, 1016.0, 347.5, 1135.7],
  ["Jaisalmer", 26.9157, 70.9083, "2026-12-29", null, null, null, null, null, null, null, null, null, null, null]
];
test("v89 luce: ora blu, luce dorata e crepuscolo astronomico coincidono con PyEphem (entro 1,5 minuti)", () => {
  const r = RIF[0], L = Astro.luce(r[1], r[2], r[3]);
  const p = [[L.bluMattina[0], r[7]], [L.bluSera[1], r[8]], [L.bluMattina[1], r[9]], [L.oroSera[1], r[10]], [L.oroMattina[1], r[11]], [L.oroSera[0], r[12]], [L.notteFine, r[13]], [L.notteInizio, r[14]]];
  for (const [x, y] of p) assert.ok(Math.abs(x - y) <= 1.5, x + " contro " + y);
  assert.ok(L.bluMattina[0] < L.bluMattina[1] && L.bluMattina[1] === L.oroMattina[0] && L.oroMattina[1] < L.alba + 60 && L.oroSera[0] < L.tramonto && L.tramonto < L.oroSera[1] && L.bluSera[1] < L.notteInizio && L.notteFine < L.bluMattina[0], "ordine delle fasce");
});
test("v89 luna: fase e illuminazione sensate (luna nuova 18/12/2026 e piena 3/01/2027 circa: date da PyEphem), sorgere e tramonto entro 6 minuti", () => {
  const q = Astro.luna(28.6139, 77.209, "2026-12-26"); assert.ok(Math.abs(q.illum - 0.9022) < 0.01, "illuminazione " + q.illum); assert.ok(Math.abs(q.sorge - 1210.1) <= 6 && Math.abs(q.tramonta - 560.7) <= 6, `sorge ${q.sorge} tramonta ${q.tramonta}`);
  assert.equal(q.crescente, false); assert.equal(q.nome, "Gibbosa calante");
  const n = Astro.luna(25.3176, 82.9739, "2027-01-07"); assert.ok(n.illum < 0.01 && n.nome === "Luna nuova");
  assert.equal(Astro.luna(28, 77, "boh"), null); assert.equal(Astro.luce(NaN, 77, "2027-01-01"), null);
});
test("v89 luna: i giorni senza sorgere o senza tramonto restano null (non inventa un orario) e le fasce non sono mai NaN", () => {
  const q = Astro.luna(26.9157, 70.9083, "2026-12-30"); assert.equal(q.sorge, null); assert.ok(q.tramonta > 0);
  for (const g of F.TUTTI()) { for (const v of [g.luna && g.luna.illum, g.luna && g.luna.sorge, g.luna && g.luna.tramonta]) assert.ok(v === null || Number.isFinite(v), g.data); }
});
test("v89 foto: 16 giorni del viaggio (non il 25/12 di solo volo), citta' dal programma, Luna e cielo; stelle solo se la sera e' in una citta'", () => {
  const t = F.TUTTI(); assert.equal(t.length, 16); assert.equal(t[0].data, "2026-12-26"); assert.equal(t[t.length - 1].data, "2027-01-10");
  const g28 = F.giorno("2026-12-28"); assert.equal(g28.cittaMattina, "Delhi"); assert.equal(g28.cittaSera, "Jaisalmer"); assert.ok(g28.stelle);
  const g10 = F.giorno("2027-01-10"); assert.equal(g10.cittaSera, null); assert.equal(g10.sera, null); assert.equal(g10.stelle, null); assert.ok(g10.mattina);
  assert.equal(F.giorno("2026-12-25"), null); assert.equal(F.giorno("2030-01-01"), null);
  const r = F.riepilogo(); assert.equal(r.nuova.data, "2027-01-07"); assert.equal(r.piena.data, "2026-12-26");
});
test("v98 foto: dashboard con un tasto per ogni giorno (16), un solo giorno scelto, widget Luce/Luna/Stelle/Cosa fare/Le tue pose, offline (in cache), fuori da Utile", () => {
  const h = F.html(Date.UTC(2026, 11, 29, 3)); assert.ok(!/undefined|NaN/.test(h), "testo sporco");
  assert.equal((h.match(/ data-fl="/g) || []).length, 16, "un tasto per ogni giorno"); assert.equal((h.match(/aria-selected="true"/g) || []).length, 1);
  assert.ok(h.includes('data-fl-now aria-selected="true"') && h.includes('data-fl="2026-12-29" aria-selected="false" aria-current="date"') && h.includes("data-db"), "v137: all'apertura nessun giorno e' scelto: e' acceso «Adesso» (dashboard) e oggi ha solo il segno");
  for (const x of ["Luce", "Luna", "Stelle", "Cosa fare", "fl-bar"]) assert.ok(h.includes(x), "manca " + x); assert.ok(!h.includes("Le tue pose"), "v136: «Le tue pose» sta solo in «Il mio scatto»");
  assert.ok(F.html(Date.UTC(2026, 11, 1, 3), undefined, "2026-12-26").includes('data-fl="2026-12-26" aria-selected="true"'), "prima del viaggio, scegliendo il primo giorno, e' quello"); assert.ok(F.html(Date.UTC(2026, 11, 1, 3)).includes("data-db") && F.html(Date.UTC(2026, 11, 1, 3)).includes('data-fl-now aria-selected="true"'), "v141: prima del viaggio si parte da «Adesso» (anteprima)");
  assert.ok(F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-07").includes('data-fl="2027-01-07" aria-selected="true"'), "il giorno scelto col tocco");
  assert.ok(F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-07").includes("Notte buona"), "il 7 gennaio e' una notte buona per le stelle");
  assert.ok(F.html(Date.UTC(2026, 11, 29, 3), undefined, "2030-05-05").includes('aria-selected="true"'), "un giorno non valido non rompe la pagina");
  assert.ok(!src("utile.js").includes("FotoLuce"), "la Foto non e' dentro Utile");
  const sw = src("sw.js"), ix = src("index.html"); assert.ok(sw.includes('"fotoluce.js"') && sw.includes('"foto-ui.js"') && sw.includes('"fotoattrezzatura.js"'), "in cache");
  assert.ok(ix.indexOf("fotoluce.js") < ix.indexOf("foto-ui.js") && ix.indexOf("fotoattrezzatura.js") < ix.indexOf("fotoluce.js"), "ordine degli script");
  for (const f of ["fotoluce.js", "astro.js", "foto-ui.js"]) assert.ok(!/ricevut|prenota|\u20ac|IndiGo|Air India|Amex|Allianz/i.test(src(f)), "dato privato in " + f);
});
test("v98 foto-ui: il tocco su un giorno usa lo stesso attributo che il selettore produce (data-fl), non un altro", () => {
  const ui = src("foto-ui.js"), fl = src("fotoluce.js");
  assert.ok(ui.includes('closest("[data-fl]")') && ui.includes("g.dataset.fl;") && !ui.includes("data-fl-g") && !ui.includes("flG"), "attributo del tocco");
  assert.ok(fl.includes('data-fl="${d}"'), "attributo prodotto dal selettore"); assert.ok(ui.includes("F.html(Date.now(), I, modo === \"scatto\" ? giornoS : sel, versione(chiMem()), { modo, luogo, ora, gps, gpsStato, aperti: [...aperti], ...cosa })"), "le icone e la versione passano a html()");
  assert.ok(ui.includes('.fl-sel [aria-selected=true]') && !ui.includes("fl-chip"), "il giorno scelto si porta in vista");
});
test("v98 foto: consigli con titolo e riga breve, legati a Luna e luogo (stelle il 7/1 con 8,8 s; Luna il 26/12; niente stelle l'ultimo giorno); la Luna ha il suo disco", () => {
  const g = F.giorno("2027-01-07"), cons = F.consigli(g); assert.ok(cons.length >= 3);
  for (const c of cons) { assert.ok(c.t && c.s, c.k); assert.ok(c.t.length <= 60 && c.s.length <= 110, c.k + ": " + c.t + " / " + c.s); }
  const st = cons.find(c => c.k === "stelle"); assert.ok(st && st.s.includes("8,8 s") && st.s.includes("26 mm"), "stelle con il 26 mm");
  assert.ok(F.consigli(F.giorno("2026-12-26")).some(c => c.k === "luna" && c.s.includes("70-180")), "26/12: Luna quasi piena");
  assert.ok(!F.consigli(F.giorno("2027-01-10")).some(c => c.k === "stelle"), "ultimo giorno: niente cielo");
  assert.ok(F.htmlGiorno("2027-01-07", n => "").includes("fl-lu"), "disco della Luna");
});
test("v92 foto: nel Diario i due tasti per le app sono tasti principali (stile .btn, non .btn.s bianco) sotto la scelta dei media, con gli indirizzi dati da Tommaso", () => {
  const d = src("diario.js"), css = src("app.css"); assert.ok(d.includes("${APP_CTA()}") && !d.includes("APP_LINK"), "elenchi vecchi tolti");
  const cta = d.slice(d.indexOf("const APP_CTA"), d.indexOf("const BLOCCHI")); assert.ok(cta.includes('class="btn"') && !cta.includes("btn s") && cta.includes("noopener") && cta.includes("esc(u)") && cta.includes("esc(l)"), "CTA .btn con esc()");
  assert.ok(d.includes("https://www.kiriengine.app/") && d.includes("https://apps.apple.com/it/app/360-panorama-maker/id6828757341"));
  assert.ok(d.indexOf("al-ch") < d.indexOf("${APP_CTA()}"), "dopo la scelta dei media"); assert.ok(/\.app-cta\{/.test(css));
});
test("v90 foto: la pagina Foto si vede ai tre viaggiatori e mai all'ospite; SOS e' un tondo fisso in alto a destra, non piu' nella barra", () => {
  const U = require(A + "foto-ui.js"); for (const c of ["tommaso", "giuditta", "davide", "", null]) assert.equal(U.visibile(c, false), true, "visibile ai viaggiatori: " + c); for (const c of ["tommaso", "giuditta", "", null]) assert.equal(U.visibile(c, true), false, "mai all'ospite: " + c);
  const h = src("index.html"), ap = src("app.js"), css = src("app.css"), sos = src("sos.js");
  assert.ok(/data-sez="foto" hidden/.test(h) && h.includes('id="v-foto" hidden'), "voce nascosta di default");
  assert.ok(ap.includes('if (sez === "foto" && !fotoVisibile()) sez = "piano"') && ap.includes("FotoUI.visibile(chiMemorizzato(), ospiteOra())") && ap.includes('"chi-cambiato"'), "vai() non apre Foto a chi non puo'");
  assert.ok(src("spese.js").includes('new CustomEvent("chi-cambiato")'), "cambiare «chi sei» aggiorna la barra");
  assert.match(css, /\.ospite \.nav \[data-sez=foto\]\{display:none\}/); assert.ok(!/sos-nav/.test(css + sos + ap), "nessuna traccia del vecchio tasto SOS nella barra");
  assert.ok(sos.includes('fab.className = "sos-tondo"') && sos.includes("doc.body.appendChild(fab)") && /\.sos-tondo\{position:fixed;z-index:19;/.test(css) && /\.pagina\{position:fixed;inset:0;z-index:20/.test(css), "tondo sotto le pagine che si aprono sopra (z 19 contro 20)");
  assert.ok(/\.sp \.top\{padding-right:calc\(var\(--m\) \+ var\(--h-tap\)/.test(css), "spazio a destra per il tondo");
});

test("v100 foto: disco della Luna (nuova tutta scura, piena tutta chiara; crescente = chiara a destra, calante = specchiata a sinistra; forma a falce sotto il 50%, gibbosa sopra) e controllo dei parametri del disegno", () => {
  const nuova = F.discoLuna({ illum: 0, crescente: true, nome: "Luna nuova" }), piena = F.discoLuna({ illum: 1, crescente: true, nome: "Luna piena" });
  assert.ok(!nuova.includes("<path") && nuova.includes("#2A2C2F") && !nuova.includes("#F3F0E8"), "luna nuova: solo il cerchio scuro");
  assert.ok(!piena.includes("<path") && piena.includes("#F3F0E8") && !piena.includes("#2A2C2F"), "luna piena: solo il cerchio chiaro");
  const cre = F.discoLuna({ illum: 0.25, crescente: true, nome: "Luna crescente" }), cal = F.discoLuna({ illum: 0.25, crescente: false, nome: "Luna calante" });
  assert.ok(cre.includes("<path") && !cre.includes("scale(-1 1)"), "crescente: parte chiara a destra, senza specchio");
  assert.ok(cal.includes("<path") && cal.includes('transform="translate(48 0) scale(-1 1)"'), "calante: specchiata, parte chiara a sinistra");
  assert.ok(cre.includes("A11.00 22 0 0 0 24 2Z"), "25%: falce (curva interna con asse 11 e verso 0)"); assert.ok(F.discoLuna({ illum: 0.75, crescente: true, nome: "x" }).includes("A11.00 22 0 0 1 24 2Z"), "75%: gibbosa (stesso asse, verso opposto)");
  assert.ok(F.discoLuna({ illum: 0.5, crescente: true, nome: "Primo quarto" }).includes("A0.00 22"), "50%: bordo dritto (asse 0)");
  for (const k of [0.001, 0.2, 0.5, 0.8, 0.999]) assert.ok(!/NaN|undefined/.test(F.discoLuna({ illum: k, crescente: true, nome: "x" })), "valore sano a " + k);
  assert.ok(F.discoLuna({ illum: 0, crescente: true, nome: 'a"b<c' }).includes("a&quot;b&lt;c"), "il nome nell'etichetta e' protetto (esc)");
});
test("v100 foto: celle «dorata · mattina» e «dorata · sera», legenda con «giorno», e il disco della Luna e' nella pagina del giorno (28/12: calante, 7/01: nuova)", () => {
  const ico = n => "", g28 = F.htmlGiorno("2026-12-28", ico), g7 = F.htmlGiorno("2027-01-07", ico);
  assert.ok(g28.includes("dorata · mattina") && g28.includes("dorata · sera") && g28.includes("tramonto · Jaisalmer") && g28.includes("alba · Delhi"), "etichette delle celle");
  assert.ok(/<i class="d"><\/i>giorno/.test(g28), "legenda con il giorno");
  assert.ok(g28.includes('class="fl-lu"') && g28.includes("scale(-1 1)") && g28.includes("Gibbosa calante"), "28/12: gibbosa calante, disco specchiato");
  assert.ok(g7.includes('class="fl-lu"') && !g7.includes("scale(-1 1)") && !g7.includes("<path d=\"M24 2"), "7/01: Luna nuova, disco scuro senza parte chiara");
  assert.ok(/\.fl-leg i\.d\{/.test(src("app.css")) && /#v-foto \.fl-sel\{padding-top:24px\}/.test(src("app.css")), "css della legenda e dello spazio sotto il tondo SOS");
});

test("v101 foto: versione generica (Giuditta, Davide, nome non scelto) = stesse fasce orarie e consigli per iPhone, mai l'attrezzatura; Tommaso = tutto com'era", () => {
  const U = require(A + "foto-ui.js"); assert.equal(U.versione("tommaso"), "tommaso"); for (const c of ["giuditta", "", null, undefined]) assert.equal(U.versione(c), "generica", String(c)); assert.equal(U.versione("davide"), "android", "v117: Davide ha un Android");
  const T = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-07", "tommaso"), G = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-07", "generica"), P = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-07");
  const TS = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-07", "tommaso", { modo: "scatto", luogo: "Varanasi", ora: 600 }); assert.ok(!T.includes("Le tue pose") && !P.includes("Le tue pose") && TS.includes("Le tue pose") && TS.includes("26 mm"), "Tommaso vede attrezzatura e pose in «Il mio scatto»; la pagina Giorno non ha le pose");
  assert.ok(!/Le tue pose|26 mm|70-180|50 mm|Z7|Nikon|cavalletto|ND \d|ISO \d/.test(G), "la versione generica non nomina l'attrezzatura");
  for (const x of ["Luce", "Luna", "Stelle", "Cosa fare", "Notte buona per le stelle", "fl-o", "aria-selected=\"true\""]) assert.ok(G.includes(x), "la generica ha ancora " + x);
  assert.equal((G.match(/ data-fl="/g) || []).length, 16, "selettore dei giorni");
  const c = F.consigli(F.giorno("2027-01-02"), true); assert.ok(c.length >= 4 && c.every(x => x.t && x.o && x.s && x.s.length <= 110), "titolo, fascia e una riga di consiglio breve"); assert.ok(c.some(x => x.k === "nd" && x.t.startsWith("Acqua liscia: il Lago Pichola") && x.s.includes("Lunga esposizione")), "acqua: effetto Lunga esposizione, non il filtro ND");
  assert.ok(G.includes("iPhone") && G.includes("Modalità Notte"), "la generica parla di iPhone"); assert.ok(F.html(Date.UTC(2026, 11, 29, 3), undefined, "2026-12-26", "generica").includes("sovraesposta"), "26/12: consiglio per la Luna quasi piena");
  assert.ok(F.consigli(F.giorno("2027-01-02")).some(x => x.k === "nd" && x.s), "Tommaso: ND e dettagli come prima");
  assert.ok(!/undefined|NaN/.test(G), "testo sporco");
});

test("v103 foto: la scheda Luna racconta la NOTTE (stessa finestra delle Stelle, niente contraddizioni); il consiglio «Luna quasi piena» parte quando e' alta; ND 2000 nelle pose", () => {
  assert.equal(F.lunaNotte(F.giorno("2026-12-26")), "Sorge alle 20:13 (stasera)");
  assert.equal(F.lunaNotte(F.giorno("2026-12-28")), "Sorge alle 22:54 (di notte)");
  assert.equal(F.lunaNotte(F.giorno("2027-01-02")), "Sorge alle 03:27 (dopo mezzanotte)", "02/01: prima mostrava 02:31 (notte prima) e contraddiceva le Stelle (fino alle 03:27)");
  assert.equal(F.lunaNotte(F.giorno("2027-01-07")), "Sotto l'orizzonte tutta la notte", "Luna nuova");
  assert.equal(F.lunaNotte(F.giorno("2027-01-10")), null, "ultimo giorno: nessun cielo");
  const h = F.htmlGiorno("2027-01-02", n => ""); assert.ok(h.includes("Sorge alle 03:27 (dopo mezzanotte)") && h.includes("19:20–03:27"), "Luna e Stelle dicono la stessa ora");
  const l = F.consigli(F.giorno("2026-12-26")).find(x => x.k === "luna"); assert.equal(l.o, "dalle 22:14", "sorge alle 20:14, alta circa due ore dopo"); assert.ok(l.s.includes("Aspetta che salga") && l.s.length <= 110);
  const P = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-02", "tommaso"); assert.ok(!P.includes("ND 2000") && !P.includes("ND · da 1/125 s"), "v133: la tabella ND fissa non c'e' piu'"); assert.ok(F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-02", "tommaso", { modo: "scatto", luogo: "Udaipur", ora: 600, aperti: ["pose"] }).includes("data-pose="), "in «Il mio scatto», aperto, ha le pose");
  assert.ok(!F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-02", "generica").includes("ND 2000"), "la generica non ha il filtro ND");
});

test("v104 foto: «stasera» / «di notte» / «dopo mezzanotte» secondo l'ora; il consiglio ND e la tabella pose usano la stessa base (1/125 s = 16 s); il disco ha il bordo", () => {
  assert.equal(F.quando(20 * 60 + 13), "stasera"); assert.equal(F.quando(22 * 60 + 54), "di notte"); assert.equal(F.quando(23 * 60 + 59), "di notte"); assert.equal(F.quando(0), "dopo mezzanotte"); assert.equal(F.quando(3 * 60 + 27), "dopo mezzanotte"); assert.equal(F.quando(5 * 60 + 59), "dopo mezzanotte"); assert.equal(F.quando(6 * 60), "stasera", "dalle 6 in poi");
  assert.equal(F.quando(24 * 60 + 90), "dopo mezzanotte", "minuti oltre le 24 ore"); assert.ok(!/\(stanotte\)/.test(src("fotoluce.js")), "«stanotte» non c'e' piu'");
  const nd = F.consigli(F.giorno("2027-01-02")).find(x => x.k === "nd"); assert.ok(nd.s.includes("1/125 s diventa 1 s con ×125 e 16 s con ×2000"), "consiglio ND: " + nd.s); assert.ok(nd.t.startsWith("ND variabile: "), "il filtro e' variabile, non «ND 2000»: " + nd.t);
  assert.ok(F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-02", "tommaso").includes("16 s"), "tabella pose: 16 s");
  assert.match(src("app.css"), /\.fl-lu svg circle\{stroke:rgba\(0,0,0,\.35\)/);
});

test("v116 nomi della fase: «quarto» solo vicino al 50% (non per tutta la fascia 31-62%), la 62% e' gibbosa, ogni angolo ha un nome coerente col verso", () => {
  const f = (e) => Astro.nomeFase ? Astro.nomeFase(e) : null;
  assert.ok(Astro.nomeFase, "nomeFase esportata");
  const att = { 0: "Luna nuova", 10: "Luna nuova", 20: "Luna crescente", 60: "Luna crescente", 75: "Luna crescente", 90: "Primo quarto", 97: "Primo quarto", 110: "Gibbosa crescente", 150: "Gibbosa crescente", 170: "Luna piena", 180: "Luna piena", 200: "Luna piena", 220: "Gibbosa calante", 256: "Gibbosa calante", 270: "Ultimo quarto", 290: "Luna calante", 340: "Luna calante", 350: "Luna nuova", 359.9: "Luna nuova", 360: "Luna nuova", "-90": "Ultimo quarto" };
  for (const [e, n] of Object.entries(att)) assert.equal(Astro.nomeFase(+e), n, e + " gradi");
  const visti = new Set(); for (let e = 0; e < 360; e += 0.5) { const n = Astro.nomeFase(e); assert.ok(Astro.NOMI_FASE.includes(n), "nome noto a " + e); visti.add(n); if (/crescente|Primo/.test(n)) assert.ok(e < 180, n + " solo prima della piena @" + e); if (/calante|Ultimo/.test(n)) assert.ok(e > 180, n + " solo dopo la piena @" + e); const ill = (1 - Math.cos(e * Math.PI / 180)) / 2; if (/quarto/.test(n)) assert.ok(ill > 0.42 && ill < 0.58, "quarto tra 42 e 58% @" + e + " = " + ill); }
  assert.equal(visti.size, 8, "tutti gli otto nomi compaiono");
  const c = [25.3176, 82.9739]; const nm = (d) => Astro.luna(26.9157, 70.9083, d);
  assert.equal(nm("2026-12-29").nome, "Gibbosa calante"); assert.ok(Math.round(nm("2026-12-29").illum * 100) === 62, "29/12: 62%");
  assert.equal(nm("2026-12-30").nome, "Ultimo quarto"); assert.equal(nm("2026-12-31").nome, "Luna calante"); assert.equal(nm("2026-12-24").nome, "Luna piena"); assert.equal(nm("2027-01-07").nome, "Luna nuova");
  const css = require("fs").readFileSync(__dirname + "/app.css", "utf8"); assert.ok(/#v-foto \.fl-modo\{margin-top:30px\}/.test(css), "spazio sotto il tondo SOS");
});

const X = require(A + "fotoattrezzatura.js");
test("v117 android: Davide (telefono Android generico) ha gli stessi consigli senza attrezzatura ma senza «iPhone» e «Live Photo»; Giuditta e chi non ha scelto restano a iPhone; Tommaso invariato", () => {
  const U = require(A + "foto-ui.js"); assert.equal(U.versione("davide"), "android"); assert.equal(U.versione("giuditta"), "generica"); assert.equal(U.versione("tommaso"), "tommaso"); for (const c of ["", null, undefined, "ospite"]) assert.equal(U.versione(c), "generica", String(c));
  const MS = Date.UTC(2026, 11, 29, 3), strip = h => h.replace(/<[^>]+>/g, " ");
  for (const d of F.TUTTI()) { const g = F.giorno(d.data || d); const a = F.consigli(g, "android"), i = F.consigli(g, "generica"), t = F.consigli(g, false); assert.deepEqual(a.map(x => x.k + x.o), i.map(x => x.k + x.o), "stesse fasce orarie di Giuditta"); assert.deepEqual(a.map(x => x.k), t.map(x => x.k).filter(k => true), "stessi consigli di Tommaso, senza attrezzatura");
    for (const x of a) { assert.ok(x.s && x.s.length <= 110, "breve: " + x.s); assert.ok(!/iPhone|Live Photo|Foto scegli/.test(x.t + x.s), "niente iPhone: " + x.s); assert.ok(!/Z7|Nikon|26 mm|70-180|50 mm|cavalletto|ISO \d|ND \d/.test(x.t + x.s), "niente attrezzatura: " + x.s); } }
  const G = F.html(MS, undefined, "2027-01-02", "android"), S = F.html(MS, undefined, "2027-01-02", "android", { modo: "scatto" });
  for (const h of [G, S]) { assert.ok(!/iPhone|Live Photo|Z7|Nikon|26 mm|70-180|50 mm|cavalletto|ISO \d|ND \d|Le tue pose|data-fc-set|data-fc-obi/.test(strip(h) + h.replace(/[^"]*data-fc-set[^"]*/g, m => m)), "Davide: niente iPhone ne' attrezzatura"); assert.ok(!/undefined|NaN/.test(h), "testo sporco"); }
  assert.ok(G.includes("Modalità Notte") && G.includes("Lunga esposizione"), "Davide: parole che esistono su Android"); assert.ok(S.includes("data-fs-ris") && S.includes("Cosa scatto"), "Davide ha «Il mio scatto»"); assert.ok(!S.includes('data-fc-set'), "Davide non sceglie l'attrezzatura");
  const gi = F.html(MS, undefined, "2027-01-02", "generica"); assert.ok(gi.includes("iPhone") && gi.includes("Live Photo"), "Giuditta: invariata"); assert.ok(!F.html(MS, undefined, "2027-01-02", "android").includes("Live Photo"));
  const ora = { stelle: 21 * 60, acqua: 12 * 60, paesaggio: 18 * 60 + 25, luna: 22 * 60, ritratto: 17 * 60 + 30, architettura: 11 * 60, strada: 11 * 60, lunga: 19 * 60 };
  for (const sc of Object.keys(ora)) { for (const v of ["android", "generica"]) { const h = F.htmlCosaScatto("2027-01-02", "Udaipur", ora[sc], { scenario: sc }, v); assert.ok(h && !(v === "android" ? /iPhone|Live Photo|ISO \d|Z7|cavalletto/ : /ISO \d|Z7|cavalletto/).test(strip(h)), v + " " + sc); assert.ok(!/undefined|NaN/.test(h), v + " " + sc + " sporco"); } }
  const a = X.consiglio("acqua", { telefono: "android", setup: "tel", sole: { alt: 40, az: 0 }, luna: { alt: -20, sopra: false, illum: 0.5, az: 0 } }), b = X.consiglio("acqua", { setup: "tel", sole: { alt: 40, az: 0 }, luna: { alt: -20, sopra: false, illum: 0.5, az: 0 } });
  assert.ok(/Lunga esposizione/.test(a.righe.join(" ")) && /Pro/.test(a.righe.join(" ")) && a.valori === null && a.montare.length === 0, "android acqua"); assert.ok(/lunga esposizione/.test(b.righe.join(" ")) && !/Pro/.test(b.righe.join(" ")), "senza «android»: frasi di prima");
  const t1 = X.consiglio("luna", { telefono: "android", setup: "tel", sole: { alt: -40, az: 0 }, luna: { alt: 45, sopra: true, illum: 0.8, az: 100 } }), t2 = X.consiglio("luna", { setup: "tel", sole: { alt: -40, az: 0 }, luna: { alt: 45, sopra: true, illum: 0.8, az: 100 } }); assert.deepEqual(t1.righe, t2.righe, "Luna: stessa frase su tutti i telefoni");
});

test("v118 iphone: Giuditta (iPhone, modello non noto) ha frasi da iPhone dove serve, «se ce l'ha» dove dipende dal modello, mai attrezzatura ne' numeri; Android e Tommaso invariati", () => {
  const X2 = require(A + "fotoattrezzatura.js"), strip = h => h.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'");
  const H = (sc, v, m) => strip(F.htmlCosaScatto("2027-01-02", "Udaipur", m || 12 * 60, { scenario: sc }, v));
  const gi = { stelle: H("stelle", "generica", 22 * 60), paesaggio: H("paesaggio", "generica", 18 * 60 + 25), acqua: H("acqua", "generica"), architettura: H("architettura", "generica"), luna: H("luna", "generica", 22 * 60), ritratto: H("ritratto", "generica", 17 * 60 + 30), strada: H("strada", "generica"), lunga: H("lunga", "generica", 19 * 60) };
  assert.ok(/Modalità Notte \(dall'iPhone 11\)/.test(gi.stelle) && /luna gialla/.test(gi.stelle), "stelle"); assert.ok(/griglia/i.test(gi.paesaggio) && /trascina il sole/.test(gi.paesaggio), "paesaggio"); assert.ok(/modalità Ritratto/.test(gi.ritratto) && /se c.è/.test(gi.ritratto) && /Trascina il sole/.test(gi.ritratto), "ritratto: la modalita' Ritratto c'e' solo su alcuni modelli, e il testo lo dice"); assert.ok(/Live Photo/.test(gi.lunga) && /Lunga esposizione/.test(gi.lunga), "lunga esposizione");
  assert.ok(/Live Photo/.test(gi.acqua) && /«Lunga esposizione»/.test(gi.acqua) && /scorri la foto verso l'alto/.test(gi.acqua), "acqua"); assert.ok(/Impostazioni, Fotocamera, Griglia/.test(gi.architettura), "architettura"); assert.ok(/trascina il sole verso il basso finché si vedono i crateri/.test(gi.luna), "luna"); assert.ok(/tasto volume/.test(gi.strada), "strada");
  for (const [k, h] of Object.entries(gi)) { assert.ok(!/ISO \d|Z7|Nikon|cavalletto|\bND \d|Visione notturna|\bAstrofotografia|\bmodalità Pro\b|\bastro\b/.test(h), "niente attrezzatura ne' parole da Android: " + k); assert.ok(!/undefined|NaN/.test(h), "sporco: " + k); assert.ok(!/\b\d+ ?s\b|f\/\d|1\/\d{2,}/.test(h.replace(/secondi/g, "")), "niente numeri di posa: " + k); }
  const g = F.consigli(F.giorno("2027-01-02"), "generica"); for (const c of g) assert.ok(c.s.length <= 110 && !/ISO|Z7|cavalletto/.test(c.s), c.k + " " + c.s.length); assert.ok(g.find(c => c.k === "stelle").s.includes("dall'iPhone 11") && g.find(c => c.k === "blu").s.includes("luna gialla"), "giorno: stelle e blu");
  const ctx = (o) => Object.assign({ setup: "tel", sole: { alt: -40, az: 0 }, luna: { alt: 45, sopra: true, illum: 0.8, az: 100 } }, o);
  for (const s of X2.SCENARI) { const a = X2.consiglio(s.id, ctx({ telefono: "iphone" })), b = X2.consiglio(s.id, ctx({})), d = X2.consiglio(s.id, ctx({ telefono: "android" })); assert.ok(a.righe.length >= 1 && a.valori === null && a.montare.length === 0, s.id); assert.ok(!/undefined|NaN/.test(JSON.stringify(a)), s.id);
    if (s.id !== "luna" || true) assert.ok(JSON.stringify(b.righe) !== JSON.stringify(a.righe) || s.id === "dorata", "iphone diverso dal generico: " + s.id); assert.ok(!/iPhone/.test(d.righe.join(" ")), "android: mai iPhone: " + s.id); }
  assert.ok(/modalità notte o astro/.test(X2.consiglio("stelle", ctx({})).righe.join(" ")), "senza «telefono»: frasi di prima (Tommaso con Telefono)");
  const T = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-02", "tommaso", { modo: "scatto", setup: "tel", scenario: "stelle", ora: 22 * 60, luogo: "Udaipur" }); assert.ok(/modalità notte o astro/.test(strip(T)) && T.includes("data-fc-set"), "Tommaso con Telefono: invariato");
  const D = F.html(Date.UTC(2026, 11, 29, 3), undefined, "2027-01-02", "android", { modo: "scatto", scenario: "stelle", ora: 22 * 60, luogo: "Udaipur" }); assert.ok(!/iPhone|luna gialla/.test(strip(D)), "Davide: niente iPhone");
});
