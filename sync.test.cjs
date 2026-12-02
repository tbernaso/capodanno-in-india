
const test = require("node:test"); const assert = require("node:assert/strict"); const vm = require("node:vm"); const fs = require("node:fs");
const { IDBFactory, IDBKeyRange } = require("fake-indexeddb"); const { crea } = require("./fake-supabase.cjs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), sleep = ms => new Promise(r => setTimeout(r, ms)), plain = x => JSON.parse(JSON.stringify(x));
const MAIL = "viaggio@example.com", PW = "password-lunga-123", CHIAVE = "chiave-pubblica-finta";
const jpg = n => "data:image/jpeg;base64," + Buffer.alloc(n, 7).toString("base64");
const bytes = (n, v) => new Uint8Array(n).fill(v).buffer;

/* un "telefono": archivio proprio (IndexedDB e localStorage), con i file veri dell'app caricati in un contesto separato */
function telefono(srv, o = {}) {
  const idb = o.idb || new IDBFactory(), store = o.store || new Map();
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const sb = { indexedDB: idb, IDBKeyRange, localStorage, fetch, Blob, AbortController, URL, crypto: require("node:crypto").webcrypto, btoa, atob, ArrayBuffer, Uint8Array, console,
    setTimeout, clearTimeout, setInterval: (f, ms) => { const t = setInterval(f, ms); t.unref(); return t; }, navigator: { onLine: true } };
  vm.createContext(sb);
  for (const f of ["motore.js", "dati.js", "sync.js"]) vm.runInContext(src(f), sb, { filename: f });
  const t = { sb, idb, store, srv, D: sb.Dati, M: sb.Motore, S: sb.Sync,
    async avvia(auto = false) { await sb.Dati.init(); sb.Sync.configura({ url: srv.url, anonKey: CHIAVE, auto }); return t; },
    async entra() { const r = await sb.Sync.accedi(MAIL, PW); assert.equal(r.ok, true); await sb.Sync.ora(); return t; },
    async sync() { return plain(await sb.Sync.ora()); },
    stato: () => plain(sb.Sync.stato()),
    riavvia: () => telefono(srv, { idb, store }) };
  return t;
}
async function conServer(fn) { const srv = await crea(); try { await fn(srv); } finally { await srv.chiudi(); } }
const [T, G, Dv] = require(A + "motore.js").IDS;
function spesa(t, id, euro = 9000, extra = {}) { const M = t.M, e = M.buildExpense({ id, currency: "EUR", amount: euro, category: "ristoranti", description: "Cena " + id, payers: [{ person: G }], split: { mode: "equal", entries: M.IDS.map(person => ({ person })) } }); return Object.assign(e, { when: Date.UTC(2026, 11, 26, 9, 0), tzMin: 330, pos: { lat: 28.61, lon: 77.2, acc: 10 } }, extra); }
function ricordo(t, id, extra = {}) { return t.M.buildMemory(Object.assign({ id, title: "Alba " + id, when: Date.UTC(2026, 11, 28, 1, 0), tzMin: 330, pos: { lat: 25.3, lon: 83.0, acc: 8, age: 3000 } }, extra)); }
const posts = srv => srv.S.richieste.filter(r => r.m === "POST" && !r.p.startsWith("/auth/"));
const ft = (id, n = 3000) => ({ id, data: jpg(n), w: 2000, h: 1500 });
const au = (id, n = 5000, v = 5) => ({ id, data: bytes(n, v), mime: "audio/mp4", dur: 12 });

test("il formato delle date di Postgres (6 decimali) si legge", () => { assert.ok(Number.isFinite(Date.parse("2026-12-21T10:00:00.123456+00:00"))); });

test("non configurata: l'app funziona e non fa nessuna richiesta", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); t.S.configura({ url: "", anonKey: "" });
  assert.equal(t.stato().stato, "off"); assert.equal(t.stato().configurato, false);
  await t.D.salva(spesa(t, "e1"), "crea", T, "x", []); assert.equal(t.D.voci().length, 1);
  await t.S.ora(); assert.equal(srv.S.richieste.length, 0);
}));

test("accesso: password sbagliata, nessuna rete, poi giusta; si resta collegati dopo il riavvio", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); assert.equal(t.stato().stato, "accesso");
  let r = plain(await t.S.accedi(MAIL, "sbagliata")); assert.equal(r.ok, false); assert.ok(r.errore.includes("non corretti"));
  r = plain(await t.S.accedi("", "")); assert.equal(r.ok, false);
  srv.S.giu = true; r = plain(await t.S.accedi(MAIL, PW)); assert.equal(r.ok, false); assert.ok(r.errore.includes("Nessuna rete")); srv.S.giu = false;
  r = plain(await t.S.accedi(MAIL, PW)); assert.equal(r.ok, true); await t.S.ora(); assert.equal(t.stato().stato, "ok"); assert.equal(t.stato().email, MAIL);
  const t2 = await t.riavvia().avvia(); assert.equal(t2.stato().connesso, true); assert.notEqual(t2.stato().stato, "accesso");
  t2.S.esci(); assert.equal(t2.stato().stato, "accesso");
}));

test("A -> server -> B: voci, registro, foto e audio arrivano identici", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(); await A1.entra();
  await A1.D.salva(spesa(A1, "e1", 12000), "crea", G, "Cena", ["x"]);
  await A1.D.salva(ricordo(A1, "r1", { text: "Barche e fumo" }), "crea", T, "Alba", [], undefined, ft("f1"), au("a1", 6000, 9));
  await A1.D.impostaK("cambio", 101.7, T, "Cambio");
  const s = await A1.sync(); assert.equal(s.stato, "ok"); assert.equal(s.inAttesa, 0);
  assert.equal(srv.S.t.voci.size, 2); assert.equal(srv.S.t.registro.size, A1.D.log().length); assert.equal(srv.S.t.media.size, 2); assert.equal(srv.S.file.size, 2); assert.equal(srv.S.t.impostazioni.size, 1);
  assert.equal(srv.S.t.voci.get("e1").kind, "expense"); assert.equal(srv.S.t.voci.get("r1").version, 1);
  const B = await telefono(srv).avvia(); await B.entra(); assert.equal(B.stato().stato, "ok");
  assert.deepEqual(plain(B.D.voci().map(v => v.id).sort()), ["e1", "r1"]); assert.equal(B.D.log().length, A1.D.log().length); assert.equal(B.D.imp("cambio"), 101.7);
  assert.equal(plain(B.D.voci().find(v => v.id === "e1")).amountEUR, 12000);
  const f = await B.D.foto("f1"); assert.equal(f.data, jpg(3000)); assert.equal(f.w, 2000);
  const a = await B.D.audio("a1"); assert.equal(Buffer.compare(Buffer.from(a.buf), Buffer.alloc(6000, 9)), 0); assert.equal(a.mime, "audio/mp4"); assert.equal(a.dur, 12);
  assert.equal(B.stato().inAttesa, 0); assert.equal(posts(srv).filter(r => r.p.startsWith("/storage")).length, 2);   // B non ha rimandato niente
}));

