const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8"), V = require(A + "vocabolario-dati.js");
test("v71 audio hindi: un file per ogni voce (hi-000...), mp3 veri, piccoli, nessuno mancante, tutti in cache come file fissi", () => {
  const n = V.VOCI.length; assert.equal(n, 192);
  const sw = src("sw.js"), files = JSON.parse(/const FILES=(\[.*?\]);/s.exec(sw)[1]);
  let tot = 0;
  for (let i = 0; i < n; i++) {
    const f = "hi-" + String(i).padStart(3, "0") + ".mp3"; assert.ok(files.includes(f), f + " non in cache"); const b = fs.readFileSync(A + f);
    assert.ok(b.length > 5000 && b.length < 60000, f + " " + b.length); assert.ok(b[0] === 0xff || b.slice(0, 3).toString() === "ID3", f + ": non e' un mp3"); tot += b.length;
  }
  assert.ok(tot < 4 * 1048576, "peso totale " + tot);
  assert.equal(files.filter(f => /^hi-\d{3}\.mp3$/.test(f)).length, n);
  assert.equal((sw.match(/\(jpe\?g\|png\|glb\|mp3\)/g) || []).length, 2, "gli mp3 stanno nel contenitore fisso (non si riscaricano a ogni versione)");
});
test("v71 audio hindi: la scheda «Da mostrare» ha Ascolta e Più lento, l'audio si legge dal file (anche offline), c'e' il ripiego sulla voce del telefono, le pagine di prova non ci sono piu'", () => {
  const v = src("vocabolario.js"); for (const k of ['data-voc="play"', 'data-voc="lento"', "Ascolta", "Più lento", "FILE_VOCE", "createObjectURL", 'type: "audio/mpeg"', "playbackRate", "vocePhone", "anche con il telefono in silenzioso"]) assert.ok(v.includes(k), k);
  assert.ok(!v.includes("prova-voce") && !v.includes("prova-video")); for (const f of ["prova-voce.html", "prova-video.html"]) assert.ok(!fs.existsSync(A + f), f);
  assert.ok(src("index.html").includes('id="i-audio"'));
  const sos = src("sos.js"); assert.ok(sos.includes("VocabolarioUI._s.mostra") || sos.includes("root.VocabolarioUI._s && root.VocabolarioUI._s.mostra"), "le frasi dell'SOS aprono la stessa scheda, con l'audio");
});
test("v71 i testi hindi dell'app sono quelli da cui sono stati generati gli audio (impronta)", () => {
  const h = require("node:crypto").createHash("sha1").update(V.VOCI.map(v => v.hi).join("\n")).digest("hex");
  assert.equal(h, "fcaf0b008025475c1399f3a522661fedea670b72", "I testi hindi sono cambiati: rigenerare gli audio con genera-voci-hindi.py e aggiornare questa impronta");
});
