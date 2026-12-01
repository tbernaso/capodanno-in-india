
const test = require("node:test"); const assert = require("node:assert/strict");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
globalThis.Motore = require("/mnt/data/app/motore.js"); require("/mnt/data/app/dati.js");
const M = globalThis.Motore, D = globalThis.Dati; const [T, G, Dv] = M.IDS; const eq = ps => ps.map(person => ({ person }));
const jpg = n => "data:image/jpeg;base64," + Buffer.alloc(n, 7).toString("base64");
const th = (n = 800) => "data:image/jpeg;base64," + Buffer.alloc(n, 9).toString("base64");
const ft = (id, n = 3000) => ({ id, data: jpg(n), w: 2000, h: 1500 });
const au = (id, n = 5000, dur = 12, mime = "audio/mp4") => ({ id, data: new Uint8Array(n).fill(5).buffer, mime, dur });
function spesa(id, euro, extra = {}) { const e = M.buildExpense({ id, currency: "EUR", amount: euro, category: "cibo", description: "Cena", payers: [{ person: G }], split: { mode: "equal", entries: eq(M.IDS) } }); return Object.assign(e, { when: Date.UTC(2026, 11, 26, 9, 0), tzMin: 330, pos: { lat: 28.61, lon: 77.2, acc: 10 } }, extra); }
function ricordo(id, extra = {}) { return M.buildMemory(Object.assign({ id, title: "Alba sul Gange", when: Date.UTC(2026, 11, 28, 1, 0), tzMin: 330, pos: { lat: 25.3, lon: 83.0, acc: 8 } }, extra)); }
const conta = store => new Promise((res, rej) => { const o = indexedDB.open("india-spese"); o.onsuccess = () => { const q = o.result.transaction(store).objectStore(store).getAllKeys(); q.onsuccess = () => { res(q.result.length); o.result.close(); }; }; o.onerror = rej; });

test("conti: creazione, modifica, eliminazione, ripristino, impostazioni, scrittura fallita", async () => {
  await D.init(); await D.init(); assert.equal(D.pronto, true); assert.equal(D.persistente, true);
  const v = await D.salva(spesa("e1", 9000), "crea", T, "Cena", []); assert.equal(v.version, 1); assert.equal(D.log()[0].kind, "spesa");
  await D.salva(Object.assign(spesa("e1", 12000), { description: "Grande" }), "modifica", G, "x", ["x"]); await D.salva(Object.assign({}, D.voci()[0], { deleted: true }), "elimina", Dv, "e");
  assert.deepEqual(Object.values(M.computeBalances(D.voci())), [0, 0, 0]); await D.salva(Object.assign({}, D.voci()[0], { deleted: false }), "ripristina", Dv, "r");
  assert.deepEqual(D.log().map(e => e.action), ["crea", "modifica", "elimina", "ripristina"]); assert.equal(D.voci()[0].version, 4);
  await D.impostaK("cambio", 101.71, T, "Cambio"); assert.equal(D.imp("cambio"), 101.71);
  const n = D.voci().length, l = D.log().length, c = spesa("bad", 100); c.id = undefined; await assert.rejects(() => D.salva(c, "crea", T, "x")); assert.equal(D.voci().length, n); assert.equal(D.log().length, l);
});
test("foto sulle spese: salvata a parte, non si perde, sostituita, tolta, rifiutata se non valida", async () => {
  const v = await D.salva(spesa("f1", 5000), "crea", G, "S", [], undefined, ft("ph1", 4000)); assert.deepEqual(Object.keys(v.photo).sort(), ["bytes", "h", "id", "w"]);
  assert.equal(JSON.stringify(D.voci()).includes("base64"), false); assert.equal(JSON.stringify(D.log()).includes("base64"), false);
  const senza = Object.assign({}, D.voci().find(x => x.id === "f1")); delete senza.photo; assert.equal((await D.salva(senza, "modifica", T, "d", [])).photo.id, "ph1");
  const s2 = await D.salva(D.voci().find(x => x.id === "f1"), "modifica", T, "f", [], undefined, ft("ph2", 2500)); assert.equal(s2.photo.id, "ph2"); assert.ok(await D.foto("ph1"));
  assert.equal((await D.salva(s2, "modifica", T, "f", [], undefined, null)).photo, null);
  const n = D.voci().length; await assert.rejects(() => D.salva(spesa("f2", 100), "crea", T, "x", [], undefined, { id: "x", data: "no", w: 1, h: 1 }), /foto non è valida/); assert.equal(D.voci().length, n);
});
test("miniature: salvata con la foto, creata una volta sola per le foto vecchie, una alla volta", async () => {
  await D.salva(spesa("m1", 1000), "crea", T, "x", [], undefined, Object.assign(ft("mp1", 4000), { thumb: th(900) })); assert.ok((await D.foto("mp1")).thumb);
  await D.salva(spesa("m2", 1000), "crea", T, "x", [], undefined, Object.assign(ft("mp2", 3000), { thumb: th(110 * 1024) })); assert.equal((await D.foto("mp2")).thumb, null);
  let ch = 0, att = 0, mx = 0; globalThis.Foto = { miniaturaDa: async () => { ch++; att++; mx = Math.max(mx, att); await new Promise(r => setTimeout(r, 10)); att--; return th(600); } };
  const r = await Promise.all([D.miniatura("mp2"), D.miniatura("mp2"), D.miniatura("mp1")]); assert.ok(r.every(Boolean)); assert.equal(ch, 1); assert.equal(mx, 1); await D.miniatura("mp2"); assert.equal(ch, 1);
  globalThis.Foto = { miniaturaDa: async () => { throw new Error("memoria"); } }; await D.salva(spesa("m3", 1000), "crea", T, "x", [], undefined, ft("mp3", 2500)); assert.equal(await D.miniatura("mp3"), null); assert.ok((await D.foto("mp3")).data.length > 1000);
});

