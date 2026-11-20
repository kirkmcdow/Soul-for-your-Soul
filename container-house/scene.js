// Casa Contenedor — two 40' High Cube containers under a single steel-truss roof
// with a screened open-air living pavilion. Units: metres. Y up.
// x = along container length (0 .. 12.19), z = across (containers 0 .. 4.88, pavilion 4.88 .. 10.88)
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.55;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xb9cbd3, 60, 1500);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 30000);

// ---------------------------------------------------------------- utilities
let seed = 12345;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * rnd();

function canvasTex(w, h, draw, { srgb = true, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 8;
  return t;
}
function speckle(g, w, h, base, vari, n, size = 2) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const v = rr(-vari, vari);
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    const s = rr(0.5, size); g.fillRect(rr(0, w), rr(0, h), s, s);
  }
}
const texConcrete = canvasTex(512, 512, (g, w, h) => {
  speckle(g, w, h, '#a19d95', 0.10, 40000, 2);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},0.035)`; g.beginPath(); g.arc(rr(0, w), rr(0, h), rr(20, 90), 0, 7); g.fill(); }
}, { repeat: [3, 3] });
const texPlaster = canvasTex(256, 256, (g, w, h) => speckle(g, w, h, '#ece7dc', 0.05, 12000, 2), { repeat: [2, 2] });
const texWood = canvasTex(256, 1024, (g, w, h) => {
  g.fillStyle = '#8a5530'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 1) {
    const v = Math.sin(x * 0.21) * 0.5 + Math.sin(x * 0.047 + 1) * 0.5;
    g.fillStyle = `rgba(${v > 0 ? '60,30,10' : '200,140,90'},${Math.abs(v) * 0.18})`; g.fillRect(x, 0, 1, h);
  }
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(40,20,5,${rr(0, .15)})`; g.fillRect(rr(0, w), rr(0, h), 1, rr(5, 60)); }
  for (let y = 0; y < h; y += 128) { g.fillStyle = 'rgba(30,15,5,0.5)'; g.fillRect(0, y, w, 2); }
});
const texFloorWood = canvasTex(512, 512, (g, w, h) => {
  const cols = ['#b48a5c', '#a87e50', '#bf946a', '#9d7448', '#b08655'];
  for (let y = 0; y < h; y += 32) {
    let x = -rr(0, 200);
    while (x < w) { const l = rr(150, 320); g.fillStyle = cols[(rnd() * cols.length) | 0]; g.fillRect(x, y, l, 32); g.fillStyle = 'rgba(40,20,5,.35)'; g.fillRect(x, y, 1.5, 32); x += l; }
    g.fillStyle = 'rgba(40,20,5,.35)'; g.fillRect(0, y, w, 1.5);
  }
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(60,30,10,${rr(0, .12)})`; g.fillRect(rr(0, w), rr(0, h), rr(10, 60), 1); }
}, { repeat: [3, 3] });
const texTile = canvasTex(256, 256, (g, w, h) => {
  speckle(g, w, h, '#c9c6bf', 0.05, 5000, 2);
  g.strokeStyle = 'rgba(90,90,90,.6)'; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
}, { repeat: [5, 5] });
const texGrass = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#56702f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '120,140,50' : '30,60,20'},0.10)`; g.beginPath(); g.arc(rr(0, w), rr(0, h), rr(40, 200), 0, 7); g.fill(); }
  const greens = ['#62803a', '#4a6628', '#728c42', '#3f5a22', '#7f9450', '#5a7433', '#8a8f55'];
  for (let i = 0; i < 90000; i++) {
    g.strokeStyle = greens[(rnd() * greens.length) | 0]; g.globalAlpha = rr(.4, .9); g.lineWidth = rr(.6, 1.6);
    const x = rr(0, w), y = rr(0, h), a = rr(-.6, .6) - Math.PI / 2, l = rr(3, 9);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
}, { repeat: [120, 120] });
const texGravel = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#8f877a'; g.fillRect(0, 0, w, h);
  const cs = ['#a69d8d', '#7b7366', '#b8b0a0', '#6c655a', '#958b7b'];
  for (let i = 0; i < 9000; i++) { g.fillStyle = cs[(rnd() * cs.length) | 0]; g.beginPath(); g.ellipse(rr(0, w), rr(0, h), rr(1.5, 4), rr(1.5, 3.5), rr(0, 3), 0, 7); g.fill(); }
}, { repeat: [2, 12] });
const texScreen = canvasTex(64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(30,32,34,1)';
  for (let i = 0; i < w; i += 4) { g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); }
}, { repeat: [60, 60] });
const texRug = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d8cdb4'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#7a4b2e'; g.lineWidth = 10; g.strokeRect(16, 16, w - 32, h - 32);
  g.strokeStyle = '#2f5d62'; g.lineWidth = 4; g.strokeRect(36, 36, w - 72, h - 72);
  for (let i = 0; i < 6; i++) { g.strokeStyle = '#a5603a'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 60 + i * 27); g.lineTo(196, 60 + i * 27); g.stroke(); }
  speckle(g, w, h, 'rgba(0,0,0,0)', .05, 4000, 2);
});
const texLeaves = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const cs = ['#2f5a1d', '#3d6b22', '#4d7c2a', '#284d18', '#5b8a33', '#365f1f'];
  for (let i = 0; i < 70; i++) {
    const x = rr(30, w - 30), y = rr(30, h - 30), a = rr(0, 6.3), l = rr(14, 26);
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = cs[(rnd() * cs.length) | 0]; g.beginPath(); g.ellipse(0, 0, l, l * 0.42, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,40,10,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke();
    g.restore();
  }
});
const texFlowerBush = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const cs = ['#2f5a1d', '#3d6b22', '#4d7c2a', '#284d18'];
  for (let i = 0; i < 45; i++) {
    const x = rr(30, w - 30), y = rr(40, h - 20), a = rr(-.5, .5) - Math.PI / 2, l = rr(25, 45);
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = cs[(rnd() * cs.length) | 0]; g.beginPath(); g.ellipse(l * .5, 0, l * .6, l * 0.18, 0, 0, 7); g.fill(); g.restore();
  }
  for (let i = 0; i < 14; i++) { g.fillStyle = rnd() > .5 ? '#d8402a' : '#f0a020'; g.beginPath(); g.ellipse(rr(40, w - 40), rr(30, h - 80), 5, 9, rr(0, 3), 0, 7); g.fill(); }
});
const texFrond = canvasTex(128, 1024, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let y = 20; y < h - 10; y += 7) {
    const t = y / h, L = (w * 0.48) * Math.sin(Math.PI * Math.min(1, t * 1.1 + .05));
    g.strokeStyle = rnd() > .3 ? '#3f6b24' : '#557f2c'; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 - L, y + L * 0.9); g.stroke();
    g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w / 2 + L, y + L * 0.9); g.stroke();
  }
  g.strokeStyle = '#6b6a2e'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
});
const texForest = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#3c5a2c'; g.fillRect(0, 0, w, h);
  const cs = ['#2c4a22', '#4d6d35', '#5d7a3e', '#24401c', '#6b8448'];
  for (let i = 0; i < 9000; i++) { g.fillStyle = cs[(rnd() * cs.length) | 0]; g.beginPath(); g.arc(rr(0, w), rr(0, h), rr(1.5, 4), 0, 7); g.fill(); }
}, { repeat: [16, 6] });
const texBark = canvasTex(128, 512, (g, w, h) => {
  g.fillStyle = '#7d7064'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += rr(6, 14)) { g.fillStyle = `rgba(40,30,20,${rr(.2, .5)})`; g.fillRect(0, y, w, rr(1, 3)); }
  speckle(g, w, h, 'rgba(0,0,0,0)', .1, 3000, 2);
}, { repeat: [2, 4] });