test("modifiche, eliminazione e ripristino viaggiano nei due versi", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), B = await telefono(srv).avvia(); await A1.entra(); await B.entra();
  await A1.D.salva(spesa(A1, "e1"), "crea", G, "x", []); await A1.sync(); await B.sync();
  await B.D.salva(Object.assign(plain(B.D.voci()[0]), { description: "Cena grande" }), "modifica", Dv, "m", ["d"]); await B.sync(); await A1.sync();
  assert.equal(plain(A1.D.voci()[0]).description, "Cena grande"); assert.equal(A1.D.voci()[0].version, 2);
  await A1.D.salva(Object.assign(plain(A1.D.voci()[0]), { deleted: true }), "elimina", G, "e"); await A1.sync(); await B.sync();
  assert.equal(B.D.voci()[0].deleted, true); assert.equal(srv.S.t.voci.get("e1").deleted, true); assert.equal(srv.S.t.voci.size, 1);   // la riga resta online
  await B.D.salva(Object.assign(plain(B.D.voci()[0]), { deleted: false }), "ripristina", T, "r"); await B.sync(); await A1.sync();
  assert.equal(A1.D.voci()[0].deleted, false); assert.equal(A1.D.voci()[0].version, 4);
  assert.deepEqual(plain(A1.D.log().map(e => e.id).sort()), plain(B.D.log().map(e => e.id).sort()));   // stessa cronologia sui due telefoni
}));

test("conflitto: due modifiche offline sulla stessa voce, vince la piu' recente su tutti e due", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), B = await telefono(srv).avvia(); await A1.entra(); await B.entra();
  await A1.D.salva(spesa(A1, "e1"), "crea", G, "x", []); await A1.sync(); await B.sync();
  await A1.D.salva(Object.assign(plain(A1.D.voci()[0]), { description: "versione di A" }), "modifica", G, "a", []);
  await sleep(15);
  await B.D.salva(Object.assign(plain(B.D.voci()[0]), { description: "versione di B" }), "modifica", Dv, "b", []);   // piu' recente
  await A1.sync(); await B.sync(); await A1.sync();
  for (const t of [A1, B]) assert.equal(plain(t.D.voci()[0]).description, "versione di B");
  assert.equal(srv.S.t.voci.get("e1").data.description, "versione di B"); assert.equal(A1.stato().inAttesa, 0); assert.equal(B.stato().inAttesa, 0);
  assert.equal(A1.D.log().length, B.D.log().length);   // la modifica di A resta nella cronologia di tutti
  // la versione piu' alta vince anche se piu' vecchia
  await A1.D.salva(Object.assign(plain(A1.D.voci()[0]), { description: "v4" }), "modifica", G, "a", []); await A1.D.salva(Object.assign(plain(A1.D.voci()[0]), { description: "v5" }), "modifica", G, "a", []);
  await sleep(15); await B.D.salva(Object.assign(plain(B.D.voci()[0]), { description: "v4 di B, piu recente" }), "modifica", Dv, "b", []);
  await B.sync(); await A1.sync(); await B.sync(); for (const t of [A1, B]) assert.equal(plain(t.D.voci()[0]).description, "v5");
}));

test("senza rete: si salva lo stesso, poi si manda tutto al ritorno della rete", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); srv.S.giu = true;
  await t.D.salva(spesa(t, "e1"), "crea", G, "x", []); await t.D.salva(ricordo(t, "r1"), "crea", T, "r", [], undefined, ft("f1"));
  assert.equal(t.D.voci().length, 2);
  let s = await t.sync(); assert.equal(s.stato, "offline"); assert.ok(s.inAttesa >= 4);
  assert.equal(t.D.voci().length, 2); assert.equal(await t.D.foto("f1") !== null, true);    // niente perso, niente bloccato
  srv.S.giu = false; s = await t.sync(); assert.equal(s.stato, "ok"); assert.equal(s.inAttesa, 0); assert.equal(srv.S.t.voci.size, 2); assert.equal(srv.S.file.size, 1);
}));

test("errore del server: l'app non si blocca, lo dice, e riprova", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra();
  await t.D.salva(spesa(t, "e1"), "crea", G, "x", []); srv.S.e500 = 1;
  let s = await t.sync(); assert.equal(s.stato, "errore"); assert.ok(s.errore.length > 0); assert.equal(t.D.voci().length, 1); assert.ok(s.inAttesa > 0);
  await t.D.salva(spesa(t, "e2"), "crea", G, "y", []); assert.equal(t.D.voci().length, 2);   // si salva anche con il server in errore
  s = await t.sync(); assert.equal(s.stato, "ok"); assert.equal(srv.S.t.voci.size, 2);
}));

test("accesso scaduto: si rinnova da solo; se non si puo' si chiede di rientrare e i dati restano", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); await t.D.salva(spesa(t, "e1"), "crea", G, "x", []);
  srv.scadiAccessi();                                   // il server non riconosce piu' il token: serve il rinnovo
  let s = await t.sync(); assert.equal(s.stato, "ok"); assert.equal(srv.S.t.voci.size, 1);
  await t.D.salva(spesa(t, "e2"), "crea", G, "y", []); srv.scadiAccessi(); srv.S.rifiutaRefresh = true;
  s = await t.sync(); assert.equal(s.stato, "accesso"); assert.equal(s.connesso, false); assert.equal(t.D.voci().length, 2); assert.ok(s.inAttesa > 0);
  srv.S.rifiutaRefresh = false; await t.entra(); assert.equal(t.stato().stato, "ok"); assert.equal(srv.S.t.voci.size, 2);
}));

test("una voce rifiutata dal server non blocca le altre, e si riprova da sola quando il server la accetta", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); srv.S.rifiutaId.add("e2");
  for (const id of ["e1", "e2", "e3"]) await t.D.salva(spesa(t, id), "crea", G, id, []);
  let s = await t.sync(); assert.equal(s.stato, "errore"); assert.equal(s.rifiutate, 1); assert.ok(s.errore.includes("1 modifica"));
  assert.deepEqual([...srv.S.t.voci.keys()].sort(), ["e1", "e3"]); assert.equal(t.D.voci().length, 3);
  srv.S.rifiutaId.clear(); s = await t.sync(); assert.equal(s.stato, "ok"); assert.equal(srv.S.t.voci.size, 3);
}));