/* ===== ricordi ===== */
test("ricordi: ognuna delle 15 combinazioni si salva e si rilegge", async () => {
  for (let mask = 1; mask < 16; mask++) {
    const id = "c" + mask, inp = { id, when: Date.UTC(2026, 11, 27, 6, 0) + mask * 60000, tzMin: 330, pos: { lat: 26.9, lon: 75.8, acc: 12 } }; let foto, audio;
    if (mask & 1) inp.title = "Titolo " + mask; if (mask & 2) inp.text = "Testo del ricordo " + mask;
    if (mask & 4) { inp.photo = { id: "pf" + mask, w: 2000, h: 1500, bytes: 3000 }; foto = ft("pf" + mask, 3000); }
    if (mask & 8) { inp.audio = { id: "pa" + mask, dur: 10 + mask, bytes: 5000, mime: "audio/mp4" }; audio = au("pa" + mask, 5000, 10 + mask); }
    const v = await D.salva(M.buildMemory(inp), "crea", T, "Ricordo", [], undefined, foto, audio);
    assert.equal(v.kind, "memory"); assert.equal(v.version, 1); assert.equal(v.createdBy, T); assert.equal(v.tzMin, 330); assert.equal(v.when, inp.when); assert.deepEqual(v.pos, inp.pos); assert.equal(!!v.photo, !!(mask & 4)); assert.equal(!!v.audio, !!(mask & 8));
  }
  assert.equal(D.ricordi().length, 15);
});
test("ricordi: audio e foto stanno a parte; i conti non vedono i ricordi", async () => {
  const r = D.ricordi().find(x => x.id === "c15"), a = await D.audio(r.audio.id); assert.ok(a && a.buf.byteLength === 5000 && a.mime === "audio/mp4" && a.dur === 25 && a.ref === "c15");
  assert.equal(JSON.stringify([D.voci(), D.log()]).includes("base64"), false); assert.deepEqual(Object.keys(r.audio).sort(), ["bytes", "dur", "id", "mime"]); assert.equal(await D.contaAudio(), 8); assert.equal(await conta("audio"), 8);
  assert.equal(D.conti().some(v => v.kind === "memory"), false); assert.equal(D.ricordi().every(v => v.kind === "memory"), true);
  const st = M.statistiche(D.voci(), { oggi: "2026-12-27" }), attese = D.voci().filter(v => v.kind === "expense" && !v.deleted).length; assert.ok(attese >= 2); assert.equal(st.numSpese, attese); assert.deepEqual(M.computeBalances(D.voci()), M.computeBalances(D.conti()));
  assert.equal(D.log().filter(e => e.ref === "c15").length, 1); assert.equal(D.log().filter(e => e.ref === "c15")[0].kind, "ricordo");
});
test("ricordi: modifica di titolo e testo non perde foto, audio, posizione, ora", async () => {
  const cur = D.ricordi().find(x => x.id === "c15"), mod = Object.assign({}, cur, { title: "Nuovo", text: "Cambiato" }); delete mod.photo; delete mod.audio;
  const v = await D.salva(mod, "modifica", G, "m", M.descriviModificaRicordo(cur, mod)); assert.equal(v.version, 2); assert.equal(v.createdBy, T); assert.equal(v.updatedBy, G); assert.equal(v.photo.id, cur.photo.id); assert.equal(v.audio.id, cur.audio.id); assert.equal(v.when, cur.when); assert.deepEqual(v.pos, cur.pos);
  const riga = D.log().filter(e => e.ref === "c15").at(-1); assert.equal(riga.prima.title, cur.title); assert.equal(riga.dopo.title, "Nuovo");
});
test("ricordi: l'audio gia' salvato non si sostituisce; si puo' aggiungere a un ricordo che non ne ha", async () => {
  const cur = D.ricordi().find(x => x.id === "c15"), v = await D.salva(Object.assign({}, cur), "modifica", T, "x", [], undefined, undefined, au("nuovo", 3000, 5)); assert.equal(v.audio.id, cur.audio.id); assert.equal(await D.audio("nuovo"), null);
  const senza = D.ricordi().find(x => x.id === "c1"), v2 = await D.salva(Object.assign({}, senza, { audio: null }), "modifica", T, "a", ["Audio aggiunto (0:07)"], undefined, undefined, au("tardi", 4000, 7)); assert.equal(v2.audio.id, "tardi"); assert.ok(await D.audio("tardi"));
  assert.equal((await D.salva(Object.assign({}, v2, { title: "ancora" }), "modifica", T, "x", [])).audio.id, "tardi");
});
test("ricordi: audio non valido, troppo grande o non audio viene rifiutato e non si scrive niente", async () => {
  const n = D.voci().length, l = D.log().length, a = await D.contaAudio(), mk = id => ricordo(id, { audio: { id: "x" + id, dur: 3, bytes: 10, mime: "audio/mp4" } });
  for (const [id, aud] of [["z1", { id: "q", data: "stringa", mime: "audio/mp4", dur: 1 }], ["z2", au("q", 13 * 1024 * 1024, 5)], ["z3", au("q", 100, 5, "video/mp4")], ["z4", { id: "q", data: new ArrayBuffer(0), mime: "audio/mp4", dur: 1 }], ["z5", au("q", 100, NaN)]])
    await assert.rejects(() => D.salva(mk(id), "crea", T, "x", [], undefined, undefined, aud), /audio non è valido/);
  assert.equal(D.voci().length, n); assert.equal(D.log().length, l); assert.equal(await D.contaAudio(), a);
  const v = await D.salva(ricordo("orf", { audio: { id: "fantasma", dur: 9, bytes: 1, mime: "audio/mp4" }, text: "x" }), "crea", T, "x", []); assert.equal(v.audio, null); assert.equal(await D.audio("fantasma"), null);
});
test("ricordi: foto sostituita e tolta, eliminazione logica e ripristino", async () => {
  const cur = D.ricordi().find(x => x.id === "c4"), v = await D.salva(Object.assign({}, cur), "modifica", T, "f", ["Foto sostituita"], undefined, ft("pfnuova", 2000)); assert.equal(v.photo.id, "pfnuova"); assert.ok(await D.foto("pf4"));
  assert.equal((await D.salva(Object.assign({}, v, { title: "Solo titolo" }), "modifica", T, "t", [], undefined, null)).photo, null);
  const c15 = D.ricordi().find(x => x.id === "c15"); await D.salva(Object.assign({}, c15, { deleted: true }), "elimina", Dv, "e"); assert.equal(D.ricordi().find(x => x.id === "c15").deleted, true); assert.ok(await D.audio(c15.audio.id));
  await D.salva(Object.assign({}, D.ricordi().find(x => x.id === "c15"), { deleted: false }), "ripristina", Dv, "r"); assert.equal(D.ricordi().find(x => x.id === "c15").deleted, false);
});

