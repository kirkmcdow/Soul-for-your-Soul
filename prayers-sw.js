"use strict";
const root=new URL("./",self.location.href);
const PREFIX="music-for-the-spirit-shell-";
const CACHE=PREFIX+"offline-v17";
const rootIndex=new URL("index.html",root).href;
const assets=["style.css?v=26","config.js?v=25","prayers-offline.js?v=11","app.js?v=31","recent-releases.json"].map(x=>new URL(x,root).href);
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 for(const url of [root.href,...assets]){
  const r=await fetch(url,{cache:"reload",redirect:"error"});
  if(!r.ok)throw Error("Unable to save the music page");
  await cache.put(url,r);
 }
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=="GET"||u.origin!==root.origin)return;
 if(req.mode==="navigate"&&(u.pathname===root.pathname||u.pathname===new URL(rootIndex).pathname)){
  event.respondWith(fetch(req).catch(()=>caches.open(CACHE).then(c=>c.match(root.href))));return;
 }
 // Prefer the current playlist menu online, while keeping an offline fallback.
 if(u.pathname===new URL("config.js",root).pathname){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   try{
    const fresh=await fetch(req,{cache:"no-cache"});
    if(!fresh.ok)throw Error("Playlist menu unavailable");
    await cache.put(u.href,fresh.clone());
    return fresh;
   }catch(err){
    const saved=await cache.match(u.href);
    if(saved)return saved;
    throw err;
   }
  })());return;
 }
 if(assets.includes(u.href))event.respondWith(caches.open(CACHE).then(c=>c.match(u.href)).then(r=>r||fetch(req)));
});
