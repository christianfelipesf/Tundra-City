// Veículos de serviço: saem do prédio, andam pelas ruas até o destino, trabalham e voltam.
import { box, sph } from './shapes.js';

const B = BABYLON;
const STYLE = {
  fire:   { body: '#d63a2a', cab: '#f1f1ee', len: 0.4, sirens: ['#ff2a2a', '#ffffff'] },
  police: { body: '#f2f2f2', cab: '#2b4f9c', len: 0.3, sirens: ['#ff2a2a', '#3a6bff'] },
  thief:  { walker: true },
  trash:  { body: '#3e9a4a', cab: '#dfe7df', len: 0.4, sirens: null },
};

export function createVehicles(world) {
  const list = [];
  const roadAt = (x, z) => world.tiles[x]?.[z]?.road;

  function spawn(o) {   // o: { kind, path, work, onArrive, onWorkDone, onReturn }
    const st = STYLE[o.kind], node = new B.TransformNode('veh');
    if (st.walker) {   // ladrão a pé: figura escura e curvada
      box(node, '#23232b', 0.05, 0.09, 0.035, 0, 0.03, 0); sph(node, '#c99e7e', 0.045, 0.045, 0.045, 0, 0.12, 0); box(node, '#111', 0.055, 0.025, 0.045, 0, 0.145, 0);
      const bag = box(node, '#8c6b2f', 0.05, 0.05, 0.03, 0.04, 0.03, -0.03);
      const v = { node, o, path: o.path, i: 0, k: 0, state: 'out', wait: 0, t: Math.random() * 6, sirens: null, walker: true };
      node.position.set(o.path[0][0] + 0.5, 0.02, o.path[0][1] + 0.5);
      list.push(v); return v;
    }
    box(node, st.body, 0.2, 0.1, st.len, 0, 0.03, 0);
    box(node, st.cab, 0.18, 0.09, 0.13, 0, 0.1, st.len / 2 - 0.1);
    for (const x of [-0.11, 0.11]) for (const z of [-st.len * 0.3, st.len * 0.3]) box(node, '#222', 0.04, 0.06, 0.08, x, 0, z);
    let sirens = null;
    if (st.sirens) sirens = st.sirens.map((c, i) => sph(node, c, 0.06, 0.05, 0.06, i ? 0.05 : -0.05, 0.19, st.len / 2 - 0.1, { emi: 1 }));
    if (o.kind === 'fire') box(node, '#c9c9c9', 0.06, 0.04, 0.3, 0, 0.13, -0.05);
    const v = { node, o, path: o.path, i: 0, k: 0, state: 'out', wait: 0, t: Math.random() * 6, sirens };
    node.position.set(o.path[0][0] + 0.5, 0.02, o.path[0][1] + 0.5);
    list.push(v); return v;
  }

  function update(dt) {
    for (let n = list.length - 1; n >= 0; n--) {
      const v = list[n]; v.t += dt;
      if (v.sirens) { const on = Math.sin(v.t * 14) > 0; v.sirens[0].setEnabled(on); v.sirens[1].setEnabled(!on); }
      if (v.state === 'work') {
        v.wait -= dt;
        if (v.wait <= 0) { v.o.onWorkDone?.(); v.state = 'back'; v.path = v.path.slice().reverse(); v.i = 0; v.k = 0; }
        continue;
      }
      const a = v.path[v.i], b = v.path[v.i + 1];
      if (!b) {
        if (v.state === 'out') { v.state = 'work'; v.wait = v.o.work ?? 2; v.o.onArrive?.(); }
        else { v.o.onReturn?.(); v.node.dispose(); list.splice(n, 1); }
        continue;
      }
      const sp = v.walker ? (v.state === 'back' ? 3.2 : 1.4) : (({ avenue: 4.2, paved: 3.4 }[roadAt(b[0], b[1])] || 2.0) * (v.o.kind === 'trash' ? 0.85 : 1.15));
      v.k += dt * sp;
      if (v.k >= 1) { v.i++; v.k = 0; continue; }
      const dx = b[0] - a[0], dz = b[1] - a[1], lane = v.walker ? 0.34 : 0.13;
      v.node.position.set(a[0] + 0.5 + dx * v.k - dz * lane, 0.02 + world.yOf(a[0], a[1]) * (1 - v.k) + world.yOf(b[0], b[1]) * v.k, a[1] + 0.5 + dz * v.k + dx * lane);
      v.node.rotation.y = Math.atan2(dx, dz);
    }
  }
  function kill(v) { const n = list.indexOf(v); if (n >= 0) { v.node.dispose(); list.splice(n, 1); } }
  return { spawn, kill, update, count: () => list.length };
}
