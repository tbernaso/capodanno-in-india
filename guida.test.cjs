
const test = require("node:test"); const assert = require("node:assert/strict"); const fs = require("node:fs"); const vm = require("node:vm");
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(fs.readFileSync("/mnt/data/app/piano-dati.js", "utf8"), sb); vm.runInContext(fs.readFileSync("/mnt/data/app/guida-dati.js", "utf8"), sb);
const P = JSON.parse(JSON.stringify(sb.window.PIANO)), G = JSON.parse(JSON.stringify(sb.window.GUIDA));
const giorni = new Set(P.tappe.flatMap(t => t.giorni.map(g => g.id))), tappe = new Set(P.tappe.map(t => t.id));
test("guida: ogni tappa citata esiste e ha la struttura completa", () => {
  for (const [id, g] of Object.entries(G)) {
    assert.ok(tappe.has(id), id); assert.ok(g.avviso.length > 20); assert.ok(g.inBreve.length >= 3 && g.inBreve.every(x => x.length === 2 && x[0] && x[1])); assert.ok(g.luoghi.length >= 6);
    for (const l of g.luoghi) {
      for (const k of ["id", "livello", "nome", "uno", "perche", "q"]) assert.ok(typeof l[k] === "string" && l[k].length > 1, `${l.id || "?"}: manca ${k}`);
      assert.ok(l.durata === undefined || (typeof l.durata === "string" && l.durata.length > 1), l.id + ": durata");   // la durata e' facoltativa: non la scrivo se non la so verificare
      assert.ok(["top", "tempo", "locale"].includes(l.livello)); assert.ok(["programma", "idea"].includes(l.origine), l.id + ": origine"); if (l.livello === "locale") assert.equal(l.origine, "idea", l.id + ": un posto «locale» e' una nostra idea"); assert.ok(Array.isArray(l.sapere) && l.sapere.length >= 1 && l.sapere.every(s => s.length > 10), l.id);
      assert.ok(Array.isArray(l.giorni) && l.giorni.length >= 1 && l.giorni.every(([d, e]) => giorni.has(d) && e), `${l.id}: giorno non valido`);
    }
  }
});
test("guida: gli id sono unici e le schede 'da non perdere' ci sono", () => {
  const ids = Object.values(G).flatMap(g => g.luoghi.map(l => l.id)); assert.equal(new Set(ids).size, ids.length);
  for (const g of Object.values(G)) { assert.ok(g.luoghi.some(l => l.livello === "top")); assert.ok(g.luoghi.some(l => l.livello === "tempo")); }
});
test("guida: ogni luogo del programma (Vediamo) di Jaipur e Agra ha la sua scheda", () => {
  const nomi = G.jaipur.luoghi.map(l => l.nome.toLowerCase()), vedi = P.tappe.find(t => t.id === "jaipur").giorni.flatMap(g => g.vediamo.map(v => v.t.toLowerCase()));
  const manca = vedi.filter(v => !nomi.some(n => n.includes(v.split(" ")[0]) || v.includes(n.split(" ")[0]) || (v.includes("amber") && n.includes("amber")) || (v.includes("sheesh") && n.includes("amber")) || (v.includes("mercato") && n.includes("bazar"))));
  assert.deepEqual(manca, [], "luoghi del programma senza scheda: " + manca.join(", "));
});
test("guida: nessun prezzo e nessun orario scritto (cambiano e non li so verificare)", () => {
  const testo = JSON.stringify(G, (k, v) => k === "giorni" || k === "q" ? undefined : v);
  assert.ok(!/[€₹$]|rupie|\beuro\b|\bINR\b|\bRs\b/i.test(testo), "c'e' un prezzo");
  assert.ok(!/\b\d{1,2}[:.]\d{2}\b/.test(testo), "c'e' un orario"); assert.ok(!/\b(dalle|fino alle|alle)\s+\d{1,2}\b/i.test(testo), "c'e' un orario"); assert.ok(!/\+\s?\d{2}\s?\d|tel\.|telefono:/i.test(testo), "c'e' un numero di telefono");
});
test("guida: le cose da controllare sono segnate e il Taj chiuso il venerdi' e' coerente con le date del viaggio", () => {
  const taj = G.jaipur.luoghi.find(l => l.id === "l-taj"); assert.ok(taj.verifica.length > 10); assert.ok(taj.sapere.some(s => s.includes("venerdì")));   // il venerdi' e' confermato dal PDF: resta da verificare il resto
  const giorno = d => new Date(Date.UTC(2027, +d.slice(3, 5) - 1, +d.slice(0, 2))).getUTCDay();   // 0 domenica ... 5 venerdi'
  for (const d of taj.giorni.map(g => g[1].slice(0, 5))) assert.notEqual(giorno(d), 5, "il Taj e' chiuso il venerdi': " + d);
  assert.equal(giorno("05.01"), 2); assert.equal(giorno("06.01"), 3); assert.equal(giorno("03.01"), 0);
  const q = G.jaipur.luoghi.filter(l => l.verifica); assert.ok(q.length >= 8);
});

