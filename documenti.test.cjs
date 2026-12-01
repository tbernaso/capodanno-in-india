const test = require("node:test"); const assert = require("node:assert/strict"); const vm = require("node:vm"); const fs = require("node:fs");
const { IDBFactory, IDBKeyRange } = require("fake-indexeddb"); const { crea } = require("./fake-supabase.cjs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), sleep = ms => new Promise(r => setTimeout(r, ms)), plain = x => JSON.parse(JSON.stringify(x));
const MAIL = "viaggio@example.com", PW = "password-lunga-123", CHIAVE = "chiave-pubblica-finta", MAIL_O = "ospite@example.com", PW_O = "password-ospite-456";
const [T, G, Dv] = require(A + "motore.js").IDS;
const pdf = (n, v = 1) => new Uint8Array(n).fill(v).buffer;
function telefono(srv, o = {}) {
  const idb = o.idb || new IDBFactory(), store = o.store || new Map();
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const sb = { indexedDB: idb, IDBKeyRange, localStorage, fetch, Blob, AbortController, URL, crypto: require("node:crypto").webcrypto, btoa, atob, ArrayBuffer, Uint8Array, console,
    setTimeout, clearTimeout, setInterval: (f, ms) => { const t = setInterval(f, ms); t.unref(); return t; }, navigator: { onLine: true } };
  vm.createContext(sb); for (const f of ["motore.js", "dati.js", "sync.js", "documenti.js"]) vm.runInContext(src(f), sb, { filename: f });
  const t = { sb, idb, store, srv, D: sb.Dati, S: sb.Sync, Doc: sb.Documenti,
    async avvia() { await sb.Dati.init(); await sb.Documenti.init(); sb.Sync.configura({ url: srv.url, anonKey: CHIAVE, auto: false }); return t; },
    async entra(m = MAIL, p = PW) { const r = await sb.Sync.accedi(m, p); assert.equal(r.ok, true); await sb.Sync.ora(); return t; },
    async sync() { return plain(await sb.Sync.ora()); }, stato: () => plain(sb.Sync.stato()), riavvia: () => telefono(srv, { idb, store }) };
  return t;
}
async function conServer(fn) { const srv = await crea(); try { await fn(srv); } finally { await srv.chiudi(); } }
const nuovo = (o = {}) => Object.assign({ nome: "Visto India", descrizione: "PDF del visto", persone: [T], mime: "application/pdf", buf: pdf(5000), by: T }, o);
const richiesteDoc = srv => srv.S.richieste.filter(r => r.p.includes("documenti"));

test("documenti: nome, persone, tipo e peso del file sono controllati prima di salvare; persone in ordine fisso e senza doppioni", () => conServer(async srv => {
  const t = await telefono(srv).avvia();
  await assert.rejects(() => t.Doc.aggiungi(nuovo({ nome: "   " })), /Scrivi un nome/);
  await assert.rejects(() => t.Doc.aggiungi(nuovo({ persone: [] })), /per chi/);
  await assert.rejects(() => t.Doc.aggiungi(nuovo({ persone: ["marziano"] })), /per chi/);
  await assert.rejects(() => t.Doc.aggiungi(nuovo({ mime: "application/zip" })), /PDF, JPG e PNG/);
  await assert.rejects(() => t.Doc.aggiungi(nuovo({ buf: pdf(0) })), /vuoto/);
  await assert.rejects(() => t.Doc.aggiungi(nuovo({ buf: { byteLength: 20 * 1024 * 1024 + 1 } })), /20 MB/);
  assert.equal(t.Doc.elenco().length, 0);
  const id = await t.Doc.aggiungi(nuovo({ nome: "  Visto   India  ", persone: [Dv, T, Dv, G] }));
  const d = t.Doc.elenco().find(x => x.id === id); assert.equal(d.nome, "Visto India"); assert.deepEqual(plain(d.persone), [T, G, Dv]); assert.equal(d.scaricato, true); assert.equal(d.daInviare, true);
  for (const m of ["application/pdf", "image/jpeg", "image/png"]) await t.Doc.aggiungi(nuovo({ mime: m, nome: "x " + m }));
  assert.equal(t.Doc.elenco().length, 4);
}));

test("documenti: senza rete si aggiunge e resta «da inviare»; quando torna la rete parte da solo (file e riga) e non si manda due volte", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); srv.S.giu = true;
  const id = await t.Doc.aggiungi(nuovo());
  assert.equal((await t.sync()).stato, "offline"); assert.equal(t.Doc.elenco()[0].daInviare, true); assert.ok(t.stato().inAttesa >= 1, "conta tra le modifiche in attesa");
  srv.S.giu = false; await t.sync(); assert.equal(t.Doc.elenco()[0].daInviare, false); assert.equal(t.stato().inAttesa, 0);
  assert.equal(srv.S.t.documenti.size, 1); assert.ok(srv.S.file.has("documenti/" + id)); assert.equal(srv.S.file.get("documenti/" + id).tipo, "application/pdf");
  const n = richiesteDoc(srv).filter(r => r.m === "POST").length; await t.sync(); await t.sync(); assert.equal(richiesteDoc(srv).filter(r => r.m === "POST").length, n, "niente invii doppi");
}));

