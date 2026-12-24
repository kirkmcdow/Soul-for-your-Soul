// Argent: a mirror sea, a village that has turned its lights off, and light nine.
// Built only when you come near. Units are metres. The sea is at y = 0.
import * as THREE from './three.js';
import {merge} from './world.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let sd=91;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},pick=a=>a[rnd()*a.length|0];
export const PAD=V(0,3.2,120),SUN2=V(-.62,.20,-.76).normalize(),TOWER=V(0,0,-212),TOP=46;
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
// walkable places: discs [x,z,r,h] and paths [x1,z1,h1,x2,z2,h2,half width]
const DISC=[[0,120,13,2.85],[0,-46,56,4.2],[0,-212,15,13]],PATH=[[0,110,2.95,7,62,2.1,2.7],[7,62,2.1,-3,4,3.8,2.7],[14,-92,4.4,20,-142,7.5,2.9],[20,-142,7.5,2,-202,13,2.9]];
const near=(x,z)=>{let best=[1e9,0];const put=(d,h)=>{if(d<best[0])best=[d,h]};for(const[a,b,r,h]of DISC)put(Math.hypot(x-a,z-b)-r,h);
  for(const[a,b,h1,c,d,h2,w]of PATH){const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);put(Math.hypot(x-a-dx*t,z-b-dz*t)-w,h1+(h2-h1)*t)}return best};
const surf=(x,z)=>{let wsum=0,hs=0,dmin=1e9;const add=(d,h)=>{const w=1/(Math.max(d,0)**2+.02);if(d<6){wsum+=w;hs+=w*h}dmin=Math.min(dmin,d)};for(const[a,b,r,h]of DISC)add(Math.hypot(x-a,z-b)-r,h);
  for(const[a,b,h1,c,d,h2,w]of PATH){const dx=c-a,dz=d-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);add(Math.hypot(x-a-dx*t,z-b-dz*t)-w,h1+(h2-h1)*t)}
  const h=wsum?hs/wsum:near(x,z)[1],o=Math.max(0,dmin);return h+(noise(x*.13,z*.13)-.5)*.5*clamp(1-o,0,1)-Math.pow(o,1.35)*.62+(o>0?(noise(x*.6,z*.6)-.5)*Math.min(2.2,o*.7):0)};
export const ground=(x,z)=>surf(x,z);

