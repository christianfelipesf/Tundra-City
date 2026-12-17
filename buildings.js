// Modelos 3D dos prédios, montados com instâncias de caixas/cilindros.
import { box, cyl, cone, pyr, sph, rng, pick, softTexture, blob } from './shapes.js';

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
  return { node, lit, dark, r: rng(seed), anims: [], smokes: [] };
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
    if (level >= 4) {
      const tall = level === 5, H = tall ? 3.9 : 2.5, col = tall ? '#9fc4d8' : pick(['#d9c9ad', '#cdd3d8', '#e2c8b4'], r);
      box(node, '#8f9296', 0.9, 0.06, 0.9, 0, 0.0, 0);
      box(node, col, tall ? 0.62 : 0.78, H, tall ? 0.56 : 0.66, 0, 0.05, 0, { emi: tall ? 0.1 : 0 });
      box(node, '#7d838c', tall ? 0.66 : 0.82, 0.07, tall ? 0.6 : 0.7, 0, 0.05 + H, 0);
      if (tall) {
        box(node, '#aab8c2', 0.4, 0.5, 0.36, 0, 0.12 + H, 0);
        cyl(node, '#777', 0.025, 0.55, 0.025, 0, 0.62 + H, 0);
        sph(node, '#ff4040', 0.07, 0.07, 0.07, 0, 1.18 + H, 0, { emi: 1 });
      } else {
        box(node, '#8c8f96', 0.24, 0.14, 0.24, 0.18, 0.12 + H, 0.1);
        box(node, '#5e8f5a', 0.3, 0.05, 0.22, -0.2, 0.12 + H, -0.1);
      }
      const rows = []; for (let y = 0.22; y < H - 0.05; y += 0.22) rows.push(y);
      windows(f, tall ? 0.62 : 0.78, tall ? 0.56 : 0.66, rows);
      box(node, '#3b4a5a', 0.22, 0.2, 0.02, 0, 0.05, (tall ? 0.56 : 0.66) / 2 + 0.01);
      return H + (tall ? 1.2 : 0.3);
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
    if (level >= 4) {
      const tall = level === 5, H = tall ? 4.4 : 2.9;
      box(node, '#7b8793', 0.92, 0.06, 0.92, 0, 0, 0);
      box(node, tall ? '#4d86b4' : '#6fa8d4', 0.8, H, 0.7, 0, 0.05, 0, { emi: 0.2 });
      box(node, '#dfe9f0', 0.84, 0.06, 0.74, 0, 0.05 + H, 0);
      if (tall) { box(node, '#c9d6de', 0.5, 0.4, 0.4, 0, 0.11 + H, 0); cyl(node, '#888', 0.03, 0.7, 0.03, 0.1, 0.5 + H, 0); sph(node, '#ff4040', 0.08, 0.08, 0.08, 0.1, 1.2 + H, 0, { emi: 1 }); }
      else box(node, awn, 0.7, 0.2, 0.06, 0, 0.12 + H, 0.3, { emi: 0.6 });
      box(node, awn, 0.78, 0.16, 0.06, 0, 0.3, 0.37, { emi: 0.5 });
      const rows = []; for (let y = 0.5; y < H - 0.05; y += 0.24) rows.push(y);
      windows(f, 0.8, 0.7, rows); awning(0.4, 0.2);
      return H + (tall ? 1.3 : 0.4);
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
    for (const x of [-0.22, 0.22]) f.smokes.push({ x, y: 0.88, z: -0.22, w: 0.04, rate: 6, size: 1 });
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

  well(f) {
    const { node } = f;
    box(node, '#c8b88f', 0.94, 0.03, 0.94, 0, 0, 0);
    cyl(node, '#9c9a94', 0.52, 0.22, 0.52, 0, 0.03, 0);
    cyl(node, '#3da5e0', 0.4, 0.02, 0.4, 0, 0.23, 0, { emi: 0.4 });
    for (const x of [-0.22, 0.22]) box(node, '#7a4a2b', 0.05, 0.42, 0.05, x, 0.03, 0);
    pyr(node, '#a8452f', 0.62, 0.16, 0.42, 0, 0.45, 0);
    box(node, '#59616d', 0.2, 0.24, 0.2, 0.3, 0.03, 0.28);
    cyl(node, '#59616d', 0.06, 0.3, 0.06, 0.2, 0.2, 0.28, { rz: Math.PI / 2 });
    box(node, '#59616d', 0.2, 0.03, 0.2, 0.3, 0.27, 0.28);
    return 0.7;
  },

  cityhall(f) {
    const { node } = f;
    box(node, '#cfc8b4', 0.96, 0.03, 0.96, 0, 0, 0);
    box(node, '#ece4d0', 0.78, 0.3, 0.5, 0, 0.03, 0.1);
    for (let i = -2; i <= 2; i++) cyl(node, '#fffaf0', 0.06, 0.26, 0.06, i * 0.15, 0.03, 0.38);
    pyr(node, '#b8603f', 0.86, 0.14, 0.62, 0, 0.33, 0.14);
    box(node, '#ece4d0', 0.22, 0.2, 0.22, 0, 0.47, 0.1); pyr(node, '#4a6fa5', 0.26, 0.12, 0.26, 0, 0.67, 0.1);
    cyl(node, '#8a8d94', 0.02, 0.3, 0.02, 0.36, 0.03, -0.32); box(node, '#e8553d', 0.14, 0.08, 0.01, 0.43, 0.25, -0.32);
    return 0.8;
  },

  nuclear(f) {
    const { node } = f;
    box(node, '#b8b8b0', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#9aa0a8', 0.84, 0.3, 0.4, 0, 0.03, 0.28);
    for (const x of [-0.2, 0.2]) {           // torres de resfriamento
      cyl(node, '#d8d6d0', 0.34, 0.62, 0.34, x, 0.03, -0.2);
      cyl(node, '#c8c6c0', 0.26, 0.16, 0.26, x, 0.65, -0.2);
      f.smokes.push({ x, y: 0.85, z: -0.2, w: 0.05, rate: 5, size: 1.1 });
    }
    sph(node, '#e8e8e4', 0.3, 0.22, 0.3, 0, 0.33, 0.28); box(node, '#ffd23f', 0.12, 0.12, 0.02, 0, 0.12, 0.49, { emi: 0.6 });
    return 0.9;
  },

  tower(f) {
    const { node } = f;
    box(node, '#c8c8c0', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#9aa6b0', 0.5, 0.18, 0.5, 0, 0.03, 0.2); cyl(node, '#3da5e0', 0.38, 0.02, 0.38, 0, 0.21, 0.2, { emi: 0.4 });
    for (const x of [-0.14, 0.14]) for (const z of [-0.34, -0.06]) cyl(node, '#8a929c', 0.04, 0.6, 0.04, x, 0.03, z);
    cyl(node, '#d9dfe5', 0.42, 0.26, 0.42, 0, 0.63, -0.2); cone(node, '#7d8794', 0.44, 0.14, 0.44, 0, 0.89, -0.2);
    return 1.0;
  },

  diesel(f) {
    const { node } = f;
    box(node, '#b8b8b0', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#3d6f4a', 0.6, 0.3, 0.4, 0, 0.03, 0.1); box(node, '#2e3a2f', 0.6, 0.05, 0.42, 0, 0.33, 0.1);
    cyl(node, '#d9822b', 0.3, 0.3, 0.3, 0.2, 0.03, -0.3, { rz: Math.PI / 2 });
    cyl(node, '#444', 0.06, 0.5, 0.06, -0.22, 0.33, 0.1);
    f.smokes.push({ x: -0.22, y: 0.85, z: 0.1, w: 0.02, rate: 5, size: 0.7 });
    return 0.6;
  },

  gas(f) {
    const { node } = f;
    box(node, '#b8b8b0', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#9ab0c4', 0.84, 0.3, 0.36, 0, 0.03, 0.3);
    cyl(node, '#e8e6df', 0.34, 0.46, 0.34, -0.22, 0.03, -0.18); cyl(node, '#e8e6df', 0.34, 0.46, 0.34, 0.22, 0.03, -0.18);
    cyl(node, '#c44', 0.1, 0.7, 0.1, 0, 0.03, -0.18);
    f.smokes.push({ x: 0, y: 0.76, z: -0.18, w: 0.02, rate: 3, size: 0.7 });
    return 0.8;
  },

  hydro(f) {
    const { node } = f;
    box(node, '#a8a8a0', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#b8b8b0', 0.9, 0.5, 0.24, 0, 0.03, -0.3);                 // barragem
    box(node, '#3da5e0', 0.9, 0.3, 0.36, 0, 0.03, -0.62 + 0.62, { emi: 0.3, alpha: 0.9 });
    box(node, '#8a8d94', 0.5, 0.26, 0.3, 0, 0.03, 0.22); pyr(node, '#6d7078', 0.56, 0.12, 0.34, 0, 0.29, 0.22);
    for (const x of [-0.3, 0, 0.3]) box(node, '#2f6fb5', 0.1, 0.2, 0.02, x, 0.1, -0.17, { emi: 0.4 });
    return 0.55;
  },

  intake(f) {
    const { node } = f;
    box(node, '#c8c8c0', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#9aa6b0', 0.4, 0.28, 0.4, 0, 0.03, 0.2); cyl(node, '#3da5e0', 0.5, 0.05, 0.5, 0, 0.03, -0.25, { emi: 0.4 });
    cyl(node, '#59616d', 0.08, 0.5, 0.08, 0.28, 0.03, -0.1, { rz: Math.PI / 2 });
    return 0.35;
  },

  desal(f) {
    const { node } = f;
    box(node, '#c8c8c0', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#e6eef4', 0.8, 0.3, 0.4, 0, 0.03, 0.25);
    for (const x of [-0.25, 0, 0.25]) cyl(node, '#3da5e0', 0.2, 0.45, 0.2, x, 0.03, -0.22, { emi: 0.25 });
    box(node, '#59616d', 0.8, 0.04, 0.06, 0, 0.5, -0.22);
    return 0.55;
  },

  outfall(f) {
    const { node } = f;
    box(node, '#b8a88c', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#9aa0a8', 0.5, 0.2, 0.3, 0.05, 0.03, 0); cyl(node, '#6f757d', 0.22, 0.34, 0.22, -0.3, 0.1, 0, { rz: Math.PI / 2 });
    box(node, '#8a5a2b', 0.22, 0.02, 0.3, -0.5, 0.01, 0, { alpha: 0.7 });
    cyl(node, '#7a5a30', 0.14, 0.3, 0.14, 0.25, 0.23, -0.25);
    return 0.4;
  },
  stp(f) {
    const { node } = f;
    box(node, '#b8a88c', 0.94, 0.03, 0.94, 0, 0, 0);
    for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22]]) { cyl(node, '#7d8a74', 0.38, 0.1, 0.38, x, 0.03, z); cyl(node, '#6a8b4f', 0.32, 0.02, 0.32, x, 0.13, z); }
    box(node, '#8a8d94', 0.7, 0.22, 0.28, 0, 0.03, 0.28); cyl(node, '#8a5a2b', 0.12, 0.3, 0.12, -0.3, 0.25, 0.28);
    return 0.5;
  },

  stadium(f) {
    const { node } = f;
    box(node, '#b8c4b0', 0.98, 0.03, 0.98, 0, 0, 0);
    box(node, '#4aa04a', 0.5, 0.02, 0.34, 0, 0.03, 0); box(node, '#ffffff', 0.5, 0.025, 0.01, 0, 0.03, 0); box(node, '#ffffff', 0.01, 0.025, 0.34, 0, 0.03, 0);
    box(node, '#d9d6cc', 0.94, 0.26, 0.14, 0, 0.03, 0.42); box(node, '#d9d6cc', 0.94, 0.26, 0.14, 0, 0.03, -0.42);
    box(node, '#d9d6cc', 0.14, 0.26, 0.7, 0.4, 0.03, 0); box(node, '#d9d6cc', 0.14, 0.26, 0.7, -0.4, 0.03, 0);
    box(node, '#c9402f', 0.94, 0.05, 0.16, 0, 0.29, 0.42); box(node, '#c9402f', 0.94, 0.05, 0.16, 0, 0.29, -0.42);
    for (const [x, z] of [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]]) { cyl(node, '#8a8d94', 0.03, 0.5, 0.03, x, 0.03, z); box(node, '#fff6c0', 0.08, 0.06, 0.08, x, 0.5, z, { emi: 0.9 }); }
    return 0.55;
  },

  airport(f) {
    const { node } = f;
    box(node, '#a8b0a0', 0.98, 0.03, 0.98, 0, 0, 0);
    box(node, '#4a4d55', 0.18, 0.02, 0.96, -0.28, 0.03, 0); box(node, '#f2f2f2', 0.02, 0.025, 0.8, -0.28, 0.03, 0);
    box(node, '#cfd8e0', 0.36, 0.2, 0.5, 0.2, 0.03, 0.1); box(node, '#6fb6e0', 0.38, 0.06, 0.52, 0.2, 0.14, 0.1, { emi: 0.4 });
    cyl(node, '#d9d9d9', 0.08, 0.5, 0.08, 0.38, 0.03, -0.36); box(node, '#6fb6e0', 0.18, 0.1, 0.18, 0.38, 0.53, -0.36, { emi: 0.5 });
    const plane = new B.TransformNode('plane'); plane.parent = node; plane.position.set(-0.28, 0.06, 0);
    box(plane, '#f4f4f4', 0.05, 0.04, 0.22, 0, 0, 0); box(plane, '#f4f4f4', 0.26, 0.015, 0.06, 0, 0.01, 0.02); box(plane, '#2f6fb5', 0.05, 0.08, 0.02, 0, 0.02, -0.1);
    let t = 0; f.anims.push(dt => { t += dt * 0.5; plane.position.z = ((t % 2) - 1) * 0.4; });
    return 0.6;
  },

  factory(f, level) {
    const { node } = f;
    box(node, '#b0a38a', 0.94, 0.03, 0.94, 0, 0, 0);
    const chim = (x, z, h = 0.6) => {
      cyl(node, '#8a4a3a', 0.13, h, 0.13, x, 0.03, z);
      cyl(node, '#2a2a2a', 0.14, 0.05, 0.14, x, 0.03 + h, z);
      f.smokes.push({ x, y: 0.05 + h, z, w: 0.05, rate: 4 + level * 2, size: 0.6 });
    };
    if (level === 1) {
      box(node, '#9a9ea6', 0.8, 0.34, 0.62, 0, 0.03, 0.04);
      for (let i = 0; i < 3; i++) box(node, '#7c8088', 0.8, 0.05, 0.22, 0, 0.4, -0.16 + i * 0.2, { rx: 0.5 });
      box(node, '#4a4e56', 0.26, 0.2, 0.02, 0, 0.03, 0.355);
      chim(0.3, -0.26);
      return 0.75;
    }
    if (level === 2) {
      box(node, '#8f949c', 0.86, 0.5, 0.64, 0, 0.03, 0.08);
      box(node, '#6c7078', 0.9, 0.05, 0.68, 0, 0.53, 0.08);
      cyl(node, '#d2d5da', 0.28, 0.52, 0.28, -0.3, 0.03, -0.3);
      cyl(node, '#b8bcc2', 0.3, 0.04, 0.3, -0.3, 0.55, -0.3);
      chim(0.2, -0.3, 0.8); chim(0.36, -0.3, 0.7);
      box(node, '#4a4e56', 0.3, 0.22, 0.02, 0, 0.03, 0.405);
      windows(f, 0.86, 0.64, [0.34]);
      return 0.95;
    }
    box(node, '#858a93', 0.88, 0.7, 0.66, 0.0, 0.03, 0.1);
    box(node, '#63676f', 0.92, 0.05, 0.7, 0, 0.73, 0.1);
    for (const x of [-0.3, -0.05]) {
      cyl(node, '#dfe2e6', 0.3, 0.62, 0.3, x, 0.03, -0.32);
      cyl(node, '#c2c6cc', 0.32, 0.04, 0.32, x, 0.65, -0.32);
    }
    box(node, '#c2893a', 0.5, 0.05, 0.06, 0.1, 0.4, -0.32);
    chim(0.2, -0.32, 1.0); chim(0.34, -0.32, 0.88); chim(0.34, -0.1, 0.76);
    box(node, '#4a4e56', 0.34, 0.26, 0.02, 0, 0.03, 0.44);
    windows(f, 0.88, 0.66, [0.3, 0.52]);
    return 1.3;
  },

  fire(f) {
    const { node } = f;
    box(node, '#cbb89a', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#cf4332', 0.84, 0.5, 0.58, 0, 0.03, 0.12);
    box(node, '#a8321f', 0.88, 0.04, 0.62, 0, 0.53, 0.12);
    for (const x of [-0.26, 0, 0.26]) box(node, '#f0f0ec', 0.2, 0.3, 0.02, x, 0.03, 0.412);
    box(node, '#cf4332', 0.24, 0.8, 0.24, -0.3, 0.03, -0.3);
    pyr(node, '#7a2217', 0.3, 0.2, 0.3, -0.3, 0.83, -0.3);
    const a = sph(node, '#ff3030', 0.09, 0.09, 0.09, -0.3, 1.03, -0.3, { emi: 1 });
    let t = 0; f.anims.push(dt => { t += dt; a.setEnabled(Math.sin(t * 7) > 0); });
    box(node, '#f4d03f', 0.4, 0.07, 0.02, 0, 0.42, 0.412, { emi: 0.4 });
    windows(f, 0.84, 0.58, [0.26]);
    return 1.0;
  },

  radio(f) {
    const { node } = f;
    box(node, '#c4b79a', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#e6e1d4', 0.62, 0.3, 0.5, 0.1, 0.03, 0.2);
    box(node, '#7d8794', 0.66, 0.04, 0.54, 0.1, 0.33, 0.2);
    cyl(node, '#d8d8d8', 0.2, 0.06, 0.2, 0.28, 0.37, 0.2);
    cone(node, '#e9e9e9', 0.2, 0.08, 0.2, 0.28, 0.43, 0.2);
    // torre treliçada
    for (const [x, z] of [[-0.3, -0.3], [-0.24, -0.3], [-0.3, -0.24], [-0.24, -0.24]]) cyl(node, '#c9402f', 0.03, 1.5, 0.03, x, 0.03, z);
    for (let y = 0.2; y < 1.4; y += 0.28) box(node, '#e9e9e9', 0.12, 0.025, 0.12, -0.27, y, -0.27);
    cyl(node, '#d8d8d8', 0.02, 0.35, 0.02, -0.27, 1.5, -0.27);
    const bcn = sph(node, '#ff2a2a', 0.08, 0.08, 0.08, -0.27, 1.85, -0.27, { emi: 1 });
    let t = 0; f.anims.push(dt => { t += dt; bcn.setEnabled(Math.sin(t * 3) > -0.3); });
    windows(f, 0.62, 0.5, [0.16]);
    return 1.9;
  },

  dump(f) {
    const { node } = f;
    box(node, '#9a8a62', 0.94, 0.03, 0.94, 0, 0, 0);
    const mound = new B.TransformNode('mound'); mound.parent = node; mound.position.set(0, 0.03, -0.04);
    sph(mound, '#6f6045', 0.8, 0.5, 0.7, 0, 0, 0);
    const cols = ['#d9534f', '#e8c43d', '#4a90d9', '#e6e6e6', '#4aa86b', '#8a6a46'];
    for (let i = 0; i < 14; i++) {
      const a = f.r() * 6.28, d = f.r() * 0.3;
      box(mound, cols[i % cols.length], 0.09, 0.06, 0.09, Math.cos(a) * d, 0.12 + f.r() * 0.14, Math.sin(a) * d * 0.8, { ry: a });
    }
    f.fill = mound;
    box(node, '#59616d', 0.26, 0.2, 0.2, 0.3, 0.03, 0.34);
    for (let x = -0.45; x <= 0.45; x += 0.15) box(node, '#6b6f77', 0.02, 0.16, 0.02, x, 0.03, 0.46);
    box(node, '#6b6f77', 0.92, 0.015, 0.015, 0, 0.14, 0.46);
    f.smokes.push({ x: 0, y: 0.3, z: -0.05, w: 0.25, rate: 1.5, size: 0.5 });
    return 0.7;
  },

  burner(f) {
    const { node } = f;
    box(node, '#b0a38a', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#5d626b', 0.8, 0.55, 0.56, 0, 0.03, 0.18);
    box(node, '#464a52', 0.84, 0.05, 0.6, 0, 0.58, 0.18);
    box(node, '#ff8a2a', 0.28, 0.16, 0.02, -0.15, 0.2, 0.465, { emi: 1 });
    cyl(node, '#8a4a3a', 0.2, 1.15, 0.2, 0.28, 0.03, -0.28);
    cyl(node, '#e8e8e8', 0.205, 0.1, 0.205, 0.28, 0.65, -0.28);
    cyl(node, '#2a2a2a', 0.22, 0.05, 0.22, 0.28, 1.18, -0.28);
    box(node, '#c2893a', 0.5, 0.06, 0.06, 0, 0.5, -0.2);
    cyl(node, '#aeb4bb', 0.3, 0.45, 0.3, -0.3, 0.03, -0.28);
    f.smokes.push({ x: 0.28, y: 1.2, z: -0.28, w: 0.05, rate: 7, size: 1.1 });
    windows(f, 0.8, 0.56, [0.38]);
    return 1.3;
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
  bank(f) {
    const { node } = f;
    box(node, '#cfc9b8', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#e8e2d0', 0.74, 0.46, 0.6, 0, 0.03, 0);
    box(node, '#c9bf9c', 0.82, 0.05, 0.68, 0, 0.49, 0);
    box(node, '#b9ad86', 0.6, 0.1, 0.5, 0, 0.54, 0);
    for (const x of [-0.27, -0.09, 0.09, 0.27]) box(node, '#f4f0e4', 0.06, 0.4, 0.06, x, 0.05, 0.36);
    box(node, '#d9a92b', 0.3, 0.08, 0.02, 0, 0.42, 0.33, { emi: 0.4 });
    box(node, '#5a4a2a', 0.12, 0.2, 0.02, 0, 0.05, 0.32);
    windows(f, 0.74, 0.6, [0.2]);
    return 0.65;
  },
  sawmill(f) {
    const { node } = f;
    box(node, '#a98d62', 0.94, 0.04, 0.94, 0, 0, 0);
    box(node, '#8a5a34', 0.5, 0.26, 0.4, -0.2, 0.04, -0.12); box(node, '#6e4526', 0.56, 0.06, 0.46, -0.2, 0.3, -0.12);
    for (let i = 0; i < 4; i++) cyl(node, '#b07a45', 0.12, 0.34, 0.12, 0.12 + (i % 2) * 0.13, 0.04 + Math.floor(i / 2) * 0.1, 0.3, { rz: Math.PI / 2 });
    cyl(node, '#c9ccd2', 0.22, 0.02, 0.22, 0.28, 0.2, -0.3, { rx: Math.PI / 2 });
    box(node, '#6b6f78', 0.08, 0.3, 0.08, 0.28, 0.04, -0.34);
    return 0.4;
  },
  quarry(f) {
    const { node, r } = f;
    box(node, '#9a9a92', 0.94, 0.04, 0.94, 0, 0, 0);
    box(node, '#7d7d76', 0.7, 0.02, 0.6, -0.05, 0.04, 0.05);
    for (const [x, z] of [[0.3, -0.3], [0.1, -0.34], [-0.3, 0.3]]) sph(node, '#b4b6ba', 0.26, 0.2, 0.24, x, 0.04, z);
    box(node, '#d9a53b', 0.06, 0.5, 0.06, -0.34, 0.04, -0.3); box(node, '#d9a53b', 0.5, 0.05, 0.06, -0.12, 0.5, -0.3);
    box(node, '#444', 0.14, 0.1, 0.1, 0.3, 0.04, 0.25);
    return 0.55;
  },
  mine(f) {
    const { node } = f;
    box(node, '#6f6a63', 0.94, 0.04, 0.94, 0, 0, 0);
    sph(node, '#55504a', 0.8, 0.55, 0.5, 0, 0.04, -0.2);
    box(node, '#1f1f24', 0.26, 0.28, 0.1, 0, 0.04, 0.04); box(node, '#8a5a34', 0.34, 0.05, 0.12, 0, 0.32, 0.04);
    box(node, '#8a5a34', 0.05, 0.3, 0.12, -0.16, 0.04, 0.04); box(node, '#8a5a34', 0.05, 0.3, 0.12, 0.16, 0.04, 0.04);
    box(node, '#c9a227', 0.2, 0.1, 0.14, 0.28, 0.04, 0.3); cone(node, '#4fd1c5', 0.1, 0.16, 0.1, 0.28, 0.14, 0.3, { emi: 0.6 });
    return 0.6;
  },
  fishport(f) {
    const { node } = f;
    box(node, '#a07a4c', 0.94, 0.05, 0.94, 0, 0, 0);
    box(node, '#e8e2d0', 0.4, 0.24, 0.34, -0.2, 0.05, -0.2); box(node, '#2f6fb5', 0.46, 0.06, 0.4, -0.2, 0.29, -0.2);
    for (const [x, z] of [[0.2, -0.2], [0.32, -0.12], [0.26, -0.3]]) box(node, '#c98f4d', 0.12, 0.09, 0.12, x, 0.05, z);
    box(node, '#f3f3f0', 0.42, 0.12, 0.16, 0.1, -0.05, 0.36); box(node, '#d9534f', 0.4, 0.04, 0.14, 0.1, 0.05, 0.36);
    return 0.4;
  },
  farm(f) {
    const { node } = f;
    box(node, '#8bb04c', 0.94, 0.03, 0.94, 0, 0, 0);
    for (let i = 0; i < 4; i++) box(node, i % 2 ? '#6f9a3b' : '#a3c260', 0.7, 0.02, 0.12, -0.06, 0.03, -0.35 + i * 0.16);
    box(node, '#b3483a', 0.3, 0.2, 0.26, 0.28, 0.03, 0.3); pyr(node, '#8c3a2d', 0.38, 0.14, 0.34, 0.28, 0.23, 0.3);
    cyl(node, '#d8d4c8', 0.14, 0.34, 0.14, 0.08, 0.03, 0.34); cone(node, '#a8a8a0', 0.16, 0.08, 0.16, 0.08, 0.37, 0.34);
    return 0.45;
  },
  greenhouse(f) {
    const { node } = f;
    box(node, '#9fb48a', 0.94, 0.03, 0.94, 0, 0, 0);
    box(node, '#4f9a45', 0.7, 0.1, 0.5, 0, 0.03, 0);
    box(node, '#d9efe6', 0.78, 0.3, 0.58, 0, 0.03, 0, { alpha: 0.45 }); pyr(node, '#e6f4ee', 0.82, 0.14, 0.62, 0, 0.33, 0, { alpha: 0.5 });
    return 0.5;
  },
  busstop(f) {
    const { node } = f;
    box(node, '#9aa0a8', 0.5, 0.03, 0.26, 0, 0, 0);
    for (const x of [-0.22, 0.22]) box(node, '#4a5d73', 0.04, 0.34, 0.04, x, 0.03, 0);
    box(node, '#3d8fd9', 0.52, 0.04, 0.3, 0, 0.37, 0);
    box(node, '#d9efe6', 0.4, 0.2, 0.02, 0, 0.13, -0.1, { alpha: 0.5 });
    box(node, '#d9534f', 0.04, 0.3, 0.04, 0.38, 0.03, 0.2); box(node, '#f2c14e', 0.12, 0.1, 0.03, 0.38, 0.33, 0.2);
    return 0.4;
  },
  plaza(f) {
    const { node, r } = f;
    box(node, '#d9d2bf', 0.94, 0.04, 0.94, 0, 0, 0);
    cyl(node, '#9fb4c4', 0.42, 0.08, 0.42, 0, 0.04, 0); cyl(node, '#5fa8d3', 0.34, 0.09, 0.34, 0, 0.04, 0); cyl(node, '#dfe9ee', 0.08, 0.26, 0.08, 0, 0.04, 0);
    for (const [x, z] of [[-0.34, -0.34], [0.34, 0.34]]) { cyl(node, '#7a5232', 0.05, 0.14, 0.05, x, 0.04, z); cone(node, '#3f8a3f', 0.28, 0.3, 0.28, x, 0.14, z); }
    box(node, '#8a5a34', 0.2, 0.04, 0.07, 0.3, 0.1, -0.3);
    return 0.35;
  },
  fair(f) {
    const { node } = f;
    box(node, '#d9ceb0', 0.94, 0.03, 0.94, 0, 0, 0);
    [['#d9534f', -0.28], ['#3d8fd9', 0.02], ['#f2c14e', 0.3]].forEach(([col, x]) => {
      box(node, '#8a5a34', 0.22, 0.12, 0.2, x, 0.03, -0.1); box(node, col, 0.28, 0.04, 0.28, x, 0.3, -0.1);
      box(node, '#7a5232', 0.03, 0.27, 0.03, x - 0.12, 0.03, 0.02); box(node, '#7a5232', 0.03, 0.27, 0.03, x + 0.12, 0.03, 0.02);
      sph(node, '#e8553d', 0.07, 0.06, 0.07, x - 0.04, 0.15, -0.1); sph(node, '#f2c14e', 0.07, 0.06, 0.07, x + 0.05, 0.15, -0.1);
    });
    return 0.36;
  },
  kiosk(f) {
    const { node } = f;
    box(node, '#f4e9c8', 0.94, 0.02, 0.94, 0, 0, 0);
    box(node, '#f3f3f0', 0.34, 0.24, 0.3, 0, 0.02, 0); pyr(node, '#e8553d', 0.46, 0.14, 0.42, 0, 0.26, 0);
    box(node, '#3d8fd9', 0.3, 0.04, 0.06, 0, 0.12, 0.17);
    cyl(node, '#f4f1e6', 0.03, 0.4, 0.03, 0.34, 0.02, 0.28); cone(node, '#f2c14e', 0.46, 0.12, 0.46, 0.34, 0.4, 0.28);
    return 0.4;
  },
  lookout(f) {
    const { node } = f;
    box(node, '#8b7355', 0.7, 0.05, 0.7, 0, 0, 0);
    for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) { box(node, '#6e5a42', 0.05, 0.34, 0.05, x, 0.05, z); }
    for (const s of [-0.33, 0.33]) { box(node, '#6e5a42', 0.7, 0.03, 0.03, 0, 0.3, s); box(node, '#6e5a42', 0.03, 0.03, 0.7, s, 0.3, 0); }
    cyl(node, '#444a55', 0.05, 0.2, 0.05, 0, 0.05, 0); cyl(node, '#c9ccd2', 0.07, 0.24, 0.07, 0, 0.24, 0, { rx: 1.0 });
    return 0.45;
  },

};

// Cria a "visão" 3D de um prédio. Retorna controle com tick/setPowered/dispose.
export function createView(kind, level, seed, tx, tz, animate = true, fp = [1, 1], y0 = 0, facing = -1) {
  const [fw, fd] = fp, fs = Math.min(fw, fd), cx0 = tx + fw / 2, cz0 = tz + fd / 2;
  const f = frame(kind, seed);
  const height = BUILD[kind](f, level);
  if (level > 1 && ['fire', 'police', 'clinic', 'school', 'radio', 'stp', 'cityhall'].includes(kind)) {     // serviço modernizado: anexo e antena
    box(f.node, '#d9dde3', 0.3, 0.12 * level, 0.3, 0.32, 0.03, -0.32); box(f.node, '#6fb6e0', 0.32, 0.04, 0.32, 0.32, 0.03 + 0.12 * level, -0.32, { emi: 0.3 });
    if (level > 2) { cyl(f.node, '#8a8d94', 0.03, 0.5, 0.03, -0.34, 0.03, -0.34); box(f.node, '#ff5a4a', 0.06, 0.05, 0.06, -0.34, 0.53, -0.34, { emi: 0.9 }); }
  }
  const rot = facing >= 0 ? facing : (kind === 'house' || kind === 'shop') ? Math.floor(f.r() * 4) : 0;
  const inner = f.node;
  const node = new B.TransformNode('b' + kind);
  inner.parent = node; inner.rotation.y = rot * Math.PI / 2;
  node.position.set(cx0, y0, cz0); node.scaling.set(fw, fs, fd);
  let age = animate ? 0 : 1, lights, haze = null;
  if (height >= 0.2) blob(node, '#000000', 0.34, 1.15 + height * 0.25, 1.0 + height * 0.15, 0.12 + height * 0.2, 0.012, -0.08 - height * 0.12);   // sombra suave, para o lado oposto ao sol
  if (animate) node.scaling.y = 0.01 * fs;
  const smokes = f.smokes.map(sp => {
    const ps = new B.ParticleSystem('smoke', 50, node.getScene());
    ps.particleTexture = softTexture(); ps.emitter = new B.Vector3(cx0 + sp.x * fw, y0 + sp.y * fs, cz0 + sp.z * fd);
    ps.minEmitBox = new B.Vector3(-sp.w * fw, 0, 0); ps.maxEmitBox = new B.Vector3(sp.w * fw, 0, 0);
    ps.direction1 = new B.Vector3(0.15, 1, 0.05); ps.direction2 = new B.Vector3(0.35, 1, -0.05);
    ps.minEmitPower = 0.25; ps.maxEmitPower = 0.5; ps.emitRate = sp.rate;
    ps.minLifeTime = 2.5; ps.maxLifeTime = 4; ps.minSize = 0.2 * sp.size * fs; ps.maxSize = 0.55 * sp.size * fs;
    ps.color1 = new B.Color4(0.25, 0.25, 0.25, 0.7); ps.color2 = new B.Color4(0.4, 0.38, 0.35, 0.55);
    ps.colorDead = new B.Color4(0.5, 0.5, 0.5, 0);
    ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
    ps.start(); return ps;
  });
  let flame = null, fumes = null;
  const makeFire = () => {
    const sc = node.getScene(), pos = new B.Vector3(cx0, y0 + height * 0.55 * fs, cz0);
    flame = new B.ParticleSystem('flame', 90, sc);
    flame.particleTexture = softTexture(); flame.emitter = pos;
    flame.minEmitBox = new B.Vector3(-0.3, 0, -0.3); flame.maxEmitBox = new B.Vector3(0.3, 0.1, 0.3);
    flame.direction1 = new B.Vector3(-0.2, 1, -0.2); flame.direction2 = new B.Vector3(0.2, 1.4, 0.2);
    flame.minEmitPower = 0.5; flame.maxEmitPower = 1.1; flame.emitRate = 70; flame.minLifeTime = 0.4; flame.maxLifeTime = 0.9;
    flame.minSize = 0.2; flame.maxSize = 0.5;
    flame.color1 = new B.Color4(1, 0.7, 0.15, 1); flame.color2 = new B.Color4(1, 0.35, 0.05, 1); flame.colorDead = new B.Color4(0.4, 0, 0, 0);
    flame.blendMode = B.ParticleSystem.BLENDMODE_ONEONE;
    fumes = new B.ParticleSystem('fumes', 50, sc);
    fumes.particleTexture = softTexture(); fumes.emitter = pos.add(new B.Vector3(0, 0.3, 0));
    fumes.minEmitBox = new B.Vector3(-0.2, 0, -0.2); fumes.maxEmitBox = new B.Vector3(0.2, 0, 0.2);
    fumes.direction1 = new B.Vector3(0.2, 1, 0.1); fumes.direction2 = new B.Vector3(0.5, 1.2, -0.1);
    fumes.minEmitPower = 0.4; fumes.maxEmitPower = 0.8; fumes.emitRate = 18; fumes.minLifeTime = 1.5; fumes.maxLifeTime = 2.8;
    fumes.minSize = 0.3; fumes.maxSize = 0.8;
    fumes.color1 = new B.Color4(0.1, 0.1, 0.1, 0.85); fumes.color2 = new B.Color4(0.2, 0.2, 0.2, 0.7); fumes.colorDead = new B.Color4(0.3, 0.3, 0.3, 0);
    fumes.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
  };
  return {
    node, height: height * fs, y0,
    tick(adt, dt = adt) {   // dt: tempo real (pop-in); adt: relógio do jogo (animações)
      if (age < 1) { age = Math.min(1, age + dt * 2.5); const k = age; node.scaling.y = fs * Math.max(0.01, 1 - Math.pow(1 - k, 3) * Math.cos(k * 9) * (1 - k * 0.2)); }
      for (const a of f.anims) a(adt);
    },
    // luzes das janelas: acesas só à noite e com o prédio funcionando
    setLights(on) { if (lights === on) return; lights = on; f.lit.setEnabled(on); f.dark.setEnabled(!on); },
    // fumaça só quando a fábrica/usina está funcionando
    setActive(on) { for (const p of smokes) { if (on && !p.isStarted()) p.start(); else if (!on && p.isStarted()) p.stop(); } },
    setFire(on) {
      if (on) { if (!flame) makeFire(); flame.start(); fumes.start(); }
      else if (flame) { flame.stop(); fumes.stop(); }
    },
    // bruma de poluição sobre o telhado (a fumaça aparece nos prédios, não só no céu)
    setHaze(on) { if (on && !haze) haze = blob(node, '#7a6a55', 0.5, 1.9, 1.9, 0, height * 0.95, 0); if (haze) haze.setEnabled(!!on); },
    setFill(k) { if (f.fill) f.fill.scaling.set(1, 0.35 + 0.9 * Math.min(1, k), 1); },
    dispose() { smokes.forEach(p => p.dispose()); flame?.dispose(); fumes?.dispose(); node.dispose(); },
  };
}