test("rilanciare non rimanda niente; il riavvio del telefono nemmeno", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra();
  await t.D.salva(ricordo(t, "r1"), "crea", T, "r", [], undefined, ft("f1"), au("a1")); await t.D.salva(spesa(t, "e1"), "crea", G, "x", []); await t.sync();
  srv.S.richieste.length = 0; await t.sync(); await t.sync(); assert.equal(posts(srv).length, 0);
  const t2 = await t.riavvia().avvia(); srv.S.richieste.length = 0; await t2.sync(); assert.equal(posts(srv).length, 0); assert.equal(t2.stato().stato, "ok"); assert.equal(t2.D.voci().length, 2);
}));

test("i dati d'esempio non vanno online", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra();
  await t.D.salva(spesa(t, "d1"), "crea", G, "demo", [], { demo: true }); await t.D.salva(spesa(t, "e1"), "crea", G, "vera", []);
  const s = await t.sync(); assert.equal(s.stato, "ok"); assert.deepEqual([...srv.S.t.voci.keys()], ["e1"]); assert.equal(srv.S.t.registro.size, 1);
}));

test("il cambio euro/rupie: vince l'impostazione piu' recente", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), B = await telefono(srv).avvia(); await A1.entra(); await B.entra();
  await A1.D.impostaK("cambio", 100, T, "a"); await A1.sync(); await B.sync(); assert.equal(B.D.imp("cambio"), 100);
  await sleep(10); await B.D.impostaK("cambio", 105, G, "b"); await B.sync(); await A1.sync(); assert.equal(A1.D.imp("cambio"), 105);
}));

test("archivio del telefono svuotato: si riscarica tutto dal server", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra();
  await t.D.salva(spesa(t, "e1"), "crea", G, "x", []); await t.D.salva(ricordo(t, "r1"), "crea", T, "r", [], undefined, ft("f1")); await t.sync();
  await t.D.azzera(); assert.equal(t.D.voci().length, 0);
  const s = await t.sync(); assert.equal(s.stato, "ok"); assert.equal(t.D.voci().length, 2); assert.equal((await t.D.foto("f1")).data, jpg(3000)); assert.equal(t.D.log().length, 2);
}));

test("molte voci: scaricate e inviate a pagine, senza perderne", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), B = await telefono(srv).avvia(); await A1.entra(); await B.entra();
  for (let i = 0; i < 130; i++) await A1.D.salva(spesa(A1, "m" + i, 1000 + i), "crea", G, "x" + i, []);
  assert.equal((await A1.sync()).stato, "ok"); assert.equal(srv.S.t.voci.size, 130); assert.equal(srv.S.t.registro.size, 130);
  assert.equal((await B.sync()).stato, "ok"); assert.equal(B.D.voci().length, 130); assert.equal(B.D.log().length, 130);
  assert.equal(B.D.voci().reduce((a, v) => a + v.amountEUR, 0), A1.D.voci().reduce((a, v) => a + v.amountEUR, 0));
}));

test("foto e audio: l'altro telefono le riceve prima di vedere il ricordo, e non ne manca nessuna", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), B = await telefono(srv).avvia(); await A1.entra(); await B.entra();
  for (let i = 0; i < 8; i++) await A1.D.salva(ricordo(A1, "r" + i), "crea", T, "r", [], undefined, ft("f" + i, 2000 + i), i % 2 ? au("a" + i, 3000 + i, i) : undefined);
  await A1.sync(); const s = await B.sync(); assert.equal(s.stato, "ok");   // 8 foto + 4 audio, a gruppi di 6 per giro
  assert.equal(await B.D.contaFoto(), 8); assert.equal(await B.D.contaAudio(), 4); assert.equal(B.stato().inAttesa, 0);
  assert.equal(Buffer.compare(Buffer.from((await B.D.audio("a3")).buf), Buffer.alloc(3003, 3)), 0);
}));

test("una foto che l'altro telefono non ha ancora caricato non blocca niente", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), B = await telefono(srv).avvia(); await A1.entra(); await B.entra();
  await A1.D.salva(ricordo(A1, "r1"), "crea", T, "r", [], undefined, ft("f1")); await A1.D.salva(spesa(A1, "e1"), "crea", G, "x", []);
  const arrivo = Object.assign({}, plain(A1.D.voci().find(v => v.id === "r1"))); // simulo: la voce e' online ma il file no
  srv.S.t.voci.set("r1", { id: "r1", kind: "memory", version: 1, updated_at: arrivo.updatedAt, deleted: false, data: arrivo, server_at: "2026-12-28T10:00:00.000000+00:00" });
  const s = await B.sync(); assert.equal(s.stato, "ok"); assert.equal(B.D.voci().length, 1); assert.equal(await B.D.foto("f1"), null);   // la voce c'e', la foto arrivera' dopo
  await A1.sync(); const s2 = await B.sync(); assert.equal(s2.stato, "ok"); assert.equal((await B.D.foto("f1")).data, jpg(3000));
}));

test("automatica: dopo un salvataggio parte da sola in pochi secondi", { timeout: 20000 }, () => conServer(async srv => {
  const t = await telefono(srv).avvia(true); const r = plain(await t.S.accedi(MAIL, PW)); assert.equal(r.ok, true); await t.S.ora();
  await t.D.salva(spesa(t, "e1"), "crea", G, "x", []);
  const t0 = Date.now(); while (!srv.S.t.voci.has("e1") && Date.now() - t0 < 8000) await sleep(100);
  assert.ok(srv.S.t.voci.has("e1")); assert.ok(Date.now() - t0 < 6000);
  await sleep(300); assert.equal(t.stato().stato, "ok");
}));

test("sicurezza: la chiave e il token non finiscono nello stato ne' nei messaggi", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); srv.S.e500 = 1; await t.D.salva(spesa(t, "e1"), "crea", G, "x", []); const s = await t.sync();
  const testo = JSON.stringify(s); assert.ok(!testo.includes(CHIAVE)); assert.ok(!testo.includes("acc-")); assert.ok(!testo.includes("ref-")); assert.ok(!testo.includes("eyJ"));
  const righe = src("sync.js").split("\n").filter(l => l.includes("service_role") && !l.trim().startsWith("/*"));   // l'unica menzione e' il controllo che RIFIUTA quella chiave
  assert.equal(righe.length, 1); assert.ok(righe[0].includes("j.role === \"service_role\"")); assert.ok(!src("sync-config.js").includes("service_role") || src("sync-config.js").includes("MAI"));
}));