// materials
const M = {
  contA: new THREE.MeshStandardMaterial({ color: 0xd7d2c4, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }),
  contB: new THREE.MeshStandardMaterial({ color: 0xc3cabd, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }),
  contFrame: new THREE.MeshStandardMaterial({ color: 0xbfb9aa, roughness: 0.6, metalness: 0.3 }),
  steel: new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.5, metalness: 0.6 }),
  galv: new THREE.MeshStandardMaterial({ color: 0xa3a9ad, roughness: 0.45, metalness: 0.7, side: THREE.DoubleSide }),
  roofUnder: new THREE.MeshStandardMaterial({ color: 0xd9dbd8, roughness: 0.5, metalness: 0.5 }),
  concrete: new THREE.MeshStandardMaterial({ map: texConcrete, color: 0x9c978f, roughness: 0.55, metalness: 0.0 }),
  concreteRough: new THREE.MeshStandardMaterial({ map: texConcrete, color: 0xcfcac0, roughness: 0.9 }),
  plaster: new THREE.MeshStandardMaterial({ map: texPlaster, roughness: 0.9 }),
  interior: new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.85 }),
  teak: new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.6 }),
  teakDark: new THREE.MeshStandardMaterial({ map: texWood, color: 0x9a7a60, roughness: 0.6 }),
  floorWood: new THREE.MeshStandardMaterial({ map: texFloorWood, roughness: 0.55 }),
  tile: new THREE.MeshStandardMaterial({ map: texTile, roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x8fa9b0, roughness: 0.04, metalness: 0.9, transparent: true, opacity: 0.28, depthWrite: false }),
  screen: new THREE.MeshStandardMaterial({ map: texScreen, color: 0x404448, transparent: true, opacity: 0.7, alphaTest: 0.0, side: THREE.DoubleSide, depthWrite: false, roughness: 0.8 }),
  grass: new THREE.MeshStandardMaterial({ map: texGrass, roughness: 0.95 }),
  gravel: new THREE.MeshStandardMaterial({ map: texGravel, roughness: 0.95 }),
  black: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5 }),
  blackGloss: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.2, metalness: 0.3 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.15, metalness: 1.0 }),
  stainless: new THREE.MeshStandardMaterial({ color: 0xb5b8ba, roughness: 0.3, metalness: 0.9 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.35 }),
  fabricSand: new THREE.MeshStandardMaterial({ color: 0xcdbfa3, roughness: 0.95 }),
  fabricTeal: new THREE.MeshStandardMaterial({ color: 0x2f6467, roughness: 0.95 }),
  fabricRust: new THREE.MeshStandardMaterial({ color: 0xa4572f, roughness: 0.95 }),
  linen: new THREE.MeshStandardMaterial({ color: 0xf0ebe0, roughness: 0.95 }),
  rug: new THREE.MeshStandardMaterial({ map: texRug, roughness: 1 }),
  leaves: new THREE.MeshStandardMaterial({ map: texLeaves, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }),
  bush: new THREE.MeshStandardMaterial({ map: texFlowerBush, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }),
  frond: new THREE.MeshStandardMaterial({ map: texFrond, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8 }),
  bark: new THREE.MeshStandardMaterial({ map: texBark, roughness: 0.95 }),
  palmTrunk: new THREE.MeshStandardMaterial({ map: texBark, color: 0xb0a594, roughness: 0.95 }),
  tankBlack: new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6 }),
  solar: new THREE.MeshStandardMaterial({ color: 0x15203a, roughness: 0.15, metalness: 0.6 }),
  monitor: new THREE.MeshStandardMaterial({ color: 0x0b1420, roughness: 0.2, emissive: 0x1a3050, emissiveIntensity: 0.6 }),
  bulb: new THREE.MeshStandardMaterial({ color: 0xffe8c0, emissive: 0xffd590, emissiveIntensity: 2 }),
  rattan: new THREE.MeshStandardMaterial({ color: 0xb08b55, roughness: 0.9 }),
  hammock: new THREE.MeshStandardMaterial({ color: 0xc94f2d, roughness: 0.95, side: THREE.DoubleSide }),
  hill: new THREE.MeshStandardMaterial({ map: texForest, color: 0x9fb39a, roughness: 1 }),
  hill2: new THREE.MeshStandardMaterial({ map: texForest, color: 0xb5c2ad, roughness: 1 }),
  water: new THREE.MeshStandardMaterial({ color: 0x3b5560, roughness: 0.2 }),
};

const groups = { truss: new THREE.Group(), fans: new THREE.Group(), roof: new THREE.Group(), contRoof: new THREE.Group(), ceiling: new THREE.Group(), main: new THREE.Group(), site: new THREE.Group() };
Object.values(groups).forEach(g => scene.add(g));

function B(x0, x1, y0, y1, z0, z1, mat, parent = groups.main, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.castShadow = cast; m.receiveShadow = receive; parent.add(m); return m;
}
function cyl(r, h, x, y, z, mat, parent = groups.main, seg = 20, rTop = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, r, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// box-shaped member between two points
function beam(p1, p2, sx, sy, mat, parent = groups.main) {
  const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2);
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, len), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.lookAt(b); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// flat polygon in plane x=fixed (pts as [z,y]) or z=fixed (pts as [x,y])
function poly(axis, fixed, pts, mat, parent = groups.main) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ShapeGeometry(s);
  const pos = g.attributes.position; const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i);
    if (axis === 'x') pos.setXYZ(i, fixed, v, u); else pos.setXYZ(i, u, v, fixed);
    uv.setXY(i, u * 0.5, v * 0.5);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; parent.add(m); return m;
}

// trapezoidal corrugation profile: returns [[u, w]...] over [0, len]
function corrProfile(len, pitch, depth) {
  const pts = []; const a = pitch / 4;
  for (let b = 0; b < len; b += pitch) {
    for (const [du, w] of [[0, 0], [a * 0.9, 0], [a * 1.6, depth], [a * 3.3, depth]]) {
      if (b + du < len) pts.push([b + du, w]);
    }
  }
  pts.push([len, 0]);
  return pts;
}
// corrugated sheet. axis 'x': runs along x at z=fixed, depth offset in z by dir*w
function corr(axis, fixed, u0, u1, y0, y1, dir, mat, parent = groups.main, pitch = 0.278, depth = 0.036) {
  const prof = corrProfile(u1 - u0, pitch, depth);
  const pos = [], idx = [], uvs = [];
  prof.forEach(([u, w], i) => {
    const U = u0 + u, off = fixed + dir * w;
    if (axis === 'x') { pos.push(U, y0, off, U, y1, off); } else { pos.push(off, y0, U, off, y1, U); }
    uvs.push(u, 0, u, 1);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// wall with rectangular openings: calls piece(u0,u1,y0,y1) for solid regions
function withOpenings(u0, u1, y0, y1, openings, piece) {
  const ops = [...openings].sort((a, b) => a[0] - b[0]);
  let u = u0;
  for (const [a, b, oy0, oy1] of ops) {
    if (a > u) piece(u, a, y0, y1);
    if (oy0 > y0) piece(a, b, y0, oy0);
    if (oy1 < y1) piece(a, b, oy1, y1);
    u = b;
  }
  if (u < u1) piece(u, u1, y0, y1);
}

// ---------------------------------------------------------------- dimensions
const L = 12.19, CW = 2.44, CH = 2.9, CB = 0.30, CT = CB + CH; // container
const FL = 0.45;              // finished floor level (container floor = pavilion slab)
const Z1 = 4.88, Z2 = 10.88;  // container block edge / pavilion front
const PITCH = THREE.MathUtils.degToRad(15), TP = Math.tan(PITCH);
const ZR = (0 + Z2) / 2;      // ridge line
const OH = 1.2;               // roof overhang
const EAVE = 3.70;
const RIDGE = EAVE + (ZR + OH) * TP;
const yRoof = z => RIDGE - Math.abs(z - ZR) * TP;
const CHORD = 3.45;           // truss bottom chord
const XR0 = -OH, XR1 = L + OH;
window.DIM = { L, CW, Z1, Z2, RIDGE, EAVE };

// ---------------------------------------------------------------- site
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), M.grass);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; groups.site.add(ground);
// gravel path from front door
const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 22), M.gravel);
path.rotation.x = -Math.PI / 2; path.position.set(4.45, 0.01, 22.9); path.receiveShadow = true; groups.site.add(path);
// gravel drip strip around building
B(-1.4, L + 1.4, 0, 0.02, -1.4, 0, M.gravel, groups.site, { cast: false });
// distant hills
for (let i = 0; i < 26; i++) {
  const a = rr(0, Math.PI * 2), d = rr(520, 1100), r = rr(150, 380);
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), rnd() > .5 ? M.hill : M.hill2);
  h.scale.set(r, rr(50, 170), r * rr(.6, 1.2)); h.position.set(6 + Math.cos(a) * d, -5, 5 + Math.sin(a) * d);
  groups.site.add(h);
}

