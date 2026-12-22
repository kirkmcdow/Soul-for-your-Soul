"use strict";
const root = new URL("./", self.location.href);
const prefix = "music-for-the-spirit-shell-offline-v";
const cacheName = prefix + "56";
const url = p => new URL(p, root).href;
const index = url("index.html");
const assets = { "style.css":"text/css", "config.js":"javascript", "prayers-offline.js":"javascript", "app.js":"javascript" };
const critical = ["style.css?v=46","config.js?v=29","prayers-offline.js?v=28","app.js?v=63"];
const optional = ["funk-pets-cover.webp","cover-gallery-44Cf4VgyG8g.webp","cover-gallery-rbisCv5jXso.webp","playlist-art-strips.webp","playlist-art-strips.json","playlist-covers.json","cover-gallery.json","recent-releases.json","manifest.webmanifest?v=8","kingdom-crown-192.png","kingdom-crown-512.png","kingdom-crown-180.png","kingdom-crown-maskable-512.png"];
const ownOptional = new Map(optional.map(p => [new URL(p,root).pathname,url(p)]));
const requiredPaths = new Set(Object.keys(assets).map(p=>new URL(p,root).pathname));
const appPaths = new Set([root.pathname,new URL(index).pathname]);
const marker = new Map([[url("app.js?v=63"),"kingdom-groove-app-build:63"],[url("prayers-offline.js?v=28"),"kingdom-groove-offline-build:28"]]);
const stamp = n => n.startsWith(prefix) && /^\d+$/.test(n.slice(prefix.length)) ? Number(n.slice(prefix.length)) : -1;
async function names(){
 let keys=[];
 try{keys=await caches.keys();}catch{}
 const saved=keys.filter(n=>stamp(n)>=0&&stamp(n)<56).sort((a,b)=>stamp(b)-stamp(a));
 return [cacheName,...saved];
}
function mime(res, kind) {
 const h=res?.headers?.get("Content-Type")?.toLowerCase() || "";
 return kind==="javascript" ? /(?:java|ecma)script/.test(h) : h.includes(kind);
}
function responseIsTrusted(res){
 return res?.ok&&!res.redirected&&(!res.url||new URL(res.url).origin===root.origin);
}
async function sameBuild(response, asset) {
 if (!responseIsTrusted(response)||!mime(response,assets[asset.split("?")[0]])) return false;
 if(asset==="config.js?v=29")return /window\.MUSIC_CONFIG\s*=/.test(await response.clone().text());
 const want=marker.get(url(asset));
 return !want||(await response.clone().text()).includes(want);
}
async function shellFiles(response) {
 if (!responseIsTrusted(response)||!mime(response,"text/html")) return null;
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
 // Keep a previous known-good shell and its cached gallery metadata.
 let backup;
 for(const name of (await names()).slice(1)){
  const old=await caches.open(name);
  if(!backup&&await coherent(old)) backup=name;
  if(name!==backup)await caches.delete(name);
 }
 await self.clients.claim();
})()));
const recovery = () => new Response('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Kingdom Groove Music</title><body style="background:#121016;color:#fff;font:18px system-ui;padding:1.25rem"><h1>Kingdom Groove Music</h1><p>The offline app couldn’t open. Connect once, reopen the app, then try again.</p><p>Your saved songs haven’t been removed.</p><a style="color:#ffbc87" href="./">Try again</a></body>',{status:503,headers:{"Content-Type":"text/html; charset=utf-8"}});
async function navigation(){
 for(const name of await names()){
  try{const page=await coherent(await caches.open(name));if(page)return page;}catch{}
 }
 try {
  const page=await fetchOK(index);
  if (JSON.stringify(await shellFiles(page))!==JSON.stringify(critical)) throw Error("Not the matching app page");
  return page;
 } catch {return recovery();}
}
async function exactAsset(request,u){
 const base=u.pathname.slice(root.pathname.length);
 const version=base+u.search;
 for(const name of await names()){
  try{const item=await (await caches.open(name)).match(u.href);if(await sameBuild(item,version))return item;}catch{}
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
async function refreshConfig(request){
 if(self.navigator.onLine===false)return;
 try{
  const item=await fetchOK(request,{timeout:1500});
  if(await sameBuild(item,"config.js?v=29"))await (await caches.open(cacheName)).put(url("config.js?v=29"),item);
 }catch{}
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
  const cache=await caches.open(name);
  const entry=await cache.match(u.href)||await cache.match(canonical);
  if(responseIsTrusted(entry)&&mime(entry,kind)){fallback=entry;break;}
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
  if(u.href===url("config.js?v=29"))event.waitUntil(refreshConfig(request));
  event.respondWith(exactAsset(request,u));return;
 }
 const canonical=ownOptional.get(u.pathname);
 if(canonical)event.respondWith(supportingAsset(request,u,canonical));
});
