
const test = require("node:test"); const assert = require("node:assert/strict"); const vm = require("node:vm"); const fs = require("node:fs"); const http = require("node:http");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DUOMO = { category: "amenity", type: "place_of_worship", name: "Duomo di Milano", address: { amenity: "Duomo di Milano", road: "Piazza del Duomo", suburb: "Municipio 1", city: "Milano", state: "Lombardia", country: "Italia" } };
const HAWA = { category: "tourism", type: "attraction", name: "Hawa Mahal", address: { tourism: "Hawa Mahal", road: "Hawa Mahal Road", neighbourhood: "Badi Choupad", city: "Jaipur", state: "Rajasthan", country: "India" } };
function servizio() {
  const S = { req: [], modo: "ok", url: "" };
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); S.req.push({ t: Date.now(), p: u.pathname, q: Object.fromEntries(u.searchParams), h: req.headers });
    if (S.modo === "giu") return req.socket.destroy();
    if (S.modo === "429") { res.writeHead(429); return res.end("troppe richieste"); }
    if (S.modo === "500") { res.writeHead(500); return res.end("errore"); }
    const lat = +u.searchParams.get("lat"); let j = { category: "highway", type: "residential", address: { suburb: "Quartiere " + lat, city: "Citta" } };
    if (lat === 45.4642) j = DUOMO; else if (lat === 26.9239) j = HAWA; else if (lat === 10) j = { error: "Unable to geocode" };
    res.writeHead(200, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }); res.end(JSON.stringify(j));
  });
  return new Promise(ok => srv.listen(0, "127.0.0.1", () => { S.url = "http://127.0.0.1:" + srv.address().port; ok({ S, chiudi: () => new Promise(r => { srv.closeAllConnections && srv.closeAllConnections(); srv.close(r); }) }); }));
}
function telefono(S, o = {}) {
  const store = o.store || new Map(), eventi = [], gest = {};
  const sb = { localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }, fetch, AbortController, console, JSON, Date,
    setTimeout: (f, ms) => { const t = setTimeout(f, ms); t.unref && t.unref(); return t; }, clearTimeout, navigator: { onLine: true },
    CustomEvent: class { constructor(n, o) { this.type = n; this.detail = o && o.detail; } }, document: { dispatchEvent: e => { eventi.push(e.detail); return true; } }, addEventListener: (n, f) => { gest[n] = f; } };
  vm.createContext(sb); vm.runInContext(fs.readFileSync("/mnt/data/app/luoghi.js", "utf8"), sb);
  const L = sb.Luoghi; L.configura(Object.assign({ url: S.url, gap: 120, pausa: 400, pausa429: 800, timeout: 1500 }, o.cfg || {}));
  return { sb, L, store, eventi, gest, riavvia: () => telefono(S, { store, cfg: o.cfg }) };
}
async function attendi(cond, ms = 6000) { const t0 = Date.now(); while (!cond() && Date.now() - t0 < ms) await sleep(20); return cond(); }
async function con(fn) { const s = await servizio(); try { await fn(s.S); } finally { await s.chiudi(); } }
const dp = (lat, lon) => ({ lat, lon, acc: 8 });

