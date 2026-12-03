const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");
test("cache: due contenitori (codice per versione, foto e modello fissi); sempre dalla cache; l'aggiornamento aspetta; nessuna miscela di versioni", () => {
  const sw = src("sw.js"), ap = src("app.js"), css = src("app.css");
  assert.match(sw, /^const CODICE="india-v\d+",FISSO="india-fisso-\d+";/); assert.match(sw.split("\n")[1], /^\/\* build: [0-9a-f]{12} \*\/$/, "codice di build sulla seconda riga");
  assert.ok(!/skipWaiting\(\)\)\}\)\);?\s*$/m.test(sw.split('self.addEventListener("install"')[1].split('self.addEventListener("activate"')[0]), "l'installazione non forza l'avvio");
  assert.ok(sw.includes('"salta"') && sw.includes("skipWaiting"), "parte solo su richiesta");
  const files = JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]); assert.ok(files.includes("index.html") && files.includes("visore3d.js") && files.includes("modello-prova.glb"));
  for (const f of files) if (f !== "./") assert.ok(fs.existsSync(A + f), "in cache ma non esiste: " + f);
  const statici = files.filter(f => /\.(jpe?g|png|glb|mp3)$/i.test(f)), codice = files.filter(f => !statici.includes(f)), kb = L => L.reduce((s, f) => s + (f === "./" ? 0 : fs.statSync(A + f).size), 0) / 1048576;
  assert.ok(statici.length > 50 && kb(statici) > 3, "foto fisse"); assert.ok(kb(codice) < 2.5, "il codice che si riscarica a ogni versione resta leggero: " + kb(codice).toFixed(2) + " MB");
  assert.ok(sw.includes("cf.match(f)") && sw.includes("(await caches.open(k)).match(f)"), "le foto gia' scaricate non si riscaricano (nemmeno dal passaggio alla versione nuova)");
  assert.ok(sw.includes("caches.open(CODICE)") && !/caches\.match\(/.test(sw), "si risponde solo dai contenitori della propria versione");
  assert.ok(/ks\.filter\(k=>k!==CODICE&&k!==FISSO\)/.test(sw), "il contenitore fisso non si cancella");
  assert.ok(!/Promise\.race|setTimeout/.test(sw), "niente attesa di 3 secondi sulla rete");
  assert.ok(ap.includes("barraAggiorna(reg)") && ap.includes("const w = reg.waiting") && ap.includes('w.postMessage("salta")') && ap.includes("controllerchange"), "avviso di aggiornamento: il pulsante usa la versione in attesa di adesso"); assert.match(css, /\.agg-bar\{[^}]*position:fixed/);
});

test("cache: il codice di build in sw.js coincide con l'impronta dei file (cambia da solo quando cambia un file: un aggiornamento non puo' restare indietro)", () => {
  const crypto = require("node:crypto"), h = crypto.createHash("sha1");
  for (const n of fs.readdirSync(A).filter(f => fs.statSync(A + f).isFile() && f !== "sw.js" && !f.endsWith(".cjs")).sort()) { h.update(Buffer.concat([Buffer.from(n), Buffer.from([0]), fs.readFileSync(A + n), Buffer.from([0])])); }
  const atteso = h.digest("hex").slice(0, 12), nel = /\/\* build: ([0-9a-f]{12}) \*\//.exec(src("sw.js"))[1];
  assert.equal(nel, atteso, "impronta non aggiornata: da ricalcolare prima di creare lo ZIP");
});
