
/* motore.js · conti delle spese. Importi sempre INTERI in unità minori (centesimi di EUR, paise di INR).
   Nessun saldo viene salvato: si ricalcola sempre dalle voci. Funziona nel browser (window.Motore) e in Node (require). */
(function (root) {
  "use strict";
  const PERSONE = [{ id: "tommaso", nome: "Tommaso" }, { id: "giuditta", nome: "Giuditta" }, { id: "davide", nome: "Davide" }];
  const IDS = PERSONE.map(p => p.id);
  const nome = id => (PERSONE.find(p => p.id === id) || { nome: id }).nome;
  class ErroreValidazione extends Error { constructor(code, message) { super(message); this.name = "ErroreValidazione"; this.code = code; } }
  const must = (c, code, msg) => { if (!c) throw new ErroreValidazione(code, msg); };

  const nf2 = new Intl.NumberFormat("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" });
  const nf0 = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0, useGrouping: "always" });
  const fmtEUR = c => (c < 0 ? "−" : "") + nf2.format(Math.abs(c) / 100) + " €";
  const fmtINR = p => (p < 0 ? "−" : "") + (Math.abs(p) % 100 === 0 ? nf0.format(Math.abs(p) / 100) : nf2.format(Math.abs(p) / 100)) + " ₹";
  const fmtVal = (cur, v) => cur === "INR" ? fmtINR(v) : fmtEUR(v);
  const fmtSegno = c => (c > 0 ? "+" : c < 0 ? "−" : "") + nf2.format(Math.abs(c) / 100) + " €";
  const fmtPerc = bp => (bp % 100 === 0 ? String(bp / 100) : nf2.format(bp / 100)) + "%";
  const fmtTasso = r => new Intl.NumberFormat("it-IT", { maximumFractionDigits: 4 }).format(r);

  function parseImporto(s) {
    if (s == null) return null;
    s = String(s).trim().replace(/[\s€₹]/g, "");
    if (!/^\d+([.,]\d{1,2})?$/.test(s)) return null;
    const [i, f = ""] = s.replace(",", ".").split(".");
    const v = Number(i) * 100 + Number((f + "00").slice(0, 2));
    return Number.isSafeInteger(v) ? v : null;
  }
  function parseTasso(s) {
    if (s == null) return null;
    s = String(s).trim().replace(/\s/g, "");
    if (!/^\d+([.,]\d{1,4})?$/.test(s)) return null;
    const v = Number(s.replace(",", ".")); return v > 0 ? v : null;
  }
  function parseIntero(s) { s = String(s ?? "").trim(); if (!/^\d{1,4}$/.test(s)) return null; const v = Number(s); return v > 0 ? v : null; }
  const importoInput = v => (v / 100).toFixed(2).replace(".", ",");
  function parsePerc(s) {
    if (s == null) return null;
    s = String(s).trim().replace(/[\s%]/g, "");
    if (!/^\d{1,3}([.,]\d{1,2})?$/.test(s)) return null;
    const [i, f = ""] = s.replace(",", ".").split(".");
    const v = Number(i) * 100 + Number((f + "00").slice(0, 2));
    return v <= 10000 ? v : null;
  }
  const percInput = bp => bp % 100 === 0 ? String(bp / 100) : (bp / 100).toFixed(2).replace(".", ",");

  const p2 = n => String(n).padStart(2, "0");
  function msToWall(ms, tz) { const d = new Date(ms + tz * 60000); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; }
  function wallToMs(str, tz) { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(str || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - tz * 60000 : null; }
  function giornoChiave(ms, tz) { const d = new Date(ms + tz * 60000); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`; }
  function fmtOra(ms, tz) { const d = new Date(ms + tz * 60000); return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; }
  function fmtOraSec(ms, tz) { const d = new Date(ms + tz * 60000); return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`; }
  const chiaveToUTC = k => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  const fmtGiorno = k => new Date(chiaveToUTC(k)).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const fmtGiornoBreve = k => new Date(chiaveToUTC(k)).toLocaleDateString("it-IT", { day: "numeric", month: "short", timeZone: "UTC" });
  function fmtFuso(tz) { const a = Math.abs(tz); return "UTC" + (tz < 0 ? "−" : "+") + Math.floor(a / 60) + (a % 60 ? ":" + p2(a % 60) : ""); }
  const giorniTra = (a, b) => Math.round((chiaveToUTC(b) - chiaveToUTC(a)) / 86400000);

  function hashStr(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  function allocate(total, weights, offset = 0) {
    const n = weights.length, T = BigInt(total), W = weights.map(w => BigInt(w));
    const sumW = W.reduce((a, b) => a + b, 0n);
    must(sumW > 0n, "NO_WEIGHT", "Nessuna quota da ripartire");
    const base = W.map(w => (T * w) / sumW), rem = W.map(w => (T * w) % sumW);
    let left = T - base.reduce((a, b) => a + b, 0n);
    const rot = i => (((i - offset) % n) + n) % n;
    const order = [...Array(n).keys()].sort((a, b) => rem[a] !== rem[b] ? (rem[a] > rem[b] ? -1 : 1) : rot(a) - rot(b));
    for (const k of order) { if (left <= 0n) break; base[k] += 1n; left -= 1n; }
    return base.map(Number);
  }
  function inrToEurCents(paise, rate) {
    const r = BigInt(Math.round(rate * 10000));
    must(r > 0n, "BAD_RATE", "Cambio non valido");
    return Number((2n * BigInt(paise) * 10000n + r) / (2n * r));
  }
  function converti(currency, amount, rate, eurOverride) {
    must(Number.isInteger(amount) && amount > 0, "BAD_AMOUNT", "Importo non valido");
    must(currency === "EUR" || currency === "INR", "BAD_CURRENCY", "Valuta non ammessa");
    if (currency === "EUR") return { amountEUR: amount, rate: null, override: false };
    if (eurOverride != null) {
      must(Number.isInteger(eurOverride) && eurOverride > 0, "BAD_AMOUNT", "Totale in euro non valido");
      return { amountEUR: eurOverride, rate: Math.round((amount / eurOverride) * 10000) / 10000, override: true };
    }
    must(rate > 0, "BAD_RATE", "Serve il cambio");
    return { amountEUR: inrToEurCents(amount, rate), rate, override: false };
  }

  function buildExpense(inp, persone = IDS) {
    const { id, currency, amount, rate, amountEURoverride, payers, split } = inp;
    must(payers && payers.length >= 1, "NO_PAYER", "Serve almeno un pagante");
    must(split && split.entries && split.entries.length >= 1, "NO_PARTICIPANT", "Serve almeno una persona nella divisione");
    const cv = converti(currency, amount, rate, amountEURoverride);
    const offset = hashStr(id) % persone.length;
    const pp = payers.map(p => ({ person: p.person, orig: p.amount ?? (payers.length === 1 ? amount : undefined) }));
    must(new Set(pp.map(p => p.person)).size === pp.length, "DUP_PAYER", "Pagante ripetuto");
    for (const p of pp) {
      must(persone.includes(p.person), "BAD_PERSON", "Persona sconosciuta: " + p.person);
      must(Number.isInteger(p.orig) && p.orig > 0, "BAD_PAYER_AMOUNT", "Importo di " + nome(p.person) + " non valido");
    }
    const paid = pp.reduce((a, p) => a + p.orig, 0);
    must(paid === amount, "PAID_MISMATCH", paid < amount ? `Mancano ${fmtVal(currency, amount - paid)} tra chi ha pagato` : `Chi ha pagato supera il totale di ${fmtVal(currency, paid - amount)}`);
    const paidEUR = allocate(cv.amountEUR, pp.map(p => p.orig), offset);
    const es = split.entries;
    must(new Set(es.map(e => e.person)).size === es.length, "DUP_PARTICIPANT", "Persona ripetuta nella divisione");
    for (const e of es) must(persone.includes(e.person), "BAD_PERSON", "Persona sconosciuta: " + e.person);
    let weights;
    switch (split.mode) {
      case "equal": weights = es.map(() => 1); break;
      case "shares":
        weights = es.map(e => e.value);
        must(weights.every(w => Number.isInteger(w) && w > 0), "BAD_SHARES", "Le quote devono essere numeri interi maggiori di zero"); break;
      case "percent": {
        weights = es.map(e => e.value);
        must(weights.every(w => Number.isInteger(w) && w >= 0), "BAD_PERCENT", "Percentuali non valide");
        const s = weights.reduce((a, b) => a + b, 0);
        must(s === 10000, "PERCENT_SUM", s < 10000 ? `Percentuali al ${fmtPerc(s)}: mancano ${fmtPerc(10000 - s)}` : `Percentuali al ${fmtPerc(s)}: ${fmtPerc(s - 10000)} in più`); break;
      }
      case "exact": {
        weights = es.map(e => e.value);
        must(weights.every(w => Number.isInteger(w) && w >= 0), "BAD_EXACT", "Importi non validi");
        const s = weights.reduce((a, b) => a + b, 0);
        must(s === amount, "EXACT_SUM", s < amount ? `Mancano ${fmtVal(currency, amount - s)} da assegnare` : `Gli importi superano il totale di ${fmtVal(currency, s - amount)}`); break;
      }
      default: throw new ErroreValidazione("BAD_MODE", "Divisione non valida");
    }
    const owedEUR = allocate(cv.amountEUR, weights, offset);
    const owedOrig = allocate(amount, weights, offset);
    return {
      id, kind: "expense", description: inp.description ?? "", category: inp.category ?? "altro",
      currency, amountOrig: amount, rate: cv.rate, rateOverride: cv.override, amountEUR: cv.amountEUR,
      payers: pp.map((p, i) => ({ person: p.person, orig: p.orig, eur: paidEUR[i] })),
      shares: es.map((e, i) => ({ person: e.person, eur: owedEUR[i], orig: owedOrig[i] })), mode: split.mode,
      input: { payers: payers.map(p => ({ person: p.person, amount: p.amount ?? (payers.length === 1 ? amount : undefined) })), split: { mode: split.mode, entries: es.map(e => ({ person: e.person, value: e.value })) } },
      deleted: false,
    };
  }
  function buildSettlement(inp, persone = IDS) {
    const { id, from, to, currency, amount, rate, amountEURoverride } = inp;
    must(persone.includes(from) && persone.includes(to), "BAD_PERSON", "Persona sconosciuta");
    must(from !== to, "SAME_PERSON", "Chi dà e chi riceve devono essere diversi");
    const cv = converti(currency, amount, rate, amountEURoverride);
    return { id, kind: "settlement", from, to, description: `Rimborso ${nome(from)} → ${nome(to)}`, currency, amountOrig: amount, rate: cv.rate, rateOverride: cv.override, amountEUR: cv.amountEUR, deleted: false };
  }
  function computeBalances(voci, persone = IDS) {
    const bal = Object.fromEntries(persone.map(p => [p, 0]));
    for (const v of voci) {
      if (v.deleted) continue;
      if (v.kind === "expense") { for (const p of v.payers) bal[p.person] += p.eur; for (const s of v.shares) bal[s.person] -= s.eur; }
      else if (v.kind === "settlement") { bal[v.from] += v.amountEUR; bal[v.to] -= v.amountEUR; }
    }
    return bal;
  }
  function minimalTransfers(bal) {
    const cr = [], db = [];
    for (const [p, v] of Object.entries(bal)) { if (v > 0) cr.push({ p, v }); else if (v < 0) db.push({ p, v: -v }); }
    const byVal = (a, b) => b.v - a.v || a.p.localeCompare(b.p), out = [];
    while (cr.length && db.length) {
      cr.sort(byVal); db.sort(byVal);
      const c = cr[0], d = db[0], x = Math.min(c.v, d.v);
      out.push({ from: d.p, to: c.p, amountEUR: x }); c.v -= x; d.v -= x;
      if (c.v === 0) cr.shift(); if (d.v === 0) db.shift();
    }
    return out;
  }

  const CITTA = [["Delhi", 28.6139, 77.209], ["Jaisalmer", 26.9157, 70.9083], ["Jodhpur", 26.2389, 73.0243], ["Ranakpur", 25.1186, 73.4709],
    ["Udaipur", 24.5854, 73.7125], ["Jaipur", 26.9124, 75.7873], ["Agra", 27.1767, 78.0081], ["Varanasi", 25.3176, 82.9739]];
  /* link alle mappe: un solo posto. guru://show?place=lat,lon,zoom apre Guru Maps (con le mappe scaricate) gia' al livello di zoom voluto; il link web e' il ripiego.
     Livelli di zoom (da tarare sul telefono): monumento noto 17, punto da controllare 16, zona 14. */
  const ZOOM_MAPPA = { alta: 17, media: 16, zona: 14 }, ZOOM_BASE = 17;
  const zoomValido = z => { const n = Number(z); return z != null && z !== "" && Number.isFinite(n) && n >= 1 && n <= 20 ? Math.round(n) : ZOOM_BASE; };
  const coordValide = (lat, lon) => { const a = Number(lat), o = Number(lon); return lat != null && lon != null && lat !== "" && lon !== "" && Number.isFinite(a) && Number.isFinite(o) && Math.abs(a) <= 90 && Math.abs(o) <= 180 ? [+a.toFixed(6), +o.toFixed(6)] : null; };
  function linkMappa(lat, lon, zoom) { const c = coordValide(lat, lon); return c ? `guru://show?place=${c[0]},${c[1]},${zoomValido(zoom)}` : null; }
  function linkMappaWeb(lat, lon, nome) { const c = coordValide(lat, lon); return c ? `https://maps.apple.com/?ll=${c[0]},${c[1]}${nome ? "&q=" + encodeURIComponent(nome) : ""}` : null; }
  const zoomLuogo = l => l && l.zoom != null ? zoomValido(l.zoom) : (l && ZOOM_MAPPA[l.precisione]) || 16;
  const zoomPos = acc => acc == null || !Number.isFinite(+acc) ? ZOOM_BASE : +acc > 500 ? 14 : +acc > 100 ? 16 : ZOOM_BASE;   // posizione GPS: piu' e' imprecisa, piu' si allarga
  /* a testa = diviso per il numero dei partecipanti; quote di una persona = la sua parte di ogni spesa (per i grafici "a persona") */
  const aTesta = c => Math.round(c / IDS.length);
  function vociDiPersona(voci, p) { return voci.map(v => v.kind !== "expense" || v.deleted ? v : Object.assign({}, v, { amountEUR: somma(v.shares.filter(x => x.person === p).map(x => x.eur)) })); }
  /* ---------- Kit: icone, link degli hotel, chiavi delle spunte «Da chiudere» ---------- */
  const ICONE_KIT = ["aereo", "letto", "treno", "auto", "valigia", "casa", "spunta", "chiudi", "euro", "documento", "info", "campana", "persona", "persone", "edificio", "avviso", "messaggio", "camera", "lucchetto", "tazza", "croce", "sacchetto", "ricevuta", "calendario", "carta", "modifica", "etichetta", "stella", "aiuto", "telefono", "link", "posizione", "scarica"];
  const KIT_REGOLE = [[/treno/, "treno"], [/bagaglio/, "valigia"], [/\bvol[oi]\b|aere|arrivo|partenza|→/, "aereo"], [/alloggio|hotel|notte|camera/, "letto"], [/\bauto\b|autista|taxi/, "auto"], [/assistenza|aiuto/, "aiuto"], [/guid/, "persone"], [/ingress/, "etichetta"],
    [/esperienz|stagione/, "stella"], [/tass|bonifico|ricevut|commission/, "ricevuta"], [/pranz|cena|cibo|acqua/, "tazza"], [/visto|passaporto|document/, "documento"], [/assicur|salute|sicurezza/, "croce"], [/personali|shopping|acquist/, "sacchetto"],
    [/conferma/, "spunta"], [/prenotare/, "calendario"], [/prezzo|mance|soldi|in india/, "euro"], [/\bcarta\b/, "carta"], [/modific/, "modifica"], [/disdetta/, "chiudi"], [/imprevist|raggiri/, "avviso"], [/internet/, "link"]];
  /* icona di una voce del Kit: quella scritta nella voce ({i}), altrimenti dalle parole del titolo, altrimenti quella della sezione */
  function kitIcona(sez, titolo, extra, fallback) {
    const ok = n => ICONE_KIT.includes(n), t = String(titolo || "").toLowerCase();
    if (extra && ok(extra.i)) return extra.i;
    if (sez === "k-hotel") return t.includes("·") ? "letto" : "treno";
    for (const [re, ic] of KIT_REGOLE) if (re.test(t)) return ic;
    return ok(fallback) ? fallback : "info";
  }
  /* a sinistra di ogni voce del Kit: se la sua icona e' uguale a quella della sezione non si mostra (c'e' una linea); se e' diversa si mostra, in piccolo e sottile */
  const kitSegno = (padre, icona) => icona && icona !== padre ? icona : null;
  /* hotel: «Citta · Nome» -> ricerca su Google Maps (apre la scheda dell'attivita'); con un indirizzo preciso nella voce ({u}, solo https) si usa quello */
  const urlSicuro = u => typeof u === "string" && /^https:\/\/[^\s]+$/.test(u) ? u : null;
  function linkHotel(titolo, extra) {
    const u = extra && urlSicuro(extra.u); if (u) return u;
    const m = /^\s*([^·]+?)\s*·\s*(.+?)\s*$/.exec(String(titolo || "")); if (!m) return null;
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`hotel ${m[2]}, ${m[1]}`);
  }
  /* «01 · Anticipo» -> «chiuso:anticipo»: la stessa chiave su tutti i telefoni, senza il numero davanti */
  function chiaveChiuso(titolo) {
    const s = String(titolo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^[\d\s·.\-–]+/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return "chiuso:" + (s || "voce");
  }
  function distKm(la1, lo1, la2, lo2) {
    const R = 6371, r = x => x * Math.PI / 180, dLa = r(la2 - la1), dLo = r(lo2 - lo1);
    const a = Math.sin(dLa / 2) ** 2 + Math.cos(r(la1)) * Math.cos(r(la2)) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  function luogoDi(pos, raggioKm = 60) {
    if (!pos || pos.lat == null) return "Senza posizione";
    let best = null, bd = Infinity;
    for (const [n, la, lo] of CITTA) { const d = distKm(pos.lat, pos.lon, la, lo); if (d < bd) { bd = d; best = n; } }
    return bd <= raggioKm ? best : "Altrove";
  }
  /* zona di riferimento = tappa del Piano. Ranakpur e Udaipur appartengono alla tappa di Jodhpur, Agra a quella di Jaipur. Oltre il raggio (60 km) da ogni citta' non c'e' zona (null). */
  const ZONE = [["delhi", "Delhi"], ["jaisalmer", "Jaisalmer"], ["jodhpur", "Jodhpur"], ["jaipur", "Jaipur"], ["varanasi", "Varanasi"]];
  const ZONA_DI = { Delhi: "delhi", Jaisalmer: "jaisalmer", Jodhpur: "jodhpur", Ranakpur: "jodhpur", Udaipur: "jodhpur", Jaipur: "jaipur", Agra: "jaipur", Varanasi: "varanasi" };
  function zonaDi(pos, raggioKm = 60) { return ZONA_DI[luogoDi(pos, raggioKm)] || null; }
  /* nome da mostrare quando manca il nome vero del posto (serve la rete): citta' vicina, "a N km da X" oppure "Fuori itinerario". luogoDi resta per i raggruppamenti e il CSV */
  function luogoVicino(pos, raggioKm = 60, lontanoKm = 400) {
    if (!pos || pos.lat == null) return "Senza posizione";
    let best = null, bd = Infinity;
    for (const [n, la, lo] of CITTA) { const d = distKm(pos.lat, pos.lon, la, lo); if (d < bd) { bd = d; best = n; } }
    if (bd <= raggioKm) return best;
    if (bd <= lontanoKm) return `a ${bd < 100 ? Math.round(bd) : Math.round(bd / 10) * 10} km da ${best}`;
    return "Fuori itinerario";
  }
  /* v76: i ricordi vanno da soli sui luoghi della guida, in base al GPS. Ogni luogo ha un raggio (m): piccolo per i punti precisi, piu' largo per forti, laghi e deserto.
     Se un ricordo cade nel raggio di piu' luoghi vince il piu' vicino; a parita' (entro 25 m: ghat, aarti e barca sono sullo stesso punto) vince quello che nel programma cade nello stesso giorno. */
  const RAGGIO_BASE = { alta: 150, media: 250, zona: 500 };
  const RAGGIO_LUOGO = { "l-deserto": 6000, "l-pichola": 1500, "l-fateh": 800, "l-kuldhara": 800, "l-amber": 600, "l-sarnath": 600, "l-parlamento": 600, "l-taj": 500, "l-fatehpur": 500, "l-forterosso": 500, "l-agrafort": 500, "l-badabagh": 500, "l-lodhi": 500, "l-galtaji": 500, "l-gadi": 500, "l-ranakpur": 500, "l-mehran": 400, "l-jsforte": 400, "l-haveli": 400, "l-humayun": 400, "l-indiagate": 400, "l-rajghat": 400, "l-mehtab": 400, "l-qutub": 300, "l-udcity": 300, "l-citypalace": 300 };
  const NON_AUTOMATICI = ["l-jsliberoo"];      // «Il giorno libero» non e' un posto: non raccoglie ricordi
  const raggioLuogo = l => RAGGIO_LUOGO[l && l.id] || RAGGIO_BASE[l && l.precisione] || 250;
  const giornoGuida = r => { const k = giornoChiave(r.when, r.tzMin); return "day-" + k.slice(8, 10) + k.slice(5, 7); };
  /* tutti i luoghi a cui il ricordo appartiene: di solito uno; piu' di uno solo se i punti coincidono (entro 25 m) e il programma non li distingue (es. «I ghat», «Ganga Aarti» e il giro in barca sono sullo stesso punto) */
  function luoghiDiRicordo(r, luoghi) {
    if (!r || r.deleted || r.purged || !Array.isArray(luoghi)) return [];
    if (r.luogo) return luoghi.some(l => l.id === r.luogo) ? [r.luogo] : [];      // ricordi vecchi, creati dalla scheda del luogo: restano dove sono
    const p = r.pos; if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return [];
    const g = giornoGuida(r), acc = Math.min(Number(p.acc) || 0, 150), c = [];
    for (const l of luoghi) {
      if (!l || !Array.isArray(l.coord) || NON_AUTOMATICI.includes(l.id)) continue;
      const d = distKm(p.lat, p.lon, l.coord[0], l.coord[1]) * 1000; if (d - acc > raggioLuogo(l)) continue;
      c.push({ id: l.id, d, stesso: (l.giorni || []).some(x => x[0] === g) ? 0 : 1 });
    }
    if (!c.length) return [];
    const dmin = Math.min(...c.map(x => x.d)), vic = c.filter(x => x.d <= dmin + 25), smin = Math.min(...vic.map(x => x.stesso));
    return vic.filter(x => x.stesso === smin).map(x => x.id);
  }
  const luogoDiRicordo = (r, luoghi) => luoghiDiRicordo(r, luoghi)[0] || null;
  /* per il menu «Luogo» del ricordo: tutti i luoghi della guida dal piu' vicino al punto GPS (a pari distanza, entro 25 m, prima quello che nel programma cade in quel giorno).
     «vicino» = dentro il raggio del luogo: sono i candidati, il primo si sceglie da solo. Senza GPS: prima i luoghi del programma in quel giorno, poi gli altri nell'ordine della guida. */
  function luoghiPerPosizione(r, luoghi) {
    const p = r && r.pos, ok = !!(p && Number.isFinite(p.lat) && Number.isFinite(p.lon)), g = r && Number.isFinite(r.when) ? giornoGuida({ when: r.when, tzMin: r.tzMin || 0 }) : null, acc = ok ? Math.min(Number(p.acc) || 0, 150) : 0;
    const out = (luoghi || []).filter(l => l && l.id && Array.isArray(l.coord) && !NON_AUTOMATICI.includes(l.id)).map((l, i) => {
      const d = ok ? distKm(p.lat, p.lon, l.coord[0], l.coord[1]) * 1000 : null;
      return { id: l.id, nome: l.nome, d, i, vicino: ok && d - acc <= raggioLuogo(l), stesso: g && (l.giorni || []).some(x => x[0] === g) ? 0 : 1 };
    });
    const k = x => ok ? [Math.floor(x.d / 25), x.stesso, x.d, x.i] : [x.stesso, x.i];
    return out.sort((a, b) => { const ka = k(a), kb = k(b); for (let j = 0; j < ka.length; j++) if (ka[j] !== kb[j]) return ka[j] - kb[j]; return 0; });
  }
  /* l'immagine che rappresenta un ricordo: la prima foto normale; poi la foto a 360°; poi il fotogramma del video; poi l'anteprima del modello 3D */
  function immagineRicordo(r) {
    const al = allegatiDi(r), f = al.find(x => x.k === "foto" && !x.sfera) || al.find(x => x.k === "foto"), v = al.find(x => x.k === "video" && x.prev), mo = al.find(x => x.k === "modello" && x.prev);
    if (f) return { id: f.id, tipo: f.sfera ? "sfera" : "foto" }; if (v) return { id: v.prev.id, tipo: "video" }; if (mo) return { id: mo.prev.id, tipo: "modello" }; return null;
  }
  const haContenutoLuogo = r => !!(r && (String(r.text || "").trim() || immagineRicordo(r)));
  function ricordiPerLuogo(ricordi, luoghi) {
    const mappa = new Map();
    for (const r of ricordi || []) { if (!r || r.kind !== "memory") continue; for (const id of luoghiDiRicordo(r, luoghi)) { if (!mappa.has(id)) mappa.set(id, []); mappa.get(id).push(r); } }
    for (const l of mappa.values()) l.sort((a, b) => a.when - b.when);
    return mappa;
  }
  /* la copertina e' il ricordo scelto (se ancora li' e con un'immagine), altrimenti il primo con un'immagine. La lista va per data e ora, con la copertina per prima. */
  function copertinaDi(lista, scelto) { const c = (lista || []).find(r => r.id === scelto && immagineRicordo(r)) || (lista || []).find(r => immagineRicordo(r)); return c ? c.id : null; }
  function ordinaConCopertina(lista, scelto) {
    const base = [...(lista || [])].sort((a, b) => a.when - b.when), c = copertinaDi(base, scelto); if (!c) return base;
    return [base.find(r => r.id === c), ...base.filter(r => r.id !== c)];
  }
  const somma = a => a.reduce((x, y) => x + y, 0);
  const CATEGORIE_FISSE = ["tour", "voli"];   // costi fissi: contano nel totale e nella previsione, ma non nella media al giorno
  const BUDGET_GIORNO = 4500;   // previsione iniziale: 45 € al giorno per tutti e tre (modificabile nelle Impostazioni)
  function statistiche(voci, o = {}) {
    const spese = voci.filter(v => v.kind === "expense" && !v.deleted);
    const totalEUR = somma(spese.map(s => s.amountEUR));
    /* Tour: il prezzo totale (o.tourTotale, centesimi, per tutti e tre) meno quello gia' registrato con la categoria «tour». Il resto e' ancora da pagare e entra nella previsione. Senza prezzo (0) non si aggiunge niente. */
    const tourTotale = Number.isInteger(o.tourTotale) && o.tourTotale > 0 ? o.tourTotale : 0;
    const tourPagato = somma(spese.filter(s => s.category === "tour").map(s => s.amountEUR)), tourResto = Math.max(0, tourTotale - tourPagato);
    const start = o.start || "2026-12-25", durata = o.days || 17, oggi = o.oggi || giornoChiave(Date.now(), 0);
    const perGiornoM = new Map();
    for (const s of spese) { const k = giornoChiave(s.when, s.tzMin); perGiornoM.set(k, (perGiornoM.get(k) || 0) + s.amountEUR); }
    const perGiorno = [...perGiornoM].map(([key, total]) => ({ key, total })).sort((a, b) => b.key.localeCompare(a.key));
    /* Stima del totale a fine viaggio. Il "tour" (anticipi all'agenzia) conta nel totale ma non nella media.
       Primi 3 giorni: speso + budget al giorno per i giorni che mancano. Dopo 3 giorni compiuti: speso + media reale dei giorni finiti per i giorni che mancano
       (piu' quello che resta della giornata di oggi). Finito il viaggio: il totale. */
    const budget = Number.isInteger(o.budget) && o.budget > 0 ? o.budget : BUDGET_GIORNO;
    const fine = addGiorni(start, durata - 1), speseMedia = spese.filter(s => !CATEGORIE_FISSE.includes(s.category));
    const trascorsi = oggi < start ? 0 : Math.min(durata, giorniTra(start, oggi) + 1);
    const completi = oggi > fine ? durata : Math.max(0, trascorsi - 1);
    const sommaGiorni = ok => somma(speseMedia.filter(s => ok(giornoChiave(s.when, s.tzMin))).map(s => s.amountEUR));
    const spesoCompleti = sommaGiorni(k => k >= start && k < oggi && k <= fine), spesoOggi = sommaGiorni(k => k === oggi && oggi >= start && oggi <= fine);
    const base = completi >= 3 && speseMedia.length ? "media" : "budget";
    const mediaGiorno = base === "media" ? Math.round(spesoCompleti / completi) : budget;
    const rimanenti = oggi > fine ? 0 : oggi < start ? durata : durata - trascorsi;
    const restoOggi = oggi >= start && oggi <= fine ? Math.max(0, mediaGiorno - spesoOggi) : 0;
    const stima = totalEUR + tourResto + (oggi > fine ? 0 : mediaGiorno * rimanenti + restoOggi);
    const raggruppa = fn => { const m = new Map(); for (const s of spese) { const k = fn(s); m.set(k, (m.get(k) || 0) + s.amountEUR); } return [...m].map(([key, total]) => ({ key, total })).sort((a, b) => b.total - a.total || a.key.localeCompare(b.key)); };
    const inr = spese.filter(s => s.currency === "INR");
    const inrOrig = somma(inr.map(s => s.amountOrig)), inrEUR = somma(inr.map(s => s.amountEUR));
    const bal = computeBalances(voci);
    const perPersona = Object.fromEntries(IDS.map(p => [p, {
      pagato: somma(spese.map(s => somma(s.payers.filter(x => x.person === p).map(x => x.eur)))),
      dovuto: somma(spese.map(s => somma(s.shares.filter(x => x.person === p).map(x => x.eur)))), saldo: bal[p] }]));
    return { numSpese: spese.length, totalEUR, tourTotale, tourPagato, tourResto, trascorsi, durata, mediaGiorno, stima, base, budget, completi, rimanenti, perGiorno,
      perCategoria: raggruppa(s => s.category), perLuogo: raggruppa(s => luogoDi(s.pos)),
      top: [...spese].sort((a, b) => b.amountEUR - a.amountEUR || a.id.localeCompare(b.id)).slice(0, 5),
      inr: { count: inr.length, orig: inrOrig, eur: inrEUR, tassoMedio: inrEUR ? Math.round((inrOrig / inrEUR) * 100) / 100 : null, quota: totalEUR ? inrEUR / totalEUR : 0 }, perPersona };
  }

  const cella = v => { const s = v == null ? "" : String(v); return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = (cols, rows) => [cols.map(c => cella(c[0])).join(";"), ...rows.map(r => cols.map(c => cella(c[1](r))).join(";"))].join("\r\n");
  const dec = c => (c / 100).toFixed(2).replace(".", ",");
  const quando = v => `${giornoChiave(v.when, v.tzMin)} ${fmtOraSec(v.when, v.tzMin)}`;
  function csvSpese(voci) {
    return csv([["id", v => v.id], ["data_ora_locale", quando], ["fuso", v => fmtFuso(v.tzMin)], ["descrizione", v => v.description], ["categoria", v => v.category],
      ["valuta", v => v.currency], ["importo_originale", v => dec(v.amountOrig)], ["cambio_rupie_per_euro", v => v.rate == null ? "" : String(v.rate).replace(".", ",")],
      ["importo_eur", v => dec(v.amountEUR)], ["pagato_da", v => v.payers.map(p => `${nome(p.person)}:${dec(p.eur)}`).join(" | ")],
      ["quote_eur", v => v.shares.map(p => `${nome(p.person)}:${dec(p.eur)}`).join(" | ")], ["divisione", v => v.mode],
      ["latitudine", v => v.pos ? v.pos.lat : ""], ["longitudine", v => v.pos ? v.pos.lon : ""], ["precisione_m", v => v.pos && v.pos.acc != null ? Math.round(v.pos.acc) : ""],
      ["posizione_mancante", v => v.pos ? "no" : "sì"], ["foto", v => v.photo ? "sì" : "no"], ["inserita_da", v => nome(v.createdBy)], ["versione", v => v.version], ["eliminata", v => v.deleted ? "sì" : "no"]],
      voci.filter(v => v.kind === "expense").sort((a, b) => a.when - b.when));
  }
  function csvRimborsi(voci) {
    return csv([["id", v => v.id], ["data_ora_locale", quando], ["fuso", v => fmtFuso(v.tzMin)], ["da", v => nome(v.from)], ["a", v => nome(v.to)],
      ["valuta", v => v.currency], ["importo_originale", v => dec(v.amountOrig)], ["importo_eur", v => dec(v.amountEUR)],
      ["latitudine", v => v.pos ? v.pos.lat : ""], ["longitudine", v => v.pos ? v.pos.lon : ""], ["inserito_da", v => nome(v.createdBy)], ["eliminato", v => v.deleted ? "sì" : "no"]],
      voci.filter(v => v.kind === "settlement").sort((a, b) => a.when - b.when));
  }
  function csvSaldi(voci) {
    const st = statistiche(voci);
    return csv([["persona", r => nome(r.p)], ["pagato_eur", r => dec(r.pagato)], ["dovuto_eur", r => dec(r.dovuto)], ["saldo_eur", r => dec(r.saldo)]], IDS.map(p => ({ p, ...st.perPersona[p] })));
  }
  function csvLog(log) {
    return csv([["data_ora_locale", e => `${giornoChiave(e.at, e.tzMin)} ${fmtOraSec(e.at, e.tzMin)}`], ["autore", e => nome(e.author)], ["azione", e => e.action], ["tipo", e => e.kind],
      ["riferimento", e => e.ref], ["riassunto", e => e.summary]], [...log].sort((a, b) => a.at - b.at));
  }

  const MODI = { equal: "parti uguali", exact: "importi precisi", percent: "percentuali", shares: "quote" };
  function descriviModifica(a, b, catLabel = x => x) {
    const out = [], q = v => `${giornoChiave(v.when, v.tzMin)} ${fmtOra(v.when, v.tzMin)}`;
    if (a.kind === "settlement" || b.kind === "settlement") {
      if (a.from !== b.from || a.to !== b.to) out.push(`Rimborso ${nome(a.from)} → ${nome(a.to)} diventa ${nome(b.from)} → ${nome(b.to)}`);
    } else {
      if ((a.description || "") !== (b.description || "")) out.push(`Descrizione «${a.description || "—"}» → «${b.description || "—"}»`);
      if (a.category !== b.category) out.push(`Categoria ${catLabel(a.category)} → ${catLabel(b.category)}`);
    }
    if (a.currency !== b.currency || a.amountOrig !== b.amountOrig) out.push(`Importo ${fmtVal(a.currency, a.amountOrig)} → ${fmtVal(b.currency, b.amountOrig)}`);
    if (b.currency === "INR" && a.rate !== b.rate) out.push(`Cambio ${a.rate == null ? "—" : fmtTasso(a.rate)} → ${b.rate == null ? "—" : fmtTasso(b.rate)}`);
    if (a.amountEUR !== b.amountEUR && !(a.currency === "EUR" && b.currency === "EUR")) out.push(`Totale in euro ${fmtEUR(a.amountEUR)} → ${fmtEUR(b.amountEUR)}`);
    if (a.kind === "expense" && b.kind === "expense") {
      const pk = v => v.payers.map(p => `${nome(p.person)} ${fmtEUR(p.eur)}`).join(" + ");
      const sk = v => v.shares.map(p => `${nome(p.person)} ${fmtEUR(p.eur)}`).join(" + ");
      if (pk(a) !== pk(b)) out.push(`Chi ha pagato: ${pk(a)} → ${pk(b)}`);
      if (sk(a) !== sk(b) || a.mode !== b.mode) out.push(`Divisione (${MODI[b.mode] || b.mode}): ${sk(a)} → ${sk(b)}`);
    }
    if (a.when !== b.when) out.push(`Data e ora ${q(a)} → ${q(b)}`);
    const fa = a.photo && a.photo.id, fb = b.photo && b.photo.id;
    if (!fa && fb) out.push("Foto aggiunta"); else if (fa && !fb) out.push("Foto rimossa"); else if (fa && fb && fa !== fb) out.push("Foto sostituita");
    if (!a.pos && b.pos) out.push("Posizione aggiunta");
    else if (a.pos && !b.pos) out.push("Posizione rimossa");
    else if (a.pos && b.pos && (a.pos.lat !== b.pos.lat || a.pos.lon !== b.pos.lon)) out.push("Posizione modificata");
    return out;
  }
  function aVince(a, b) {
    if (!!a.purged !== !!b.purged) return !!a.purged;                                  // «eliminata per sempre» vince su qualsiasi modifica
    if ((a.version || 0) !== (b.version || 0)) return (a.version || 0) > (b.version || 0);
    if ((a.updatedAt || 0) !== (b.updatedAt || 0)) return (a.updatedAt || 0) > (b.updatedAt || 0);
    return true;
  }
  /* v181: commenti ai ricordi. Non vince l'ultimo che salva: si sommano quelli di tutti i telefoni (per id). Uno tolto resta come impronta vuota, cosi' non ricompare. */
  const MAX_COMMENTO = 500;
  function unisciCommenti(a, b) {
    const m = new Map();
    for (const c of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
      if (!c || typeof c.id !== "string" || !c.id) continue;
      const p = m.get(c.id);
      if (!p || (c.del && !p.del)) m.set(c.id, c.del ? { id: c.id, by: c.by, at: c.at, text: "", del: true } : { id: c.id, by: c.by, at: c.at, text: String(c.text || "").slice(0, MAX_COMMENTO) });
    }
    return [...m.values()].sort((x, y) => (x.at - y.at) || (x.id < y.id ? -1 : 1));
  }
  const commentiDi = r => unisciCommenti(r && r.commenti, []).filter(c => !c.del && c.text);
  const firmaCommenti = c => unisciCommenti(c, []).map(x => x.id + (x.del ? "-" : "+")).join();
  /* la versione che vince riceve i commenti dell'altra; se a una delle due ne mancava qualcuno, sale di versione e viene rimandata al server */
  function conCommenti(vince, locale, ricevuta) {
    if (vince.kind !== "memory" || vince.purged || !(locale.commenti || ricevuta.commenti)) return vince;
    const tutti = unisciCommenti(locale.commenti, ricevuta.commenti), f = firmaCommenti(tutti);
    if (f === firmaCommenti(vince.commenti) && f === firmaCommenti(ricevuta.commenti)) return vince;
    return Object.assign({}, vince, { commenti: tutti, version: (vince.version || 1) + 1, updatedAt: (vince.updatedAt || 0) + 1 });
  }
  function unisci(locali, ricevute) {
    const m = new Map(locali.map(v => [v.id, v])); let nuove = 0, aggiornate = 0;
    for (const r of ricevute) { const l = m.get(r.id); if (!l) { m.set(r.id, r); nuove++; } else { const w = conCommenti(aVince(l, r) ? l : r, l, r); if (w !== l) { m.set(r.id, w); aggiornate++; } } }
    return { voci: [...m.values()], nuove, aggiornate };
  }
  function unisciLog(a, b) {
    const m = new Map(a.map(e => [e.id, e])); let nuovi = 0;
    for (const e of b) if (!m.has(e.id)) { m.set(e.id, e); nuovi++; }
    return { log: [...m.values()].sort((x, y) => x.at - y.at), nuovi };
  }


  /* ---------- dati per i grafici della dashboard ---------- */
  function addGiorni(k, n) { const d = new Date(chiaveToUTC(k) + n * 86400000); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`; }
  // un elemento per ogni giorno del viaggio (anche senza spese), piu' gli eventuali giorni fuori viaggio con spese
  function serieGiorni(voci, o = {}) {
    const start = o.start || "2026-12-25", durata = o.days || 17;
    const m = new Map();
    for (const s of voci) if (s.kind === "expense" && !s.deleted && !CATEGORIE_FISSE.includes(s.category)) { const k = giornoChiave(s.when, s.tzMin); m.set(k, (m.get(k) || 0) + s.amountEUR); }
    let first = start, last = addGiorni(start, durata - 1);
    for (const k of m.keys()) { if (k < first) first = k; if (k > last) last = k; }
    let keys = [];
    if (giorniTra(first, last) <= 60) { for (let k = first; k <= last; k = addGiorni(k, 1)) keys.push(k); }
    else { const viaggio = []; for (let i = 0; i < durata; i++) viaggio.push(addGiorni(start, i)); keys = [...new Set([...viaggio, ...m.keys()])].sort(); }  // date sbagliate: niente buchi enormi
    let cum = 0;
    return keys.map(key => { const total = m.get(key) || 0; cum += total; return { key, total, cum }; });
  }
  // le prime n-1 voci piu' alte e tutto il resto in "Altre" (le parti di un grafico a torta sono al massimo n)
  function raggruppaTop(items, n, chiaveAltre = "__altre") {
    const s = [...items].filter(i => i.total > 0).sort((a, b) => b.total - a.total || String(a.key).localeCompare(String(b.key)));
    if (s.length <= n) return s.map(i => ({ ...i }));
    const top = s.slice(0, n - 1).map(i => ({ ...i })), resto = s.slice(n - 1);
    return [...top, { key: chiaveAltre, total: resto.reduce((a, i) => a + i.total, 0), n: resto.length }];
  }


  /* ---------- ricordi del diario: titolo, testo, foto, audio (uno solo o tutti insieme) + sempre data, ora, fuso e posizione ---------- */
  const MAX_TITOLO = 120, MAX_TESTO = 20000;
  const fmtDurata = sec => { sec = Math.max(0, Math.round(Number(sec) || 0)); return `${Math.floor(sec / 60)}:${p2(sec % 60)}`; };
  /* v64: un ricordo puo' avere quanti allegati si vuole. I quattro campi storici (photo, audio, model, video) restano com'erano; gli altri stanno in «media» (lista di schede con «k» = foto | audio | modello | video). */
  const KMEDIA = ["foto", "audio", "modello", "video"];
  function allegatiDi(r) {
    const out = []; if (!r) return out;
    if (r.photo && r.photo.id) out.push(Object.assign({ k: "foto", legacy: true }, r.photo));
    if (r.audio && r.audio.id) out.push(Object.assign({ k: "audio", legacy: true }, r.audio));
    if (r.model && r.model.id) out.push(Object.assign({ k: "modello", legacy: true }, r.model));
    if (r.video && r.video.id) out.push(Object.assign({ k: "video", legacy: true }, r.video));
    for (const x of (Array.isArray(r.media) ? r.media : [])) if (x && typeof x.id === "string" && x.id && KMEDIA.includes(x.k)) out.push(Object.assign({}, x));
    if (Array.isArray(r.ordine)) { const p = x => { const i = r.ordine.indexOf(x.id); return i < 0 ? r.ordine.length : i; }; out.sort((a, b) => p(a) - p(b)); }   // v193: l'ordine scelto a mano
    return out;
  }
  function elementiRicordo(r) {
    const e = [];
    if (r && String(r.title ?? "").trim()) e.push("titolo");
    if (r && String(r.text ?? "").trim()) e.push("testo");
    if (r && r.photo && r.photo.id) e.push("foto");
    if (r && r.audio && r.audio.id) e.push("audio");
    if (r && r.model && r.model.id) e.push("modello");
    if (r && r.video && r.video.id) e.push("video");
    for (const x of allegatiDi(r)) if (x.k && !e.includes(x.k) && !x.legacy) e.push(x.k);
    return e;
  }
  function buildMemory(inp) {
    must(inp && typeof inp.id === "string" && inp.id.length > 0, "BAD_ID", "Ricordo senza identificativo");
    const title = String(inp.title ?? "").trim(), text = String(inp.text ?? "").trim();
    must(title.length <= MAX_TITOLO, "TITLE_LONG", `Il titolo è troppo lungo (massimo ${MAX_TITOLO} caratteri)`);
    must(text.length <= MAX_TESTO, "TEXT_LONG", `Il testo è troppo lungo (massimo ${MAX_TESTO} caratteri)`);
    must(Number.isInteger(inp.when), "BAD_WHEN", "Data e ora non valide");
    must(Number.isInteger(inp.tzMin) && Math.abs(inp.tzMin) <= 14 * 60, "BAD_TZ", "Fuso orario non valido");
    const photo = inp.photo && inp.photo.id ? { id: String(inp.photo.id), w: inp.photo.w, h: inp.photo.h, bytes: inp.photo.bytes } : null;
    const audio = inp.audio && inp.audio.id ? { id: String(inp.audio.id), dur: inp.audio.dur, bytes: inp.audio.bytes, mime: inp.audio.mime } : null;
    const mp = inp.model && inp.model.prev && inp.model.prev.id ? { id: String(inp.model.prev.id), w: inp.model.prev.w, h: inp.model.prev.h, bytes: inp.model.prev.bytes } : null;
    const model = inp.model && inp.model.id ? { id: String(inp.model.id), tipo: inp.model.tipo, nome: String(inp.model.nome ?? "").slice(0, 40), bytes: inp.model.bytes, prev: mp } : null;   // v52: modello 3D (file a parte, come foto e audio); l'anteprima e' una foto
    must(!model || (["glb", "ply", "spz", "zip"].includes(model.tipo) && mp), "BAD_MODEL", "Modello 3D non valido");
    const vp = inp.video && inp.video.prev && inp.video.prev.id ? { id: String(inp.video.prev.id), w: inp.video.prev.w, h: inp.video.prev.h, bytes: inp.video.prev.bytes } : null;
    const video = inp.video && inp.video.id ? { id: String(inp.video.id), dur: inp.video.dur, bytes: inp.video.bytes, mime: inp.video.mime, w: inp.video.w, h: inp.video.h, prev: vp } : null;   // v63: video (file a parte, come foto e audio); l'anteprima e' una foto
    must(!video || (vp && Number.isFinite(video.dur) && video.dur >= 0 && typeof video.mime === "string" && video.mime.startsWith("video/")), "BAD_VIDEO", "Video non valido");
    const media = [];
    for (const x of (Array.isArray(inp.media) ? inp.media : [])) {
      must(x && KMEDIA.includes(x.k) && typeof x.id === "string" && x.id, "BAD_MEDIA", "Allegato non valido");
      const s = { k: x.k, id: String(x.id), bytes: x.bytes };
      if (x.k === "foto") { s.w = x.w; s.h = x.h; if (x.sfera === true) { s.sfera = true; if (x.oriz === true) s.oriz = true; } }   // v75: sfera = foto a 360° (si guarda da dentro)
      else if (x.k === "audio") { must(Number.isFinite(x.dur) && x.dur >= 0 && typeof x.mime === "string" && x.mime.startsWith("audio/"), "BAD_MEDIA", "Audio non valido"); s.dur = x.dur; s.mime = x.mime; }
      else {
        must(x.prev && x.prev.id, "BAD_MEDIA", "Anteprima mancante"); s.prev = { id: String(x.prev.id), w: x.prev.w, h: x.prev.h, bytes: x.prev.bytes };
        if (x.k === "modello") { must(["glb", "ply", "spz", "zip"].includes(x.tipo), "BAD_MODEL", "Modello 3D non valido"); s.tipo = x.tipo; s.nome = String(x.nome ?? "").slice(0, 40); }
        else { must(Number.isFinite(x.dur) && x.dur >= 0 && typeof x.mime === "string" && x.mime.startsWith("video/"), "BAD_VIDEO", "Video non valido"); s.dur = x.dur; s.mime = x.mime; s.w = x.w; s.h = x.h; }
      }
      media.push(s);
    }
    const r = { id: inp.id, kind: "memory", title, text, photo, audio, when: inp.when, tzMin: inp.tzMin, pos: inp.pos || null, deleted: false };
    if (model) r.model = model;
    if (video) r.video = video;
    if (media.length) r.media = media;
    if (Array.isArray(inp.ordine) && inp.ordine.length > 1) r.ordine = inp.ordine.map(String);
    if (typeof inp.luogo === "string" && inp.luogo) r.luogo = inp.luogo;   // v27: ricordo creato dalla scheda di un luogo della guida
    if (inp.citazione === true) { r.citazione = true; r.autore = String(inp.autore ?? "").trim().slice(0, 80); }   // v182: citazione = dai libri: solo testo e autore
    must(elementiRicordo(r).length > 0, "EMPTY", "Scrivi un titolo o un commento, oppure una foto, un video o un audio.");
    return r;
  }
  function anteprimaRicordo(r) {
    if (r.title) return r.title;
    if (r.text) { const t = r.text.replace(/\s+/g, " "); return t.length > 90 ? t.slice(0, 89) + "…" : t; }
    const al = allegatiDi(r), uno = k => al.find(x => x.k === k);
    if (uno("audio")) return `Nota vocale · ${fmtDurata(uno("audio").dur)}`;
    if (uno("modello") && !uno("foto")) return "Modello 3D";
    if (uno("video") && !uno("foto")) return `Video · ${fmtDurata(uno("video").dur)}`;
    const f0 = uno("foto"); return f0 && f0.sfera ? "Foto 360°" : "Foto";
  }
  function descriviModificaRicordo(a, b) {
    const out = [], q = v => `${giornoChiave(v.when, v.tzMin)} ${fmtOra(v.when, v.tzMin)}`;
    if ((a.title || "") !== (b.title || "")) out.push(a.title ? (b.title ? `Titolo «${a.title}» → «${b.title}»` : "Titolo tolto") : `Titolo aggiunto: «${b.title}»`);
    if ((a.text || "") !== (b.text || "")) out.push(a.text ? (b.text ? "Testo modificato" : "Testo tolto") : "Testo aggiunto");
    if (!a.citazione !== !b.citazione) out.push(b.citazione ? "Diventata una citazione" : "Non è più una citazione");
    else if ((a.autore || "") !== (b.autore || "")) out.push("Autore modificato");
    const fa = a.photo && a.photo.id, fb = b.photo && b.photo.id;
    if (!fa && fb) out.push("Foto aggiunta"); else if (fa && !fb) out.push("Foto rimossa"); else if (fa && fb && fa !== fb) out.push("Foto sostituita");
    const aa = a.audio && a.audio.id, ab = b.audio && b.audio.id;
    if (!aa && ab) out.push(`Audio aggiunto (${fmtDurata(b.audio.dur)})`); else if (aa && !ab) out.push("Audio rimosso");
    const ma = a.model && a.model.id, mb = b.model && b.model.id;
    if (!ma && mb) out.push("Modello 3D aggiunto"); else if (ma && !mb) out.push("Modello 3D rimosso"); else if (ma && mb && ma !== mb) out.push("Modello 3D sostituito");
    const va = a.video && a.video.id, vb = b.video && b.video.id;
    if (!va && vb) out.push(`Video aggiunto (${fmtDurata(b.video.dur)})`); else if (va && !vb) out.push("Video rimosso"); else if (va && vb && va !== vb) out.push("Video sostituito");
    const NM = { foto: ["Foto", "aggiunta", "rimossa"], audio: ["Audio", "aggiunto", "rimosso"], modello: ["Modello 3D", "aggiunto", "rimosso"], video: ["Video", "aggiunto", "rimosso"] };
    const ma2 = new Map((a.media || []).map(x => [x.id, x])), mb2 = new Map((b.media || []).map(x => [x.id, x]));
    const NP = ["Foto 360°", "aggiunta", "rimossa"], nm = x => x.k === "foto" && x.sfera ? NP : NM[x.k];
    for (const [id, x] of mb2) if (!ma2.has(id) && nm(x)) out.push(`${nm(x)[0]} ${nm(x)[1]}`);
    for (const [id, x] of ma2) if (!mb2.has(id) && nm(x)) out.push(`${nm(x)[0]} ${nm(x)[2]}`);
    for (const [id, x] of mb2) if (ma2.has(id) && !ma2.get(id).oriz !== !x.oriz) out.push(`Foto 360° nel feed: ${x.oriz ? "orizzontale" : "verticale"}`);
    const ia = allegatiDi(a).map(x => x.id), ib = allegatiDi(b).map(x => x.id), comA = ia.filter(i => ib.includes(i)), comB = ib.filter(i => ia.includes(i));
    if (comA.join("|") !== comB.join("|")) out.push("Ordine degli allegati cambiato");
    if ((a.luogo || "") !== (b.luogo || "")) out.push("Luogo modificato");
    if (a.when !== b.when) out.push(`Data e ora ${q(a)} → ${q(b)}`);
    if (!a.pos && b.pos) out.push("Posizione aggiunta");
    else if (a.pos && !b.pos) out.push("Posizione rimossa");
    else if (a.pos && b.pos && (a.pos.lat !== b.pos.lat || a.pos.lon !== b.pos.lon)) out.push("Posizione modificata");
    return out;
  }
  function raggruppaPerGiorno(ricordi, crescente = false) {
    const mp = new Map(), dir = crescente ? 1 : -1;
    for (const r of ricordi) { const k = giornoChiave(r.when, r.tzMin); if (!mp.has(k)) mp.set(k, []); mp.get(k).push(r); }
    return [...mp].sort((a, b) => dir * a[0].localeCompare(b[0])).map(([key, items]) => ({ key, items: items.sort((x, y) => dir * (x.when - y.when) || x.id.localeCompare(y.id)) }));
  }
  function csvRicordi(ricordi) {
    return csv([["id", r => r.id], ["data_ora_locale", quando], ["fuso", r => fmtFuso(r.tzMin)], ["titolo", r => r.title], ["testo", r => r.text],
      ["foto", r => allegatiDi(r).some(x => x.k === "foto") ? "sì" : "no"], ["audio", r => allegatiDi(r).some(x => x.k === "audio") ? "sì" : "no"], ["durata_audio_s", r => { const x = allegatiDi(r).find(y => y.k === "audio"); return x ? x.dur : ""; }],
      ["latitudine", r => r.pos ? r.pos.lat : ""], ["longitudine", r => r.pos ? r.pos.lon : ""], ["precisione_m", r => r.pos && r.pos.acc != null ? Math.round(r.pos.acc) : ""],
      ["posizione_mancante", r => r.pos ? "no" : "sì"], ["luogo", r => luogoDi(r.pos)], ["scritto_da", r => nome(r.createdBy)], ["versione", r => r.version], ["eliminato", r => r.deleted ? "sì" : "no"], ["n_allegati", r => allegatiDi(r).length], ["modello_3d", r => allegatiDi(r).some(x => x.k === "modello") ? "sì" : "no"], ["video", r => allegatiDi(r).some(x => x.k === "video") ? "sì" : "no"]],
      [...ricordi].sort((a, b) => a.when - b.when));
  }

  /* ---------- posizione: eta' del fix e descrizione per le schermate ---------- */
  function fmtEta(ms) {
    if (ms == null || !isFinite(ms) || ms < 0) return "";
    const s = Math.round(ms / 1000);
    if (s < 5) return "adesso";
    if (s < 60) return `${s} secondi fa`;
    const mi = Math.round(s / 60); if (mi < 60) return mi === 1 ? "1 minuto fa" : `${mi} minuti fa`;
    const o = Math.round(mi / 60); return o === 1 ? "1 ora fa" : `${o} ore fa`;
  }
  const SOGLIA_FIX = 30000;   // oltre 30 secondi la posizione si considera vecchia e si propone di riprovare
  function descriviPos(pos, soglia = SOGLIA_FIX) {
    if (!pos || pos.lat == null) return { stato: "manca", vecchia: false, riprova: true, testo: "Posizione non disponibile: si salva comunque, puoi aggiungerla dopo." };
    const acc = pos.acc != null ? Math.round(pos.acc) : null, eta = pos.age != null ? fmtEta(pos.age) : "";
    const vecchia = pos.age != null && pos.age > soglia, pr = acc != null ? `precisione ±${acc} m` : "precisione sconosciuta";
    if (vecchia) return { stato: "vecchia", vecchia: true, riprova: true, testo: `Posizione vecchia, di ${eta} (${pr}). Riprova per averne una nuova.` };
    return { stato: "ok", vecchia: false, riprova: false, testo: eta ? `Posizione di ${eta}, ${pr}.` : `Posizione presa, ${pr}.` };
  }

  /* ---------- mappa del Diario: da latitudine/longitudine al disegno schematico del Piano ---------- */
  /* punti: [{ lat, lon, x, y }] (le citta' note). Ritorna (lat, lon) => { x, y }, con una trasformazione affine ai minimi quadrati; null se i punti non bastano. */
  function adattaMappa(punti) {
    const n = punti.length; if (n < 3) return null;
    const mLa = somma(punti.map(p => p.lat)) / n, mLo = somma(punti.map(p => p.lon)) / n;
    const det3 = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const riga = p => [p.lon - mLo, p.lat - mLa, 1], S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const p of punti) { const r = riga(p); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S[i][j] += r[i] * r[j]; }
    const D = det3(S); if (!isFinite(D) || Math.abs(D) < 1e-9) return null;
    const risolvi = k => {
      const B = [0, 0, 0]; for (const p of punti) { const r = riga(p); for (let i = 0; i < 3; i++) B[i] += r[i] * p[k]; }
      return [0, 1, 2].map(c => det3(S.map((rw, i) => rw.map((v, j) => j === c ? B[i] : v))) / D);
    };
    const cx = risolvi("x"), cy = risolvi("y");
    return (lat, lon) => { const a = lon - mLo, b = lat - mLa; return { x: cx[0] * a + cx[1] * b + cx[2], y: cy[0] * a + cy[1] * b + cy[2] }; };
  }
  /* punti: [{ x, y, ... }] nell'ordine che si vuole. Ritorna gruppi [{ x, y, items }]: un punto entra nel primo gruppo il cui centro e' piu' vicino della soglia. */
  function raggruppaPunti(punti, soglia) {
    const g = [];
    for (const p of punti) {
      let t = g.find(x => Math.hypot(x.x - p.x, x.y - p.y) < soglia);
      if (!t) { t = { x: p.x, y: p.y, items: [] }; g.push(t); }
      t.items.push(p); const k = t.items.length; t.x = (t.x * (k - 1) + p.x) / k; t.y = (t.y * (k - 1) + p.y) / k;
    }
    return g;
  }
  /* spostamenti in pixel per n pin nello stesso punto: a cerchio attorno al centro (pin da 22 px, mai sovrapposti; il primo in alto, poi in senso orario) */
  function ventaglio(n) {
    if (!(n > 1)) return [{ dx: 0, dy: 0 }];
    const out = []; let resto = n, anello = 0;
    while (resto > 0) {
      const R = 26.5 + 24 * anello, cap = anello === 0 ? 7 : Math.max(1, Math.floor(Math.PI / Math.asin(Math.min(1, 11.5 / R))));
      const k = Math.min(resto, cap), r = anello === 0 ? Math.max(20, 11.5 / Math.sin(Math.PI / k)) : R;
      for (let i = 0; i < k; i++) { const a = -Math.PI / 2 + 2 * Math.PI * i / k; out.push({ dx: +(r * Math.cos(a)).toFixed(1), dy: +(r * Math.sin(a)).toFixed(1) }); }
      resto -= k; anello++;
    }
    return out;
  }

  const API = { PERSONE, IDS, nome, ErroreValidazione, allocate, inrToEurCents, converti, buildExpense, buildSettlement, computeBalances, minimalTransfers, statistiche, luogoDi, distKm, CITTA, linkMappa, linkMappaWeb, zoomLuogo, zoomPos, aTesta, vociDiPersona, ICONE_KIT, kitIcona, kitSegno, linkHotel, chiaveChiuso,
    fmtEUR, fmtINR, fmtVal, fmtSegno, fmtPerc, fmtTasso, parseImporto, parseTasso, parseIntero, importoInput, parsePerc, percInput, descriviModifica, unisci, unisciLog,
    msToWall, wallToMs, giornoChiave, fmtOra, fmtOraSec, fmtGiorno, fmtGiornoBreve, fmtFuso, giorniTra, csvSpese, csvRimborsi, csvSaldi, csvLog, hashStr, serieGiorni, raggruppaTop, addGiorni, buildMemory, unisciCommenti, commentiDi, MAX_COMMENTO, allegatiDi, luogoDiRicordo, luoghiDiRicordo, luoghiPerPosizione, ricordiPerLuogo, immagineRicordo, haContenutoLuogo, copertinaDi, ordinaConCopertina, raggioLuogo, elementiRicordo, anteprimaRicordo, descriviModificaRicordo, raggruppaPerGiorno, csvRicordi, fmtDurata, MAX_TITOLO, MAX_TESTO, fmtEta, descriviPos, SOGLIA_FIX, adattaMappa, raggruppaPunti, ventaglio, luogoVicino, zonaDi, ZONE, BUDGET_GIORNO, CATEGORIE_FISSE };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Motore = API;
})(typeof window !== "undefined" ? window : globalThis);