// ---------------------------------------------------------------- foundation & slab
for (const x of [0.15, 3.05, 6.1, 9.14, L - 0.15]) for (const z of [0.15, CW, Z1 - 0.15]) B(x - 0.3, x + 0.3, 0, CB, z - 0.3, z + 0.3, M.concreteRough);
B(-0.15, L + 0.15, 0, FL, Z1, Z2 + 0.15, M.concrete);           // raised slab, polished top
// front steps
B(4.0 - 0.1, 4.9 + 0.1, 0, 0.30, Z2 + 0.15, Z2 + 0.50, M.concreteRough);
B(4.0 - 0.1, 4.9 + 0.1, 0, 0.15, Z2 + 0.50, Z2 + 0.85, M.concreteRough);

// ---------------------------------------------------------------- containers
function container(z0, mat, label) {
  const z1 = z0 + CW;
  // corner posts, rails, castings
  for (const x of [0, L - 0.16]) for (const z of [z0, z1 - 0.16]) {
    B(x, x + 0.16, CB, CT, z, z + 0.16, M.contFrame);
    for (const y of [CB, CT - 0.12]) B(x - 0.005, x + 0.165, y, y + 0.12, z - 0.005, z + 0.165, M.steel);
  }
  for (const z of [z0, z1 - 0.1]) { B(0, L, CT - 0.1, CT, z, z + 0.1, M.contFrame); B(0, L, CB, CB + 0.16, z, z + 0.1, M.contFrame); }
  for (const x of [0, L - 0.1]) { B(x, x + 0.1, CT - 0.18, CT, z0, z1, M.contFrame); B(x, x + 0.1, CB, CB + 0.16, z0, z1, M.contFrame); }
  // container roof (removable for cutaway)
  B(0.08, L - 0.08, CT - 0.05, CT - 0.01, z0 + 0.05, z1 - 0.05, mat, groups.contRoof);
}
container(0, M.contA, 'A');
container(CW, M.contB, 'B');

// long walls with openings: [x0, x1, y0, y1]
const openA = [[2.6, 3.9, 1.4, 2.55], [5.0, 7.0, 2.25, 2.75], [8.2, 11.6, 1.3, 2.55]];       // z = 0 (outer)
const openB = [[1.6, 2.6, FL, 2.55], [2.9, 4.3, 2.15, 2.75], [7.7, 9.4, 2.15, 2.75], [9.7, 11.7, FL, 2.55]]; // z = 4.88 (pavilion)
withOpenings(0.16, L - 0.16, CB + 0.16, CT - 0.1, openA, (a, b, y0, y1) => corr('x', 0.0, a, b, y0, y1, +1, M.contA));
withOpenings(0.16, L - 0.16, CB + 0.16, CT - 0.1, openB, (a, b, y0, y1) => corr('x', Z1, a, b, y0, y1, -1, M.contB));
// interior lining (insulated, plywood/fibre-cement painted)
withOpenings(0.16, L - 0.16, FL, CT - 0.2, openA, (a, b, y0, y1) => B(a, b, y0, y1, 0.07, 0.10, M.interior));
withOpenings(0.16, L - 0.16, FL, CT - 0.2, openB, (a, b, y0, y1) => B(a, b, y0, y1, Z1 - 0.10, Z1 - 0.07, M.interior));

function frameOpening(axis, fixed, [a, b, y0, y1], dir, kind) {
  const t = 0.05, d = 0.14; // steel frame
  const off0 = fixed - dir * 0.02, off1 = fixed + dir * (d - 0.02);
  const zs = [Math.min(off0, off1), Math.max(off0, off1)];
  const put = (u0, u1, v0, v1) => axis === 'x' ? B(u0, u1, v0, v1, zs[0], zs[1], M.steel) : B(zs[0], zs[1], v0, v1, u0, u1, M.steel);
  put(a, a + t, y0, y1); put(b - t, b, y0, y1); put(a, b, y1 - t, y1); put(a, b, y0, y0 + t);
  const mid = fixed + dir * 0.05;
  const glassAt = (u0, u1) => {
    const m = axis === 'x' ? B(u0, u1, y0 + t, y1 - t, mid - 0.004, mid + 0.004, M.glass) : B(mid - 0.004, mid + 0.004, y0 + t, y1 - t, u0, u1, M.glass);
    m.castShadow = false;
  };
  if (kind === 'door-solid') {
    if (axis === 'x') B(a + t, b - t, y0, y1 - t, mid - 0.025, mid + 0.025, M.teak); else B(mid - 0.025, mid + 0.025, y0, y1 - t, a + t, b - t, M.teak);
    return;
  }
  const n = kind === 'slider' ? 2 : Math.max(1, Math.round((b - a) / 1.2));
  for (let i = 1; i < n; i++) { const u = a + (b - a) * i / n; put(u - 0.025, u + 0.025, y0, y1); }
  glassAt(a + t, b - t);
}
openA.forEach(o => frameOpening('x', 0, o, +1, 'window'));
frameOpening('x', Z1, openB[0], -1, 'door-solid');
frameOpening('x', Z1, openB[1], -1, 'window');
frameOpening('x', Z1, openB[2], -1, 'window');
frameOpening('x', Z1, openB[3], -1, 'slider');
// window rain hoods over outer windows
for (const [a, b, , y1] of openA) B(a - 0.1, b + 0.1, y1 + 0.02, y1 + 0.05, -0.35, 0, M.steel);

// glazed ends (cargo doors swung open) — bedroom end x=0, office end x=L
for (const xe of [0, L]) {
  const dir = xe === 0 ? 1 : -1;
  frameOpening('z', xe, [0.12, Z1 - 0.12, FL, CT - 0.18], dir, 'window');
  // cargo doors opened 90°, outer leaves only (privacy wings)
  for (const [zh, dz] of [[0, -1], [Z1, 1]]) {
    const xs = xe === 0 ? [-1.17, 0] : [L, L + 1.17];
    corr('x', zh + dz * 0.03, xs[0], xs[1], CB + 0.05, CT - 0.05, dz, zh === 0 ? M.contA : M.contB, groups.main, 0.278, 0.03);
    for (const f of [0.3, 0.8]) {
      const xb = xs[0] + (xs[1] - xs[0]) * f;
      cyl(0.016, CH - 0.2, xb, CB + CH / 2, zh + dz * 0.09, M.contFrame, groups.main, 8);
    }
    B(xs[0], xs[1], CB + 0.05, CB + 0.12, zh + dz * 0.03 - 0.03, zh + dz * 0.03 + 0.03, M.contFrame);
    B(xs[0], xs[1], CT - 0.12, CT - 0.05, zh + dz * 0.03 - 0.03, zh + dz * 0.03 + 0.03, M.contFrame);
  }
}

// interior floors & partitions
B(0.1, 4.6, CB + 0.1, FL, 0.1, Z1 - 0.1, M.floorWood);
B(4.6, 7.4, CB + 0.1, FL, 0.1, Z1 - 0.1, M.tile);
B(7.4, L - 0.1, CB + 0.1, FL, 0.1, Z1 - 0.1, M.floorWood);
withOpenings(0.1, Z1 - 0.1, FL, CT - 0.2, [[3.7, 4.5, FL, 2.4]], (a, b, y0, y1) => B(4.55, 4.65, y0, y1, a, b, M.interior));
B(4.55, 4.65, FL, 2.4, 3.72, 3.75, M.teak); // pocket-door edge
B(7.35, 7.45, FL, CT - 0.2, 0.1, Z1 - 0.1, M.interior);
// interior ceiling (hidden in cutaway)
B(0.1, L - 0.1, CT - 0.22, CT - 0.18, 0.1, Z1 - 0.1, M.interior, groups.ceiling, { cast: false });

