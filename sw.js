// Garde l'appli disponible sans réseau ; reprend la dernière version dès qu'il y a du réseau.
const C="mes-menus-v21";
const F=["./","index.html","manifest.json","apple-touch-icon.png","icone-192.png","icone-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  // no-cache : toujours redemander au serveur s'il y a plus récent (sinon iOS ressert une copie de 10 min)
  const meme=new URL(e.request.url).origin===location.origin;
  e.respondWith((meme?fetch(e.request.url,{cache:"no-cache"}):fetch(e.request)).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)));
});
