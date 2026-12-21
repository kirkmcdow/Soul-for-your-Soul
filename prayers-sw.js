"use strict";
const root = new URL("./", self.location.href);
const prefix = "music-for-the-spirit-shell-";
const cacheName = prefix + "offline-v44";
const url = p => new URL(p, root).href;
const index = url("index.html");
const critical = ["style.css?v=41", "config.js?v=27", "prayers-offline.js?v=20", "app.js?v=52"];
const optional = ["playlist-art-strips.webp","playlist-art-strips.json","playlist-covers.json","cover-gallery.json","recent-releases.json","manifest.webmanifest?v=8","kingdom-crown-192.png","kingdom-crown-512.png","kingdom-crown-180.png","kingdom-crown-maskable-512.png"];
const files = new Map([...critical,...optional].map(p => [new URL(p, root).pathname,url(p)]));
const rootPath = root.pathname;
const appPaths = new Set([rootPath,rootPath.slice(0,-1),new URL(index).pathname]);
async function fetchOK(request, opts) {
 const response = await fetch(request, opts);
 if (!response.ok || (response.url && new URL(response.url).origin !== root.origin)) throw new Error("App files unavailable");
 return response;
}
self.addEventListener("install", event => event.waitUntil((async () => {
 const cache = await caches.open(cacheName);
 const requests = [index,...critical.map(url)];
 const responses = await Promise.all(requests.map(u => fetchOK(u,{cache:"reload"})));
 await Promise.all(requests.map((u,i) => cache.put(u,responses[i])));
 await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async () => {
 for (const old of await caches.keys()) if (old.startsWith(prefix) && old !== cacheName) await caches.delete(old);
 await self.clients.claim();
})()));
async function preferNetwork(request, fallback, timeout = 1500) {
 const control = new AbortController();
 const timer = setTimeout(() => control.abort(), timeout);
 try { return await fetchOK(request,{signal:control.signal,cache:"no-cache"}); }
 catch (e) { if (fallback) return fallback; throw e; }
 finally { clearTimeout(timer); }
}
self.addEventListener("fetch", event => {
 const request = event.request, u = new URL(request.url);
 if (request.method !== "GET" || u.origin !== root.origin) return;
 if (request.mode === "navigate" && appPaths.has(u.pathname)) {
  event.respondWith((async () => {
   const saved = await (await caches.open(cacheName)).match(index);
   return self.navigator.onLine === false && saved ? saved : preferNetwork(request,saved);
  })());
  return;
 }
 const pinned = files.get(u.pathname);
 if (!pinned) return;
 event.respondWith((async () => {
  const cache = await caches.open(cacheName);
  const exact = await cache.match(u.href);
  const fallback = exact || await cache.match(pinned);
  if (u.pathname === new URL("config.js",root).pathname || u.pathname === new URL("recent-releases.json",root).pathname || u.pathname === new URL("playlist-covers.json",root).pathname || u.pathname === new URL("cover-gallery.json",root).pathname || u.pathname === new URL("playlist-art-strips.json",root).pathname || u.pathname === new URL("playlist-art-strips.webp",root).pathname) {
   if (self.navigator.onLine === false && fallback) return fallback;
   const response = await preferNetwork(request,fallback);
   if (response !== fallback) {
    try { await cache.put(u.href,response.clone()); } catch {}
   }
   return response;
  }
  if (exact || (self.navigator.onLine === false && fallback)) return exact || fallback;
  try { return await fetchOK(request); }
  catch(e) { if(fallback) return fallback; throw e; }
 })());
});
