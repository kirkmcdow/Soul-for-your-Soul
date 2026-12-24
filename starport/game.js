// StarPort. The flying is in flight() below; every number that changes the feel is in FEEL.
import * as THREE from './three.js';
import {buildWorld,SUN} from './world.js';
import {buildCockpit} from './cockpit.js';
import {IN,HL,RIB0,RIBD,DOCK} from './harbor.js';
import {PEOPLE,CHATTER,HELLO,AGAIN,AFTER,NEWS,BUZZED,EVENTS,NOTICED,SCENES,CALENDAR,key} from './people.js';
import * as snd from './sound.js';
import {buildArgent,PAD} from './argent.js';
import {buildViridian} from './viridian.js';
import {makePilot} from './pilot.js';

const $=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),D=Math.PI/180;
const ease=(dt,k)=>1-Math.exp(-k*dt);
const touch=matchMedia('(pointer:coarse)').matches,test=location.hash==='#test';

// turn = top turn rate (deg/s) · snap = how fast she answers · grip = how fast her path follows her nose · push = acceleration
const FEEL={nimble:{turn:74,snap:5.5,grip:5,push:1.7,bank:.62},balanced:{turn:56,snap:3.1,grip:2.5,push:.95,bank:.56},heavy:{turn:38,snap:1.6,grip:1.15,push:.5,bank:.44}};
const OPT={weight:['Ship',{nimble:'Nimble',balanced:'Balanced',heavy:'Heavy'}],turn:['Steer with',{on:'The phone',off:'My thumb'}],assist:['Helping hand',{on:'On',off:'Off'}],pull:['Drag up',{up:'Nose up',down:'Nose down'}],motion:['Cabin motion',{full:'Full',calm:'Calm'}],view:['On foot',{behind:'Behind me',eyes:'My eyes'}],words:['Language',{rough:'Grown-up',family:'Family'}]};
const set={weight:'balanced',assist:'on',turn:'on',sens:8,pull:'up',motion:matchMedia('(prefers-reduced-motion:reduce)').matches?'calm':'full',view:'behind',words:'rough',mix:{radio:70,people:75,music:45,ship:45,place:60}};
try{const o=JSON.parse(localStorage.getItem('first-flight')||'{}');if(o.v!==2)delete o.turn;for(const k in set)if(OPT[k]&&OPT[k][1][o[k]])set[k]=o[k];if(o.sens>=1&&o.sens<=20)set.sens=+o.sens;if(o.mix){for(const k in set.mix)if(o.mix[k]>=0&&o.mix[k]<=100)set.mix[k]=+o.mix[k]}else if(o.music==='off')set.mix.music=0}catch{}

// --- screen. If a phone is locked upright, the picture turns so it is right when you hold it sideways.
const stage=$('stage');let W=0,H=0,turned=false;
const local=e=>turned?{x:e.clientY,y:innerWidth-e.clientX}:{x:e.clientX,y:e.clientY};
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}catch{$('go').textContent="This browser can't show 3D";throw new Error('no webgl')}
renderer.autoClear=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const small=touch||test;let pr=Math.min(devicePixelRatio||1,small?1.6:2);if(test)pr=1;
const cam=new THREE.PerspectiveCamera(62,2,1,45000),cam2=new THREE.PerspectiveCamera(62,2,.03,12);
const world=buildWorld(renderer,small),K=buildCockpit(world.env,small);world.scene.add(cam);
function size(){turned=touch&&innerHeight>innerWidth;W=turned?innerHeight:innerWidth;H=turned?innerWidth:innerHeight;stage.style.width=W+'px';stage.style.height=H+'px';stage.style.transform=turned?`translate(${H}px,0) rotate(90deg)`:'none';
  renderer.setPixelRatio(pr);renderer.setSize(W,H,false);cam.aspect=cam2.aspect=W/H;world.blink.material.uniforms.h.value=H*pr*.8;world.stars.material.uniforms.pr.value=pr*Math.max(1,H/500)}
addEventListener('resize',size);size();

// --- the ship
const S={p:DOCK.clone(),v:V(),yaw:0,pitch:0,yr:0,pr:0,roll:0,rv:0,q:new THREE.Quaternion(),speed:0,want:0,lever:0,power:0,on:false,t:0,acc:V(),head:V(),hv:V(),look:V(),bob:V(),bobv:V(),shake:0,hit:0,hd:V(0,0,-1),near:0,lit:1,puff:0,load:0,
  docked:true,lift:0,flown:0,out:false,auto:null,land:null,dip:0,hands:0,cruise:false,spin:0,sr:0,turned:0,gx:0,gy:0,gate:4,close:1e9,laps:0,idle:0,bumps:0,tunMax:0,inTun:false,fastTun:0,aim:null,target:null};
const input={x:0,y:0,held:false,twist:0,lx:0,ly:0,duo:false},keys={};
const TOP=700,spd=l=>TOP*(.10*l+.90*Math.pow(l,3.3)),unspd=v=>{let a=0,b=1;for(let i=0;i<18;i++){const m=(a+b)/2;spd(m)<v?a=m:b=m}return b<.002?0:b};
const fwd=V(),tmp=V(),tmp2=V(),n=V(),qh=new THREE.Quaternion(),qi=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),prev=V();
const angles=d=>[Math.atan2(-d.x,-d.z),Math.asin(clamp(d.y,-1,1))],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Every place you could stop has a zone round it. Head into one, at any speed, and she eases down and offers to land.
// Touch the thrust while you are in there and she leaves it to you.
function arrive(){let z=null,cap=1e9;if(!S.land&&S.flown>14&&!S.inTun){for(const w of Object.values(WORLDS)){const d=S.p.distanceTo(w.o.p)-w.o.r;if(d<2600){z=w;if(tmp.subVectors(w.o.p,S.p).normalize().dot(fwd)>.45)cap=Math.max(d>170?34:0,(d-420)*.36);break}}
    if(!z&&S.flown>25){const d=S.p.distanceTo(HOME);if(d<1700&&d>90&&tmp.subVectors(HOME,S.p).normalize().dot(fwd)>(S.zone===WHERE.home?.5:.9)){z=WHERE.home;cap=Math.max(26,(d-230)*.4)}}
    if(!z&&story.phase==='go'&&!isWorld(story.place)){const s=stopAt(story.place),d=S.p.distanceTo(story.place.p);if(d<1300&&tmp.subVectors(story.place.p,S.p).normalize().dot(fwd)>.6){z=WHERE.there;z.name=story.s.label;cap=Math.max(d>s?16:0,(d-s-30)*.42)}}}
  if(z!==S.zone){S.zone=z;if(z!==S.free)S.free=null}
  if(z&&z!==S.free&&!S.auto&&lid===null&&spd(S.lever)>cap){setLever(unspd(cap),true);if(S.told!==z){S.told=z;flash('Slowing for '+z.name)}}if(!z)S.told=null}
