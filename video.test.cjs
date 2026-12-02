const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
globalThis.Motore = require("/mnt/data/app/motore.js"); require("/mnt/data/app/dati.js");
const M = globalThis.Motore, D = globalThis.Dati, V = require("/mnt/data/app/video.js"), A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
const [T, G] = M.IDS, MB = 1048576;
const jpg = n => "data:image/jpeg;base64," + Buffer.alloc(n, 7).toString("base64");
const buf = (n, v = 5) => new Uint8Array(n).fill(v).buffer;
const vid = (id, n = 9000, o = {}) => Object.assign({ id, buf: buf(n), mime: "video/mp4", dur: 12.4, w: 540, h: 960, prev: { id: id + "-p", data: jpg(1500), w: 540, h: 960 } }, o);
const scheda = (id, n = 9000, o = {}) => Object.assign({ id, dur: 12.4, bytes: n, mime: "video/mp4", w: 540, h: 960, prev: { id: id + "-p", w: 540, h: 960, bytes: 1100 } }, o);
const ricordo = (id, extra = {}) => M.buildMemory(Object.assign({ id, title: "", when: Date.UTC(2026, 11, 28, 1, 0), tzMin: 330, pos: { lat: 25.3, lon: 83.0, acc: 8 } }, extra));
const conta = store => new Promise((res, rej) => { const o = indexedDB.open("india-spese"); o.onsuccess = () => { const q = o.result.transaction(store).objectStore(store).getAllKeys(); q.onsuccess = () => { res(q.result.length); o.result.close(); }; }; o.onerror = () => rej(o.error); });