test("etichetta: punto di interesse, quartiere e citta' (solo le parti che ci sono)", () => {
  const e = telefono({ url: "" }).L._etichetta;
  assert.equal(e(HAWA), "Hawa Mahal, Badi Choupad, Jaipur"); assert.equal(e(DUOMO), "Duomo di Milano, Municipio 1, Milano");
  assert.equal(e({ category: "highway", address: { neighbourhood: "Brera", suburb: "Municipio 1", city: "Milano" } }), "Brera, Milano");
  assert.equal(e({ address: { town: "Pushkar" } }), "Pushkar"); assert.equal(e({ address: { road: "Via Roma", state: "Lombardia" } }), "Via Roma");
  assert.equal(e({ category: "tourism", name: "Jaipur", address: { tourism: "Jaipur", city: "Jaipur" } }), "Jaipur");           // niente doppioni
  assert.equal(e({ category: "building", address: { building: "yes", suburb: "X", city: "Y" } }), "X, Y");                          // "yes" non e' un nome
  assert.equal(e({ category: "building", name: "Haveli Alsisar", address: { building: "yes", city: "Jaipur" } }), "Haveli Alsisar, Jaipur");
  assert.equal(e({ error: "Unable to geocode" }), null); assert.equal(e(null), null); assert.equal(e({}), null); assert.equal(e("x"), null);
  const lungo = e({ address: { suburb: "Quartiere ".repeat(20), city: "Citta" } }); assert.ok(lungo.length <= 70 && lungo.endsWith("…"));
  assert.equal(e({ category: "tourism", name: "  Taj \n  Mahal ", address: { city: "Agra" } }), "Taj Mahal, Agra");                    // spazi puliti
});
test("prima volta: nessun nome e parte la ricerca; poi il nome, un evento, e una sola richiesta con solo le coordinate", () => con(async S => {
  const t = telefono(S); assert.equal(t.L.nome(dp(26.92394, 75.82671)), null);
  assert.ok(await attendi(() => t.L.nome(dp(26.9239, 75.8267)) !== null)); assert.equal(t.L.nome(dp(26.92391, 75.82669)), "Hawa Mahal, Badi Choupad, Jaipur");   // stessa cella di 11 m
  assert.equal(S.req.length, 1); const q = S.req[0].q; assert.equal(S.req[0].p, "/reverse");
  assert.deepEqual(Object.keys(q).sort(), ["accept-language", "addressdetails", "format", "lat", "lon", "zoom"]);
  assert.equal(q.lat, "26.9239"); assert.equal(q.lon, "75.8267"); assert.equal(q.format, "jsonv2"); assert.ok(q["accept-language"].startsWith("it"));
  assert.ok(!S.req[0].h.cookie && !S.req[0].h.authorization);
  assert.equal(JSON.stringify(t.eventi), JSON.stringify([{ key: "26.9239,75.8267", label: "Hawa Mahal, Badi Choupad, Jaipur" }]));
}));
test("memoria: non richiede due volte, e si ricorda anche dopo il riavvio del telefono", () => con(async S => {
  const t = telefono(S); t.L.nome(dp(45.4642, 9.19)); assert.ok(await attendi(() => t.L.nome(dp(45.4642, 9.19))));
  for (let i = 0; i < 20; i++) t.L.nome(dp(45.4642, 9.19)); await sleep(250); assert.equal(S.req.length, 1);
  const t2 = t.riavvia(); assert.equal(t2.L.nome(dp(45.4642, 9.19)), "Duomo di Milano, Municipio 1, Milano"); await sleep(250); assert.equal(S.req.length, 1); assert.equal(t2.L.stato().nomi, 1);
}));
test("a coda: una richiesta alla volta, con la pausa tra l'una e l'altra; la stessa posizione chiesta molte volte conta una volta", () => con(async S => {
  const t = telefono(S);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) t.L.nome(dp(20 + i, 70 + i));
  assert.ok(await attendi(() => S.req.length === 5 && t.L.stato().inCoda === 0, 8000)); await sleep(200);
  assert.equal(S.req.length, 5); for (let i = 1; i < 5; i++) assert.ok(S.req[i].t - S.req[i - 1].t >= 110, `pausa ${S.req[i].t - S.req[i - 1].t} ms`);
  assert.equal(t.L.stato().nomi, 5);
}));
test("la coda ha un limite", () => con(async S => {
  const t = telefono(S, { cfg: { coda: 3 } }); for (let i = 0; i < 10; i++) t.L.nome(dp(20 + i, 70)); assert.equal(t.L.stato().inCoda, 3);
  assert.ok(await attendi(() => S.req.length === 3 && t.L.stato().inCoda === 0)); await sleep(250); assert.equal(S.req.length, 3);
}));
test("senza rete: nessun nome ne' errori, niente salvato, e al ritorno della rete lo trova", () => con(async S => {
  const t = telefono(S, { cfg: { pausa: 1500 } }); S.modo = "giu"; assert.equal(t.L.nome(dp(26.9239, 75.8267)), null);
  assert.ok(await attendi(() => S.req.length >= 1)); await sleep(200); assert.equal(t.L.nome(dp(26.9239, 75.8267)), null); assert.equal(t.L.stato().nomi, 0); assert.equal(t.store.get("luoghi.cache") || "{}", "{}");
  const n = S.req.length; await sleep(200); assert.equal(S.req.length, n);                      // durante la pausa non insiste
  S.modo = "ok"; assert.ok(await attendi(() => t.L.nome(dp(26.9239, 75.8267)) !== null, 5000));  // dopo la pausa ritenta da solo
}));
test("errore del servizio (500) e troppe richieste (429): pausa piu' lunga, poi si riprova", () => con(async S => {
  const t = telefono(S); S.modo = "500"; t.L.nome(dp(30, 75)); assert.ok(await attendi(() => S.req.length === 1)); await sleep(250); assert.equal(S.req.length, 1);
  S.modo = "ok"; assert.ok(await attendi(() => t.L.nome(dp(30, 75)) !== null, 4000));
  const t2 = telefono(S, { cfg: { pausa429: 700 } }); S.req.length = 0; S.modo = "429"; t2.L.nome(dp(31, 75)); assert.ok(await attendi(() => S.req.length === 1)); S.modo = "ok";
  await sleep(450); assert.equal(S.req.length, 1);                                                // durante la pausa del 429 non chiede
  assert.ok(await attendi(() => t2.L.nome(dp(31, 75)) !== null, 4000)); assert.equal(S.req.length, 2);
}));
test("nessun nome per quel posto: si ricorda, e non richiede piu'", () => con(async S => {
  const t = telefono(S); t.L.nome(dp(10, 10)); assert.ok(await attendi(() => t.L.stato().nomi === 1 && t.L.stato().inCoda === 0)); assert.equal(t.L.nome(dp(10, 10)), null);
  await sleep(250); assert.equal(S.req.length, 1); assert.equal(t.eventi.length, 0);               // nessun evento: non c'e' niente da aggiornare
}));
test("interruttore spento: nessuna richiesta, i nomi gia' noti restano, e resta spento dopo il riavvio", () => con(async S => {
  const t = telefono(S); t.L.nome(dp(45.4642, 9.19)); assert.ok(await attendi(() => t.L.nome(dp(45.4642, 9.19))));
  t.L.abilita(false); assert.equal(t.L.attivo, false); assert.equal(t.L.nome(dp(40, 9)), null); assert.equal(t.L.nome(dp(45.4642, 9.19)), "Duomo di Milano, Municipio 1, Milano");
  await sleep(300); assert.equal(S.req.length, 1); const t2 = t.riavvia(); assert.equal(t2.L.attivo, false); t2.L.nome(dp(41, 9)); await sleep(300); assert.equal(S.req.length, 1);
  t2.L.abilita(true); t2.L.nome(dp(41, 9)); assert.ok(await attendi(() => S.req.length === 2));
}));
test("senza connessione del telefono (modalita' aereo): non prova nemmeno, e riparte quando torna", () => con(async S => {
  const t = telefono(S); t.sb.navigator.onLine = false; t.L.nome(dp(26.9239, 75.8267)); await sleep(350); assert.equal(S.req.length, 0);
  t.sb.navigator.onLine = true; t.gest.online(); assert.ok(await attendi(() => t.L.nome(dp(26.9239, 75.8267)) !== null)); assert.equal(S.req.length, 1);
}));
test("posizioni non valide: nessun errore e nessuna richiesta", () => con(async S => {
  const t = telefono(S); for (const p of [null, undefined, {}, { lat: "26.9", lon: "75.8" }, { lat: NaN, lon: 1 }, { lat: 100, lon: 1 }, { lat: 1, lon: 200 }, { lat: null, lon: null }, 5, "x"]) assert.equal(t.L.nome(p), null);
  await sleep(250); assert.equal(S.req.length, 0); assert.equal(t.L.chiave({ lat: 26.92394, lon: 75.82671 }), "26.9239,75.8267");
}));
test("memoria limitata: tiene i nomi piu' recenti; una memoria rovinata non da' errori", () => con(async S => {
  const t = telefono(S, { cfg: { max: 4, gap: 5 } }); for (let i = 0; i < 8; i++) t.L.nome(dp(20 + i, 70));
  assert.ok(await attendi(() => S.req.length === 8 && t.L.stato().inCoda === 0)); await sleep(100); assert.equal(t.L.stato().nomi, 4);
  assert.ok(t.L.nome(dp(27, 70)) !== null); assert.equal(Object.keys(JSON.parse(t.store.get("luoghi.cache"))).length, 4);
  for (const rotto of ["{rotto", "[1,2]", "null", '{"1,1":"stringa","2,2":[5]}']) { const s2 = new Map([["luoghi.cache", rotto]]); const t3 = telefono(S, { store: s2 }); assert.equal(t3.L.stato().nomi, 0); }
}));
test("privacy: nel codice non c'e' nessun altro indirizzo e nessuna chiave", () => {
  const c = fs.readFileSync("/mnt/data/app/luoghi.js", "utf8"); assert.equal((c.match(/https?:\/\/[a-z0-9.-]+/gi) || []).filter(x => !x.includes("nominatim.openstreetmap.org")).length, 0);
  assert.ok(!/sb_|apikey|token|Authorization/i.test(c.replace(/\/\*[\s\S]*?\*\//, "")));
});