const WHERE={home:{name:'Halloway'},there:{name:''}};
function flight(dt){
  if(S.land){glide(dt);return}
  const F=FEEL[set.weight],slow=1-clamp((S.speed-8)/82,0,1),mt=F.turn*D*(1+.3*slow-.42*clamp((S.speed-120)/420,0,1)),mp=mt*.95,snap=F.snap*(1+.7*slow);
  // 1. what you asked for, as a turn rate
  let ty=0,tp=0,m=0;
  const kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);
  if(S.aim&&!kx&&!ky&&!input.x&&!input.y){if(S.target)S.aim.subVectors(S.target.p,S.p).normalize();const[a,b]=angles(S.aim),dy=wrap(a-S.yaw),dp=b-S.pitch,k=F.snap*.42;ty=clamp(dy*k,-mt,mt);tp=clamp(dp*k,-mp,mp);m=clamp(Math.hypot(dy,dp)*3,0,1);if(S.target&&S.p.distanceTo(S.target.p)<S.target.stop){S.aim=S.target=null}}
  else{if(kx||ky||input.x||input.y){S.aim=S.target=null;if(S.auto)handBack()}
    // steering follows the cockpit, even upside down
    const x0=kx||input.x,y0=(ky||input.y)*(set.pull==='down'&&!ky?-1:1),cs=Math.cos(S.spin),sn=Math.sin(S.spin),x=x0*cs-y0*sn,y=x0*sn+y0*cs;m=Math.min(1,Math.hypot(x,y));const c=m?Math.pow(m,1.55)/m:0;ty=-x*c*mt;tp=y*c*mp}
  if(wheel.on&&(wheel.yaw||wheel.pit)&&!S.auto){ty=clamp(ty+wheel.yaw*mt,-mt*2.1,mt*2.1);tp=clamp(tp+wheel.pit*mp,-mp*1.95,mp*1.95);m=Math.max(m,Math.hypot(wheel.yaw,wheel.pit));if(m>.14)S.aim=S.target=null}
  if(S.docked){ty=tp=0}
  if(S.auto&&!kx&&!ky&&!input.x&&!input.y){const o=S.auto,wp=route(o,tmp),d=S.p.distanceTo(o.p),[a,b]=angles(tmp.sub(S.p).normalize()),dy=wrap(a-S.yaw),dp=b-S.pitch,k=F.snap*.42,off=Math.hypot(dy,dp);
    if(!o.there){ty=clamp(dy*k,-mt,mt);tp=clamp(dp*k,-mp,mp)}
    // once there, turn to face what you came for
    else{const[a2,b2]=angles((o.p===HOME?tmp.set(0,0,0):tmp.copy(o.p)).sub(S.p).normalize());ty=clamp(wrap(a2-S.yaw)*k,-mt,mt)*.7;tp=clamp((b2-S.pitch)*k,-mp,mp)*.7}
    // brisk in the open, gentle at the end, and it slows for sharp turns
    const left=o.via?o.viaLeft+90:d-o.stop;o.v=o.there?0:clamp(left*.42+4,0,o.via?170:400)*clamp(1.25-off*.7,.28,1);if(!o.there&&d<o.stop+6){o.there=true;flash('Autopilot has arrived')}}
  // 2. a helping hand: lines you up when you are nearly there, and eases you off anything solid
  S.near=0;
  if(S.speed>4){tmp.copy(S.v).normalize();let worst=1,at=0;const far=.75+1.5/F.snap;for(const s of[.2,.45,.75,1.1,1.5]){const d=world.dist(tmp2.copy(S.p).addScaledVector(S.v,s*far));if(d<20&&(20-d)/20/(.55+s)>at){at=(20-d)/20/(.55+s);worst=s*far}}
    S.near=clamp(1-(world.dist(S.p)-4)/34,0,1);
    if(set.assist==='on'||S.auto){if(at>0){world.grad(tmp2.copy(S.p).addScaledVector(S.v,worst),n);n.addScaledVector(fwd,-n.dot(fwd));const[a,b]=angles(tmp.copy(fwd).addScaledVector(n,.8).normalize());const k=clamp(at*3,0,1.6);S.v.addScaledVector(n,clamp(at,0,1.4)*(40+S.speed*.55)*dt);ty+=clamp(wrap(a-S.yaw)*2,-1,1)*k*mt*.8;tp+=clamp((b-S.pitch)*2,-1,1)*k*mp*.8}
      const g=world.gates[S.gate].p,d=tmp.subVectors(g,S.p),L=d.length();d.normalize();const dot=d.dot(fwd);if(m>.02)S.hands=S.t;if(!S.auto&&S.t-S.hands>1.6&&dot>.975&&L>45&&L<950){const[a,b]=angles(d),k=clamp((S.t-S.hands-1.6)/2,0,1)*.6;ty+=clamp(wrap(a-S.yaw)*1.1,-.3,.3)*k;tp+=clamp((b-S.pitch)*1.1,-.3,.3)*k}}}
  // never lets you get lost
  if(S.p.length()>11500||tmp.set(-5600,-1300,-9200).distanceTo(S.p)<5600){const[a,b]=angles(tmp.copy(S.p).negate().normalize());ty=clamp(wrap(a-S.yaw),-mt,mt);tp=clamp(b-S.pitch,-mp,mp);event('far',60)}
  tp*=clamp((78*D-Math.sign(tp)*S.pitch)/(20*D),0,1);
  // 3. she takes a moment to answer: this is the weight
  const oy=S.yr;const settle=m<.05?1.35:1;S.yr+=(ty-S.yr)*ease(dt,snap*settle);S.pr+=(tp-S.pr)*ease(dt,snap*settle);
  S.puff+=(clamp(Math.abs(ty-S.yr)+Math.abs(tp-S.pr),0,1)-S.puff)*ease(dt,12);
  S.yaw=wrap(S.yaw+S.yr*dt);S.pitch=clamp(S.pitch+S.pr*dt,-80*D,80*D);
  // she leans into turns by herself, and levels by herself
  const rt=clamp(S.yr/(F.turn*D),-2,2)*F.bank;S.rv+=((rt-S.roll)*F.snap*5.5-S.rv*Math.sqrt(F.snap)*3.1)*dt;S.roll+=S.rv*dt;
  // two thumbs, twisted: she rolls as long as you hold the twist, then finds level again
  const kr=(keys.KeyQ?1:0)-(keys.KeyE?1:0),tw=S.docked?0:kr||input.twist,rmax=(set.weight==='nimble'?285:set.weight==='heavy'?165:225)*D;
  if(tw||input.duo){S.sr+=(Math.sign(tw)*Math.pow(Math.abs(tw),1.25)*rmax-S.sr)*ease(dt,F.snap*1.9);if(Math.abs(tw)>.25&&!S.rolling){S.rolling=true;snd.play('roll',.55,.9+Math.random()*.2)}}
  else{S.rolling=false;const goal=Math.round((S.spin+wheel.lean+S.sr*.30)/6.28319)*6.28319-wheel.lean;S.sr+=((goal-S.spin)*13-S.sr*7.2)*dt;if(Math.abs(goal-S.spin)<.004&&Math.abs(S.sr)<.02){S.spin=goal-Math.round(goal/6.28319)*6.28319;S.sr=0;S.turned=0}}
  S.spin+=S.sr*dt;S.turned+=S.sr*dt;if(Math.abs(S.turned)>5.4){S.turned=0;did('roll')}
  S.q.setFromEuler(e.set(S.pitch,S.yaw,S.roll+S.spin,'YXZ'));fwd.set(0,0,-1).applyQuaternion(S.q);
  // 4. engines, then momentum
  if((keys.KeyW||keys.KeyS)&&S.auto)handBack();if(keys.KeyW||keys.KeyS)S.free=S.zone;if(keys.KeyW)setLever(S.lever+dt*.42);if(keys.KeyS)setLever(S.lever-dt*.6);arrive();
  if(S.docked){S.v.set(0,0,0);S.speed=S.want=0;S.near=0;if((S.lever>.04||S.auto)&&S.power>=1)undock();return}
  S.flown+=dt;if(S.lift>0)S.lift-=dt;world.harbor.open=Math.min(1,world.harbor.open+dt*1.6);
  if(S.auto){S.want=S.auto.v*S.power;if(lid===null)setLever(unspd(S.want),true)}else S.want=spd(S.lever)*S.power;const dv=(S.want-S.speed)*ease(dt,S.zone&&S.zone!==S.free&&S.want<S.speed?4:F.push*(S.want<S.speed?1.25:1));const a=clamp(dv,-(95+S.speed*1.6)*dt,(38+F.push*42+S.speed*.75)*dt);S.speed+=a;S.load+=(clamp(a/dt/60,0,1)-S.load)*ease(dt,5);
  prev.copy(S.v);S.v.lerp(tmp.copy(fwd).multiplyScalar(S.speed),ease(dt,F.grip));if(S.speed<.4&&S.v.length()<.4)S.v.set(0,0,0);
  {const k=Math.min(8,Math.ceil(S.v.length()*dt/5)||1);for(let i=0;i<k;i++){S.p.addScaledVector(S.v,dt/k);if(k>1&&world.dist(S.p)<4.5)break}}if(S.lift>0)S.p.y+=dt*3.2*Math.sin(clamp(S.lift/2.2,0,1)*Math.PI);
  // 5. bump: shove, don't punish
  const d=S.lift>0?99:world.dist(S.p);if(d<4.5){world.grad(S.p,n);S.p.addScaledVector(n,4.5-d);const vn=S.v.dot(n);if(vn<0){S.v.addScaledVector(n,-1.5*vn);const f=clamp(-vn/70,.12,1);if(S.hit<.35){S.shake=Math.max(S.shake,f);snd.thud(f);try{navigator.vibrate&&navigator.vibrate(f*90|0)}catch{}if(f>.3){S.bumps++;event(S.bumps>1?'bump2':'bump',25)}}S.hit=1;S.hd.copy(n).negate().applyQuaternion(qi.copy(S.q).invert());
      const[a2,b2]=angles(tmp.copy(fwd).addScaledVector(n,.55).normalize());S.yaw+=wrap(a2-S.yaw)*.35;S.pitch+=(b2-S.pitch)*.35;S.speed*=1-f*.35;S.aim=S.target=null}}
  S.hit=Math.max(0,S.hit-dt*1.6);
  tmp.subVectors(S.v,prev).divideScalar(dt).applyQuaternion(qi.copy(S.q).invert());S.acc.lerp(tmp.clampLength(0,220),ease(dt,9));
  if(input.held||kx||ky||S.speed>12||story.phase)S.idle=0;else S.idle+=dt;if(S.idle>11){S.idle=-90;event('idle',90)}
}

function gates(){const g=world.gates[S.gate],r=tmp.subVectors(S.p,g.p),a=r.dot(g.n),b=tmp2.copy(r).addScaledVector(S.v,-DT).dot(g.n);
  // miss a gate and the next one simply lights up. You never have to go back.
  const far=r.length();S.close=Math.min(S.close,far);const missed=S.close<560&&far>S.close+110;
  if((a>=0&&b<0&&far<300)||far<20||missed){S.close=1e9;if(far<42){g.flash=1;snd.gate()}S.gate=(S.gate+1)%world.gates.length;if(S.gate===4){S.laps++;event('lap',420)}}
  world.gates.forEach((g,i)=>{const on=i===S.gate,nx=i===(S.gate+1)%world.gates.length,k=on?1.9+.6*Math.sin(S.t*4):nx?.55:.14;g.ringM.material.color.setRGB(k*.95+g.flash*2,k*.46+g.flash*1.2,k*.08+g.flash*.5);g.veil.material.opacity=on?.10+.05*Math.sin(S.t*4):g.flash*.5});
  const inn=Math.hypot(S.p.x,S.p.y)<IN&&Math.abs(S.p.z)<HL;if(inn){S.inTun=true;S.tunMax=Math.max(S.tunMax,S.speed)}else if(S.inTun){S.inTun=false;did('tunnel');if(!S.out){S.out=true;event('out',5)}else if(!story.name){if(S.tunMax>150){S.fastTun++;event(S.fastTun>1?'tunnelFast2':'tunnelFast',30)}else if(S.tunMax>20)event('tunnelSlow',400)}S.tunMax=0}}

// The way round. Straight there if it is clear, out through the harbor mouth if you are inside,
// and wide of the station if it is in the way.
const HOME=V(0,6,640),q1=V();
function route(o,out){const p=S.p,inside=Math.hypot(p.x,p.y)<IN+4&&Math.abs(p.z)<HL+40;o.via=false;
  if(inside){o.side=o.side||(Math.cos(S.yaw)>0?-1:1);o.via=true;out.set(0,2,o.side*(HL+110));o.viaLeft=p.distanceTo(out);return out}
  o.side=0;q1.subVectors(o.p,p);const L=q1.length();q1.divideScalar(L);const t=clamp(-p.dot(q1),0,L);out.copy(p).addScaledVector(q1,t);const c=out.length();
  if(t>1&&t<L-1&&c<640){if(c<1)out.set(1,.3,0);out.normalize().multiplyScalar(800);o.via=true;o.viaLeft=p.distanceTo(out)+300;return out}
  return out.copy(o.p)}
function engage(p,stop,name){S.aim=S.target=null;S.auto={p,stop,name,v:S.speed,there:false,side:0};S.cruise=true;paintAuto();flash('Autopilot: '+name)}
function handBack(){S.auto=null;setLever(unspd(S.speed),true);paintAuto()}
// landing is hers to do: a smooth glide down to the berth
function land(){S.cruise=false;const s=S.land={t:0,a:S.p.clone(),yaw:S.yaw,pitch:S.pitch,v:S.v.clone()};S.auto=S.aim=S.target=null;world.pad=false;s.b=S.p.z>DOCK.z+60?V(0,16,DOCK.z+170):V(S.p.x*.3,20,S.p.z);s.T=clamp(S.p.distanceTo(DOCK)/62,7,17);paintAuto();snd.click();flash('Landing at Halloway')}
function glide(dt){const s=S.land,T=s.T;s.t+=dt;const u=clamp(s.t/T,0,1),k=u*u*(3-2*u),i=1-k;prev.copy(S.p);
  q1.copy(s.a).addScaledVector(s.v,Math.min(s.t,T)*.55*(1-u));tmp.copy(q1).multiplyScalar(i*i*i).addScaledVector(s.b,3*i*i*k).addScaledVector(tmp2.set(0,9,DOCK.z+26),3*i*k*k).addScaledVector(DOCK,k*k*k);S.p.copy(tmp);
  S.v.subVectors(S.p,prev).divideScalar(dt);S.speed=S.v.length();S.want=S.speed;S.yr=S.pr=0;S.yaw=wrap(s.yaw-wrap(s.yaw)*clamp(k*1.25,0,1));S.pitch=s.pitch*(1-k)-.05*Math.sin(k*3.14);S.roll*=.96;S.spin*=.94;S.sr=0;setLever(unspd(S.speed*(1-u)),true);
  S.q.setFromEuler(e.set(S.pitch,S.yaw,S.roll+S.spin,'YXZ'));world.harbor.open=1-clamp((u-.88)/.12,0,1);S.acc.multiplyScalar(.94);S.load=.15;S.near=0;S.puff=u>.75&&Math.random()<.04?.7:S.puff*.9;
  if(u>=1){S.land=null;S.docked=true;S.p.copy(DOCK);S.yaw=S.pitch=S.roll=S.spin=0;S.v.set(0,0,0);S.speed=0;setLever(0,true);world.pad=true;S.inTun=true;S.tunMax=0;S.gate=4;S.close=1e9;snd.play('release',.5,.8);S.shake=Math.max(S.shake,.3);event('home',1);try{navigator.vibrate&&navigator.vibrate(60)}catch{}}}

function undock(){S.docked=false;S.lift=2.2;world.pad=false;snd.play('release',.8);S.shake=Math.max(S.shake,.32);hint('');try{navigator.vibrate&&navigator.vibrate([30,60,20])}catch{}setTimeout(()=>world.pad=true,9000)}

// --- people
// The radio. Where you are decides who you can hear, and voices fade as you leave them behind.
const radio={q:[],cur:null,until:0,gap:9,last:{},sig:1,home:null,plays:new Map(),mouth:0},met={},buzz={},flags={};
const said=x=>{const w=x[0],[a,b]=x.slice(1).flat(),t=set.words==='family'&&b||a;return{w,t,k:key(w,t)}};
const say=(lines,front,home)=>{const l=lines.map(x=>({...said(x),home}));front?radio.q.unshift(...l):radio.q.push(...l);if(snd.ready())radio.q.slice(0,3).forEach(x=>snd.fetchVoice(x.k))};
const clearChat=()=>{radio.q=radio.q.filter(l=>l.story)};
function event(k,cool){const t=radio.last[k];if(t!==undefined&&S.t-t<cool)return;if(story.busy())return;
  // people get to finish their stories; only control may cut in
  if(k!=='ready'&&k!=='out'&&k!=='far'&&(radio.cur||radio.q.length))return;radio.last[k]=S.t;clearChat();say(EVENTS[k])}