// ---------------------------------------------------------------- pavilion: knee wall, posts, screens
const KW = FL + 0.6, DOOR = [4.0, 4.9];
B(0, DOOR[0], FL, KW, Z2 - 0.15, Z2, M.plaster); B(DOOR[1], L, FL, KW, Z2 - 0.15, Z2, M.plaster);
B(0, 0.15, FL, KW, Z1, Z2, M.plaster); B(L - 0.15, L, FL, KW, Z1, Z2, M.plaster);
B(-0.03, DOOR[0], KW, KW + 0.04, Z2 - 0.2, Z2 + 0.03, M.teak); B(DOOR[1], L + 0.03, KW, KW + 0.04, Z2 - 0.2, Z2 + 0.03, M.teak);
B(-0.03, 0.2, KW, KW + 0.04, Z1, Z2, M.teak); B(L - 0.2, L + 0.03, KW, KW + 0.04, Z1, Z2, M.teak);

const POSTX = [0.075, 3.05, 6.1, 9.14, L - 0.075];
const PS = 0.15;
for (const x of POSTX) {
  B(x - PS / 2, x + PS / 2, FL, CHORD, Z2 - PS, Z2, M.steel);
  B(x - PS / 2, x + PS / 2, CT, CHORD, 0.0, PS, M.steel);
  B(x - PS / 2, x + PS / 2, CT, CHORD, Z1 - PS, Z1, M.steel);
}
// end mid posts
for (const x of [0.075, L - 0.075]) B(x - 0.05, x + 0.05, FL, yRoof(7.9) - 0.12, 7.85, 7.95, M.steel);

// trusses at each post line
const topY = z => yRoof(z) - 0.16;
for (const x of POSTX) {
  const T = groups.truss;
  beam([x, CHORD + 0.05, 0], [x, CHORD + 0.05, Z2], 0.08, 0.1, M.steel, T);
  beam([x, topY(-OH), -OH], [x, topY(ZR), ZR], 0.08, 0.12, M.steel, T);
  beam([x, topY(ZR), ZR], [x, topY(Z2 + OH), Z2 + OH], 0.08, 0.12, M.steel, T);
  const n = 8;
  for (let i = 0; i <= n; i++) {
    const z = Z2 * i / n;
    if (topY(z) - CHORD > 0.2) beam([x, CHORD + 0.1, z], [x, topY(z) - 0.06, z], 0.05, 0.05, M.steel, T);
    if (i < n) {
      const za = i < n / 2 ? z : z + Z2 / n, zb = i < n / 2 ? z + Z2 / n : z;
      beam([x, CHORD + 0.1, za], [x, topY(zb) - 0.06, zb], 0.04, 0.04, M.steel, T);
    }
  }
}
// purlins (perlines)
for (const side of [-1, 1]) {
  const span = ZR + OH; const n = 8;
  for (let i = 0; i <= n; i++) {
    const z = ZR + side * (span * i / n - (i === n ? 0.05 : 0));
    B(XR0, XR1, yRoof(z) - 0.1, yRoof(z) - 0.005, z - 0.025, z + 0.025, M.steel, groups.roof);
  }
}
// eave & ridge beams
B(XR0, XR1, CHORD, CHORD + 0.12, Z2 - PS, Z2, M.steel);

// roof sheets
function roofHalf(sign) { // sign -1 rear (z<ZR), +1 front
  const g = new THREE.Group();
  const vlen = (ZR + OH) / Math.cos(PITCH) + 0.05;
  const prof = corrProfile(XR1 - XR0, 0.25, 0.035);
  const pos = [], idx = [];
  prof.forEach(([u, w], i) => {
    pos.push(XR0 + u, w, 0, XR0 + u, w, vlen);
    if (i > 0) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.galv); m.castShadow = m.receiveShadow = true; g.add(m);
  if (sign < 0) { g.rotation.x = -PITCH; g.position.set(0, yRoof(-OH), -OH); }
  else { g.rotation.x = PITCH; g.position.set(0, RIDGE, ZR - 0.02); }
  groups.roof.add(g); return g;
}
const rearRoof = roofHalf(-1); roofHalf(1);
// ventilated ridge cap
for (const s of [-1, 1]) beam([XR0, RIDGE + 0.11 - 0.06, ZR + s * 0.25], [XR1, RIDGE + 0.11 - 0.06, ZR + s * 0.25], 0.5, 0.01, M.galv, groups.roof).rotation.z = s * PITCH;
B(XR0, XR1, RIDGE + 0.1, RIDGE + 0.12, ZR - 0.18, ZR + 0.18, M.galv, groups.roof);
// fascia & gutters
for (const ze of [-OH, Z2 + OH]) {
  const y = yRoof(ze);
  B(XR0, XR1, y - 0.2, y + 0.03, ze - 0.01, ze + 0.01, M.steel, groups.roof);
  const gu = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, XR1 - XR0, 16, 1, true, 0, Math.PI), M.galv);
  gu.rotation.z = Math.PI / 2; gu.rotation.y = 0; gu.position.set((XR0 + XR1) / 2, y - 0.12, ze + Math.sign(ze) * 0.075);
  gu.castShadow = true; groups.roof.add(gu);
}
for (const xe of [XR0, XR1]) {
  beam([xe, yRoof(-OH) + 0.02, -OH], [xe, RIDGE + 0.04, ZR], 0.02, 0.2, M.steel, groups.roof);
  beam([xe, RIDGE + 0.04, ZR], [xe, yRoof(Z2 + OH) + 0.02, Z2 + OH], 0.02, 0.2, M.steel, groups.roof);
}
// solar panels on rear slope (optional)
for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 1.7), M.solar);
  p.position.set(1.4 + c * 1.12, 0.1, 1.2 + r * 1.8 + 0.85); p.castShadow = true;
  rearRoof.add(p);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.03, 1.72), M.stainless); fr.position.copy(p.position); fr.position.y -= 0.02; rearRoof.add(fr);
}

// screens (malla mosquitero de aluminio) on steel frame
const SCR_TOP = z => yRoof(z) - 0.12;
for (let i = 0; i < POSTX.length - 1; i++) {
  const a = POSTX[i] + PS / 2, b = POSTX[i + 1] - PS / 2;
  const segs = (a < DOOR[0] && b > DOOR[1]) ? [[a, DOOR[0] - 0.05], [DOOR[1] + 0.05, b]] : [[a, b]];
  for (const [u0, u1] of segs) poly('z', Z2 - 0.07, [[u0, KW], [u1, KW], [u1, SCR_TOP(Z2)], [u0, SCR_TOP(Z2)]], M.screen);
  B(a, b, 2.45, 2.5, Z2 - 0.1, Z2 - 0.04, M.steel);
}
// screen door (teak frame) + screen above
poly('z', Z2 - 0.07, [[DOOR[0], 2.55], [DOOR[1], 2.55], [DOOR[1], SCR_TOP(Z2)], [DOOR[0], SCR_TOP(Z2)]], M.screen);
const dfr = [[DOOR[0] - 0.05, DOOR[0] + 0.03], [DOOR[1] - 0.03, DOOR[1] + 0.05]];
dfr.forEach(([a, b]) => B(a, b, FL, 2.55, Z2 - 0.11, Z2 - 0.03, M.teak));
B(DOOR[0], DOOR[1], 2.5, 2.58, Z2 - 0.11, Z2 - 0.03, M.teak);
B(DOOR[0] + 0.03, DOOR[1] - 0.03, 1.15, 1.22, Z2 - 0.1, Z2 - 0.04, M.teak);
B(DOOR[0] + 0.03, DOOR[1] - 0.03, FL + 0.05, FL + 0.15, Z2 - 0.1, Z2 - 0.04, M.teak);
poly('z', Z2 - 0.075, [[DOOR[0] + 0.03, FL + 0.15], [DOOR[1] - 0.03, FL + 0.15], [DOOR[1] - 0.03, 2.5], [DOOR[0] + 0.03, 2.5]], M.screen);
// ends
for (const xe of [0.03, L - 0.03]) {
  poly('x', xe, [[Z1, KW], [Z2 - 0.1, KW], [Z2 - 0.1, SCR_TOP(Z2)], [ZR, SCR_TOP(ZR)], [Z1, SCR_TOP(Z1)]], M.screen);
  poly('x', xe, [[0.1, CT], [Z1, CT], [Z1, SCR_TOP(Z1)], [0.1, SCR_TOP(0.1)]], M.screen);
  B(xe - 0.03, xe + 0.03, 2.45, 2.5, Z1, Z2, M.steel);
}
poly('z', -0.02, [[0.1, CT], [L - 0.1, CT], [L - 0.1, SCR_TOP(0)], [0.1, SCR_TOP(0)]], M.screen);

