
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
  const testo = JSON.stringify(s); assert.ok(!testo.includes(CHIAVE)); assert.ok(!testo.includes("acc-")); assert.ok(!testo.includes("ref-"));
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
