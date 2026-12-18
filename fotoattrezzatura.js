/* fotoattrezzatura.js · l'attrezzatura di Tommaso e i calcoli che ne derivano. Solo logica e dati, nessuna schermata.
   Fotocamera Nikon Z7 II (45,7 MP, pieno formato 35,9 x 23,9 mm, 8256 x 5504 px: passo del pixel circa 4,35 micron). Obiettivi 50 mm f/1.8, 26 mm f/2.8, 70-180 mm f/2.8. Filtro ND variabile 2-2000. Cavalletto.
   I dati della fotocamera sono quelli ufficiali Nikon ricordati a memoria e NON ricontrollati da qui: se uno non torna, si corregge in questo file (campo «verifica»).
   Le regole sono approssimazioni da fotografi, non leggi: dicono da dove partire. */
(function (root) {
"use strict";
const ATTREZZATURA = {
  corpo: { nome: "Nikon Z7 II", mp: 45.7, larghezzaPx: 8256, sensoreMm: 35.9, passoMicron: 4.35, isoBase: 64, verifica: true },
  obiettivi: [
    { id: "50", nome: "50 mm f/1.8", focaleMin: 50, focaleMax: 50, f: 1.8 },
    { id: "26", nome: "26 mm f/2.8", focaleMin: 26, focaleMax: 26, f: 2.8 },
    { id: "70180", nome: "70-180 mm f/2.8", focaleMin: 70, focaleMax: 180, f: 2.8 }
  ],
  nd: { nome: "ND variabile 2-2000", fattoreMin: 2, fattoreMax: 2000 },
  cavalletto: true
};
const MAX_POSA_S = 60;
/* tempo massimo per avere le stelle puntiformi, regola NPF: (35 x f + 30 x passo del pixel) / focale, in secondi; focale reale (pieno formato) */
function posaStelle(focale, f, passoMicron) {
  const p = Number.isFinite(passoMicron) ? passoMicron : ATTREZZATURA.corpo.passoMicron;
  if (!(focale > 0) || !(f > 0) || !(p > 0)) return null;
  return (35 * f + 30 * p) / focale;
}
/* regola del 500 (piu' ottimista, con 45 MP le stelle iniziano a strisciare): 500 / focale */
const posa500 = focale => focale > 0 ? 500 / focale : null;
/* tempo piu' lungo che si puo' tenere a mano con un sensore da 45 MP: 1/(2 x focale) come punto di partenza prudente (con stabilizzazione del corpo si puo' osare di piu') */
const manoLibera = focale => focale > 0 ? 1 / (2 * focale) : null;
/* tempo con il filtro ND: il fattore e' quante volte si allunga il tempo (ND 2 = 1 stop, ND 2000 = circa 11 stop) */
function conND(tempoS, fattore) {
  if (!(tempoS > 0) || !(fattore >= ATTREZZATURA.nd.fattoreMin) || fattore > ATTREZZATURA.nd.fattoreMax) return null;
  return tempoS * fattore;
}
const stopND = fattore => fattore > 0 ? Math.log2(fattore) : null;
/* «8,8 s», «1/60 s», «2 min 05 s» */
function fmtPosa(s) {
  if (!Number.isFinite(s) || s <= 0) return "";
  if (s < 0.3) return "1/" + Math.round(1 / s) + " s";
  if (s < 10) return String(Math.round(s * 10) / 10).replace(".", ",") + " s";
  if (s < 60) return Math.round(s) + " s";
  const m = Math.floor(s / 60), r = Math.round(s - m * 60);
  return m + " min " + String(r).padStart(2, "0") + " s";
}
/* la posa per le stelle di ogni obiettivo fisso o grandangolo: {nome, focale, f, npf, r500} */
function stelleTabella() {
  const c = ATTREZZATURA.corpo;
  return ATTREZZATURA.obiettivi.filter(o => o.focaleMax <= 50).map(o => ({ id: o.id, nome: o.nome, focale: o.focaleMin, f: o.f, npf: Math.min(posaStelle(o.focaleMin, o.f, c.passoMicron), MAX_POSA_S), r500: posa500(o.focaleMin) }));
}
/* Luna di giorno e di sera: «Looney 11»: f/11 e tempo = 1/ISO. Valida con la Luna alta e luminosa (dalla gibbosa alla piena). */
const lunaEsposizione = iso => iso > 0 ? { f: 11, tempoS: 1 / iso } : null;
/* ---------- v112 · «Cosa scatto»: setup + scenario + momento -> punto di partenza per tempo, diaframma e ISO ----------
   Stima della luce dall'altezza del Sole (scelta A di Tommaso): niente nuvole, niente foschia, errore possibile di circa 2 stop. E' un punto di partenza, poi si controlla con l'esposimetro.
   ISO: si parte dal minimo della Z7 II (64) e si sale solo se il tempo diventa troppo lento. Stabilizzatore: Tommaso dichiara circa 5 stop a 50 mm; qui se ne usano 4, uno in meno di margine per i 45 MP. */
/* v132: la Z7 II arriva a ISO 25600 nell'intervallo normale (sopra ci sono i valori «estesi», che qui non si usano). I livelli di disturbo sono una REGOLA PRATICA per un sensore pieno formato da 45 MP, non una misura:
   dipendono dal soggetto, da quanto si recupera in post e da come si guarda la foto. Fino a 1600 si considera pulita. */
const ISO_LISTA = [64, 100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600], ISO_MAX = 25600;
const LIVELLI_RUMORE = [
  { liv: 0, da: 0, nome: "", testo: "" },
  { liv: 1, da: 3200, nome: "Leggermente disturbata", testo: "Grana leggera, visibile solo ingrandendo al 100%. In una foto guardata intera non si nota." },
  { liv: 2, da: 12800, nome: "Disturbata", testo: "Grana ben visibile anche in una foto intera e meno dettaglio nelle ombre. Una riduzione del disturbo in post aiuta." },
  { liv: 3, da: 25600, nome: "Molto disturbata", testo: "Molta grana e colori impastati nelle ombre. Usala solo se non puoi fare altrimenti: con il cavalletto allunga il tempo e abbassa gli ISO." }
];
function rumore(iso) {
  const n = Number(iso); if (!Number.isFinite(n) || n <= 0) return null;
  let r = LIVELLI_RUMORE[0]; for (const l of LIVELLI_RUMORE) if (n >= l.da) r = l; return { liv: r.liv, nome: r.nome, testo: r.testo, iso: n };
}
const STOP_STAB_DICHIARATI = 5, STOP_STAB_USATI = 4;
const manoLiberaStab = focale => focale > 0 ? (1 / (2 * focale)) * Math.pow(2, STOP_STAB_USATI) : null;
const EV_PUNTI = [[-18, 0], [-12, 4], [-8, 7], [-4, 10], [0, 12], [6, 13], [15, 14], [30, 14.7], [50, 15]];   // altezza del Sole (gradi) -> EV a ISO 100
function evDaAltezza(h) {
  if (!Number.isFinite(h)) return null; if (h <= EV_PUNTI[0][0]) return EV_PUNTI[0][1]; const u = EV_PUNTI[EV_PUNTI.length - 1]; if (h >= u[0]) return u[1];
  for (let i = 1; i < EV_PUNTI.length; i++) { const [x1, y1] = EV_PUNTI[i], [x0, y0] = EV_PUNTI[i - 1]; if (h <= x1) return y0 + (y1 - y0) * (h - x0) / (x1 - x0); }
  return null;
}
const tempoDa = (ev, N, iso) => (N > 0 && iso > 0 && Number.isFinite(ev)) ? N * N * 100 / (iso * Math.pow(2, ev)) : null;
const NOMINALI = [1 / 8000, 1 / 6400, 1 / 5000, 1 / 4000, 1 / 3200, 1 / 2500, 1 / 2000, 1 / 1600, 1 / 1250, 1 / 1000, 1 / 800, 1 / 640, 1 / 500, 1 / 400, 1 / 320, 1 / 250, 1 / 200, 1 / 160, 1 / 125, 1 / 100, 1 / 80, 1 / 60, 1 / 50, 1 / 40, 1 / 30, 1 / 25, 1 / 20, 1 / 15, 1 / 13, 1 / 10, 1 / 8, 1 / 6, 1 / 5, 1 / 4, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.3, 1.6, 2, 2.5, 3.2, 4, 5, 6, 8, 10, 13, 15, 20, 25, 30];
function arrotondaTempo(t) { if (!(t > 0)) return null; let best = NOMINALI[0], d = Infinity; for (const n of NOMINALI) { const e = Math.abs(Math.log2(n / t)); if (e < d) { d = e; best = n; } } return best; }
const FSTOP = [1.8, 2.8, 4, 5.6, 8, 11, 16], fTxt = n => "f/" + String(n).replace(".", ",");
/* diaframma preferito N; si sale con gli ISO finche' il tempo non e' abbastanza veloce (tLento); finiti gli ISO si apre il diaframma fino al massimo dell'obiettivo (Nmin); se non basta, ok = false */
function trovaEsposizione(ev, o) {
  const isoMax = o.isoMax || ISO_MAX, N = Math.max(o.N, o.Nmin || 0);
  for (const s of ISO_LISTA) { if (s > isoMax) break; const t = tempoDa(ev, N, s); if (t <= o.tLento) return { N, iso: s, t, ok: true }; }
  const iso = ISO_LISTA.filter(s => s <= isoMax).pop(), nec = Math.sqrt(o.tLento * iso * Math.pow(2, ev) / 100);
  const cand = FSTOP.filter(n => n >= (o.Nmin || 0) - 1e-9 && n <= N + 1e-9 && n <= nec + 1e-9);
  if (cand.length) { const n = cand[cand.length - 1]; return { N: n, iso, t: tempoDa(ev, n, iso), ok: true }; }
  const Nm = o.Nmin || N; return { N: Nm, iso, t: tempoDa(ev, Nm, iso), ok: false };
}
/* v132: gli scenari sono il RISULTATO che vuoi (ritratto, paesaggio, scie di luce…), non il momento della giornata: l'ora blu o la luce dorata non si scelgono, le decide l'orologio, e qui diventano una riga di contesto («Luce dorata: …»).
   Stelle e Luna restano perche' sono il soggetto stesso della foto (e funzionano solo al buio, come dice l'avviso). */
const SCENARI = [["ritratto", "Ritratto"], ["paesaggio", "Paesaggio"], ["architettura", "Architettura"], ["strada", "Persone e strada"], ["lunga", "Lunga esposizione"], ["acqua", "Acqua liscia"], ["stelle", "Stelle"], ["luna", "Luna"]].map(([id, nome]) => ({ id, nome }));
const CONSIGLIATO = { ritratto: "70180", paesaggio: "26", architettura: "26", strada: "50", lunga: "26", acqua: "26", stelle: "26", luna: "70180" };
const focaleRif = (idObi, scen) => idObi === "26" ? 26 : idObi === "50" ? 50 : (scen === "luna" ? 180 : scen === "ritratto" ? 135 : 70);
const NOMI_FASCIA = { giorno: "Sole alto", dorata: "Luce dorata", blu: "Ora blu", crepuscolo: "Crepuscolo", notte: "Notte" };
const fasciaLuceX = alt => alt > 6 ? "giorno" : alt > -4 ? "dorata" : alt > -8 ? "blu" : alt > -18 ? "crepuscolo" : "notte";
/* una riga sulla luce che c'e' ADESSO, per i quattro scenari che cambiano con la luce */
const CONTESTO = {
  ritratto: { giorno: "Sole alto: ombre dure sotto occhi e naso. Cerca ombra aperta o metti il soggetto di spalle al Sole.", dorata: "Luce dorata: colori caldi e morbidi sul viso. Con il Sole alle spalle del soggetto (controluce) espone sul viso.", blu: "Ora blu: luce fredda e morbida, ma poca. Apri il diaframma e chiedi di stare fermi.", crepuscolo: "Quasi buio: serve una luce vicina (lampada, insegna) sul viso.", notte: "Buio: serve una luce vicina sul viso, o aspetta di trovarne una." },
  paesaggio: { giorno: "Sole alto: cielo duro e poche ombre. Un filtro polarizzatore, se ce l'hai, scurisce il cielo.", dorata: "Luce dorata: la migliore per il paesaggio. Espone sui chiari per non bruciare il cielo.", blu: "Ora blu: cielo con colore e luci accese. Cavalletto e ISO bassi.", crepuscolo: "Cielo ormai scuro: restano solo le luci della città.", notte: "Buio: meglio le stelle o le scie di luce." },
  architettura: { giorno: "Sole alto: facciate piatte, ma dettagli nitidi. Cerca le ombre degli archi e dei portici.", dorata: "Luce dorata: la pietra si scalda e le facciate prendono rilievo.", blu: "Ora blu: edifici illuminati contro un cielo blu. Il momento migliore, con il cavalletto.", crepuscolo: "Edifici illuminati su cielo scuro: cavalletto e tempi lunghi.", notte: "Edifici illuminati su cielo nero: cavalletto e ISO bassi." },
  strada: { giorno: "Sole alto: contrasto forte. Cerca il lato in ombra e aspetta che il soggetto entri nella luce.", dorata: "Luce dorata: colori caldi e ombre lunghe, ideale per le persone.", blu: "Ora blu: poca luce, ma bella. Apri il diaframma o alza gli ISO.", crepuscolo: "Poca luce: cerca le fonti vicine (bancarelle, lampade).", notte: "Buio: solo dove ci sono luci. Alza gli ISO, ma guarda il disturbo." }
};
/* v132: esposizione «meglio»: prima ISO fino a 1600 (puliti) al diaframma preferito; poi si APRE il diaframma (se lo scenario lo permette) restando a ISO puliti; solo dopo si sale con gli ISO, e il risultato dice quanto disturbo c'e' */
function esponiMeglio(ev, o) {
  const Nmin = o.Nmin || 0, N0 = Math.max(o.N, Nmin), comodo = ISO_LISTA.filter(s => s <= (o.isoComodo || 1600)), apri = o.apri !== false;
  for (const s of comodo) { const t = tempoDa(ev, N0, s); if (t <= o.tLento) return { N: N0, iso: s, t, ok: true, aperto: false }; }
  if (apri) for (const n of FSTOP.filter(n => n >= Nmin - 1e-9 && n < N0 - 1e-9).sort((a, b) => b - a)) for (const s of comodo) { const t = tempoDa(ev, n, s); if (t <= o.tLento) return { N: n, iso: s, t, ok: true, aperto: true }; }
  const Nf = apri && Nmin > 0 ? Math.min(N0, Nmin) : N0;
  for (const s of ISO_LISTA.filter(s => s > (o.isoComodo || 1600))) { const t = tempoDa(ev, Nf, s); if (t <= o.tLento) return { N: Nf, iso: s, t, ok: true, aperto: Nf < N0 }; }
  return { N: Nf, iso: ISO_MAX, t: tempoDa(ev, Nf, ISO_MAX), ok: false, aperto: Nf < N0 };
}
const LUNA_BASSA = 10;   // sotto questa altezza (gradi) la Luna e' «appena sorta»: lo stesso 10 della regola che abbassa l'esposizione di uno stop
const NOTA_ESPOSIZIONE = "Stima dalla posizione del Sole, senza nuvole né foschia: può sbagliare di circa 2 stop. Controlla con l'esposimetro.";
const TELEFONO = {
  stelle: ["Appoggia il telefono su un muretto o un treppiede e usa la modalità notte o astro, se c'è.", "Cielo sereno e lontano dalle luci."],
  ritratto: ["Tocca il viso per metterlo a fuoco e abbassa un po' la luminosità se il cielo brucia.", "Se c'è la modalità Ritratto, sfoca lo sfondo.", "Chiedi sempre prima di fotografare le persone."],
  paesaggio: ["Tieni il telefono dritto e usa la griglia: l'orizzonte resta in piano.", "Tocca il cielo e abbassa un po' l'esposizione per non bruciarlo."],
  lunga: ["Telefono fermo su un appoggio e modalità notte, se c'è. Di giorno cancella chi passa.", "Di notte meglio una strada con traffico, da un punto alto."],
  architettura: ["Telefono dritto, senza inclinarlo: le linee verticali restano dritte.", "Usa la griglia dello schermo, se la attivi."],
  strada: ["Tocca il soggetto per mettere a fuoco e scatta subito: le persone si muovono.", "Chiedi sempre prima di fotografare le persone."],
  acqua: ["Se il telefono ha un effetto «lunga esposizione» (di solito sulle foto in movimento), tienilo fermo su un appoggio."],
  luna: ["Con lo zoom la Luna viene sovraesposta: tocca la Luna e abbassa la luminosità.", "Meglio con un po' di paesaggio intorno."]
};
/* v117: dove cambia da telefono a telefono, per Android generico (Davide) parole che esistono su tutte le marche: «Notte», «Pro», «Lunga esposizione», dette con «se c'e'». Le altre righe valgono per tutti. */
const TELEFONO_ANDROID = {
  stelle: ["Appoggia il telefono su un muretto o un treppiede e usa la modalità Notte (o Astrofotografia), se c'è.", "Cielo sereno e lontano dalle luci."],
  ritratto: ["Tocca il viso per metterlo a fuoco; la modalità Ritratto, se c'è, sfoca lo sfondo.", "Se il cielo brucia, abbassa un po' l'esposizione.", "Chiedi sempre prima di fotografare le persone."],
  paesaggio: ["Tieni il telefono dritto e attiva la griglia: l'orizzonte resta in piano.", "Tocca il cielo e abbassa un po' l'esposizione per non bruciarlo."],
  lunga: ["Telefono fermo su un appoggio; modalità Notte, Pro o «Lunga esposizione», se c'è.", "Di giorno cancella chi passa; di notte meglio una strada con traffico."],
  acqua: ["Se la fotocamera ha «Lunga esposizione» o la modalità Pro, usala tenendo il telefono fermo su un appoggio."]
};
/* v118: iPhone di Giuditta (modello non noto): parole dell'iPhone (luna gialla, sole che si trascina, Lunga esposizione in Foto) e, dove dipende dal modello, «se ce l'ha» / «dall'iPhone 11». Niente numeri di posa. */
const TELEFONO_IPHONE = {
  stelle: ["Appoggia l'iPhone su un muretto o un treppiede. Se ha la Modalità Notte (dall'iPhone 11) vedi i secondi accanto alla luna gialla in alto: con l'iPhone fermo possono salire.", "Cielo sereno e lontano dalle luci."],
  ritratto: ["Tocca il viso per metterlo a fuoco; se c'è la modalità Ritratto, sfoca lo sfondo.", "Trascina il sole verso il basso se il cielo brucia.", "Chiedi sempre prima di fotografare le persone."],
  paesaggio: ["iPhone dritto: attiva la griglia (Impostazioni, Fotocamera, Griglia) e tieni l'orizzonte in piano.", "Tocca il cielo e trascina il sole verso il basso per non bruciarlo."],
  lunga: ["Con l'iPhone fermo su un appoggio scatta una Live Photo (icona dei cerchi); poi in Foto scorri la foto verso l'alto e scegli «Lunga esposizione».", "Di notte le auto lasciano scie; di giorno spariscono le persone che camminano."],
  architettura: ["iPhone dritto, senza inclinarlo: le linee verticali restano dritte.", "Attiva la griglia: Impostazioni, Fotocamera, Griglia."],
  strada: ["Tocca il soggetto per mettere a fuoco e scatta subito: le persone si muovono. Puoi scattare anche col tasto volume su.", "Chiedi sempre prima di fotografare le persone."],
  acqua: ["Con l'iPhone fermo su un appoggio scatta una Live Photo (icona dei cerchi); poi in Foto scorri la foto verso l'alto e scegli «Lunga esposizione».", "Funziona se l'acqua si muove."],
  luna: ["Tocca la Luna e trascina il sole verso il basso finché si vedono i crateri.", "Meglio con un po' di paesaggio intorno: da sola resta un puntino."]
};
/* v122: tempi voluti con il filtro ND (secondi) e valore del filtro scritto con 2 cifre significative (×510, non ×512: sul filtro non c'e' una precisione maggiore) */
const TEMPI_ND = [1, 2, 4, 8, 15, 30], TEMPO_ND_BASE = 2;
const fattoreTxt = f => "×" + Number(Number(f).toPrecision(2));
/* ---------- v133 · filtro ND a valore scelto + «Le tue pose» ----------
   Il filtro e' variabile (x2-x2000): si sceglie il valore che e' montato (1-11 stop) e l'app ricalcola diaframma, tempo e ISO con quella luce in meno.
   Vale per i soggetti in cui il filtro ha senso (ritratto, paesaggio, architettura, strada, acqua); per stelle, Luna e scie di notte non si usa. */
const ND_VALORI = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1000, 2000], ND_SCENARI = ["ritratto", "paesaggio", "architettura", "strada", "acqua", "lunga"];
/* v136: la lunga esposizione si fa anche di giorno (per cancellare le persone da un monumento): li il filtro ND serve; di notte (Sole sotto i 4°) no */
const ndPossibile = (scen, sole) => ND_SCENARI.includes(scen) && (scen !== "lunga" || (sole && Number.isFinite(sole.alt) && sole.alt > -4));
const TEMPO_LUNGA_BASE = 8;
const ndValido = f => ND_VALORI.includes(Number(f)) ? Number(f) : null;
function ndVicino(x) { let best = ND_VALORI[0], d = Infinity; for (const v of ND_VALORI) { const e = Math.abs(Math.log2(v / x)); if (e < d) { d = e; best = v; } } return best; }
/* valore di partenza quando accendi il filtro: per l'acqua quello che da' circa 2 s con questa luce; per gli altri x8 (3 stop) */
function ndDefault(scen, sole) {
  if ((scen === "acqua" || scen === "lunga") && sole && Number.isFinite(sole.alt)) { const base = tempoDa(evDaAltezza(sole.alt), scen === "lunga" ? 11 : 8, ISO_LISTA[0]); if (base > 0) return ndVicino(Math.min(ATTREZZATURA.nd.fattoreMax, Math.max(ATTREZZATURA.nd.fattoreMin, (scen === "lunga" ? TEMPO_LUNGA_BASE : 2) / base))); }
  return 8;
}
const POSE_PER_FASCIA = { giorno: ["strada", "paesaggio", "architettura", "ritratto", "acqua", "lunga"], dorata: ["ritratto", "paesaggio", "strada", "architettura", "acqua", "lunga"], blu: ["paesaggio", "architettura", "lunga", "strada", "ritratto"], crepuscolo: ["architettura", "lunga", "paesaggio", "strada", "ritratto"], notte: ["stelle", "luna", "lunga", "paesaggio", "architettura", "strada"] };
const POSE_CAV = { ritratto: false, paesaggio: true, architettura: true, strada: false, lunga: true, acqua: true, stelle: true, luna: true };
/* 5-6 impostazioni possibili per la luce di questo momento (ognuna col suo modo naturale di scattare: cavalletto per paesaggio, scie e acqua; a mano per ritratto e strada). Salta quelle che non si possono fare adesso (stelle di giorno, Luna sotto l'orizzonte). */
function pose(ctx) {
  ctx = ctx || {}; const sole = ctx.sole || {}, luna = ctx.luna || {}; if (!Number.isFinite(sole.alt)) return null;
  const fascia = fasciaLuceX(sole.alt), out = [];
  for (const s of POSE_PER_FASCIA[fascia]) {
    const lungaDi = s === "lunga" && ndPossibile(s, sole), conND = s === "acqua" || lungaDi || (ND_SCENARI.includes(s) && s !== "lunga" && !!ctx.nd), f = conND ? (s === "acqua" || s === "lunga" ? ndDefault(s, sole) : (ndValido(ctx.ndFattore) || ndDefault(s, sole))) : undefined;
    const r = consiglio(s, { setup: "z7", sole, luna, cavalletto: POSE_CAV[s], nd: conND, ndFattore: f }); if (!r || r.adatto === false || !r.valori) continue;
    out.push({ scen: s, nome: SCENARI.find(q => q.id === s).nome, valori: r.valori, rumore: r.rumore || null, nd: r.nd || null, avvisi: r.avvisi, obiettivo: CONSIGLIATO[s], focale: focaleRif(CONSIGLIATO[s], s), cavalletto: POSE_CAV[s] });
    if (out.length >= 6) break;
  }
  return { fascia, nome: NOMI_FASCIA[fascia], pose: out };
}
/* ---------- v127 · profondità di campo e iperfocale (solo Z7 II) ----------
   H = f²/(N·c) + f;  vicino = s(H−f)/(H+s−2f);  lontano = s(H−f)/(H−s) (infinito se s ≥ H).  f = focale, N = diaframma, c = cerchio di confusione, s = distanza messa a fuoco (tutto in mm).
   c normale = 0,025 mm (foto guardate intere o stampate, la convenzione più usata sul pieno formato); «al 100%» = 2 pixel del sensore (0,0087 mm): più severo, per chi ingrandisce a pixel. */
const DIST_LISTA = [0.5, 1, 2, 3, 5, 10, 20], COC_NORMALE = 0.025, FOCALI_ZOOM = [70, 100, 135, 180];
const cocPixel = () => 2 * ATTREZZATURA.corpo.passoMicron / 1000;
const DIST_SCENARIO = { ritratto: 3, paesaggio: 10, architettura: 10, strada: 3, lunga: 20, acqua: 10 }, SCENARI_FUOCO = Object.keys(DIST_SCENARIO);
const numeroF = t => { const n = parseFloat(String(t == null ? "" : t).replace("f/", "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : null; };
const iperfocale = (f, N, c) => (f > 0 && N > 0 && c > 0) ? f * f / (N * c) + f : null;
function profondita(f, N, s, c) {
  const H = iperfocale(f, N, c); if (H === null || !(s > f)) return null;
  const vicino = s * (H - f) / (H + s - 2 * f), lontano = s >= H ? Infinity : s * (H - f) / (H - s);
  return { H, vicino, lontano, dof: lontano - vicino };
}
function fmtDist(mm, cm) {
  if (mm === Infinity) return "all'infinito"; if (!(mm > 0)) return ""; if (cm && mm < 10000) return Math.round(mm / 10) + " cm";   // cm = true: zona nitida stretta, i metri a un decimale non bastano
  const m = mm / 1000; if (m < 1 && Math.round(mm / 10) < 100) return Math.round(mm / 10) + " cm"; if (m < 1) return "1 m";
  if (m < 10) return String(Math.round(m * 10) / 10).replace(".", ",") + " m";
  if (m < 1000) return Math.round(m) + " m";
  return String(Math.round(m / 100) / 10).replace(".", ",") + " km";
}
/* tutto cio' che serve alla scheda: null se lo scenario non c'entra (stelle e Luna sono all'infinito) o se i dati non sono validi */
function fuoco(scen, idObi, diaframmaTxt, distM, nit, focaleScelta) {
  if (!SCENARI_FUOCO.includes(scen)) return null;
  const lens = ATTREZZATURA.obiettivi.find(o => o.id === idObi) || ATTREZZATURA.obiettivi.find(o => o.id === CONSIGLIATO[scen]), zoom = lens.focaleMin !== lens.focaleMax, foc = zoom && FOCALI_ZOOM.includes(Number(focaleScelta)) ? Number(focaleScelta) : focaleRif(lens.id, scen), N = numeroF(diaframmaTxt); if (!N) return null;
  const d = DIST_LISTA.includes(Number(distM)) ? Number(distM) : DIST_SCENARIO[scen], modo = nit === "pix" ? "pix" : "norm", c = modo === "pix" ? cocPixel() : COC_NORMALE, p = profondita(foc, N, d * 1000, c); if (!p) return null;
  const nFmt = "f/" + String(N).replace(".", ",");
  const testa = lens.nome.replace(/ f\/.*$/, "") + (zoom ? " a " + foc + " mm" : "") + " · " + nFmt;
  const cm = p.lontano !== Infinity && p.dof < 300;   // zona nitida sotto i 30 cm: centimetri («197 cm a 203 cm»), non «2 m a 2 m»; sopra, i metri con un decimale bastano («2,7 m a 3,4 m»)
  const mm = p.lontano !== Infinity && p.dof < 30;   // sotto i 3 cm: millimetri
  const riga = mm ? "A " + fmtDist(d * 1000) + ": la zona nitida è di soli " + Math.max(1, Math.round(p.dof)) + " mm." : "A " + fmtDist(d * 1000) + ": nitido da " + fmtDist(p.vicino, cm) + (p.lontano === Infinity ? " all'infinito" : " a " + fmtDist(p.lontano, cm)) + (p.lontano === Infinity ? "" : " (zona nitida " + fmtDist(p.dof, true) + ")") + ".";
  const iper = "Iperfocale: metti a fuoco a " + fmtDist(p.H) + " e tutto è nitido da " + fmtDist(p.H / 2) + " all'infinito.";
  const nota = modo === "pix" ? "Al 100%: cerchio di " + String(Math.round(c * 1000) / 1000).replace(".", ",") + " mm (2 pixel). Più severo: la zona nitida è molto più corta." : "Nitidezza normale: foto guardate intere o stampate (cerchio di 0,025 mm).";
  const diffr = N > 11 ? "Oltre f/11 con 45 megapixel la diffrazione toglie nitidezza: se puoi, apri un poco." : "";
  return { testa, riga, iper, nota, diffr, dist: d, modo, N, focale: foc, H: p.H, vicino: p.vicino, lontano: p.lontano, dof: p.dof, c, zoom };
}
/* ---------- v136 · parametri manuali: diaframma, tempo e ISO a passi di 1/3 di stop (come sulla Z7 II) + esposimetro ----------
   Regola dei segni: «+» = PIU' LUCE su tutti e tre (diaframma piu' aperto, tempo piu' lungo, ISO piu' alti), cosi' l'ago dell'esposimetro va sempre a destra.
   L'esposimetro confronta i valori con la luce stimata dal Sole (o, di notte, con i valori consigliati): sovra = positivo, come sulla fotocamera. */
const F3 = [1.8, 2, 2.2, 2.5, 2.8, 3.2, 3.5, 4, 4.5, 5, 5.6, 6.3, 7.1, 8, 9, 10, 11, 13, 14, 16, 18, 20, 22];
const ISO3 = [64, 80, 100, 125, 160, 200, 250, 320, 400, 500, 640, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000, 5000, 6400, 8000, 10000, 12800, 16000, 20000, 25600];
const T3 = NOMINALI;
const listaF = fMin => F3.filter(n => n >= (fMin || 0) - 1e-9);
const listaPar = (par, fMin) => par === "f" ? listaF(fMin) : par === "t" ? T3 : ISO3;
const vicinoLista = (lista, x) => { let best = 0, d = Infinity; lista.forEach((v, i) => { const e = Math.abs(Math.log2(v / x)); if (e < d) { d = e; best = i; } }); return best; };
function leggiTempo(s) {
  const m = String(s == null ? "" : s).replace(",", ".").trim(); let r;
  if ((r = m.match(/^1\/(\d+(?:\.\d+)?)\s*s$/))) return 1 / Number(r[1]);
  if ((r = m.match(/^(\d+)\s*min\s*(\d+)\s*s$/))) return Number(r[1]) * 60 + Number(r[2]);
  if ((r = m.match(/^(\d+(?:\.\d+)?)\s*s$/))) return Number(r[1]);
  return null;
}
const evValori = (N, t, iso) => Math.log2(N * N * 100 / (iso * t));
const snapMan = (N, t, iso, fMin) => { const lf = listaF(fMin); return { f: lf[vicinoLista(lf, N)], t: T3[vicinoLista(T3, Math.min(Math.max(t, T3[0]), 30))], iso: ISO3[vicinoLista(ISO3, iso)] }; };
function normMan(man, fMin) {
  if (!man || typeof man !== "object") return null; const N = Number(man.f), t = Number(man.t), iso = Number(man.iso);
  return N > 0 && t > 0 && iso > 0 ? snapMan(N, t, iso, fMin) : null;
}
/* un passo di 1/3 di stop: dir +1 = piu' luce, -1 = meno luce; ritorna il nuovo valore (o lo stesso se sei al limite) */
function passoMan(par, val, dir, fMin) {
  const L = listaPar(par, fMin), i = vicinoLista(L, val), p = par === "f" ? -dir : dir, k = Math.min(L.length - 1, Math.max(0, i + (p > 0 ? 1 : -1)));
  return L[k];
}
/* limiti: «piu' luce» non si puo' (tutto aperto, 30 s, ISO massimo) / «meno luce» non si puo' (f/22, 1/8000, ISO 64) */
function limitiMan(par, val, fMin) {
  const L = listaPar(par, fMin), i = vicinoLista(L, val), ultimo = L.length - 1;
  return par === "f" ? { piu: i === 0, meno: i === ultimo } : { piu: i === ultimo, meno: i === 0 };
}
/* quanto valore va dato a UN parametro per riportare a zero l'esposimetro, tenendo fermi gli altri due (null = non si puo') */
function compensaMan(man, evRif, fMin) {
  if (!man || !Number.isFinite(evRif)) return null; const out = {}, dev = (N, t, iso) => evRif - evValori(N, t, iso), k = Math.pow(2, evRif);
  const prova = (par, ideale) => {
    if (!(ideale > 0)) return null; const L = listaPar(par, fMin), i = vicinoLista(L, ideale), v = L[i], m = Object.assign({}, man, { [par]: v });
    if (v === man[par] || Math.abs(dev(m.f, m.t, m.iso)) > 0.4) return null; return v;
  };
  out.t = prova("t", man.f * man.f * 100 / (man.iso * k)); out.iso = prova("iso", man.f * man.f * 100 / (man.t * k)); out.f = prova("f", Math.sqrt(man.t * man.iso * k / 100));
  return out;
}
const fmtStop = d => { const n = Math.round(Math.abs(d) * 3) / 3; return String(Math.round(n * 10) / 10).replace(".", ",") + " stop"; };
const CALC_RIGHE = /^(Ho aperto il diaframma|Senza il filtro il tempo|Per circa|Sei vicino al massimo|Non serve il filtro|Senza filtro il tempo|Il tempo è già|Stelle puntiformi fino a)/;
const CALC_AVVISI = /^(Troppo buio per|Con questa luce il filtro|Con ×|Senza filtro ND il tempo|Troppo luminoso per|Il tempo supera i 30|Col cavalletto potresti)/;
const gradiSole = alt => alt >= 0 ? Math.round(alt) + "° sopra l'orizzonte" : Math.round(-alt) + "° sotto l'orizzonte";
function consiglio(scen, ctx) {
  ctx = ctx || {}; const sc = SCENARI.find(s => s.id === scen); if (!sc) return null;
  const sole = ctx.sole || {}, luna = ctx.luna || {}; if (!Number.isFinite(sole.alt)) return null;
  const out = { scenario: scen, titolo: sc.nome, adatto: true, valori: null, montare: [], righe: [], avvisi: [] }, alt = sole.alt, ev = evDaAltezza(alt);
  const ndF = ctx.nd && ndPossibile(scen, sole) ? (ndValido(ctx.ndFattore) || (scen !== "acqua" && scen !== "lunga" ? 8 : null)) : null, evEff = ndF ? ev - Math.log2(ndF) : ev;   // v133: con il filtro montato entra meno luce
  // il momento e' adatto a questo scenario?
  let senzaValori = false;
  if (scen === "stelle" && alt > -18) { out.adatto = false; senzaValori = true; out.avvisi.push("Non è abbastanza buio: il Sole è a " + gradiSole(alt) + ", per le stelle serve il buio vero (18° sotto)."); }
  if (scen === "luna" && !luna.sopra) { out.adatto = false; senzaValori = true; out.avvisi.push("La Luna è sotto l'orizzonte."); }
  if (scen === "stelle" && luna.sopra && luna.illum > 0.5) out.avvisi.push("La Luna alta schiarisce il cielo: si vedono meno stelle.");
  if (ctx.setup !== "z7") { const speciale = ctx.telefono === "android" ? TELEFONO_ANDROID : ctx.telefono === "iphone" ? TELEFONO_IPHONE : null; out.righe = ((speciale && speciale[scen]) || TELEFONO[scen] || []).slice(); return out; }
  const idObi = ATTREZZATURA.obiettivi.some(o => o.id === ctx.obiettivo) ? ctx.obiettivo : CONSIGLIATO[scen], lens = ATTREZZATURA.obiettivi.find(o => o.id === idObi), cav = !!ctx.cavalletto, foc = focaleRif(idObi, scen), tMano = manoLiberaStab(foc);
  out.montare.push(lens.nome); if (scen !== "ritratto" && idObi !== CONSIGLIATO[scen]) out.avvisi.push("Per questo scenario sarebbe meglio il " + ATTREZZATURA.obiettivi.find(o => o.id === CONSIGLIATO[scen]).nome + ".");
  let ultimo = null; const dai = (N, tLento, apri) => { ultimo = { N, tLento, apri }; return esponiMeglio(evEff, { N, tLento, Nmin: lens.f, apri }); };
  const fascia = fasciaLuceX(alt); if (CONTESTO[scen]) out.contesto = { fascia, nome: NOMI_FASCIA[fascia], testo: CONTESTO[scen][fascia] };   // v132: la luce di adesso, come contesto (non si sceglie)
  const metti = r => {
    out.valori = { f: fTxt(r.N), t: fmtPosa(arrotondaTempo(r.t)), iso: "ISO " + r.iso };
    if (!r.ok) out.avvisi.push("Troppo buio per questo scatto, anche con ISO " + ISO_MAX + " e il diaframma tutto aperto." + (cav ? "" : " Con il cavalletto puoi allungare il tempo e abbassare gli ISO."));
    else if (r.aperto) out.righe.push("Ho aperto il diaframma a " + fTxt(r.N) + " per tenere gli ISO bassi: la zona nitida si riduce.");
    if (ndF && ultimo) {   // v133: filtro a valore scelto: dice cosa cambia e avvisa se con questa luce e' troppo scuro
      const r0 = esponiMeglio(ev, { N: ultimo.N, tLento: ultimo.tLento, Nmin: lens.f, apri: ultimo.apri });
      out.nd = { modo: "fisso", fattore: ndF, testo: "×" + ndF, stop: Math.round(Math.log2(ndF) * 10) / 10, min: ATTREZZATURA.nd.fattoreMin, max: ATTREZZATURA.nd.fattoreMax }; out.montare.push("ND");
      if (r0.N === r.N && r0.iso === r.iso) out.righe.push("Senza il filtro il tempo sarebbe " + fmtPosa(arrotondaTempo(r0.t)) + ": con ×" + ndF + " diventa " + fmtPosa(arrotondaTempo(r.t)) + ".");
      if (r.iso > 1600 && r0.iso <= 1600) out.avvisi.push("Con questa luce il filtro ND ×" + ndF + " è troppo scuro: servono ISO " + r.iso + ". Togli il filtro o scegli un valore più basso.");
    }
  };
  if (scen === "stelle") {
    const t = Math.min(posaStelle(foc, lens.f, ATTREZZATURA.corpo.passoMicron), MAX_POSA_S), iso = luna.sopra && luna.illum > 0.5 ? 1600 : 3200;
    if (!senzaValori) out.valori = { f: fTxt(lens.f), t: fmtPosa(t), iso: "ISO " + iso };
    if (cav) out.montare.push("cavalletto"); out.righe.push("Stelle puntiformi fino a " + fmtPosa(t) + " con questo obiettivo.", "Messa a fuoco manuale su una stella o su una luce lontana.");
    if (!cav) out.avvisi.push("Senza cavalletto non reggi " + fmtPosa(t) + ": appoggia la fotocamera su un muretto.");
  } else if (scen === "ritratto") {
    metti(dai(2.8, foc >= 100 ? 1 / 250 : 1 / 125, true));
    out.righe.push("Metti a fuoco sull'occhio più vicino all'obiettivo.", foc >= 100 ? "A 135 mm il viso è naturale e lo sfondo molto sfocato; il 50 mm serve per il mezzo busto in spazi stretti." : "Il 50 mm è per mezzo busto e ambienti stretti; il 70-180 a 135 mm sfoca di più lo sfondo.", "Chiedi sempre prima di fotografare le persone.");
  } else if (scen === "paesaggio") {
    metti(dai(cav ? 8 : 5.6, cav ? 4 : tMano, !cav)); if (cav) out.montare.push("cavalletto");
    out.righe.push("Metti a fuoco a circa un terzo della scena, o all'iperfocale (vedi «Messa a fuoco»).", "Fotocamera in piano: l'orizzonte resta dritto.");
  } else if (scen === "architettura") {
    metti(dai(cav ? 8 : 5.6, cav ? 2 : tMano, !cav)); if (cav) out.montare.push("cavalletto");
    out.righe.push("Fotocamera in piano: le linee verticali restano dritte.", "f/8 è il punto più nitido; oltre f/11 con 45 MP perde nitidezza.");
  } else if (scen === "strada") {
    metti(dai(4, 1 / 250, true)); out.righe.push("Almeno 1/250 s per soggetti in movimento.", "Chiedi sempre prima di fotografare le persone.");
  } else if (scen === "acqua" || (scen === "lunga" && alt > -4)) {
    /* v122: il filtro e' VARIABILE (ND 2-2000: da 1 a circa 11 stop): l'app dice a che valore girarlo per il tempo voluto (1, 2, 4, 8, 15 o 30 s), non «ND 2000» fisso.
       v136: la «lunga esposizione» di giorno e' lo stesso conto (filtro ND per allungare il tempo) ma per far sparire le persone da un monumento: f/11 e 8 s di partenza */
    const LG = scen === "lunga", IDEALE = LG ? TEMPO_LUNGA_BASE : TEMPO_ND_BASE, CORTO = LG ? 2 : 0.5;
    const NON_SI = LG ? "le persone non spariscono." : "l'acqua non si liscia.", SI = LG ? ["Chi passa senza fermarsi sparisce dalla foto; chi resta fermo durante la posa resta, ma trasparente.", "Più c'è gente, più serve un tempo lungo: 15-30 s con una folla continua."] : ["L'acqua diventa liscia e le persone che passano spariscono."];
    if (cav) out.montare.push("cavalletto"); const N0 = Math.max(LG ? 11 : 8, lens.f), base = tempoDa(ev, N0, ISO_LISTA[0]), ND = ATTREZZATURA.nd, TARGET = TEMPI_ND.includes(ctx.ndTempo) ? ctx.ndTempo : IDEALE; out.ndTempoVoluto = TARGET;
    const senza = fmtPosa(arrotondaTempo(base)), valoriSenza = () => { out.valori = { f: fTxt(N0), t: senza, iso: "ISO " + ISO_LISTA[0] }; };
    if (ndF) {   // v133: valore del filtro scelto: il tempo e' il risultato (non il contrario)
      const t = base * ndF, serve = IDEALE / base, serveTxt = serve >= ND.fattoreMin && serve <= ND.fattoreMax ? "×" + ndVicino(serve) : null;
      out.valori = { f: fTxt(N0), t: t <= 30 ? fmtPosa(arrotondaTempo(t)) : fmtPosa(Math.round(t)), iso: "ISO " + ISO_LISTA[0] };
      out.nd = { modo: "fisso", fattore: ndF, testo: "×" + ndF, stop: Math.round(Math.log2(ndF) * 10) / 10, min: ND.fattoreMin, max: ND.fattoreMax }; out.montare.push("ND");
      if (t < CORTO) out.avvisi.push("Con ×" + ndF + " il tempo è " + out.valori.t + ": " + NON_SI + (serveTxt ? " Per circa " + IDEALE + " s gira a " + serveTxt + "." : " Con questa luce non basta nemmeno ×" + ND.fattoreMax + "."));
      else { SI.forEach(r => out.righe.push(r)); if (serveTxt && Math.abs(Math.log2(t / IDEALE)) > 1) out.righe.push("Per circa " + IDEALE + " s servirebbe " + serveTxt + "."); }
      if (t > 30) out.avvisi.push("Il tempo supera i 30 s: serve la posa B (Bulb). Scegli un valore più basso.");
      if (idObi === "26" && ndF >= 300) out.righe.push("Con il 26 mm e il filtro molto chiuso può comparire una banda scura a X: se la vedi, riapri un poco il filtro e accetta un tempo più corto.");
    }
    else if (!ctx.nd) { valoriSenza(); if (base < (LG ? CORTO : 1)) out.avvisi.push("Senza filtro ND il tempo è " + senza + ": " + (LG ? "nessuna persona sparisce. Accendi il filtro ND." : NON_SI)); else out.righe.push("Il tempo è già " + senza + ": " + (LG ? "chi passa sparisce anche senza filtro." : "l'acqua si liscia anche senza filtro.")); }
    else {
      let N = N0, f = TARGET / base;
      if (f <= 1) { valoriSenza(); out.righe.push("Non serve il filtro: senza è già " + senza + ", più dei " + fmtPosa(TARGET) + " voluti."); }
      else if (f < ND.fattoreMin) { valoriSenza(); out.righe.push("Senza filtro il tempo è già " + senza + ". Il tuo filtro parte da ×" + ND.fattoreMin + " e lo porta a " + fmtPosa(arrotondaTempo(base * ND.fattoreMin)) + "."); }
      else {
        if (f > ND.fattoreMax) { N = 16; f = TARGET / tempoDa(ev, 16, ISO_LISTA[0]); }
        let tFin = TARGET, esito = "ok";
        if (f > ND.fattoreMax) { f = ND.fattoreMax; tFin = tempoDa(ev, 16, ISO_LISTA[0]) * ND.fattoreMax; esito = "troppo-luminoso"; out.avvisi.push("Troppo luminoso per " + fmtPosa(TARGET) + ": con f/16 e il filtro al massimo (×" + ND.fattoreMax + ") il tempo è " + fmtPosa(arrotondaTempo(tFin)) + ". Aspetta una luce più bassa o scegli un tempo più corto."); }
        else if (f >= ND.fattoreMax * 0.8) { esito = "al-limite"; out.righe.push("Sei vicino al massimo del filtro (×" + ND.fattoreMax + "): se la luce aumenta non arrivi più al tempo voluto."); }
        out.valori = { f: fTxt(N), t: fmtPosa(arrotondaTempo(tFin)), iso: "ISO " + ISO_LISTA[0] };
        out.nd = { fattore: Math.round(f), testo: fattoreTxt(f), stop: Math.round(stopND(f) * 10) / 10, min: ND.fattoreMin, max: ND.fattoreMax, tempoVoluto: TARGET, esito }; out.montare.push("ND");
        SI.forEach(r => out.righe.push(r));
        if (idObi === "26" && f >= 300) out.righe.push("Con il 26 mm e il filtro molto chiuso può comparire una banda scura a X: se la vedi, riapri un poco il filtro e accetta un tempo più corto.");
      }
    }
    if (!cav) out.avvisi.push("Serve il cavalletto: con questi tempi a mano la foto viene mossa.");
  } else if (scen === "lunga") {
    /* di notte: luci accese e cielo scuro (Sole almeno 4° sotto l'orizzonte): scie di fari e luci stradali, senza filtro */
    const t = alt > -8 ? 8 : 15; out.valori = { f: "f/11", t: fmtPosa(t), iso: "ISO 64" };
    if (cav) out.montare.push("cavalletto"); else out.avvisi.push("Senza cavalletto la lunga esposizione non si fa: appoggia la fotocamera su un muretto stabile.");
    out.righe.push("Autoscatto o telecomando: non toccare la fotocamera durante la posa.", "Più il tempo è lungo, più scie: con il traffico 10-30 s. Se le luci bruciano, chiudi a f/16.", "Valori di partenza per fari e luci stradali: si aggiustano guardando lo schermo.");
  } else if (scen === "luna") {
    if (!senzaValori) {
      let i = luna.illum >= 0.85 ? 2 : luna.illum >= 0.4 ? 1 : 0; const sale = [5.6, 8, 11]; if (luna.alt < 10 && i > 0) i -= 1;
      const N = sale[i], iso = ISO_LISTA[0], t = (1 / iso) * Math.pow(N / 11, 2); out.valori = { f: fTxt(N), t: fmtPosa(arrotondaTempo(t)), iso: "ISO " + iso };
    }
    out.righe.push("Regola «Looney 11»: f/11 e tempo = 1/ISO, corretta per la fase.", "Misura sulla Luna: l'esposizione automatica la sovraespone."); if (idObi === "26") out.avvisi.push("Con il 26 mm la Luna è un puntino: meglio il 70-180 a 180 mm.");
    if (luna.sopra && Number.isFinite(luna.alt) && luna.alt < LUNA_BASSA) out.avvisi.push("La Luna è appena sopra l'orizzonte (" + Math.max(0, Math.round(luna.alt)) + "°): bassa e rossastra, con aria e foschia davanti. Aspetta che salga per una luce più pulita.");
  }
  if (!cav && (scen === "paesaggio" || scen === "architettura") && out.valori && ev < 8) out.avvisi.push("Col cavalletto potresti scendere con gli ISO.");
  if (out.valori && ctx.setup === "z7") {   // v136: i valori in numeri (a passi di 1/3) + eventuale scelta manuale e esposimetro
    const N0v = numeroF(out.valori.f), t0v = leggiTempo(out.valori.t), iso0v = Number(String(out.valori.iso).replace("ISO ", ""));
    if (N0v && t0v && iso0v) {
      const base = snapMan(N0v, t0v, iso0v, lens.f), man = normMan(ctx.man, lens.f); out.num = base; out.fmin = lens.f;
      out.esposimetro = { dev: 0, stato: "auto", riferimento: "consigliati", testo: "Valori consigliati", manuale: false };
      if (man) {
        out.auto = Object.assign({}, out.valori); out.num = man;
        const soleBased = ["ritratto", "paesaggio", "architettura", "strada", "acqua"].includes(scen) || (scen === "lunga" && alt > -4), ndFat = out.nd ? out.nd.fattore : 1;
        const evRif = soleBased ? ev - Math.log2(ndFat) : evValori(N0v, t0v, iso0v), dev = evRif - evValori(man.f, man.t, man.iso), ok = Math.abs(dev) < 0.2;
        out.valori = { f: fTxt(man.f), t: fmtPosa(man.t), iso: "ISO " + man.iso };
        out.righe = out.righe.filter(r => !CALC_RIGHE.test(r)); out.avvisi = out.avvisi.filter(a => !CALC_AVVISI.test(a));
        const stato = ok ? "ok" : dev > 0 ? "sopra" : "sotto";
        out.esposimetro = { manuale: true, dev: Math.round(dev * 100) / 100, stato, riferimento: soleBased ? "sole" : "consigliati", testo: ok ? "Esposizione corretta" : (dev > 0 ? "Sovraesposta di " : "Sottoesposta di ") + fmtStop(dev), evRif: Math.round(evRif * 100) / 100 };
        out.compensa = ok ? {} : compensaMan(man, evRif, lens.f);
        const A = out.avvisi, R = out.righe, tm = man.t, N = man.f;
        const di = soleBased ? "" : " (rispetto ai valori consigliati)";
        if (dev >= 1.7) A.unshift("Molto sovraesposta" + di + ": cielo e luci chiare si bruciano e non si recuperano. Chiudi il diaframma, accorcia il tempo o abbassa gli ISO.");
        else if (dev >= 0.7) A.unshift("Sovraesposta" + di + ": i chiari rischiano di bruciare. Se scatti in RAW si recupera qualcosa, ma meglio correggere ora.");
        else if (dev <= -2.3) A.unshift("Troppo scura" + di + ": anche schiarendo in post restano ombre sporche. Apri il diaframma, allunga il tempo o alza gli ISO.");
        else if (dev <= -0.7) A.unshift("Sottoesposta" + di + ": le ombre si chiudono. In post si schiarisce, ma sale il disturbo.");
        const lungaPosa = scen === "acqua" || scen === "lunga";
        if (!cav && !lungaPosa && tm > tMano * 1.01) A.push("A mano con questo obiettivo il tempo massimo è circa " + fmtPosa(arrotondaTempo(tMano)) + ": più lento rischi la foto mossa. Usa il cavalletto o alza gli ISO.");
        if (scen === "strada" && tm > 1 / 250 && tm <= tMano * 1.01) A.push("Persone che camminano: più lento di 1/250 s vengono mosse.");
        if (scen === "ritratto" && tm > (foc >= 100 ? 1 / 250 : 1 / 125) && tm <= tMano * 1.01) A.push("Il viso si muove: più lento di " + fmtPosa(foc >= 100 ? 1 / 250 : 1 / 125) + " rischi di averlo mosso.");
        if (scen === "stelle" && !cav && tm > tMano * 1.01) A.push("Senza cavalletto non reggi " + fmtPosa(tm) + ": appoggia la fotocamera su un muretto.");
        if (scen === "stelle") { const npf = Math.min(posaStelle(foc, lens.f, ATTREZZATURA.corpo.passoMicron), MAX_POSA_S); if (tm > npf * 1.1) A.push("Le stelle diventano trattini: con questo obiettivo il limite è circa " + fmtPosa(npf) + "."); else if (tm < npf / 4) R.push("Puoi allungare il tempo fino a circa " + fmtPosa(npf) + " e abbassare gli ISO: le stelle restano puntiformi."); }
        if (scen === "acqua") { if (tm < 0.5) A.push("A " + fmtPosa(tm) + " l'acqua non si liscia: servono almeno 1-2 s (con il filtro ND di giorno)."); else R.push("A " + fmtPosa(tm) + " l'acqua diventa liscia e chi passa sparisce."); }
        if (scen === "lunga" && alt > -4) { if (tm < 2) A.push("A " + fmtPosa(tm) + " le persone non spariscono: servono almeno 4-8 s (con il filtro ND di giorno)."); else R.push(tm >= 4 ? "A " + fmtPosa(tm) + " chi passa senza fermarsi sparisce; chi resta fermo resta, ma trasparente." : "A " + fmtPosa(tm) + " spariscono solo le persone veloci: allunga per una folla lenta."); }
        if (scen === "lunga" && alt <= -4) { if (tm < 4) A.push("A " + fmtPosa(tm) + " le scie di luce sono corte: con il traffico servono 10-30 s."); else R.push("A " + fmtPosa(tm) + " le luci in movimento diventano scie."); }
        if ((scen === "paesaggio" || scen === "architettura") && N < 5.6) R.push("Per un paesaggio meglio f/8: a f/" + String(N).replace(".", ",") + " primo piano e sfondo non sono nitidi insieme.");
        if (scen === "ritratto" && N > 5.6) R.push("Sopra f/5,6 lo sfondo sfoca meno: per staccare il soggetto apri a f/2,8-f/4.");
        if (ndPossibile(scen, sole) && soleBased) {   // quale filtro ND servirebbe per tenere questi valori con questa luce
          const serve = Math.pow(2, ev - evValori(man.f, man.t, man.iso));
          if (!out.nd && serve >= 3) R.push(serve <= ATTREZZATURA.nd.fattoreMax * 1.2 ? "Per tenere questi valori con questa luce servirebbe un filtro ND di circa ×" + ndVicino(serve) + ": accendilo qui sotto, in Attrezzatura." : "Con questa luce anche il filtro al massimo (×" + ATTREZZATURA.nd.fattoreMax + ") non basta: chiudi il diaframma o accorcia il tempo.");
          else if (out.nd && serve >= 2 && Math.abs(Math.log2(serve / ndFat)) > 0.6) R.push("Per questi valori il filtro dovrebbe stare a circa ×" + ndVicino(serve) + " (ora ×" + ndFat + ").");
        }
      }
    }
  }
  if (out.valori) { const rum = rumore(String(out.valori.iso).replace("ISO ", "")); if (rum && rum.liv > 0) out.rumore = rum; }   // v132
  return out;
}
const EXTRA = { F3, ISO3, T3, listaF, leggiTempo, evValori, snapMan, normMan, passoMan, limitiMan, compensaMan, fmtStop, ndPossibile, TEMPO_LUNGA_BASE, ND_VALORI, ND_SCENARI, ndValido, ndVicino, ndDefault, POSE_PER_FASCIA, POSE_CAV, pose, CONTESTO, NOMI_FASCIA, esponiMeglio, LIVELLI_RUMORE, rumore, FOCALI_ZOOM, DIST_LISTA, DIST_SCENARIO, SCENARI_FUOCO, COC_NORMALE, cocPixel, numeroF, iperfocale, profondita, fmtDist, fuoco, TEMPI_ND, TEMPO_ND_BASE, fattoreTxt, LUNA_BASSA, ISO_LISTA, ISO_MAX, STOP_STAB_DICHIARATI, STOP_STAB_USATI, manoLiberaStab, evDaAltezza, tempoDa, arrotondaTempo, trovaEsposizione, SCENARI, CONSIGLIATO, focaleRif, NOTA_ESPOSIZIONE, consiglio };
const API = Object.assign({ ATTREZZATURA, MAX_POSA_S, posaStelle, posa500, manoLibera, conND, stopND, fmtPosa, stelleTabella, lunaEsposizione  }, EXTRA);
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoAttrezzatura = API;
})(typeof window !== "undefined" ? window : globalThis);