/* ===== backup ===== */
test("backup: esporta tutto, azzera, reimporta, nessun duplicato, audio identico", async () => {
  const copia = JSON.parse(JSON.stringify(await D.esporta())); assert.equal(copia.v, 3); assert.ok(copia.audio.length >= 8 && copia.foto.length >= 8); assert.equal(typeof copia.audio[0].b64, "string");
  const nV = D.voci().length, nL = D.log().length, nF = await D.contaFoto(), nA = await D.contaAudio();
  const r1 = await D.importa(copia); assert.equal(r1.nuove, 0); assert.equal(r1.aggiornate, 0); assert.equal(r1.foto, 0); assert.equal(r1.audio, 0); assert.equal(D.voci().length, nV); assert.equal(D.log().length, nL); assert.equal(await D.contaAudio(), nA);
  await D.azzera(); assert.equal(D.voci().length, 0); assert.equal(await D.contaAudio(), 0); assert.equal(await D.contaFoto(), 0);
  const r2 = await D.importa(copia); assert.equal(r2.audio, nA); assert.equal(r2.foto, nF); assert.equal(r2.audioMancanti, 0); assert.equal(r2.fotoMancanti, 0); assert.equal(D.voci().length, nV);
  const a = await D.audio("pa15"); assert.equal(a.buf.byteLength, 5000); assert.deepEqual([...new Uint8Array(a.buf).slice(0, 4)], [5, 5, 5, 5]); assert.equal(a.mime, "audio/mp4"); assert.equal(a.dur, 25); assert.equal(D.imp("cambio"), 101.71);
});
test("backup: senza audio si importa e avvisa; audio rotti o enormi si scartano, i ricordi restano", async () => {
  const base = JSON.parse(JSON.stringify(await D.esporta())), vecchio = JSON.parse(JSON.stringify(base)); delete vecchio.audio; vecchio.v = 2;
  await D.azzera(); const r = await D.importa(vecchio); assert.ok(r.nuove > 0); assert.equal(r.audio, 0); assert.ok(r.audioMancanti >= 8); assert.equal(await D.audio("pa15"), null);
  const rotto = JSON.parse(JSON.stringify(base)); rotto.audio = [{ id: "b1", b64: "@@@", mime: "audio/mp4", dur: 3 }, { id: "b2", b64: Buffer.alloc(13 * 1024 * 1024).toString("base64"), mime: "audio/mp4", dur: 3 }, { id: "b3", b64: Buffer.alloc(50).toString("base64"), mime: "video/mp4", dur: 3 }, { id: "ok", b64: Buffer.alloc(80, 2).toString("base64"), mime: "audio/mp4", dur: 3 }];
  await D.azzera(); const r2 = await D.importa(rotto); assert.equal(r2.audioScartati, 3); assert.equal(r2.audio, 1); assert.ok(await D.audio("ok")); assert.equal(await D.audio("b1"), null); assert.ok(D.ricordi().length >= 15);
});
test("backup: ricordi non plausibili scartati; foto non valide scartate; backup non valido", async () => {
  const base = (await D.esporta()).voci.find(v => v.kind === "memory");
  const r = await D.importa({ app: "india-26-27", v: 3, voci: [Object.assign({}, base, { id: "v1", title: "", text: "", photo: null, audio: null }), Object.assign({}, base, { id: "v2", tzMin: "x" }), Object.assign({}, base, { id: "v3", text: "a".repeat(20001) }), Object.assign({}, base, { id: "v4" })], log: [], foto: [{ id: "bad1", data: "xx", w: 1, h: 1 }, { id: "ok9", data: jpg(500), w: 10, h: 10 }] });
  assert.equal(r.scartate, 3); assert.equal(r.nuove, 1); assert.equal(r.fotoScartate, 1); assert.equal(r.foto, 1);
  await assert.rejects(() => D.importa({ app: "altro" }), /non è un backup/); await assert.rejects(() => D.importa(null), /non è un backup/);
  const rotta = Object.assign({}, (await D.esporta()).voci.find(v => v.kind === "expense"), { id: "rotta", payers: [{ person: G, orig: 1, eur: 1 }] }); const r2 = await D.importa({ app: "india-26-27", v: 3, voci: [rotta], log: [] }); assert.equal(r2.scartate, 1);
});
test("backup: due telefoni, ricordi di entrambi, vince l'ultima modifica", async () => {
  await D.azzera(); await D.salva(ricordo("a1", { text: "mio", audio: { id: "A1", dur: 4, bytes: 10, mime: "audio/mp4" } }), "crea", T, "A", [], undefined, undefined, au("A1", 700, 4)); const mio = JSON.parse(JSON.stringify(await D.esporta()));
  await D.azzera(); await D.salva(ricordo("b1", { text: "tuo" }), "crea", G, "B", []); const r = await D.importa(mio); assert.equal(r.nuove, 1); assert.equal(r.audio, 1); assert.equal(D.ricordi().length, 2);
  const altro = JSON.parse(JSON.stringify(await D.esporta())), x = altro.voci.find(v => v.id === "a1"); x.version = 5; x.updatedAt = Date.now() + 5000; x.text = "scritto dopo"; const r2 = await D.importa(altro); assert.equal(r2.aggiornate, 1); assert.equal(D.ricordi().find(v => v.id === "a1").text, "scritto dopo");
});
test("dati demo rimovibili", async () => { await D.salva(spesa("demo1", 777), "crea", T, "Prova", [], { demo: true }); const n = D.voci().length; assert.equal(await D.rimuoviDemo(), 1); assert.equal(D.voci().length, n - 1); assert.ok(!D.log().some(e => e.demo)); });