/* ---------- le misure vere fatte sull'iPhone (rapporto del 2/12) ---------- */
test("video: la stima del peso torna con le DUE misure vere dell'iPhone (3 Mbit/s: 47,4 s -> 24,91 MB; 8,3 s -> 4,64 MB), entro 5%", () => {
  const alta = { vbps: 3000000 };
  for (const [dur, mis] of [[47.4, 24.91], [8.3, 4.64]]) { const st = V.stimaBytes(dur, alta) / MB; assert.ok(Math.abs(st - mis) / mis < 0.05, `${dur} s: stima ${st.toFixed(2)} MB, misurato ${mis}`); }
  assert.equal(V.FATTORE, 1.5);
});
test("video: qualita' Leggera e Normale - pesi previsti per 1 e 2 minuti e limite di 30 MB con il 10% di margine", () => {
  assert.equal(V.MAX_SEC, 120); assert.equal(V.MAX_BYTES, 30 * MB); assert.deepEqual(V.ORDINE, ["leggera", "normale"]);
  assert.ok(V.stimaBytes(60, V.QUALITA.leggera) / MB > 6 && V.stimaBytes(60, V.QUALITA.leggera) / MB < 7.5); assert.ok(V.stimaBytes(60, V.QUALITA.normale) / MB > 12 && V.stimaBytes(60, V.QUALITA.normale) / MB < 14);
  assert.ok(V.stimaBytes(V.MAX_SEC, V.QUALITA.leggera) < V.MAX_BYTES * 0.9, "2 minuti in Leggera stanno nel limite"); assert.deepEqual(V.qualitaAmmesse(60), ["leggera", "normale"]); assert.deepEqual(V.qualitaAmmesse(120), ["leggera", "normale"].filter(k => V.stimaBytes(120, V.QUALITA[k]) <= V.MAX_BYTES * 0.9));
  assert.ok(V.QUALITA.leggera.vbps < V.QUALITA.normale.vbps && V.QUALITA.leggera.lato < V.QUALITA.normale.lato, "Leggera = meno spazio");
});
test("video: i tre video veri del rapporto - il 4K lungo e il breve si riducono (da 143,9 e 19 MB a pochi MB), quello gia' leggero resta com'e'", () => {
  const lungo = { dur: 47.4, w: 2160, h: 3840, bytes: 143.92 * MB }, breve = { dur: 8.3, w: 1672, h: 2974, bytes: 19 * MB }, leggero = { dur: 48.6, w: 536, h: 954, bytes: 3.40 * MB };
  for (const k of V.ORDINE) { const a = V.piano(lungo, k), b = V.piano(breve, k); assert.equal(a.azione, "riduci"); assert.equal(b.azione, "riduci"); assert.ok(a.stima < 12 * MB && b.stima < 2.5 * MB, k); assert.equal(V.piano(leggero, k).azione, "originale", k); }
  assert.match(V.piano(leggero, "leggera").motivo, /già leggero.*3,4 MB.*così com’è/); assert.ok(V.piano(lungo, "leggera").stima < V.piano(lungo, "normale").stima);
});
test("video: video da rifiutare - troppo lungo, non leggibile, troppo pesante anche ridotto; il motivo e' in italiano e dice cosa fare", () => {
  assert.equal(V.piano({ dur: 121, w: 1080, h: 1920, bytes: 50 * MB }, "leggera").azione, "rifiuta"); assert.match(V.piano({ dur: 180, w: 1080, h: 1920, bytes: 50 * MB }, "leggera").motivo, /3:00.*massimo è 2:00.*Accorcialo/);
  for (const no of [null, undefined, {}, { dur: 0, w: 1, h: 1, bytes: 1 }, { dur: NaN, w: 10, h: 10, bytes: 1 }, { dur: 10, w: 0, h: 10, bytes: 1 }, { dur: Infinity, w: 10, h: 10, bytes: 1 }]) { const p = V.piano(no, "leggera"); assert.equal(p.azione, "rifiuta", JSON.stringify(no)); assert.match(p.motivo, /Non riesco a leggere/); }
  assert.equal(V.piano({ dur: 120, w: 1080, h: 1920, bytes: 200 * MB }, "leggera").azione, "riduci", "2 minuti esatti in Leggera si possono ridurre");
  assert.equal(V.piano({ dur: 10, w: 100, h: 100, bytes: 31 * MB }, "leggera").azione, "riduci", "un originale sopra il limite NON si usa com'e'");
});
test("video: un originale entro il 10% della stima si tiene com'e' (ricodificare lo peggiorerebbe), uno poco piu' pesante si riduce", () => {
  const dur = 30, stima = V.stimaBytes(dur, V.QUALITA.leggera);
  assert.equal(V.piano({ dur, w: 640, h: 360, bytes: stima * 1.05 }, "leggera").azione, "originale"); assert.equal(V.piano({ dur, w: 640, h: 360, bytes: stima * 1.2 }, "leggera").azione, "riduci");
  assert.equal(V.piano({ dur, w: 640, h: 360, bytes: 0 }, "leggera").azione, "riduci", "peso sconosciuto: si riduce");
});
test("video: testi e mime - durata, peso in MB, estensione, mime ripulito", () => {
  assert.equal(V.durTxt(0), "0:00"); assert.equal(V.durTxt(47.4), "0:47"); assert.equal(V.durTxt(125), "2:05"); assert.equal(V.durTxt("x"), "0:00"); assert.equal(V.mb(3.4 * MB), "3,4 MB"); assert.equal(V.mb(143.92 * MB), "144 MB");
  assert.equal(V.mimePulito("video/mp4; codecs=avc1.42000a,mp4a.40.2"), "video/mp4"); assert.equal(V.mimePulito("VIDEO/QuickTime"), "video/quicktime"); for (const x of ["", null, "audio/mp4", "text/html", "video/"]) assert.equal(V.mimePulito(x), "video/mp4", String(x));
  assert.equal(V.estensione("video/quicktime"), "mov"); assert.equal(V.estensione("video/webm"), "webm"); assert.equal(V.estensione("video/mp4"), "mp4"); assert.match(V.testoInfo({ dur: 47.4, w: 2160, h: 3840, bytes: 143.92 * MB }), /^0:47 · 2160 × 3840 px · 144 MB$/);
});

/* ---------- il ricordo ---------- */
test("ricordo con video: si costruisce, conta come contenuto, ha un'anteprima propria e descrive le modifiche", () => {
  const r = ricordo("v1", { video: scheda("vid1") }); assert.equal(r.video.id, "vid1"); assert.equal(r.video.prev.id, "vid1-p"); assert.deepEqual(M.elementiRicordo(r), ["video"]); assert.equal(M.anteprimaRicordo(r), "Video · 0:12");
  assert.equal(M.anteprimaRicordo(ricordo("v2", { title: "Il barcaiolo", video: scheda("vid2") })), "Il barcaiolo");
  const senza = ricordo("v3", { text: "x" }); assert.deepEqual(M.descriviModificaRicordo(senza, r.video ? Object.assign({}, senza, { video: r.video }) : senza), ["Video aggiunto (0:12)"]);
  assert.deepEqual(M.descriviModificaRicordo(r, Object.assign({}, r, { video: null })), ["Video rimosso"]); assert.deepEqual(M.descriviModificaRicordo(r, Object.assign({}, r, { video: scheda("vid9") })), ["Video sostituito"]);
  assert.deepEqual(M.descriviModificaRicordo(r, Object.assign({}, r)), []);
  assert.match(M.csvRicordi([r, senza]).split("\r\n")[0], /;video$/); assert.ok(M.csvRicordi([r, senza]).split("\r\n")[1].endsWith(";sì")); assert.ok(M.csvRicordi([r, senza]).split("\r\n")[2].endsWith(";no"));
});
test("ricordo con video: scheda non valida rifiutata (senza anteprima, mime non video, durata, id)", () => {
  for (const x of [scheda("a", 9, { prev: null }), scheda("a", 9, { mime: "audio/mp4" }), scheda("a", 9, { mime: undefined }), scheda("a", 9, { dur: -1 }), scheda("a", 9, { dur: "x" })]) assert.throws(() => ricordo("v1", { video: x }), /Video non valido/, JSON.stringify(x).slice(0, 60));
  assert.equal(ricordo("v1", { text: "x", video: { id: "" } }).video, undefined, "senza id e' come niente video");
});