let zoneAt=0,zoneNow='port';
function zone(){if(S.t<zoneAt)return zoneNow;zoneAt=S.t+.7;let n=0;for(const r of world.rocks)if(r.p.distanceToSquared(S.p)<72900)n++;
  return zoneNow=S.p.distanceTo(world.big.p)<640?'freight':S.p.length()<680?'port':n>=5?'rocks':'open'}
const news=NEWS.map(n=>({...n})),since={};
function chat(){const z=zone();
  // the bigger story comes first when it is ready; after a while it reaches you wherever you are
  const i=news.findIndex(n=>flags.nineLit&&n.l.some(x=>/^(Nine and ten|Corrigan nine)/.test(x[1]))?false:n.need?flags[n.need]&&S.t-since[n.need]>n.since:S.flown>n.after&&(n.z===z||n.z==='open'||S.flown>n.after+70));
  if(i>=0){const n=news.splice(i,1)[0];if(n.fx==='dark')world.eleven.lit=0;say(n.l,false,n.z===z?z:'open');radio.q.forEach(l=>l.news=n);return}
  const old=flags.hesperFriend||flags.wickFriend,c=[...CHATTER[z].filter(x=>!(old&&x[0][1].includes('container'))).map(x=>[x,z,0]),...(z==='open'||z==='port'?[]:CHATTER.open.map(x=>[x,'open',.6]))];let best=null,bs=1e9;for(const[x,h,b]of c){const v=(radio.plays.get(x)||0)+b+Math.random()*.5;if(v<bs){bs=v;best=[x,h]}}
  radio.plays.set(best[0],(radio.plays.get(best[0])||0)+1);say(best[0],false,best[1])}
// the running screen: words arrive as they are said, and older lines scroll up and away
const comm=$('comm'),tape=comm.querySelector('.tape');let line=null,lastWho='',quietAt=0;
function run(n){if(n.w==='you')return;const P=PEOPLE[n.w];if(lastWho!==n.w){const h=document.createElement('b');h.textContent=P.name;tape.append(h);lastWho=n.w}const p=document.createElement('p');tape.append(p);line={n,p,words:n.t.split(' '),k:0};while(tape.children.length>16)tape.firstChild.remove()}
function type(){if(line){const u=clamp((S.t-line.n.at-.1)/(line.n.len*.94),0,1),k=radio.cur===line.n?Math.ceil(u*line.words.length):line.words.length;if(k!==line.k){line.k=k;line.p.textContent=line.words.slice(0,k).join(' ')}if(radio.cur!==line.n)line=null;quietAt=S.t+7}
  const o=radio.cur&&radio.cur.w!=='you'?.45+.55*radio.sig:S.t<quietAt?.8:.38;comm.style.opacity=o;const y=Math.max(0,tape.offsetHeight-tape.parentElement.clientHeight);type.y=(type.y||0)+(y-(type.y||0))*Math.min(1,DT*5);tape.style.transform=`translateY(${-type.y}px)`}
function people(dt){
  for(const s of GR.inside?[]:[...world.ships,world.big]){if(!s.who)continue;const d=S.p.distanceTo(s.p),b=s===world.big,m=met[s.who]||(met[s.who]={n:0,t:-99,near:false});
    if(d<(b?430:200)&&!m.near&&S.flown>12&&!radio.cur&&!radio.q.length){m.near=true;if(S.t-m.t>45&&!story.busy()&&radio.q.length<2&&!(radio.cur&&radio.cur.greet)){m.t=S.t;s.flash=1.4;const w=s.who;let t=null;
        if(w==='hesper'&&flags.hesperFriend&&!m.a){m.a=1;t=AFTER.hesperFriend}else if(w==='hesper'&&flags.wickFriend&&!m.a){m.a=1;t=AFTER.hesperKept}else if(w==='wick'&&flags.wickFriend&&!m.a){m.a=1;t=AFTER.wickFriend}else if(w==='wick'&&flags.hesperFriend&&!m.a){m.a=1;t=AFTER.wickCrossed}else if(!m.n)t=HELLO[w];else if(m.n===1)t=AGAIN[w];
        if(t){clearChat();say([[w,t]],true);radio.q[0].greet=true}m.n++}}if(d>(b?800:520))m.near=false;
    if(d<(b?90:21)&&BUZZED[s.who]&&tmp.subVectors(S.v,s.vel).length()>120&&!(S.t-buzz[s.who]<60)){buzz[s.who]=S.t;s.flash=1.6;S.shake=Math.max(S.shake,.25);if(!story.busy()&&!radio.cur)say([[s.who,BUZZED[s.who]]])}
    // everyone makes a sound as they go by
    if(!b){if(d<46&&!s.passed&&tmp.subVectors(S.v,s.vel).length()>45){s.passed=true;qi.copy(S.q).invert();const x=tmp.subVectors(s.p,S.p).applyQuaternion(qi).x;snd.play('pass',.55,.85+Math.random()*.3,clamp(x/40,-.5,.5))}if(d>140)s.passed=false}}
  // strength of whoever is talking
  const l=radio.cur;let want=1;if(l&&l.home){const z=zone();want=l.home===z?1:l.home==='open'?(z==='port'?.35:.86):0;want*=.93+.07*Math.sin(S.t*.9)}
  radio.sig+=(want-radio.sig)*ease(dt,want<radio.sig?.38:2.2);snd.signal(l?radio.sig:1,!!l);const box=$('radio');if(l)box.style.opacity=GR.mode==='foot'?.35+.65*radio.sig:0;type();
  if(l&&l.home&&radio.sig<.16){snd.hush();if(l.news){news.unshift(l.news);radio.gap=14}radio.q=radio.q.filter(x=>!x.home);radio.until=0}
  if(S.t>radio.until&&!(l&&snd.busy())){
    if(l){radio.cur=null;box.style.opacity=0;radio.until=S.t+(radio.q.length?.28:0);if(l.done)l.done();if(!radio.q.length)radio.gap=5+Math.random()*9;radio.sig=radio.q.length?radio.sig:1}
    else if(radio.q.length){const n=radio.q[0];if(!n.asked){n.asked=S.t;n.ok=false;snd.fetchVoice(n.k).then(()=>n.ok=true)}
      if(n.ok||S.t-n.asked>1.6){radio.q.shift();radio.cur=n;if(!n.home)radio.sig=1;const P=PEOPLE[n.w],near=GR.mode==='foot'&&(/^(vera|tomas|ansel)$/.test(n.w)||/^pane(Bram|Teo|Calla|Juno)$/.test(story.name||'')),d=snd.speak(n.k,n.w,n.t,near);n.at=S.t;n.len=d||Math.max(2.3,n.t.length*.062+.9);if(GR.mode!=='foot')run(n);radio.until=S.t+(d?d+.22:Math.max(2.3,n.t.length*.062+.9));box.firstElementChild.textContent=n.w==='you'?'':P.name+', '+P.ship;box.lastElementChild.textContent=n.t;box.style.opacity=GR.mode==='foot'?.9:0;if(radio.q[0])snd.fetchVoice(radio.q[0].k)}}
    else if(S.power>=1&&S.flown>10&&!GR.mode&&!story.busy()&&(radio.gap-=dt)<0)chat()}
  radio.mouth=radio.cur?snd.mouth()||(.3+.3*Math.sin(S.t*14)):0;
}

// --- the story: invitations, places to go, choices that are remembered
const story={name:null,phase:null,s:null,t:0,place:null,due:CALENDAR.map(([n,t])=>({n,t})),busy(){return this.phase==='talk'||this.phase==='choose'}};
const PLACES={skiff:world.skiff,box:world.box,argent:world.moon,viridian:world.green};
function talk(lines,done){story.phase='talk';clearChat();lines.forEach((x,i)=>{const l={...said(x),story:true};if(i===lines.length-1)l.done=done;radio.q.push(l);snd.fetchVoice(l.k)})}
function scene(n){const s=SCENES[n];story.name=n;story.s=s;story.t=S.t;if(!s){story.name=story.phase=null;return}
  if(s.set){flags[s.set]=true;since[s.set]=S.t;if(s.set==='nellSafe')story.nell=S.t+45;for(const w of['hesper','wick'])if(met[w])met[w].t=-99,met[w].near=false}
  if(n==='nellGo')world.skiff.o.beacon.visible=true;
  if(s.set==='nineLit')world.moon.light.visible=true;
  if(s.set==='junoKept')world.green.o.material.uniforms.gold.value=1;
  if(n==='boxFound'){world.box.lights(true);world.wickShip.visible=true}
  if(s.ask){if(!s.quiet)snd.play('invite',.5,1,0,'voices');talk(s.ask,()=>{story.phase='choose';story.t=S.t;ask(s.choices)});return}
  const tl=()=>{if(s.hint)hint(s.hint);if(s.go){story.phase='go';story.place=PLACES[s.go];story.t=S.t;flash('Marked. Press Autopilot to go there.')}else if(s.until){story.phase='until';story.t=S.t}else{if(s.later)story.due.push({n:s.later[0],t:S.flown+s.later[1]});end()}};talk(s.say,tl);
  if(s.fx==='take')radio.q.filter(l=>l.story)[0].done=()=>{GR.A.take();snd.play('unseal',.9);S.shake=.08};
  if(s.fx==='mend')radio.q.filter(l=>l.story)[0].done=()=>{GR.A.mend();snd.play('bloom',.9)};
  if(s.fx==='lamp')radio.q.filter(l=>l.story)[1].done=()=>{GR.A.ignite();snd.play('lamp',.9);S.shake=.1}}
const end=()=>{story.name=story.phase=story.place=null;radio.gap=8};
function did(what){if(story.phase==='until'&&story.s.until===what){hint('');scene(story.s.then)}else if(what==='roll')event('roll',1e9)}
const askBox=$('ask');
function ask(ch){askBox.replaceChildren(...ch.map(([l,to])=>{const b=document.createElement('button');b.textContent=l;b.addEventListener('click',()=>{if(story.phase!=='choose')return;askBox.classList.remove('on');snd.click();scene(to)});return b}));askBox.classList.add('on');$('radio').style.opacity=GR.mode==='foot'?.85:0}
// one button for whatever makes sense here: land, or do the next thing in the story
const button=(id,t)=>{const b=$(id);if((b.dataset.t||'')!==t){b.dataset.t=t;if(t)b.textContent=t;b.classList.toggle('on',!!t)}};
let doing=0;const stopAt=p=>p.r>400?p.r+260:p===world.box?72:46;
const nearest=()=>Object.values(WORLDS).find(w=>S.p.distanceTo(w.o.p)<w.o.r+2600),isWorld=p=>Object.values(WORLDS).some(w=>w.o===p);
function act(){if(GR.mode)return groundAct();if(/^Auto-land on/.test($('act').dataset.t||''))return descend(nearest());if($('act').dataset.t==='Auto-land at Halloway'&&!S.land)return land();if(story.phase==='go'){const pl=story.place,s=story.s,box=pl===world.box;if(doing)return;doing=S.t+3.4;if(!S.auto)engage(pl.p,stopAt(pl),s.label);world.beam(pl.p,box?'#8fe3da':'#ffc65c',3.2);snd.play(box?'invite':'startup',.4,box?.7:1.25);if(box)world.box.lights(true);else setTimeout(()=>world.skiff.lights(true),2200)}else land()}
$('act').addEventListener('click',act);
function offer(){if(GR.mode){groundOffer();return}let t='';if(story.phase==='go'){if(!doing&&(isWorld(story.place)?nearest()&&nearest().o===story.place:S.p.distanceTo(story.place.p)<190))t=isWorld(story.place)?'Auto-land on '+story.s.label:story.s.act}
  if(!t&&story.phase!=='choose'&&!S.docked&&!S.land&&!doing&&nearest())t='Auto-land on '+nearest().name;
  if(!t&&story.phase!=='choose'&&!doing&&!S.docked&&!S.land&&S.flown>25&&(S.zone===WHERE.home||S.p.distanceTo(HOME)<760||(S.inTun&&S.p.z>DOCK.z+40)))t='Auto-land at Halloway';
  button('act',t);
  if(doing&&S.t>doing){doing=0;if(story.phase==='go')scene(story.s.then)}}