test("guida: tutte le tappe del Piano hanno la guida e ogni tappa ha un luogo «locale» e almeno 3 «dal programma»", () => {
  assert.deepEqual(Object.keys(G).sort(), [...tappe].sort());
  for (const [id, g] of Object.entries(G)) { assert.ok(g.luoghi.some(l => l.livello === "locale"), id + ": nessun luogo locale"); assert.ok(g.luoghi.filter(l => l.origine === "programma").length >= 3, id); }
});
test("guida: ogni luogo del programma (Vediamo) di ogni tappa ha una scheda", () => {
  const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const ALIAS = { "galtaji temple": "galtaji", "forte di amber": "amber", "fatehpur sikri": "fatehpur", "forte di agra": "agra", "tomba di itimad ud daulah": "itimad", "mehtab bagh": "mehtab", "jantar mantar": "jantar", "hawa mahal": "hawa", "jaswant thada": "jaswant", "raj ghat": "raj ghat", "india gate": "india gate", "forte di jaisalmer": "forte di jaisalmer", "deserto del thar": "deserto", "forte rosso": "forte rosso", "citta vecchia a piedi": "citta vecchia", "mercato di delhi": "mercato", "mercati e vicoli": "giorno libero", "il forte": "forte di jaisalmer", "deserto": "deserto", "dune al tramonto": "deserto", "spettacolo di danza": "giorno libero", "blue city": "citta blu",
    "lahapol la porta di ferro": "mehrangarh", "puja": "ghat", "fuochi delle cremazioni": "ghat", "ghat di varanasi": "ghat sul gange", "pomeriggio libero": null, "cena a delhi": null, "sheesh mahal": "amber", "taj mahal al tramonto": "taj", "taj mahal all alba": "taj", "mercato di jaipur": "mercato di jaipur",
    "giro in barca all alba": "barca", "lezione di yoga": "yoga", "ganga aarti": "aarti", "tomba di humayun": "humayun", "qutub minar": "qutub", "lotus temple": "lotus", "bangla sahib gurudwara": "bangla", "forte mehrangarh": "mehrangarh", "city palace": "city palace", "nathmal ji ki haveli": "haveli", "salim singh ki haveli": "haveli", "patwon ji ki haveli": "haveli", "gadi sagar": "gadi sagar", "tempio giainista di ranakpur": "ranakpur", "scuola di pittura in miniatura": "miniatura", "lago pichola": "pichola", "bagore ki haveli": "bagore", "tempio di jagdish": "jagdish", "sahelion ki bari": "sahelion" };
  const mancano = [];
  for (const t of P.tappe) for (const v of t.giorni.flatMap(g => g.vediamo.map(x => x.t))) {
    const k = norm(v), cerca = Object.prototype.hasOwnProperty.call(ALIAS, k) ? ALIAS[k] : k; if (cerca === null) continue;
    const nomi = G[t.id].luoghi.map(l => norm(l.nome + " " + l.uno)); if (!nomi.some(n => n.includes(cerca) || cerca.includes(n.split(" ")[0] + " " + (n.split(" ")[1] || "")))) mancano.push(t.id + ": " + v);
  }
  assert.deepEqual(mancano, [], "senza scheda: " + mancano.join(" | "));
});
test("guida: Amber si sale a piedi (cosi' dice il PDF) e la jeep c'e' solo nel deserto di Jaisalmer", () => {
  const jeep = Object.entries(G).flatMap(([t, g]) => g.luoghi.filter(l => /jeep/i.test(JSON.stringify(l))).map(l => t + "/" + l.id)); assert.deepEqual(jeep, ["jaisalmer/l-deserto"]);
  const amber = G.jaipur.luoghi.find(l => l.id === "l-amber"); assert.ok(/a piedi/.test(amber.perche + amber.uno)); assert.ok(!/jeep/i.test(JSON.stringify(P.tappe.find(t => t.id === "jaipur"))));
  const hawa = G.jaipur.luoghi.find(l => l.id === "l-hawa"); assert.ok(/sosta breve/.test(hawa.perche));
});
test("guida: le curiosita' hanno sempre una fonte e un'indicazione se sono verificate", () => {
  for (const g of Object.values(G)) for (const l of g.luoghi) for (const c of l.curiosita || []) { assert.ok(c.t && c.fonte && typeof c.verificata === "boolean", l.id); }
});