test("chiave segreta o indirizzo sbagliato: la sincronizzazione resta spenta e lo dice", () => conServer(async srv => {
  const t = await telefono(srv).avvia();
  const jwt = r => ["e30", Buffer.from(JSON.stringify({ role: r })).toString("base64url"), "firma"].join(".");
  for (const k of ["sb_secret_abc123", jwt("service_role")]) { t.S.configura({ url: srv.url, anonKey: k }); const s = t.stato(); assert.equal(s.configurato, false); assert.equal(s.stato, "off"); assert.ok(s.errore.includes("segreta")); }
  for (const k of ["sb_publishable_abc123", jwt("anon")]) { t.S.configura({ url: srv.url, anonKey: k, auto: false }); assert.equal(t.stato().configurato, true); assert.equal(t.stato().errore, ""); }
  t.S.configura({ url: "xyz.supabase.co", anonKey: "sb_publishable_abc" }); assert.equal(t.stato().configurato, false); assert.ok(t.stato().errore.includes("https://"));
  t.S.configura({ url: "", anonKey: "" }); assert.equal(t.stato().errore, ""); assert.equal(srv.S.richieste.length, 0);
}));

test("l'indirizzo copiato con /rest/v1/ in fondo funziona lo stesso", () => conServer(async srv => {
  const t = await telefono(srv).avvia();
  for (const fine of ["", "/", "/rest/v1/", "/rest/v1", "/auth/v1/token?x=1"]) { t.S.configura({ url: srv.url + fine, anonKey: "sb_publishable_abc", auto: false }); assert.equal(t.stato().configurato, true, fine); assert.equal(t.stato().errore, ""); }
  t.S.configura({ url: srv.url + "/rest/v1/", anonKey: CHIAVE, auto: false }); await t.S.accedi(MAIL, PW); await t.S.ora();
  assert.equal(t.stato().stato, "ok"); assert.ok(srv.S.richieste.every(r => !r.p.includes("/rest/v1/rest/v1")));
  t.S.configura({ url: "https://", anonKey: "sb_publishable_abc" }); assert.equal(t.stato().configurato, false); assert.ok(t.stato().errore.length > 0);
}));
test("la configurazione vera dell'app ha l'indirizzo e la chiave giusti e non la chiave segreta", () => {
  const c = fs.readFileSync(A + "sync-config.js", "utf8"), sb = {}; vm.createContext(sb); vm.runInContext(c.replace("window.", "this."), sb);
  assert.equal(sb.SYNC_CONFIG.url, "https://nyeaylzwlczoyvdnryhg.supabase.co"); assert.ok(/^sb_publishable_[A-Za-z0-9_]{20,}$/.test(sb.SYNC_CONFIG.anonKey)); assert.ok(!/secret|service_role/i.test(sb.SYNC_CONFIG.anonKey));
});

test("un ricordo d'esempio non va online (ne' la sua cronologia)", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra();
  await t.D.salva(ricordo(t, "demo-r1"), "crea", T, "demo", [], { demo: true }); await t.D.salva(ricordo(t, "r-vero"), "crea", T, "vero", []);
  const s = await t.sync(); assert.equal(s.stato, "ok"); assert.deepEqual([...srv.S.t.voci.keys()], ["r-vero"]); assert.equal(srv.S.t.registro.size, 1);
  assert.equal(await t.D.rimuoviDemo(), 1); assert.equal(t.D.voci().length, 1);
}));

test("luoghi visti: due telefoni spuntano luoghi diversi e si sommano; sullo stesso vince l'ultimo; si toglie la spunta senza cancellare nulla", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), B = await telefono(srv).avvia(); await A1.entra(); await B.entra();
  await A1.D.impostaK("visto:l-taj", true, T, "Taj Mahal: visto"); await B.D.impostaK("visto:l-amber", true, G, "Amber: visto");        // offline l'uno dall'altro
  await A1.sync(); await B.sync(); await A1.sync();
  for (const t of [A1, B]) { assert.equal(t.D.imp("visto:l-taj"), true); assert.equal(t.D.imp("visto:l-amber"), true); }
  await sleep(10); await B.D.impostaK("visto:l-taj", false, G, "Taj Mahal: da vedere"); await B.sync(); await A1.sync();
  assert.equal(A1.D.imp("visto:l-taj"), false); assert.equal(srv.S.t.impostazioni.get("visto:l-taj").data.valore, false); assert.equal(srv.S.t.impostazioni.size, 2);   // la riga resta online, con valore false
  assert.equal(A1.stato().inAttesa, 0); assert.equal(B.stato().inAttesa, 0);
}));

/* ============ ruoli, Kit riservato, accesso richiesto ============ */
const MAIL_O = "ospite@example.com", PW_O = "password-ospite-456";
async function entraOspite(t) { const r = plain(await t.S.accedi(MAIL_O, PW_O)); assert.equal(r.ok, true); await t.S.ora(); return t; }
const KIT = (n = 1) => ({ id: "k-voli", data: { id: "k-voli", titolo: "Voli", valore: "", voci: Array.from({ length: n }, (_, i) => ["Volo " + i, "dettaglio"]) }, updated_at: "2026-12-01T00:00:0" + n + "Z" });
const metti = (srv, r) => srv.S.t.riservato.set(r.id, r);