function plot(){offer();const s=story.s;
  if(story.phase==='choose'){const left=GR.mode?99:20-(S.t-story.t);askBox.style.opacity=clamp(left/3,0,1);if(left<0){$('radio').style.opacity=0;askBox.classList.remove('on');if(s.stay)scene(s.stay);else{if(s.missed)story.due.push({n:s.missed,t:S.flown+75});end()}}}
  if(story.phase==='until'&&S.t-story.t>s.within){hint('');s.else?scene(s.else):end()}
  if(flags.metVera||flags.metAnsel)story.due=story.due.filter(d=>!(flags.metVera&&/^nine/.test(d.n))&&!(flags.metAnsel&&d.n==='juno'));
  if(!GR.mode&&!story.phase&&!radio.cur&&!radio.q.length&&S.out){const i=story.due.findIndex(d=>d.t<S.flown);if(i>=0)scene(story.due.splice(i,1)[0].n)}
  // Nell goes back to work once you are out of sight
  if(story.nell&&S.t>story.nell&&S.p.distanceTo(world.skiff.p)>700){story.nell=0;const o=world.skiff.o;world.extra.splice(world.extra.indexOf(world.skiff),1);world.ships.push({who:'nell',o,t:.5,v:54,side:28,y:3,p:V(),vel:V(),r:9,flash:0})}
}

// --- Argent: down through the air, out of the ship, and back up again
const GR={A:null,mode:null,inside:false,t:0,look:null,w:{x:0,z:0,yaw:0,pitch:0,up:false,step:0,bob:0,v:0,rest:0},seen:{},fade:null},veil=$('veil');
const shade=(o,c)=>{veil.style.opacity=o;if(c)veil.style.background=c};
const mode=m=>{GR.mode=m;GR.t=0;stage.classList.toggle('foot',m==='foot')};
function descend(w=nearest()||WORLDS.argent){if(GR.mode||S.land)return;GR.W=w;S.auto=S.aim=S.target=null;S.cruise=false;paintAuto();hint('');if(story.phase==='go')end();stage.classList.add('down');GR.a=S.p.clone();GR.ay=S.yaw;GR.ap=S.pitch;S.spin=S.sr=0;mode('dive');snd.play('entry',.9);button('act','');
  if(!w.told&&!story.busy()){w.told=1;scene(w.land)}}
function enter(){const ac=renderer.autoClear,w=GR.W;if(!w.A){renderer.autoClear=true;w.A=w.build();renderer.autoClear=ac;renderer.setRenderTarget(null);w.ready(w.A)}
  GR.A=w.A;GR.inside=true;K.scene.environment=GR.A.env;K.sun.color.set(w.light);GR.A.wren.visible=false;cam.near=.12;cam.far=6000;cam.updateProjectionMatrix();snd.place(w.loop,w.vol)}
function leaveAir(){GR.inside=false;K.scene.environment=world.env;K.sun.color.set('#ffdcae');cam.near=1;cam.far=45000;cam.updateProjectionMatrix();snd.place(GR.W.loop,0)}
const bez=(o,a,b,c,d,u)=>{const i=1-u;return o.set(0,0,0).addScaledVector(a,i*i*i).addScaledVector(b,3*i*i*u).addScaledVector(c,3*i*u*u).addScaledVector(d,u*u*u)};
const GD=V(PAD.x,5.9,PAD.z),RA=V(0,46,60),RB=V(-120,150,-140),RC=V(-420,560,-420);
function pose(yaw,pitch,roll,dt){S.yr=wrap(yaw-S.yaw)/dt*.3;S.yaw=yaw;S.pitch=pitch;S.roll+=(roll-S.roll)*ease(dt,2);S.q.setFromEuler(e.set(S.pitch,S.yaw,S.roll,'YXZ'))}
function dip(mid){GR.fade={t:0,mid}} // a blink to black while you change places
function groundStep(dt){GR.t+=dt;const t=GR.t,m=GR.mode;people(dt);plot();
  if(m==='dive'){const u=clamp(t/6,0,1),k=u*u*u;q1.subVectors(GR.a,GR.W.o.p).normalize();prev.copy(S.p);S.p.copy(GR.a).lerp(q1.multiplyScalar(GR.W.o.r+30).add(GR.W.o.p),k);S.v.subVectors(S.p,prev).divideScalar(dt);S.speed+=(240-S.speed)*ease(dt,.8);const[a,b]=angles(tmp.subVectors(GR.W.o.p,S.p).normalize());pose(wrap(GR.ay+wrap(a-GR.ay)*clamp(u*2.4,0,1)),GR.ap+(b-GR.ap)*clamp(u*2.4,0,1),0,dt);S.shake=Math.max(S.shake,.16+u*.42);S.load=u;shade(clamp((u-.42)/.5,0,1),GR.W.hot);world.update(dt,cam);
    if(u>=1){enter();mode('glide');S.p.copy(GR.W.path[0]);S.speed=110}}
  else if(m==='glide'){const u=clamp(t/16,0,1),k=1-Math.pow(1-u,2.1);prev.copy(S.p);bez(S.p,...GR.W.path,GD,k);S.v.subVectors(S.p,prev).divideScalar(dt);S.speed=S.v.length();bez(tmp,...GR.W.path,GD,Math.min(1,k+.02));tmp.sub(S.p);const[a]=angles(tmp.normalize()),f=clamp((k-.86)/.14,0,1),yaw=wrap(a*(1-f*f*(3-2*f)));pose(k>.985?S.yaw*(1-ease(dt,3)):yaw,-.10+.10*k,clamp(wrap(yaw-S.yaw)*12,-.4,.4),dt);shade(clamp(1-t/2.2,0,1));S.shake=Math.max(S.shake,.3*(1-u)*(t<3?1:.25));S.load=.2;S.puff=u>.8&&Math.random()<.04?.7:S.puff*.9;
    if(u>=1){snd.play('release',.5,.8);S.shake=.32;S.v.set(0,0,0);S.speed=0;S.yaw=S.pitch=S.roll=0;S.acc.set(0,0,0);mode('down')}}
  else if(m==='down'){S.v.set(0,0,0);S.speed=0;S.load*=.95;S.puff*=.9;S.acc.multiplyScalar(.9);S.p.copy(GD);pose(0,0,0,dt)}
  else if(m==='rise'){const u=clamp(t/8,0,1),k=u*u*(1.4-.4*u);prev.copy(S.p);bez(S.p,GD,RA,RB,RC,k);S.v.subVectors(S.p,prev).divideScalar(dt);S.speed=S.v.length();bez(tmp,GD,RA,RB,RC,Math.min(1,k+.03));const[a,b]=angles(tmp.sub(S.p).normalize()),c=clamp(u*2.2-.25,0,1);pose(wrap(a*c),Math.min(b,.75)*c,clamp(wrap(a)*.35*c,-.35,.35),dt);S.shake=Math.max(S.shake,.12+u*.3);S.load=1;shade(clamp((u-.72)/.28,0,1),GR.W.hot);
    if(u>=1){leaveAir();q1.copy(GR.W.o.p).negate().normalize();S.p.copy(GR.W.o.p).addScaledVector(q1,GR.W.o.r+190);const[a2,b2]=angles(q1);S.yaw=a2;S.pitch=b2;S.roll=0;S.speed=96;S.v.copy(q1).multiplyScalar(96);S.acc.set(0,0,0);setLever(.5,true);stage.classList.remove('down');GR.mode=null;GR.up=1.6;button('act2','');S.hands=S.t;radio.gap=6}}
  if(GR.fade){const f=GR.fade;f.t+=dt;shade(f.t<.45?f.t/.45:clamp(1-(f.t-.6)/.6,0,1),'#050608');if(f.t>.45&&f.mid){f.mid();f.mid=null}if(f.t>1.25){GR.fade=null;shade(0)}}
  if(GR.mode==='foot')walk(dt);else body(dt);
  if(GR.inside)GR.A.fill=GR.mode==='foot',GR.A.hear=story.name&&story.name.startsWith('pane')?story.name.slice(4).toLowerCase():'',GR.A.update(dt,cam,radio.cur?radio.cur.w:'',radio.mouth);
  K.power(S.power,S.t);if(GR.mode!=='foot'&&++tick%4===0){const i=(tick/4)%3;if(i!==1)K.draw(i,{speed:S.speed,want:0,blips,who:radio.cur&&radio.cur.w!=='you'&&radio.cur.w,mouth:radio.mouth,t:S.t,dist:0,goal:GR.W.name,laps:S.laps})}
  const p=GR.mode==='foot'?0:GR.mode==='down'?.3:1;snd.engine(p,S.speed/240,S.load,0,S.puff,GR.mode==='glide'?.2:0,0,0)}
