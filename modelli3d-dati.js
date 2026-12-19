/* modelli3d-dati.js · i modelli 3D dei monumenti: { id del luogo: { centro, ingresso_azimut, corpi: [...] } } (vedi modello3d.js).
   Vuoto finche' non arrivano i dati misurati (impronte e altezze): senza dati la simulazione resta la sola pianta. Dati pubblici, nessun dato personale. */
(function (root) { "use strict"; root.MODELLI3D = root.MODELLI3D || {}; })(typeof window !== "undefined" ? window : globalThis);