test("documenti: un telefono carica, l'altro lo riceve con il file identico e lo apre anche senza rete, anche dopo il riavvio", () => conServer(async srv => {
  const a = await telefono(srv).avvia(); await a.entra(), b = await telefono(srv).avvia(); await b.entra();
  const bytes = pdf(7000, 9), id = await a.Doc.aggiungi(nuovo({ buf: bytes, persone: [T, G, Dv] })); await a.sync(); await b.sync();
  const d = b.Doc.elenco()[0]; assert.equal(d.id, id); assert.equal(d.scaricato, true); assert.equal(d.daInviare, false); assert.deepEqual(plain(d.persone), [T, G, Dv]);
  srv.S.giu = true; const b2 = await b.riavvia().avvia(); const f = await b2.Doc.file(id);
  assert.equal(f.mime, "application/pdf"); assert.ok(Buffer.from(f.buf).equals(Buffer.from(bytes)), "stesso contenuto");
}));

test("documenti: nome, descrizione e persone si modificano; vince la modifica piu' recente su tutti i telefoni", () => conServer(async srv => {
  const a = await telefono(srv).avvia(); await a.entra(); const b = await telefono(srv).avvia(); await b.entra();
  const id = await a.Doc.aggiungi(nuovo()); await a.sync(); await b.sync();
  await a.Doc.modifica(id, { nome: "Visto di A", persone: [Dv, T] }); await sleep(5); await b.Doc.modifica(id, { nome: "Visto di B", descrizione: "nuova" });
  await b.sync(); await a.sync(); await b.sync();
  for (const t of [a, b]) { const d = t.Doc.elenco()[0]; assert.equal(d.nome, "Visto di B"); assert.equal(d.descrizione, "nuova"); }
  await assert.rejects(() => a.Doc.modifica("inesistente", { nome: "x" }), /non trovato/); await assert.rejects(() => a.Doc.modifica(id, { persone: [] }), /per chi/);
}));

test("documenti: «Esci» toglie dal telefono i documenti gia' inviati ma tiene quelli ancora da inviare", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); await t.Doc.aggiungi(nuovo({ nome: "Inviato" })); await t.sync();
  srv.S.giu = true; await t.Doc.aggiungi(nuovo({ nome: "Da inviare" })); t.S.esci(); await sleep(60);
  assert.deepEqual(plain(t.Doc.elenco().map(x => x.nome)), ["Da inviare"]);
}));

test("documenti: l'account ospite non li vede, non li scarica e non li manda", () => conServer(async srv => {
  const v = await telefono(srv).avvia(); await v.entra(); await v.Doc.aggiungi(nuovo()); await v.sync();
  const prima = richiesteDoc(srv).length; assert.ok(prima >= 2, "il viaggiatore ha caricato file e riga");
  const o = await telefono(srv).avvia(); await o.entra(MAIL_O, PW_O); await o.sync(); assert.equal(o.stato().ospite, true);
  assert.equal(richiesteDoc(srv).length, prima, "l'ospite non fa nessuna richiesta sui documenti"); assert.equal(o.Doc.elenco().length, 0);
}));

