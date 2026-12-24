// Leaded emerald glass, painted once into a tile. rgb is the colour of the light that gets through; a is 0 on the lead.
import * as THREE from './three.js';
export function bakeGlass(renderer,small){const S=small?1024:2048,rt=new THREE.WebGLRenderTarget(S,S,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,anisotropy:8,depthBuffer:false});
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 u;const float N=22.;
   vec3 h(vec2 p){p=mod(p,N);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
   float n2(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     #define H(a) h(mod(i+a,P)).x
     return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1)),f.x),f.y);}
   void main(){vec2 p=u*N;p+=.42*vec2(sin(6.28318*(u.y*3.+.2*sin(6.28318*u.x))),sin(6.28318*(u.x*4.+.3*sin(6.28318*u.y))))+.16*vec2(sin(6.28318*u.y*13.),cos(6.28318*u.x*11.));
   vec2 c=floor(p),f=fract(p),mr,mg;float md=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h(c+g).xy*.86+.07-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
   float e=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+h(c+g).xy*.86+.07-f;if(dot(mr-r,mr-r)>1e-5)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}
   vec3 k=h(c+mg+7.);float a=k.x*6.283,side=dot(mr,vec2(cos(a),sin(a)));if(k.y>.42)e=min(e,abs(side)+.012);float sub=side>0.&&k.y>.42?.5:0.;vec3 k2=h(c+mg+17.+sub*22.6);
   vec3 col=k2.x<.30?vec3(.02,.42,.17):k2.x<.52?vec3(.03,.58,.36):k2.x<.68?vec3(.20,.66,.10):k2.x<.79?vec3(.01,.26,.13):k2.x<.87?vec3(.55,.80,.16):k2.x<.925?vec3(.03,.44,.62):k2.x<.97?vec3(1.,.58,.06):vec3(.86,.12,.22);
   col*=.72+.6*k2.y;float s=n2(vec2(u.x*66.+3.*sin(6.28318*u.y*2.),u.y*22.),22.),w=n2(u*132.,132.);col*=.72+.45*s+.18*w;col+=col*pow(s,6.)*1.3;
   float lead=smoothstep(.030,.052,e);col*=mix(.55,1.,smoothstep(.03,.22,e));gl_FragColor=vec4(col*lead+vec3(.004)*(1.-lead),lead);}`}));
  const old=renderer.getRenderTarget(),tm=renderer.toneMapping,ac=renderer.autoClear;renderer.toneMapping=THREE.NoToneMapping;renderer.autoClear=true;const sc=new THREE.Scene();q.frustumCulled=false;sc.add(q);renderer.setRenderTarget(rt);renderer.render(sc,new THREE.Camera());renderer.setRenderTarget(old);renderer.toneMapping=tm;renderer.autoClear=ac;q.geometry.dispose();q.material.dispose();return rt.texture}
