
const test = require("node:test"); const assert = require("node:assert/strict");
require("fake-indexeddb/auto");
globalThis.btoa = globalThis.btoa || (s => Buffer.from(s, "binary").toString("base64")); globalThis.atob = globalThis.atob || (s => Buffer.from(s, "base64").toString("binary"));
globalThis.Motore = require("/mnt/data/app/motore.js");
const M = globalThis.Motore; const [T, G] = M.IDS; const eq = ps => ps.map(person => ({ person }));
const apriV = (ver, stores) => new Promise((res, rej) => { const o = indexedDB.open("india-spese", ver); o.onupgradeneeded = () => { for (const [n, k] of stores) if (!o.result.objectStoreNames.contains(n)) o.result.createObjectStore(n, { keyPath: k }); }; o.onsuccess = () => res(o.result); o.onerror = rej; });
test("aggiornamento: un archivio versione 2 (con foto, senza audio) si apre e nulla si perde", async () => {
  const e = M.buildExpense({ id: "vecchia1", currency: "INR", amount: 150000, rate: 101.71, category: "cibo", description: "Cena vecchia", payers: [{ person: T }], split: { mode: "equal", entries: eq(M.IDS) } });
  Object.assign(e, { when: Date.UTC(2026, 11, 26, 9), tzMin: 330, pos: null, version: 3, createdBy: T, updatedBy: G, updatedAt: 1, createdAt: 1, photo: { id: "fv", w: 2000, h: 1500, bytes: 700 } });
  const riga = { id: "r1", at: 5, tzMin: 330, author: T, action: "crea", kind: "spesa", ref: "vecchia1", summary: "x", dettagli: [], prima: null, dopo: e };
  const db = await apriV(2, [["voci", "id"], ["log", "id"], ["meta", "k"], ["foto", "id"]]);
  await new Promise((res, rej) => { const t = db.transaction(["voci", "log", "meta", "foto"], "readwrite"); t.objectStore("voci").put(e); t.objectStore("log").put(riga); t.objectStore("meta").put({ k: "cambio", v: { valore: 100.5, updatedAt: 1, by: T } }); t.objectStore("foto").put({ id: "fv", data: "data:image/jpeg;base64," + Buffer.alloc(700, 1).toString("base64"), w: 2000, h: 1500, bytes: 700, at: 1, by: T, ref: "vecchia1" }); t.oncomplete = () => { db.close(); res(); }; t.onerror = rej; });
  require("/mnt/data/app/dati.js"); const D = globalThis.Dati; await D.init();
  assert.equal(D.persistente, true); assert.equal(D.voci().length, 1); assert.equal(D.voci()[0].description, "Cena vecchia"); assert.equal(D.voci()[0].version, 3); assert.equal(D.log().length, 1); assert.equal(D.imp("cambio"), 100.5);
  assert.equal(await D.contaFoto(), 1); assert.ok(await D.foto("fv")); assert.equal(await D.contaAudio(), 0); assert.equal(D.conti().length, 1); assert.equal(D.ricordi().length, 0);
  const r = await D.salva(M.buildMemory({ id: "nuovo", title: "Primo ricordo", when: Date.UTC(2026, 11, 28), tzMin: 330 }), "crea", T, "x", []); assert.equal(r.kind, "memory");
  const a = await D.salva(M.buildMemory({ id: "n2", text: "con audio", audio: { id: "au1", dur: 3, bytes: 9, mime: "audio/mp4" }, when: Date.UTC(2026, 11, 28), tzMin: 330 }), "crea", T, "x", [], undefined, undefined, { id: "au1", data: new Uint8Array(9).fill(1).buffer, mime: "audio/mp4", dur: 3 }); assert.equal(a.audio.id, "au1"); assert.equal(await D.contaAudio(), 1);
  assert.equal(M.computeBalances(D.voci())[T], e.amountEUR - e.shares.find(s => s.person === T).eur);
});