test("documenti: tabella non ancora creata (404) = niente errori e il resto si sincronizza; poi, creata, parte tutto", () => conServer(async srv => {
  srv.S.senzaDocumenti = true; const t = await telefono(srv).avvia(); await t.entra();
  await t.D.salva(t.sb.Motore.buildExpense({ id: "e1", currency: "EUR", amount: 900, category: "taxi", description: "Taxi", payers: [{ person: G }], split: { mode: "equal", entries: [{ person: G }] } }), "crea", G, "x", []);
  await t.Doc.aggiungi(nuovo()); const s = await t.sync(); assert.notEqual(s.stato, "errore"); assert.equal(srv.S.t.voci.size, 1, "le spese partono comunque");
  assert.equal(t.Doc.elenco()[0].daInviare, true); srv.S.senzaDocumenti = false; await t.sync(); assert.equal(srv.S.t.documenti.size, 1); assert.equal(t.Doc.elenco()[0].daInviare, false);
}));

test("documenti: se il server rifiuta il file (troppo grande) si dice cosi' e non si riprova all'infinito; dopo una modifica si riprova", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); srv.S.docRifiuta = 1; const id = await t.Doc.aggiungi(nuovo());
  const s = await t.sync(); assert.notEqual(s.stato, "errore"); assert.match(t.Doc.elenco()[0].errore, /non ha accettato/); assert.equal(t.stato().inAttesa, 0);
  const n = srv.S.richieste.length; await t.sync(); assert.equal(srv.S.richieste.filter(r => r.m === "POST" && r.p.includes("documenti")).length, 1, "nessun secondo tentativo da solo"); assert.ok(srv.S.richieste.length > n);
  await t.Doc.modifica(id, { descrizione: "riprovo" }); await t.sync(); assert.equal(t.Doc.elenco()[0].errore, ""); assert.equal(srv.S.t.documenti.size, 1); assert.ok(srv.S.file.has("documenti/" + id));
}));

test("documenti: una riga arrivata prima del suo file si mostra come «da scaricare» e il file si prende al giro dopo", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra();
  srv.S.t.documenti.set("x1", { id: "x1", nome: "Visto", descrizione: "", persone: [G], mime: "application/pdf", bytes: 10, by: G, at: 1, updated_at: 5, eliminato: false, server_at: "2026-12-01T00:00:00.100Z" });
  const s = await t.sync(); assert.notEqual(s.stato, "errore"); assert.equal(t.Doc.elenco()[0].scaricato, false); assert.equal(await t.Doc.file("x1"), null);
  srv.S.file.set("documenti/x1", { buf: Buffer.from(pdf(10, 3)), tipo: "application/pdf" }); await t.sync(); assert.equal(t.Doc.elenco()[0].scaricato, true);
}));