test("ruolo: si legge dal token, resta dopo il riavvio e quando la sessione scade; senza metadati si e' viaggiatore", () => conServer(async srv => {
  const V = await telefono(srv).avvia(); await V.entra(); assert.equal(V.stato().ospite, false);
  const O = await telefono(srv).avvia(); await entraOspite(O); assert.equal(O.stato().ospite, true); assert.equal(O.stato().stato, "ok");
  const O2 = await O.riavvia().avvia(); assert.equal(O2.stato().ospite, true);
  srv.scadiAccessi(); srv.S.rifiutaRefresh = true; const s = await O2.sync(); assert.equal(s.connesso, false); assert.equal(s.ospite, true);   // sessione persa: il telefono resta ospite
  const finta = (tok) => new Map([["sync.sessione", JSON.stringify({ access_token: tok, refresh_token: "r", scade: Date.now() + 3600000, email: "x@x.it" })]]);
  const b = o => ["e30", Buffer.from(JSON.stringify(o)).toString("base64url"), "f"].join(".");
  for (const [tok, atteso] of [["non-un-jwt", false], [b({}), false], [b({ app_metadata: {} }), false], [b({ app_metadata: { ruolo: "Ospite" } }), true], [b({ app_metadata: { ruolo: " ospite " } }), true], [b({ user_metadata: { ruolo: "ospite" } }), false], [b({ app_metadata: { ruolo: "viaggiatore" } }), false], ["a.b", false], ["", false]])
    assert.equal((await telefono(srv, { store: finta(tok) }).avvia()).stato().ospite, atteso, tok);
}));
test("ospite: scarica solo i ricordi (con foto e audio) e le spunte; mai spese, cronologia, cambio o Kit; non manda niente", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(); await A1.entra();
  await A1.D.salva(spesa(A1, "e1", 12000), "crea", G, "Cena", []);
  await A1.D.salva(ricordo(A1, "r1", { text: "Barche" }), "crea", T, "Alba", [], undefined, ft("f1"), au("a1", 6000, 9));
  await A1.D.impostaK("cambio", 101.7, T, "Cambio"); await A1.D.impostaK("visto:l-taj", true, T, "Taj: visto"); await A1.sync(); metti(srv, KIT());
  const O = await telefono(srv).avvia(); srv.S.richieste.length = 0; await entraOspite(O);
  const s = O.stato(); assert.equal(s.ospite, true); assert.equal(s.stato, "ok"); assert.equal(s.inAttesa, 0);
  assert.deepEqual(plain(O.D.voci().map(v => v.id)), ["r1"]); assert.equal(O.D.log().length, 0); assert.equal(O.D.imp("visto:l-taj"), true); assert.equal(O.D.imp("cambio"), undefined);
  assert.equal((await O.D.foto("f1")).data, jpg(3000)); assert.equal(Buffer.compare(Buffer.from((await O.D.audio("a1")).buf), Buffer.alloc(6000, 9)), 0);
  assert.deepEqual(plain(O.S.riservato()), {}); assert.equal(posts(srv).length, 0);
  const lette = srv.S.richieste.map(r => r.p.split("/")[3]); assert.ok(!lette.includes("registro") && !lette.includes("riservato"), "l'ospite non deve nemmeno chiederli: " + lette);
}));
test("ospite: anche con qualcosa di nuovo sul telefono non viene mandato niente; le spunte degli altri arrivano", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(), O = await telefono(srv).avvia(); await A1.entra(); await entraOspite(O);
  await assert.rejects(O.D.salva(ricordo(O, "x"), "crea", T, "locale", []), /sola lettura/); await assert.rejects(O.D.impostaK("visto:l-taj", true, T, "x"), /sola lettura/); srv.S.richieste.length = 0;
  assert.equal(O.D.voci().length, 0); const s = await O.sync(); assert.equal(s.stato, "ok"); assert.equal(s.inAttesa, 0); assert.equal(posts(srv).length, 0); assert.equal(srv.S.t.voci.size, 0);
  await A1.D.impostaK("visto:l-amber", true, G, "Amber"); await A1.sync(); await O.sync(); assert.equal(O.D.imp("visto:l-amber"), true);
  await A1.D.salva(ricordo(A1, "r2"), "crea", T, "Nuovo", []); await A1.D.salva(spesa(A1, "e9"), "crea", G, "spesa", []); await A1.sync(); await O.sync();
  assert.deepEqual(plain(O.D.voci().map(v => v.id).sort()), ["r2"]);
}));
test("Kit riservato: il viaggiatore lo scarica, lo tiene anche senza rete o dopo il riavvio, lo vede aggiornarsi; Esci lo toglie dal telefono", () => conServer(async srv => {
  metti(srv, KIT(1)); const t = await telefono(srv).avvia(); await t.entra();
  assert.equal(plain(t.S.riservato())["k-voli"].titolo, "Voli"); assert.equal(plain(t.S.riservato())["k-voli"].voci.length, 1);
  srv.S.giu = true; const t2 = await t.riavvia().avvia(); assert.equal(plain(t2.S.riservato())["k-voli"].voci.length, 1);                                  // senza rete
  assert.equal((await t2.sync()).stato, "offline"); assert.equal(plain(t2.S.riservato())["k-voli"].voci.length, 1);
  srv.S.giu = false; metti(srv, KIT(2)); await t2.sync(); assert.equal(plain(t2.S.riservato())["k-voli"].voci.length, 2);
  t2.S.esci(); assert.deepEqual(plain(t2.S.riservato()), {}); assert.equal(t2.D.voci().length, 0);
}));
test("Kit riservato: una tabella ancora inesistente (404) non blocca la sincronizzazione del resto", () => conServer(async srv => {
  srv.S.senzaRiservato = true; const t = await telefono(srv).avvia(); await t.entra(); await t.D.salva(spesa(t, "e1"), "crea", G, "x", []);
  const s = await t.sync(); assert.equal(s.stato, "ok"); assert.equal(srv.S.t.voci.size, 1); assert.deepEqual(plain(t.S.riservato()), {});
}));
test("accesso richiesto: sbloccato dopo il login, resta sbloccato con la sessione scaduta o senza rete, si richiude solo con Esci", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); assert.equal(t.stato().sbloccato, false); assert.equal(t.stato().stato, "accesso");
  await t.entra(); assert.equal(t.stato().sbloccato, true);
  srv.scadiAccessi(); srv.S.rifiutaRefresh = true; await t.sync(); assert.equal(t.stato().connesso, false); assert.equal(t.stato().sbloccato, true);
  srv.S.giu = true; const t2 = await t.riavvia().avvia(); assert.equal(t2.stato().sbloccato, true);                                       // riaperta senza rete e senza sessione: non si blocca
  t2.S.esci(); assert.equal(t2.stato().sbloccato, false); assert.equal((await t2.riavvia().avvia()).stato().sbloccato, false);
  srv.S.giu = false; srv.S.rifiutaRefresh = false;
  const store = new Map([["sync.sessione", JSON.stringify({ access_token: "acc-1", refresh_token: "ref-1", scade: Date.now() + 3600000, email: MAIL })]]);       // sessione di una versione precedente
  const t3 = await telefono(srv, { store }).avvia(); assert.equal(t3.stato().sbloccato, true); assert.equal(store.get("sync.sbloccato"), "true");
  const t4 = await telefono(srv).avvia(); t4.S.configura({ url: "", anonKey: "" }); assert.equal(t4.stato().sbloccato, true); assert.equal(t4.stato().stato, "off");   // sincronizzazione spenta: mai bloccata
}));
test("accesso: password sbagliata o nessuna rete non sbloccano", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); let r = plain(await t.S.accedi(MAIL, "sbagliata")); assert.equal(r.ok, false); assert.equal(t.stato().sbloccato, false);
  srv.S.giu = true; r = plain(await t.S.accedi(MAIL, PW)); assert.equal(r.ok, false); assert.equal(t.stato().sbloccato, false);
  srv.S.giu = false; r = plain(await t.S.accedi(MAIL, PW)); assert.equal(r.ok, true); assert.equal(t.stato().sbloccato, true);
}));

test("dopo Esci un telefono ospite non ridiventa viaggiatore; un viaggiatore che esce puo' scrivere solo dopo aver rifatto l'accesso", () => conServer(async srv => {
  const O = await telefono(srv).avvia(); await entraOspite(O); O.S.esci(); assert.equal(O.stato().ospite, false); assert.equal(O.stato().sbloccato, false);
  const V = await telefono(srv).avvia(); await V.entra(); await V.D.salva(spesa(V, "e1"), "crea", G, "x", []); assert.equal(V.D.voci().length, 1);   // il viaggiatore scrive
}));