test("miniatura da 90 KB: accettata (limite 100 KB, per le miniature piu' grandi del Diario)", async () => {
  await D.salva(spesa("m90", 1000), "crea", T, "x", [], undefined, Object.assign(ft("mp90", 3000), { thumb: th(90 * 1024) })); assert.ok((await D.foto("mp90")).thumb);
});

/* ---------- v52: modelli 3D nei ricordi ---------- */
const mo = (id, n = 4000, v = 3, tipo = "glb") => ({ id, buf: new Uint8Array(n).fill(v).buffer, tipo, nome: "Stanza", prev: { id: id + "-p", data: jpg(900), w: 384, h: 384 } });
const sc = (id, tipo = "glb", n = 4000) => ({ id, tipo, nome: "Stanza", bytes: n, prev: { id: id + "-p", w: 384, h: 384, bytes: 700 } });
test("modello 3D nel ricordo: scheda con anteprima e file a parte; conta come contenuto; sostituito o tolto libera il vecchio file", async () => {
  await D.azzera();
  const r = await D.salva(ricordo("m1", { title: "", text: "", model: sc("mod1") }), "crea", T, "x", [], undefined, undefined, undefined, mo("mod1"));
  assert.equal(r.model.id, "mod1"); assert.equal(r.model.tipo, "glb"); assert.equal(r.model.prev.id, "mod1-p"); assert.equal(r.model.bytes, 4000);
  assert.ok(!("buf" in r.model) && JSON.stringify(r).length < 700, "nel ricordo c'e' solo la scheda, mai il file");
  const f = await D.modello("mod1"); assert.equal(f.bytes, 4000); assert.equal(Buffer.compare(Buffer.from(f.buf), Buffer.alloc(4000, 3)), 0); assert.equal(f.ref, "m1");
  const p = await D.foto("mod1-p"); assert.ok(p && p.data.startsWith("data:image/jpeg")); assert.equal(await D.contaModelli(), 1);
  assert.equal(M.anteprimaRicordo(r), "Modello 3D"); assert.deepEqual(M.elementiRicordo(r), ["modello"]);
  assert.deepEqual(M.descriviModificaRicordo(ricordo("m1", { title: "", text: "x" }), Object.assign({}, r, { text: "x" })), ["Modello 3D aggiunto"]);
  const r2 = await D.salva(Object.assign({}, JSON.parse(JSON.stringify(r)), { text: "ciao" }), "modifica", G, "x", []); assert.equal(r2.model.id, "mod1"); assert.ok(await D.modello("mod1"), "una modifica di solo testo non tocca il modello");
  const r3 = await D.salva(ricordo("m1", { title: "", text: "ciao", model: sc("mod2", "ply", 5000) }), "modifica", G, "x", [], undefined, undefined, undefined, mo("mod2", 5000, 4, "ply"));
  assert.equal(r3.model.id, "mod2"); assert.equal(await D.modello("mod1"), null); assert.ok(await D.modello("mod2")); assert.equal(await D.contaModelli(), 1);
  assert.deepEqual(M.descriviModificaRicordo(r2, r3), ["Modello 3D sostituito"]);
  const r4 = await D.salva(Object.assign({}, JSON.parse(JSON.stringify(r3)), { model: null }), "modifica", G, "x", [], undefined, undefined, undefined, null);
  assert.equal(r4.model, null); assert.equal(await D.modello("mod2"), null); assert.equal(await D.contaModelli(), 0); assert.deepEqual(M.descriviModificaRicordo(r3, r4), ["Modello 3D rimosso"]);
});
test("modello 3D: tipi e misure non validi si rifiutano; senza anteprima non si crea; il file non entra nel backup (solo la scheda)", async () => {
  await D.azzera();
  assert.throws(() => ricordo("x1", { model: Object.assign(sc("a"), { tipo: "exe" }) }), /Modello 3D non valido/);
  assert.throws(() => ricordo("x2", { model: { id: "a", tipo: "glb", nome: "n", bytes: 5 } }), /Modello 3D non valido/);
  await assert.rejects(D.salva(ricordo("x3", { model: sc("big") }), "crea", T, "x", [], undefined, undefined, undefined, Object.assign(mo("big"), { buf: new ArrayBuffer(D.MAX_MODELLO + 1) })), /non è valido o è troppo pesante/);
  await assert.rejects(D.salva(ricordo("x4", { model: sc("e") }), "crea", T, "x", [], undefined, undefined, undefined, Object.assign(mo("e"), { buf: new ArrayBuffer(0) })), /non è valido/);
  await assert.rejects(D.salva(ricordo("x5", { model: sc("t", "glb") }), "crea", T, "x", [], undefined, undefined, undefined, Object.assign(mo("t"), { tipo: "obj" })), /non è valido/);
  await assert.rejects(D.salva(ricordo("x6", { model: sc("s") }), "crea", T, "x", [], undefined, undefined, undefined, Object.assign(mo("s"), { prev: { id: "s-p", data: "data:image/png;base64,AAAA", w: 1, h: 1 } })), /non è valido/);
  assert.equal(D.voci().length, 0); assert.equal(await D.contaModelli(), 0);
  await D.salva(ricordo("m1", { model: sc("mod1") }), "crea", T, "x", [], undefined, undefined, undefined, mo("mod1"));
  const bk = await D.esporta(); assert.ok(!("modelli" in bk), "i modelli non stanno nel backup"); assert.equal(bk.voci[0].model.id, "mod1"); assert.ok(bk.foto.some(f => f.id === "mod1-p"), "l'anteprima si");
  await D.azzera(); const imp = await D.importa(JSON.parse(JSON.stringify(bk))); assert.equal(imp.modelliMancanti, 1, "dopo un ripristino il modello va riscaricato con la sincronizzazione"); assert.equal(imp.fotoMancanti, 0);
});
test("modello 3D: elimina per sempre porta via anche il file e l'anteprima; un modello in arrivo da un ricordo eliminato per sempre si scarta", async () => {
  await D.azzera();
  const r = await D.salva(ricordo("m1", { model: sc("mod1") }), "crea", T, "x", [], undefined, undefined, undefined, mo("mod1"));
  await D.salva(Object.assign({}, JSON.parse(JSON.stringify(r)), { deleted: true }), "elimina", T, "x", []); assert.ok(await D.modello("mod1"), "eliminato (non per sempre): il file resta, si puo' ripristinare");
  await D.eliminaPerSempre("m1", T); assert.equal(await D.modello("mod1"), null); assert.equal(await D.foto("mod1-p"), null); assert.equal(await D.contaModelli(), 0); assert.equal(D.voci()[0].model, null);
  const arrivo = await D.importa({ app: D.FORMATO, voci: [], log: [], impostazioni: {}, foto: [], audio: [], modelli: [{ id: "mod1", buf: new Uint8Array(100).fill(1).buffer, tipo: "glb", nome: "n", ref: "m1" }, { id: "brutto", buf: new Uint8Array(100).buffer, tipo: "exe", nome: "n", ref: "zz" }] });
  assert.equal(arrivo.modelli, 0); assert.equal(arrivo.modelliScartati, 2); assert.equal(await D.contaModelli(), 0);
});