// ---------------------------------------------------------------- furniture
const F = groups.main;
// --- kitchen (backs onto bathroom: one shared plumbing wall)
B(4.75, 8.2, FL, FL + 0.1, Z1, Z1 + 0.6, M.black);
B(4.75, 8.2, FL + 0.1, FL + 0.86, Z1, Z1 + 0.62, M.teak);
for (let x = 4.75; x < 8.2; x += 0.575) B(x + 0.004, x + 0.006, FL + 0.12, FL + 0.84, Z1 + 0.62, Z1 + 0.625, M.black, F, { cast: false });
B(4.73, 8.22, FL + 0.86, FL + 0.91, Z1, Z1 + 0.65, M.concrete);
B(5.6, 6.3, FL + 0.84, FL + 0.915, Z1 + 0.1, Z1 + 0.5, M.stainless); // sink
cyl(0.012, 0.3, 5.95, FL + 1.06, Z1 + 0.08, M.chrome, F, 8);
B(7.1, 7.7, FL + 0.91, FL + 0.92, Z1 + 0.08, Z1 + 0.55, M.blackGloss); // cooktop
for (const y of [1.95, 2.35]) B(4.9, 8.0, y, y + 0.04, Z1, Z1 + 0.3, M.teak);
for (let i = 0; i < 14; i++) { const x = rr(5, 7.9); cyl(rr(.04, .07), rr(.1, .22), x, 2.0 + .1 + (i % 2) * .4, Z1 + .15, [M.white, M.fabricTeal, M.fabricRust, M.stainless][i % 4], F, 12); }
B(7.05, 7.75, 2.05, 2.55, Z1, Z1 + 0.45, M.stainless); // hood
B(8.3, 9.05, FL, FL + 1.8, Z1 + 0.02, Z1 + 0.72, M.stainless); // fridge
B(8.3, 9.05, FL + 1.18, FL + 1.19, Z1 + 0.72, Z1 + 0.725, M.black);
// island
B(5.3, 7.6, FL, FL + 0.86, 6.55, 7.35, M.teakDark);
B(5.25, 7.65, FL + 0.86, FL + 0.91, 6.5, 7.6, M.concrete);
for (const x of [5.7, 6.45, 7.2]) { cyl(0.2, 0.04, x, FL + 0.74, 7.9, M.teak, F); for (const a of [0, 1, 2, 3]) beam([x + Math.cos(a * 1.57 + .78) * .15, FL, 7.9 + Math.sin(a * 1.57 + .78) * .15], [x + Math.cos(a * 1.57 + .78) * .1, FL + 0.73, 7.9 + Math.sin(a * 1.57 + .78) * .1], .025, .025, M.steel); }
// pendants
function pendant(x, z, y = 2.6) { beam([x, CHORD, z], [x, y + 0.2, z], 0.006, 0.006, M.black); const s = cyl(0.13, 0.2, x, y + 0.1, z, M.rattan, F, 16, 0.05); s.castShadow = false; const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.bulb); b.position.set(x, y + 0.02, z); F.add(b); }
pendant(5.8, 7.05); pendant(6.6, 7.05); pendant(7.4, 7.05);
// dining
B(8.6, 10.7, FL + 0.72, FL + 0.77, 7.6, 8.6, M.teak);
for (const x of [8.75, 10.55]) for (const z of [7.7, 8.5]) B(x - .04, x + .04, FL, FL + .72, z - .04, z + .04, M.teak);
function chair(x, z, rot) {
  const g = new THREE.Group(); g.position.set(x, FL, z); g.rotation.y = rot; F.add(g);
  B(-.22, .22, .43, .47, -.22, .22, M.teak, g);
  for (const a of [-.19, .19]) for (const b of [-.19, .19]) B(a - .02, a + .02, 0, .43, b - .02, b + .02, M.teak, g);
  B(-.22, .22, .47, .9, .18, .22, M.rattan, g);
}
for (const x of [9.0, 9.65, 10.3]) { chair(x, 7.3, 0); chair(x, 8.9, Math.PI); }
pendant(9.65, 8.1, 2.3);
// living
B(0.6, 3.7, FL, FL + 0.012, 6.4, 9.4, M.rug, F, { cast: false });
function sofa(x0, x1, z0, z1, backSide, mat) { // backSide: 'x0'
  B(x0, x1, FL + 0.1, FL + 0.45, z0, z1, mat);
  for (const [a, b] of [[x0, x0 + .05], [x1 - .05, x1]]) for (const [c, d] of [[z0, z0 + .05], [z1 - .05, z1]]) B(a, b, FL, FL + .1, c, d, M.teak);
  if (backSide === 'x0') { B(x0, x0 + 0.2, FL + 0.45, FL + 0.85, z0, z1, mat); B(x0, x1, FL + .45, FL + .65, z0, z0 + .18, mat); B(x0, x1, FL + .45, FL + .65, z1 - .18, z1, mat); }
  if (backSide === 'z1') { B(x0, x1, FL + 0.45, FL + 0.85, z1 - .2, z1, mat); B(x0, x0 + .18, FL + .45, FL + .65, z0, z1, mat); B(x1 - .18, x1, FL + .45, FL + .65, z0, z1, mat); }
}
sofa(0.3, 1.25, 6.6, 9.2, 'x0', M.fabricSand);
for (const z of [7.0, 8.0, 8.8]) B(0.55, 0.65, FL + 0.45, FL + 0.8, z - 0.25, z + 0.25, M.fabricTeal);
function armchair(x, z, rot) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; F.add(g); B(-.4, .4, FL + .1, FL + .42, -.4, .4, M.rattan, g); B(-.4, .4, FL + .42, FL + .5, -.36, .36, M.fabricRust, g); B(.28, .4, FL + .42, FL + .85, -.4, .4, M.rattan, g); B(-.4, .4, FL + .42, FL + .65, -.4, -.3, M.rattan, g); B(-.4, .4, FL + .42, FL + .65, .3, .4, M.rattan, g); }
armchair(3.2, 7.3, 0); armchair(3.2, 8.5, 0);
B(1.6, 2.6, FL + 0.36, FL + 0.42, 7.3, 8.5, M.teak);
B(1.65, 2.55, FL, FL + 0.36, 7.35, 8.45, M.teakDark);
// floor plants in pots
function potPlant(x, z, s = 1) { cyl(0.18 * s, 0.4 * s, x, FL + 0.2 * s, z, M.concreteRough, F, 16, 0.22 * s); leafBall(x, FL + 0.4 * s + 0.45 * s, z, 0.45 * s, 60, M.bush); }
// hammock in front bay
{
  const p0 = new THREE.Vector3(0.2, 2.1, 10.55), p1 = new THREE.Vector3(2.95, 2.1, 10.55);
  beam(p0.toArray(), [0.75, 1.35, 10.4], 0.01, 0.01, M.fabricSand); beam(p1.toArray(), [2.4, 1.35, 10.4], 0.01, 0.01, M.fabricSand);
  const nu = 24, nv = 8, pos = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv;
    const x = 0.75 + 1.65 * u, z = 10.4 + (v - 0.5) * 0.9 * Math.sin(Math.PI * u) ** 0.6;
    const y = 1.35 - 0.55 * Math.sin(Math.PI * u) - 0.12 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u);
    pos.push(x, y, z);
    if (i < nu && j < nv) { const k = i * (nv + 1) + j; idx.push(k, k + 1, k + nv + 1, k + 1, k + nv + 2, k + nv + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.hammock); m.castShadow = true; F.add(m);
}
// ceiling fans
function fan(x, z) { const F = groups.fans; cyl(0.012, CHORD - 2.85, x, (CHORD + 2.85) / 2, z, M.black, F, 6); cyl(0.11, 0.12, x, 2.82, z, M.black, F, 16); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + .3; const m = B(-0.06, 0.06, -0.006, 0.006, 0.1, 0.72, M.teak, F); m.position.set(x, 2.8, z); m.geometry.translate(0, 0, 0.0); m.rotation.y = a; m.position.x += Math.sin(a) * 0.41; m.position.z += Math.cos(a) * 0.41; } }
fan(2.1, 7.9); fan(9.65, 8.1);

