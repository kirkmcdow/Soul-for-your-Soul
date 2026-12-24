// The inside of the station: a harbor you can fly through, and one day walk through.
import * as THREE from './three.js';
import {merge,rnd} from './world.js';
export const IN=96,OUT=118,HL=330,RIB0=-308,RIBD=47.4,DOCK=new THREE.Vector3(0,0,150);
const V=(x,y,z)=>new THREE.Vector3(x,y,z),box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,n=10)=>new THREE.CylinderGeometry(a,b,h,n),ball=(r,a=8,b=6)=>new THREE.SphereGeometry(r,a,b);
export function buildHarbor(st,W,glow,small){
  const lit=new THREE.MeshLambertMaterial({vertexColors:true});
  lit.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.50,.36,.24);')};
  const bright=new THREE.MeshBasicMaterial({vertexColors:true}),P=[],L=[],pick=a=>a[rnd()*a.length|0];
  const lamp=(x,y,z,c='#ffc77a',r=.7)=>L.push({g:ball(r,8,6),c,at:[x,y,z]});
  const LOW=-44,UP=31.5;
  [-1,1].forEach(s=>{
    // lower quay
    P.push({g:box(47,6,650),c:'#6f5f4c',at:[s*63.5,-47,0]},{g:box(1.6,.5,650),c:'#d29a48',at:[s*40.8,LOW+.2,0]},{g:box(4,.12,650),c:'#8a7a62',at:[s*47,LOW+.07,0]});
    for(let i=0;i<54;i++)P.push({g:box(.16,1.3,.16),c:'#c99a4b',at:[s*41.2,LOW+.7,-318+i*12]});P.push({g:box(.14,.14,640),c:'#c99a4b',at:[s*41.2,LOW+1.35,0]});
    // upper garden terrace
    P.push({g:box(30,3,650),c:'#7d6c55',at:[s*79,30,0]},{g:box(1,1.8,650),c:'#e4d5b7',at:[s*64.4,31.4,0]});
    for(let i=0;i<(small?60:95);i++){const z=-318+rnd()*636,h=2+rnd()*7;P.push({g:new THREE.ConeGeometry(.9+rnd()*1.1,h,6),c:pick(['#3f6b3c','#5a8544','#2f5a45','#7a9a4a']),at:[s*(63.7-rnd()*.6),30.6-h/2,z],rot:[Math.PI,0,0]})}
    for(let i=0;i<(small?22:34);i++){const z=-310+i*(small?28:18.6)+rnd()*6,h=5+rnd()*4,x=s*(72+rnd()*12);P.push({g:cyl(.3,.45,h,6),c:'#6b4a32',at:[x,UP+h/2,z]},{g:new THREE.IcosahedronGeometry(2.4+rnd()*1.4,1),c:pick(['#5f8a45','#3f6b3c','#a5643a','#c08a3e']),at:[x,UP+h+1,z]},{g:cyl(1.7,1.9,1,10),c:'#b9ab94',at:[x,UP+.4,z]})}
    for(let i=0;i<20;i++)lamp(s*66.5,UP+4.2,-310+i*32.6),P.push({g:cyl(.1,.14,4.2,6),c:'#3a342c',at:[s*66.5,UP+2,-310+i*32.6]});
    // market street, lamps and crates on the quay
    for(let i=0;i<26;i++){const z=-312+i*24.5;lamp(s*44.5,LOW+6.4,z,'#ffb765',.8);P.push({g:cyl(.14,.2,6.2,6),c:'#3a342c',at:[s*44.5,LOW+3.1,z]});
      if(i%3===1)continue;const x=s*(76+rnd()*3),c=pick(['#b3402a','#28706f','#d29a3c','#6b3f5c','#efe4cd']);P.push({g:box(8,.4,10),c,at:[x,LOW+5,z],rot:[0,0,s*.24]},{g:box(8.05,.42,2),c:'#f3e8d0',at:[x,LOW+5.02,z-2.5],rot:[0,0,s*.24]},{g:box(8.05,.42,2),c:'#f3e8d0',at:[x,LOW+5.02,z+2.5],rot:[0,0,s*.24]},{g:box(4.5,1.4,8.6),c:'#7a4f30',at:[x+s*1.5,LOW+.7,z]});
      for(let k=0;k<7;k++)P.push({g:box(.8,.6,.9),c:pick(['#d9682e','#e0b23c','#7fa04a','#b3402a','#c9d6c0']),at:[x+s*1.5+(rnd()-.5)*3,LOW+1.7,z-3.6+k*1.2]});L.push({g:box(5,.18,.18),c:'#ffe2ac',at:[x,LOW+4.3,z-4.6]},{g:box(5,.18,.18),c:'#ffe2ac',at:[x,LOW+4.3,z+4.6]})}
    for(let i=0;i<(small?40:64);i++){const n=1+(rnd()*2|0),z=-315+rnd()*630,x=s*(52+rnd()*3);for(let k=0;k<n;k++)P.push({g:box(2.2,2,2.4),c:pick(['#a5502c','#8a7a62','#4f6b68','#b98a3c']),at:[x,LOW+1+k*2.02,z],rot:[0,rnd()*.5,0]})}
    // tram line
    P.push({g:box(1,1.2,656),c:'#4a4238',at:[s*31,67,0]});for(let i=0;i<14;i++)P.push({g:box(1.1,24,1.1),c:'#4a4238',at:[s*31,79,RIB0+i*RIBD]});
  });
  // banners from the ribs
  for(let i=1;i<13;i++)[-1,1].forEach(s=>{const c=['#a53a28','#1f5a5c','#c9912f','#5c3350'][(i+(s>0?2:0))%4],z=RIB0+i*RIBD;P.push({g:box(9,24,.25),c,at:[s*49,57,z]},{g:cyl(2.9,2.9,.4,20),c:'#efe0c0',at:[s*49,60,z],rot:[Math.PI/2,0,0]},{g:cyl(2.1,2.1,.5,20),c,at:[s*49,60,z],rot:[Math.PI/2,0,0]},{g:box(.7,8,.42),c:'#efe0c0',at:[s*49,51,z]},{g:box(11,.5,.5),c:'#c99a4b',at:[s*49,69.2,z]})});
  // your berth
  const d=DOCK;P.push({g:cyl(10,8.6,1,40),c:'#8a7a62',at:[d.x,-2.5,d.z]},{g:cyl(8.2,8.2,.1,40),c:'#5c5142',at:[d.x,-1.96,d.z]},{g:cyl(2.4,3.6,42,14),c:'#6d5f4d',at:[d.x,-24,d.z]},{g:box(80,2.4,5),c:'#6d5f4d',at:[0,-46,d.z]},
    {g:box(5,.5,17),c:'#7d6c55',at:[-7,-2.25,d.z-15]},{g:box(5,.5,17),c:'#7d6c55',at:[7,-2.25,d.z-15]});
  for(let i=0;i<28;i++){const a=i/28*6.283;L.push({g:ball(.17,6,4),c:i%2?'#8fe3da':'#ffc65c',at:[d.x+Math.sin(a)*9.4,-1.9,d.z+Math.cos(a)*9.4]})}for(let i=0;i<8;i++)[-4.6,4.6].forEach(x=>L.push({g:ball(.13,6,4),c:'#8fe3da',at:[x,-1.9,d.z-8-i*2]}));
  const nl=(a,k)=>{const g=merge(a);if(k){const q=g.attributes.color.array;for(let i=0;i<q.length;i++)q[i]*=k}return g};
  st.add(new THREE.Mesh(nl(P),lit),new THREE.Mesh(nl(L,1.7),bright));
  const cl=[-1,1].map(s=>{const g=new THREE.Group();g.add(new THREE.Mesh(nl([{g:box(.22,1.9,.5),c:'#c99a4b',at:[0,.95,0]},{g:box(.9,.18,.46),c:'#3a342c',at:[-s*.34,1.85,0]},{g:box(.25,.14,.52),c:'#b3402a',at:[0,1.35,0]}]),lit));g.position.set(s*3.6,-2,d.z-2.1);st.add(g);return g});
  // the great orrery
  const orr=new THREE.Group();orr.position.set(0,56,-150);const brass=new THREE.MeshStandardMaterial({color:'#d8a24c',metalness:1,roughness:.28,emissive:'#6b3d10',emissiveIntensity:.35});
  orr.add(new THREE.Mesh(ball(4.4,28,20),new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,1.5,.55)})));const gs=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffb45a',blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6}));gs.scale.setScalar(38);orr.add(gs);
  const arms=[[9,1.5,'#3f8a8c',.42],[14.5,2.2,'#a5432c',.27],[21,3,'#d8c39a',.16]].map(([r,b,c,w],i)=>{const g=new THREE.Group();const t=new THREE.Mesh(new THREE.TorusGeometry(r,.22,8,80),brass);t.rotation.x=Math.PI/2;const p=new THREE.Mesh(ball(b,20,14),new THREE.MeshStandardMaterial({color:c,roughness:.4,metalness:.3,emissive:c,emissiveIntensity:.25}));p.position.x=r;g.add(t,p);if(i===2){const k=new THREE.Mesh(new THREE.TorusGeometry(4.6,.3,6,40),brass);k.position.x=r;k.rotation.x=1.2;g.add(k)}g.rotation.set(.18*(i-1),0,.14*(1-i));g.w=w;orr.add(g);return g});
  const rod=new THREE.Mesh(cyl(.4,.4,36),brass);rod.position.y=22;orr.add(rod);st.add(orr);
  // trams
  const tg=nl([{g:box(5,5.4,26),c:'#b3402a'},{g:box(5.1,.8,26.1),c:'#efe0c0',at:[0,1.9,0]},{g:box(2,2,20),c:'#4a4238',at:[0,3.6,0]}]),tw=nl([...Array(9)].map((_,i)=>({g:box(5.2,1.7,1.9),c:'#ffdf9e',at:[0,.1,-11+i*2.75]})),1.5);
  const trams=[...Array(4)].map((_,i)=>{const g=new THREE.Group();g.add(new THREE.Mesh(tg,lit),new THREE.Mesh(tw,bright));st.add(g);return{g,s:i%2?1:-1,o:i*.27}});
  // ships in their berths, with someone always working on one
  for(let i=0;i<(small?7:10);i++){const s=i%2?1:-1,z=-285+i*(small?92:63);if(Math.abs(z-d.z)<20)continue;const o=W.make(['tug','courier','shuttle'][i%3],pick(['#8a3b2b','#33565a','#c39a3b','#4c4a63','#7f8f5a']),.95);o.position.set(s*61,LOW+4.6,z);o.rotation.y=s*(1.1+rnd()*.5);o.beacon.visible=false}
  // the people. Bodies, heads and legs are three instanced meshes.
  const n=small?190:330,body=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.30,.62,3,8),lit.clone(),n),head=new THREE.InstancedMesh(ball(.21,8,6),lit.clone(),n),legs=new THREE.InstancedMesh(box(.36,.86,.24),lit.clone(),n);
  [body,head,legs].forEach(m=>{m.material.vertexColors=false;m.material.onBeforeCompile=lit.onBeforeCompile;m.frustumCulled=false;st.add(m)});
  const col=new THREE.Color(),ppl=[];
  const crew=[[-5.4,-11,0],[-6.6,-14.5,1],[6.2,-12.5,0],[7.4,-15,0],[-8,-19,0]];
  for(let i=0;i<n;i++){const s=rnd()<.5?-1:1,up=rnd()<.36,c=i<crew.length,o=c?{x:crew[i][0],y:-2,z:d.z+crew[i][1],v:0,wave:crew[i][2]||i===2,crew:1,k:1}:{x:s*(up?66+rnd()*4:46+rnd()*(rnd()<.6?4:24)),y:up?UP:LOW,z:-318+rnd()*636,v:rnd()<.72?(rnd()<.5?-1:1)*(.8+rnd()*1.1):0,wave:rnd()<.05,k:rnd()<.14?.62:.92+rnd()*.16,a:rnd()*6.28};ppl.push(o);
    body.setColorAt(i,col.set(c?'#e0762c':pick(['#b3402a','#28706f','#d2a03c','#5c3f6b','#e6d6b8','#3d5a7a','#7a8f4a','#a85a4a'])));head.setColorAt(i,col.set(pick(['#5d3b29','#8a5a3e','#b98363','#d9a27a','#efc6a4','#6f4630'])));legs.setColorAt(i,col.set(pick(['#2a2a33','#4a3a2c','#33474a','#55493c'])))}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),p=V(),sc=V(),e=new THREE.Euler();let t=0,first=true;
  const H={open:0,update(dt,cam){t+=dt;const near=Math.hypot(cam.x,cam.y,cam.z)<1100;if(!near&&!first)return;first=false;
    arms.forEach(a=>{a.rotation.y+=a.w*dt});trams.forEach(r=>{const f=((t*.028+r.o)%1);r.g.position.set(r.s*31,61.5,r.s*(-1+2*f)*345)});cl.forEach((g,i)=>{g.rotation.z=(i?-1:1)*H.open*1.15});
    ppl.forEach((o,i)=>{if(o.v){o.z+=o.v*dt;if(Math.abs(o.z)>320)o.v=-o.v}const w=o.v?Math.abs(Math.sin(t*5*Math.abs(o.v)+i))*.07:Math.sin(t*1.3+i)*.015,k=o.k,ex=o.wave?Math.sin(t*7+i)*.13:0;e.set(0,o.v?(o.v>0?0:Math.PI):o.crew?0:o.a,ex);q.setFromEuler(e);sc.setScalar(k);
      m4.compose(p.set(o.x,o.y+(1.22+w)*k,o.z),q,sc);body.setMatrixAt(i,m4);m4.compose(p.set(o.x-ex*.5,o.y+(1.98+w)*k,o.z),q,sc);head.setMatrixAt(i,m4);e.set(o.v?Math.sin(t*5*o.v+i)*.16:0,e.y,0);q.setFromEuler(e);m4.compose(p.set(o.x,o.y+.43*k,o.z),q,sc);legs.setMatrixAt(i,m4)});
    [body,head,legs].forEach(m=>{m.instanceMatrix.needsUpdate=true})}};
  return H}