// one thumb: push to walk, sideways to turn. A second thumb looks around.
function walk(dt){const w=GR.w,A=GR.A,kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);let x=GR.fade?0:kx||input.x,y=GR.fade?0:ky||input.y;
  if(w.trip){if(GR.fade||(Math.abs(x)<.25&&Math.abs(y)<.25)){dash(dt);x=0;y=0;w.v=w.trip?w.trip.v:0}else w.trip=null}
  const trip=w.trip;if(!trip){w.turn=(w.turn||0)+(-Math.sign(x)*Math.pow(Math.abs(x),1.5)*1.9-(w.turn||0))*ease(dt,7);w.yaw=wrap(w.yaw+w.turn*dt);w.run=y>.93?Math.min(1,(w.run||0)+dt*.5):Math.max(0,(w.run||0)-dt*2);
  const sp=(Math.abs(y)<.05?0:Math.sign(y)*Math.pow(Math.abs(y),1.2))*(y<0?2.2:4.3+w.run*2.7);w.v+=(sp-w.v)*ease(dt,6)}const ox=trip?trip.ox:w.x,oz=trip?trip.oz:w.z;if(!trip)[w.x,w.z]=A.walk(w.x-Math.sin(w.yaw)*w.v*dt,w.z-Math.cos(w.yaw)*w.v*dt,w.up);const d=Math.hypot(w.x-ox,w.z-oz);
  const third=set.view==='behind',him=third&&pilot();if(third){const lk=wrap((w.orb||0));him.move(dt,w.v,w.turn,w.hand||0,clamp(lk,-1,1),w.pitch);if(Math.abs(w.v)>.5&&!GR.look)w.orb=(w.orb||0)*Math.exp(-dt*1.6)}
  w.step+=d;w.bob+=d*3.9;if(third?him.step:w.step>(trip?2.7:1.62)){w.step=0;snd.play(GR.W.step+(Math.random()*4|0),.20+.12*w.run,.92+Math.random()*.16,Math.sin(w.bob)>0?.15:-.15)}
  const f=A.floor(w.x,w.z,w.up);w.y=w.y===undefined?f:w.y+(f-w.y)*ease(dt,12);if(S.t>w.rest&&Math.abs(w.v)>.5)w.pitch*=Math.exp(-dt*.7);
  // when someone is talking to you, you look at them
  const wh=story.busy()?GR.W.face(story.name||''):null,dh=wh?Math.hypot(wh.x-w.x,wh.z-w.z):99,lean=wh&&dh<6&&Math.abs(w.v)<.6&&S.t>w.rest-3;
  if(lean){const y=Math.atan2(-(wh.x-w.x),-(wh.z-w.z))+(wh.pane?0:.10);w.yaw=wrap(w.yaw+wrap(y-w.yaw)*ease(dt,2.4));w.pitch+=((wh.pane?.02:-.12)-w.pitch)*ease(dt,2.4);if(wh.pane){const to=third?wh.near:wh.front;w.x+=(to.x-w.x)*ease(dt,2);w.z+=(to.z-w.z)*ease(dt,2)}}w.hand=lean&&wh.pane?1:0;w.lean=(w.lean||0)+((lean&&!wh.pane?1:0)-(w.lean||0))*ease(dt,1.6);
  const am=Math.min(1,Math.abs(w.v)/4)*(set.motion==='calm'?.25:1);S.shake=Math.max(0,S.shake-dt*1.7);if(third){const L=w.lean,bh=lean&&wh.pane?1:0;w.near=(w.near||0)+(Math.max(L,bh)-(w.near||0))*ease(dt,1.8);const cy=wrap(w.yaw+(w.orb||0));w.cy=w.cy===undefined?cy:wrap(w.cy+wrap(cy-w.cy)*ease(dt,GR.look?14:trip?3.4:5.2));const n=w.near,out=mixn(2.75+Math.min(1.1,Math.abs(w.v)*.08),1.35,n),sh=mixn(.42,.62,n),h=1.62+Math.sin(w.bob)*.012*am,cp=clamp(w.pitch,-.9,.75),hx=w.x+Math.cos(w.cy)*sh,hz=w.z-Math.sin(w.cy)*sh,bx=Math.sin(w.cy)*Math.cos(cp-.10),bz=Math.cos(w.cy)*Math.cos(cp-.10),by=-Math.sin(cp-.10);
      // never let a wall come between you
      let k=out;const bad=t=>{const X=hx+bx*t,Z=hz+bz*t,Y=w.y+h+by*t;if(Y<A.floor(X,Z,w.up)+.28)return true;if(w.up)return Math.hypot(X,Z+212)<3.1;for(const B of A.blocks)if(B[2]>1&&Math.hypot(X-B[0],Z-B[1])<B[2]+.12)return true;return A.solid?A.solid(X,Y,Z):false};for(let t=.3;t<=out;t+=.18)if(bad(t)){k=Math.max(.35,t-.25);break}w.cd=w.cd===undefined?k:k<w.cd?w.cd+(k-w.cd)*ease(dt,18):w.cd+(k-w.cd)*ease(dt,2.6);
      cam.position.set(hx+bx*w.cd,w.y+h+by*w.cd,hz+bz*w.cd);cam.quaternion.setFromEuler(e.set(cp,w.cy,-w.turn*.010,'YXZ'));him.g.position.set(w.x,w.y,w.z);him.g.rotation.y=w.yaw+Math.PI;him.g.visible=w.cd>.55;A.eye=eyeV.set(w.x,w.y+1.6,w.z);A.lamp=lampV.copy(cam.position).lerp(A.eye,.35)}
    else{if(GR.him)GR.him.g.visible=false;A.eye=A.lamp=null;cam.position.set(w.x+Math.cos(w.yaw)*Math.sin(w.bob/2)*.022*am,w.y+1.66+Math.sin(w.bob)*.034*am+Math.sin(S.t*1.4)*.006,w.z-Math.sin(w.yaw)*Math.sin(w.bob/2)*.022*am);cam.quaternion.setFromEuler(e.set(w.pitch,w.yaw,-w.turn*.012,'YXZ'));}cam.fov+=((third?62:66)+(trip?Math.min(12,trip.v*.75):w.run*3)-w.lean*clamp(66-Math.atan(.62/Math.max(dh,1.2))*115,0,third?20:42)-cam.fov)*ease(dt,4);cam.updateProjectionMatrix()}