export function buildArgent(renderer,small,glow){
  const scene=new THREE.Scene(),A={scene,blocks:[],spots:[],lit:false};
  // --- sky: dusk under the gas giant
  const sky=new THREE.Scene();
  sky.add(new THREE.Mesh(new THREE.BoxGeometry(10,10,10),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:{value:SUN2}},
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d;uniform vec3 sun;${NOISE}
    void main(){vec3 p=normalize(d);float under=step(p.y,0.);p.y=abs(p.y);float y=p.y,s=max(dot(p,sun),0.);
    vec3 c=mix(vec3(.95,.40,.20),vec3(.50,.20,.24),smoothstep(-.02,.16,y));c=mix(c,vec3(.085,.12,.20),smoothstep(.10,.46,y));c=mix(c,vec3(.012,.03,.055),smoothstep(.4,.95,y));
    c*=.55+.75*pow(s,2.);c+=vec3(1.2,.62,.28)*(pow(s,14.)*.55+pow(s,220.)*3.)+vec3(9.,6.2,3.4)*smoothstep(.9994,.9998,s);
    // stars
    vec3 q=floor(p*210.);float st=step(.9965,h3(q+3.))*smoothstep(.2,.6,y);c+=st*vec3(.7,.8,.9)*h3(q+9.)*.9;
    // the giant, hanging over everything
    vec3 g=normalize(vec3(.52,.50,-.69));float dg=dot(p,g),R=.36;vec3 u=normalize(cross(g,vec3(.25,1.,0.))),v=cross(u,g);vec2 k=vec2(dot(p,u),dot(p,v))/R;float r2=dot(k,k);
    vec2 kr=mat2(.94,.34,-.34,.94)*k;float ry=length(vec2(kr.x,kr.y*4.6)),band=smoothstep(1.32,1.4,ry)*smoothstep(2.35,2.2,ry)*(.35+.65*n3(vec3(ry*34.,2.,1.)))*(1.-.8*smoothstep(.03,.0,abs(ry-1.86)));bool front=kr.y<0.;
    if(dg>0.){float disc=smoothstep(1.,.985,r2);vec3 n=normalize(vec3(k,sqrt(max(0.,1.-r2))));float l=clamp(dot(n,normalize(vec3(-.72,-.30,.55))),0.,1.);float b=fbm(vec3(k.x*1.4,kr.y*9.+fbm(vec3(k*3.,1.))*1.6,4.));
      vec3 gc=mix(vec3(.20,.34,.36),vec3(.86,.66,.46),smoothstep(.3,.7,b));gc=mix(gc,vec3(.62,.28,.18),smoothstep(.58,.74,b)*.6)*l*1.15;vec3 behind=c;
      if(!front)c+=band*vec3(.62,.44,.32)*.8*(1.-disc);c=mix(c,gc+behind*.42,disc);if(front)c=mix(c,vec3(.80,.56,.40)*.9,band*.72);}
    // long thin cloud
    float cl=smoothstep(.52,.86,fbm(vec3(p.x*2.2/(y+.22),p.z*7./(y+.22),1.3)))*smoothstep(.0,.08,y)*smoothstep(.62,.2,y);c=mix(c,vec3(1.05,.50,.30)*(.45+1.1*pow(s,3.)),cl*.62);
    if(under>.5)c=min(c,vec3(2.))*mix(vec3(.8,.76,.8),vec3(.42,.46,.55),smoothstep(0.,.6,y));gl_FragColor=vec4(max(c+(h3(p*913.)-.5)*.004,0.),1.);}`})));
  const crt=new THREE.WebGLCubeRenderTarget(small?640:1024,{type:THREE.HalfFloatType});new THREE.CubeCamera(.1,50,crt).update(renderer,sky);scene.background=crt.texture;
  const pm=new THREE.PMREMGenerator(renderer);A.env=pm.fromCubemap(crt.texture).texture;scene.environment=A.env;scene.environmentIntensity=1.15;
  scene.fog=new THREE.Fog('#7d4038',260,2100);
  const sun=new THREE.DirectionalLight('#ffbf86',3.1);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);const sc=sun.shadow.camera;sc.left=sc.bottom=-46;sc.right=sc.top=46;sc.near=10;sc.far=260;sun.shadow.bias=-.002;sun.shadow.normalBias=.22;scene.add(sun,sun.target);
  scene.add(new THREE.HemisphereLight('#6f8fa8','#5a3428',.55));
  const mirror=new THREE.MeshStandardMaterial({color:'#e9e4e0',metalness:1,roughness:.07}),satin=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.86,roughness:.36}),matte=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.05,roughness:.85,side:THREE.DoubleSide}),brass=new THREE.MeshStandardMaterial({color:'#c99a4b',metalness:1,roughness:.3});
  const add=(g,m,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;scene.add(o);return o};
  // --- mirrored mountains on the horizon
  {const N=small?420:640,M=small?46:64,P=[],I=[],rg=(x,y)=>1-Math.abs(noise(x,y)*2-1),hole=(a,c,w)=>Math.exp(-(Math.atan2(Math.sin(a-c),Math.cos(a-c))**2)/w);
   for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const a=i/N*2*PI,t=j/M,cx=Math.cos(a),sz=Math.sin(a),wx=noise(cx*5+3,sz*5+t*2)*.8,r=470+t*t*1500,u=cx*5.2+30+wx,v=sz*5.2+30+t*3.4;const r1=rg(u,v),r2=rg(u*2.3+4,v*2.3+t*2),r3=rg(u*5.1,v*5.1+t*5),r4=noise(u*13,v*13+t*12);
    const up=Math.sin(PI*clamp(t*1.2,0,1))**.75,gate=(1-.72*hole(a,-2.255,.10))*(1-.58*hole(a,-.925,.16));P.push(cx*r,-10+up*(36+(r1*r1*250+r1*r2*r2*120+r1*r2*r3*46+r4*10)*gate),sz*r-60)}
   for(let j=0;j<M;j++)for(let i=0;i<N;i++){const k=j*(N+1)+i;I.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();{const n=g.attributes.normal;for(let j=0;j<=M;j++){const a=j*(N+1),b=a+N;for(const f of['X','Y','Z']){const v=(n['get'+f](a)+n['get'+f](b))/2;n['set'+f](a,v);n['set'+f](b,v)}}}
   const m=mirror.clone();m.roughness=.2;m.color.set('#cfc8c8');m.side=THREE.DoubleSide;m.onBeforeCompile=q=>{q.vertexShader='varying vec3 vW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');q.fragmentShader='varying vec3 vW;\n'+NOISE+'\n'+q.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 kp=vW*vec3(.035,.012,.035);normal=normalize(normal+vec3(n3(kp)-.5,n3(kp+9.)-.5,n3(kp+19.)-.5)*.5+vec3(n3(kp*4.)-.5,n3(kp*4.+9.)-.5,0.)*.2);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.16,.42,smoothstep(.35,.75,fbm(vW*.012)));')};const o=add(g,m,false);o.receiveShadow=false}
  // --- land
  {const X0=-76,Z0=-246,W=152,L=400,s=small?1.7:1.25,nx=Math.ceil(W/s),nz=Math.ceil(L/s),P=[],C=[],I=[],c=new THREE.Color(),c2=new THREE.Color();for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=X0+i*s,z=Z0+j*s,y=surf(x,z);P.push(x,Math.max(y,-4),z);const w=noise(x*.35,z*.35),path=near(x,z)[0]<-.4;c.set('#6b6a72').lerp(c2.set('#a59a92'),w*.7+(path?.15:0));if(y<.7)c.multiplyScalar(.55);C.push(c.r,c.g,c.b)}
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;if(Math.max(P[k*3+1],P[(k+nx+2)*3+1],P[(k+1)*3+1],P[(k+nx+1)*3+1])<-1.5)continue;I.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
   const m=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.44});m.onBeforeCompile=q=>{q.vertexShader='varying vec3 vW;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');q.fragmentShader='varying vec3 vW;\n'+NOISE+'\n'+q.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat rp=sin(vW.z*5.2+n3(vW*.7)*7.)*.10;float gr=n3(vW*19.)-.5;normal=normalize(normal+vec3(gr*.16,0.,rp+gr*.1));').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=.28*(n3(vW*1.7)-.4);')};const o=add(g,m,false);A.land=o}
  // --- village
  const S=[],M=[],B=[],GL=[],dark=[],warm=[];const spotsFor=[];
  const homes=[[-17,-6,3.6,.4],[18,-2,3.2,-.5],[-30,-22,4.2,.9],[33,-20,3.7,-1.1],[-14,-30,3.0,.3],[-38,-46,3.5,1.4],[38,-46,4.3,-1.5],[-24,-56,3.8,1.0],[22,-52,3.1,-.7],[-8,-74,3.6,.1],[-34,-76,3.3,1.9],[31,-76,3.4,-2.2],[-2,-52,2.7,0]];
  homes.forEach(([x,z,r,a],i)=>{const y=surf(x,z)-.3,two=i%4===2,h=two?4.4:2.3,fx=Math.sin(a),fz=Math.cos(a);A.blocks.push([x,z,r+.55]);
    const cyl=new THREE.CylinderGeometry(r,r*1.04,h,28,1),dome=new THREE.SphereGeometry(r,28,12,0,2*PI,0,PI/2);M.push({g:cyl,c:'#fff',at:[x,y+h/2,z]},{g:dome,c:'#fff',at:[x,y+h,z],scale:[1,.72,1]});
    B.push({g:new THREE.TorusGeometry(r*1.01,.07,6,40),c:'#fff',at:[x,y+h,z],rot:[PI/2,0,0]},{g:new THREE.SphereGeometry(.22,12,8),c:'#fff',at:[x,y+h+r*.72+.1,z]},{g:new THREE.CylinderGeometry(.16,.16,1.5,10),c:'#fff',at:[x-fx*r*.4,y+h+r*.6,z-fz*r*.4]});
    // door and windows
    S.push({g:new THREE.BoxGeometry(1.25,2.1,.3),c:pick(['#7c3a2a','#2f5557','#8a6a2c','#4d3a55']),at:[x+fx*(r-.02),y+1.25,z+fz*(r-.02)],rot:[0,a,0]});B.push({g:new THREE.BoxGeometry(1.5,.12,.42),c:'#fff',at:[x+fx*r,y+2.36,z+fz*r],rot:[0,a,0]});
    [-.85,.85,2.4,-2.4].forEach((o,k)=>{const b=a+o,on=i===0||i===12;(on&&k<2?warm:dark).push({g:new THREE.CylinderGeometry(.42,.42,.16,20),c:on&&k<2?'#ffb45c':'#0d1216',at:[x+Math.sin(b)*(r+.01),y+(two?2.9:1.5),z+Math.cos(b)*(r+.01)],rot:[PI/2,0,-b]});B.push({g:new THREE.TorusGeometry(.45,.05,6,24),c:'#fff',at:[x+Math.sin(b)*(r+.06),y+(two?2.9:1.5),z+Math.cos(b)*(r+.06)],rot:[0,b,0]})})});
  // washing lines: the only soft things on this moon
  const cloths=[];[[-13,-13,-3,-19],[15,-10,27,-13],[-26,-34,-14,-42],[12,-60,24,-62],[-20,-66,-10,-66]].forEach(([x1,z1,x2,z2])=>{const L=Math.hypot(x2-x1,z2-z1),a=Math.atan2(x2-x1,z2-z1);[[x1,z1],[x2,z2]].forEach(([x,z])=>S.push({g:new THREE.CylinderGeometry(.05,.07,3,6),c:'#5a4a3c',at:[x,surf(x,z)+1.4,z]}));
    S.push({g:new THREE.CylinderGeometry(.015,.015,L,4),c:'#cfc4b4',at:[(x1+x2)/2,surf((x1+x2)/2,(z1+z2)/2)+2.7,(z1+z2)/2],rot:[PI/2,0,-a]});
    for(let t=1;t<L-1.2;){const w=.7+rnd()*1.1,h=.7+rnd()*1.1,k=(t+w/2)/L,x=x1+(x2-x1)*k,z=z1+(z2-z1)*k,g=new THREE.PlaneGeometry(w,h,4,5);g.translate(0,-h/2,0);const o=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:pick(['#b3402a','#e6d3ab','#2f6e70','#d29a3c','#8a4a63','#f0e8da','#5a7aa0']),roughness:.9,side:THREE.DoubleSide}));o.position.set(x,surf(x,z)+2.68,z);o.rotation.order='YXZ';o.rotation.y=a+PI/2;o.castShadow=true;o.ph=rnd()*6;o.material.emissive.copy(o.material.color);o.material.emissiveIntensity=.34;scene.add(o);cloths.push(o);t+=w+.25}});
  // things people left
  const put=(g,c,x,z,dy=0,rot)=>S.push({g,c,at:[x,surf(x,z)+dy,z],rot});
  for(let i=0;i<11;i++){const k=.6+i*.05,x=-19.6+i*.42,z=-1.3+i*.05;put(new THREE.BoxGeometry(.14*k,.32*k,.2*k),'#3a2a22',x,z,.16*k);put(new THREE.BoxGeometry(.14*k,.11*k,.34*k),'#2c201a',x,z+.08,.06*k)}
  put(new THREE.CylinderGeometry(.9,.9,.08,24),'#8a5a38',8,-26,.95);put(new THREE.CylinderGeometry(.08,.3,.95,10),'#5a3a26',8,-26,.47);[[.3,.1],[-.35,.2],[.05,-.4]].forEach(([a,b])=>put(new THREE.CylinderGeometry(.09,.07,.14,12),'#efe0c6',8+a,-26+b,1.06));[[1.5,.3],[-1.4,.6],[.2,-1.6]].forEach(([a,b])=>{put(new THREE.CylinderGeometry(.32,.32,.06,16),'#7a4a2c',8+a,-26+b,.52);put(new THREE.CylinderGeometry(.05,.07,.5,8),'#5a3a26',8+a,-26+b,.25)});A.blocks.push([8,-26,1.2]);
  [[-46,-28,.8],[-49,-34,1.2],[46,-32,-.6]].forEach(([x,z,a])=>{const g=new THREE.SphereGeometry(1,18,10,0,2*PI,0,PI/2);S.push({g,c:'#a8623a',at:[x,surf(x,z)-.1,z],scale:[1.0,.8,3.1],rot:[0,a,0]});A.blocks.push([x,z,1.9])});
  // a swing
  [[-1,0],[1,0]].forEach(([o])=>{put(new THREE.CylinderGeometry(.06,.08,3.4,6),'#5a4a3c',27+o*1.3,-36,1.6)});put(new THREE.CylinderGeometry(.05,.05,2.9,6),'#5a4a3c',27,-36,3.3,[0,0,PI/2]);const swing=new THREE.Group();swing.position.set(27,surf(27,-36)+3.3,-36);swing.add(new THREE.Mesh(merge([{g:new THREE.CylinderGeometry(.015,.015,2.5,4),c:'#cfc4b4',at:[-.35,-1.25,0]},{g:new THREE.CylinderGeometry(.015,.015,2.5,4),c:'#cfc4b4',at:[.35,-1.25,0]},{g:new THREE.BoxGeometry(.9,.06,.3),c:'#b3402a',at:[0,-2.5,0]}]),matte));scene.add(swing);
  // dark lamps along the path; they wake with light nine
  const posts=[];for(let i=0;i<7;i++){const t=i/6,x=(t<.5?14+12*t:20-36*(t-.5))+3.1,z=-92-112*t;posts.push([x,z])}for(const[a,b]of[[3.6,96],[9.6,70],[10,44],[4,20],[-7,2],[11,-20],[-8,-44],[12,-70]])posts.push([a,b]);posts.forEach(([x,z])=>{const y=surf(x,z);S.push({g:new THREE.CylinderGeometry(.05,.09,3,8),c:'#4a4038',at:[x,y+1.5,z]});B.push({g:new THREE.CylinderGeometry(.24,.1,.16,10),c:'#fff',at:[x,y+3.02,z]});GL.push({g:new THREE.SphereGeometry(.2,12,8),c:'#fff',at:[x,y+3.24,z]})});
  // landing pad
  S.push({g:new THREE.CylinderGeometry(11,11.6,.5,48),c:'#54505a',at:[0,3.05,120]});B.push({g:new THREE.TorusGeometry(10.4,.1,6,64),c:'#fff',at:[0,3.32,120],rot:[PI/2,0,0]},{g:new THREE.TorusGeometry(5,.06,6,48),c:'#fff',at:[0,3.31,120],rot:[PI/2,0,0]});
  // --- light nine
  const ty=surf(0,-212)-.4;A.towerY=ty;const TB=(g,at,rot,scale)=>B.push({g,c:'#fff',at,rot,scale});
  M.push({g:new THREE.CylinderGeometry(3.4,6.2,TOP,40,1),c:'#fff',at:[0,ty+TOP/2,-212]});[.02,.22,.45,.7,.93].forEach(t=>TB(new THREE.TorusGeometry(6.2-2.8*t+.05,.16,8,56),[0,ty+TOP*t,-212],[PI/2,0,0]));
  S.push({g:new THREE.BoxGeometry(1.7,2.7,.7),c:'#7c3a2a',at:[0,ty+1.75,-205.95]});TB(new THREE.BoxGeometry(2.1,.2,.9),[0,ty+3.2,-205.9]);
  S.push({g:new THREE.CylinderGeometry(7.4,6.4,.7,48),c:'#5d5862',at:[0,ty+TOP,-212]});for(let i=0;i<40;i++){const a=i/40*2*PI;TB(new THREE.CylinderGeometry(.035,.035,1.1,5),[Math.sin(a)*7.1,ty+TOP+.9,-212+Math.cos(a)*7.1])}TB(new THREE.TorusGeometry(7.1,.06,6,72),[0,ty+TOP+1.45,-212],[PI/2,0,0]);
  for(let i=0;i<10;i++){const a=i/10*2*PI;TB(new THREE.CylinderGeometry(.06,.06,4.6,6),[Math.sin(a)*2.7,ty+TOP+2.6,-212+Math.cos(a)*2.7])}M.push({g:new THREE.ConeGeometry(3.4,2.6,40),c:'#fff',at:[0,ty+TOP+6.2,-212]});TB(new THREE.SphereGeometry(.4,16,10),[0,ty+TOP+7.7,-212]);
  const lens=new THREE.Group();lens.position.set(0,ty+TOP+2.7,-212);const glass=new THREE.MeshPhysicalMaterial({color:'#dff2ee',metalness:.1,roughness:.05,transparent:true,opacity:.42,clearcoat:1});for(let i=0;i<9;i++){const k=(i-4)/4.6,t=new THREE.Mesh(new THREE.TorusGeometry(1.45*Math.sqrt(1-k*k*.7),.13,10,40),glass);t.rotation.x=PI/2;t.position.y=k*1.7;lens.add(t)}
  const core=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),new THREE.MeshBasicMaterial({color:'#1a1512'}));lens.add(core);scene.add(lens);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffc27a',blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,fog:false}));halo.position.copy(lens.position);scene.add(halo);
  const beams=new THREE.Group();beams.position.copy(lens.position);[0,PI].forEach(a=>{const g=new THREE.CylinderGeometry(16,.7,420,28,1,true);g.translate(0,210,0);g.rotateX(PI/2);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:0}},vertexShader:`varying float z;varying vec3 n,v;void main(){z=position.z/420.;vec4 q=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}`,fragmentShader:`varying float z;varying vec3 n,v;uniform float k;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(vec3(1.,.74,.42)*k*e*pow(1.-z,1.7)*.34,1.);}`}));m.rotation.y=a;beams.add(m)});scene.add(beams);A.beams=beams;
  const lamp=new THREE.PointLight('#ffb46a',0,130,1.1);lamp.position.set(0,ty+TOP+2.7,-212);scene.add(lamp);
  const mk=(L,m)=>add(merge(L),m);mk(S,satin.clone()).material.metalness=.12;const mm=mk(M,mirror.clone());mm.material.roughness=.1;mm.material.color.set('#efe7e0');mk(B,brass);
  add(merge(dark),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.15,metalness:.4}),false);const dimWin=scene.children[scene.children.length-1].material;dimWin.emissive.set('#ffae5c');dimWin.emissiveIntensity=0;
  const w2=merge(warm);for(let i=0;i<w2.attributes.color.array.length;i++)w2.attributes.color.array[i]*=1.7;add(w2,new THREE.MeshBasicMaterial({vertexColors:true}),false);const globes=add(merge(GL),new THREE.MeshBasicMaterial({color:'#17130f'}),false);
  // --- Wren, seen from outside at last
  {const g=new THREE.Group(),paint=new THREE.MeshPhysicalMaterial({color:'#e9dcc0',roughness:.35,metalness:.2,clearcoat:.8}),red=new THREE.MeshPhysicalMaterial({color:'#a5432c',roughness:.4,clearcoat:.8}),gl=new THREE.MeshPhysicalMaterial({color:'#20343a',roughness:.04,metalness:.7,clearcoat:1});const p=(geo,m,x,y,z,rx=0,ry=0,rz=0,s=[1,1,1])=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.set(...s);o.castShadow=true;g.add(o);return o};
   p(new THREE.SphereGeometry(1,40,24),paint,0,0,-.4,0,0,0,[1.35,.98,4.3]);p(new THREE.SphereGeometry(1,32,20,0,2*PI,0,PI/2),gl,0,.42,-1.1,0,0,0,[1.02,.95,1.7]);p(new THREE.TorusGeometry(1.03,.05,8,48),brass,0,.44,-1.1,PI/2,0,0,[1,1.66,1]);[0,1].forEach(k=>p(new THREE.TorusGeometry(.96,.045,8,30,PI),brass,0,.44,-1.7+k*1.2,0,0,0));
   p(new THREE.BoxGeometry(7.4,.14,1.6),paint,0,-.25,.6);p(new THREE.BoxGeometry(7.42,.15,.28),red,0,-.25,.1);p(new THREE.BoxGeometry(.12,1.5,1.3),red,0,1.1,2.9,-.35);[-1,1].forEach(s=>{p(new THREE.CapsuleGeometry(.46,2.7,8,22),paint,s*3.2,-.2,.5,PI/2);p(new THREE.TorusGeometry(.43,.07,8,28),brass,s*3.2,-.2,-1.25);p(new THREE.CylinderGeometry(.3,.4,.4,20),brass,s*3.2,-.2,2.2,PI/2);p(new THREE.CylinderGeometry(.05,.07,1.3,8),brass,s*1.1,-1.15,1.3);p(new THREE.CylinderGeometry(.3,.34,.1,16),brass,s*1.1,-1.75,1.3)});p(new THREE.CylinderGeometry(.05,.07,1.2,8),brass,0,-1.15,-2.1);p(new THREE.CylinderGeometry(.3,.34,.1,16),brass,0,-1.7,-2.1);p(new THREE.CylinderGeometry(.03,.05,1.3,8),brass,0,-.1,-5.1,PI/2);
   g.position.set(0,5.1,120);g.rotation.y=0;scene.add(g);A.wren=g;A.blocks.push([0,120,3.4])}
  // --- the people who stayed
  const person=({skin,hair,coat,trim,style,h=1})=>{const g=new THREE.Group(),mat=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r}),sk=mat(skin,.6),ct=mat(coat),hr=mat(hair,.9),tr=mat(trim);const o=(geo,m,x,y,z,p=g)=>{const q=new THREE.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=true;p.add(q);return q};
    o(new THREE.LatheGeometry([[.30,.12],[.285,.5],[.215,.92],[.235,1.2],[.215,1.36],[.10,1.45],[0,1.46]].map(a=>new THREE.Vector2(...a)),22),ct,0,0,0).scale.z=.74;[-.1,.1].forEach(x=>o(new THREE.BoxGeometry(.12,.14,.27),mat('#2a211c'),x,.07,.03));o(new THREE.TorusGeometry(.125,.05,8,20),tr,0,1.445,.01).rotation.x=PI/2-.12;
    const head=new THREE.Group();head.position.set(0,1.615,.02);g.add(head);
    const ga=(x,y,cx,cy,sx,sy)=>Math.exp(-((x-cx)**2)/(sx*sx)-((y-cy)**2)/(sy*sy));
    {const hg=new THREE.SphereGeometry(1,72,56),a=hg.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);const f=clamp(z*1.6,0,1),ax=Math.abs(x);let w=1-(y<0?.30*y*y+.10*-y:.06*y*y),dz=0;
       dz+=.17*ga(x,y,0,.28,.62,.13)*f-.17*ga(ax,y,.36,.10,.19,.13)*f+.07*ga(ax,y,.52,-.10,.22,.2)*f;const nt=clamp((.22-y)/.44,0,1);if(y>-.26&&y<.24)dz+=(.05+.30*nt)*Math.exp(-(x*x)/(.012+.02*nt))*f*clamp((y+.26)/.06,0,1);dz+=.055*ga(x,y,0,-.40,.24,.055)*f+.05*ga(x,y,0,-.50,.2,.05)*f-.06*ga(x,y,0,-.445,.26,.02)*f+.11*ga(x,y,0,-.78,.26,.17)*f;
       a.setXYZ(i,x*w*.079,y*.118,(z*(1-.05*Math.max(0,-y))+dz)*.096)}hg.computeVertexNormals();o(hg,sk,0,0,0,head)}
    const white=mat('#e9e0d4',.25),iris=mat('#3b2417',.12);[-1,1].forEach(q=>{o(new THREE.SphereGeometry(.0125,16,12),white,q*.0285,.011,.0725,head);o(new THREE.SphereGeometry(.0062,12,10),iris,q*.0280,.0105,.0805,head);const lid=o(new THREE.SphereGeometry(.0142,18,10,0,2*PI,0,PI*.40),sk,q*.0285,.011,.0725,head);lid.rotation.x=.62;const br=o(new THREE.CapsuleGeometry(.0036,.026,4,8),hr,q*.030,.0345,.0905,head);br.rotation.z=PI/2-q*.16;o(new THREE.SphereGeometry(.018,12,10),sk,q*.078,.0,.0,head).scale.set(.35,1,.6)});
    const lip=o(new THREE.SphereGeometry(.018,16,10),mat(new THREE.Color(skin).lerp(new THREE.Color('#8a2f2a'),.35),.5),0,-.052,.0815,head);lip.scale.set(1,.2,.35);g.lip=lip;o(new THREE.CylinderGeometry(.045,.055,.12,16),sk,0,-.13,-.012,head);
    const cap=o(new THREE.SphereGeometry(.1,40,24,0,2*PI,0,PI*.56),hr,0,.018,-.016,head);cap.scale.set(.88,1.13,1.02);cap.rotation.x=-.46;if(style==='bun')o(new THREE.SphereGeometry(.046,18,14),hr,0,.085,-.105,head);if(style==='beard'){const b=o(new THREE.SphereGeometry(.076,32,18,0,2*PI,PI*.56,PI*.44),hr,0,-.036,.022,head);b.scale.set(.98,1.32,.98)}
    o(new THREE.CapsuleGeometry(.115,.26,8,20),ct,0,1.335,-.005).rotation.z=PI/2;{const t=o(new THREE.TorusGeometry(.105,.042,12,30),tr,0,1.455,.0);t.rotation.x=PI/2-.18;const e2=o(new THREE.CapsuleGeometry(.036,.42,6,12),tr,.06,1.20,.165);e2.rotation.set(-.10,0,.06)}
    const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.225,1.33,0);o(new THREE.CapsuleGeometry(.055,.46,6,12),ct,0,-.27,0,a);o(new THREE.SphereGeometry(.05,12,10),sk,0,-.56,.01,a);a.rotation.z=s*.12;g.add(a);return a});g.scale.setScalar(h);scene.add(g);return{g,head,arms,lip:g.lip,t:rnd()*9}};
  A.vera=person({skin:'#c99d80',hair:'#efece4',coat:'#8c3b2e',trim:'#e6d3ab',style:'bun',h:.94});A.vera.g.position.set(-6,surf(-6,-14),-14);A.vera.face=.35;
  A.tomas=person({skin:'#7d553d',hair:'#3a322c',coat:'#a98436',trim:'#efe0c0',style:'beard',h:1.03});A.tomas.g.position.set(4.6,ty+TOP+.35,-209.6);A.tomas.face=PI*.75;
  const far=[person({skin:'#a8734f',hair:'#2a211c',coat:'#33565a',trim:'#d29a3c',style:'short'}),person({skin:'#e0b08a',hair:'#8d8377',coat:'#4d3a55',trim:'#e6d3ab',style:'bun',h:.9})];far[0].g.position.set(-27,surf(-27,-49),-49);far[0].face=2;far[1].g.position.set(24,surf(24,-45),-45);far[1].face=-1;const ppl=[A.vera,A.tomas,...far];
  // --- the sea, and the tide that goes up
  const cc=new THREE.WebGLCubeRenderTarget(small?384:640,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});{const c=new THREE.CubeCamera(2,4000,cc);c.position.set(-30,3,60);A.land.visible=false;scene.add(c);c.update(renderer,scene);A.land.visible=true;scene.remove(c)}
  const sea=new THREE.Mesh(new THREE.CircleGeometry(1900,64),new THREE.ShaderMaterial({uniforms:{t:{value:0},env:{value:cc.texture},sun:{value:SUN2},lk:{value:0},la:{value:0}},
    vertexShader:`varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`varying vec3 w;uniform float t,lk,la;uniform samplerCube env;uniform vec3 sun;${NOISE}
     vec2 gr(vec2 p){float e=.35;float a=n3(vec3(p,t*.22)),b=n3(vec3(p+vec2(e,0.),t*.22)),c=n3(vec3(p+vec2(0.,e),t*.22));return vec2(b-a,c-a)/e;}
     void main(){vec3 E=cameraPosition-w;float d=length(E);E/=d;float f=1./(1.+d*.010);vec2 g=gr(w.xz*.055)*.17+gr(w.xz*.31+7.)*.075*f+gr(w.xz*1.7+3.)*.028*f*f;vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 r=reflect(-E,n);r.y=abs(r.y)+.004;
     vec3 c=textureCube(env,vec3(-r.x,r.yz)).rgb;float fr=.72+.28*pow(1.-max(dot(E,n),0.),4.);c*=fr*vec3(.97,.95,.96);c+=vec3(7.,4.2,2.)*pow(max(dot(r,sun),0.),900.);
     vec2 b=normalize(w.xz-vec2(0.,-212.));float bm=pow(abs(b.x*cos(la)+b.y*sin(la)),260.)*exp(-length(w.xz-vec2(0.,-212.))*.004);c+=vec3(1.,.66,.32)*bm*lk*.5;
     c=mix(c,vec3(.52,.27,.23),smoothstep(500.,1900.,d)*.55);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));sea.rotation.x=-PI/2;scene.add(sea);
  const nD=small?230:380,drops=new THREE.InstancedMesh(new THREE.SphereGeometry(1,small?16:22,small?12:16),mirror.clone(),nD),D=[];drops.material.roughness=.02;drops.material.envMap=cc.texture;drops.frustumCulled=false;scene.add(drops);
  for(let i=0;i<nD;){const a=rnd()*6.283,r=16+Math.pow(rnd(),1.3)*230,x=Math.cos(a)*r+(rnd()-.5)*30,z=Math.sin(a)*r-20;if(near(x,z)[0]<5)continue;const s=.12+Math.pow(rnd(),2.6)*2.3;D.push({x,z,s,h:22+rnd()*70,v:1.1/(.5+s)*(.5+rnd()*.5),p:rnd()});i++}
  // --- life
  const m4=new THREE.Matrix4(),q0=new THREE.Quaternion(),pv=V(0,0,0),sv=V(0,0,0),col=new THREE.Color(),on=new THREE.Color(2.3,1.45,.7),off=new THREE.Color('#17130f');let t=0;A.k=0;
  A.ignite=()=>{A.lit=true};
  const fill=new THREE.PointLight('#ffd9bd',0,9,1.3);scene.add(fill);
  A.update=(dt,cam,who,mouth=0)=>{t+=dt;fill.position.copy(cam.position);fill.position.y+=.35;fill.intensity=A.fill?5:0;ppl.forEach((p,i)=>p.lip.scale.y=.2+(who===i?mouth*.55:0));sea.material.uniforms.t.value=t;A.k+=((A.lit?1:0)-A.k)*Math.min(1,dt*.7);const k=A.k*(A.k<.9&&A.lit?(.7+.3*Math.sin(t*31)):1);
    core.material.color.copy(off).lerp(col.set('#fff').multiplyScalar(0).setRGB(6,4.2,2.2),k);globes.material.color.copy(off).lerp(on,k);dimWin.emissiveIntensity=k*1.5;lamp.intensity=k*20;halo.material.opacity=k*.85;halo.scale.setScalar(16+16*k+Math.sin(t*2));lens.rotation.y=t*.5;beams.rotation.y=t*.42;beams.visible=k>.01;beams.children.forEach(b=>b.material.uniforms.k.value=k);sea.material.uniforms.lk.value=k;sea.material.uniforms.la.value=PI/2-t*.42;
    D.forEach((d,i)=>{const u=(d.p+t*d.v/d.h)%1,grow=clamp(u*9,0,1),s=d.s*grow*(1-clamp((u-.86)/.14,0,1)),wob=u<.16?1+Math.sin(u*70)*.18*(1-u/.16):1;pv.set(d.x+Math.sin(t*.3+i)*u*2.4,-d.s*.5+Math.pow(u,1.25)*d.h,d.z+Math.cos(t*.26+i)*u*2.4);sv.set(s/Math.sqrt(wob),s*wob*(u<.1?1.35:1),s/Math.sqrt(wob));m4.compose(pv,q0,sv);drops.setMatrixAt(i,m4)});drops.instanceMatrix.needsUpdate=true;
    cloths.forEach(o=>{o.rotation.x=Math.sin(t*1.1+o.ph)*.16+Math.sin(t*2.3+o.ph*2)*.06+.1});swing.rotation.x=Math.sin(t*1.25)*.14;
    ppl.forEach((p,i)=>{p.t+=dt;const dx=cam.position.x-p.g.position.x,dz=cam.position.z-p.g.position.z,d=Math.hypot(dx,dz),look=d<11,a=look&&i<2?Math.atan2(dx,dz):p.face,cur=p.g.rotation.y;let e=Math.atan2(Math.sin(a-cur),Math.cos(a-cur));p.g.rotation.y+=e*Math.min(1,dt*2.2);p.head.rotation.y=clamp(look?Math.atan2(Math.sin(Math.atan2(dx,dz)-p.g.rotation.y),Math.cos(Math.atan2(dx,dz)-p.g.rotation.y)):Math.sin(p.t*.3)*.3,-1,1);p.head.rotation.x=(who===i?Math.sin(p.t*5)*.05:0)+Math.sin(p.t*.7)*.025;const br=Math.sin(p.t*1.5)*.006;p.g.scale.y=p.g.scale.x*(1+br);p.arms[0].rotation.x=who===i?-.35+Math.sin(p.t*2.1)*.22:-.08;p.arms[1].rotation.x=who===i?-.2+Math.sin(p.t*1.7+1)*.2:-.05});
    sun.position.copy(cam.position).addScaledVector(SUN2,130);sun.target.position.copy(cam.position)};
  // where your feet may go
  A.walk=(x,z,up)=>{if(up){let a=x,b=z+212,r=Math.hypot(a,b);const k=r<3.6?3.6/Math.max(r,.01):r>6.7?6.7/r:1;return[a*k,b*k-212]}
    for(let i=0;i<3;i++){for(const[bx,bz,r]of A.blocks){const d=Math.hypot(x-bx,z-bz);if(d<r+.35&&d>0){x=bx+(x-bx)/d*(r+.35);z=bz+(z-bz)/d*(r+.35)}}{const d=Math.hypot(x,z+212);if(d<6.7){x=x/d*6.7;z=(z+212)/d*6.7-212}}
      const n=near(x,z)[0];if(n>-.5){const e=.3,gx=near(x+e,z)[0]-near(x-e,z)[0],gz=near(x,z+e)[0]-near(x,z-e)[0],l=Math.hypot(gx,gz)||1;x-=gx/l*(n+.5);z-=gz/l*(n+.5)}}return[x,z]};
  A.floor=(x,z,up)=>up?ty+TOP+.35:Math.hypot(x,z-120)<11?3.3:surf(x,z);
  return A}