// --- bedroom
B(2.45, 4.55, FL, FL + 0.32, 1.42, 3.44, M.teak);
B(2.5, 4.5, FL + 0.32, FL + 0.58, 1.47, 3.39, M.linen);
B(2.45, 3.3, FL + 0.55, FL + 0.6, 1.45, 3.41, M.fabricTeal);
for (const z of [1.95, 2.9]) B(4.05, 4.45, FL + 0.58, FL + 0.72, z - 0.38, z + 0.38, M.white);
B(4.45, 4.55, FL, FL + 1.2, 1.3, 3.56, M.teakDark);
for (const z of [0.95, 3.85]) { B(4.05, 4.5, FL, FL + 0.5, z - 0.25, z + 0.25, M.teak); cyl(0.08, 0.3, 4.27, FL + 0.65, z, M.linen, F, 16, 0.12); }
B(0.4, 2.3, FL, FL + 2.2, 0.1, 0.7, M.teak); // wardrobe
B(1.348, 1.352, FL + 0.05, FL + 2.15, 0.7, 0.705, M.black, F, { cast: false });
B(1.0, 3.6, FL, FL + 0.012, 1.0, 3.9, M.rug, F, { cast: false });
B(1.9, 2.35, FL, FL + 0.45, 1.6, 3.2, M.teakDark); // bench

// --- master bath
B(4.7, 6.1, FL, FL + 0.82, 0.1, 0.62, M.teak);
B(4.68, 6.12, FL + 0.82, FL + 0.86, 0.1, 0.65, M.concrete);
for (const x of [5.05, 5.75]) { cyl(0.2, 0.12, x, FL + 0.92, 0.38, M.white, F, 24, 0.17); cyl(0.012, 0.25, x, FL + 1.0, 0.13, M.chrome, F, 8); }
B(4.8, 6.0, FL + 1.1, FL + 2.0, 0.1, 0.12, M.chrome);
B(6.25, 7.35, FL, FL + 0.03, 0.1, 1.6, M.concrete);
B(6.24, 6.26, FL, FL + 2.0, 0.1, 1.3, M.glass).castShadow = false;
B(6.25, 7.35, FL, CT - 0.2, 0.1, 0.12, M.tile);
B(7.33, 7.35, FL, CT - 0.2, 0.1, 1.6, M.tile);
cyl(0.12, 0.02, 6.8, 2.35, 0.6, M.chrome, F, 20);
B(6.9, 7.35, FL, FL + 0.42, 2.8, 3.3, M.white); B(6.95, 7.35, FL + 0.42, FL + 0.8, 2.85, 3.25, M.white); // toilet
cyl(0.18, 0.12, 6.78, FL + 0.4, 3.05, M.white, F, 20);
potPlant(5.0, 4.3, 0.9);

// --- office (two desks + e-drum kit)
for (const [x0, x1] of [[8.0, 9.6], [9.9, 11.5]]) {
  B(x0, x1, FL + 0.72, FL + 0.76, 0.12, 0.85, M.teak);
  for (const x of [x0 + 0.05, x1 - 0.05]) B(x - 0.03, x + 0.03, FL, FL + 0.72, 0.15, 0.82, M.steel);
  const xc = (x0 + x1) / 2;
  B(xc - 0.33, xc + 0.33, FL + 0.95, FL + 1.33, 0.3, 0.33, M.monitor);
  B(xc - 0.04, xc + 0.04, FL + 0.76, FL + 0.97, 0.33, 0.37, M.black);
  B(xc - 0.22, xc + 0.22, FL + 0.76, FL + 0.78, 0.5, 0.65, M.black);
  // task chair
  cyl(0.25, 0.02, xc, FL + 0.05, 1.25, M.black, F, 5); cyl(0.025, 0.4, xc, FL + 0.25, 1.25, M.chrome, F, 8);
  B(xc - 0.25, xc + 0.25, FL + 0.45, FL + 0.53, 1.0, 1.5, M.black); B(xc - 0.23, xc + 0.23, FL + 0.6, FL + 1.15, 1.48, 1.55, M.black);
}
// e-drum kit
{
  const g = new THREE.Group(); g.position.set(8.6, FL, 3.55); g.rotation.y = Math.PI; F.add(g);
  B(-1.0, 1.0, 0, 0.012, -0.9, 0.9, M.rug, g, { cast: false });
  // rack
  beam([-0.6, 0, -0.3], [-0.6, 0.95, -0.3], .035, .035, M.chrome, g); beam([0.6, 0, -0.3], [0.6, 0.95, -0.3], .035, .035, M.chrome, g);
  beam([-0.6, 0.85, -0.3], [0.6, 0.85, -0.3], .035, .035, M.chrome, g);
  beam([-0.6, 0.6, -0.3], [-0.6, 0.6, 0.3], .035, .035, M.chrome, g); beam([0.6, 0.6, -0.3], [0.6, 0.6, 0.3], .035, .035, M.chrome, g);
  const pad = (x, y, z, r, tilt) => { const m = cyl(r, 0.06, x, y, z, M.black, g, 24); m.rotation.x = tilt; const mesh = cyl(r * 0.92, 0.062, x, y, z, M.monitor.clone(), g, 24); mesh.material.emissiveIntensity = 0; mesh.material.color.set(0x2a2a2a); mesh.rotation.x = tilt; };
  pad(-0.25, 0.95, -0.15, 0.14, -0.35); pad(0.12, 0.98, -0.18, 0.14, -0.35); pad(0.5, 0.7, 0.05, 0.17, -0.2); pad(-0.4, 0.68, 0.2, 0.17, -0.1);
  const cym = (x, y, z, r) => { beam([x, 0, z], [x, y, z], .02, .02, M.chrome, g); const c = cyl(r, 0.01, x, y, z, M.black, g, 28); c.rotation.x = -0.25; };
  cym(-0.75, 1.35, -0.1, 0.18); cym(0.75, 1.45, -0.25, 0.22); cym(0.85, 1.15, 0.2, 0.2);
  B(-0.2, 0.2, 0, 0.42, -0.3, -0.18, M.black, g); // kick tower
  cym(-0.5, 0.85, 0.35, 0.16);
  cyl(0.18, 0.08, 0, 0.55, 0.55, M.black, g, 20); beam([0, 0, 0.55], [0, 0.5, 0.55], .04, .04, M.chrome, g);
}
// bookshelf + small amp/monitor
B(11.65, 12.0, FL, FL + 1.9, 3.0, 4.7, M.teak);
for (let i = 0; i < 30; i++) B(11.7, 11.95, FL + 0.1 + (i % 5) * 0.37, FL + 0.1 + (i % 5) * 0.37 + rr(.18, .3), 3.05 + ((i / 5) | 0) * 0.27, 3.05 + ((i / 5) | 0) * 0.27 + 0.05, [M.fabricRust, M.fabricTeal, M.fabricSand, M.white][i % 4], F, { cast: false });
B(7.6, 8.0, FL, FL + 0.45, 2.3, 2.7, M.black);