test("ricordo di un luogo: l'altro telefono riceve foto, commento, id del luogo e posizione del luogo; modificarlo non perde il collegamento", () => conServer(async srv => {
  const a = await telefono(srv).avvia(), b = await telefono(srv).avvia(); await a.entra(); await b.entra();
  const mem = ricordo(a, "rl1", { title: "Taj Mahal", text: "Alba bellissima", luogo: "l-taj", photo: { id: "fl1", w: 2000, h: 1500, bytes: 3000 }, pos: { lat: 27.1751, lon: 78.0421, acc: null, fonte: "luogo" } });
  await a.D.salva(mem, "crea", T, "x", [], undefined, ft("fl1")); await a.sync(); await b.sync();
  const r = b.D.voci().find(v => v.id === "rl1"); assert.ok(r, "il ricordo non e' arrivato"); assert.equal(r.luogo, "l-taj"); assert.equal(r.text, "Alba bellissima"); assert.deepEqual(plain(r.pos), { lat: 27.1751, lon: 78.0421, acc: null, fonte: "luogo" });
  assert.ok(await b.D.foto("fl1"), "la foto non e' arrivata");
  await b.D.salva(Object.assign({}, plain(r), { text: "Alba bellissima, poi la colazione" }), "modifica", G, "x", []); await b.sync(); await a.sync();
  const r2 = a.D.voci().find(v => v.id === "rl1"); assert.equal(r2.luogo, "l-taj"); assert.equal(r2.version, 2); assert.match(r2.text, /colazione/);
}));

test("Da chiudere: la spunta fatta su un telefono arriva agli altri ma non all'ospite; vince l'ultima scelta; la chiave non dipende dal numero davanti", () => conServer(async srv => {
  const MM = require(A + "motore.js"), a = await telefono(srv).avvia(), b = await telefono(srv).avvia(); await a.entra(); await b.entra();
  const k = MM.chiaveChiuso("01 · Anticipo"), k2 = MM.chiaveChiuso("03 · Capodanno"); assert.equal(k, "chiuso:anticipo");
  await a.D.impostaK(k, true, T, "Da chiudere · 01 · Anticipo: fatto"); await a.D.impostaK(k2, true, T, "Da chiudere · Capodanno: fatto"); await a.sync(); await b.sync();
  assert.equal(b.D.imp(k), true); assert.equal(b.D.impInfo(k).by, T); assert.equal(b.D.imp(k2), true);
  await sleep(8); await b.D.impostaK(k, false, G, "Da chiudere · Anticipo: da fare"); await b.sync(); await a.sync(); assert.equal(a.D.imp(k), false); assert.equal(a.D.impInfo(k).by, G); assert.equal(a.D.imp(k2), true);
  const O = await telefono(srv).avvia(); await entraOspite(O); assert.equal(O.D.imp(k), undefined); assert.equal(O.D.imp(k2), undefined);
}));

test("prezzo del tour: l'impostazione arriva agli altri telefoni, non all'ospite", () => conServer(async srv => {
  const a = await telefono(srv).avvia(), b = await telefono(srv).avvia(); await a.entra(); await b.entra();
  await a.D.impostaK("tour", 327000, T, "Prezzo del tour"); await a.sync(); await b.sync(); assert.equal(b.D.imp("tour"), 327000);
  const O = await telefono(srv).avvia(); await entraOspite(O); assert.equal(O.D.imp("tour"), undefined);
}));

test("elimina per sempre: voce, foto, audio e cronologia spariscono su tutti i telefoni (anche su uno nuovo); solo Tommaso, solo se gia' eliminata; resta una riga senza contenuto", () => conServer(async srv => {
  const a = await telefono(srv).avvia(), b = await telefono(srv).avvia(); await a.entra(); await b.entra();
  await a.D.salva(ricordo(a, "rp1", { title: "Segreto", text: "Testo privato" }), "crea", T, "Nuovo ricordo «Segreto»", ["Testo privato"], undefined, ft("fp1"), au("ap1", 5000, 3));
  await a.D.salva(spesa(a, "sp1", 7000), "crea", G, "Cena", []);
  await a.sync(); await b.sync(); assert.ok(await b.D.foto("fp1")); assert.ok(await b.D.audio("ap1")); assert.ok(b.D.log().some(e => e.ref === "rp1"));
  await assert.rejects(a.D.eliminaPerSempre("rp1", T), /Prima elimina/);
  await a.D.salva(Object.assign({}, plain(a.D.voci().find(v => v.id === "rp1")), { deleted: true }), "elimina", T, "Eliminato", []);
  await assert.rejects(a.D.eliminaPerSempre("rp1", G), /Solo Tommaso/);
  await a.sync(); await b.sync(); assert.equal(b.D.voci().find(v => v.id === "rp1").deleted, true);
  const t = await a.D.eliminaPerSempre("rp1", T); assert.equal(t.purged, true); assert.ok(t.version >= 1000); assert.equal(t.title, ""); assert.equal(t.text, "");
  assert.equal(a.D.ricordi().length, 0); assert.equal(await a.D.foto("fp1"), null); assert.equal(await a.D.audio("ap1"), null); assert.ok(!a.D.log().some(e => e.ref === "rp1")); assert.ok(a.D.log().some(e => e.action === "elimina-per-sempre" && e.dopo === null && e.ref === ""));
  await assert.rejects(a.D.salva(Object.assign({}, plain(t), { deleted: false }), "ripristina", T, "x", []), /per sempre/);
  await a.sync(); await b.sync();
  const rb = b.D.voci().find(v => v.id === "rp1"); assert.equal(rb.purged, true); assert.equal(b.D.ricordi().length, 0); assert.equal(await b.D.foto("fp1"), null); assert.equal(await b.D.audio("ap1"), null);
  assert.ok(!b.D.log().some(e => e.ref === "rp1")); assert.ok(b.D.log().some(e => e.action === "elimina-per-sempre"));
  const riga = srv.S.t.voci.get("rp1"); assert.ok(riga, "manca l'impronta sul server"); const txt = JSON.stringify(riga); assert.ok(!txt.includes("Segreto") && !txt.includes("Testo privato"), "contenuto ancora sul server");
  assert.equal(b.D.conti().filter(v => v.id === "sp1").length, 1); assert.equal(b.D.conti().length, 1);
  const c = await telefono(srv).avvia(); await c.entra(); assert.equal(c.D.ricordi().length, 0); assert.ok(!c.D.log().some(e => e.ref === "rp1")); assert.equal(await c.D.foto("fp1"), null);
  const O = await telefono(srv).avvia(); await entraOspite(O); assert.equal(O.D.ricordi().length, 0);
}));
test("elimina per sempre: una modifica fatta offline da un altro telefono non riporta la voce in vita; il backup non la riporta", () => conServer(async srv => {
  const a = await telefono(srv).avvia(), b = await telefono(srv).avvia(); await a.entra(); await b.entra();
  await a.D.salva(spesa(a, "sp2", 5000), "crea", G, "Spesa", []); await a.sync(); await b.sync();
  const vA = plain(a.D.voci().find(v => v.id === "sp2")); await a.D.salva(Object.assign({}, vA, { deleted: true }), "elimina", T, "x", []);
  await b.D.salva(Object.assign({}, plain(b.D.voci().find(v => v.id === "sp2")), { description: "modificata da B, offline" }), "modifica", Dv, "x", []);
  await a.D.eliminaPerSempre("sp2", T); const backup = plain(await a.D.esporta());
  await a.sync(); await b.sync(); await a.sync();
  assert.equal(a.D.voci().find(v => v.id === "sp2").purged, true); assert.equal(b.D.voci().find(v => v.id === "sp2").purged, true); assert.equal(b.D.conti().length, 0);
  const c = await telefono(srv).avvia(); await c.D.importa(backup); assert.equal(c.D.conti().length, 0); assert.equal(c.D.voci().find(v => v.id === "sp2").purged, true);
}));

