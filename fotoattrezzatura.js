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
const API = { ATTREZZATURA, MAX_POSA_S, posaStelle, posa500, manoLibera, conND, stopND, fmtPosa, stelleTabella, lunaEsposizione };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.FotoAttrezzatura = API;
})(typeof window !== "undefined" ? window : globalThis);
