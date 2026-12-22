/* oggi.js · il giorno del viaggio, calcolato con la data dell'India (non quella del telefono: se il telefono e' ancora sull'ora italiana, a cavallo della mezzanotte i due giorni non coincidono).
   Solo logica, nessuna schermata. Niente dati riservati: le citta' e le date sono quelle del programma pubblico (voli, hotel e contatti stanno in Supabase).
   «mattina» = citta' dove ci si sveglia (serve per l'alba), «sera» = citta' dove si e' al tramonto, «notte» = dove si dorme. null = in volo o in treno. */
(function (root) {
"use strict";
const A = root.Astro || (typeof require !== "undefined" ? require("./astro.js") : null);
const PARTENZA = "2026-12-25", RITORNO = "2027-01-10", DURATA = 17, TZ = 330;
const CITTA = { Delhi: [28.6139, 77.209], Jaisalmer: [26.9157, 70.9083], Jodhpur: [26.2389, 73.0243], Ranakpur: [25.1186, 73.4709], Udaipur: [24.5854, 73.7125], Jaipur: [26.9124, 75.7873], Agra: [27.1767, 78.0081], Varanasi: [25.3176, 82.9739] };
const G = (d, id, mattina, sera, notte, mov) => ({ d, id, mattina, sera, notte, mov });
const GIORNI = [
  G("2026-12-25", null, null, null, "Delhi", "aereo"),          // partenza da Milano; l'hotel di Delhi e' prenotato dalla notte del 25 (arrivo alle 03:15 del 26, early check-in)
  G("2026-12-26", "day-2612", "Delhi", "Delhi", "Delhi", null),
  G("2026-12-27", "day-2712", "Delhi", "Delhi", "Delhi", null),
  G("2026-12-28", "day-2812", "Delhi", "Jaisalmer", "Jaisalmer", "aereo"),
  G("2026-12-29", "day-2912", "Jaisalmer", "Jaisalmer", "Jaisalmer", null),
  G("2026-12-30", "day-3012", "Jaisalmer", "Jaisalmer", "Jaisalmer", null),
  G("2026-12-31", "day-3112", "Jaisalmer", "Jodhpur", "Jodhpur", "strada"),
  G("2027-01-01", "day-0101", "Jodhpur", "Udaipur", "Udaipur", "strada"),
  G("2027-01-02", "day-0201", "Udaipur", "Udaipur", "Udaipur", null),
  G("2027-01-03", "day-0301", "Udaipur", "Jaipur", "Jaipur", "aereo"),
  G("2027-01-04", "day-0401", "Jaipur", "Jaipur", "Jaipur", null),
  G("2027-01-05", "day-0501", "Jaipur", "Agra", "Agra", "strada"),
  G("2027-01-06", "day-0601", "Agra", "Agra", null, "treno"),   // notte in treno
  G("2027-01-07", "day-0701", "Varanasi", "Varanasi", "Varanasi", null),
  G("2027-01-08", "day-0801", "Varanasi", "Varanasi", "Varanasi", null),
  G("2027-01-09", "day-0901", "Varanasi", "Varanasi", "Delhi", "aereo"),
  G("2027-01-10", "day-1001", "Delhi", null, null, "aereo")      // rientro a Milano
];
const dataIst = ms => new Date(ms + TZ * 60000).toISOString().slice(0, 10);
const giorniTra = (a, b) => Math.round((Date.UTC(...b.split("-").map((x, i) => i === 1 ? x - 1 : +x)) - Date.UTC(...a.split("-").map((x, i) => i === 1 ? x - 1 : +x))) / 86400000);
const perData = d => GIORNI.find(g => g.d === d) || null;
const perId = id => GIORNI.find(g => g.id === id) || null;
function info(ms) {
  const d = dataIst(Number.isFinite(ms) ? ms : Date.now());
  if (d < PARTENZA) return { data: d, fase: "prima", n: 0, di: DURATA, giorniAllaPartenza: giorniTra(d, PARTENZA), riga: null };
  if (d > RITORNO) return { data: d, fase: "dopo", n: DURATA + 1, di: DURATA, giorniAllaPartenza: 0, riga: null };
  return { data: d, fase: "viaggio", n: giorniTra(PARTENZA, d) + 1, di: DURATA, giorniAllaPartenza: 0, riga: perData(d) };
}
/* alba (dove ci si sveglia) e tramonto (dove si e'): minuti dalla mezzanotte locale e testo "07:09". null se il giorno non e' del viaggio o la citta' non c'e'. */
function luceDiGiorno(d) {
  const r = perData(d); if (!r || !A) return null;
  const sa = r.mattina ? A.sole(CITTA[r.mattina][0], CITTA[r.mattina][1], d, TZ) : null, st = r.sera ? A.sole(CITTA[r.sera][0], CITTA[r.sera][1], d, TZ) : null;
  const o = { alba: sa ? A.fmt(sa.alba) : "", tramonto: st ? A.fmt(st.tramonto) : "", albaMin: sa ? sa.alba : null, tramontoMin: st ? st.tramonto : null, cittaAlba: r.mattina, cittaTramonto: r.sera };
  return o.alba || o.tramonto ? o : null;
}
/* v176: nei giorni di spostamento alba e tramonto sono di due citta' diverse, e si scrivono. */
function testoLuce(d) { const l = luceDiGiorno(d); if (!l) return ""; const due = l.cittaAlba && l.cittaTramonto && l.cittaAlba !== l.cittaTramonto, c = x => due ? x + " " : "";
  return [l.alba && "alba " + c(l.cittaAlba) + l.alba, l.tramonto && "tramonto " + c(l.cittaTramonto) + l.tramonto].filter(Boolean).join(" · "); }
const testoLuceId = id => { const r = perId(id); return r ? testoLuce(r.d) : ""; };
const API = { PARTENZA, RITORNO, DURATA, TZ, CITTA, GIORNI, dataIst, giorniTra, info, perData, perId, luceDiGiorno, testoLuce, testoLuceId };
if (typeof module !== "undefined" && module.exports) module.exports = API; else root.Oggi = API;
})(typeof window !== "undefined" ? window : globalThis);
