const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs");
const A = "/mnt/data/app/", src = n => fs.readFileSync(A + n, "utf8");

test("visore 3D: il motore sta nell'app (nessuna rete, licenza MIT dichiarata), i file sono in cache offline, si carica solo quando serve", () => {
  const js = src("visore3d.js"), sw = src("sw.js"), ix = src("index.html");
  assert.ok(fs.statSync(A + "visore3d.js").size < 900 * 1024, "motore troppo grande"); assert.match(js.slice(0, 700), /MIT License/); assert.match(js.slice(0, 700), /three\.js/);
  assert.ok(!/XMLHttpRequest|importScripts|WebSocket/.test(js));
  const esterni = [...js.matchAll(/https?:\/\/[^\s"'`)\\]+/g)].map(m => m[0]).filter(u => !/w3\.org|github\.com\/mrdoob/.test(u)); assert.deepEqual(esterni, [], "indirizzi esterni nel motore");
  for (const f of ["visore3d.js", "visore3d-ui.js", "modello-prova.glb"]) assert.ok(sw.includes('"' + f + '"'), f + " non e' in cache offline");
  assert.ok(/<script src="guida-dati\.js"><\/script>\s*<script src="visore3d-ui\.js"><\/script>\s*<script src="app\.js">/.test(ix)); assert.ok(!/<script[^>]*src="visore3d\.js"/.test(ix), "il motore da 660 KB si carica solo all'apertura");
});

test("visore 3D: il modello d'esempio e' un GLB valido e leggero (intestazione, lunghezza, mesh, materiale, texture)", () => {
  const b = fs.readFileSync(A + "modello-prova.glb"); assert.equal(b.readUInt32LE(0), 0x46546C67); assert.equal(b.readUInt32LE(4), 2); assert.equal(b.readUInt32LE(8), b.length); assert.ok(b.length < 200 * 1024);
  const n = b.readUInt32LE(12); assert.equal(b.readUInt32LE(16), 0x4E4F534A); const j = JSON.parse(b.slice(20, 20 + n).toString("utf8"));
  assert.equal(j.asset.version, "2.0"); assert.ok(j.meshes.length >= 1 && j.materials.length >= 1 && j.textures.length >= 1 && j.images.length >= 1);
  const p = j.accessors[j.meshes[0].primitives[0].attributes.POSITION]; assert.ok(p.count > 100 && p.min && p.max);
});

test("visore 3D: la pagina valida il file (GLB, peso), mostra errori chiari, libera la memoria alla chiusura e ha i comandi con icone esistenti", () => {
  const ui = src("visore3d-ui.js"), ix = src("index.html"), css = src("app.css"), simboli = new Set([...ix.matchAll(/<symbol id="i-([a-z0-9-]+)"/g)].map(x => x[1]));
  assert.match(ui, /join\(\) !== "103,108,84,70"/); assert.match(ui, /MAX_BYTES = 80 \* 1048576/); for (const c of ["WEBGL", "FORMATO", "USDZ", "MANCA", "ZIP", "VUOTO", "GRANDE", "MOTORE", "LEGGI", "ALTRO"]) assert.ok(new RegExp(c + ': ["`]').test(ui), c);
  assert.match(ui, /new MutationObserver\(\(\) => \{ if \(!el\.isConnected\)[\s\S]*scarta\(\)/); assert.match(ui, /webglcontextlost|suPerso: perso/); assert.ok(!/fetch\(/.test(ui.replace(/apriProva[\s\S]*?\n}/, "")), "la pagina non usa la rete tranne per il modello d'esempio");
  for (const n of [...ui.matchAll(/ic\("([a-z0-9]+)"\)/g)].map(x => x[1])) assert.ok(simboli.has(n), "manca l'icona " + n);
  for (const a of ["inquadra", "gira", "luce", "ruota", "info"]) assert.ok(ui.includes(`data-v3="${a}"`), a);
  for (const r of [/\.pagina\.pg-3d\{display:flex/, /\.v3-canvas\{[^}]*touch-action:none/, /\.v3-bar button\{[^}]*min-height:56px/]) assert.match(css, r);
  const sp = src("spese.js"); assert.ok(!sp.includes('data-az="v3-prova"'), "il modello d'esempio non e' piu' un comando"); assert.match(sp, /data-v3-file/); assert.match(sp, /Visore3DUI\.apriFile\(lista\)/); assert.match(sp, /data-v3-file multiple/); assert.ok(!/<input[^>]*data-v3-file[^>]*accept/.test(sp), "senza accept: su iPhone nasconderebbe i file GLB");
});

test("visore 3D: l'avviso «Girato di 90°» sta dentro l'area del modello (non copre il titolo e il tasto di chiusura)", () => {
  const ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"); assert.match(ui, /function nota\(t, ms = 2200\)/); assert.match(ui, /nota\(p \? `Girato di/); assert.ok(!/toast\(p \?/.test(ui)); assert.match(ui, /class="v3-hint" data-v3-hint role="status" hidden/);
});

test("visore 3D: «pesante» da 15 MB; «Riprova» solo dove ha senso (non su un file rotto); schermi stretti; il motore non chiede due volte la perdita del contesto", () => {
  const ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"), css = fs.readFileSync(A + "app.css", "utf8"), js = fs.readFileSync(A + "visore3d.js", "utf8");
  assert.match(ui, /MB_PESANTE = 15[,;]/); assert.match(ui, /\["MOTORE", "LEGGI", "WEBGL"\]\.includes\(c\) \? \["riprova", "Riprova"\] : null/); assert.match(ui, /Memoria delle texture/);
  assert.match(css, /@media \(max-width:340px\)\{\.v3-bar\{[^}]*\}\.v3-bar button\{font-size:11px/); assert.match(js, /isContextLost\(\)\|\|[\w$.]+\.forceContextLoss\(\)|isContextLost\(\)\)[\w$.]*\.forceContextLoss\(\)|!\w+\.getContext\(\)\.isContextLost\(\)/);
});

test("visore 3D: la rotazione automatica non accumula fotogrammi (un solo requestAnimationFrame alla volta) e dipende dal tempo, non dai fotogrammi", () => {
  const js = fs.readFileSync(A + "visore3d.js", "utf8");
  for (const k of ["fotogrammi:", "disegni:", "inCoda:"]) assert.ok(js.includes(k), "manca " + k);
  assert.ok(/enableDamping/.test(js) && /autoRotateSpeed/.test(js)); assert.match(js, /\.update\([\w$]+\)/, "controls.update() deve ricevere il tempo trascorso");
});

test("visore 3D: formati OBJ+MTL+immagini, PLY e ZIP: il motore li legge, la pagina sceglie il modello giusto fra i file e non apre mai la rete", () => {
  const js = fs.readFileSync(A + "visore3d.js", "utf8"), ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"), sp = fs.readFileSync(A + "spese.js", "utf8");
  for (const k of ["caricaObj", "caricaPly", "apriZip", "MTLLoader", "OBJLoader", "PLYLoader"]) assert.ok(js.includes(k), "motore senza " + k);
  assert.match(js.slice(0, 900), /fflate: MIT License/); assert.ok(fs.statSync(A + "visore3d.js").size < 900 * 1024);
  assert.match(ui, /async function leggiSelezione\(lista\)/); assert.match(ui, /if \(glb\.length\)[\s\S]*if \(obj\.length\)[\s\S]*if \(ply\.length\)/, "ordine: GLB, poi OBJ, poi PLY");
  assert.match(ui, /mtllib/); assert.match(ui, /new Blob\(\[b\], \{ type: MIME/); assert.match(ui, /apriZip/);
  assert.match(sp, /\["OBJ", "Scegli insieme tutti i file della scansione/);
  assert.ok(!/accept=/.test(sp.slice(sp.indexOf("data-v3-file") - 120, sp.indexOf("data-v3-file") + 60)));
});

test("visore 3D: i materiali OBJ sono sempre opachi («Tr 1.0» e «d 0» delle app di scansione non rendono il modello invisibile); colore base nero + texture = bianco", () => {
  const js = fs.readFileSync(A + "visore3d.js", "utf8");
  for (const k of ["forzatoOpaco", "schiarito"]) assert.ok(js.includes(k), "manca " + k);
  assert.match(js, /\.opacity=1,[\w$.]+\.transparent=!1/, "opacita' forzata a 1 e trasparenza spenta nei materiali OBJ");
  assert.match(js, /\.alphaMap/, "si rispetta una mappa di trasparenza vera");
});

test("visore 3D: le immagini oltre 4096 px si riducono prima della scheda grafica (misura letta dall'intestazione JPEG/PNG) e l'utente viene avvisato", () => {
  const js = fs.readFileSync(A + "visore3d.js", "utf8"), ui = fs.readFileSync(A + "visore3d-ui.js", "utf8");
  for (const k of ["createImageBitmap", "resizeWidth", "toBlob", "ridotte", "maxTex"]) assert.ok(js.includes(k), "motore senza " + k);
  assert.match(ui, /Immagini ridotte/); assert.match(ui, /info\.ridotte/);
});

test("visore 3D: le immagini oltre 5120 px non si decodificano (si saltano e si dice all'utente), tra 4096 e 5120 si riducono", () => {
  const js = fs.readFileSync(A + "visore3d.js", "utf8"), ui = fs.readFileSync(A + "visore3d-ui.js", "utf8");
  for (const k of ["saltate", "saltata", "5120"]) assert.ok(js.includes(k), "motore senza " + k);
  assert.match(ui, /Immagini non aperte/); assert.match(ui, /info\.saltate/);
});

test("visore 3D, vista «Dentro»: punto fisso con visuale a sfera, tocco per andare, pizzico per avanzare, giroscopio dal tocco, due joystick; niente rete", () => {
  const js = fs.readFileSync(A + "visore3d.js", "utf8"), ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"), css = fs.readFileSync(A + "app.css", "utf8");
  for (const k of ["giroscopio", "deviceorientation", "requestPermission", "GIRO_NO", "GIRO_PERMESSO", "GIRO_MUTO", "\"dentro\"", "joy", "proietta"]) assert.ok(js.includes(k), "motore senza " + k);
  assert.ok(!/XMLHttpRequest|WebSocket/.test(js));
  for (const k of ['data-v3="fuori"', 'data-v3="dentro"', 'data-v3="giro"', 'data-joy="m"', 'data-joy="g"', "toggleGiro", "function impostaVista", "resetJoy", "apriFile(scelta, opz)"]) assert.ok(ui.includes(k), "pagina senza " + k);
  assert.match(ui, /v\.giroscopio\(\)\.then/, "il giroscopio parte direttamente dal tocco"); assert.ok(!/await[^\n]*giroscopio/.test(ui), "nessuna attesa prima di chiedere il permesso");
  for (const r of [/\.v3-vista\{position:absolute/, /\.v3-vista button\{[^}]*min-height:44px/, /\.v3-joy\{[^}]*width:var\(--v3-j\)[^}]*touch-action:none/, /\.v3-knob\{/, /\.v3-hint\.alto\{/, /\.v3-bar button\[hidden\]\{display:none\}/]) assert.match(css, r);
  const ix = fs.readFileSync(A + "index.html", "utf8"); assert.ok(ix.includes('id="i-giro"') && ui.includes('ic("giro")') && !ui.includes('ic("telefono")'), "icona del giroscopio");
});

test("v52 modelli 3D nei ricordi: scheda «Modello» nel form, anteprima nella lista (stesso spazio della foto), «Apri» e «Scarica» solo nella scheda del ricordo, mai nell'elenco", () => {
  const d = fs.readFileSync(A + "diario.js", "utf8"), css = fs.readFileSync(A + "app.css", "utf8"), ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"), sql = fs.readFileSync("/mnt/data/supabase-modelli.sql", "utf8");
  for (const k of ['["m", "Modello"]', "async function sceltaModello", "function disegnaModello", "async function caricaModello", "async function scaricaModello", 'data-az="mod-apri"', 'data-az="mod-scarica"', "navigator.share", "r.model.prev.id"]) assert.ok(d.includes(k), "diario senza " + k);
  const riga = d.slice(d.indexOf("function riga(r)"), d.indexOf("/* ================= MAPPA")); assert.ok(!riga.includes("mod-scarica") && !riga.includes("mod-apri"), "niente pulsanti nell'elenco"); assert.ok(riga.includes('class="mini"'), "l'anteprima usa lo stesso riquadro della foto");
  for (const k of ["prepara", "apriModello", "riquadro3D", "GRANDE_R"]) assert.ok(ui.includes(k), "pagina senza " + k);
  assert.match(css, /\.mod-az \.foto-az \.btn\{flex:1 1 0/); assert.match(sql, /'foto', 'audio', 'modello'/); assert.ok(!/delete from|drop table|truncate/i.test(sql));
});

test("v53 modello nel ricordo: ZIP + file sciolti scelti insieme finiscono in UN solo ZIP (niente immagini perse, modello non bianco); uno ZIP solo resta com'e'", () => {
  const ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"), i = ui.indexOf("async function prepara"), f = ui.slice(i, ui.indexOf("/* un modello gia' salvato"));
  assert.ok(f.includes("zips.length === 1 && !sciolti.length"), "uno ZIP solo si conserva com'e'");
  assert.ok(f.includes("for (const z of zips) for (const it of window.Visore3D.apriZip"), "il contenuto degli ZIP entra nel pacchetto");
  assert.ok(f.includes("for (const f of sciolti) parti.set("), "i file sciolti entrano nel pacchetto (e valgono piu' di quelli nello ZIP)");
  assert.ok(!f.includes("const zip = lista.find"), "il vecchio ramo che scartava i file sciolti non c'e' piu'");
});

test("v54: le texture fino a 8192 px si aprono (ridotte a 4096); oltre 8192 si saltano; il motore resta locale", () => {
  const js = fs.readFileSync(A + "visore3d.js", "utf8");
  assert.ok(js.includes("=4096,") && /=4096,[\w$]+=8192;/.test(js), "limite a 8192 e riduzione a 4096");
  assert.ok(!/=4096,[\w$]+=5120;/.test(js), "il vecchio limite a 5120 non c'e' piu'");
  assert.ok(!/XMLHttpRequest|WebSocket/.test(js));
});

test("v55 visore «Dentro»: joystick senza scritte (icone al centro, piu' trasparenti) e rotella dell'altezza del punto di vista", () => {
  const ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"), css = fs.readFileSync(A + "app.css", "utf8"), js = fs.readFileSync(A + "visore3d.js", "utf8"), ix = fs.readFileSync(A + "index.html", "utf8");
  assert.ok(!/<span>Muovi<\/span>|<span>Guarda<\/span>/.test(ui), "le scritte sui joystick non ci sono piu'");
  assert.ok(ui.includes('ic("muovi")') && ui.includes('ic("guarda")') && ix.includes('id="i-muovi"') && ix.includes('id="i-guarda"'), "icone dei joystick");
  assert.ok(!/\.v3-joy span\{/.test(css), "nessuno stile per le scritte"); assert.match(css, /\.v3-joy\{[^}]*opacity:\.65/); assert.match(css, /\.v3-knob\{[^}]*background:rgba\(243,240,232,\.55\)/);
  for (const k of ["data-v3-rot", "v.altezza(", 'e.key !== "ArrowUp"', "setPointerCapture"]) assert.ok(ui.includes(k), "rotella: manca " + k);
  assert.match(css, /\.v3-rot\{[^}]*touch-action:none/); assert.match(css, /\.v3-rot\{[^}]*left:50%/); assert.ok(js.includes("altezza"), "il motore ha altezza()");
});
test("v55 stanza o oggetto: il motore classifica il modello (superfici verso l'interno = stanza, si parte da dentro; altrimenti da fuori); la pagina lo usa se non c'e' una scelta esplicita", () => {
  const ui = fs.readFileSync(A + "visore3d-ui.js", "utf8"), js = fs.readFileSync(A + "visore3d.js", "utf8"), d = fs.readFileSync(A + "diario.js", "utf8");
  assert.ok(js.includes('"stanza"') && js.includes('"oggetto"'), "motore"); assert.match(ui, /info\.scena === "stanza" \? "dentro" : "fuori"/); assert.ok(ui.includes('o.vista === "dentro" || o.vista === "fuori"'), "una scelta esplicita vale piu' della classificazione");
  assert.ok(ui.includes("async function incorpora") && ui.includes('if (info.scena === "stanza") v.vista("dentro")') && ui.includes("sfondo: 0xe9e6de"), "modello dentro la pagina del ricordo");
  for (const k of ["mod-live", "async function avviaLive", "function sospendiLive", "Visore3DUI.incorpora", "suChiusura"]) assert.ok(d.includes(k), "diario senza " + k);
  assert.ok(d.includes("sospendiLive(el); Visore3DUI.apriModello"), "con lo schermo intero l'anteprima si ferma (due viste 3D pesano troppo)");
  assert.ok(!/class="foto-d" data-az="mod-apri"/.test(d), "l'anteprima non e' piu' un tasto che apre lo schermo intero");
});

test("v55b anteprima girevole nel ricordo: il dito in verticale fa scorrere la pagina (touch-action pan-y), non resta bloccato", () => {
  const css = fs.readFileSync(A + "app.css", "utf8"); assert.match(css, /\.mod-live \.v3-canvas\{[^}]*touch-action:pan-y!important/);
});