/* ---------- v52: modelli 3D e sincronizzazione ---------- */
const mod = (id, n = 6000, v = 3, tipo = "glb") => ({ id, buf: bytes(n, v), tipo, nome: "Stanza " + id, prev: { id: id + "-p", data: jpg(1200), w: 384, h: 384 } });
const schedaMod = (id, tipo = "glb", n = 6000) => ({ id, tipo, nome: "Stanza " + id, bytes: n, prev: { id: id + "-p", w: 384, h: 384, bytes: 900 } });
async function ricordoConModello(t, id, mid, n = 6000, v = 3, tipo = "glb") { return t.D.salva(ricordo(t, id, { title: "", model: schedaMod(mid, tipo, n) }), "crea", T, "Stanza", [], undefined, undefined, undefined, mod(mid, n, v, tipo)); }

test("modello 3D: A -> server -> B: il file e l'anteprima arrivano identici; l'anteprima prima, il modello dopo; B non rimanda niente", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(); await A1.entra(); await ricordoConModello(A1, "r1", "mod1", 8000, 9);
  const s = await A1.sync(); assert.equal(s.stato, "ok"); assert.equal(s.inAttesa, 0);
  assert.equal(srv.S.t.media.size, 2); const rm = srv.S.t.media.get("mod1"); assert.equal(rm.tipo, "modello"); assert.equal(rm.ref, "r1"); assert.equal(rm.bytes, 8000); assert.equal(srv.S.t.media.get("mod1-p").tipo, "foto");
  assert.ok(srv.S.file.has("modello/mod1") && srv.S.file.has("foto/mod1-p")); assert.equal(srv.S.file.get("modello/mod1").buf.length, 8000);
  const ordine = posts(srv).filter(r => r.p.startsWith("/storage")).map(r => r.p.split("/")[5]); assert.deepEqual(ordine, ["foto", "modello"], "prima l'anteprima (leggera), poi il modello (pesante)");
  const B = await telefono(srv).avvia(); await B.entra(); assert.equal(B.stato().stato, "ok"); assert.equal(B.stato().inAttesa, 0);
  const m = await B.D.modello("mod1"); assert.equal(Buffer.compare(Buffer.from(m.buf), Buffer.alloc(8000, 9)), 0); assert.equal(m.tipo, "glb"); assert.equal(m.nome, "Stanza mod1"); assert.equal(m.ref, "r1");
  const p = await B.D.foto("mod1-p"); assert.equal(p.data, jpg(1200)); assert.equal(p.w, 384);
  assert.equal(posts(srv).filter(r => r.p.startsWith("/storage")).length, 2, "B non ha rimandato niente");
}));

test("modello 3D: se il server lo rifiuta (script SQL non eseguito, o file troppo grande) il resto continua, lo si dice, e non si riprova a ogni giro; dopo lo script riparte", () => conServer(async srv => {
  srv.S.mediaVecchio = true;
  const A1 = await telefono(srv).avvia(); await A1.entra();
  await A1.D.salva(spesa(A1, "e1"), "crea", G, "x", []); await ricordoConModello(A1, "r1", "mod1"); await A1.D.salva(ricordo(A1, "r2", { text: "senza modello" }), "crea", T, "x", []);
  let s = await A1.sync(); assert.equal(s.stato, "errore"); assert.match(s.errore, /modello 3D non è stato accettato.*supabase-modelli\.sql/);
  assert.equal(srv.S.t.voci.size, 3, "voci e ricordi sono arrivati lo stesso"); assert.ok(srv.S.t.media.has("mod1-p"), "anche l'anteprima"); assert.ok(!srv.S.t.media.has("mod1"));
  const n = posts(srv).length; await A1.sync(); assert.equal(posts(srv).length, n, "non si riprova a ogni giro");
  srv.S.mediaVecchio = false; const A2 = A1.riavvia(); await A2.avvia(); await A2.entra(); s = await A2.sync(); assert.equal(s.stato, "ok"); assert.ok(srv.S.t.media.has("mod1") && srv.S.file.has("modello/mod1"));
  srv.S.fileMax = 5000; const A3 = await telefono(srv).avvia(); await A3.entra(); await ricordoConModello(A3, "r9", "grosso", 9000); s = await A3.sync(); assert.equal(s.stato, "errore"); assert.match(s.errore, /modello 3D non è stato accettato/); assert.ok(!srv.S.file.has("modello/grosso"));
}));

test("modello 3D: un telefono nuovo scarica solo quello che serve; il modello mancante non blocca il resto; l'ospite vede i ricordi (anche il modello) ma non scrive", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(); await A1.entra(); await ricordoConModello(A1, "r1", "mod1", 7000, 2, "zip"); await A1.sync();
  srv.S.file.delete("modello/mod1");                                                  // il file sul server e' sparito
  const B = await telefono(srv).avvia(); await B.entra(); assert.ok(await B.D.foto("mod1-p"), "l'anteprima si"); assert.equal(await B.D.modello("mod1"), null, "il modello no, ma nessun errore"); assert.equal(B.stato().stato, "ok");
  srv.S.file.set("modello/mod1", { buf: Buffer.alloc(7000, 2), tipo: "application/octet-stream" }); await B.sync(); assert.equal((await B.D.modello("mod1")).tipo, "zip", "arriva appena c'e'");
  const O = await telefono(srv).avvia(); const r = await O.S.accedi("ospite@example.com", "password-ospite-456"); assert.equal(r.ok, true); await O.S.ora();
  assert.equal(O.stato().ospite, true); assert.ok(await O.D.modello("mod1"), "l'ospite vede il modello dei ricordi"); assert.equal(posts(srv).filter(x => x.p.startsWith("/storage")).length, 2);
}));

