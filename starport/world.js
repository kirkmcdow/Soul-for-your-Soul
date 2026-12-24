// Everything outside the windshield, plus the distance function used for collisions and assists.
import * as THREE from './three.js';
import {bakeGlass} from './glass.js';
import {buildHarbor,IN,OUT,HL,RIB0,RIBD} from './harbor.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
let seed=7;export const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
export const SUN=V(.62,.34,-.42).normalize();

const NOISE=`
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;

// The path of gates. Traffic uses it too.
export const curve=new THREE.CatmullRomCurve3([V(0,40,2550),V(130,60,1950),V(-170,-50,1420),V(60,20,900),V(0,0,430),V(0,0,0),V(0,0,-430),V(480,170,-1080),V(1300,230,-900),V(1680,60,0),V(1350,-110,1200),V(700,0,2200)],true,'centripetal');
export const GATES=curve.points.slice(1).map(p=>p.clone());
const N=900,samples=curve.getSpacedPoints(N);
export const LENGTH=curve.getLength();
export function along(t,out){t=((t%1)+1)%1*N;const i=t|0;return out.lerpVectors(samples[i],samples[(i+1)%N],t-i)}

export function merge(parts){ // [{g,c,at,rot,scale}]
  let n=0;const gs=parts.map(p=>{const g=(p.g.index?p.g.toNonIndexed():p.g.clone()),m=new THREE.Matrix4().compose(V(...(p.at||[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot||[0,0,0]))),V(...(p.scale||[1,1,1])));g.applyMatrix4(m);n+=g.attributes.position.count;return g});
  const P=new Float32Array(n*3),Q=new Float32Array(n*3),C=new Float32Array(n*3);let o=0;
  gs.forEach((g,i)=>{const c=new THREE.Color(parts[i].c),k=g.attributes.position.count;P.set(g.attributes.position.array,o*3);Q.set(g.attributes.normal.array,o*3);for(let j=0;j<k;j++)C.set([c.r,c.g,c.b],(o+j)*3);o+=k});
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(P,3));r.setAttribute('normal',new THREE.BufferAttribute(Q,3));r.setAttribute('color',new THREE.BufferAttribute(C,3));return r}

function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}

export function buildWorld(renderer,small){
  const scene=new THREE.Scene(),W={scene,extra:[],pad:false};
  // --- sky, painted once into a cube map
  const sky=new THREE.Scene();
  sky.add(new THREE.Mesh(new THREE.BoxGeometry(10,10,10),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:{value:SUN}},
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d;uniform vec3 sun;${NOISE}
    void main(){vec3 p=normalize(d);vec3 w=vec3(fbm(p*2.+3.),fbm(p*2.+11.),fbm(p*2.+23.));
    float band=exp(-pow(dot(p,normalize(vec3(.25,.9,.3)))*2.1,2.));
    float a=fbm(p*2.6+w*1.9),b=fbm(p*5.+w*2.6+7.),lane=smoothstep(.44,.68,fbm(p*3.4+w*2.2+31.));
    float s=max(dot(p,sun),0.);
    vec3 c=vec3(.004,.012,.018);
    c+=band*smoothstep(.36,.82,a)*mix(vec3(.02,.13,.16),vec3(.42,.13,.13),smoothstep(.35,.7,b));
    c+=band*pow(smoothstep(.48,.85,a*.6+b*.5),2.)*vec3(1.1,.52,.2);
    c*=1.-.82*lane*band;
    c+=vec3(1.,.62,.3)*(pow(s,6.)*.10+pow(s,40.)*.25)*(.4+a);
    c+=(h3(p*913.)-.5)*.002;gl_FragColor=vec4(max(c,0.),1.);}`})));
  const crt=new THREE.WebGLCubeRenderTarget(small?640:1024,{type:THREE.HalfFloatType});
  new THREE.CubeCamera(.1,50,crt).update(renderer,sky);
  scene.background=crt.texture;
  const pm=new THREE.PMREMGenerator(renderer);W.env=pm.fromCubemap(crt.texture).texture;
  scene.environment=W.env;scene.environmentIntensity=1.1;
  // stars
  {const n=2600,p=new Float32Array(n*3),c=new Float32Array(n*3),z=new Float32Array(n);const v=V(0,0,0);
   for(let i=0;i<n;i++){v.set(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(30000);v.toArray(p,i*3);const b=Math.pow(rnd(),5)*1.6+.18,t=rnd();c.set([b*(t>.7?1:.8),b*.88,b*(t>.7?.7:1.1)],i*3);z[i]=1.2+Math.pow(rnd(),8)*3.5}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('s',new THREE.BufferAttribute(z,1));
   W.stars=new THREE.Points(g,new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{pr:{value:1}},
     vertexShader:`attribute float s;varying vec3 c;uniform float pr;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*pr;}`,
     fragmentShader:`varying vec3 c;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.1,r),1.);}`}));W.stars.frustumCulled=false;scene.add(W.stars)}
  const glow=W.glowTex=canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.12,'#ffffffcc');g.addColorStop(.35,'#ffffff33');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,w,w)});
  // sun
  W.sun=new THREE.Group();[[2600,'#fff3dc',1],[9000,'#ff9d4d',.45]].forEach(([s,c,o])=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:new THREE.Color(c).multiplyScalar(2.5),opacity:o,blending:THREE.AdditiveBlending,depthWrite:false}));m.scale.setScalar(s);W.sun.add(m)});scene.add(W.sun);
  const dl=new THREE.DirectionalLight('#ffe0b8',3.4);dl.position.copy(SUN).multiplyScalar(100);scene.add(dl);
  scene.add(new THREE.HemisphereLight('#7fb0b5','#5a2f33',.35));

  // --- gas giant, bands painted once into a texture
  {const rt=new THREE.WebGLRenderTarget(1024,512,{wrapS:THREE.RepeatWrapping,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),q=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
   q.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 u;${NOISE}
    void main(){float th=u.x*6.28318,ph=(u.y-.5)*3.14159;vec3 p=vec3(cos(th)*cos(ph),sin(ph),sin(th)*cos(ph));
    vec3 w=vec3(fbm(p*3.+1.),fbm(p*vec3(3.,9.,3.)+5.),fbm(p*4.+9.));float y=p.y*7.+(w.x-.5)*1.5+(w.y-.5)*1.1;
    float a=fbm(vec3(y*1.2,w.z*1.5,2.)),b=fbm(p*vec3(6.,26.,6.)+w*3.);
    vec3 c=mix(vec3(.10,.30,.32),vec3(.72,.66,.50),smoothstep(.3,.66,a));c=mix(c,vec3(.62,.27,.18),smoothstep(.56,.74,b)*.75);c=mix(c,vec3(.93,.86,.72),smoothstep(.55,.8,fbm(vec3(y*2.4,1.,w.x*3.)))*.7);
    gl_FragColor=vec4(sqrt(c*(.75+.5*b)),1.);}`})));
   renderer.setRenderTarget(rt);renderer.render(q,oc);renderer.setRenderTarget(null);
   const R=4300,at=V(-5600,-1300,-9200),tilt=new THREE.Euler(.42,0,.36),ax=V(0,1,0).applyEuler(tilt);
   const pl=new THREE.Mesh(new THREE.SphereGeometry(R,96,64),new THREE.ShaderMaterial({uniforms:{m:{value:rt.texture},sun:{value:SUN},ax:{value:ax}},
    vertexShader:`varying vec2 u;varying vec3 n,w;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`varying vec2 u;varying vec3 n,w;uniform sampler2D m;uniform vec3 sun,ax;void main(){vec3 N=normalize(n),E=normalize(cameraPosition-w);vec3 c=texture2D(m,u).rgb;c*=c;
     float l=dot(N,sun),day=smoothstep(-.12,.55,l),rim=1.-max(dot(N,E),0.);
     float h=dot(N,ax)/max(.05,dot(sun,ax));float rr=length(N+sun*(-h));float sh=(h<0.&&rr>1.35&&rr<2.2)?.45:1.;
     c*=day*.5*sh;c+=vec3(1.,.42,.2)*smoothstep(.25,-.05,abs(l-.06))*.10;c+=vec3(.35,.8,.85)*pow(rim,3.2)*smoothstep(-.25,.5,l)*.6;
     gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
   pl.position.copy(at);pl.rotation.copy(tilt);scene.add(pl);
   const ring=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*2.25,160,1),new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{sun:{value:SUN},o:{value:at},R:{value:R}},
    vertexShader:`varying vec3 w;varying float r;uniform float R;void main(){r=length(position.xy)/R;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`varying vec3 w;varying float r;uniform vec3 sun,o;uniform float R;${NOISE}void main(){float a=fbm(vec3(r*26.,1.,1.))*.75+n3(vec3(r*190.,3.,1.))*.35;a*=smoothstep(1.35,1.42,r)*smoothstep(2.25,2.1,r)*(1.-smoothstep(.0,.012,.02-abs(r-1.83)));
     vec3 q=w-o;float t=dot(q,sun);float d=length(q-sun*t);float s=t<0.?smoothstep(R*.96,R*1.02,d):1.;
     gl_FragColor=vec4(vec3(.95,.78,.56)*a*(.05+1.3*s),a*.85);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
   ring.position.copy(at);ring.rotation.copy(tilt);ring.rotateX(-Math.PI/2);scene.add(ring)}

  // --- rocks
  const grain=canvasTex(256,256,(x,w)=>{const im=x.createImageData(w,w);for(let i=0;i<w*w;i++){let v=0;for(let o=4;o<=64;o*=2){const X=(i%w)/w*o,Y=(i/w|0)/w*o,xi=X|0,yi=Y|0,fx=X-xi,fy=Y-yi,h=(a,b)=>{const s=Math.sin((a%o)*127.1+(b%o)*311.7+o)*43758.5;return s-Math.floor(s)};v+=((h(xi,yi)*(1-fx)+h(xi+1,yi)*fx)*(1-fy)+(h(xi,yi+1)*(1-fx)+h(xi+1,yi+1)*fx)*fy)/Math.pow(o,.45)}v=Math.max(0,Math.min(255,v*150));im.data.set([v,v,v,255],i*4)}x.putImageData(im,0,0)},false);grain.generateMipmaps=true;
  const rock=new THREE.MeshStandardMaterial({color:'#8b7462',roughness:.95,metalness:.05,envMapIntensity:.5});
  rock.onBeforeCompile=s=>{s.uniforms.gr={value:grain};
    s.vertexShader='varying vec3 vO;varying vec3 vN2;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position*length(instanceMatrix[0].xyz)*.045+instanceMatrix[3].xyz*.013;vN2=abs(normal);');
    s.fragmentShader='varying vec3 vO;varying vec3 vN2;uniform sampler2D gr;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 bw=vN2/(vN2.x+vN2.y+vN2.z);float g1=texture2D(gr,vO.yz).r*bw.x+texture2D(gr,vO.zx).r*bw.y+texture2D(gr,vO.xy).r*bw.z;float g2=texture2D(gr,vO.xy*5.3+vO.z).r;diffuseColor.rgb*=.25+1.9*g1*(.5+g2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.26,.26),smoothstep(.5,.8,g1)*.5);')};
  const rocks=[];W.keepA=V(1500,-300,1050);W.keepB=V(900,-330,-1500);
  const nearCurve=p=>{let m=1e9;for(let i=0;i<N;i+=4)m=Math.min(m,p.distanceToSquared(samples[i]));return Math.sqrt(m)};
  const p=V(0,0,0),d=V(0,0,0);let tries=0;const want=small?210:270;
  while(rocks.length<want&&tries++<9000){const canyon=rocks.length<want*.55,t=canyon?rnd()*.165:.56+rnd()*.42,r=canyon?7+Math.pow(rnd(),2.4)*85:4+Math.pow(rnd(),4)*95;
    along(t,p);d.set(rnd()-.5,(rnd()-.5)*.8,rnd()-.5).normalize();p.addScaledVector(d,r+36+Math.pow(rnd(),canyon?1.8:1.1)*(canyon?300:620));
    if(p.distanceTo(W.keepA)<r+60||p.distanceTo(W.keepB)<r+75)continue;
    if(nearCurve(p)<r*1.15+36||p.length()<560+r*1.2||(p.x>1720&&p.x<2150&&Math.abs(p.z)<700))continue;
    if(rocks.some(k=>k.p.distanceTo(p)<(k.r+r)*.8))continue;rocks.push({p:p.clone(),r})}
  [[W.keepA,64],[W.keepB,80]].forEach(([c,k])=>{for(let i=0;i<9;i++){const r=14+rnd()*30,a=i/9*6.28+rnd()*.4,el=(rnd()-.5)*1.1;rocks.push({p:c.clone().add(V(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)).multiplyScalar(k+r*1.1+rnd()*40)),r})}});
  W.rocks=rocks;
  for(let k=0;k<3;k++){const g=new THREE.IcosahedronGeometry(1,small?5:7),a=g.attributes.position,nn=g.attributes.normal,o=k*13.7;
    const f=(x,y,z)=>{let s=.88;s+=.2*Math.sin(x*2.1+o)*Math.sin(y*1.9+o*2)+.14*Math.sin(z*3.3+o)*Math.sin(x*2.7-o);
      for(let c=0;c<7;c++){const cx=Math.sin(c*2.4+o)*Math.cos(c*1.3+k),cy=Math.sin(c*1.3+k),cz=Math.cos(c*2.4+o)*Math.cos(c*1.3+k),q=Math.acos(Math.max(-1,Math.min(1,x*cx+y*cy+z*cz))),R=.28+.07*(c%4);if(q<R*1.3){const e=q/R;s+=e<1?-.13*(1-e*e*e)+.035:.035*(1-(e-1)/.3)}}
      return s+.035*Math.sin(x*9+o)*Math.sin(y*11)*Math.sin(z*10+o)};
    const A=V(0,0,0),B=V(0,0,0),T=V(0,0,0),U=V(0,0,0),n=V(0,0,0),at=(v,out)=>{out.copy(v).normalize();return out.multiplyScalar(f(out.x,out.y,out.z))};
    for(let i=0;i<a.count;i++){n.fromBufferAttribute(a,i).normalize();(Math.abs(n.y)<.8?T.set(0,1,0):T.set(1,0,0)).cross(n).normalize();U.crossVectors(n,T);const P0=at(n,V(0,0,0)),e=.02;at(A.copy(n).addScaledVector(T,e),A);at(B.copy(n).addScaledVector(U,e),B);A.sub(P0);B.sub(P0);A.cross(B).normalize();if(A.dot(n)<0)A.negate();a.setXYZ(i,P0.x,P0.y,P0.z);nn.setXYZ(i,A.x,A.y,A.z)}
    const mine=rocks.filter((_,i)=>i%3===k),im=new THREE.InstancedMesh(g,rock,mine.length),m=new THREE.Matrix4(),q=new THREE.Quaternion();
    mine.forEach((r,i)=>{q.setFromEuler(new THREE.Euler(rnd()*6,rnd()*6,rnd()*6));m.compose(r.p,q,V(r.r,r.r*(.75+rnd()*.35),r.r));im.setMatrixAt(i,m)});im.frustumCulled=false;scene.add(im)}

  // --- Halloway Ring
  const hull=(em,rx,ry)=>{const lit=canvasTex(512,512,(x,w)=>{x.fillStyle='#000';x.fillRect(0,0,w,w);for(let r=0;r<16;r++){if(r%4===3)continue;for(let c=0;c<64;c++)if(Math.random()<em*(r%4===1?1.3:.7)){x.fillStyle=['#ffd08a','#ffb75c','#fff0d0','#9fe0dd'][Math.random()*3.25|0];x.globalAlpha=.5+Math.random()*.5;x.fillRect(c*8+2,r*32+11,4,9)}}x.globalAlpha=1});
    const base=canvasTex(512,512,(x,w)=>{x.fillStyle='#b9ab94';x.fillRect(0,0,w,w);for(let i=0;i<240;i++){const s=16*(1+(Math.random()*5|0));x.fillStyle=['#a99b84','#c9bca4','#8f8574','#5f7a78','#b0a28b'][Math.random()*5|0];x.globalAlpha=.55;x.fillRect((Math.random()*32|0)*16,(Math.random()*32|0)*16,s,16*(1+(Math.random()*2|0)))}x.globalAlpha=.5;x.fillStyle='#3a342c';for(let i=0;i<32;i++){x.fillRect(0,i*16,w,1);if(i%2)x.fillRect(i*16,0,1,w)}x.globalAlpha=.7;x.fillStyle='#a5432c';x.fillRect(0,112,w,10)});
    lit.repeat.set(rx,ry);base.repeat.set(rx,ry);return new THREE.MeshStandardMaterial({map:base,emissiveMap:lit,emissive:'#fff',emissiveIntensity:1.9,roughness:.7,metalness:.35})};
  const st=new THREE.Group();scene.add(st);W.station=st;
  const ringG=new THREE.TorusGeometry(430,44,small?16:22,small?120:180);st.add(new THREE.Mesh(ringG,hull(.55,26,3)));
  const out=new THREE.Mesh(new THREE.CylinderGeometry(OUT,OUT,HL*2,64,1,true),hull(.4,8,7));out.rotation.x=Math.PI/2;st.add(out);
  const inn=new THREE.Mesh(new THREE.CylinderGeometry(IN,IN,HL*2,64,1,true),(()=>{const m=hull(.10,8,7);m.side=THREE.BackSide;m.envMapIntensity=.15;m.emissiveIntensity=1.2;return m})());inn.rotation.x=Math.PI/2;st.add(inn);
  [HL,-HL].forEach(z=>{const f=new THREE.Mesh(new THREE.RingGeometry(IN,OUT,64),new THREE.MeshStandardMaterial({color:'#c9bca4',roughness:.6,metalness:.4,side:THREE.DoubleSide}));f.position.z=z;st.add(f)});
  const sp=[],dk=[];for(let i=0;i<6;i++){const a=i*Math.PI/3+.3,c=Math.cos(a),s=Math.sin(a);sp.push({g:new THREE.CylinderGeometry(11,15,272,10),c:'#b9ab94',at:[c*252,s*252,0],rot:[0,0,a-Math.PI/2]});
    [150,210,270,330].forEach(r=>sp.push({g:new THREE.CylinderGeometry(17,17,7,10),c:'#7c4a36',at:[c*r,s*r,0],rot:[0,0,a-Math.PI/2]}));
    dk.push({g:new THREE.BoxGeometry(60,34,70),c:'#8d9c98',at:[c*492,s*492,0],rot:[0,0,a]},{g:new THREE.CylinderGeometry(3,3,120,6),c:'#d8cbb3',at:[c*520,s*520,40],rot:[1.57,0,0]})}
  st.add(new THREE.Mesh(merge(sp.concat(dk)),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.35})));
  // people having breakfast behind the tunnel windows
  const gal=canvasTex(2048,128,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ffd595');g.addColorStop(.7,'#f2a24e');g.addColorStop(1,'#8d4a22');x.fillStyle=g;x.fillRect(0,0,w,h);
    for(let i=0;i<26;i++){x.fillStyle='#7a4a2c';x.fillRect(i*80+18,92,30,5);x.fillRect(i*80+31,95,4,33);x.fillStyle='#fff1cf';x.beginPath();x.arc(i*80+33,14,6,0,7);x.fill()}
    for(let i=0;i<88;i++){const X=Math.random()*w,s=(Math.random()<.22?.62:.92)+Math.random()*.16,H=78*s,sit=Math.random()<.35,y=h-H+(sit?16:0);x.fillStyle=['#3b2320','#27383b','#5a2a24','#3a3550','#4e4a2a'][Math.random()*5|0];
      x.beginPath();x.arc(X,y+7*s,7.5*s,0,7);x.fill();x.beginPath();x.roundRect(X-10*s,y+16*s,20*s,H,7*s);x.fill();if(Math.random()<.4){x.lineWidth=5*s;x.lineCap='round';x.strokeStyle=x.fillStyle;x.beginPath();x.moveTo(X+8*s,y+22*s);x.lineTo(X+18*s,y+4*s);x.stroke()}}
    x.fillStyle='#2b211a';for(let i=0;i<=16;i++)x.fillRect(i*128-3,0,6,h);x.fillRect(0,0,w,5);x.fillRect(0,h-6,w,6)});
  gal.repeat.set(3.4,1);const gm=new THREE.MeshBasicMaterial({map:gal,color:new THREE.Color(.95,.9,.85),side:THREE.DoubleSide});
  // two galleries, left and right of the lane, upright to a ship flying level
  [1,-1].forEach(s=>[[-22,91.5],[-4,94],[14,93]].forEach(([y,x])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(HL*2-10,11.5),gm);m.position.set(s*x,y,0);m.rotation.y=-s*Math.PI/2;st.add(m)}));
  const rib=new THREE.InstancedMesh(new THREE.TorusGeometry(IN-1.2,1,6,64),new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.72,.2)}),14),mm=new THREE.Matrix4();for(let i=0;i<14;i++)rib.setMatrixAt(i,mm.makeTranslation(0,0,RIB0+i*RIBD));rib.frustumCulled=false;st.add(rib);

  // --- lights on things that blink
  const blink=[];const bl=(x,y,z,c,s,ph)=>blink.push({p:V(x,y,z),c:new THREE.Color(c),s,ph});
  for(let i=0;i<24;i++){const a=i*Math.PI/12;bl(Math.cos(a)*480,Math.sin(a)*480,0,i%2?'#ff5038':'#ffe2b0',26,i*.13)}
  // lane lights: pairs you skim between
  const lane=[],T=V(0,0,0);for(let i=0;i<N;i+=6){const a=samples[i],b=samples[(i+1)%N];T.subVectors(b,a).normalize();const r=V(0,0,0).crossVectors(T,V(0,1,0)).normalize();if(Math.abs(a.z)<360&&Math.abs(a.x)<90)continue;[-1,1].forEach(s=>lane.push(a.clone().addScaledVector(r,s*24).add(V(0,-15,0))))}
  {const im=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.55),new THREE.MeshBasicMaterial({color:new THREE.Color(.9,2.2,2.1)}),lane.length);lane.forEach((q,i)=>im.setMatrixAt(i,mm.makeTranslation(q.x,q.y,q.z)));im.frustumCulled=false;scene.add(im)}

  // --- gates
  W.gates=GATES.map((g,i)=>{const o=new THREE.Group();o.position.copy(g);const t=(i+1)/12;const a=curve.getTangent(t);o.lookAt(g.clone().add(a));
    const ringM=new THREE.Mesh(new THREE.TorusGeometry(37,.9,8,64),new THREE.MeshBasicMaterial({color:'#ffc65c'}));
    const veil=new THREE.Mesh(new THREE.RingGeometry(26,37,64),new THREE.MeshBasicMaterial({color:'#ffb23c',transparent:true,opacity:.1,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));o.add(ringM,veil);scene.add(o);return{o,ringM,veil,n:a.clone(),p:g,flash:0}});

  // --- ships
  const hm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35}),lm=new THREE.MeshBasicMaterial({vertexColors:true});
  const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z),cyl=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,n),sph=(r)=>new THREE.SphereGeometry(r,14,10);
  const kinds={
    hauler:c=>[[{g:box(7,6,8),c,at:[0,0,-14]},{g:box(3,3,30),c:'#6d665a'},{g:cyl(4.5,4.5,8),c:'#c8b48f',at:[0,0,-4],rot:[1.57,0,0]},{g:cyl(4.5,4.5,8),c:'#5f7a78',at:[0,0,5],rot:[1.57,0,0]},{g:box(12,3,5),c,at:[0,0,14]}],[{g:box(5.6,1.8,.4),c:'#ffd89a',at:[0,1,-18.1]},{g:cyl(1.5,1.9,1),c:'#7fe9ff',at:[4,0,17],rot:[1.57,0,0]},{g:cyl(1.5,1.9,1),c:'#7fe9ff',at:[-4,0,17],rot:[1.57,0,0]}]],
    shuttle:c=>[[{g:new THREE.CapsuleGeometry(4,18,6,14),c:'#efe4cd',rot:[1.57,0,0]},{g:box(20,.8,6),c,at:[0,-1.5,5]},{g:box(.8,7,5),c,at:[0,5,8]}],[...Array(7)].map((_,i)=>({g:box(8.15,1.3,1.3),c:'#ffdf9e',at:[0,.9,-8+i*2.5]})).concat({g:cyl(1.8,2.2,1),c:'#ffb05c',at:[0,0,13.4],rot:[1.57,0,0]},{g:box(5,1.5,.6),c:'#fff0cc',at:[0,1.7,-12.1]})],
    tug:c=>[[{g:box(8,7,9),c},{g:cyl(3,3,12),c:'#514b42',at:[6,-1,2],rot:[1.57,0,0]},{g:cyl(3,3,12),c:'#514b42',at:[-6,-1,2],rot:[1.57,0,0]},{g:box(2,2,8),c:'#a5432c',at:[2.5,-3,-7]},{g:box(2,2,8),c:'#a5432c',at:[-2.5,-3,-7]}],[{g:box(6,2.6,.4),c:'#ffd89a',at:[0,1.4,-4.6]},{g:cyl(2.2,2.6,.8),c:'#ffa04a',at:[6,-1,8.3],rot:[1.57,0,0]},{g:cyl(2.2,2.6,.8),c:'#ffa04a',at:[-6,-1,8.3],rot:[1.57,0,0]}]],
    courier:c=>[[{g:new THREE.ConeGeometry(3.4,17,10),c,rot:[-1.57,0,0]},{g:box(15,.6,5),c:'#efe4cd',at:[0,-.4,5]},{g:cyl(1.6,1.6,8),c:'#514b42',at:[5,0,5],rot:[1.57,0,0]},{g:cyl(1.6,1.6,8),c:'#514b42',at:[-5,0,5],rot:[1.57,0,0]}],[{g:sph(1.7),c:'#bff3ee',at:[0,1.7,-1],scale:[1,.8,2]},{g:cyl(1.2,1.5,.8),c:'#9ff0ff',at:[5,0,9.3],rot:[1.57,0,0]},{g:cyl(1.2,1.5,.8),c:'#9ff0ff',at:[-5,0,9.3],rot:[1.57,0,0]}]],
  };
  const beacon=()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffe9c4',blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.setScalar(16);return s};
  const make=(k,c,s=1)=>{const o=new THREE.Group(),[h,l]=kinds[k](c);const lights=merge(l),q=lights.attributes.color;for(let i=0;i<q.array.length;i++)q.array[i]*=2.2;o.add(new THREE.Mesh(merge(h),hm),new THREE.Mesh(lights,lm));const b=beacon();b.position.set(0,0,-16);o.add(b);o.beacon=b;o.scale.setScalar(s);scene.add(o);return o};
  W.make=make;
  // Argent, a moon like a drop of mercury, with light nine on it
  {const R=900,p=V(-6300,950,3300),g=new THREE.IcosahedronGeometry(R,small?24:40),a=g.attributes.position,q=V(0,0,0);for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i).normalize();const h=1+.006*Math.sin(q.x*9+q.z*4)*Math.sin(q.y*7)+.004*Math.sin(q.z*17+q.y*5);a.setXYZ(i,q.x*R*h,q.y*R*h,q.z*R*h)}
   const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#f2ece6',metalness:1,roughness:.06,envMapIntensity:1.5}));g.computeVertexNormals();for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i).normalize();g.attributes.normal.setXYZ(i,q.x+.05*Math.sin(q.y*31+q.x*13),q.y+.05*Math.sin(q.x*29+q.z*11),q.z+.05*Math.sin(q.z*23+q.y*17))}m.position.copy(p);scene.add(m);
   const air=new THREE.Mesh(new THREE.SphereGeometry(R*1.05,48,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{s:{value:SUN}},vertexShader:`varying vec3 n,w;void main(){n=normal;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,fragmentShader:`varying vec3 n,w;uniform vec3 s;void main(){float r=dot(normalize(n),normalize(w-cameraPosition));gl_FragColor=vec4(vec3(1.,.55,.38)*pow(clamp(r*2.6,0.,1.),2.)*(.25+.75*smoothstep(-.4,.6,dot(n,s)))*.55,1.);}`}));air.position.copy(p);scene.add(air);
   const l=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:new THREE.Color(2.4,1.6,.7),blending:THREE.AdditiveBlending,depthWrite:false}));l.position.copy(p).add(V(571,208,-684));l.scale.setScalar(260);l.visible=false;scene.add(l);W.moon={o:m,p,r:R,light:l}}
  // Viridian, a glass forest seen from far off: a lamp somebody leaded together
  {const R=800,p=V(3300,1550,5100),tex=bakeGlass(renderer,small),vs=`varying vec3 n,o,w;void main(){n=normal;o=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`;
   const m=new THREE.Mesh(new THREE.SphereGeometry(R,72,48),new THREE.ShaderMaterial({uniforms:{g:{value:tex},s:{value:SUN},gold:{value:0}},vertexShader:vs,fragmentShader:`varying vec3 n,o,w;uniform sampler2D g;uniform vec3 s;uniform float gold;
     void main(){vec3 N=normalize(n),a=abs(N),E=normalize(cameraPosition-w);vec3 k=a/max(a.x,max(a.y,a.z));vec2 u=k.x>.999?o.yz:k.y>.999?o.xz:o.xy;float seam=1.-smoothstep(.985,1.,max(min(k.x,k.y),max(min(k.y,k.z),min(k.x,k.z))));
     u/=${R}.;vec4 t=texture2D(g,u*1.6),b=texture2D(g,u*.42+.37);vec3 c=t.rgb*mix(vec3(.55),b.rgb*1.9,.75);c=mix(c,vec3(1.,.62,.14)*dot(c,vec3(.6)),gold*.75);float lead=t.a*mix(.35,1.,b.a)*mix(.25,1.,seam);
     float l=dot(N,s),day=smoothstep(-.25,.7,l);float f=max(dot(N,E),0.);c*=lead*(.30+1.5*day)*(.75+.6*pow(f,2.));c+=vec3(1.,.9,.7)*pow(max(dot(reflect(-E,N),s),0.),60.)*lead*1.6;c+=vec3(.25,.75,.42)*pow(1.-f,3.)*(.15+day)*.8;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));m.position.copy(p);scene.add(m);
   const air=new THREE.Mesh(new THREE.SphereGeometry(R*1.06,48,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,uniforms:{s:{value:SUN}},vertexShader:vs,fragmentShader:`varying vec3 n,o,w;uniform vec3 s;void main(){float r=dot(normalize(n),normalize(w-cameraPosition));gl_FragColor=vec4(vec3(.35,.95,.5)*pow(clamp(r*2.5,0.,1.),2.)*(.2+.8*smoothstep(-.4,.6,dot(n,s)))*.5,1.);}`}));air.position.copy(p);scene.add(air);W.green={o:m,p,r:R,tex}}
  // light eleven, a long way out. What you do decides whether it keeps burning.
  {const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:new THREE.Color(2.4,1.7,.8),blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(7200,2300,-5200);scene.add(m);W.eleven={m,lit:1,k:1}}
  // two things the first adventure needs, waiting in the rocks
  const spots=W.spots={skiff:V(1500,-300,1050),box:V(900,-330,-1500)};
  {const o=make('courier','#5b8f9c',.9);o.position.copy(spots.skiff);o.rotation.set(.35,2.1,.5);W.skiff={o,p:o.position,r:9,lights(on){o.children[1].visible=on;o.beacon.visible=on}};W.skiff.lights(false);W.extra.push(W.skiff);
   const b=new THREE.Group();b.add(new THREE.Mesh(merge([{g:box(17,15,40),c:'#a07a3a'},{g:box(17.4,1,40.4),c:'#6d5226',at:[0,5,0]},{g:box(17.4,1,40.4),c:'#6d5226',at:[0,-5,0]},{g:box(17.5,4,14),c:'#efe0c0',at:[0,0,4]}]),hm));const lg=merge([[-1,-1],[1,-1],[-1,1],[1,1]].flatMap(([x,y])=>[-1,1].map(z=>({g:sph(.8),c:'#ffb65c',at:[x*8.6,y*7.6,z*20]}))).concat({g:box(17.7,.5,14),c:'#8fe3da',at:[0,-2.7,4]}));for(let i=0;i<lg.attributes.color.array.length;i++)lg.attributes.color.array[i]*=2.4;const lm2=new THREE.Mesh(lg,lm);b.add(lm2);lm2.visible=false;b.position.copy(spots.box);b.rotation.set(.3,.8,.2);scene.add(b);W.box={o:b,p:b.position,r:22,lights(on){lm2.visible=on}};W.extra.push(W.box);
   // somebody parked nearby, pretending not to be
   const w=make('tug','#5a5f3a');w.position.copy(spots.box).add(V(52,20,30));w.lookAt(spots.box);w.beacon.visible=false;w.visible=false;W.wickShip=w}
  // who, start, speed (minus = coming toward you), side of lane
  W.ships=[['juno','courier','#b33a4a',.15,-66,-25,3],['teo','hauler','#a5502c',.055,52,27,-2],['ines','shuttle','#28708b',.33,-48,-24,0],['bram','tug','#c39a3b',.27,44,27,3],['wick','tug','#5a5f3a',.86,-40,-26,-4],['otis','hauler','#46603f',.78,46,28,1],['marge','hauler','#6b4c7a',.44,-52,-27,-3],
    [null,'courier','#33565a',.62,-85,-26,4],[null,'hauler','#4c4a63',.72,58,29,0],[null,'shuttle','#7a2f1d',.47,-60,-27,3]]
    .map(([who,k,c,t,v,side,y])=>({who,o:make(k,c),t,v,side,y,p:V(0,0,0),vel:V(0,0,0),r:9,flash:0}));
  // local traffic that circles the ring
  W.local=[...Array(small?8:12)].map((_,i)=>({o:make(['courier','tug','shuttle'][i%3],['#8a3b2b','#33565a','#c39a3b','#4c4a63'][i%4],.8),R:560+rnd()*240,a:rnd()*6.28,w:(rnd()<.5?-1:1)*(.045+rnd()*.05),ti:rnd()*1.2-.6,tz:rnd()*1.2-.6}));
  // Long Patience
  {const o=new THREE.Group(),h=[{g:box(60,46,90),c:'#8f8574',at:[0,6,-255]},{g:box(26,26,520),c:'#6d665a'},{g:box(74,40,70),c:'#8f8574',at:[0,0,250]}],L=[];
   const cc=['#7c4a36','#5f7a78','#b9ab94','#4c4a63','#a07a3a'];for(let z=0;z<9;z++)[[-26,20],[26,20],[-26,-20],[26,-20]].forEach(([x,y],i)=>h.push({g:box(40,32,40),c:cc[(z*3+i*2)%5],at:[x,y,-180+z*45]}));
   for(let i=0;i<70;i++)L.push({g:box(.5,1.6,2.6),c:rnd()<.8?'#ffd08a':'#bff3ee',at:[(rnd()<.5?-1:1)*30.2,-10+(rnd()*6|0)*6,-295+(rnd()*20|0)*4.2]});for(let i=0;i<9;i++)L.push({g:box(3.4,3,.6),c:'#ffe2ac',at:[-20+i*5,18,-300.2]});
   [[-22,0],[22,0],[0,0]].forEach(([x,y])=>L.push({g:cyl(9,11,3,18),c:'#7fd9ff',at:[x,y,286],rot:[1.57,0,0]}));
   const lg=merge(L);const q=lg.attributes.color.array;for(let i=0;i<q.length;i++)q[i]*=2;o.add(new THREE.Mesh(merge(h),hm),new THREE.Mesh(lg,lm));const b=beacon();b.scale.setScalar(50);b.position.set(0,36,-250);o.add(b);o.beacon=b;scene.add(o);
   W.big={who:'hesper',o,p:o.position,vel:V(0,0,0),r:60,flash:0}}

  // blinking lights as one points cloud
  {const g=new THREE.BufferGeometry(),n=blink.length;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(blink.flatMap(b=>b.p.toArray())),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(blink.flatMap(b=>b.c.toArray())),3));g.setAttribute('i',new THREE.BufferAttribute(new Float32Array(blink.flatMap(b=>[b.s,b.ph])),2));
   W.blink=new THREE.Points(g,new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},h:{value:400},m:{value:glow}},
    vertexShader:`attribute vec2 i;varying vec3 c;uniform float t,h;void main(){c=color*(.15+2.*pow(max(0.,sin(t*2.2+i.y*6.28)),10.));vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(i.x*h/-q.z,2.,60.);}`,
    fragmentShader:`varying vec3 c;uniform sampler2D m;void main(){gl_FragColor=vec4(c*texture2D(m,gl_PointCoord).a,1.);}`}));W.blink.frustumCulled=false;scene.add(W.blink)}

  // --- dust that streaks past the glass
  {const n=small?420:700,p=new Float32Array(n*6),e=new Float32Array(n*2);for(let i=0;i<n;i++){const q=[rnd()*180,rnd()*180,rnd()*180];p.set(q,i*6);p.set(q,i*6+3);e[i*2+1]=1}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
   W.dust=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{o:{value:V(0,0,0)},v:{value:V(0,0,0)},k:{value:0}},
    vertexShader:`attribute float e;uniform vec3 o,v;uniform float k;varying float a;void main(){vec3 q=mod(position-o,180.)-90.;float d=length(q);a=smoothstep(90.,40.,d)*smoothstep(3.,14.,d)*k*(1.-e*.9);gl_Position=projectionMatrix*viewMatrix*vec4(o+q+v*.035*e,1.);}`,
    fragmentShader:`varying float a;void main(){gl_FragColor=vec4(vec3(1.,.86,.68)*a,1.);}`}));W.dust.frustumCulled=false;scene.add(W.dust)}

  // a line of light from Wren to something she is helping
  const bm=new THREE.Mesh(new THREE.CylinderGeometry(.35,.12,1,10,1,true),new THREE.MeshBasicMaterial({transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));bm.geometry.rotateX(Math.PI/2);bm.frustumCulled=false;scene.add(bm);const bs=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));scene.add(bs);let bt=null;
  W.beam=(p,c,s)=>{bt={p,t:s,s};bm.material.color.set(c).multiplyScalar(1.8);bs.material.color.set(c)};
  const beam=(dt,cam)=>{if(!bt)return;bt.t-=dt;const k=Math.max(0,Math.sin(Math.PI*(1-bt.t/bt.s)));b.set(0,-1.1,-3).applyQuaternion(cam.quaternion).add(cam.position);a.addVectors(b,bt.p).multiplyScalar(.5);bm.position.copy(a);bm.scale.set(1+.3*Math.sin(clock*30),1+.3*Math.sin(clock*27),b.distanceTo(bt.p));bm.lookAt(bt.p);bm.material.opacity=k*.55;bs.position.copy(bt.p);bs.scale.setScalar(26+30*k);bs.material.opacity=k*.8;if(bt.t<=0){bt=null;bm.material.opacity=bs.material.opacity=0}};
  W.harbor=buildHarbor(st,W,glow,small);W.pad=true;
  const a=V(0,0,0),b=V(0,0,0),t2=V(0,0,0),up=V(0,1,0),R=V(0,0,0);let clock=0;
  W.update=(dt,cam)=>{clock+=dt;
    for(const s of W.ships){s.t+=s.v*dt/LENGTH;along(s.t,a);along(s.t+.002*Math.sign(s.v),b);t2.subVectors(b,a).normalize();R.crossVectors(t2,up).normalize().multiplyScalar(Math.sign(s.v));
      a.addScaledVector(R,s.side);a.y+=s.y+Math.sin(clock*.5+s.side)*1.2;s.vel.subVectors(a,s.p).divideScalar(Math.max(dt,.001));s.p.copy(a);s.o.position.copy(a);s.o.lookAt(b.copy(a).sub(t2));s.flash=Math.max(0,s.flash-dt);s.o.beacon.material.opacity=s.flash>0?(Math.sin(clock*22)>0?1:.05):.35;s.o.beacon.scale.setScalar(s.flash>0?30:13)}
    for(const s of W.local){s.a+=s.w*dt;const f=q=>[Math.cos(q)*s.R,Math.sin(q)*s.R*.55+Math.cos(q)*s.R*s.ti,Math.sin(q)*s.R*s.tz+Math.cos(q*2)*40];s.o.position.set(...f(s.a));b.set(...f(s.a-.02*Math.sign(s.w)));s.o.lookAt(b);s.o.beacon.material.opacity=Math.sin(clock*3+s.R)>.6?.9:.1}
    const B=W.big;B.p.set(1925,120,Math.sin(clock*.012)*420);B.o.rotation.y=.04;B.flash=Math.max(0,B.flash-dt);B.o.beacon.material.opacity=B.flash>0?(Math.sin(clock*18)>0?1:.1):(Math.sin(clock*1.6)>.4?.7:.1);
    W.gates.forEach(g=>{g.flash=Math.max(0,g.flash-dt*1.4)});
    beam(dt,cam);W.harbor.update(dt,cam.position);W.eleven.k+=(W.eleven.lit-W.eleven.k)*Math.min(1,dt*.8);W.eleven.m.scale.setScalar((200+170*Math.pow(.5+.5*Math.sin(clock*.9),6))*W.eleven.k+.001);W.blink.material.uniforms.t.value=clock;W.sun.position.copy(cam.position).addScaledVector(SUN,24000);W.stars.position.copy(cam.position)};
  W.station6=[...Array(6)].map((_,i)=>[Math.cos(i*Math.PI/3+.3),Math.sin(i*Math.PI/3+.3)]);
  // signed distance to the nearest solid thing
  W.dist=p=>{const q=Math.hypot(p.x,p.y);let m=Math.max(Math.abs(q-107)-11,Math.abs(p.z)-HL);m=Math.min(m,Math.hypot(q-430,p.z)-46);
    if(Math.abs(p.z)<90)for(const[c,s]of W.station6){const l=Math.max(OUT,Math.min(500,p.x*c+p.y*s));m=Math.min(m,Math.hypot(p.x-c*l,p.y-s*l,p.z)-(l>450?42:18))}
    if(q<IN+6&&Math.abs(p.z)<HL){const x=Math.abs(p.x);m=Math.min(m,Math.max(40-x,Math.abs(p.y+47)-3),Math.max(64-x,Math.abs(p.y-30)-2));if(W.pad){const f=Math.hypot(p.x,p.z-150);m=Math.min(m,Math.max(f-10,Math.abs(p.y+2.5)-.6),Math.max(f-3.6,p.y+2))}}
    m=Math.min(m,p.distanceTo(W.moon.p)-W.moon.r-14,p.distanceTo(W.green.p)-W.green.r-14);for(const s of W.extra)m=Math.min(m,p.distanceTo(s.p)-s.r);
    for(const r of rocks){const dx=p.x-r.p.x,dy=p.y-r.p.y,dz=p.z-r.p.z,l=r.r*1.08+m;if(l>0&&dx*dx+dy*dy+dz*dz<l*l)m=Math.sqrt(dx*dx+dy*dy+dz*dz)-r.r*1.08}
    const B=W.big.p,x=Math.max(0,Math.abs(p.x-B.x)-48),y=Math.max(0,Math.abs(p.y-B.y)-38),z=Math.max(0,Math.abs(p.z-B.z)-300);m=Math.min(m,Math.hypot(x,y,z)-2);
    for(const s of W.ships)m=Math.min(m,p.distanceTo(s.p)-s.r);return m};
  const g0=V(0,0,0);W.grad=(p,out)=>{const e=.6;g0.copy(p);const f=k=>{const v=p[k];g0[k]=v+e;const a=W.dist(g0);g0[k]=v-e;const b=W.dist(g0);g0[k]=v;return a-b};return out.set(f('x'),f('y'),f('z')).normalize()};
  // is the sun hidden from here? 1 = full light
  W.sunlit=p=>{for(const r of rocks){a.subVectors(r.p,p);const t=a.dot(SUN);if(t>0&&a.lengthSq()-t*t<r.r*r.r*.9)return 0}let t=4;for(let i=0;i<26&&t<1500;i++){g0.copy(p).addScaledVector(SUN,t);const q=Math.hypot(g0.x,g0.y);const d=Math.min(Math.max(Math.abs(q-107)-11,Math.abs(g0.z)-HL),Math.hypot(q-430,g0.z)-44);if(d<1)return 0;t+=Math.max(d,6)}return 1};
  return W;
}
