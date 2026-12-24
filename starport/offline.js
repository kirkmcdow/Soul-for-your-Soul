// Keeps a full copy of StarPort on this device, so it plays with no connection.
(()=>{const box=document.getElementById('offline'),say=t=>box&&(box.textContent=t),add=document.getElementById('install');
let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;add.classList.remove('hide')});add.addEventListener('click',async()=>{if(!ask)return;ask.prompt();await ask.userChoice;ask=null;add.classList.add('hide')});
if(!('serviceWorker'in navigator)||location.protocol==='file:'||location.hash==='#test')return;
const S=navigator.serviceWorker,had=!!S.controller,playing=()=>document.getElementById('title').classList.contains('hide');
S.addEventListener('message',e=>{const d=e.data||{};if(d.starport==='saving'){if(!had)say('Saving for offline play: '+d.pct+'%');else say('Updating: '+d.pct+'%')}if(d.starport==='failed')say('Could not finish saving for offline play. Reload while connected to try again.');if(d.starport==='ready')say(d.ok?'Ready to play offline':'Reload while connected to finish saving for offline play.')});
// a new version swaps in by itself, but never while you are flying
S.addEventListener('controllerchange',()=>{if(had&&!playing())location.reload();else if(S.controller)S.controller.postMessage('starport-check')});
S.register('sw.js',{scope:'./',updateViaCache:'none'}).then(r=>{if(S.controller)S.controller.postMessage('starport-check');else if(r.installing)say('Saving for offline play…')}).catch(()=>say(''));
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
})();
