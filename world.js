// Grade do mapa: terreno, estradas (com faixas), zonas e lotes.
import { SIZE, AREA, DIRS } from './config.js';
import { box, cyl, cone, sph } from './shapes.js';

const B = BABYLON;

// kind → [cor, topo (altura da face de cima), largura, espessura, brilho]
const kindsFor = c => ({
  sand:  [c.g1, 0, 1, 0.1], sand2: [c.g2, 0, 1, 0.1], beach: [c.beach, 0, 1, 0.1],
  water: [c.water, -0.07, 1.02, 0.1, 0.35], ice: [c.ice, -0.02, 1, 0.1, 0.25], rockbase: [c.rock, 0, 1, 0.1], forest: [c.g2, 0, 1, 0.1],
  zoneR: [c.zoneR, 0.012, 0.95, 0.1], zoneC: [c.zoneC, 0.012, 0.95, 0.1], zoneI: [c.zoneI, 0.012, 0.95, 0.1],
  lot: [c.lot, 0.012, 0.95, 0.1], grass: [c.grass, 0.012, 0.95, 0.1],
  dirt: ['#a67c4a', 0.004, 1.0, 0.1], paved: ['#4d4f59', 0.035, 1.0, 0.14], avenue: ['#3b3d46', 0.04, 1.0, 0.16],
});

const hash = (x, z, s = 0) => { const h = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };
const shoreAt = z => 5 + 2.2 * Math.sin(z * 0.28 + 1) + 1.4 * Math.sin(z * 0.67 + 2);   // costa a oeste

// Terreno bloqueado de cada bioma: 'water' | 'ice' | 'rock' | 'tree' | null
// O mundo tem 3x3 áreas; cada área repete o desenho do mapa inicial, espelhado para variar.
function blockOf(id, x, z) {
  const ax = Math.floor(x / AREA), az = Math.floor(z / AREA);
  let lx = x - ax * AREA, lz = z - az * AREA;
  if ((ax + az) % 2 === 1) lx = AREA - 1 - lx;
  if (ax === 2) lz = AREA - 1 - lz;
  const near = Math.abs(lx - 18) < 5 && Math.abs(lz - 18) < 5;   // centro de cada área sempre livre
  if (id === 'coast') return x < shoreAt(z) ? 'water' : null;
  if (id === 'tundra') {
    if (Math.hypot(lx - 25, lz - 9) < 3.3 || Math.hypot(lx - 9, lz - 26) < 2.8) return 'ice';
    return !near && hash(x, z, 3) > 0.975 ? 'rock' : null;
  }
  if (id === 'mountain') {
    if (z > SIZE - 7 + 2.5 * Math.sin(x * 0.4) || x > SIZE - 5 + 2 * Math.sin(z * 0.5 + 1) || z < 2 + 1.5 * Math.sin(x * 0.5) || x < 1.5 + 1.5 * Math.sin(z * 0.45)) return 'rock';
    if (Math.hypot(lx - 9, lz - 10) < 2.6) return 'water';
    const ridge = Math.sin(x * 0.31) + Math.sin(z * 0.27 + 2) + Math.sin((x + z) * 0.17);
    if (!near && (ax !== 1 || az !== 1) && ridge > 2.05) return 'rock';
    return !near && hash(x, z, 5) > 0.985 ? 'rock' : null;
  }
  if (id === 'snow') {
    if (Math.hypot(lx - 27, lz - 25) < 3 || Math.hypot(lx - 8, lz - 8) < 2.4) return 'ice';
    const v = Math.sin(x * 0.5) + Math.sin(z * 0.45 + 1) + Math.sin((x + z) * 0.3);
    return !near && v > 1.55 ? 'tree' : null;
  }
  return null;
}

