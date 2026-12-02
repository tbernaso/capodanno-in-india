const CODICE="india-v69",FISSO="india-fisso-1";
/* build: 07edfe2aa232 */
/* sw.js · l'app funziona offline. Due contenitori:
   «india-vNN» (CODICE) = pagine, script, stili e dati: si rifa' a ogni versione (circa 1,3 MB);
   «india-fisso-N» (FISSO) = foto dei luoghi, icone e modello d'esempio: non cambiano mai e NON si riscaricano con un aggiornamento (circa 5 MB). Si cambia N solo se una di queste immagini viene sostituita.
   Si risponde SEMPRE dalla cache: l'app si apre subito, anche con rete lenta o assente. Una nuova versione si scarica da sola in sottofondo e aspetta: parte quando si tocca «Aggiorna» o alla prossima apertura.
   Il codice del «build» (riga sopra) cambia da solo quando cambia qualunque file, cosi' un aggiornamento non puo' restare indietro. */
const FILES=["./","index.html","guida-dati.js","pratico-dati.js","app.js","app.css","base.css","piano-dati.js","scene-data.js","motore.js","astro.js","oggi.js","prova-voce.html","prova-video.html","dati.js","luoghi.js","sync-config.js","sync.js","documenti.js","documenti-ui.js","visore3d-ui.js","visore3d.js","modello-prova.glb","spese.js","rapide.js","sos-dati.js","sos.js","utile-dati.js","meteo.js","utile.js","diario.js","vocabolario-dati.js","vocabolario.js","sync-ui.js","foto.js","video.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","f-delhi-1.jpg","f-guardiamo-1.jpg","f-jaipur-1.jpg","f-jaipur-2.jpg","f-jaipur-3.jpg","f-jaisalmer-1.jpg","f-jaisalmer-2.jpg","f-jodhpur-1.jpg","f-jodhpur-2.jpg","f-jodhpur-3.jpg","f-jodhpur-4.jpg","f-varanasi-1.jpg","f-varanasi-2.jpg","f-varanasi-3.jpg","albert-hall-museum.jpg","ambrai-ghat.jpg","bada-bagh.jpg","bagore-ki-haveli.jpg","citta-blu-a-piedi.jpg","city-palace-di-jaipur.jpg","city-palace-di-udaipur.jpg","deserto-del-thar.jpg","fatehpur-sikri.jpg","forte-di-agra.jpg","forte-di-amber.jpg","forte-di-jaisalmer.jpg","forte-mehrangarh.jpg","forte-rosso.jpg","gadi-sagar.jpg","galtaji.jpg","ganga-aarti.jpg","giro-in-barca-all-alba.jpg","haveli-di-jaisalmer.jpg","hawa-mahal.jpg","i-ghat-sul-gange.jpg","jama-masjid.jpg","jantar-mantar.jpg","kuldhara.jpg","lago-pichola-e-giro-in-barca.jpg","lodhi-garden.jpg","mehtab-bagh.jpg","panna-meena-ka-kund.jpg","qutub-minar.jpg","sahelion-ki-bari.jpg","sardar-market-e-torre-dell-orologio.jpg","sarnath.jpg","taj-mahal.jpg","tomba-di-humayun.jpg","toorji-ka-jhalra.jpg"];
const STATICI=FILES.filter(f=>/\.(jpe?g|png|glb)$/i.test(f)),DEL_CODICE=FILES.filter(f=>!STATICI.includes(f)),eStatico=u=>/\.(jpe?g|png|glb)$/i.test(u);
const nuovo=f=>new Request(f,{cache:"reload"});
self.addEventListener("install",e=>{e.waitUntil((async()=>{
  const cc=await caches.open(CODICE);await cc.addAll(DEL_CODICE.map(nuovo));
  const cf=await caches.open(FISSO),vecchie=(await caches.keys()).filter(k=>/^india-v\d+$/.test(k)&&k!==CODICE);
  await Promise.all(STATICI.map(async f=>{try{
    if(await cf.match(f))return;
    for(const k of vecchie){const h=await(await caches.open(k)).match(f);if(h){await cf.put(f,h);return}}      /* gia' scaricata da una versione precedente: si copia, non si riscarica */
    await cf.add(nuovo(f))}catch(err){}}));                                                                       /* se una foto non arriva ora, si prende alla prima richiesta */
})())});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CODICE&&k!==FISSO).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("message",e=>{if(e.data==="salta")self.skipWaiting()});
async function rispondi(req){
  const cc=await caches.open(CODICE),cf=await caches.open(FISSO);
  const h=await cc.match(req,{ignoreSearch:true})||await cf.match(req,{ignoreSearch:true});     /* solo i contenitori di QUESTA versione: nessuna miscela di versioni */
  if(h)return h;
  try{const r=await fetch(req);if(r&&r.ok&&eStatico(new URL(req.url).pathname))cf.put(req,r.clone());return r}
  catch(err){if(req.mode==="navigate"){const i=await cc.match("index.html");if(i)return i}throw err}
}
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;e.respondWith(rispondi(e.request))});
