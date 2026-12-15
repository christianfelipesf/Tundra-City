// Modelos 3D dos prédios, montados com instâncias de caixas/cilindros.
import { box, cyl, cone, pyr, sph, rng, pick, softTexture } from './shapes.js';

const B = BABYLON;
const WALLS = ['#ecdcb8', '#dbbd8e', '#e8cca4', '#d0a97c', '#f0e6cc'];
const ROOFS = ['#a8452f', '#8e3b2b', '#b8603f'];
const SHOP_WALLS = ['#bcd9e2', '#d5e6c4', '#f1dcb2', '#c9d6ee'];
const AWN = ['#d9534f', '#e8a33d', '#3d8fd9', '#4aa86b'];
const LIT = '#ffd76a', DARK = '#2e3744';

// faixas de janelas nas 4 faces
function bands(parent, hex, emi, w, d, rows, lenK = 0.78) {
  for (const y of rows) {
    box(parent, hex, w * lenK, 0.07, 0.02, 0, y, d / 2 + 0.005, { emi });
    box(parent, hex, w * lenK, 0.07, 0.02, 0, y, -d / 2 - 0.005, { emi });
    box(parent, hex, 0.02, 0.07, d * lenK, w / 2 + 0.005, y, 0, { emi });
    box(parent, hex, 0.02, 0.07, d * lenK, -w / 2 - 0.005, y, 0, { emi });
  }
}

function frame(kind, seed) {
  const node = new B.TransformNode(kind), lit = new B.TransformNode('lit'), dark = new B.TransformNode('dark');
  lit.parent = node; dark.parent = node;
  return { node, lit, dark, r: rng(seed), anims: [], extra: [] };
}

function windows(f, w, d, rows) {
  bands(f.lit, LIT, 0.9, w, d, rows); bands(f.dark, DARK, 0, w, d, rows);
}

