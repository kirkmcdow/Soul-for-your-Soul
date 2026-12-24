// The inside of Wren. Units are metres, the pilot's eye is at 0,0,0 looking down -z.
import * as THREE from './three.js';
import {PEOPLE} from './people.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI;
const tex=(w,h,f,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
export function buildCockpit(env,small){
  const scene=new THREE.Scene();scene.environment=env;scene.environmentIntensity=1.5;
  const K={scene,screens:[]};
  const wear=tex(512,512,(x,w)=>{x.fillStyle='#8c8c8c';x.fillRect(0,0,w,w);for(let i=0;i<900;i++){x.strokeStyle=Math.random()<.5?'#a5a5a5':'#767676';x.globalAlpha=.25;x.lineWidth=Math.random()*1.2;const a=Math.random()*w,b=Math.random()*w,t=Math.random()*6;x.beginPath();x.moveTo(a,b);x.lineTo(a+Math.cos(t)*30,b+Math.sin(t)*30);x.stroke()}},false);
  const grainL=tex(256,256,(x,w)=>{x.fillStyle='#808080';x.fillRect(0,0,w,w);for(let i=0;i<5200;i++){const v=90+Math.random()*90|0;x.fillStyle=`rgb(${v},${v},${v})`;x.globalAlpha=.5;x.beginPath();x.arc(Math.random()*w,Math.random()*w,1+Math.random()*2.2,0,7);x.fill()}},false);grainL.repeat.set(9,3);
  const enamel=new THREE.MeshPhysicalMaterial({color:'#e9dcc0',roughness:.55,roughnessMap:wear,metalness:.05,clearcoat:.6,clearcoatRoughness:.25,side:THREE.DoubleSide});
  const brass=new THREE.MeshStandardMaterial({color:'#c99a4b',roughness:.32,metalness:1,side:THREE.DoubleSide});
  const dark=new THREE.MeshStandardMaterial({color:'#16211f',roughness:.62,metalness:.4,side:THREE.DoubleSide});
  const leather=new THREE.MeshStandardMaterial({color:'#5b2f1d',roughness:.72,bumpMap:grainL,bumpScale:1.2,side:THREE.DoubleSide});
  const add=(g,m,cast=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=true;scene.add(o);return o};
  const lathe=(pts,half,mid=PI,seg=72)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),seg,mid-half,half*2);
  // wraparound tub: a snug shape around the pilot
  add(lathe([[1.16,-.34],[1.10,-.26],[1.02,-.215],[.92,-.198],[.84,-.204],[.795,-.222],[.785,-.236],[.795,-.246]],2.2),enamel);
  add(lathe([[.805,-.244],[.70,-.475]],2.2),dark);
  add(lathe([[.70,-.475],[.685,-.482],[.675,-.50],[.63,-.75],[.6,-1.1]],2.2),leather);
  [[.785,-.238,.0055],[.699,-.480,.0025]].forEach(([r,y,w])=>{const t=new THREE.TorusGeometry(r,w,8,96,4.4);const o=add(t,brass);o.rotation.set(PI/2,0,0);o.rotation.z=PI*1.5-2.2;o.position.y=y});
  // stitched leather pad along the lip
  add(lathe([[.93,-.196],[.915,-.182],[.875,-.176],[.835,-.184],[.822,-.2]],.62),leather);
  // place something on the sloping instrument face
  const face=(phi,s,lift=0)=>{const r=.80-.1*s-lift*.92,y=-.25-.225*s+lift*.4;return V(Math.sin(PI+phi)*r*-1,y,Math.cos(PI+phi)*r)};
  const orient=(o,phi)=>{o.quaternion.setFromEuler(new THREE.Euler(0,-phi,0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),-.41))};
  // screens, curved with the dash
  const scr=(phi,half,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;t.anisotropy=8;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;
    add(lathe([[.702,-.455],[.779,-.268]].map(([r,y])=>[r-.004,y]),half+.022,PI-phi,20),brass,false);
    const m=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});m.color.setScalar(0);const o=add(lathe([[.708,-.441],[.773,-.282]].map(([r,y])=>[r-.008,y]),half,PI-phi,20),m,false);o.receiveShadow=false;const s={c,x:c.getContext('2d'),t,m};K.screens.push(s);return s};
  scr(-.62,.235,512,256);scr(0,.3,640,256);scr(.62,.235,512,256);
  // switches, knobs and lamps
  const sw=[],lamps=[];
  [-.345,.345].forEach(p=>[.14,.38,.62,.86].forEach((s,i)=>{const k=new THREE.Mesh(new THREE.CylinderGeometry(.0085,.010,.014,16),i%2?brass:enamel);k.position.copy(face(p,s,.007));orient(k,p);k.rotateX(PI/2);k.castShadow=true;scene.add(k);const n=new THREE.Mesh(new THREE.BoxGeometry(.002,.003,.008),dark);n.position.copy(face(p,s,.0148));orient(n,p);scene.add(n)}));
  for(let i=0;i<17;i++){const p=-.55+i*.06875;if(Math.abs(p)<.13)continue;const r=.90;lamps.push([Math.sin(p)*r,-.176+(Math.abs(p)>.58?0:.0),-Math.cos(p)*r,i])}
  const lampM=new THREE.InstancedMesh(new THREE.SphereGeometry(.0052,8,6),new THREE.MeshBasicMaterial(),lamps.length);lamps.forEach((l,i)=>{lampM.setMatrixAt(i,new THREE.Matrix4().makeTranslation(l[0],l[1],l[2]));lampM.setColorAt(i,new THREE.Color(0,0,0))});lampM.frustumCulled=false;scene.add(lampM);
  // gyro ball on top of the dash: it stays level while the ship rolls round it
  const ballT=tex(512,256,(x,w,h)=>{x.fillStyle='#e8c98d';x.fillRect(0,0,w,h/2);x.fillStyle='#1b3c40';x.fillRect(0,h/2,w,h/2);x.fillStyle='#fff';x.fillRect(0,h/2-3,w,6);for(let i=0;i<24;i++){x.fillStyle=i%6?'#0007':'#b3402a';x.fillRect(i*w/24-1,h/2-(i%6?16:34),i%6?2:5,i%6?32:68)}});
  K.ball=add(new THREE.SphereGeometry(.043,28,20),new THREE.MeshStandardMaterial({map:ballT,roughness:.3,metalness:.1,emissive:'#fff',emissiveMap:ballT,emissiveIntensity:.0}));K.ball.position.set(0,-.142,-.86);
  const cup=add(new THREE.CylinderGeometry(.036,.052,.03,32,1,true),brass);cup.position.set(0,-.176,-.86);const gim=add(new THREE.TorusGeometry(.05,.0028,8,40),brass);gim.position.copy(K.ball.position);
  // canopy frame
  const tube=(pts,r,m=enamel,sx=1)=>{const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),36,r,10);return add(g,m)};
  [-1,1].forEach(s=>{tube([[s*.70,-.24,-.80],[s*.655,-.02,-.775],[s*.56,.22,-.70],[s*.43,.40,-.56],[s*.34,.52,-.25],[s*.33,.55,.2]],.021);tube([[s*.684,-.24,-.785],[s*.64,-.02,-.76],[s*.547,.215,-.685],[s*.42,.39,-.55]],.006,brass);
    tube([[s*1.05,-.24,-.25],[s*.95,.1,-.22],[s*.72,.38,-.15],[s*.34,.54,-.1]],.022);});
  tube([[-.47,.365,-.615],[-.25,.385,-.70],[0,.39,-.73],[.25,.385,-.70],[.47,.365,-.615]],.021);
  const oh=add(new THREE.BoxGeometry(.24,.035,.07),dark);oh.position.set(0,.372,-.70);oh.rotation.x=.35;
  K.oh=[...Array(5)].map((_,i)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(.022,.008,.004),new THREE.MeshBasicMaterial({color:0}));o.position.set(-.084+i*.042,.358,-.665);scene.add(o);return o});
  // behind you: a padded leather wall and the seat's shoulders, for when you look round
  add(lathe([[.62,-1.1],[.80,-.6],[.88,-.1],[.80,.35],[.52,.58]],1.12,0,40),leather);for(let i=0;i<7;i++){const p=-.96+i*.32,g=tube([[Math.sin(p)*.79,-.6,Math.cos(p)*.79],[Math.sin(p)*.87,-.1,Math.cos(p)*.87],[Math.sin(p)*.79,.35,Math.cos(p)*.79]],.006,brass)}
  // a little brass plumb bob on a cord. It tells you everything about how she is moving.
  K.bob=new THREE.Group();K.bob.position.set(.185,.372,-.70);const cord=new THREE.Mesh(new THREE.CylinderGeometry(.0009,.0009,.10,5),dark);cord.position.y=-.05;const pb=new THREE.Mesh(new THREE.LatheGeometry([[0,-.021],[.0035,-.012],[.0095,.002],[.0085,.009],[.003,.012],[.003,.016],[0,.017]].map(p=>new THREE.Vector2(...p)),20),brass);pb.position.y=-.114;pb.castShadow=true;const red=new THREE.Mesh(new THREE.TorusGeometry(.0092,.0014,6,20),new THREE.MeshStandardMaterial({color:'#b3402a',roughness:.5}));red.position.y=-.111;red.rotation.x=PI/2;K.bob.add(cord,pb,red);scene.add(K.bob);
  // her nose and shoulders, outside the glass
  const paint=new THREE.MeshPhysicalMaterial({color:'#e9dcc0',roughness:.42,metalness:.15,clearcoat:.7,clearcoatRoughness:.2});
  const nose=add(new THREE.SphereGeometry(1,40,28),paint);nose.scale.set(.62,.40,1.9);nose.position.set(0,-.84,-2.5);
  const stripe=add(new THREE.SphereGeometry(1,40,28,-.12+PI*1.5-PI,.24),new THREE.MeshPhysicalMaterial({color:'#a5432c',roughness:.4,clearcoat:.7}));stripe.geometry.dispose();stripe.geometry=new THREE.SphereGeometry(1,16,48,PI/2-.13,.26,0,PI);stripe.rotation.x=-PI/2;stripe.scale.set(.625,1.91,.404);stripe.position.copy(nose.position);stripe.rotation.set(0,0,0);stripe.geometry.rotateX(-PI/2);stripe.scale.set(.625,.404,1.91);
  const pit=add(new THREE.CylinderGeometry(.008,.014,.6,8),brass);pit.rotation.x=PI/2;pit.position.set(0,-.80,-4.6);
  [-1,1].forEach(s=>{const n=add(new THREE.CapsuleGeometry(.2,1.1,6,18),paint);n.rotation.x=PI/2;n.position.set(s*2.15,-.62,-1.95);const b=add(new THREE.CylinderGeometry(.204,.204,.1,20),brass);b.rotation.x=PI/2;b.position.set(s*2.15,-.62,-2.35);const w=add(new THREE.BoxGeometry(1.7,.05,.6),paint);w.position.set(s*1.35,-.72,-1.9);
    const l=new THREE.Mesh(new THREE.SphereGeometry(.03,10,8),new THREE.MeshBasicMaterial({color:s<0?new THREE.Color(3,.3,.2):new THREE.Color(.3,3,1)}));l.position.set(s*2.15,-.405,-2.1);scene.add(l)});
  // glass: only visible where the sun catches the smudges
  const smudge=tex(512,512,(x,w)=>{x.fillStyle='#222';x.fillRect(0,0,w,w);for(let i=0;i<260;i++){x.globalAlpha=.05+Math.random()*.1;x.strokeStyle='#fff';x.lineWidth=Math.random()<.85?.7:7+Math.random()*16;const a=Math.random()*w,b=Math.random()*w,r=20+Math.random()*110,t=Math.random()*6;x.beginPath();x.arc(a,b,r,t,t+.5+Math.random());x.stroke()}for(let i=0;i<500;i++){x.globalAlpha=.4;x.fillStyle='#fff';x.fillRect(Math.random()*w,Math.random()*w,1.3,1.3)}},false);
  K.glass=new THREE.Mesh(new THREE.SphereGeometry(1.3,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{s:{value:V(0,0,1)},k:{value:1},hit:{value:0},hd:{value:V(0,0,-1)},m:{value:smudge}},
    vertexShader:`varying vec3 d;varying vec2 u;void main(){d=position;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d;varying vec2 u;uniform vec3 s,hd;uniform float k,hit;uniform sampler2D m;void main(){vec3 n=normalize(d);float a=max(dot(n,s),0.),t=texture2D(m,u*vec2(5.,3.)).r;
     vec3 c=vec3(1.,.74,.45)*k*(pow(a,10.)*.05+pow(a,5.)*t*.26);float h=max(dot(n,hd),0.);c+=vec3(.4,.95,1.)*hit*pow(h,3.)*(.12+t*.6);gl_FragColor=vec4(c,1.);}`}));scene.add(K.glass);
  // light
  const sun=K.sun=new THREE.DirectionalLight('#ffdcae',4.2);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);const q=sun.shadow.camera;q.left=q.bottom=-1.35;q.right=q.top=1.35;q.near=.1;q.far=8;sun.shadow.bias=-.0006;sun.shadow.normalBias=.006;sun.shadow.radius=3;scene.add(sun,sun.target);
  K.fill=new THREE.HemisphereLight('#6fa3a8','#3a1a14',.35);scene.add(K.fill);
  K.dash=new THREE.PointLight('#ffb45c',0,1.6,1.6);K.dash.position.set(0,-.12,-.30);scene.add(K.dash);
  K.lamp=new THREE.PointLight('#ffb76a',0,8,1.2);scene.add(K.lamp);

  // --- screens
  const F='Overpass, system-ui, sans-serif',gold='#ffc65c',ink='#f7ecd9',dim='#8c7a55';
  const clear=(s)=>{const{x,c}=s;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.fillStyle='#0a1614';x.fillRect(0,0,c.width,c.height)};
  const face2=(x,cx,cy,s,L,mouth,t)=>{x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle=L.top;x.beginPath();x.roundRect(-46,42,92,60,26);x.fill();x.fillStyle=L.skin;x.fillRect(-11,24,22,28);
    if(L.style==='long'){x.fillStyle=L.hair;x.beginPath();x.roundRect(-35,-42,70,94,30);x.fill()}if(L.style==='bun'){x.fillStyle=L.hair;x.beginPath();x.arc(0,-45,15,0,7);x.fill()}
    x.fillStyle=L.skin;x.beginPath();x.ellipse(0,0,27,34,0,0,7);x.fill();x.fillStyle=L.hair;
    if(L.style==='beard'){x.beginPath();x.moveTo(-27,2);x.quadraticCurveTo(-26,40,0,41);x.quadraticCurveTo(26,40,27,2);x.quadraticCurveTo(12,14,0,13);x.quadraticCurveTo(-12,14,-27,2);x.fill()}
    x.beginPath();if(L.style==='cap'){x.fillStyle=L.top;x.ellipse(0,-14,29,24,0,PI,0);x.fill();x.fillRect(-34,-17,48,7)}else{x.ellipse(0,-12,29,25,0,PI,0);x.quadraticCurveTo(10,-22,-6,-20);x.quadraticCurveTo(-20,-18,-29,-6);x.fill()}
    const bl=(t%3.7)<.12;x.fillStyle='#20140f';[-10,10].forEach(e=>{x.beginPath();x.ellipse(e,-1,3,bl?.6:3.6,0,0,7);x.fill()});x.beginPath();x.ellipse(0,19,8,1.5+mouth*6,0,0,7);x.fillStyle=mouth>.1?'#5a1c18':'#7a3b2c';x.fill();
    x.strokeStyle='#111c1b';x.lineWidth=5;x.beginPath();x.arc(0,-4,34,PI*1.08,PI*1.92);x.stroke();x.fillStyle='#111c1b';x.fillRect(-37,-10,9,20);x.lineWidth=3;x.beginPath();x.moveTo(-32,9);x.quadraticCurveTo(-26,26,-11,24);x.stroke();x.restore()};
  K.draw=(i,S)=>{const s=K.screens[i],{x,c}=s,w=c.width,h=c.height;clear(s);
    if(i===0){x.fillStyle=ink;x.font=`800 128px ${F}`;x.textAlign='right';x.fillText(Math.round(S.speed),300,138);x.textAlign='left';x.font=`600 34px ${F}`;x.fillStyle=gold;x.fillText('m/s',318,136);
      x.fillStyle='#2b3a33';x.fillRect(34,176,440,34);x.fillStyle=gold;x.fillRect(34,176,440*Math.pow(Math.min(1,S.speed/700),.45),34);x.fillStyle=ink;x.fillRect(34+440*Math.pow(Math.min(1,S.want/700),.45)-3,168,6,50)}
    if(i===1){x.save();x.translate(w/2,h*.62);x.strokeStyle='#3c5148';x.lineWidth=2;[60,130,210,300].forEach(r=>{x.beginPath();x.ellipse(0,0,r,r*.5,0,0,7);x.stroke()});x.strokeStyle='#2b3a33';x.beginPath();x.moveTo(0,0);x.lineTo(-150,-160);x.moveTo(0,0);x.lineTo(150,-160);x.stroke();
      for(const b of S.blips){const X=b.x*.42,Y=b.z*.21;if(Math.abs(X)>310||Y<-150||Y>94)continue;const H=-b.y*.2;if(b.k==='rock'){x.fillStyle='#6f6754';x.beginPath();x.ellipse(X,Y+H,Math.max(2,b.r*.36),Math.max(1.6,b.r*.24),0,0,7);x.fill()}
        else{x.strokeStyle=x.fillStyle=b.k==='gate'?gold:'#8fe3da';x.lineWidth=1.5;x.beginPath();x.moveTo(X,Y);x.lineTo(X,Y+H);x.stroke();x.beginPath();if(b.k==='gate'){x.lineWidth=5;x.ellipse(X,Y+H,16,12,0,0,7);x.stroke()}else{x.arc(X,Y+H,6,0,7);x.fill()}}}
      x.fillStyle=ink;x.beginPath();x.moveTo(0,-13);x.lineTo(9,9);x.lineTo(0,4);x.lineTo(-9,9);x.fill();x.restore()}
    if(i===2){const p=S.who&&PEOPLE[S.who];if(p){face2(x,104,118,1.35,p.look,S.mouth,S.t);x.fillStyle=gold;x.font=`800 38px ${F}`;x.fillText(p.name,208,82,290);x.fillStyle=ink;x.font=`600 28px ${F}`;x.fillText(p.ship,208,122,290);x.strokeStyle='#8fe3da';x.lineWidth=4;x.beginPath();for(let k=0;k<=44;k++){const a=S.mouth*26*Math.sin(k*1.7+S.t*31)*Math.sin(k*.6+S.t*9)*Math.sin(PI*k/44);x.lineTo(208+k*6,182+a)}x.stroke()}
      else{x.fillStyle=dim;x.font=`600 30px ${F}`;x.fillText(S.goal||'Next gate',38,66);x.fillStyle=ink;x.font=`800 92px ${F}`;x.fillText(S.dist<1000?Math.round(S.dist/10)*10:(S.dist/1000).toFixed(1),36,156);const ww=x.measureText(S.dist<1000?Math.round(S.dist/10)*10+'':(S.dist/1000).toFixed(1)).width;x.font=`600 32px ${F}`;x.fillStyle=gold;x.fillText(S.dist<1000?'m':'km',50+ww,154);x.fillStyle=dim;x.fillText(S.laps?`Loops flown: ${S.laps}`:'Halloway loop',38,214)}}
    s.t.needsUpdate=true};
  const col=new THREE.Color();
  K.power=(p,t)=>{ // 0 dark .. 1 awake
    K.screens.forEach((s,i)=>{const v=Math.max(0,Math.min(1,(p-.25-i*.13)*6));s.m.color.setScalar(v<1&&v>0?v*(Math.sin(t*60+i)>-.2?1:.3):v*1.15)});
    lamps.forEach((l,i)=>{const on=p>.1+i*.04;col.set(on?(i%5===0?'#ff6a48':i%3===0?'#8fe3da':'#ffc65c'):'#1a1208').multiplyScalar(on?(i%5===0?1.2+.8*Math.sin(t*2+i):1.6):1);lampM.setColorAt(i,col)});lampM.instanceColor.needsUpdate=true;
    K.oh.forEach((o,i)=>o.material.color.set(p>.05+i*.05?'#ffc65c':'#120d06').multiplyScalar(p>.05+i*.05?1.7:1));K.dash.intensity=p*.14;K.ball.material.emissiveIntensity=p*.22};
  return K;
}