/* ---------- v63: video e sincronizzazione ---------- */
const vidFile = (id, n = 7000, v = 5) => ({ id, buf: bytes(n, v), mime: "video/mp4", dur: 12.4, w: 540, h: 960, prev: { id: id + "-p", data: jpg(1300), w: 540, h: 960 } });
const schedaVid = (id, n = 7000) => ({ id, dur: 12.4, bytes: n, mime: "video/mp4", w: 540, h: 960, prev: { id: id + "-p", w: 540, h: 960, bytes: 950 } });
async function ricordoConVideo(t, id, vid, n = 7000, v = 5) { return t.D.salva(ricordo(t, id, { title: "", video: schedaVid(vid, n) }), "crea", T, "Video", [], undefined, undefined, undefined, undefined, vidFile(vid, n, v)); }

test("video: A -> server -> B: file e anteprima arrivano identici; prima l'anteprima, poi il video (per ultimo); B non rimanda niente", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(); await A1.entra(); await ricordoConModello(A1, "r0", "m0", 4000, 2); await ricordoConVideo(A1, "r1", "vid1", 9000, 8);
  const s = await A1.sync(); assert.equal(s.stato, "ok"); assert.equal(s.inAttesa, 0);
  const rv = srv.S.t.media.get("vid1"); assert.equal(rv.tipo, "video"); assert.equal(rv.ref, "r1"); assert.equal(rv.bytes, 9000); assert.equal(rv.mime, "video/mp4"); assert.equal(rv.dur, 12.4); assert.equal(rv.w, 540); assert.equal(rv.h, 960); assert.equal(srv.S.t.media.get("vid1-p").tipo, "foto");
  assert.ok(srv.S.file.has("video/vid1") && srv.S.file.has("foto/vid1-p")); assert.equal(srv.S.file.get("video/vid1").buf.length, 9000);
  const ordine = posts(srv).filter(r => r.p.startsWith("/storage")).map(r => r.p.split("/")[5]); assert.deepEqual(ordine.filter(x => x === "video"), ["video"]); assert.equal(ordine.lastIndexOf("video"), ordine.length - 1, "il video e' l'ultimo file inviato");
  const B = await telefono(srv).avvia(); await B.entra(); assert.equal(B.stato().stato, "ok"); assert.equal(B.stato().inAttesa, 0);
  const f = await B.D.video("vid1"); assert.equal(Buffer.compare(Buffer.from(f.buf), Buffer.alloc(9000, 8)), 0); assert.equal(f.mime, "video/mp4"); assert.equal(f.dur, 12.4); assert.equal(f.w, 540); assert.equal(f.ref, "r1"); assert.ok(await B.D.foto("vid1-p"));
  const n = posts(srv).length; const s2 = await B.sync(); assert.equal(s2.stato, "ok"); assert.equal(posts(srv).length, n, "B non rimanda nulla");
}));
test("video: SQL non eseguito (la tabella rifiuta il tipo «video»): errore chiaro che cita supabase-video.sql, il resto continua e il video non si riprova a ogni giro", () => conServer(async srv => {
  srv.S.senzaVideo = true; const A1 = await telefono(srv).avvia(); await A1.entra(); await ricordoConVideo(A1, "r1", "vid1"); await A1.D.salva(ricordo(A1, "r2", { text: "solo testo" }), "crea", T, "x", []);
  let s = await A1.sync(); assert.equal(s.stato, "errore"); assert.match(s.errore, /video non è stato accettato.*supabase-video\.sql.*50 MB/); assert.ok(srv.S.t.voci.has("r2"), "gli altri ricordi sono arrivati");
  const n = posts(srv).length; s = await A1.sync(); assert.equal(s.stato, "errore"); assert.equal(posts(srv).length, n, "non riprova il video rifiutato a ogni giro");
  srv.S.senzaVideo = false; const A2 = await A1.riavvia().avvia(); await A2.entra(); s = await A2.sync(); assert.equal(s.stato, "ok"); assert.ok(srv.S.file.has("video/vid1"), "dopo aver eseguito lo SQL e riaperto l'app il video parte");
}));
test("video: file troppo grande per il server (413): errore chiaro, nessun blocco degli altri ricordi", () => conServer(async srv => {
  srv.S.fileMax = 5000; const A1 = await telefono(srv).avvia(); await A1.entra(); await ricordoConVideo(A1, "r1", "grosso", 9000); await A1.D.salva(ricordo(A1, "r2", { text: "ok" }), "crea", T, "x", []);
  const s = await A1.sync(); assert.equal(s.stato, "errore"); assert.match(s.errore, /video non è stato accettato/); assert.ok(srv.S.t.voci.has("r2")); assert.ok(!srv.S.file.has("video/grosso"));
}));
test("video: elimino il ricordo e lo elimino per sempre su A: su B sparisce anche il video (e l'anteprima)", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(); await A1.entra(); await ricordoConVideo(A1, "r1", "vid1"); await A1.sync(); const B = await telefono(srv).avvia(); await B.entra(); assert.ok(await B.D.video("vid1"));
  await A1.D.salva(Object.assign({}, A1.D.voci().find(x => x.id === "r1"), { deleted: true }), "elimina", T, "x", []); await A1.D.eliminaPerSempre("r1", "tommaso"); assert.equal(await A1.D.video("vid1"), null); await A1.sync(); await B.sync();
  assert.equal(await B.D.video("vid1"), null); assert.equal(await B.D.foto("vid1-p"), null); assert.equal(B.D.voci().find(x => x.id === "r1").purged, true);
}));
test("video: l'account ospite non carica niente e il video non entra nel backup", () => conServer(async srv => {
  const A1 = await telefono(srv).avvia(); await A1.entra(); await ricordoConVideo(A1, "r1", "vid1"); const bk = JSON.stringify(await A1.D.esporta()); assert.ok(!bk.includes('"video":['), "nessun array di video nel backup"); assert.equal(JSON.parse(bk).video, undefined);
}));
test("video: SQL e cablaggio - lo script aggiunge «video» al controllo della tabella media senza toccare i dati; limiti di tempo piu' lunghi per i video", () => {
  const q = fs.readFileSync("/mnt/data/supabase-video.sql", "utf8"); assert.ok(q.includes("check (tipo in ('foto', 'audio', 'modello', 'video'))") && /drop constraint/.test(q) && !/delete from|truncate|drop table/i.test(q) && q.includes("50 MB") && q.includes("30 MB"));
  const s2 = src("sync.js"); assert.ok(s2.includes("T_VIDEO = 300000") && s2.includes('m.tipo === "video" ? T_VIDEO : T_FILE') && s2.includes("videoNo") && s2.includes("supabase-video.sql"));
});
