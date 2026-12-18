const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
globalThis.Motore = require(A + "motore.js"); require(A + "dati.js");
const M = globalThis.Motore, D = globalThis.Dati, [T] = M.IDS;
const jpg = n => "data:image/jpeg;base64," + Buffer.alloc(n, 7).toString("base64");
const foto = (id) => ({ k: "foto", id, w: 2000, h: 1500, bytes: 3000 }), fotoF = id => ({ k: "foto", id, data: jpg(3000), w: 2000, h: 1500 });
const vid = { k: "video", id: "v1", dur: 3, bytes: 7000, mime: "video/mp4", w: 540, h: 960, prev: { id: "v1-p", w: 540, h: 960, bytes: 950 } };
const vidF = { k: "video", id: "v1", buf: new Uint8Array(7000).fill(5).buffer, mime: "video/mp4", dur: 3, w: 540, h: 960, prev: { id: "v1-p", data: jpg(1300), w: 540, h: 960 } };
const mem = (extra) => M.buildMemory(Object.assign({ id: "r1", title: "", text: "Ciao", when: Date.UTC(2026, 11, 28, 1, 0), tzMin: 330, pos: null }, extra));
test("v64 motore: un ricordo puo' avere 0, 1 o tanti media; con zero media serve almeno titolo o commento", () => {
  assert.equal(mem({}).media, undefined); assert.equal(M.allegatiDi(mem({ media: [foto("a"), foto("b"), vid] })).length, 3);
  const solo = M.buildMemory({ id: "x", title: "", text: "", when: 1, tzMin: 0, media: [foto("a")] }); assert.deepEqual(M.elementiRicordo(solo), ["foto"]);
  assert.throws(() => M.buildMemory({ id: "x", title: " ", text: "", when: 1, tzMin: 0 }), e => e.code === "EMPTY" && /titolo o un commento/.test(e.message));
  assert.throws(() => mem({ media: [{ k: "foto" }] }), e => e.code === "BAD_MEDIA"); assert.throws(() => mem({ media: [{ k: "video", id: "z", dur: 1, mime: "video/mp4" }] }));
  assert.equal(M.anteprimaRicordo(M.buildMemory({ id: "x", title: "", text: "", when: 1, tzMin: 0, media: [vid] })), "Video · 0:03");
  const a = mem({ media: [foto("a")] }), b = mem({ media: [foto("a"), foto("b"), vid] }); assert.deepEqual(M.descriviModificaRicordo(a, b), ["Foto aggiunta", "Video aggiunto"]); assert.deepEqual(M.descriviModificaRicordo(b, a), ["Foto rimossa", "Video rimosso"].sort((x, y) => 0));
});
test("v64 dati: salva un ricordo con 2 foto e 1 video, ne toglie una, rifiuta un allegato senza file, elimina per sempre e libera tutti i file", async () => {
  await D.init();
  const v = await D.salva(mem({ media: [foto("p1"), foto("p2"), vid] }), "crea", T, "x", [], undefined, undefined, undefined, undefined, undefined, { nuovi: [fotoF("p1"), fotoF("p2"), vidF] });
  assert.equal(M.allegatiDi(v).length, 3); for (const id of ["p1", "p2", "v1-p"]) assert.ok(await D.foto(id), id); assert.ok(await D.video("v1")); assert.equal(JSON.stringify(D.voci()).includes("base64"), false);
  const v2 = await D.salva(mem({ media: [foto("p1"), vid] }), "modifica", T, "x", [], undefined, undefined, undefined, undefined, undefined, { nuovi: [] });
  assert.equal(M.allegatiDi(v2).length, 2); assert.equal(await D.foto("p2"), null); assert.ok(await D.foto("p1")); assert.ok(await D.video("v1"));
  const n = D.voci().length; await assert.rejects(() => D.salva(mem({ media: [foto("p1"), vid, foto("senza-file")] }), "modifica", T, "x", [], undefined, undefined, undefined, undefined, undefined, { nuovi: [] }), /non ha il suo file/); assert.equal(D.voci().length, n);
  await D.salva(Object.assign({}, D.voci().find(x => x.id === "r1"), { deleted: true }), "elimina", T, "e", []); await D.eliminaPerSempre("r1", "tommaso");
  for (const id of ["p1", "v1-p"]) assert.equal(await D.foto(id), null, id); assert.equal(await D.video("v1"), null);
});
test("v64 un ricordo vecchio (foto/audio/video nei campi storici) si legge e si salva come prima", async () => {
  const vecchio = mem({ id: "r9", photo: { id: "h1", w: 10, h: 10, bytes: 100 } }); assert.deepEqual(M.allegatiDi(vecchio).map(x => x.k), ["foto"]);
  const s = await D.salva(vecchio, "crea", T, "x", [], undefined, { id: "h1", data: jpg(2000), w: 10, h: 10 }); assert.equal(s.photo.id, "h1"); assert.ok(await D.foto("h1"));
});
test("v64 form: una sola pagina (titolo, commento, data e GPS gia' compilati), media da 0 a N con «Aggiungi al ricordo», salvabile con 0 media", () => {
  const d = src("diario.js");
  for (const k of ['data-f="titolo"', 'data-f="testo"', "bloccoQuando(", 'data-az="nuovo-media"', "function paginaMedia", 'data-az="al-conferma"', "Aggiungi al ricordo", 'data-az="al-togli"', "Nessun media: va bene anche così", "gestisciPos(el, !vec, st)"]) assert.ok(d.includes(k), k);
  assert.ok(!/data-sc="/.test(d) && !d.includes("avanti-r") && !d.includes('name="rt"'), "niente piu' passi o schede");
  assert.ok(d.indexOf("bloccoQuando(") < d.indexOf('data-az="nuovo-media"'), "data e GPS stanno sopra i media");
  for (const k of ["f", "a", "v", "m"]) assert.ok(d.includes(`["${k}", `), k);
});
test("v64 piano: la data del giorno va a capo dopo il punto; niente badge giallo sulle schede chiuse; riga «Luce»", () => { const ap = src("app.js"); assert.ok(ap.includes('esc(g.data.split(".")[0])}.<br>${esc(g.data.split(".")[1])}') && ap.includes('["Luce", luce]') && !/l\.verifica \? `<span class="lg-o lg-o-verifica">/.test(ap)); });

test("v65 pagina del media: disegna solo il riquadro del proprio tipo (gli altri non esistono: disegnarli bloccava la pagina e la foto scelta non si caricava)", () => {
  const d = src("diario.js"), i = d.indexOf("function paginaMedia"), p = d.slice(i, d.indexOf("function pulisci", i));
  assert.ok(p.includes("({ f: disegnaFoto, p: disegnaFoto, a: disegnaAudio, v: disegnaVideo, m: disegnaModello })[k](el)"));
  assert.ok(!/disegnaFoto\(el\); disegnaAudio\(el\); disegnaModello\(el\); disegnaVideo\(el\)/.test(p));
});