const BUILD = {
  house(f, level) {
    const { node, r } = f, wall = pick(WALLS, r), roof = pick(ROOFS, r);
    box(node, '#cbb185', 0.92, 0.03, 0.92, 0, 0, 0);
    if (level === 1) {
      box(node, wall, 0.62, 0.36, 0.52, 0, 0.03, 0);
      pyr(node, roof, 0.8, 0.3, 0.7, 0, 0.39, 0);
      box(node, '#5a3b24', 0.12, 0.2, 0.02, 0, 0.03, 0.27);
      box(node, '#7a5a42', 0.1, 0.22, 0.1, 0.18, 0.5, -0.1);
      box(f.lit, LIT, 0.12, 0.1, 0.02, -0.2, 0.2, 0.265, { emi: 0.9 });
      box(f.dark, DARK, 0.12, 0.1, 0.02, -0.2, 0.2, 0.265);
      box(f.lit, LIT, 0.12, 0.1, 0.02, 0.2, 0.2, 0.265, { emi: 0.9 });
      box(f.dark, DARK, 0.12, 0.1, 0.02, 0.2, 0.2, 0.265);
      return 0.7;
    }
    if (level === 2) {
      box(node, wall, 0.7, 0.72, 0.62, 0, 0.03, 0);
      box(node, '#b9a07a', 0.76, 0.05, 0.68, 0, 0.75, 0);
      box(node, '#8c8f96', 0.2, 0.1, 0.2, 0.2, 0.8, 0.1);
      box(node, roof, 0.18, 0.2, 0.02, 0, 0.03, 0.315);
      windows(f, 0.7, 0.62, [0.32, 0.58]);
      return 0.95;
    }
    box(node, wall, 0.7, 1.4, 0.62, 0, 0.03, 0);
    box(node, '#b9a07a', 0.76, 0.05, 0.68, 0, 1.43, 0);
    box(node, '#9a9ca4', 0.46, 0.18, 0.4, 0, 1.48, 0);
    cyl(node, '#777', 0.03, 0.4, 0.03, 0.1, 1.66, 0);
    box(node, roof, 0.18, 0.2, 0.02, 0, 0.03, 0.315);
    windows(f, 0.7, 0.62, [0.3, 0.52, 0.74, 0.96, 1.18]);
    return 2.0;
  },

  shop(f, level) {
    const { node, r } = f, wall = pick(SHOP_WALLS, r), awn = pick(AWN, r);
    box(node, '#cdbd9c', 0.94, 0.03, 0.94, 0, 0, 0);
    const awning = (z, y) => {
      for (let i = 0; i < 5; i++) box(node, i % 2 ? '#f4f1e6' : awn, 0.16, 0.05, 0.2, -0.32 + i * 0.16, y, z, { rx: 0.3 });
    };
    if (level === 1) {
      box(node, wall, 0.78, 0.34, 0.64, 0, 0.03, -0.02);
      awning(0.37, 0.27);
      box(node, awn, 0.4, 0.1, 0.05, 0, 0.4, 0.2, { emi: 0.4 });
      box(f.lit, LIT, 0.5, 0.12, 0.02, 0, 0.1, 0.312, { emi: 0.9 });
      box(f.dark, DARK, 0.5, 0.12, 0.02, 0, 0.1, 0.312);
      return 0.55;
    }
    if (level === 2) {
      box(node, wall, 0.82, 0.66, 0.68, 0, 0.03, 0);
      box(node, '#b8b0a0', 0.86, 0.04, 0.72, 0, 0.69, 0);
      awning(0.4, 0.27);
      box(node, awn, 0.5, 0.14, 0.06, 0, 0.74, 0.28, { emi: 0.5 });
      box(node, '#8c8f96', 0.2, 0.12, 0.2, -0.22, 0.73, -0.1);
      windows(f, 0.82, 0.68, [0.5]);
      box(f.lit, LIT, 0.55, 0.12, 0.02, 0, 0.1, 0.342, { emi: 0.9 });
      box(f.dark, DARK, 0.55, 0.12, 0.02, 0, 0.1, 0.342);
      return 1.0;
    }
    box(node, '#6fa8d4', 0.8, 1.3, 0.7, 0, 0.03, 0, { emi: 0.15 });
    box(node, '#dfe9f0', 0.84, 0.05, 0.74, 0, 1.33, 0);
    box(node, awn, 0.6, 0.16, 0.06, 0, 1.4, 0.3, { emi: 0.5 });
    cyl(node, '#888', 0.03, 0.45, 0.03, 0.2, 1.38, -0.2);
    sph(node, '#ff4040', 0.08, 0.08, 0.08, 0.2, 1.83, -0.2, { emi: 1 });
    awning(0.42, 0.27);
    windows(f, 0.8, 0.7, [0.3, 0.55, 0.8, 1.05]);
    return 2.1;
  },

  coal(f) {
    const { node } = f;
    box(node, '#b8a47c', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#8a8d94', 0.82, 0.4, 0.52, 0, 0.03, 0.2);
    box(node, '#6d7078', 0.82, 0.06, 0.56, 0, 0.43, 0.2);
    for (const x of [-0.22, 0.22]) {
      cyl(node, '#b44a3a', 0.2, 0.8, 0.2, x, 0.03, -0.22);
      cyl(node, '#eee', 0.21, 0.1, 0.21, x, 0.5, -0.22);
      cyl(node, '#222', 0.21, 0.06, 0.21, x, 0.83, -0.22);
    }
    box(node, '#444', 0.3, 0.04, 0.06, 0, 0.03, 0.46);
    // fumaça
    const ps = new B.ParticleSystem('smoke', 80, node.getScene());
    ps.particleTexture = softTexture(); ps.emitter = new B.Vector3(0, 1, 0);
    ps.minEmitBox = new B.Vector3(-0.2, 0, 0); ps.maxEmitBox = new B.Vector3(0.2, 0, 0);
    ps.direction1 = new B.Vector3(0.15, 1, 0.05); ps.direction2 = new B.Vector3(0.35, 1, -0.05);
    ps.minEmitPower = 0.25; ps.maxEmitPower = 0.5; ps.emitRate = 10;
    ps.minLifeTime = 2.5; ps.maxLifeTime = 4; ps.minSize = 0.2; ps.maxSize = 0.55;
    ps.color1 = new B.Color4(0.25, 0.25, 0.25, 0.7); ps.color2 = new B.Color4(0.4, 0.38, 0.35, 0.55);
    ps.colorDead = new B.Color4(0.5, 0.5, 0.5, 0);
    ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
    f.smoke = ps;
    return 0.95;
  },

  wind(f) {
    const { node } = f;
    box(node, '#c6b48c', 0.94, 0.03, 0.94, 0, 0, 0);
    cone(node, '#f1f1ee', 0.18, 1.1, 0.18, 0, 0.03, 0);
    const rot = new B.TransformNode('rotor'); rot.parent = node; rot.position.set(0, 1.15, 0.12);
    sph(rot, '#d8d8d4', 0.14, 0.14, 0.14, 0, -0.07, 0);
    for (let i = 0; i < 3; i++) {
      const arm = new B.TransformNode('arm'); arm.parent = rot; arm.rotation.z = i * Math.PI * 2 / 3;
      box(arm, '#f6f6f2', 0.07, 0.5, 0.02, 0, 0.04, 0);
    }
    f.anims.push(dt => { rot.rotation.z -= dt * 1.8; });
    return 1.6;
  },

  solar(f) {
    const { node } = f;
    box(node, '#b8b090', 0.94, 0.03, 0.94, 0, 0, 0);
    for (const x of [-0.24, 0.24]) for (const z of [-0.22, 0.22]) {
      box(node, '#1f3b66', 0.4, 0.03, 0.34, x, 0.2, z, { rx: -0.45, emi: 0.35 });
      box(node, '#9aa', 0.03, 0.2, 0.03, x, 0.03, z + 0.08);
    }
    box(node, '#ddd', 0.14, 0.14, 0.1, 0, 0.03, 0.4);
    return 0.45;
  },

  park(f) {
    const { node, r } = f;
    box(node, '#86b050', 0.94, 0.04, 0.94, 0, 0, 0);
    box(node, '#dccb9c', 0.14, 0.012, 0.94, 0, 0.04, 0);
    box(node, '#dccb9c', 0.94, 0.012, 0.14, 0, 0.04, 0);
    cyl(node, '#5fa8d3', 0.26, 0.016, 0.26, -0.26, 0.04, -0.26);
    for (const [x, z] of [[0.27, 0.27], [-0.28, 0.28], [0.3, -0.26]]) {
      const s = 0.8 + r() * 0.5;
      cyl(node, '#7a5232', 0.06, 0.16 * s, 0.06, x, 0.04, z);
      cone(node, '#3f8a3f', 0.3 * s, 0.34 * s, 0.3 * s, x, 0.15 * s, z);
      cone(node, '#4c9e4a', 0.22 * s, 0.26 * s, 0.22 * s, x, 0.38 * s, z);
    }
    box(node, '#8a5a34', 0.2, 0.05, 0.07, -0.05, 0.1, 0.12);
    return 0.65;
  },

  clinic(f) {
    const { node } = f;
    box(node, '#cbb89a', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#f3f3ee', 0.78, 0.58, 0.62, 0, 0.03, 0);
    box(node, '#d9dbd7', 0.82, 0.04, 0.66, 0, 0.61, 0);
    for (const [w, d] of [[0.26, 0.08], [0.08, 0.26]]) box(node, '#e23d3d', w, 0.02, d, 0, 0.66, 0, { emi: 0.5 });
    box(node, '#e23d3d', 0.2, 0.06, 0.02, 0, 0.3, 0.315, { emi: 0.5 });
    box(node, '#e23d3d', 0.06, 0.2, 0.02, 0, 0.23, 0.318, { emi: 0.5 });
    windows(f, 0.78, 0.62, [0.14, 0.46]);
    return 0.8;
  },

  school(f) {
    const { node } = f;
    box(node, '#cbb89a', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#e9c45e', 0.84, 0.4, 0.5, 0, 0.03, 0.12);
    box(node, '#d5a93f', 0.88, 0.04, 0.54, 0, 0.43, 0.12);
    box(node, '#e9c45e', 0.28, 0.72, 0.28, 0, 0.03, -0.18);
    pyr(node, '#a8452f', 0.36, 0.22, 0.36, 0, 0.75, -0.18);
    cyl(node, '#ccc', 0.015, 0.3, 0.015, 0.34, 0.03, 0.4);
    box(node, '#e23d3d', 0.14, 0.08, 0.01, 0.41, 0.25, 0.4);
    windows(f, 0.84, 0.5, [0.24]);
    return 1.0;
  },

  police(f) {
    const { node } = f;
    box(node, '#bfb49a', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#3f5e92', 0.78, 0.52, 0.62, 0, 0.03, 0);
    box(node, '#2f4670', 0.82, 0.04, 0.66, 0, 0.55, 0);
    const a = box(node, '#ff3b3b', 0.1, 0.07, 0.1, -0.06, 0.59, 0, { emi: 1 });
    const b = box(node, '#3b7bff', 0.1, 0.07, 0.1, 0.06, 0.59, 0, { emi: 1 });
    let t = 0; f.anims.push(dt => { t += dt; const on = Math.sin(t * 8) > 0; a.setEnabled(on); b.setEnabled(!on); });
    box(node, '#e9e9e9', 0.2, 0.2, 0.02, 0, 0.18, 0.315);
    windows(f, 0.78, 0.62, [0.18, 0.4]);
    return 0.8;
  },
};

// Cria a "visão" 3D de um prédio. Retorna controle com tick/setPowered/dispose.
export function createView(kind, level, seed, tx, tz, animate = true) {
  const f = frame(kind, seed);
  const height = BUILD[kind](f, level);
  const rot = (kind === 'house' || kind === 'shop') ? Math.floor(f.r() * 4) : 0;
  const inner = f.node;
  const node = new B.TransformNode('b' + kind);
  inner.parent = node; inner.rotation.y = rot * Math.PI / 2;
  node.position.set(tx + 0.5, 0, tz + 0.5);
  let age = animate ? 0 : 1;
  if (animate) node.scaling.y = 0.01;
  if (f.smoke) { f.smoke.emitter = new B.Vector3(tx + 0.5 - 0.0, 0.95, tz + 0.5 - 0.22); f.smoke.start(); }
  return {
    node, height,
    tick(dt) {
      if (age < 1) { age = Math.min(1, age + dt * 2.5); const k = age; node.scaling.y = Math.max(0.01, 1 - Math.pow(1 - k, 3) * Math.cos(k * 9) * (1 - k * 0.2)); }
      for (const a of f.anims) a(dt);
    },
    setPowered(p) { f.lit.setEnabled(p); f.dark.setEnabled(!p); },
    dispose() { f.smoke?.dispose(); node.dispose(); },
  };
}
