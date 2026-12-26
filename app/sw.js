/* Offline shell v5 (REA Flow offline engine cached): app + core shard on install; other brain shards
   cache on first use only (lazy), never the whole brain up front. */
const C='phone-agent-v5';
self.addEventListener('install',e=>e.waitUntil(caches.open(C)
 .then(c=>c.addAll(['.','index.html','manifest.webmanifest','icon.svg','brain.js','modular-brain.js','flowforge-offline.js','brain/manifest.json','brain/core.json']))
 .then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
 .then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k))))
 .then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
   if(u.origin===self.location.origin&&res.ok){const copy=res.clone();
     caches.open(C).then(c=>c.put(e.request,copy))}
   return res}).catch(()=>caches.match('index.html'))))});