/* ---------- l'archivio sul telefono ---------- */
test("archivio: il video si salva a parte con la sua anteprima; si rilegge identico; un ricordo senza video non lo tocca", async () => {
  await D.init(); assert.equal(D.MAX_VIDEO, 30 * MB);
  const r = ricordo("r1", { video: scheda("vd1", 9000) }); await D.salva(r, "crea", T, "Video", [], undefined, undefined, undefined, undefined, vid("vd1", 9000));
  const v = D.voci().find(x => x.id === "r1"); assert.deepEqual(Object.keys(v.video).sort(), ["bytes", "dur", "h", "id", "mime", "prev", "w"]); assert.equal(v.video.bytes, 9000); assert.equal(v.video.prev.id, "vd1-p");
  const f = await D.video("vd1"); assert.equal(f.buf.byteLength, 9000); assert.equal(Buffer.compare(Buffer.from(f.buf), Buffer.alloc(9000, 5)), 0); assert.equal(f.mime, "video/mp4"); assert.equal(f.ref, "r1"); assert.equal(f.by, T);
  const p = await D.foto("vd1-p"); assert.ok(p && p.data.startsWith("data:image/jpeg")); assert.equal(await conta("video"), 1); assert.equal(await D.contaVideo(), 1);
  await D.salva(Object.assign({}, v, { title: "Alba" }), "modifica", G, "x", ["x"]); assert.equal(D.voci().find(x => x.id === "r1").video.id, "vd1", "una modifica senza video lo lascia dov'e'"); assert.equal(await conta("video"), 1);
  assert.equal(D.log().find(e => e.ref === "r1").kind, "ricordo"); assert.equal(await D.video(null), null); assert.equal(await D.video("non-c-e"), null);
});
test("archivio: sostituire o togliere il video libera il vecchio file; due video su ricordi diversi convivono", async () => {
  await D.salva(ricordo("r2", { video: scheda("vd2") }), "crea", T, "x", [], undefined, undefined, undefined, undefined, vid("vd2", 4000));
  assert.equal(await conta("video"), 2); const v = D.voci().find(x => x.id === "r2");
  await D.salva(Object.assign({}, v, { video: scheda("vd3", 5000) }), "modifica", T, "x", [], undefined, undefined, undefined, undefined, vid("vd3", 5000)); assert.equal(await D.video("vd2"), null, "il vecchio file e' sparito"); assert.equal((await D.video("vd3")).buf.byteLength, 5000); assert.equal(await conta("video"), 2);
  await D.salva(Object.assign({}, D.voci().find(x => x.id === "r2"), { video: null, text: "solo testo" }), "modifica", T, "x", [], undefined, undefined, undefined, undefined, null); assert.equal(D.voci().find(x => x.id === "r2").video, null); assert.equal(await D.video("vd3"), null); assert.equal(await conta("video"), 1);
});
test("archivio: video non valido o troppo pesante rifiutato, e la voce NON viene salvata", async () => {
  const prima = D.voci().length; for (const [x, re] of [[vid("a", 100, { mime: "audio/mp4" }), /video non è valido/], [vid("a", 100, { dur: NaN }), /video non è valido/], [vid("a", 100, { prev: { id: "p", data: "x", w: 1, h: 1 } }), /video non è valido/], [vid("a", 0), /video non è valido/], [vid("a", 30 * MB + 1), /video non è valido/], [vid("", 100), /video non è valido/]])
    await assert.rejects(D.salva(ricordo("rx", { video: scheda("a") }), "crea", T, "x", [], undefined, undefined, undefined, undefined, x), re);
  assert.equal(D.voci().length, prima); assert.equal(await conta("video"), 1);
  const limite = vid("lim", 30 * MB); await D.salva(ricordo("rl", { video: scheda("lim", 30 * MB) }), "crea", T, "x", [], undefined, undefined, undefined, undefined, limite); assert.equal(await conta("video"), 2, "30 MB esatti si accettano"); await D.eliminaPerSempre; 
});
test("archivio: eliminare per sempre toglie il video, la sua anteprima e la cronologia; il backup NON contiene video e un ripristino segnala quelli mancanti", async () => {
  const v = D.voci().find(x => x.id === "rl"); await D.salva(Object.assign({}, v, { deleted: true }), "elimina", T, "x", []); await D.eliminaPerSempre("rl", "tommaso");
  assert.equal(await D.video("lim"), null); assert.equal(await D.foto("lim-p"), null); assert.equal(D.voci().find(x => x.id === "rl").purged, true); assert.equal(D.voci().find(x => x.id === "rl").video, null, "come il modello: svuotato");
  const bk = JSON.parse(JSON.stringify(await D.esporta())); assert.equal(bk.video, undefined, "i video non entrano nel backup (pesano troppo)"); assert.ok(!JSON.stringify(bk).includes("video/mp4;base64"));
  const prima = await D.contaVideo(); await D.azzera(); assert.equal(await D.contaVideo(), 0); const imp = await D.importa(bk); assert.equal(imp.video, 0); assert.ok(imp.videoMancanti >= 1, "dopo un ripristino il video manca: si riprende dalla sincronizzazione"); assert.ok(prima >= 1);
});
test("archivio: dalla sincronizzazione i video entrano, ma solo se validi; uno troppo grande o con mime sbagliato si scarta", async () => {
  await D.azzera(); const r = ricordo("rs", { video: scheda("vs1", 3000) }); await D.importa({ app: D.FORMATO, voci: [Object.assign({}, r, { version: 1, updatedAt: 1, createdAt: 1, createdBy: T, updatedBy: T })], log: [], impostazioni: {} });
  const ok = await D.importa({ app: D.FORMATO, voci: [], log: [], video: [{ id: "vs1", buf: buf(3000), mime: "video/mp4", dur: 12.4, w: 540, h: 960, ref: "rs", at: 1, by: T }, { id: "vs2", buf: buf(10), mime: "audio/mp4", dur: 1, w: 1, h: 1, ref: "rs" }, { id: "vs3", buf: buf(30 * MB + 1), mime: "video/mp4", dur: 1, w: 1, h: 1, ref: "rs" }, { id: "vs4", buf: buf(0), mime: "video/mp4", dur: 1, w: 1, h: 1, ref: "rs" }, null] });
  assert.equal(ok.video, 1); assert.equal(ok.videoScartati, 4); assert.equal((await D.video("vs1")).buf.byteLength, 3000); assert.equal(ok.videoMancanti, 0);
});
test("cablaggio: video.js dopo foto.js e prima di dati.js; icona; in cache; scheda «Video» nel form; il dettaglio mostra il video; nessun dato nei file pubblici", () => {
  const ix = src("index.html"), p = n => ix.indexOf('<script src="' + n + '"></script>'); assert.ok(p("foto.js") > -1 && p("video.js") > p("foto.js") && p("dati.js") > p("video.js") && p("diario.js") > p("video.js")); assert.ok(ix.includes('id="i-video"'));
  const sw = src("sw.js"); assert.ok(+/^const CODICE="india-v(\d+)"/.exec(sw)[1] >= 63); assert.ok(JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]).includes("video.js"));
  const d = src("diario.js"); assert.ok(d.includes('["v", "Video"]') && d.includes('data-sc="v"') && d.includes('accept="video/*"') && d.includes("Scegli un video dal rullino") && d.includes("<video class=\"vid-p\" controls playsinline") && d.includes('data-az="vid-usa"') && d.includes("vid-ferma") && d.includes("vid-scarica"));
  assert.ok(d.includes("vidObj") && d.includes("undefined, s.foto || undefined, audioObj, modObj, vidObj") && d.includes("undefined, s.foto, audioObj, modObj, vidObj"), "il video arriva a D.salva sia nei ricordi nuovi che nelle modifiche");
  assert.ok(d.includes("if (el._vctl) el._vctl.fermo = true; el._vn = (el._vn || 0) + 1;"), "chiudere la pagina ferma la riduzione"); assert.ok(d.includes('el._vpend) { ok = false; msg = "Sto preparando il video…"'));
  assert.ok(!/\$\{(x|s|vec|v)\.(nome|info\.nome)\}/.test(d.slice(d.indexOf("VIDEO (nel ricordo e nel form)"), d.indexOf("MODELLO 3D (nel form)"))), "nomi sempre da esc()");
  const v = src("video.js"); assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon/.test(v), "la riduzione non invia niente"); assert.ok(v.includes("visibilitychange") && v.includes("wakeLock") && v.includes("STALLO_MS"));
  for (const f of ["video.js"]) for (const no of ["Florence", "Fifu", "AI2422", "J236", "DA-INSERIRE", "penicillina"]) assert.ok(!src(f).includes(no), no);
});
