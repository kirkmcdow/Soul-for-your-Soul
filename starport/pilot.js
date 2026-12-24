// The pilot, seen from outside: rough and ready, in clothes that were stylish once. A small jointed figure
// whose feet stay where he puts them. He faces +z.
import * as THREE from './three.js';
import {personIn} from './figures.js';
const PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),V=(x,y,z)=>new THREE.Vector3(x,y,z);
let sd=77;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
// worn cloth: a small painted texture, faded where it rubs
const worn=(base,fade,dark,n=128)=>{const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,n,n);
  for(let i=0;i<260;i++){x.globalAlpha=.05+rnd()*.10;x.fillStyle=rnd()<.55?fade:dark;const w=3+rnd()*26,h=2+rnd()*14;x.beginPath();x.ellipse(rnd()*n,rnd()*n,w,h,rnd()*3,0,7);x.fill()}
  for(let i=0;i<70;i++){x.globalAlpha=.18;x.strokeStyle=rnd()<.6?fade:dark;x.lineWidth=.6+rnd();x.beginPath();const a=rnd()*n,b=rnd()*n;x.moveTo(a,b);x.lineTo(a+(rnd()-.5)*22,b+(rnd()-.5)*22);x.stroke()}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return t};
export const LOOK={skin:'#b98462',hair:'#4a3f38',jacket:['#77442f','#a98468','#43261c'],trim:'#cdb68f',trousers:['#3b3f42','#676a69','#1f2224'],scarf:['#3f6b66','#86a59b','#24413e'],leather:'#4a2f1e',beard:true};
export function makePilot(look=LOOK){
  const g=new THREE.Group(),mt=(c,r=.85,map)=>new THREE.MeshStandardMaterial(map?{map,roughness:r}:{color:c,roughness:r}),J=mt(0,.72,worn(...look.jacket)),T=mt(0,.9,worn(...look.trousers)),SC=mt(0,.92,worn(...look.scarf)),L=mt(look.leather,.55),TR=mt(look.trim,.95),B=new THREE.MeshStandardMaterial({color:'#b88a45',metalness:1,roughness:.38}),K=mt(look.skin,.6),H=mt(look.hair,.95),D=mt('#241a14',.7);
  const o=(geo,m,x,y,z,p,rx=0,ry=0,rz=0,s)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.rotation.set(rx,ry,rz);if(s)q.scale.set(...s);q.castShadow=true;p.add(q);return q},grp=(p,x,y,z)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);return q};
  const lathe=(a,seg=26)=>new THREE.LatheGeometry(a.map(p=>new THREE.Vector2(...p)),seg),hips=grp(g,0,.94,0),tor=grp(hips,0,.02,0);
  o(lathe([[0,-.10],[.10,-.10],[.155,-.03],[.160,.06],[.150,.12]]),T,0,0,0,hips,0,0,0,[1,1,.74]);
  // jacket: a little too big, ribbed at the waist
  o(lathe([[.150,.0],[.176,.02],[.180,.07],[.172,.09],[.182,.16],[.198,.30],[.206,.40],[.190,.48],[.140,.535],[.075,.555]]),J,0,0,0,tor,0,0,0,[1,1,.72]);o(new THREE.TorusGeometry(.166,.020,8,30),D,0,.035,0,tor,PI/2,0,0,[1.06,.78,1.6]);
  o(new THREE.BoxGeometry(.012,.42,.01),B,0,.27,.142,tor,-.05);[[-.095,.17],[.095,.17]].forEach(([x,y])=>o(new THREE.BoxGeometry(.085,.09,.02),J,x,y,.122,tor,-.03,x*1.6));
  o(new THREE.TorusGeometry(.088,.040,10,26),TR,0,.545,-.012,tor,PI/2-.32,0,0,[1.12,1,1.05]);
  o(new THREE.TorusGeometry(.083,.034,10,26),SC,0,.590,.004,tor,PI/2-.14);const tail=grp(tor,.055,.565,-.105);const ta=o(new THREE.BoxGeometry(.105,.24,.014,2,5,1),SC,0,-.12,0,tail),t2=grp(tail,0,-.24,0);o(new THREE.BoxGeometry(.10,.20,.013,2,4,1),SC,0,-.10,0,t2);
  // mended shoulder, and a yoke seam across the back
  o(new THREE.BoxGeometry(.095,.075,.012),mt('#5f6b4c',.95),-.115,.455,-.118,tor,.26,.34,.12);o(new THREE.BoxGeometry(.27,.008,.008),D,0,.405,-.150,tor);
  // satchel worn across the back, with a rolled blanket
  o(new THREE.CapsuleGeometry(.055,.20,6,14),L,0,.175,-.185,tor,0,0,PI/2,[1.3,1,.8]);o(new THREE.BoxGeometry(.27,.17,.085),L,0,.215,-.180,tor);o(new THREE.BoxGeometry(.28,.075,.095),mt('#5b3b26',.6),0,.275,-.182,tor);[-.075,.075].forEach(x=>{o(new THREE.BoxGeometry(.024,.13,.012),D,x,.235,-.232,tor);o(new THREE.BoxGeometry(.034,.024,.012),B,x,.205,-.236,tor)});
  o(new THREE.CapsuleGeometry(.052,.25,6,14),mt('#8b7a5c',1),0,.352,-.180,tor,0,0,PI/2);[-.09,.09].forEach(x=>o(new THREE.TorusGeometry(.055,.008,6,18),D,x,.352,-.180,tor,0,PI/2));
  o(new THREE.TorusGeometry(.235,.014,6,40),L,.0,.32,-.01,tor,0,PI/2+.0,.72,[.74,1.18,1]);
  // head: the same sculpting as everybody else, with hair that has not seen a comb today
  const stage=new THREE.Group(),src=personIn(stage)({skin:look.skin,hair:look.hair,coat:'#000',trim:'#000',style:look.beard?'beard':'short'}),head=src.head;head.removeFromParent();const neck=grp(tor,0,.665,.012);neck.add(head);head.position.set(0,.02,0);head.scale.setScalar(1.04);
  {const c=new THREE.IcosahedronGeometry(1,1),n=260,I=new THREE.InstancedMesh(c,H,n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),s=V(0,0,0);for(let i=0,k=0;i<n;k++){const a=k*2.39996,y=1-2*((k+.5)/460),r=Math.sqrt(1-y*y),x=Math.cos(a)*r,z=Math.sin(a)*r;if(k>459)break;if(y<-.42||(z>.30&&y<.62)||(z>.05&&y<.05)){continue}const e=.0105+rnd()*.0085;m.compose(V(x*.080,y*.112+.018,z*.094-.016),q.setFromEuler(new THREE.Euler(rnd()*6,rnd()*6,0)),s.set(e,e*(.8+rnd()*.5),e));I.setMatrixAt(i++,m);I.count=i}I.castShadow=true;head.add(I)}
  const limb=(p,x,y,r1,r2,l1,l2,m1,m2)=>{const a=grp(p,x,y,0);o(new THREE.CapsuleGeometry(r1,l1-r1*.6,6,14),m1,0,-l1/2,0,a);const b=grp(a,0,-l1,0);o(new THREE.CapsuleGeometry(r2,l2-r2*.8,6,14),m2,0,-l2/2,0,b);return[a,b]};
  const legs=[-1,1].map(s=>{const[a,b]=limb(hips,s*.088,-.02,.076,.056,.43,.41,T,T),f=grp(b,0,-.42,0);o(new THREE.CylinderGeometry(.064,.058,.20,14),L,0,.07,0,f);o(new THREE.TorusGeometry(.064,.010,6,18),D,0,.165,0,f,PI/2);o(new THREE.CapsuleGeometry(.046,.13,6,12),L,0,-.038,.045,f,PI/2,0,0,[1,1,.85]);o(new THREE.BoxGeometry(.092,.024,.235),D,0,-.072,.042,f);return{a,b,f}});
  const arms=[-1,1].map(s=>{const[a,b]=limb(tor,s*.205,.452,.050,.043,.275,.25,J,J);a.rotation.z=s*.10;o(new THREE.SphereGeometry(.060,16,12),J,s*-.006,.0,0,a);o(new THREE.SphereGeometry(.052,14,10),L,0,-.01,-.012,b,0,0,0,[1,1.25,1]);o(new THREE.TorusGeometry(.046,.013,8,18),D,0,-.225,0,b,PI/2);const h=grp(b,0,-.275,.004);o(new THREE.SphereGeometry(.043,14,12),K,0,-.02,0,h,0,0,0,[.62,1.12,.95]);[-.022,-.007,.008,.022].forEach((z,i)=>o(new THREE.CapsuleGeometry(.0088,.042,4,8),K,0,-.075+Math.abs(i-1.4)*.004,z,h,0,0,s*.10));o(new THREE.CapsuleGeometry(.0095,.030,4,8),K,-s*.018,-.038,.036,h,.55,0,s*.3);return{a,b,h}});
  const P={g,head,ph:0,t:0,amp:0,run:0,step:false,reach:0,mats:[J,T,SC,L,TR,K,H,D,B]};
  // v = metres a second forward. turn = how hard he is turning. reach = 1 when he puts a hand out.
  P.move=(dt,v,turn=0,reach=0,look=0,up=0)=>{const s=Math.abs(v),k=1-Math.exp(-9*dt),want=s<.12?0:clamp(.30+s*.075,0,.92);P.t+=dt;P.amp+=(want-P.amp)*k;P.run+=(clamp((s-3)/4,0,1)-P.run)*k;P.reach+=(reach-P.reach)*(1-Math.exp(-4*dt));
    const A=P.amp,R=P.run,st=Math.max(.35,2*.85*Math.sin(Math.max(A,.2))*(1+s*.115)),was=P.ph;P.ph+=v*dt*PI/st;P.step=Math.floor(was/PI)!==Math.floor(P.ph/PI)&&s>.4;const c=P.ph,br=Math.sin(P.t*1.6);let low=9;
    legs.forEach((l,i)=>{const q=c+i*PI,th=-Math.sin(q)*A*(1-.12*R)-.12*R*A,kn=.06+Math.max(0,Math.cos(q))**1.4*A*(1.15+1.05*R)+.12*R;l.a.rotation.x=th;l.b.rotation.x=kn;l.f.rotation.x=clamp(-(th+kn)*.75+.35*Math.max(0,-Math.cos(q))*A*(Math.sin(q)<0?1:0),-.6,.7);low=Math.min(low,-(.43*Math.cos(th)+.41*Math.cos(th+kn))-.105)});
    hips.position.y=-low+.02+R*A*.045*Math.abs(Math.sin(c));hips.rotation.y=Math.sin(c)*.10*A;hips.rotation.z=Math.cos(c)*.03*A;tor.rotation.set(.03+R*.17+s*.004,-Math.sin(c)*.20*A,clamp(turn,-1,1)*.10*Math.min(1,s/4));tor.scale.y=1+br*.004;
    arms.forEach((a,i)=>{const q=Math.sin(c+i*PI),z=i?1:-1,rc=i?P.reach:0;a.a.rotation.x=(q*A*(.72+.25*R)-.04+br*.012)*(1-rc)-1.42*rc;a.a.rotation.z=z*(.10+.05*R)*(1-rc)-.10*rc;a.b.rotation.x=-(.16+A*.35+R*.95+Math.max(0,-q)*A*.3)*(1-rc)-.12*rc;a.h.rotation.x=-1.15*rc});
    neck.rotation.set(-.02-R*.10+clamp(-up*.5,-.35,.35),clamp(look,-1.1,1.1)+(s<.2?Math.sin(P.t*.31)*Math.sin(P.t*.17)*.35*(1-P.reach):0),0);
    const wv=Math.sin(P.t*(3+s*1.3))*.10*(1+s*.12);tail.rotation.set(.10+Math.min(1.25,s*.115)+wv,0,Math.sin(P.t*1.7)*.05);t2.rotation.x=Math.min(.5,s*.05)+wv*1.5};
  P.move(.016,0);return P}
