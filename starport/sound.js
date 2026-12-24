// Mixes the recorded sounds in sound/ and voices in voice/. Three buses: music, voices, ship.
let A=null,S={},B={},mix={music:1,voices:1,ship:1},musicBlob=null,wanted={};
const VOL={off:0,low:.4,full:1},ONE=['startup','release','thud','pass','roll','puff','open','close','click','invite','gate0','gate1','gate2','gate3','gate4','gate5','step0','step1','step2','step3','lamp','entry'],LOOPS=['argent','e-idle','e-cruise','e-high','air','hall','crowd'];
const get=u=>fetch((self.PACK||{})[u]||u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()});
// one file per person, with every line's place in it listed in voice/index.json
const packs={};
const raw={};export function preload(){packs.index=fetch((self.PACK||{})['voice/index.json']||'voice/index.json').then(r=>r.json());packs.index.then(ix=>{for(const k in ix){const w=k.split('-')[0];packs[w]=packs[w]||get(`voice/${w}.mp3`)}}).catch(()=>{});[...ONE,...LOOPS].forEach(n=>raw[n]=get(`sound/${n}.mp3`).catch(()=>null));musicBlob=get('sound/music.mp3').then(b=>URL.createObjectURL(new Blob([b],{type:'audio/mpeg'}))).catch(()=>null)}
const to=(p,v,t=.1)=>p.setTargetAtTime(v,A.currentTime,t),G=(v,d)=>{const g=A.createGain();g.gain.value=v;g.connect(d);return g};
export const ready=()=>!!A;
export function start(){if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();
  const lim=A.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=8;lim.attack.value=.004;lim.connect(A.destination);S.master=G(1,lim);S.music=G(mix.music,S.master);S.duck=G(1,S.music);S.ship=G(mix.ship,S.master);S.shipDuck=G(1,S.ship);S.voices=G(mix.voices,S.master);
  // voices are left alone: full, warm and close
  const hp=A.createBiquadFilter();hp.type='highpass';hp.frequency.value=70;S.vlp=A.createBiquadFilter();S.vlp.type='lowpass';S.vlp.frequency.value=14000;S.vin=G(1,hp);hp.connect(S.vlp);S.vlp.connect(S.voices);
  // a small, soft cabin around the voice
  {const n=A.sampleRate*.32|0,b=A.createBuffer(2,n,A.sampleRate);for(let c=0;c<2;c++){const x=b.getChannelData(c);let l=0;for(let i=0;i<n;i++){l+=.35*((Math.random()*2-1)-l);x[i]=l*Math.pow(1-i/n,3.2)}}const cv=A.createConvolver();cv.buffer=b;S.vlp.connect(cv);cv.connect(G(.16,S.voices))}
  S.lp=A.createBiquadFilter();S.lp.type='lowpass';S.lp.frequency.value=300;S.lp.Q.value=.5;S.lp.connect(S.shipDuck);S.L={};
  const len=A.sampleRate*4,nb=A.createBuffer(1,len,A.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<len;i++){l+=.18*((Math.random()*2-1)-l);d[i]=l*1.6+(Math.random()<.0007?(Math.random()-.5)*1.3:0)}const ns=A.createBufferSource();ns.buffer=nb;ns.loop=true;S.static=G(0,S.vin);ns.connect(S.static);ns.start();
  Object.entries(raw).forEach(([n,p])=>p.then(b=>b&&A.decodeAudioData(b)).then(b=>{if(!b)return;B[n]=b;if(LOOPS.includes(n)){const s=A.createBufferSource(),g=G(0,n[1]==='-'?S.lp:S.shipDuck);s.buffer=b;s.loop=true;s.loopStart=.5;s.loopEnd=8.5;s.connect(g);s.start(0,.5+Math.random()*7);S.L[n]={s,g}}if(wanted[n]){const w=wanted[n];delete wanted[n];if(performance.now()-w.at<900)play(n,w.v,w.r,w.pan,w.bus)}}).catch(()=>{}));
  // music: two players that overlap by the length of its own fade, so it never stops
  musicBlob&&musicBlob.then(u=>{if(!u)return;const mk=()=>{const a=new Audio(u);a.preload='auto';A.createMediaElementSource(a).connect(S.duck);return a};const p=[mk(),mk()];let i=0;const go=()=>{const a=p[i];a.currentTime=0;a.play().catch(()=>{});a.ontimeupdate=()=>{if(a.duration&&a.currentTime>a.duration-7){a.ontimeupdate=null;i=1-i;go()}}};S.tracks=p;setTimeout(go,2600)}).catch(()=>{});
}
export function level(bus,v){mix[bus]=VOL[v]*(bus==='music'?.62:1);if(A)to(S[bus].gain,mix[bus])}
export function pause(p){if(!A)return;if(p){A.suspend();S.was=S.tracks&&S.tracks.filter(t=>!t.paused);S.was&&S.was.forEach(t=>t.pause())}else{A.resume();S.was&&S.was.forEach(t=>t.play().catch(()=>{}))}}
export function play(n,v=1,rate=1,pan=0,bus){if(!A)return;if(!B[n]){wanted[n]={v,r:rate,pan,bus,at:performance.now()};return}const s=A.createBufferSource(),g=G(v,S[bus||'ship']);s.buffer=B[n];s.playbackRate.value=rate;if(pan&&A.createStereoPanner){const p=A.createStereoPanner();p.pan.value=pan;s.connect(p);p.connect(g)}else s.connect(g);s.start()}
let puffAt=0,g0=0;
export const gate=()=>play('gate'+(g0++%6),.55,1,0,'duck');
// power 0..1, speed 0..1, load, turn -1..1, puff, near 0..1, hall 0..1 (inside the station), crowd 0..1
export function engine(power,speed,load,turn,puff,near,hall,crowd){if(!A||!S.L)return;const q=(n,v,r=1)=>{const l=S.L[n];if(l){to(l.g.gain,v,.12);to(l.s.playbackRate,r,.15)}},b=(c,w)=>Math.max(0,1-Math.abs(speed-c)/w),r=.90+speed*.16+load*.07;
  q('e-idle',power*(.34*Math.max(.25,1-speed*1.5)+load*.06),(.72+.28*power)*(.97+load*.05));q('e-cruise',power*(.36*Math.max(b(.4,.42),speed>.4?.35:0)+load*.10),r);q('e-high',power*.34*Math.max(0,(speed-.38)/.62)**1.2,r);
  to(S.lp.frequency,220+power*(500+speed*3600+load*1500),.12);q('air',power*(speed*speed*.24+Math.abs(turn)*speed*.10+near*speed*.22),.85+speed*.4+near*.2);q('hall',hall*.20);q('crowd',crowd*.34);
  if(puff>.34&&A.currentTime-puffAt>.38){puffAt=A.currentTime;play('puff',Math.min(.20,puff*.22),.9+Math.random()*.25,Math.max(-.8,Math.min(.8,turn*2)))}}
