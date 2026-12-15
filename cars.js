// Carrinhos que circulam pelas estradas (só enfeite, mas dá vida à cidade).
import { DIRS } from './config.js';
import { box } from './shapes.js';

const B = BABYLON;
const COLORS = ['#d9534f', '#3d8fd9', '#f0f0e8', '#e8a33d', '#4aa86b', '#555a66'];

export function createCars(world) {
  const cars = [];
  const roadAt = (x, z) => world.tiles[x]?.[z]?.road;
  const randomRoad = () => {
    const list = [];
    for (const col of world.tiles) for (const t of col) if (t.road) list.push(t);
    return list.length ? list[Math.floor(Math.random() * list.length)] : null;
  };
  const nextOf = c => {
    const opts = DIRS.map(([dx, dz]) => [c.x + dx, c.z + dz]).filter(([x, z]) => roadAt(x, z));
    const fwd = opts.filter(([x, z]) => !(x === c.px && z === c.pz));
    const pool = fwd.length ? fwd : opts;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  };
  function spawn() {
    const t = randomRoad(); if (!t) return;
    const node = new B.TransformNode('car');
    const col = COLORS[Math.floor(Math.random() * COLORS.length)];
    box(node, col, 0.16, 0.07, 0.3, 0, 0.04, 0);
    box(node, '#dfeaf2', 0.13, 0.06, 0.15, 0, 0.1, -0.02);
    const c = { node, x: t.x, z: t.z, px: -1, pz: -1, nx: t.x, nz: t.z, k: 1 };
    node.position.set(t.x + 0.5, 0, t.z + 0.5); cars.push(c);
  }
  return {
    update(dt, want) {
      while (cars.length < want) spawn();
      while (cars.length > want) cars.pop().node.dispose();
      for (const c of cars) {
        if (c.k >= 1) {
          c.px = c.x; c.pz = c.z; c.x = c.nx; c.z = c.nz;
          if (!roadAt(c.x, c.z)) { const t = randomRoad(); if (!t) continue; c.x = t.x; c.z = t.z; c.px = -1; c.pz = -1; }
          const n = nextOf(c); if (!n) { c.k = 1; continue; }
          c.nx = n[0]; c.nz = n[1]; c.k = 0;
          const dx = c.nx - c.x, dz = c.nz - c.z;
          c.node.rotation.y = Math.atan2(dx, dz); c.dx = dx; c.dz = dz;
        }
        c.k = Math.min(1, c.k + dt * ({ avenue: 2.1, paved: 1.7 }[roadAt(c.x, c.z)] || 0.9));
        // faixa da direita
        const lx = -c.dz * 0.14, lz = c.dx * 0.14;
        c.node.position.set(c.x + 0.5 + (c.nx - c.x) * c.k + lx, 0.01 + world.yOf(c.x, c.z) * (1 - c.k) + world.yOf(c.nx, c.nz) * c.k, c.z + 0.5 + (c.nz - c.z) * c.k + lz);
      }
    },
  };
}