// ---------------------------------------------------------------- exterior extras
// bedroom patio deck (teak/laurel) & office deck
B(-2.6, -0.02, 0.15, 0.35, 0.0, Z1, M.floorWood);
for (const x of [-2.4, -0.3]) for (const z of [0.2, 2.44, 4.7]) B(x - .1, x + .1, 0, .15, z - .1, z + .1, M.concreteRough);
function lounger(x, z) { const g = new THREE.Group(); g.position.set(x, 0.35, z); F.add(g); B(-0.95, 0.95, 0.15, 0.25, -0.33, 0.33, M.teak, g); beam([0.5, 0.25, 0], [0.95, 0.75, 0], 0.66, 0.03, M.teak, g); B(-0.9, 0.6, 0.25, 0.32, -0.3, 0.3, M.linen, g); }
lounger(-1.35, 1.0); lounger(-1.35, 3.0);
B(L + 0.02, L + 2.4, 0.15, 0.35, 0.0, Z1, M.floorWood);
// rain-water tank (tanque Rotoplas-type) under downspout
cyl(0.75, 1.6, XR1 - 0.3, 0.8, -OH - 1.0, M.tankBlack, groups.site, 32);
cyl(0.25, 0.12, XR1 - 0.3, 1.66, -OH - 1.0, M.tankBlack, groups.site, 20);
beam([XR1 - 0.3, yRoof(-OH) - 0.12, -OH - 0.1], [XR1 - 0.3, 1.75, -OH - 0.9], 0.07, 0.07, M.galv, groups.site);

// ---------------------------------------------------------------- vegetation
function leafBall(x, y, z, r, n, mat, parent = groups.site) {
  const card = new THREE.PlaneGeometry(0.7 * Math.max(0.6, r / 1.5), 0.7 * Math.max(0.6, r / 1.5));
  const inst = new THREE.InstancedMesh(card, mat, n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const t = rr(0, 6.28), p = Math.acos(rr(-0.4, 1)), d = r * Math.cbrt(rr(0.3, 1));
    o.position.set(x + Math.sin(p) * Math.cos(t) * d, y + Math.cos(p) * d * 0.8, z + Math.sin(p) * Math.sin(t) * d);
    o.rotation.set(rr(0, 3), rr(0, 3), rr(0, 3)); o.scale.setScalar(rr(0.7, 1.3)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix);
    const c = new THREE.Color().setHSL(rr(0.22, 0.29), rr(.35, .55), rr(.35, .55)); inst.setColorAt(i, c);
  }
  inst.castShadow = true; inst.receiveShadow = true; parent.add(inst); return inst;
}
function tree(x, z, h) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * h / 6, 0.22 * h / 6, h * 0.65, 10), M.bark);
  trunk.position.set(x, h * 0.32, z); trunk.castShadow = true; groups.site.add(trunk);
  const k = 3 + (rnd() * 3 | 0);
  for (let i = 0; i < k; i++) leafBall(x + rr(-1, 1) * h * 0.18, h * rr(0.62, 0.85), z + rr(-1, 1) * h * 0.18, h * rr(0.2, 0.3), 160, M.leaves);
}
function palm(x, z, h) {
  const lean = new THREE.Vector3(rr(-1, 1), 0, rr(-1, 1)).normalize().multiplyScalar(h * rr(0.05, 0.18));
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0, z), new THREE.Vector3(x + lean.x * 0.3, h * 0.5, z + lean.z * 0.3), new THREE.Vector3(x + lean.x, h, z + lean.z)]);
  const tr = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.14, 8), M.palmTrunk); tr.castShadow = true; groups.site.add(tr);
  const top = curve.getPoint(1);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const len = rr(2.6, 3.6), geo = new THREE.PlaneGeometry(0.9, len, 1, 10);
    geo.translate(0, len / 2, 0);
    const pos = geo.attributes.position; const droop = rr(0.5, 1.2);
    for (let j = 0; j < pos.count; j++) { const t = pos.getY(j) / len; pos.setZ(j, droop * len * t * t * 0.6); pos.setX(j, pos.getX(j) * (1 - t * 0.6)); }
    geo.computeVertexNormals();
    const f = new THREE.Mesh(geo, M.frond); f.castShadow = true;
    f.position.copy(top); f.rotation.order = 'YXZ'; f.rotation.y = i / n * Math.PI * 2 + rr(-.2, .2); f.rotation.x = rr(0.5, 1.5);
    groups.site.add(f);
  }
}
function banana(x, z) {
  for (let s = 0; s < 3; s++) {
    const sx = x + rr(-.4, .4), sz = z + rr(-.4, .4), h = rr(1.6, 2.6);
    cyl(0.08, h, sx, h / 2, sz, new THREE.MeshStandardMaterial({ color: 0x6f7d3a, roughness: .9 }), groups.site, 8);
    for (let i = 0; i < 7; i++) {
      const len = rr(1.2, 1.8), geo = new THREE.PlaneGeometry(0.45, len, 1, 8); geo.translate(0, len / 2, 0);
      const pos = geo.attributes.position; for (let j = 0; j < pos.count; j++) { const t = pos.getY(j) / len; pos.setZ(j, len * t * t * 0.5); }
      geo.computeVertexNormals();
      const f = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(rr(.22, .27), .45, rr(.18, .26)), roughness: .8, side: THREE.DoubleSide }));
      f.position.set(sx, h, sz); f.rotation.order = 'YXZ'; f.rotation.y = rr(0, 6.28); f.rotation.x = rr(0.3, 1.0); f.castShadow = true; groups.site.add(f);
    }
  }
}
const inFootprint = (x, z, m = 3) => x > -4 - m && x < L + 4 + m && z > -4 - m && z < Z2 + 4 + m;
const nearPath = (x, z) => Math.abs(x - 4.45) < 3 && z > Z2;
// framing trees (placed to keep camera sightlines open)
[[-9, -6, 13], [-14, 6, 11], [24, -7, 14], [26, 9, 12], [10, -13, 15], [-4, -12, 12], [18, -14, 11], [-18, -10, 14], [32, 0, 13]].forEach(([x, z, h]) => palm(x, z, h));
[[-16, -4, 9], [22, -2, 10], [3, -16, 11], [-11, -15, 9], [30, -12, 10], [-24, 4, 11], [14, -20, 12], [-6, -20, 10], [36, 8, 9]].forEach(([x, z, h]) => tree(x, z, h));
for (let i = 0; i < 160; i++) {
  const a = rr(0, 6.28), d = rr(45, 160), x = 6 + Math.cos(a) * d, z = 5 + Math.sin(a) * d;
  if (rnd() > 0.4) tree(x, z, rr(8, 16)); else palm(x, z, rr(9, 15));
}
palm(-3.6, -2.6, 4.5); palm(15.5, -2.8, 5); palm(-3.4, 13.2, 4); palm(16.2, 13.4, 5.5);
// bushes along knee wall and container base
for (let x = -0.3; x < L + 0.4; x += 0.7) {
  if (x > DOOR[0] - 0.9 && x < DOOR[1] + 0.9) continue;
  leafBall(x, 0.45, Z2 + 0.55, 0.5, 40, M.bush);
}
for (let z = Z1 + 0.4; z < Z2; z += 0.8) { leafBall(-0.6, 0.45, z, 0.5, 40, M.bush); leafBall(L + 0.6, 0.45, z, 0.5, 40, M.bush); }
for (let x = 0.5; x < L; x += 1.6) leafBall(x, 0.35, -1.8, 0.55, 40, M.leaves);
// interior plants
potPlant(0.55, 10.2, 1.2); potPlant(11.8, 5.45, 1.1); potPlant(3.7, 5.35, 0.9);