export const place=(n,v)=>{const l=S.L&&S.L[n];if(l)to(l.g.gain,v,.8)};
export const thud=v=>play('thud',.35+.65*v,1.1-.2*v);
export const click=()=>play('click',.35);
// voices
const VB={},VP={};
export function fetchVoice(k){if(VP[k])return VP[k];return VP[k]=packs.index.then(ix=>packs[k.split('-')[0]].then(b=>[ix,b])).then(([ix,b])=>{if(!A)throw 0;const[o,n]=ix[k];return A.decodeAudioData(b.slice(o,o+n))}).then(b=>{VB[k]=b;return b}).catch(()=>{VB[k]=null;return null})}
let cur=null,live=null,liveOn=false,liveBusy=false,turn=0;
const duck=on=>{if(A){to(S.duck.gain,on?.45:1,on?.15:.8);to(S.shipDuck.gain,on?.6:1,on?.15:.7)}};
// Claude's own voices, spoken live. Four of them, shared out across the cast with their own pace.
const LIVE={odile:['rounded',.98],teo:['buttery',1.04],ines:['airy',1],bram:['buttery',.86],juno:['glassy',1.08],hesper:['rounded',.92],wick:['buttery',.94],otis:['buttery',.8],marge:['glassy',.94],ferris:['buttery',1.12],calla:['airy',.86],nell:['airy',1.04]};
export async function cast(v){if(v!=='claude'){liveOn=false;return true}try{live=live||await window.claude.use('tts')}catch{live=null}liveOn=!!live;return liveOn}
export const busy=()=>liveBusy;
export function speak(k,who,text){hush();
  if(liveOn&&mix.voices>0){const[voice,rate]=LIVE[who]||['rounded',1],me=++turn;liveBusy=true;duck(true);live.speak(text,{voice,rate,language:'en'}).catch(e=>{if(e&&/rate|grant/.test(e.code||''))liveOn=false}).finally(()=>{if(turn===me){liveBusy=false;duck(false)}});return .6}
  const b=VB[k];if(!A||!b)return 0;const s=A.createBufferSource(),an=A.createAnalyser();an.fftSize=512;s.buffer=b;s.connect(an);an.connect(S.vin);s.start(A.currentTime+.1);cur={s,an,d:new Uint8Array(512)};duck(true);s.onended=()=>{if(cur&&cur.s===s){cur=null;duck(false)}};return b.duration+.1}
export function hush(){turn++;if(liveBusy){liveBusy=false;try{live.stop()}catch{}duck(false)}if(cur){const s=cur.s;cur=null;try{s.stop()}catch{}duck(false)}}
export function mouth(){if(liveBusy)return .3+.5*Math.abs(Math.sin(performance.now()/90)*Math.sin(performance.now()/310));if(!cur)return 0;cur.an.getByteTimeDomainData(cur.d);let m=0;for(const x of cur.d)m=Math.max(m,Math.abs(x-128));return Math.min(1,m/55)}
// 1 = clear, 0 = too far away to hear. Distance is softness, not noise.
export function signal(x,talking){if(!A)return;to(S.vlp.frequency,1100+12900*x*x,.2);to(S.vin.gain,.06+.86*x,.2);to(S.static.gain,talking?.03*(1-x):0,.2)}
