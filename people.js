// Pedestres minúsculos andando pelas calçadas (só enfeite): mais gente quanto maior a cidade; somem de madrugada.
import { DIRS } from './config.js';
import { box, sph } from './shapes.js';

const B = BABYLON;
const SHIRT = ['#d9534f', '#3d8fd9', '#f2c14e', '#4aa86b', '#b06fd1', '#f0f0e8', '#e8803d'];

export function createPeople(world) {
  const list = [];
  const roadAt = (x, z) => world.tiles[x]?.[z]?.road;
  const randomRoad = () => {
    const all = [];
    for (const col of world.tiles) for (const t of col) if (t.road && !t.river) all.push(t);
    return all.length ? all[Math.floor(Math.random() * all.length)] : null;
  };
  const nextOf = p => {
    const opts = DIRS.map(([dx, dz]) => [p.x + dx, p.z + dz]).filter(([x, z]) => roadAt(x, z) && !world.tiles[x][z].river);
    const fwd = opts.filter(([x, z]) => !(x === p.px && z === p.pz));
    const pool = fwd.length ? fwd : opts;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  };
  function spawn() {
    const t = randomRoad(); if (!t) return;
    const node = new B.TransformNode('person');
    box(node, SHIRT[Math.floor(Math.random() * SHIRT.length)], 0.05, 0.09, 0.035, 0, 0.03, 0);
    sph(node, '#f1c9a5', 0.045, 0.045, 0.045, 0, 0.12, 0);
    const p = { node, x: t.x, z: t.z, px: -1, pz: -1, nx: t.x, nz: t.z, k: 1, sp: 0.35 + Math.random() * 0.3, side: Math.random() < 0.5 ? -1 : 1, dx: 0, dz: 0, ph: Math.random() * 6 };
    node.position.set(t.x + 0.5, 0, t.z + 0.5); list.push(p);
  }
  return {
    update(dt, want, hour, time) {
      if (hour >= 23 || hour < 5) want = 0;
      while (list.length < want) spawn();
      while (list.length > want) list.pop().node.dispose();
      for (const p of list) {
        if (p.k >= 1) {
          p.px = p.x; p.pz = p.z; p.x = p.nx; p.z = p.nz;
          if (!roadAt(p.x, p.z)) { const t = randomRoad(); if (!t) continue; p.x = t.x; p.z = t.z; p.px = -1; p.pz = -1; }
          const n = nextOf(p); if (!n) { p.k = 1; continue; }
          p.nx = n[0]; p.nz = n[1]; p.k = 0; p.dx = p.nx - p.x; p.dz = p.nz - p.z;
          p.node.rotation.y = Math.atan2(p.dx, p.dz);
        }
        p.k = Math.min(1, p.k + dt * p.sp);
        const lx = -p.dz * 0.4 * p.side, lz = p.dx * 0.4 * p.side, bob = Math.abs(Math.sin(time * 8 + p.ph)) * 0.012;
        p.node.position.set(p.x + 0.5 + (p.nx - p.x) * p.k + lx, 0.03 + bob + world.yOf(p.x, p.z) * (1 - p.k) + world.yOf(p.nx, p.nz) * p.k, p.z + 0.5 + (p.nz - p.z) * p.k + lz);
      }
    },
  };
}