const mixn=(a,b,t)=>a+(b-a)*t,eyeV=V(0,0,0),lampV=V(0,0,0);
// one pilot, carried from world to world and lit by each world's own light
function pilot(){if(!GR.him){GR.him=makePilot()}const A=GR.A;if(GR.him.at!==A){GR.him.at=A;A.scene.add(GR.him.g);GR.him.mats.forEach(m=>{delete m.onBeforeCompile;delete m.customProgramCacheKey;if(A.dye)A.dye(m);m.needsUpdate=true})}return GR.him}
// --- the quickest clear way back to Wren, at a sprint
function wayBack(){const w=GR.w,A=GR.A,c=2,X0=-130,Z0=-240,nx=131,nz=191,id=(x,z)=>Math.round((z-Z0)/c)*nx+Math.round((x-X0)/c),px=i=>X0+(i%nx)*c,pz=i=>Z0+(i/nx|0)*c,ok=new Int8Array(nx*nz),free=i=>{if(!ok[i]){const x=px(i),z=pz(i),[a,b]=A.walk(x,z,false);ok[i]=Math.hypot(a-x,b-z)<.05?1:-1}return ok[i]>0};
  const near=(x,z)=>{let b=-1,d=1e9;const i=id(x,z);for(let q=-4;q<=4;q++)for(let p=-4;p<=4;p++){const j=i+q*nx+p;if(j<0||j>=nx*nz||!free(j))continue;const e=Math.hypot(px(j)-x,pz(j)-z);if(e<d){d=e;b=j}}return b},from=near(w.x,w.z),to=near(3.2,113.4);if(from<0||to<0)return null;
  const D=new Float32Array(nx*nz).fill(1e9),P=new Int32Array(nx*nz).fill(-1),Q=[[from,0]];D[from]=0;const N=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]],H=i=>Math.hypot(px(i)-px(to),pz(i)-pz(to))/c;
  const push=(i,f)=>{let k=Q.length;Q.push([i,f]);while(k){const p=(k-1)>>1;if(Q[p][1]<=Q[k][1])break;[Q[p],Q[k]]=[Q[k],Q[p]];k=p}},pop=()=>{const t=Q[0],l=Q.pop();if(Q.length){Q[0]=l;let k=0;for(;;){let a=k*2+1;if(a>=Q.length)break;if(a+1<Q.length&&Q[a+1][1]<Q[a][1])a++;if(Q[k][1]<=Q[a][1])break;[Q[k],Q[a]]=[Q[a],Q[k]];k=a}}return t};
  while(Q.length){const[i]=pop();if(i===to)break;const a=i%nx,b=i/nx|0;for(const[p,q,l]of N){const X=a+p,Z=b+q;if(X<0||Z<0||X>=nx||Z>=nz)continue;const j=Z*nx+X;if(!free(j)||(p&&q&&(!free(b*nx+X)||!free(Z*nx+a))))continue;const d=D[i]+l;if(d<D[j]){D[j]=d;P[j]=i;push(j,d+H(j))}}}
  if(P[to]<0&&from!==to)return null;let L=[];for(let i=to;i>=0;i=P[i])L.unshift([px(i),pz(i)]);L[0]=[w.x,w.z];L[L.length-1]=[3.2,113.4];
  // pull it straight, then round the corners
  const clear=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.7);for(let k=1;k<n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,[p,q]=A.walk(x,z,false);if(Math.hypot(p-x,q-z)>.05)return false}return true},O=[L[0]];for(let i=0;i<L.length-1;){let j=Math.min(L.length-1,i+60);while(j>i+1&&!clear(L[i],L[j]))j--;O.push(L[j]);i=j}
  L=O;for(let t=0;t<3;t++){const R=[L[0]];for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1],m=Math.min(.25,5/Math.max(.1,Math.hypot(b[0]-a[0],b[1]-a[1])));if(i)R.push([a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m]);if(i<L.length-2)R.push([b[0]+(a[0]-b[0])*m,b[1]+(a[1]-b[1])*m])}R.push(L.at(-1));L=R}
  const S0=[0];for(let i=1;i<L.length;i++)S0.push(S0[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return{L,S:S0,s:0,v:Math.max(0,w.v||0),len:S0.at(-1),i:0,ox:w.x,oz:w.z}}
const onWay=(t,s)=>{s=clamp(s,0,t.len);let i=t.i;while(i<t.S.length-2&&t.S[i+1]<s)i++;const k=(s-t.S[i])/Math.max(1e-4,t.S[i+1]-t.S[i]);return[t.L[i][0]+(t.L[i+1][0]-t.L[i][0])*k,t.L[i][1]+(t.L[i+1][1]-t.L[i][1])*k,i]};
function dash(dt){const w=GR.w,t=w.trip,left=t.len-t.s;t.v+=(Math.min(16,2.2+left*1.15)-t.v)*ease(dt,1.7);t.ox=w.x;t.oz=w.z;t.s+=t.v*dt;const[x,z,i]=onWay(t,t.s);t.i=i;[w.x,w.z]=GR.A.walk(x,z,false);const[a,b]=onWay(t,t.s+3+t.v*.35);
  if(Math.hypot(a-w.x,b-w.z)>.6){const y=wrap(Math.atan2(-(a-w.x),-(b-w.z))-w.yaw),y0=w.yaw;w.yaw=wrap(w.yaw+y*ease(dt,6));w.turn=wrap(w.yaw-y0)/dt*.5}w.run=1;w.pitch+=(0-w.pitch)*ease(dt,2);
  if(left<.4){w.trip=null;w.v=0;w.run=0;w.yaw=wrap(w.yaw)}}
function goBack(){const w=GR.w;if(GR.mode!=='foot'||GR.fade)return;snd.click();if(w.trip){w.trip=null;return}const run=()=>{const t=wayBack();if(!t){dip(()=>Object.assign(w,{x:3.2,z:113.4,y:undefined,v:0}));return}w.orb=0;w.trip=t};
  if(w.up)dip(()=>{Object.assign(w,{x:0,z:-201.5,yaw:Math.PI,pitch:0,up:false,y:undefined,cd:undefined,cy:undefined,v:0});run()});else run()}
// what you can do from where you are standing
const notice=k=>{GR.seen[k]=true;clearChat();radio.q.push({w:'you',t:NOTICED[k],k:'you-'+k});snd.click()};
const boardAt=b=>({x:0,z:120,r:7.6,l:!b&&'Board Wren',go:()=>dip(()=>{GR.A.wren.visible=false;mode('down');S.p.copy(GD);snd.play('startup',.4)})});
const argentSpots=()=>{const f=flags,s=GR.seen,b=story.busy();return GR.w.up?[
    {x:GR.A.tomas.g.position.x,z:GR.A.tomas.g.position.z,r:4.2,l:!b&&!f.nineLit&&!f.nineDark&&'Talk to him',go:()=>scene('tomas')},
    {x:-3.2,z:-206.4,r:3.2,l:!b&&'Go down',go:()=>dip(()=>{Object.assign(GR.w,{x:0,z:-201.5,yaw:Math.PI,pitch:0,up:false,y:undefined,cd:undefined,cy:undefined,orb:0,v:0})})},
    {x:3,z:-217.5,r:3,l:!b&&!s.view&&'Look out',go:()=>notice('view')}]:[
    {x:-6,z:-14,r:4.2,l:!b&&(!f.metVera?'Talk to her':f.nineLit&&!s.lit?'Talk to her':f.nineDark&&!s.dk?'Talk to her':''),go:()=>{if(!f.metVera)scene('vera');else if(f.nineLit){s.lit=1;scene('veraLit')}else{s.dk=1;scene('veraDark')}}},
    {x:0,z:-204,r:7,l:!b&&'Take the lift up',go:()=>dip(()=>{Object.assign(GR.w,{x:-2.6,z:-206.6,yaw:Math.PI-.25,pitch:-.06,up:true,y:undefined,cd:undefined,cy:undefined,orb:0,v:0});snd.play('hall',0)})},
    {x:16.6,z:1.2,r:3,l:!b&&!s.door&&'Look closer',go:()=>notice('door')},{x:-17.4,z:-.6,r:3,l:!b&&!s.boots&&'Look closer',go:()=>notice('boots')},{x:8,z:-26,r:3.2,l:!b&&!s.table&&'Look closer',go:()=>notice('table')},{x:-1,z:28,r:5,l:!b&&!s.shore&&'Watch the water',go:()=>notice('shore')},
    boardAt(b)]};
const viridianSpots=()=>{const f=flags,s=GR.seen,b=story.busy(),A=GR.A,a=A.ansel.g.position,P=A.panes,near=(k,n)=>({x:P[k].p.x,z:P[k].p.z,r:3.3,l:!b&&'Lay your hand on it',go:()=>scene(n)}),done=f.junoTook||f.junoKept;return[
    {x:a.x,z:a.z,r:4.2,l:!b&&(!f.metAnsel?'Talk to him':done&&!s.ans?'Talk to him':''),go:()=>{if(!f.metAnsel)scene('ansel');else{s.ans=1;scene(f.junoTook?'anselTook':'anselKept')}}},
    near('bram','paneBram'),near('teo','paneTeo'),near('calla','paneCalla'),{...near('juno','paneJuno'),r:4.4,l:!b&&f.metAnsel&&!done&&'Lay your hand on it'},
    {x:A.bench[0],z:A.bench[1],r:2.6,l:!b&&!s.ladder&&'Look closer',go:()=>notice('ladder')},{x:5.4,z:8.5,r:3,l:!b&&!s.pool&&'Look in the water',go:()=>notice('pool')},{x:A.foot.x,z:A.foot.z,r:3.4,l:!b&&A.taken&&!s.sapling&&'Look closer',go:()=>notice('sapling')},boardAt(b)]};
const facing=(re,o)=>n=>{for(const[k,f]of o)if(k.test(n))return f();return null};
const WORLDS={
  argent:{name:'Argent',o:world.moon,land:'argentLand',light:'#ffbf86',loop:'argent',vol:.42,step:'step',hot:'radial-gradient(ellipse at 50% 60%,#fff1d6,#ff9d55 45%,#7a2a18)',path:[V(520,190,700),V(250,60,430),V(6,34,205)],
    build:()=>buildArgent(renderer,small,world.glowTex),ready:A=>{if(flags.nineLit)A.lit=true},spots:argentSpots,face:facing(0,[[/^vera/,()=>GR.A.vera.g.position],[/^tomas/,()=>GR.A.tomas.g.position]]),
    marks:()=>{const f=flags;return GR.w.up?null:!f.metVera?[V(-6,7,-14),'Someone is there']:!f.nineLit&&!f.nineDark?[V(0,16,-205),'The tower']:[V(0,9,120),'Wren']}},
  viridian:{name:'Viridian',o:world.green,land:'viridianLand',light:'#fff0c4',loop:'viridian',vol:.5,step:'leaf',hot:'radial-gradient(ellipse at 50% 60%,#fbffe2,#9fe07a 45%,#0e4a2c)',path:[V(470,300,760),V(230,135,470),V(4,92,222)],
    build:()=>buildViridian(renderer,small,world.glowTex,world.green.tex),ready:A=>{if(flags.junoTook)A.take(1);if(flags.junoKept)A.mend(1);A.stand(!!flags.metAnsel)},spots:viridianSpots,
    face:facing(0,[[/^ansel/,()=>GR.A.ansel.g.position],[/^pane/,()=>{const w=radio.cur&&radio.cur.w;if(w==='ansel'||(story.name!=='paneJuno'&&/^pane(Take|Mend)/.test(story.name)))return GR.A.ansel.g.position;if(story.name==='paneJuno'&&story.phase==='choose')return GR.A.ansel.g.position;const p=GR.A.panes[story.name.slice(4).toLowerCase()];return p?Object.assign(p.p,{pane:1}):null}]]),
    marks:()=>{const f=flags;if(f.metAnsel&&!GR.A.atOld&&GR.w.z<8)GR.A.stand(true);return!f.metAnsel?[V(5.4,4.6,25.6),'Someone is there']:!f.junoTook&&!f.junoKept?[V(-3,9,-70),'The old tree']:[V(0,9,120),'Wren']}}};
const SPOTS=()=>GR.W.spots();
let here=null;
function groundOffer(){let t='',t2='';here=null;if(!GR.fade){if(GR.mode==='down'){t='Step outside';t2=story.busy()?'':'Take off'}else if(GR.mode==='foot'){let bd=1e9;for(const s of SPOTS()){const d=Math.hypot(GR.w.x-s.x,GR.w.z-s.z);if(s.l&&d<s.r&&d<bd){bd=d;here=s}}if(here)t=here.l}}const w=GR.w,far=GR.mode==='foot'&&!GR.fade&&story.phase!=='choose'&&(w.up||Math.hypot(w.x,w.z-120)>13);button('act',w.trip?'':t);button('act2',t2);button('back',GR.mode==='foot'&&w.trip?'Stop here':far?'Return to ship':'')}
function groundAct(){if(GR.fade)return;if(GR.mode==='down')dip(()=>{GR.A.wren.visible=true;Object.assign(GR.w,{x:5.6,z:114.5,yaw:.12,pitch:.05,up:false,y:undefined,v:0,cd:undefined,cy:undefined,orb:0,trip:null});mode('foot');if(!GR.taught){GR.taught=1;flash(touch?'One thumb walks and turns. A second thumb looks around him.':'Arrow keys to walk')}});else if(here)here.go()}
function groundAct2(){if(GR.mode==='down'&&!GR.fade){snd.play('release',.6);snd.play('entry',.5,1.1);mode('rise')}}
$('act2').addEventListener('click',groundAct2);$('back').addEventListener('click',goBack);
function groundMarks(){['mark','tag','aim'].forEach(i=>$(i).style.opacity=0);const pn=$('place');pn.style.opacity=0;if(GR.mode!=='foot'||story.busy())return;const g=GR.W.marks();if(!g)return;const d=Math.hypot(GR.w.x-g[0].x,GR.w.z-g[0].z);if(d>13&&!px(g[0],s2)){pn.textContent=g[1];pn.style.opacity=.85;pn.style.transform=`translate(${s2.x}px,${s2.y}px)`}}

// --- what your body feels
function body(dt){const calm=set.motion==='calm'?.25:1,a=S.acc;
  // the head is on a spring: acceleration pushes you into the seat, turns lean you outward
  tmp.set(clamp(-a.x*.00042,-.05,.05),clamp(-a.y*.0003,-.03,.03),clamp(-a.z*.0006,-.045,.06)).multiplyScalar(calm);
  S.hv.addScaledVector(tmp.sub(S.head),70*dt).multiplyScalar(Math.exp(-11*dt));S.head.addScaledVector(S.hv,dt);
  // eyes lead into the turn
  S.look.x+=(S.pr*.10*calm-S.look.x)*ease(dt,4.5);S.dip+=(clamp(-S.pr/(FEEL[set.weight].turn*D)*.8+(-S.pitch-.08)*.35,0,1)-S.dip)*ease(dt,2.6);S.look.y+=(S.yr*.15*calm-S.look.y)*ease(dt,4.5);S.look.z+=(-S.roll*.22-S.look.z)*ease(dt,6);
  S.shake=Math.max(0,S.shake-dt*1.7);const hum=(.00022+S.load*.0008+Math.pow(Math.min(1.5,S.speed/240),2)*.0007+S.near*S.speed*3e-6)*S.power*calm,k=S.shake*S.shake*.03*calm,t=S.t;
  const jx=(Math.sin(t*71)+Math.sin(t*113+1))*hum+Math.sin(t*47)*k,jy=(Math.sin(t*83+2)+Math.sin(t*127))*hum+Math.sin(t*59+1)*k;
  const br=Math.sin(t*1.5)*.0011;
  cam2.position.set(S.head.x+jx,S.head.y+jy+br-.044+S.dip*.085,S.head.z-S.dip*.05);const lk=input.duo||input.lx||keys.KeyJ||keys.KeyL?6:4.2;S.gy+=((keys.KeyJ?1.75:keys.KeyL?-1.75:input.lx)-S.gy)*ease(dt,lk);S.gx+=(input.ly-S.gx)*ease(dt,lk);
  qh.setFromEuler(e.set(S.look.x+S.gx-S.dip*.10+jy*.5+Math.sin(t*53)*k*.5,S.look.y+S.gy+jx*.5,S.look.z*Math.cos(S.gy)+Math.sin(t*41)*k*.8,'YXZ'));cam2.quaternion.copy(qh);
  cam.quaternion.copy(S.q).multiply(qh);cam.position.copy(S.p).add(tmp.copy(cam2.position).applyQuaternion(S.q));
  const fov=60+Math.min(24,Math.pow(S.speed/240,1.4)*9)*(calm<1?.3:1)+S.load*2*calm;cam.fov+=(fov-cam.fov)*ease(dt,3);cam2.fov=60+(cam.fov-60)*.45;cam.updateProjectionMatrix();cam2.updateProjectionMatrix();
  // plumb bob
  const bx=clamp(a.x*.011+S.rv*.35,-.9,.9),bz=clamp(a.z*.011,-.9,.9);S.bobv.x+=((bx-S.bob.x)*85-S.bobv.x*1.7)*dt;S.bobv.z+=((bz-S.bob.z)*85-S.bobv.z*1.7)*dt;S.bob.x+=S.bobv.x*dt;S.bob.z+=S.bobv.z*dt;K.bob.rotation.set(S.bob.z+jy*8,0,-S.bob.x+jx*8);
  // sunlight comes from a real place, so it sweeps the cabin as you turn
  qi.copy(S.q).invert();const sl=tmp.copy(GR.inside?GR.A.sun:SUN).applyQuaternion(qi);K.sun.position.copy(sl).multiplyScalar(4);S.lit+=((GR.inside?.85:world.sunlit(S.p))-S.lit)*ease(dt,9);K.sun.intensity=4.4*S.lit;
  K.glass.material.uniforms.s.value.copy(sl);K.glass.material.uniforms.k.value=S.lit;K.glass.material.uniforms.hit.value=S.hit;K.glass.material.uniforms.hd.value.copy(S.hd);K.scene.environmentRotation.setFromQuaternion(qi,'XYZ');K.scene.environmentIntensity=S.inTun?.7:1.5;K.ball.quaternion.copy(qi);
  // tunnel lamps slide over the dash as you pass under them
  if(S.inTun){const c=(S.p.z-RIB0)/RIBD,r=(Math.round(c)-c)*RIBD;K.lamp.position.copy(tmp2.set(-S.p.x*.04,2.0,r*.12).applyQuaternion(qi));K.lamp.intensity=7*Math.pow(1-Math.abs(r)/23.8,2)*clamp(S.speed/30,.25,1)+1.1}else K.lamp.intensity*=.8;
  world.dust.material.uniforms.o.value.copy(cam.position);world.dust.material.uniforms.v.value.copy(S.v).negate();world.dust.material.uniforms.k.value=clamp(S.speed/110,0,1.1)*(S.inTun?.3:1);
}

// --- overlays
const px=(p,out)=>{out.copy(p).project(cam);const b=tmp2.copy(p).sub(cam.position).applyQuaternion(qi.copy(cam.quaternion).invert()).z>0;out.x=(out.x*.5+.5)*W;out.y=(.5-out.y*.5)*H;return b};
const s2=V();
function overlays(){if(GR.mode){groundMarks();return}const flying=S.power>.95;
  const goal=story.phase==='go'?story.place:S.auto?S.auto:world.gates[S.gate],m=$('mark'),b=px(goal.p,s2);m.firstElementChild.setAttribute('fill',story.phase==='go'?'#8fe3da':'#ffc65c');
  const pn=$('place');if(story.phase==='go'&&!b&&S.p.distanceTo(goal.p)>60){pn.textContent=`${story.s.label} · ${Math.round(S.p.distanceTo(goal.p)/10)*10} m`;pn.style.opacity=.95;pn.style.transform=`translate(${s2.x}px,${s2.y}px)`}else pn.style.opacity=0;let x=s2.x,y=s2.y;const out=b||x<110||x>W-30||y<30||y>H*.74;if(flying&&out){let dx=x-W/2,dy=y-H*.42;if(b){dx=-dx;dy=-dy}const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const k=Math.min((W/2-115)/Math.abs(dx||1e-6),(H*.3)/Math.abs(dy||1e-6));m.style.opacity=.95;m.style.transform=`translate(${W/2+dx*k}px,${H*.42+dy*k}px) rotate(${Math.atan2(dy,dx)+Math.PI/2}rad)`}else m.style.opacity=0;
  let best=null,bd=520;for(const s of[...world.ships,world.big])if(s.who){const d=S.p.distanceTo(s.p)*(s===world.big?.6:1);if(d<bd&&!px(s.p,s2)&&s2.x>110&&s2.x<W-190&&s2.y>10&&s2.y<H*.68){bd=d;best=s}}
  const g=$('tag');if(best&&flying&&!radio.cur){px(best.p,s2);g.textContent=`${PEOPLE[best.who].name} · ${PEOPLE[best.who].ship}`;g.style.opacity=.92;g.style.transform=`translate(${s2.x+14}px,${s2.y-26}px)`}else g.style.opacity=0;
  const a=$('aim');if(S.aim){px(tmp.copy(cam.position).addScaledVector(S.aim,800).clone(),s2);a.style.opacity=.85;a.style.transform=`translate(${s2.x}px,${s2.y}px)`}else a.style.opacity=0;
}
let tick=0;const blips=[];
function screens(){tick++;if(tick%4===0){const i=(tick/4)%3;if(i===1){blips.length=0;qi.setFromAxisAngle(tmp.set(0,1,0),-S.yaw);const f=(p,k,r)=>{tmp.subVectors(p,S.p);if(tmp.lengthSq()>640000)return;tmp.applyQuaternion(qi);blips.push({x:tmp.x,y:tmp.y,z:tmp.z,k,r})};world.rocks.forEach(r=>f(r.p,'rock',r.r));world.ships.forEach(s=>f(s.p,'ship'));tmp.subVectors(world.gates[S.gate].p,S.p).clampLength(0,560).add(S.p);f(tmp.clone(),'gate')}
    K.draw(i,{speed:S.speed,want:S.want,blips,who:radio.cur&&radio.cur.w,mouth:radio.mouth,t:S.t,dist:S.p.distanceTo((story.phase==='go'?story.place:world.gates[S.gate]).p),goal:story.phase==='go'?'To '+story.s.label:'',laps:S.laps})}}

// --- the phone as a yoke. Turn it to steer, turn it hard to roll right over, tip it forward for thrust, back to brake.
const wheel={on:false,a:0,zero:null,lean:0,roll:0,seen:0,tip:0,level:null,yaw:0,pit:0,want:false,real:-1e9};
const apple=/iP(hone|ad|od)/.test(navigator.userAgent);
// some phones only offer the other sensor; the same tilt can be read from that
function feelAngle(ev){if(ev.beta===null||ev.gamma===null||performance.now()-wheel.real<900)return;const b=ev.beta*D,c=ev.gamma*D;feel({flip:1,accelerationIncludingGravity:{x:-Math.cos(b)*Math.sin(c)*9.8,y:Math.sin(b)*9.8,z:Math.cos(b)*Math.cos(c)*9.8}})}
function feel(ev){const g=ev.accelerationIncludingGravity;if(!g||g.x===null||g.x===undefined||(!g.x&&!g.y&&!g.z))return;wheel.seen=performance.now();if(!ev.flip)wheel.real=wheel.seen;
  // whenever the sensor wakes up, steering switches to the phone
  if(!wheel.on&&wheel.want){wheel.on=true;wheel.zero=wheel.level=null;$('level').classList.toggle('hide',!S.on);tiltSays();if(S.on)flash('Tilt steering is on')}
  const s=apple&&!ev.flip?-1:1,o=((screen.orientation&&screen.orientation.angle)??window.orientation??0)*D+(turned?Math.PI/2:0),x=g.x*s,y=g.y*s;
  // which way is up, as the screen sees it
  const rt=x*Math.cos(o)-y*Math.sin(o),up=x*Math.sin(o)+y*Math.cos(o),flat=Math.hypot(rt,up)/9.8;wheel.tip+=(Math.atan2(g.z*s,Math.hypot(rt,up))-wheel.tip)*.35;if(flat<.22)return;const a=Math.atan2(-rt,up);wheel.a+=wrap(a-wheel.a)*(flat<.4?.08:.3)}
function steerWheel(dt){if(!wheel.on||performance.now()-wheel.seen>1500){wheel.lean=wheel.yaw=wheel.pit=0;return}
  // Twist left or right: she rolls and turns that way, as much as you twist. Top edge away: nose down. Top edge back: nose up.
  if(wheel.zero===null||S.docked){wheel.zero=wheel.a;wheel.level=wheel.tip}
  // gentle and exact near level; the further you go, the faster it builds: hard turns, steep dives
  const q=set.sens/6,d=wrap(wheel.a-wheel.zero),f=wheel.tip-wheel.level,cv=(x,full,top)=>{const u=clamp((Math.abs(x)*q-.010)/full,0,1);return Math.sign(x)*top*(.17*u+.83*Math.pow(u,2.15))};
  // it learns your level only while you hold it very nearly there
  if(Math.abs(d)<.018)wheel.zero=wrap(wheel.zero+d*dt*.12);if(Math.abs(f)<.018)wheel.level+=f*dt*.12;
  const y=cv(d,.50,2.1),p=cv(f,.40,1.95);wheel.yaw=-y;wheel.pit=-p;wheel.lean+=(clamp(y,-1,1)*.62-wheel.lean)*ease(dt,10);
  if(S.auto&&(Math.abs(y)>.5||Math.abs(p)>.5))handBack()}
const center=()=>{wheel.zero=wheel.level=null;flash('This is level now')};
const SENS=[['devicemotion',feel],['deviceorientation',feelAngle]];
function tiltSays(){const b=$('wheel'),t=set.turn==='on';b.textContent=!t?'Steering: my thumb':wheel.on?'Tilt steering: working':wheel.no?'Tilt is blocked here. Tap to try again':'Steering: the phone';b.setAttribute('aria-pressed',t)}
// starts listening and never stops: a sensor can take a while to wake
async function useWheel(on){SENS.forEach(([n,f])=>removeEventListener(n,f));wheel.on=wheel.want=wheel.no=false;wheel.zero=wheel.level=null;wheel.lean=wheel.yaw=wheel.pit=0;$('level').classList.add('hide');if(!on)return true;
  for(const E of[window.DeviceMotionEvent,window.DeviceOrientationEvent])try{if(E&&E.requestPermission)await E.requestPermission()}catch{}
  try{const p=window.claude&&claude.use&&await Promise.race([claude.use('permissions'),new Promise(k=>setTimeout(()=>k(null),4000))]);if(p)await p.request(['motion'])}catch{}
  wheel.want=true;wheel.seen=0;SENS.forEach(([n,f])=>addEventListener(n,f));for(let i=0;i<50&&!wheel.on&&wheel.want;i++)await new Promise(k=>setTimeout(k,100));wheel.no=!wheel.on;return wheel.on}
async function setWheel(v){set.turn=v;save();paint();tiltSays();const ok=await useWheel(v==='on');tiltSays();
  if(v==='on'&&S.on&&!ok&&set.turn==='on')flash(inApp()?'Tilt is blocked inside this app. Open the game in Chrome.':'No tilt from this phone yet. In Chrome, check Site settings, Motion sensors.');return ok}

// --- controls: one thumb anywhere, one lever
// Second thumb: twist the pair to roll, slide the pair to look around.
let ox=0,oy=0,ta=0,moved=0,lid=null,duo=null;const pts=new Map(),R=()=>clamp(H*.27,70,150),view=$('view');
function pointAt(x,y){
  // the marked place first, then home, then ships and gates
  const seen=(p,r)=>{const o=V();return!px(p,o)&&Math.hypot(o.x-x,o.y-y)<r},far=S.p.length();
  if(!S.inTun)for(const w of Object.values(WORLDS))if((story.phase!=='go'||story.place===w.o)&&seen(w.o.p,Math.max(44,w.o.r/S.p.distanceTo(w.o.p)*H*.85)))return engage(w.o.p,stopAt(w.o),w.name);
  if(story.phase==='go'&&seen(story.place.p,60))return engage(story.place.p,stopAt(story.place),story.s.label);
  if(far>420&&!S.inTun&&seen(world.station.position,Math.max(46,480/far*H*.85)))return engage(HOME,60,'Halloway');
  if(S.auto)handBack();tmp.set(x/W*2-1,1-y/H*2,.5).unproject(cam).sub(cam.position).normalize();S.aim=tmp.clone();S.target=null;let best=.9955;const c=[...(story.phase==='go'?[{p:story.place.p,stop:75}]:[]),{p:world.gates[S.gate].p,stop:45},...world.ships.map(s=>({p:s.p,stop:70})),...world.gates.map(g=>({p:g.p,stop:45}))];for(const o of c){const d=tmp2.subVectors(o.p,S.p);if(d.length()>3200)continue;const k=d.normalize().dot(tmp);if(k>best){best=k;S.target=o}}}
const ringOff=()=>{$('ring').style.opacity=$('knob').style.opacity=0};
function solo(p){ox=p.x;oy=p.y;ta=performance.now();moved=0;input.x=input.y=0;const r=R(),a=$('ring'),b=$('knob');a.style.width=a.style.height=2*r+'px';a.style.transform=`translate(${ox-r}px,${oy-r}px)`;b.style.transform=`translate(${ox}px,${oy}px)`;if(!S.cruise){a.style.opacity=.55;b.style.opacity=.6}}
const pair=()=>{const[a,b]=[...pts.values()].sort((u,v)=>u.id-v.id);return{a:Math.atan2(b.y-a.y,b.x-a.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
view.addEventListener('pointerdown',ev=>{if(!S.on||pts.size>1)return;panel.classList.add('hide');$('gear').setAttribute('aria-expanded','false');try{view.setPointerCapture(ev.pointerId)}catch{}const p=local(ev);p.id=ev.pointerId;pts.set(ev.pointerId,p);
  if(pts.size===1||(GR.mode==='foot'&&GR.look)){input.held=true;if(S.flown>0&&story.phase!=='until')hint('');solo(p);if(ev.button===2)duo={mouse:true,x:p.x,y:p.y},input.duo=true,ringOff()}else if(GR.mode==='foot')GR.look={id:ev.pointerId,x:p.x,y:p.y};else{ringOff();input.x=input.y=0;moved=99;duo=pair();input.duo=true}});
view.addEventListener('pointermove',ev=>{const p=pts.get(ev.pointerId);if(!p)return;Object.assign(p,local(ev));
  if(GR.look&&GR.look.id===ev.pointerId){const w=GR.w,l=GR.look;if(set.view==='behind')w.orb=wrap((w.orb||0)-(p.x-l.x)*.0062);else w.yaw-=(p.x-l.x)*.0052;w.pitch=clamp(w.pitch-(p.y-l.y)*.0042,-1.1,1.25);w.rest=S.t+4;l.x=p.x;l.y=p.y;return}
  if(duo){const n=duo.mouse?{x:p.x,y:p.y,a:0}:pair(),d=duo.mouse?0:wrap(n.a-duo.a),t=clamp((Math.abs(d)-.12)/.62,0,1);input.twist=-Math.sign(d)*t;
    const dz=v=>Math.sign(v)*Math.max(0,Math.abs(v)-16),k=1-clamp(t*1.6,0,1);input.lx=clamp(-dz(n.x-duo.x)/(W*.2),-1,1)*1.6*k;input.ly=clamp(-dz(n.y-duo.y)/(H*.3),-1,1)*.75*k;return}
  const r=R();let dx=p.x-ox,dy=p.y-oy,l=Math.hypot(dx,dy);moved=Math.max(moved,l);
  if(wheel.on&&GR.mode!=='foot'){ringOff();if(moved<14)return;const dz=v=>Math.sign(v)*Math.max(0,Math.abs(v)-14);input.lx=clamp(-dz(dx)/(W*.2),-1,1)*2.3;input.ly=clamp(-dz(dy)/(H*.3),-1,1)*.75;return}
if(S.cruise){if(moved<14)return;$('ring').style.opacity=.55;$('knob').style.opacity=.6}
  if(l>r){ox+=dx*(1-r/l);oy+=dy*(1-r/l);dx*=r/l;dy*=r/l;l=r;$('ring').style.transform=`translate(${ox-r}px,${oy-r}px)`}
  // if you started low on the screen, a short pull still gets the whole dive
  const ry=clamp(dy>0?H-oy-16:oy-16,40,r),ux=dx/r,uy=clamp(dy/ry,-1,1),m=Math.min(1,Math.hypot(ux,uy)),k=m<.07?0:(m-.07)/.93/m;input.x=ux*k;input.y=-uy*k;$('knob').style.transform=`translate(${p.x}px,${p.y}px)`});
const lift=ev=>{const p=pts.get(ev.pointerId);if(!p)return;pts.delete(ev.pointerId);
  if(GR.mode==='foot'){if(GR.look&&GR.look.id===ev.pointerId)GR.look=null;else{input.x=input.y=0;input.held=false;ringOff()}return}
  if(duo){duo=null;input.duo=false;input.twist=input.lx=input.ly=0;if(pts.size){solo([...pts.values()][0]);moved=99;ringOff();return}}
  else if(S.cruise&&moved<14&&performance.now()-ta<450&&ev.type==='pointerup'){pointAt(p.x,p.y);if(S.flown>0||S.docked)hint('')}
  if(!pts.size){if(wheel.on)input.lx=input.ly=0;input.x=input.y=0;input.held=false;ringOff()}};
['pointerup','pointercancel','lostpointercapture'].forEach(t=>view.addEventListener(t,lift));
function paintAuto(){const b=$('cruise');b.setAttribute('aria-pressed',S.cruise);b.textContent=S.auto?'Autopilot on':'Autopilot'}
$('cruise').addEventListener('click',()=>{snd.click();if(S.land)return;if(S.cruise){S.cruise=false;S.aim=S.target=null;if(S.auto)handBack();paintAuto();hint('');return}
  S.cruise=true;paintAuto();if(story.phase==='go')engage(story.place.p,stopAt(story.place),story.s.label);else flash('Tap where you want to go. Tap the station to head home.')});
let flashT=0;const flash=t=>{hint(t);clearTimeout(flashT);if(t)flashT=setTimeout(()=>hint(''),3800)};
const lev=$('lever');let det=-1;
function setLever(v,quiet){v=clamp(v,0,1);if(v<.02)v=0;if(v>.985)v=1;S.lever=v;const z=v===0?0:v===1?2:-1;if(z!==det){det=z;if(z>=0&&S.on&&!quiet){snd.click();try{navigator.vibrate&&navigator.vibrate(12)}catch{}}}lev.querySelector('.fill').style.width=v*100+'%';lev.querySelector('.grip').style.left=v*100+'%';lev.setAttribute('aria-valuenow',Math.round(v*100))}
const levAt=ev=>{if(S.land)return;if(S.auto){S.auto=null;paintAuto()}const p=local(ev),t=lev.firstElementChild;S.free=S.zone;setLever((p.x-lev.offsetLeft-t.offsetLeft)/t.offsetWidth)};
lev.addEventListener('pointerdown',ev=>{if(lid!==null)return;lid=ev.pointerId;try{lev.setPointerCapture(lid)}catch{}levAt(ev)});lev.addEventListener('pointermove',ev=>{if(ev.pointerId===lid)levAt(ev)});['pointerup','pointercancel','lostpointercapture'].forEach(t=>lev.addEventListener(t,ev=>{if(ev.pointerId===lid)lid=null}));
addEventListener('keydown',ev=>{keys[ev.code]=true;if(/Arrow|Space/.test(ev.code)&&S.on)ev.preventDefault()});addEventListener('keyup',ev=>{keys[ev.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
document.addEventListener('contextmenu',ev=>ev.preventDefault());
const hint=t=>{const h=$('hint');if(t)h.textContent=t;h.style.opacity=t?1:0};

const panel=$('panel');
panel.innerHTML=Object.entries(OPT).map(([k,[n,o]])=>`<div class="row" role="group" aria-label="${n}"><span>${n}</span>${Object.entries(o).map(([v,l])=>`<button data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`).join('');{const d=document.createElement('div');d.className='row';d.innerHTML='<span><label for="sens">Phone sensitivity</label></span><input id="sens" type="range" min="1" max="20" step="1"><output></output>';panel.querySelector('[aria-label="Steer with"]').after(d);const x=d.querySelector('input');const u=x.nextElementSibling;x.value=u.textContent=set.sens;x.addEventListener('input',()=>{set.sens=+x.value;u.textContent=x.value;save()});
  const box=document.createElement('div');box.innerHTML='<h2>Sound mix</h2>'+[['radio','Radio chatter'],['people','People you meet'],['music','Music'],['ship','Engine and ship'],['place','Places, footsteps']].map(([k,n])=>`<div class="row"><span><label for="mix-${k}">${n}</label></span><input id="mix-${k}" data-mix="${k}" type="range" min="0" max="100" step="1"><output></output></div>`).join('')+'<h2>Flying and walking</h2>';panel.prepend(box);
  box.querySelectorAll('input').forEach(i=>{const k=i.dataset.mix,w=i.nextElementSibling,p=()=>w.textContent=i.value;i.value=set.mix[k];p();i.addEventListener('input',()=>{set.mix[k]=+i.value;p();snd.level(k,set.mix[k]);save()});i.addEventListener('change',()=>snd.sample(k))})}panel.append($('leave'));{const c=document.createElement('p');c.style.cssText='margin:8px 0 0;font-size:13px;opacity:.75';c.textContent='Recorded voices made with Pocket TTS by Kyutai (CC BY 4.0). All speakers are invented.';panel.append(c)}
const save=()=>{try{localStorage.setItem('first-flight',JSON.stringify({...set,v:2}))}catch{}};
const paint=()=>panel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',set[b.dataset.k]===b.dataset.v));paint();
panel.addEventListener('click',ev=>{const b=ev.target.closest('button[data-k]');if(!b)return;const{k,v}=b.dataset;if(k==='turn'){setWheel(v);return}set[k]=v;paint();if(k==='cast')snd.cast(v).then(ok=>{if(!ok&&v==='claude'){set.cast='actors';snd.cast('actors');paint();flash('Claude voices are not available here')}});save()});
$('gear').addEventListener('click',()=>{const h=panel.classList.toggle('hide');$('gear').setAttribute('aria-expanded',!h)});

// full screen. Some apps refuse it, so say what to do instead of failing silently.
const inApp=()=>!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
// inside an app that blocks full screen, the button becomes the way out to Chrome
const droid=/Android/.test(navigator.userAgent);
const blocked=()=>{$('full').textContent='Play in Chrome';$('away').classList.remove('hide')};
const isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
async function goFull(){const d=document.documentElement,f=d.requestFullscreen||d.webkitRequestFullscreen;if(!f)throw new Error('none');
  // some apps neither allow nor refuse: they just never answer, so check for ourselves
  let no=null;try{const p=f.call(d,{navigationUI:'hide'});p&&p.catch(x=>{no=x})}catch(x){no=x}
  for(const t0=performance.now();performance.now()-t0<1500&&!isFull()&&!no;)await new Promise(k=>setTimeout(k,100));if(!isFull())throw no||new Error('ignored');
  try{await screen.orientation.lock('landscape')}catch{}}
const leave=$('leave');leave.addEventListener('click',()=>(document.exitFullscreen||document.webkitExitFullscreen).call(document));

function launch(){if(S.on)return;S.on=true;if(touch&&set.turn==='on'&&!wheel.on&&(!wheel.want||wheel.no))setWheel('on');$('title').classList.add('hide');snd.start();for(const k in set.mix)snd.level(k,set.mix[k]);snd.play('startup',.85);
  if(touch&&!isFull())goFull().catch(()=>{});
  setTimeout(()=>{lev.classList.remove('hide');$('gear').classList.remove('hide');$('cruise').classList.remove('hide');$('comm').classList.add('on');$('level').classList.toggle('hide',!wheel.on)},2300)}
$('go').addEventListener('click',launch);$('wheel').addEventListener('click',()=>setWheel(set.turn==='on'&&!wheel.no?'off':'on'));$('level').addEventListener('click',()=>{snd.click();center()});
if(!touch)$('wheel').classList.add('hide');else{tiltSays();if(set.turn==='on'&&!inApp()&&!(window.DeviceMotionEvent&&DeviceMotionEvent.requestPermission))setWheel('on')}

// --- loop
let DT=1/60,last=0,slow=0,fast=0,frames=0,dead=false,greeted=false,hintOff=0,steered=false;
function step(dt){DT=dt;S.t+=dt;
  if(S.on&&S.power<1){S.power=Math.min(1,S.power+dt/3.4);S.shake=Math.max(S.shake,.18*Math.sin(S.power*Math.PI));}
  if(S.power>=1&&!greeted){greeted=true;event('ready',5);hint(touch?(wheel.on?'Slide the thrust to the right when you are ready. Drag the view to look around.':'Slide the thrust to the right when you are ready. Two thumbs look around.'):'Look around with J and L or a right-drag. Slide the thrust, or press W, when you are ready.')}
  if(!steered&&S.flown>2.5){steered=true;hint(wheel.on?'Tilt to climb or dive. Twist to turn. Tap Level if it drifts.':touch?'One thumb anywhere to steer':'Drag anywhere to steer, or use the arrow keys');hintOff=S.t+6}
  if(GR.up){GR.up=Math.max(0,GR.up-dt);shade(GR.up/1.6)}
  if(hintOff&&S.t>hintOff){hintOff=0;hint('')}
  if(GR.mode){groundStep(dt);return}
  steerWheel(dt);flight(dt);gates();people(dt);plot();world.update(dt,cam);body(dt);K.power(S.power,S.t);screens();
  const sd=S.p.length();snd.engine(S.power,Math.min(1.2,S.speed/240),S.load,S.yr/(FEEL[set.weight].turn*D),S.puff,S.near*(S.inTun?.4:1),S.inTun?1:clamp((520-sd)/200,0,.5),S.inTun?1:0)}
function draw(){if(GR.inside)cam.updateMatrixWorld(true);renderer.clear();renderer.render(GR.inside?GR.A.scene:world.scene,cam);if(GR.mode!=='foot'){renderer.clearDepth();renderer.render(K.scene,cam2)}overlays()}
function loop(t){requestAnimationFrame(loop);if(dead)return;const raw=(t-last)/1000;last=t;const dt=clamp(raw,.001,.05);
  // long frames are split so she handles the same on every phone
  if(dt>.025){step(dt/2);step(dt/2)}else step(dt);draw();
  // trade sharpness for smoothness when a phone is struggling
  if(++frames>50&&raw<.2){if(raw>.0235)slow++;else slow=Math.max(0,slow-.5);if(slow>40&&pr>.7){pr=Math.max(.7,pr*.85);slow=0;frames=0;size()}}}
document.addEventListener('visibilitychange',()=>{dead=document.hidden;last=performance.now();snd.pause(document.hidden)});
$('view').addEventListener('webglcontextlost',ev=>{ev.preventDefault();dead=true;hint('The 3D view stopped. Reload to fly again.')});
[0,1,2].forEach(i=>K.draw(i,{speed:0,want:0,blips,t:0,dist:0,laps:0,mouth:0}));
setLever(0);snd.preload();
const awake=()=>{$('go').disabled=false;$('go').textContent=touch?'Fly full screen':'Start engines'};
if(test)window.G={GR,goBack,descend,groundAct,groundAct2,groundOffer,SPOTS,wheel,feel,useWheel,engage,land,act,route,HOME,story,scene,flags,pts,cam2,S,set,world,K,input,step,draw,launch,setLever,radio,cam,renderer,pointAt};
else requestAnimationFrame(t=>{last=t;requestAnimationFrame(loop)});
awake();