export function createWorld(scene, biome, revealed = [biome.start]) {
  const tiles = [];
  const KINDS = kindsFor(biome.c);
  const inB = (x, z) => x >= 0 && z >= 0 && x < SIZE && z < SIZE;

  const setKind = (t, kind) => {
    if (t.kind === kind) return;
    t.g?.dispose();
    const [hex, top, w, h, emi] = KINDS[kind];
    t.g = box(null, hex, w, h, w, t.x + 0.5, top - h, t.z + 0.5, emi ? { emi } : {});
    t.kind = kind;
  };
  const baseKind = t => t.block === 'water' ? 'water' : t.block === 'ice' ? 'ice' : t.block === 'rock' ? 'rockbase' : t.block === 'tree' ? 'forest'
    : t.beach ? 'beach' : (t.x + t.z) % 2 ? 'sand' : 'sand2';


  // montanhas, rochas e pinheiros nos tiles bloqueados
  function decorateBlock(t) {
    const cx = t.x + 0.5, cz = t.z + 0.5, r = (k) => hash(t.x, t.z, k);
    if (t.block === 'rock') {
      const big = biome.id === 'mountain', h = (big ? 1.4 + r(1) * 2.4 : 0.4 + r(1) * 0.5), w = (big ? 2.1 : 0.9) + r(2) * 0.5;
      cone(null, '#8b867c', w, h, w, cx + (r(3) - 0.5) * 0.3, 0, cz + (r(4) - 0.5) * 0.3);
      if (big && h > 2) cone(null, '#f4f6f8', w * 0.45, h * 0.35, w * 0.45, cx, h * 0.65, cz);
    } else if (t.block === 'tree') {
      const s = 0.85 + r(1) * 0.5, x = cx + (r(2) - 0.5) * 0.3, z = cz + (r(3) - 0.5) * 0.3;
      cyl(null, '#5a3d28', 0.12, 0.3 * s, 0.12, x, 0, z);
      cone(null, '#2f6b45', 0.85 * s, 0.7 * s, 0.85 * s, x, 0.25 * s, z);
      cone(null, '#3a7d50', 0.62 * s, 0.6 * s, 0.62 * s, x, 0.65 * s, z);
      cone(null, '#eef4f4', 0.38 * s, 0.42 * s, 0.38 * s, x, 1.05 * s, z);
    }
  }

  const shown = new Set(revealed.map(([a, b]) => a * 10 + b));
  for (let x = 0; x < SIZE; x++) {
    tiles[x] = [];
    for (let z = 0; z < SIZE; z++) {
      const t = { x, z, block: blockOf(biome.id, x, z), beach: false, road: null, zone: null, lot: null, b: null, g: null, kind: '', deco: [], pole: false, pipe: false, poleMesh: [], wires: [], pdeco: [] };
      t.beach = biome.id === 'coast' && !t.block && x < shoreAt(z) + 1.6;
      tiles[x][z] = t;
      // só as áreas compradas têm o chão completo; o resto é o terreno de fora, mais leve (água, pedras e árvores aparecem)
      const open = shown.has(Math.floor(x / AREA) * 10 + Math.floor(z / AREA));
      const farDeco = !open && (t.block === 'rock' || t.block === 'tree');   // pedras e árvores de áreas ainda não compradas: sem chão e mais esparsas
      if ((t.block && !farDeco) || t.beach || open) setKind(t, baseKind(t));
      if (!farDeco || hash(x, z, 9) < 0.5) decorateBlock(t);
    }
  }

  // faixas centrais conectando às estradas vizinhas
  const decorate = t => {
    t.deco.forEach(d => d.dispose()); t.deco.length = 0;
    if (!t.road) return;
    const avenue = t.road === 'avenue', paved = t.road === 'paved' || avenue;
    const col = avenue ? '#f2c94c' : paved ? '#e6dfb6' : '#8f6a3c', top = avenue ? 0.04 : paved ? 0.035 : 0.004, th = 0.006;
    const cx = t.x + 0.5, cz = t.z + 0.5;
    let n = 0;
    DIRS.forEach(([dx, dz], i) => {
      if (!tiles[t.x + dx]?.[t.z + dz]?.road) return;
      n++;
      const horiz = i % 2 === 0, wd = avenue ? 0.03 : paved ? 0.05 : 0.22;
      if (avenue) {          // faixa dupla amarela + calçadas claras nas bordas
        for (const o of [-0.035, 0.035]) t.deco.push(box(null, col, horiz ? 0.5 : wd, th, horiz ? wd : 0.5, cx + dx * 0.25 + (horiz ? 0 : o), top, cz + dz * 0.25 + (horiz ? o : 0)));
        for (const o of [-0.46, 0.46]) t.deco.push(box(null, '#cfcab8', horiz ? 0.5 : 0.08, th, horiz ? 0.08 : 0.5, cx + dx * 0.25 + (horiz ? 0 : o), top, cz + dz * 0.25 + (horiz ? o : 0)));
      } else t.deco.push(box(null, col, horiz ? 0.5 : wd, th, horiz ? wd : 0.5, cx + dx * 0.25, top, cz + dz * 0.25));
    });
    if (avenue) {
      t.deco.push(box(null, col, 0.1, th, 0.1, cx, top, cz));
      if ((t.x + t.z) % 2 === 0) {   // poste de luz
        t.deco.push(cyl(null, '#6b6f78', 0.03, 0.34, 0.03, cx + 0.44, 0.04, cz + 0.44));
        t.deco.push(box(null, '#fff1b0', 0.09, 0.04, 0.09, cx + 0.44, 0.38, cz + 0.44, { emi: 0.9 }));
      }
    } else if (!n) t.deco.push(box(null, col, 0.12, th, 0.12, cx, top, cz));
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

  // plano invisível para o mouse
  const pick = BABYLON.MeshBuilder.CreateGround('pick', { width: SIZE + 40, height: SIZE + 40 }, scene);
  pick.position.set(SIZE / 2, 0, SIZE / 2); pick.visibility = 0;

  // mostra o chão de uma área recém-comprada
  const reveal = (ax, az) => {
    shown.add(ax * 10 + az);
    for (let x = ax * AREA; x < (ax + 1) * AREA; x++) for (let z = az * AREA; z < (az + 1) * AREA; z++) if (!tiles[x][z].g) setKind(tiles[x][z], baseKind(tiles[x][z]));   // (as pedras/árvores já desenhadas continuam)
  };

  return { tiles, inB, reveal, setRoad, setZone, setLot, setPole, setPipe, setPipesVisible };
}
