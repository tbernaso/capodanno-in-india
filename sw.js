const CACHE="india-v12";
const FILES=["./","index.html","app.js","app.css","base.css","piano-dati.js","scene-data.js","motore.js","dati.js","spese.js","diario.js","foto.js","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png","f-delhi-1.jpg","f-guardiamo-1.jpg","f-jaipur-1.jpg","f-jaipur-2.jpg","f-jaipur-3.jpg","f-jaisalmer-1.jpg","f-jaisalmer-2.jpg","f-jodhpur-1.jpg","f-jodhpur-2.jpg","f-jodhpur-3.jpg","f-jodhpur-4.jpg","f-varanasi-1.jpg","f-varanasi-2.jpg","f-varanasi-3.jpg"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function rete(req){const c=await caches.open(CACHE);const net=fetch(req).then(r=>{if(r&&r.ok)c.put(req,r.clone());return r});net.catch(()=>{});
 try{return await Promise.race([net,new Promise((_,j)=>setTimeout(()=>j(new Error("t")),3000))])}catch(e){const h=await c.match(req,{ignoreSearch:true})||(req.mode==="navigate"?await c.match("index.html"):null);return h||net}}
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;e.respondWith(rete(e.request))});
