// Grade do mapa: terreno, estradas (com faixas), zonas e lotes.
import { SIZE, DIRS } from './config.js';
import { box, cyl } from './shapes.js';

const B = BABYLON;

// kind → [cor, topo (altura da face de cima), largura, espessura]
const KINDS = {
  sand:  ['#d6ae6a', 0, 1, 0.1],
  sand2: ['#d0a966', 0, 1, 0.1],
  zoneR: ['#a6bd6e', 0.012, 0.95, 0.1],
  zoneC: ['#74a6c0', 0.012, 0.95, 0.1],
  zoneI: ['#b59b78', 0.012, 0.95, 0.1],
  lot:   ['#c9b48c', 0.012, 0.95, 0.1],
  grass: ['#86b050', 0.012, 0.95, 0.1],
  dirt:  ['#a67c4a', 0.004, 1.0, 0.1],
  paved: ['#4d4f59', 0.035, 1.0, 0.14],
};

export function createWorld(scene) {
  const tiles = [];
  const inB = (x, z) => x >= 0 && z >= 0 && x < SIZE && z < SIZE;

  const setKind = (t, kind) => {
    if (t.kind === kind) return;
    t.g?.dispose();
    const [hex, top, w, h] = KINDS[kind];
    t.g = box(null, hex, w, h, w, t.x + 0.5, top - h, t.z + 0.5);
    t.kind = kind;
  };
  const baseKind = t => ((t.x + t.z) % 2 ? 'sand' : 'sand2');

  for (let x = 0; x < SIZE; x++) {
    tiles[x] = [];
    for (let z = 0; z < SIZE; z++) {
      const t = { x, z, road: null, zone: null, lot: null, b: null, g: null, kind: '', deco: [], pole: false, pipe: false, poleMesh: [], wires: [], pdeco: [] };
      tiles[x][z] = t; setKind(t, baseKind(t));
    }
  }

  // faixas centrais conectando às estradas vizinhas
  const decorate = t => {
    t.deco.forEach(d => d.dispose()); t.deco.length = 0;
    if (!t.road) return;
    const paved = t.road === 'paved';
    const col = paved ? '#e6dfb6' : '#8f6a3c', top = paved ? 0.035 : 0.004, th = 0.006;
    const cx = t.x + 0.5, cz = t.z + 0.5;
    let n = 0;
    DIRS.forEach(([dx, dz], i) => {
      if (!tiles[t.x + dx]?.[t.z + dz]?.road) return;
      n++;
      const horiz = i % 2 === 0, wd = paved ? 0.05 : 0.22;
      t.deco.push(box(null, col, horiz ? 0.5 : wd, th, horiz ? wd : 0.5, cx + dx * 0.25, top, cz + dz * 0.25));
    });
    if (!n) t.deco.push(box(null, col, 0.12, th, 0.12, cx, top, cz));
    else t.deco.push(box(null, col, paved ? 0.05 : 0.22, th, paved ? 0.05 : 0.22, cx, top, cz));
  };
  const refreshAround = t => {
    decorate(t);
    for (const [dx, dz] of DIRS) { const n = tiles[t.x + dx]?.[t.z + dz]; if (n?.road) decorate(n); }
  };

  const setRoad = (x, z, type) => {
    const t = tiles[x][z]; t.road = type;
    setKind(t, type || baseKind(t)); refreshAround(t);
  };
  const setZone = (x, z, zone) => {
    const t = tiles[x][z]; t.zone = zone;
    setKind(t, zone === 'res' ? 'zoneR' : zone === 'com' ? 'zoneC' : zone === 'ind' ? 'zoneI' : baseKind(t));
  };
  const setLot = (x, z, lot) => {
    const t = tiles[x][z]; t.lot = lot;
    setKind(t, lot || baseKind(t));
  };


  // ----- fiação: postes no canto do tile, fios entre postes a até 2 casas de distância -----
  const POLE_OFF = [];
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx || dz) POLE_OFF.push([dx, dz]);
  const key = t => t.x * SIZE + t.z;
  const top = t => [t.x + 0.84, 0.62, t.z + 0.84];
  const rebuildWires = t => {
    t.wires.forEach(w => w.dispose()); t.wires.length = 0;
    if (!t.pole) return;
    for (const [dx, dz] of POLE_OFF) {
      const n = tiles[t.x + dx]?.[t.z + dz];
      if (!n || !n.pole || key(n) <= key(t)) continue;
      // não desenha o fio se houver um poste "no meio do caminho" (evita teia de aranha)
      const dAB = Math.hypot(dx, dz);
      let skip = false;
      for (const [ex, ez] of POLE_OFF) {
        const c = tiles[t.x + ex]?.[t.z + ez];
        if (!c || !c.pole || (ex === dx && ez === dz)) continue;
        if (Math.abs(t.x + ex - n.x) > 2 || Math.abs(t.z + ez - n.z) > 2) continue;
        if (Math.hypot(ex, ez) + Math.hypot(dx - ex, dz - ez) <= dAB * 1.15) { skip = true; break; }
      }
      if (skip) continue;
      const a = top(t), b = top(n), L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const m = box(null, '#202020', 0.016, 0.016, L, (a[0] + b[0]) / 2, 0.61, (a[2] + b[2]) / 2);
      m.lookAt(new B.Vector3(b[0], b[1] - 0.01, b[2]));
      t.wires.push(m);
    }
  };
  const setPole = (x, z, on) => {
    const t = tiles[x][z]; t.pole = on;
    t.poleMesh.forEach(m => m.dispose()); t.poleMesh.length = 0;
    if (on) {
      const [px, , pz] = top(t);
      t.poleMesh.push(cyl(null, '#6b4a2b', 0.06, 0.64, 0.06, px, 0, pz),
        box(null, '#6b4a2b', 0.26, 0.03, 0.04, px, 0.56, pz),
        box(null, '#d9d9d9', 0.04, 0.05, 0.04, px - 0.1, 0.6, pz), box(null, '#d9d9d9', 0.04, 0.05, 0.04, px + 0.1, 0.6, pz));
    }
    rebuildWires(t);
    for (const [dx, dz] of POLE_OFF) { const n = tiles[x + dx]?.[z + dz]; if (n) rebuildWires(n); }
  };

  // ----- encanamento (subterrâneo: só aparece quando relevante) -----
  const pipeRoot = new B.TransformNode('pipes', scene); pipeRoot.setEnabled(false);
  const decoratePipe = t => {
    t.pdeco.forEach(d => d.dispose()); t.pdeco.length = 0;
    if (!t.pipe) return;
    const cx = t.x + 0.5, cz = t.z + 0.5;
    DIRS.forEach(([dx, dz], i) => {
      if (!tiles[t.x + dx]?.[t.z + dz]?.pipe) return;
      const h = i % 2 === 0;
      t.pdeco.push(box(pipeRoot, '#3da5e0', h ? 0.5 : 0.1, 0.03, h ? 0.1 : 0.5, cx + dx * 0.25, 0.05, cz + dz * 0.25, { emi: 0.5 }));
    });
    t.pdeco.push(box(pipeRoot, '#3da5e0', 0.14, 0.04, 0.14, cx, 0.05, cz, { emi: 0.5 }));
  };
  const setPipe = (x, z, on) => {
    const t = tiles[x][z]; t.pipe = on; decoratePipe(t);
    for (const [dx, dz] of DIRS) { const n = tiles[x + dx]?.[z + dz]; if (n?.pipe) decoratePipe(n); }
  };
  const setPipesVisible = v => pipeRoot.setEnabled(v);

  // borda do mapa
  const rock = '#b48a50';
  box(null, rock, SIZE + 0.8, 0.22, 0.4, SIZE / 2, -0.1, -0.2);
  box(null, rock, SIZE + 0.8, 0.22, 0.4, SIZE / 2, -0.1, SIZE + 0.2);
  box(null, rock, 0.4, 0.22, SIZE, -0.2, -0.1, SIZE / 2);
  box(null, rock, 0.4, 0.22, SIZE, SIZE + 0.2, -0.1, SIZE / 2);

  // plano invisível para o mouse
  const pick = BABYLON.MeshBuilder.CreateGround('pick', { width: SIZE + 40, height: SIZE + 40 }, scene);
  pick.position.set(SIZE / 2, 0, SIZE / 2); pick.visibility = 0;

  return { tiles, inB, setRoad, setZone, setLot, setPole, setPipe, setPipesVisible };
}
