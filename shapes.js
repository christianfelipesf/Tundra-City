// Biblioteca de formas: tudo é instância de uma malha-fonte por (forma, cor) → poucas draw calls.
const B = BABYLON;
let scene;
const srcs = new Map(), mats = new Map();

export const initShapes = s => { scene = s; };

export function mat(hex, emi = 0, alpha = 1) {
  const k = `${hex}|${emi}|${alpha}`;
  let m = mats.get(k); if (m) return m;
  m = new B.StandardMaterial('m' + k, scene);
  const c = B.Color3.FromHexString(hex);
  m.diffuseColor = c; m.specularColor = B.Color3.Black();
  if (emi) m.emissiveColor = c.scale(emi);
  if (alpha < 1) { m.alpha = alpha; m.backFaceCulling = false; }
  mats.set(k, m); return m;
}

const SHAPES = {
  box: () => B.MeshBuilder.CreateBox('b', { size: 1 }, scene),
  cyl: () => B.MeshBuilder.CreateCylinder('c', { diameter: 1, height: 1, tessellation: 14 }, scene),
  cone: () => B.MeshBuilder.CreateCylinder('k', { diameterTop: 0, diameterBottom: 1, height: 1, tessellation: 12 }, scene),
  pyr: () => {
    const m = B.MeshBuilder.CreateCylinder('p', { diameterTop: 0, diameterBottom: Math.SQRT2, height: 1, tessellation: 4 }, scene);
    m.rotation.y = Math.PI / 4; m.bakeCurrentTransformIntoVertices(); return m;
  },
  sph: () => B.MeshBuilder.CreateSphere('s', { diameter: 1, segments: 8 }, scene),
};

// w,h,d = dimensões; x,y0,z = centro-base (y0 = altura da base); o = {emi, alpha, rx, ry, rz}
function part(shape, parent, hex, w, h, d, x, y0, z, o = {}) {
  const key = `${shape}|${hex}|${o.emi || 0}|${o.alpha || 1}`;
  let s = srcs.get(key);
  if (!s) {
    s = SHAPES[shape](); s.material = mat(hex, o.emi, o.alpha);
    s.isVisible = false; s.isPickable = false; srcs.set(key, s);
  }
  const m = s.createInstance('i');
  m.parent = parent; m.position.set(x, y0 + h / 2, z); m.scaling.set(w, h, d);
  if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz;
  m.isPickable = false;
  return m;
}
export const box = (...a) => part('box', ...a);
export const cyl = (...a) => part('cyl', ...a);
export const cone = (...a) => part('cone', ...a);
export const pyr = (...a) => part('pyr', ...a);
export const sph = (...a) => part('sph', ...a);

export const rng = seed => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const pick = (arr, r) => arr[Math.floor(r() * arr.length)];

let soft;
export function softTexture() {
  if (soft) return soft;
  soft = new B.DynamicTexture('soft', 64, scene, false);
  const ctx = soft.getContext(), g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64); soft.hasAlpha = true; soft.update();
  return soft;
}

// manchas planas e suaves (sombra sob prédios, bruma de poluição): uma malha-fonte por cor
const blobs = new Map();
let shadowsOn = true;
export function setShadows(on) { shadowsOn = on; for (const [k, s] of blobs) if (k.startsWith('#000000')) s.material.alpha = on ? s.material.metadata.a : 0; }
export function blob(parent, hex, alpha, w, d, x, y, z) {
  const k = hex + '|' + alpha;
  let src = blobs.get(k);
  if (!src) {
    src = B.MeshBuilder.CreateGround('blob', { width: 1, height: 1 }, scene);
    const m = new B.StandardMaterial('blobm' + k, scene);
    m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black(); m.emissiveColor = B.Color3.FromHexString(hex); m.disableLighting = true;
    m.opacityTexture = softTexture(); m.alpha = hex === '#000000' && !shadowsOn ? 0 : alpha; m.metadata = { a: alpha }; m.zOffset = -2; m.backFaceCulling = false;
    src.material = m; src.isVisible = false; src.isPickable = false; blobs.set(k, src);
  }
  const i = src.createInstance('blob'); i.parent = parent; i.position.set(x, y, z); i.scaling.set(w, 1, d); i.isPickable = false;
  return i;
}
