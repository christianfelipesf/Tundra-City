// Grade do mapa: terreno, estradas (com faixas), zonas e lotes.
import { SIZE, DIRS } from './config.js';
import { box } from './shapes.js';

// kind → [cor, topo (altura da face de cima), largura, espessura]
const KINDS = {
  sand:  ['#d6ae6a', 0, 1, 0.1],
  sand2: ['#d0a966', 0, 1, 0.1],
  zoneR: ['#a6bd6e', 0.012, 0.95, 0.1],
  zoneC: ['#74a6c0', 0.012, 0.95, 0.1],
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
      const t = { x, z, road: null, zone: null, lot: null, b: null, g: null, kind: '', deco: [] };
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
    setKind(t, zone === 'res' ? 'zoneR' : zone === 'com' ? 'zoneC' : baseKind(t));
  };
  const setLot = (x, z, lot) => {
    const t = tiles[x][z]; t.lot = lot;
    setKind(t, lot || baseKind(t));
  };

  // borda do mapa
  const rock = '#b48a50';
  box(null, rock, SIZE + 0.8, 0.22, 0.4, SIZE / 2, -0.1, -0.2);
  box(null, rock, SIZE + 0.8, 0.22, 0.4, SIZE / 2, -0.1, SIZE + 0.2);
  box(null, rock, 0.4, 0.22, SIZE, -0.2, -0.1, SIZE / 2);
  box(null, rock, 0.4, 0.22, SIZE, SIZE + 0.2, -0.1, SIZE / 2);

  // plano invisível para o mouse
  const pick = BABYLON.MeshBuilder.CreateGround('pick', { width: SIZE + 40, height: SIZE + 40 }, scene);
  pick.position.set(SIZE / 2, 0, SIZE / 2); pick.visibility = 0;

  return { tiles, inB, setRoad, setZone, setLot };
}