// ---------------------------------------------------------------- lighting
const sky = new Sky(); sky.scale.setScalar(20000); scene.add(sky);
const su = sky.material.uniforms;
su.turbidity.value = 5; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.82;
const sunDir = new THREE.Vector3();
const sun = new THREE.DirectionalLight(0xfff1dd, 3.2);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 200 });
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
scene.add(sun); scene.add(sun.target);
const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x5a6b3a, 0.35); scene.add(hemi);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function setSun(elevDeg, azDeg) {
  const phi = THREE.MathUtils.degToRad(90 - elevDeg), theta = THREE.MathUtils.degToRad(azDeg);
  sunDir.setFromSphericalCoords(1, phi, theta);
  su.sunPosition.value.copy(sunDir);
  sun.position.copy(sunDir).multiplyScalar(80).add(new THREE.Vector3(6, 0, 5));
  sun.target.position.set(6, 0, 5);
  // environment from sky only
  const envScene = new THREE.Scene(); const s2 = new Sky(); s2.scale.setScalar(1000);
  Object.keys(su).forEach(k => s2.material.uniforms[k].value = su[k].value); envScene.add(s2);
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(envScene, 0, 0.1, 2000);
  scene.environment = envRT.texture; scene.environmentIntensity = 0.55;
}
setSun(38, 140);

// ---------------------------------------------------------------- render
const composer = new EffectComposer(renderer);
const rp = new RenderPass(scene, camera); composer.addPass(rp);
const ao = new GTAOPass(scene, camera, W, H); ao.output = GTAOPass.OUTPUT.Default;
ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1, thickness: 1, scale: 1.2, samples: 16 });
ao.blendIntensity = 0.85;
composer.addPass(ao); composer.addPass(new OutputPass());

const VIEWS = {
  front: { pos: [-9.5, 3.4, 25], target: [6.5, 2.4, 6], fov: 42, sun: [36, 205] },
  rear: { pos: [23, 4.2, -12.5], target: [6, 2.0, 2.5], fov: 42, sun: [40, 120] },
  bedroomEnd: { pos: [-13.5, 2.3, -2.5], target: [2, 2.0, 4.5], fov: 44, sun: [30, 250] },
  aerial: { pos: [-14, 19, 28], target: [6, 1.5, 4.5], fov: 38, sun: [48, 200] },
  interior: { pos: [11.7, 1.62, 10.45], target: [3.0, 1.45, 6.2], fov: 64, sun: [42, 230] },
  cutaway: { pos: [-6.5, 15.5, 19.5], target: [6.1, 0.5, 5.4], fov: 40, sun: [70, 200], cut: true },
  plan: { ortho: true, sun: [62, 200], cut: true, exposure: 0.5 },
};
window.render = function (name) {
  const v = VIEWS[name];
  const cut = !!v.cut;
  groups.roof.visible = !cut; groups.contRoof.visible = !cut; groups.ceiling.visible = !cut;
  groups.truss.visible = !cut; groups.fans.visible = !v.ortho;
  scene.fog.near = v.ortho ? 1e5 : 60; scene.fog.far = v.ortho ? 2e5 : 1500;
  renderer.toneMappingExposure = v.exposure || 0.55;
  setSun(...v.sun);
  let cam = camera;
  if (v.ortho) {
    const cx = L / 2, cz = 5.6, hw = 10.6;
    cam = new THREE.OrthographicCamera(-hw, hw, hw * H / W, -hw * H / W, 0.1, 200);
    cam.position.set(cx, 60, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz);
    window.PLAN = { cx, cz, hw, hh: hw * H / W };
  } else {
    camera.fov = v.fov; camera.position.set(...v.pos); camera.lookAt(...v.target); camera.updateProjectionMatrix();
  }
  if (v.ortho) { renderer.render(scene, cam); return annotatePlan(); }
  composer.render();
  return renderer.domElement.toDataURL('image/png');
};
function annotatePlan() {
  const { cx, cz, hw, hh } = window.PLAN;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.drawImage(renderer.domElement, 0, 0);
  const P = (x, z) => [(x - (cx - hw)) / (2 * hw) * W, (z - (cz - hh)) / (2 * hh) * H];
  const label = (x, z, t1, t2) => {
    const [px, py] = P(x, z);
    g.font = '600 22px Helvetica, Arial, sans-serif'; const w1 = g.measureText(t1).width;
    g.font = '18px Helvetica, Arial, sans-serif'; const w2 = t2 ? g.measureText(t2).width : 0;
    const bw = Math.max(w1, w2) + 22, bh = t2 ? 58 : 34;
    g.fillStyle = 'rgba(255,255,255,0.86)'; g.strokeStyle = 'rgba(30,40,40,0.5)'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(px - bw / 2, py - bh / 2, bw, bh, 6); g.fill(); g.stroke();
    g.fillStyle = '#1c2b2b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '600 22px Helvetica, Arial, sans-serif'; g.fillText(t1, px, py - (t2 ? 11 : 0));
    if (t2) { g.font = '18px Helvetica, Arial, sans-serif'; g.fillStyle = '#3d5050'; g.fillText(t2, px, py + 14); }
  };
  label(1.5, 3.7, 'MASTER BEDROOM', '4.4 × 4.7 m');
  label(6.0, 2.0, 'MASTER BATH', '2.8 × 4.7 m');
  label(10.4, 2.1, 'OFFICE / STUDIO', '4.7 × 4.7 m · 2 desks + e-drums');
  label(2.1, 6.0, 'LIVING', null);
  label(6.45, 6.0, 'KITCHEN + ISLAND', null);
  label(9.65, 6.6, 'DINING', null);
  label(-1.3, 4.3, 'PATIO', null);
  label(13.4, 4.3, 'DECK', null);
  label(6.1, 9.6, 'SCREENED PAVILION', '12.2 × 6.0 m under one roof');
  // dimension lines
  g.strokeStyle = '#1c2b2b'; g.fillStyle = '#1c2b2b'; g.lineWidth = 2; g.font = '600 20px Helvetica, Arial, sans-serif'; g.textAlign = 'center';
  const dimH = (x0, x1, z, t) => { const [a, py] = P(x0, z), [b] = P(x1, z); g.beginPath(); g.moveTo(a, py); g.lineTo(b, py); g.moveTo(a, py - 9); g.lineTo(a, py + 9); g.moveTo(b, py - 9); g.lineTo(b, py + 9); g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; const tw = g.measureText(t).width + 14; g.fillRect((a + b) / 2 - tw / 2, py - 13, tw, 26); g.fillStyle = '#1c2b2b'; g.textBaseline = 'middle'; g.fillText(t, (a + b) / 2, py); };
  const dimV = (z0, z1, x, t) => { const [px, a] = P(x, z0), [, b] = P(x, z1); g.beginPath(); g.moveTo(px, a); g.lineTo(px, b); g.moveTo(px - 9, a); g.lineTo(px + 9, a); g.moveTo(px - 9, b); g.lineTo(px + 9, b); g.stroke(); g.save(); g.translate(px, (a + b) / 2); g.rotate(-Math.PI / 2); g.fillStyle = 'rgba(255,255,255,.9)'; const tw = g.measureText(t).width + 14; g.fillRect(-tw / 2, -13, tw, 26); g.fillStyle = '#1c2b2b'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
  dimH(0, L, 11.3, '12.19 m (40 ft)');
  dimV(0, Z1, -2.95, '4.88 m (2 × 8 ft)');
  dimV(Z1, Z2, -2.95, '6.0 m');
  // north-ish arrow / title
  g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(W - 560, H - 92, 540, 72);
  g.fillStyle = '#1c2b2b'; g.textAlign = 'left'; g.font = '700 24px Helvetica, Arial, sans-serif'; g.fillText('CASA CONTENEDOR — floor plan', W - 544, H - 66);
  g.font = '18px Helvetica, Arial, sans-serif'; g.fillStyle = '#3d5050'; g.fillText('2 × 40′ HC containers + screened pavilion · ≈126 m² under roof', W - 544, H - 38);
  return c.toDataURL('image/png');
}
window.READY = true;
