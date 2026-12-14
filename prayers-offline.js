(() => {
"use strict";
const tracks = [
 {key:"lord", name:"The Lord’s Prayer",time:"2:48",size:"2.7 MB"},
 {key:"not-my-will",name:"Not My Will",time:"3:00",size:"2.9 MB"},
 {key:"high-priestly",name:"The High Priestly Prayer",time:"5:58",size:"5.7 MB"}
];
const LABEL = "Downloads for offline listening";
let mounted=null, saving=false;
let db;
function openDb(){
 if(db)return db;
 db=new Promise((resolve,reject)=>{
  const req=indexedDB.open("music-for-the-spirit-offline",1);
  req.onupgradeneeded=()=>req.result.createObjectStore("audio");
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 }).catch(e=>{db=null;throw e;});
 return db;
}
async function access(mode,act){
 const d=await openDb();
 return new Promise((resolve,reject)=>{
  const tx=d.transaction("audio",mode);
  const result=act(tx.objectStore("audio"));
  tx.oncomplete=()=>resolve(result());
  tx.onerror=tx.onabort=()=>reject(tx.error||Error("Offline storage unavailable"));
 });
}
const read=()=>access("readonly",s=>{const req=s.get("prayers-v1");return ()=>req.result||{};});
const put=files=>access("readwrite",s=>{const req=s.put(files,"prayers-v1");return ()=>req.result;});
const del=()=>access("readwrite",s=>{const req=s.delete("prayers-v1");return ()=>req.result;});
const count=files=>tracks.filter(t=>files[t.key] instanceof Blob).length;
function markup(){
 return `<section id="prayers-downloads" class="prayers-downloads" aria-label="${LABEL}">
 <h2>Listen offline</h2>
 <p>Save audio here while you’re online. It will play in this browser without YouTube or an internet connection.</p>
 <button type="button" class="pill primary" data-off-action="album" disabled>Download playlist · 3 songs · about 11 MB</button>
 <p class="prayers-status" data-off-status role="status" aria-live="polite">Checking for saved songs…</p>
 <p data-off-now hidden></p><audio data-off-audio controls preload="none" aria-label="Saved Prayers audio" hidden></audio>
 <ol aria-label="Prayers tracks">${tracks.map(t=>`<li><strong>${t.name} · ${t.time}</strong>
   <button type="button" class="pill primary" data-off-action="play" data-track="${t.key}" aria-label="Play saved audio: ${t.name}" hidden>Play saved song</button>
   <button type="button" class="pill" data-off-action="song" data-track="${t.key}" aria-label="Download song: ${t.name}" disabled>Download song · ${t.size}</button>
 </li>`).join("")}</ol>
 <details data-off-manage hidden><summary>Manage saved audio</summary><p>This removes the copies stored in this browser, not the songs on YouTube.</p><button type="button" class="pill" data-off-action="remove">Remove saved Prayers audio</button></details>
 </section>`;
}
async function readyWorker(){
 if(!navigator.serviceWorker)throw Error("This browser can’t save the offline page.");
 const registration=await navigator.serviceWorker.register("./prayers-sw.js",{scope:"./",updateViaCache:"none"});
 if(registration.active)return;
 await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error("Couldn’t get the offline page ready.")),12000))]);
}
function announce(msg){
 const node=mounted?.root.querySelector("[data-off-status]");
 if(node)node.textContent=msg;
}
function refreshBadge(view){
 const node=view.querySelector("[data-prayers-saved]");
 if(!node)return;
 read().then(files=>{
  if(!node.isConnected)return;
  const num=count(files);
  node.hidden=!num;
  node.textContent=num===tracks.length?"✓ Saved offline":`${num} of ${tracks.length} saved offline`;
 }).catch(()=>{});
}
function render(m, message){
 if(!m?.root.isConnected)return;
 const n=count(m.files), online=navigator.onLine;
 const all=m.root.querySelector('[data-off-action="album"]');
 all.disabled=saving||n===tracks.length||!online;
 all.textContent=n===tracks.length?"✓ Playlist saved offline":"Download playlist · 3 songs · about 11 MB";
 for(const t of tracks){
  const already=m.files[t.key] instanceof Blob;
  const d=m.root.querySelector(`[data-off-action="song"][data-track="${t.key}"]`);
  d.disabled=saving||already||!online;
  d.textContent=already?"✓ Saved offline":"Download song · "+t.size;
  d.setAttribute("aria-label",(already?"Saved offline: ":"Download song: ")+t.name);
  m.root.querySelector(`[data-off-action="play"][data-track="${t.key}"]`).hidden=!already;
 }
 m.root.querySelector("[data-off-manage]").hidden=!n;
 m.root.querySelector("[data-off-status]").textContent=message||(n===tracks.length?"All three songs are saved on this device.":n?`${n} of ${tracks.length} songs saved on this device.`:online?"No songs saved yet.":"Nothing saved here yet. Reconnect, then download Prayers.");
}
function stop(){
 const m=mounted;if(!m)return;mounted=null;
 m.audio.pause();m.audio.removeAttribute("src");m.audio.load();
 if(m.url)URL.revokeObjectURL(m.url);
 if(m.mediaSessionOwned&&navigator.mediaSession){
  try{navigator.mediaSession.metadata=null;for(const name of ["nexttrack","previoustrack","play","pause"])navigator.mediaSession.setActionHandler(name,null);}catch{}
 }
}
function play(m,key){
 const i=tracks.findIndex(t=>t.key===key && m.files[key] instanceof Blob);
 if(i<0)return;
 m.pauseYouTube?.();
 m.audio.pause();if(m.url)URL.revokeObjectURL(m.url);
 const t=tracks[i];
 m.current=i;m.url=URL.createObjectURL(m.files[key]);
 m.audio.src=m.url;m.audio.hidden=false;
 m.now.hidden=false;m.now.textContent="Playing saved audio: "+t.name;
 m.audio.play().catch(()=>{m.now.textContent="Tap Play to hear "+t.name+".";});
 if(navigator.mediaSession && "MediaMetadata" in window){
  try{
   navigator.mediaSession.metadata=new MediaMetadata({title:t.name,artist:"Soul For Your Soul",album:"Prayers"});
   m.mediaSessionOwned=true;
   for(const [name,fn] of Object.entries({nexttrack:()=>step(m,1),previoustrack:()=>step(m,-1),play:()=>m.audio.play().catch(()=>{}),pause:()=>m.audio.pause()})){
    try{navigator.mediaSession.setActionHandler(name,fn);}catch{}
   }
  }catch{}
 }
}
function step(m,d){
 for(let i=m.current+d;i>=0 && i<tracks.length;i+=d){
  if(m.files[tracks[i].key] instanceof Blob){play(m,tracks[i].key);return;}
 }
 if(d===1){m.now.textContent="End of saved songs.";}
}
async function save(m,keys){
 if(saving)return;
 saving=true;render(m,"Getting ready to save…");
 let outcome;
 try{
  await readyWorker();
  const files=await read(), missing=tracks.filter(t=>keys.includes(t.key)&&!(files[t.key] instanceof Blob));
  for(const [i,t] of missing.entries()){
   announce(missing.length===1?"Downloading "+t.name+"…":`Downloading song ${i+1} of ${missing.length}…`);
   const r=await fetch("./prayers-"+t.key+".mp3");
   if(!r.ok||!/^audio\//i.test(r.headers.get("Content-Type")||""))throw Error("Couldn’t download audio.");
   const blob=await r.blob();if(!blob.size)throw Error("Empty download.");
   files[t.key]=blob;
  }
  await put(files);
  if(navigator.storage?.persist)void navigator.storage.persist().catch(()=>{});
 }catch(e){
  outcome=e?.name==="QuotaExceededError"?"Not enough free space. Make some room and try again.":"Couldn’t download. Check your connection and try again.";
 }finally{
  saving=false;
  const active=mounted;
  if(active){try{active.files=await read();}catch{}render(active,outcome);}
  refreshBadge(document);
 }
}
function mount(root,{offline,pauseYouTube}){
 if(!root)return;
 const audio=root.querySelector("[data-off-audio]"),now=root.querySelector("[data-off-now]");
 const m=mounted={root,audio,now,pauseYouTube,files:{},current:-1,url:null};
 if(offline)root.querySelector("h2").textContent="Play saved Prayers";
 audio.addEventListener("ended",()=>step(m,1));
 audio.addEventListener("error",()=>{if(audio.getAttribute("src"))now.textContent="Couldn’t play that saved copy. Try downloading it again while online.";});
 read().then(f=>{m.files=f;render(m);}).catch(()=>render(m,"Offline storage isn’t available in this browser."));
 root.addEventListener("click",async e=>{
  const b=e.target.closest("[data-off-action]");if(!b||b.disabled)return;
  const {offAction,track}=b.dataset;
  if(offAction==="play")return play(m,track);
  if(offAction==="song")return save(m,[track]);
  if(offAction==="album")return save(m,tracks.map(t=>t.key));
  if(offAction==="remove"&&!saving){
   try{
    m.audio.pause();m.audio.removeAttribute("src");m.audio.load();m.audio.hidden=true;m.now.hidden=true;
    if(m.url)URL.revokeObjectURL(m.url);m.url=null;m.current=-1;
    await del();m.files={};render(m,"Saved copies removed from this browser.");
   }catch{render(m,"Couldn’t remove the saved copies.");}
  }
 });
}
window.SPIRIT_PRAYERS_OFFLINE={markup,mount,stop,refreshBadge};
})();