test("documenti: il contenitore su Supabase e' privato, a 20 MB, solo PDF/JPG/PNG; nessun PDF o immagine di documenti nell'app", () => {
  const s = fs.readFileSync("/mnt/data/supabase-documenti.sql", "utf8");
  assert.match(s, /values \('documenti', 'documenti', false, 20971520/); assert.match(s, /'application\/pdf', 'image\/jpeg', 'image\/png'/);
  assert.match(s, /create policy documenti_file_leggi[\s\S]*not public\.e_ospite\(\)/); assert.match(s, /create policy documenti_file_scrivi[\s\S]*not public\.e_ospite\(\)/);
  assert.match(s, /create table if not exists public\.documenti/); assert.match(s, /enable row level security/);
  assert.ok(!fs.readdirSync(A).some(f => /\.pdf$/i.test(f)), "un PDF nell'app");
  assert.ok(/<script src="sync\.js"><\/script>\s*<script src="documenti\.js">/.test(src("index.html"))); assert.ok(/"sync\.js","documenti\.js"/.test(src("sw.js")));
});

const dellaTomba = srv => [...srv.S.t.documenti.values()].filter(x => x.eliminato);
const scritture = srv => richiesteDoc(srv).filter(r => r.m !== "GET");

test("documenti: elimina solo Tommaso (nel motore); l'ospite no; un documento mai arrivato su Supabase sparisce solo dal telefono, senza richieste", () => conServer(async srv => {
  const t = await telefono(srv).avvia(); await t.entra(); const id = await t.Doc.aggiungi(nuovo({ persone: [G] }));
  await assert.rejects(() => t.Doc.elimina(id, G), /Solo Tommaso/); await assert.rejects(() => t.Doc.elimina(id, Dv), /Solo Tommaso/); await assert.rejects(() => t.Doc.elimina(id, ""), /Solo Tommaso/);
  assert.equal(t.Doc.elenco().length, 1); srv.S.richieste.length = 0;
  assert.equal(await t.Doc.elimina(id, T), "locale"); assert.equal(t.Doc.elenco().length, 0); await t.sync();
  assert.equal(scritture(srv).length, 0); assert.equal(srv.S.t.documenti.size, 0); assert.equal(srv.S.file.size, 0);
  await assert.rejects(() => t.Doc.elimina(id, T), /non trovato/);
  const o = await telefono(srv).avvia(); await o.entra(MAIL_O, PW_O); const id2 = await o.Doc.aggiungi(nuovo()); await assert.rejects(() => o.Doc.elimina(id2, T), /sola lettura/);
}));

test("documenti: l'eliminazione arriva a tutti: la riga resta «eliminato» senza nome ne' descrizione, il file sparisce, gli altri telefoni lo tolgono (anche dopo il riavvio)", () => conServer(async srv => {
  const a = await telefono(srv).avvia(); await a.entra(); const b = await telefono(srv).avvia(); await b.entra();
  const id = await a.Doc.aggiungi(nuovo({ nome: "Visto Segreto", descrizione: "dati del passaporto" })); await a.sync(); await b.sync();
  assert.equal(b.Doc.elenco().length, 1); assert.ok(srv.S.file.has("documenti/" + id));
  assert.equal(await a.Doc.elimina(id, T), "da-inviare"); assert.equal(a.Doc.elenco().length, 0); assert.ok(a.stato().inAttesa >= 1);
  await assert.rejects(() => a.Doc.modifica(id, { nome: "x" }), /non trovato/); assert.equal(await a.Doc.file(id), null);
  await a.sync(); const riga = srv.S.t.documenti.get(id);
  assert.equal(riga.eliminato, true); assert.equal(riga.nome, "(eliminato)"); assert.equal(riga.descrizione, ""); assert.ok(!srv.S.file.has("documenti/" + id));
  assert.equal(a.stato().inAttesa, 0); assert.equal(a.Doc._s.docs.size, 0); assert.equal(a.Doc.problemi(), 0);
  await b.sync(); assert.equal(b.Doc.elenco().length, 0); assert.equal(await b.Doc.file(id), null); assert.equal(b.Doc._s.docs.size, 0);
  const b2 = await b.riavvia().avvia(); assert.equal(b2.Doc.elenco().length, 0); assert.equal(b2.Doc._s.docs.size, 0);
  const c = await telefono(srv).avvia(); await c.entra(); assert.equal(c.Doc.elenco().length, 0, "un telefono nuovo non lo rivede");
  assert.ok(!JSON.stringify([...srv.S.t.documenti.values()]).includes("Visto Segreto"));
}));

test("documenti: eliminare senza rete: sparisce subito dall'elenco e parte quando torna la rete; «Esci» non perde l'eliminazione in sospeso", () => conServer(async srv => {
  const a = await telefono(srv).avvia(); await a.entra(); const id = await a.Doc.aggiungi(nuovo()); await a.sync();
  srv.S.giu = true; await a.Doc.elimina(id, T); assert.equal((await a.sync()).stato, "offline"); assert.equal(a.Doc.elenco().length, 0); assert.ok(a.stato().inAttesa >= 1);
  a.S.esci(); await sleep(60); assert.equal(a.Doc._s.docs.size, 1, "l'eliminazione in sospeso resta");
  srv.S.giu = false; await a.entra(); assert.equal(srv.S.t.documenti.get(id).eliminato, true); assert.ok(!srv.S.file.has("documenti/" + id)); assert.equal(a.Doc._s.docs.size, 0);
}));

test("documenti: se uno elimina e un altro, senza rete, aveva appena modificato lo stesso documento, vince l'eliminazione (non risorge)", () => conServer(async srv => {
  const a = await telefono(srv).avvia(); await a.entra(); const b = await telefono(srv).avvia(); await b.entra();
  const id = await a.Doc.aggiungi(nuovo()); await a.sync(); await b.sync();
  await a.Doc.elimina(id, T); await a.sync(); await sleep(5); await b.Doc.modifica(id, { nome: "Modificato da B" });
  assert.equal(b.Doc.elenco().length, 1); await b.sync();
  const riga = srv.S.t.documenti.get(id); assert.equal(riga.eliminato, true); assert.equal(riga.nome, "(eliminato)"); assert.equal(b.Doc.elenco().length, 0); assert.equal(b.Doc._s.docs.size, 0);
}));

test("documenti: se Supabase non lascia togliere il file (manca la regola nello script SQL) lo si vede (problemi) e si riprova; sistemato lo script, finisce da solo", () => conServer(async srv => {
  const a = await telefono(srv).avvia(); await a.entra(); const id = await a.Doc.aggiungi(nuovo()); await a.sync();
  srv.S.docNoDelete = true; await a.Doc.elimina(id, T); const s = await a.sync(); assert.notEqual(s.stato, "errore");
  assert.equal(srv.S.t.documenti.get(id).eliminato, true, "la riga e' gia' eliminata"); assert.ok(srv.S.file.has("documenti/" + id), "il file e' ancora li"); assert.equal(a.Doc.problemi(), 1); assert.equal(a.Doc.elenco().length, 0);
  await a.sync(); assert.equal(a.Doc.problemi(), 1);
  srv.S.docNoDelete = false; await a.sync(); assert.ok(!srv.S.file.has("documenti/" + id)); assert.equal(a.Doc.problemi(), 0); assert.equal(a.Doc._s.docs.size, 0);
}));

test("documenti (script SQL): la riga eliminata non risorge, il file si puo' togliere, e si dice che «solo Tommaso» e' una regola dell'app", () => {
  const s = fs.readFileSync("/mnt/data/supabase-documenti.sql", "utf8");
  assert.match(s, /create policy documenti_file_elimina on storage\.objects for delete[\s\S]*bucket_id = 'documenti' and not public\.e_ospite\(\)/);
  assert.match(s, /function public\.documenti_regola\(\)[\s\S]*if old\.eliminato then return null;[\s\S]*execute function public\.documenti_regola\(\)/);
  assert.match(s, /solo Tommaso» e' nell'app, non su Supabase/); assert.ok(!/parte C/.test(s));
});

test("documenti: «permission denied» sulla tabella (mancano i permessi nello script SQL) non mette in errore la sincronizzazione: il resto parte, i documenti restano in attesa e si segnala; sistemato lo script, partono da soli", () => conServer(async srv => {
  srv.S.docNoGrant = true; const t = await telefono(srv).avvia(); await t.entra();
  await t.D.salva(t.sb.Motore.buildExpense({ id: "e1", currency: "EUR", amount: 900, category: "taxi", description: "Taxi", payers: [{ person: G }], split: { mode: "equal", entries: [{ person: G }] } }), "crea", G, "x", []);
  const id = await t.Doc.aggiungi(nuovo()); const s = await t.sync();
  assert.notEqual(s.stato, "errore", "nessun errore rosso per tutta l'app"); assert.equal(srv.S.t.voci.size, 1, "le spese partono comunque");
  assert.equal(t.Doc.negato(), true); const d = t.Doc.elenco()[0]; assert.equal(d.daInviare, true); assert.equal(d.errore, "", "il documento non e' segnato come rifiutato"); assert.ok(t.stato().inAttesa >= 1);
  await t.sync(); assert.equal(srv.S.t.documenti.size, 0); assert.equal(t.Doc.negato(), true);
  srv.S.docNoGrant = false; await t.sync(); assert.equal(t.Doc.negato(), false); assert.equal(srv.S.t.documenti.size, 1); assert.ok(srv.S.file.has("documenti/" + id)); assert.equal(t.Doc.elenco()[0].daInviare, false); assert.equal(t.stato().inAttesa, 0);
}));

test("documenti (script SQL): la tabella ha i permessi per i viaggiatori (select, insert, update), non per anon, e mai delete", () => {
  const s = fs.readFileSync("/mnt/data/supabase-documenti.sql", "utf8");
  assert.match(s, /revoke all on public\.documenti from anon;/); assert.match(s, /revoke all on public\.documenti from authenticated;/); assert.match(s, /grant select, insert, update on public\.documenti to authenticated;/);
  assert.ok(!/grant[^;]*delete[^;]*public\.documenti/.test(s)); assert.ok(s.indexOf("grant select, insert, update on public.documenti") < s.indexOf("enable row level security"));
});
