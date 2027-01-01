"use strict";
const root = new URL("./", self.location.href);
const prefix = "music-for-the-spirit-shell-offline-v";
const cacheName = prefix + "87";
const url = p => new URL(p, root).href;
const index = url("index.html");
const assets = { "style.css":"text/css", "config.js":"javascript", "prayers-offline.js":"javascript", "app.js":"javascript" };
const critical = ["style.css?v=49","config.js?v=30","prayers-offline.js?v=48","app.js?v=86"];
const optional = ["funk-pets-cover.webp","cover-gallery-44Cf4VgyG8g.webp","cover-gallery-rbisCv5jXso.webp","playlist-art-strips.webp","playlist-art-strips.json","playlist-covers.json","cover-gallery.json","recent-releases.json","manifest.webmanifest?v=8","kingdom-crown-192.png","kingdom-crown-512.png","kingdom-crown-180.png","kingdom-crown-maskable-512.png"];
const ownOptional = new Map(optional.map(p => [new URL(p,root).pathname,url(p)]));
const requiredPaths = new Set(Object.keys(assets).map(p=>new URL(p,root).pathname));
const appPaths = new Set([root.pathname,new URL(index).pathname]);
const stamp = n => n.startsWith(prefix) && /^\d+$/.test(n.slice(prefix.length)) ? Number(n.slice(prefix.length)) : -1;
async function names(){
 let keys=[];
 try{keys=await caches.keys();}catch{keys=[prefix+"86",prefix+"85",prefix+"84",prefix+"83",prefix+"82",prefix+"72",prefix+"71"];}
 const saved=keys.filter(n=>stamp(n)>=0&&stamp(n)<87).sort((a,b)=>stamp(b)-stamp(a));
 return [cacheName,...saved];
}
function mime(res, kind) {
 const h=res?.headers?.get("Content-Type")?.toLowerCase() || "";
 return kind==="javascript" ? /(?:java|ecma)script/.test(h) : h.includes(kind);
}
function responseIsTrusted(res){
 return res?.ok&&!res.redirected&&(!res.url||new URL(res.url).origin===root.origin);
}
const pinned={"style.css?v=49":"d8b9cbea051cdec04f6824631f65828f050572ba217824529b14380f27ba89f2","app.js?v=86":"a87d14e2aa25d1caa5a6e66ef67675e43141ef3ba312fece2a2edde94713ee39","prayers-offline.js?v=48":"10ae7298a8b2a926cb255d829a85ecc60e842d772935f2644f1d6e19ae70a72d","app.js?v=68":"212014bc868f01d710fde05d696ff6da4e144ec9675cbbf727ec8b59d0c46e3b","prayers-offline.js?v=47":"7e3f6859370a44c54dc0ee6a968599757c7829e8164c0ac3b14a00c0a3298f09","prayers-offline.js?v=46":"ebde2ff45647b5b0f98121476a2a5327231e36fcc13100ac12b28317d83808e0","config.js?v=30":"bae8724a06cbed2e4d08c1132561e737601a67694272424d19ad4cd514105d99","style.css?v=48":"730748ef2e71458f5009d815f7d6372ef11d66af20e126f9cac397be6c54bc8e","app.js?v=84":"239cf9bf6f5fbc1d0688bf56804f7d1caeebdfd1a68ad226c18fb4706e36a80c"};
const pages=new Set(["f6f794775ba4c2390b9a2ff5db4102d2d40429a4d00c53e623c2dc5810cdfba9","2e054ef00f964f2a72974a9a1745f214ca95244c05b557175f1c1f9b9a320a90","4d096a5906ea035054a591a6e8e42a428e209e4cc8f2474c9a6841885eccd43e","6b39fccf570331f789c9583ddd1820fa68b538d791630452fc03765b295dd54a","d5c9db3047cc72d7e052089d089d5f4413048e42e225e158ad2ac0480c884712"]);
async function sha(response){
 const bytes=await response.clone().arrayBuffer();
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
}
async function sameBuild(response,asset){
 if(!responseIsTrusted(response)||!mime(response,assets[asset.split("?")[0]]))return false;
 try{return Object.prototype.hasOwnProperty.call(pinned,asset)&&await sha(response)===pinned[asset];}catch{return false;}
}
async function shellFiles(response) {
 if (!responseIsTrusted(response)||!mime(response,"text/html")) return null;
 try{if(!pages.has(await sha(response)))return null;}catch{return null;}
 const html=await response.clone().text();
 if (!/<title>Kingdom Groove Music<\/title>/i.test(html)) return null;
 const versions=Object.keys(assets).map(p=>{
    const escaped=p.replace(".","\\.");
    const re=new RegExp('(?:href|src)="(' + escaped + '\\?v=\\d+)"','i');
    return re.exec(html)?.[1];
 });
 return versions.every(Boolean)?versions:null;
}
async function coherent(cache) {
 const page=await cache.match(index);
 const versions=await shellFiles(page);
 if(!versions)return null;
 const ok=await Promise.all(versions.map(async asset=>sameBuild(await cache.match(url(asset)),asset)));
 return ok.every(Boolean)?page:null;
}
async function fetchOK(request,{timeout=2200,cache="no-cache"}={}) {
 const controller = new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeout);
 try {
  const response=await fetch(request,{signal:controller.signal,cache,redirect:"error"});
  if (!responseIsTrusted(response)) throw Error("App files unavailable");
  // Keep abort active until the small same-origin shell resource finishes.
  await response.clone().arrayBuffer();
  return response;
 } finally {clearTimeout(timer);}
}
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const target=await caches.open(cacheName);
 if(await coherent(target)){await self.skipWaiting();return;}
 try {
  const files=[index,...critical.map(url)];
  const [page,...parts]=await Promise.all(files.map(f=>fetchOK(f,{timeout:8000,cache:"reload"})));
  if(JSON.stringify(await shellFiles(page))!==JSON.stringify(critical)||
      !(await Promise.all(parts.map((r,i)=>sameBuild(r,critical[i])))).every(Boolean))
      throw Error("Incomplete or mismatched app build");
  // Commit the index last, after the exact matching assets all succeeded.
  await Promise.all(parts.map((p,i)=>target.put(files[i+1],p)));
  await target.put(index,page);
 } catch(error) {
  await caches.delete(cacheName);
  throw error;
 }
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 // Do not read old caches during activation. Navigation checks each on demand.
 await self.clients.claim();
})()));
const recovery = () => new Response('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kingdom Groove Music</title><body style="background:#121016;color:#fff;font:18px system-ui;padding:1.25rem"><h1>Kingdom Groove Music</h1><p>The offline app couldn’t open. Connect once, reopen the app, then try again.</p><p>Your saved songs haven’t been removed.</p><a style="color:#ffbc87" href="./">Try again</a></body>',{status:503,headers:{"Content-Type":"text/html; charset=utf-8"}});
// A read failure affects only this asset. Other pinned copies may survive.
async function readable(cache,file){
 try{return await sameBuild(await cache.match(url(file)),file);}
 catch{return false;}
}
async function navigation(){
 const buckets=await names();
 const candidates=[];
 for(const name of buckets){
  try{
   const cache=await caches.open(name);
   const page=await cache.match(index);
   const files=await shellFiles(page);
   if(!files)continue;
   const missing=(await Promise.all(files.map(async file=>
     await readable(cache,file)?null:file))).filter(Boolean);
   if(!missing.length)return page;
   candidates.push({page,missing,files});
  }catch{}
 }
 // Exact files may survive separately across versions. No writes or networking.
 for(const {page,missing} of candidates){
  const found=await Promise.all(missing.map(async file=>{
   for(const name of buckets){
    try{if(await sameBuild(await (await caches.open(name)).match(url(file)),file))return true;}catch{}
   }
   return false;
  }));
  if(found.every(Boolean))return page;
 }
 try {
  // Restore only an incomplete shell. Commit the entry point last.
  // Reuse individually pinned assets across old buckets if possible.
  // Reuse only an already verified page for this exact release.
  // An unavailable index must not block repair of a single dependency.
  const local=candidates.find(c=>JSON.stringify(c.files)===JSON.stringify(critical));
  const [page,...parts]=await Promise.all([
   local?.page || fetchOK(index).catch(()=>null),...critical.map(p=>exactAsset(url(p),new URL(url(p))))
  ]);
  if(JSON.stringify(await shellFiles(page))!==JSON.stringify(critical)||
    !parts.every(r=>r.status===200))return recovery();
  const dest=await caches.open(cacheName);
  // Do not duplicate valid cached assets when storage is tight.
  // Recheck every dependency before serving the page.
  for(const [i,p] of critical.entries()){
   let present=false;
   for(const name of buckets){
    try{if(await readable(await caches.open(name),p)){present=true;break;}}catch{}
   }
   if(!present)await dest.put(url(p),parts[i].clone());
  }
  if(!local)await dest.put(index,page.clone());
  for(const p of critical){
   let valid=false;
   for(const name of buckets){
    try{if(await readable(await caches.open(name),p)){valid=true;break;}}catch{}
   }
   if(!valid)return recovery();
  }
  return page;
 } catch {return recovery();}
}
async function exactAsset(request,u){
 const base=u.pathname.slice(root.pathname.length);
 const version=u.search?base+u.search:critical.find(v=>v.startsWith(base+"?"));
 for(const name of await names()){
  try{const item=await (await caches.open(name)).match(u.search?u.href:url(version));if(await sameBuild(item,version))return item;}catch{}
 }
 // Current or explicit unversioned resources can recover from network.
 // Unknown versioned requests cannot be fulfilled by a different release.
 if(!u.search||critical.includes(version)){
  try{
   const item=await fetchOK(request);
   if(await sameBuild(item,version))return item;
  }catch{}
 }
 return new Response("",{status:503});
}
function expectedOptional(u){
 if(u.pathname.endsWith(".json")||u.pathname.endsWith(".webmanifest"))return "json";
 if(u.pathname.endsWith(".webp"))return "image/webp";
 return "image/png";
}
async function supportingAsset(request,u,canonical){
 const kind=expectedOptional(u);
 let fallback;
 for(const name of await names()){
  try {
  const cache=await caches.open(name);
  const entry=await cache.match(u.href)||await cache.match(canonical);
  if(responseIsTrusted(entry)&&mime(entry,kind)){fallback=entry;break;}
  } catch { continue; }
 }
 try{
  if(self.navigator.onLine===false&&fallback)return fallback;
  const item=await fetchOK(request);
  if(!mime(item,kind))throw Error("Invalid app data");
  try{await (await caches.open(cacheName)).put(u.href,item.clone());}catch{}
  return item;
 }catch{return fallback||new Response("",{status:503});}
}
self.addEventListener("fetch",event=>{
 const request=event.request,u=new URL(request.url);
 if(request.method!=="GET"||u.origin!==root.origin)return;
 if(request.mode==="navigate"&&appPaths.has(u.pathname)){
  event.respondWith(navigation());return;
 }
 if(requiredPaths.has(u.pathname)){
  event.respondWith(exactAsset(request,u));return;
 }
 const canonical=ownOptional.get(u.pathname);
 if(canonical)event.respondWith(supportingAsset(request,u,canonical));
});