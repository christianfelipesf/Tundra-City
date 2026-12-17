// Grade do mapa: terreno, estradas (com faixas), zonas e lotes.
import { SIZE, AREA, DIRS, shoreAt } from './config.js';
import { box, cyl, cone, sph, mat, softTexture } from './shapes.js';

const B = BABYLON;

// kind → [cor, topo (altura da face de cima), largura, espessura, brilho]
const kindsFor = c => ({
  sand:  [c.g1, 0, 1, 0.1], sand2: [c.g2, 0, 1, 0.1], beach: ['#eadfb2', 0, 1, 0.1], beach2: ['#e4d6a6', 0, 1, 0.1], wet: ['#cbb88a', 0, 1, 0.1],
  shallow: ['#86d9dc', -0.045, 1.02, 0.1, 0.25], shallow2: ['#58bcd9', -0.055, 1.02, 0.1, 0.2],
  lake: [c.water, -0.006, 1.0, 0.1, 0.3], ice: ['#d6ecf6', -0.003, 1.0, 0.1, 0.25],
  zoneR: [c.zoneR, 0.012, 0.95, 0.1], zoneC: [c.zoneC, 0.012, 0.95, 0.1], zoneI: [c.zoneI, 0.012, 0.95, 0.1],
  lot: [c.lot, 0.012, 0.95, 0.1], grass: [c.grass, 0.012, 0.95, 0.1],
  hill1: ['#85ab5b', 0, 1, 0.1], hill2: ['#759c50', 0, 1, 0.1], rock: ['#9b998f', 0, 1, 0.1],
  dirt: ['#a67c4a', 0.004, 1.0, 0.1], paved: ['#4d4f59', 0.035, 1.0, 0.14], avenue: ['#3b3d46', 0.04, 1.0, 0.16],
});

const hash = (x, z, s = 0) => { const h = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };

// Terreno bloqueado: 'water' (mar a oeste e lagos). Cada área repete os lagos, espelhados.
// (Os cenários arquivados — tundra, montanha e neve — estão em archive/cenarios_arquivados.js.)
const LAKES = [];   // lagos removidos a pedido; só o mar   // x, z locais da área e raio
function lakeAt(x, z) {
  const ax = Math.floor(x / AREA), az = Math.floor(z / AREA);
  const lx = x - ax * AREA; let lz = z - az * AREA;
  if ((ax + az) % 2 === 1) lz = AREA - 1 - lz;
  return LAKES.some(([cx, cz, r]) => Math.hypot(lx - cx, lz - cz) < r);
}
// Rio que corta o mapa de leste a oeste (precisa de ponte) e morros em degraus (dá para construir em cima ou aplainar pagando caro).
export const HS = 0.4;                                   // altura de cada degrau de morro
const riverC = x => 70 + 2.6 * Math.sin(x * 0.19 + 1) + 1.2 * Math.sin(x * 0.51);
const riverAt = (x, z) => x > shoreAt(z) + 1 && Math.abs(z + 0.5 - riverC(x + 0.5)) < 1.5 + 0.5 * Math.sin(x * 0.4);
const blockOf = (x, z) => (x < shoreAt(z) || riverAt(x, z) || lakeAt(x, z) ? 'water' : null);
const HILLS = [];
for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let k = 0; k < 2; k++)
  HILLS.push([a * AREA + 6 + hash(a, b, 50 + k) * (AREA - 12), b * AREA + 6 + hash(a, b, 60 + k) * (AREA - 12), 3 + hash(a, b, 70 + k) * 3, hash(a, b, 80 + k) > 0.55 ? 3 : 2]);
// Recursos naturais: florestas (2 por área), rochas nas encostas dos morros, jazidas (fora da área inicial) e cardumes no mar.
const FORESTS = [], ORES = [];
for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
  for (let k = 0; k < 2; k++) FORESTS.push([a * AREA + 5 + hash(a, b, 40 + k) * (AREA - 10), b * AREA + 5 + hash(a, b, 44 + k) * (AREA - 10), (a === 0 && b === 1 ? 2.6 : 3 + hash(a, b, 48 + k) * 2.5)]);
  if (!(a === 0 && b === 1)) ORES.push([a * AREA + 6 + hash(a, b, 52) * (AREA - 12), b * AREA + 6 + hash(a, b, 53) * (AREA - 12), 1.6 + hash(a, b, 54) * 1.2]);
}
const resOf = (x, z, h) => {
  if (x < shoreAt(z)) return x >= shoreAt(z) - 3.4 && x < shoreAt(z) - 1.2 && hash(x, z, 95) < 0.16 ? 'fish' : null;
  if (x <= shoreAt(z) + 2.6 || riverAt(x, z) || Math.abs(z + 0.5 - riverC(x + 0.5)) < 1.2) return null;
  for (const [cx, cz, r] of ORES) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) < r * (0.6 + 0.4 * hash(x, z, 90)) && hash(x, z, 91) < 0.85) return 'ore';
  if (h >= 1 && hash(x, z, 93) < (h >= 2 ? 0.4 : 0.2)) return 'stone';
  if (h === 0) for (const [cx, cz, r] of FORESTS) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) < r * (0.55 + 0.45 * hash(x, z, 92)) && hash(x, z, 94) < 0.75) return 'forest';
  return null;
};
const hillH = (x, z) => {
  if (x <= shoreAt(z) + 5 || Math.abs(z + 0.5 - riverC(x + 0.5)) < 3.6) return 0;
  let h = 0;
  for (const [cx, cz, r, pk] of HILLS) { const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (d < r) h = Math.max(h, Math.ceil(pk * (1 - d / r))); }
  return h;
};

export function createWorld(scene, biome, revealed = [biome.start]) {
  const tiles = [];
  const KINDS = kindsFor(biome.c);
  const inB = (x, z) => x >= 0 && z >= 0 && x < SIZE && z < SIZE;
  const lakeTiles = [], foam = [], lamps = [];
  let frozen = false, tt = 0;

  const setKind = (t, kind) => {
    if (t.kind === kind) return;
    t.g?.dispose(); t.g = null; t.kind = kind;
    if (!kind) return;                        // sem malha (o mar é um plano só)
    const [hex, top, w, h, emi] = KINDS[kind];
    t.g = box(null, hex, w, h + t.h * HS, w, t.x + 0.5, top - h, t.z + 0.5, emi ? { emi } : {});
  };
  const yOf = (x, z) => (tiles[x]?.[z]?.h || 0) * HS;
  const baseKind = t => {
    if (t.river) return frozen ? 'ice' : 'lake';
    if (t.block === 'water') {
      const d = shoreAt(t.z) - t.x;
      return d < 1.8 ? (frozen ? 'ice' : 'shallow') : d < 3.4 ? 'shallow2' : null;   // no inverno a beira do mar congela
    }
    if (t.beach) return t.wet ? 'wet' : hash(t.x, t.z, 4) > 0.5 ? 'beach' : 'beach2';
    return t.h >= 3 ? 'rock' : t.h === 2 ? 'hill2' : t.h === 1 ? 'hill1' : (t.x + t.z) % 2 ? 'sand' : 'sand2';
  };
  const clearRes = t => { if (t.res && t.res !== 'fish') { t.rdeco.forEach(d => d.dispose()); t.rdeco.length = 0; t.res = null; } };
  const clearSdeco = t => { if (t.sdeco.length) { t.sdeco.forEach(d => d.dispose()); t.sdeco.length = 0; } clearRes(t); };
  // desenha o recurso do tile (só onde o chão já aparece)
  const decorRes = t => {
    if (!t.res || t.rdeco.length) return;
    const yb = t.h * HS, cx = t.x + 0.5, cz = t.z + 0.5, D = t.rdeco, k = hash(t.x, t.z, 7);
    if (t.res === 'forest') {
      for (let i = 0; i < 2; i++) {
        const s = 0.8 + hash(t.x, t.z, 8 + i) * 0.7, px = cx + (hash(t.x, t.z, 10 + i) - 0.5) * 0.6, pz = cz + (hash(t.x, t.z, 12 + i) - 0.5) * 0.6;
        D.push(cyl(null, '#6b4a2b', 0.07, 0.22 * s, 0.07, px, yb, pz), cone(null, k > 0.5 ? '#2f7a3a' : '#3a8a44', 0.4 * s, 0.5 * s, 0.4 * s, px, yb + 0.16 * s, pz), cone(null, '#3f9a4c', 0.28 * s, 0.4 * s, 0.28 * s, px, yb + 0.5 * s, pz));
      }
    } else if (t.res === 'stone') {
      for (let i = 0; i < 3; i++) D.push(sph(null, i === 1 ? '#8d8f93' : '#a3a5a8', 0.2 + hash(t.x, t.z, 20 + i) * 0.14, 0.14 + hash(t.x, t.z, 23 + i) * 0.1, 0.2 + hash(t.x, t.z, 26 + i) * 0.1, cx + (hash(t.x, t.z, 29 + i) - 0.5) * 0.6, yb, cz + (hash(t.x, t.z, 32 + i) - 0.5) * 0.6));
    } else if (t.res === 'ore') {
      D.push(sph(null, '#3b3d46', 0.5, 0.26, 0.5, cx, yb, cz));
      for (let i = 0; i < 3; i++) D.push(cone(null, i % 2 ? '#4fd1c5' : '#b78cf2', 0.1, 0.3 + hash(t.x, t.z, 35 + i) * 0.2, 0.1, cx + (i - 1) * 0.16, yb + 0.12, cz + (hash(t.x, t.z, 38 + i) - 0.5) * 0.3, { emi: 0.6 }));
    } else if (t.res === 'fish') {
      D.push(box(null, '#ffffff', 0.5, 0.01, 0.5, cx, -0.03, cz, { alpha: 0.35 }), box(null, '#ffffff', 0.3, 0.01, 0.3, cx, -0.025, cz, { alpha: 0.5 }));
      for (let i = 0; i < 3; i++) D.push(sph(null, '#2d4a63', 0.14, 0.05, 0.07, cx + (i - 1) * 0.2, -0.03, cz + (hash(t.x, t.z, 40 + i) - 0.5) * 0.4, { ry: hash(t.x, t.z, 43 + i) * 3 }));
    }
  };

  // decoração da praia: guarda-sóis, toalhas, palmeiras, pedrinhas e conchas (somem quando se constrói no lote)
  const UMB = ['#e8553d', '#3d8fd9', '#f2c14e', '#4aa86b', '#e87ab0'];
  function decorBeach(t) {
    if (!t.beach || t.wet) return;
    const r = hash(t.x, t.z, 21), cx = t.x + 0.5 + (hash(t.x, t.z, 22) - 0.5) * 0.4, cz = t.z + 0.5 + (hash(t.x, t.z, 23) - 0.5) * 0.4;
    const S = t.sdeco;
    if (r < 0.05) {
      const col = UMB[Math.floor(hash(t.x, t.z, 24) * UMB.length)];
      S.push(cyl(null, '#f4f1e6', 0.025, 0.5, 0.025, cx, 0, cz), cone(null, col, 0.62, 0.16, 0.62, cx, 0.46, cz),
        box(null, col, 0.36, 0.012, 0.22, cx + 0.2, 0.0, cz + 0.25, { ry: 0.4 }), box(null, '#f4f1e6', 0.36, 0.013, 0.05, cx + 0.2, 0.0, cz + 0.25, { ry: 0.4 }));
    } else if (r < 0.085) {
      const k = 0.8 + hash(t.x, t.z, 25) * 0.5;
      S.push(cyl(null, '#8a6a46', 0.12 * k, 1.4 * k, 0.12 * k, cx, 0, cz));
      for (let i = 0; i < 6; i++) S.push(box(null, '#3f9a4a', 0.1 * k, 0.04 * k, 0.75 * k, cx + Math.cos(i * 1.05) * 0.28 * k, 1.4 * k, cz + Math.sin(i * 1.05) * 0.28 * k, { ry: -i * 1.05 + Math.PI / 2, rx: 0.4 }));
    } else if (r < 0.1) S.push(sph(null, '#d9cfc0', 0.22, 0.12, 0.18, cx, 0, cz));
    else if (r < 0.115) S.push(sph(null, '#f3b6a0', 0.14, 0.1, 0.14, cx, 0, cz));
  }

  const shown = new Set(revealed.map(([a, b]) => a * 10 + b));
  for (let x = 0; x < SIZE; x++) {
    tiles[x] = [];
    for (let z = 0; z < SIZE; z++) {
      const t = { x, z, h: 0, res: null, rdeco: [], river: false, pylon: false, block: blockOf(x, z), beach: false, wet: false, lake: false, road: null, zone: null, lot: null, b: null, g: null, kind: '', deco: [], sdeco: [], pole: false, pipe: false, sewer: false, poleMesh: [], wires: [], pdeco: [], qdeco: [] };
      const sh = shoreAt(z);
      t.lake = t.block === 'water' && x >= sh - 1.8;   // água rasa da beira (congela no inverno)
      t.beach = !t.block && x < sh + 2.4; t.wet = t.beach && x < sh + 0.9;
      tiles[x][z] = t; t.river = t.block === 'water' && riverAt(x, z) && x >= sh; if (!t.block) t.h = hillH(x, z); t.res = resOf(x, z, t.h);
      // chão completo nas áreas compradas e na faixa da praia; o resto é o terreno de fora, mais leve
      const open = shown.has(Math.floor(x / AREA) * 10 + Math.floor(z / AREA));
      if (t.block || t.beach || open) setKind(t, baseKind(t));
      if (open || t.block) decorRes(t);
      if (t.lake) lakeTiles.push(t);
      decorBeach(t);
    }
  }
  // espuma das ondas na linha d'água (anima em update)
  for (let x = 0; x < 12; x++) for (let z = 0; z < SIZE; z++) {
    const t = tiles[x][z], n = tiles[x + 1][z];
    if (t.block === 'water' && n.beach) foam.push({ m: box(null, '#ffffff', 0.18, 0.012, 1.0, x + 0.92, -0.03, z + 0.5, { alpha: 0.6 }), x0: x + 0.92, ph: hash(x, z, 31) * 6.28 });
  }
  // píer de madeira com barco, na área inicial
  {
    const pz = 60, sx = Math.floor(shoreAt(pz));
    for (let x = sx + 1; x > -9; x -= 1) {
      box(null, '#a07a4c', 1.0, 0.05, 1.0, x, 0.1, pz + 0.5);
      box(null, '#876339', 1.0, 0.01, 0.06, x, 0.15, pz + 0.04); box(null, '#876339', 1.0, 0.01, 0.06, x, 0.15, pz + 0.96);
      if (x % 2 === 0) for (const dz of [0.02, 0.98]) cyl(null, '#5a3d28', 0.1, 0.4, 0.1, x, -0.2, pz + dz);
    }
    const bx = -7.4, bz = pz + 1.6;
    box(null, '#f3f3f0', 1.4, 0.22, 0.5, bx, 0.02, bz); box(null, '#2f6fb5', 1.42, 0.05, 0.52, bx, 0.2, bz); box(null, '#e8e2d0', 0.5, 0.24, 0.34, bx - 0.15, 0.25, bz);
  }

  // poça de luz no chão sob os postes (só acesa à noite e com energia)
  let poolSrc = null, haloSrc = null;   // disco suave de luz (textura radial), instanciado por poste
  const lampPool = (x, z, r, t, hy) => {
    if (!poolSrc) {
      poolSrc = B.MeshBuilder.CreateGround('pool', { width: 1, height: 1 }, scene);
      const m = new B.StandardMaterial('poolm', scene);
      m.diffuseTexture = softTexture(); m.diffuseTexture.hasAlpha = true; m.useAlphaFromDiffuseTexture = true;
      m.emissiveColor = B.Color3.FromHexString('#ffcf70'); m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black();
      m.disableLighting = true; m.alpha = 0.22; m.zOffset = -2; m.backFaceCulling = false;
      poolSrc.material = m; poolSrc.isVisible = false; poolSrc.isPickable = false;
    }
    if (!haloSrc) {   // brilho da lâmpada: dois planos cruzados com textura suave e mistura aditiva (barato: instâncias de uma única malha)
      haloSrc = B.MeshBuilder.CreatePlane('halo', { size: 1 }, scene);
      const hm = new B.StandardMaterial('halom', scene);
      hm.diffuseTexture = softTexture(); hm.diffuseTexture.hasAlpha = true; hm.useAlphaFromDiffuseTexture = true;
      hm.emissiveColor = B.Color3.FromHexString('#ffc060'); hm.diffuseColor = B.Color3.Black(); hm.specularColor = B.Color3.Black();
      hm.disableLighting = true; hm.backFaceCulling = false; hm.alphaMode = B.Engine.ALPHA_ADD; hm.alpha = 0.6;
      haloSrc.material = hm; haloSrc.isVisible = false; haloSrc.isPickable = false;
    }
    const ms = [poolSrc.createInstance('pool')];
    const yb = yOf(t.x, t.z);
    ms[0].position.set(x, 0.045 + yb, z); ms[0].scaling.set(r, 1, r);
    for (const ry of [0, Math.PI / 2]) { const h = haloSrc.createInstance('halo'); h.position.set(x, hy + yb, z); h.rotation.y = ry; h.scaling.set(0.5, 0.5, 1); ms.push(h); }
    ms.forEach(m => { m.isPickable = false; m.setEnabled(false); });
    lamps.push({ ms, t }); return ms;
  };
  // faixas centrais conectando às estradas vizinhas; curva suave quando a rua faz uma dobra; ponte sobre o rio
  const decorate = t => {
    t.deco.forEach(d => d.dispose()); t.deco.length = 0;
    if (!t.road) return;
    const yb = yOf(t.x, t.z);
    const avenue = t.road === 'avenue', paved = t.road === 'paved' || avenue;
    const col = avenue ? '#f2c94c' : paved ? '#e6dfb6' : '#8f6a3c', top = (avenue ? 0.04 : paved ? 0.035 : 0.004) + yb, th = 0.006;
    const cx = t.x + 0.5, cz = t.z + 0.5;
    const conn = [];
    DIRS.forEach(([dx, dz], i) => { if (tiles[t.x + dx]?.[t.z + dz]?.road) conn.push(i); });
    const n = conn.length;
    const mods = () => {
      if (t.worn) for (let k = 0; k < 5; k++) { const s = (t.x * 7 + t.z * 13 + k * 5) % 9; t.deco.push(cyl(null, '#4a3d2e', 0.05 + (s % 3) * 0.02, 0.012, 0.05 + (s % 3) * 0.02, cx + ((s * 37) % 7 - 3) * 0.1, top + 0.004, cz + ((s * 53 + k) % 7 - 3) * 0.1)); }
      if (t.bike) for (const o of [-0.4, 0.4]) { const alongX = conn.some(i => i % 2 === 0); t.deco.push(box(null, '#4fae6a', alongX ? 0.96 : 0.07, 0.008, alongX ? 0.07 : 0.96, cx + (alongX ? 0 : o), top + 0.005, cz + (alongX ? o : 0))); }
      if (t.zebra) { const alongX = conn.some(i => i % 2 === 0); for (let k = -2; k <= 2; k++) t.deco.push(box(null, '#ffffff', alongX ? 0.09 : 0.42, 0.014, alongX ? 0.42 : 0.09, cx + (alongX ? k * 0.15 : 0), top + 0.008, cz + (alongX ? 0 : k * 0.15))); }
      if (t.rb) { t.deco.push(cyl(null, '#f2f2ee', 0.5, 0.05, 0.5, cx, top, cz)); t.deco.push(cyl(null, '#4fb35a', 0.42, 0.07, 0.42, cx, top, cz)); t.deco.push(cyl(null, '#2f8f45', 0.18, 0.2, 0.18, cx, top + 0.05, cz)); t.deco.push(sph(null, '#3fae55', 0.26, 0.2, 0.26, cx, top + 0.18, cz)); }
    };
    if (t.river) {      // ponte: pilares na água e guarda-corpos nos lados
      const alongX = conn.some(i => i % 2 === 0) || !conn.length;
      for (const sx of [-0.38, 0.38]) for (const sz of [-0.38, 0.38]) t.deco.push(cyl(null, '#7a7468', 0.14, 0.55, 0.14, cx + sx, -0.5, cz + sz));
      for (const s of [-0.47, 0.47]) {
        t.deco.push(box(null, '#8b7355', alongX ? 1 : 0.04, 0.03, alongX ? 0.04 : 1, cx + (alongX ? 0 : s), top + 0.13, cz + (alongX ? s : 0)));
        for (const p of [-0.45, 0, 0.45]) t.deco.push(box(null, '#6e5a42', 0.05, 0.13, 0.05, cx + (alongX ? p : s), top, cz + (alongX ? s : p)));
      }
    }
    const corner = !avenue && n === 2 && conn[0] % 2 !== conn[1] % 2;
    if (corner) {       // dobra arredondada: arco de raio 0,5 ligando o meio das duas bordas
      const [d1, d2] = [DIRS[conn[0]], DIRS[conn[1]]], wd = paved ? 0.05 : 0.22;
      const px = cx + (d1[0] + d2[0]) * 0.5, pz = cz + (d1[1] + d2[1]) * 0.5;
      const a1 = Math.atan2(-d2[1], -d2[0]), a2 = Math.atan2(-d1[1], -d1[0]);
      let da = a2 - a1; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const N = 6, pt = k => [px + 0.5 * Math.cos(a1 + da * k / N), pz + 0.5 * Math.sin(a1 + da * k / N)];
      for (let k = 0; k < N; k++) {
        const p = pt(k), q = pt(k + 1), len = Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.01;
        t.deco.push(box(null, col, wd, th, len, (p[0] + q[0]) / 2, top, (p[1] + q[1]) / 2, { ry: Math.atan2(q[0] - p[0], q[1] - p[1]) }));
      }
      mods(); return;
    }
    DIRS.forEach(([dx, dz], i) => {
      if (!conn.includes(i)) return;
      const horiz = i % 2 === 0, wd = avenue ? 0.03 : paved ? 0.05 : 0.22;
      if (avenue) {          // faixa dupla amarela + calçadas claras nas bordas
        for (const o of [-0.035, 0.035]) t.deco.push(box(null, col, horiz ? 0.5 : wd, th, horiz ? wd : 0.5, cx + dx * 0.25 + (horiz ? 0 : o), top, cz + dz * 0.25 + (horiz ? o : 0)));
        for (const o of [-0.46, 0.46]) t.deco.push(box(null, '#cfcab8', horiz ? 0.5 : 0.08, th, horiz ? 0.08 : 0.5, cx + dx * 0.25 + (horiz ? 0 : o), top, cz + dz * 0.25 + (horiz ? o : 0)));
      } else t.deco.push(box(null, col, horiz ? 0.5 : wd, th, horiz ? wd : 0.5, cx + dx * 0.25, top, cz + dz * 0.25));
    });
    if (avenue) {
      t.deco.push(box(null, col, 0.1, th, 0.1, cx, top, cz));
      if ((t.x + t.z) % 2 === 0 && !t.river) {   // poste de luz
        t.deco.push(cyl(null, '#6b6f78', 0.03, 0.34, 0.03, cx + 0.44, 0.04 + yb, cz + 0.44));
        t.deco.push(box(null, '#fff1b0', 0.09, 0.04, 0.09, cx + 0.44, 0.38 + yb, cz + 0.44, { emi: 0.9 }));
        t.deco.push(...lampPool(cx + 0.44, cz + 0.44, 1.3, t, 0.4));
      }
    } else if (!n) t.deco.push(box(null, col, 0.12, th, 0.12, cx, top, cz));
    else t.deco.push(box(null, col, paved ? 0.05 : 0.22, th, paved ? 0.05 : 0.22, cx, top, cz));
    mods();
  };
  const refreshAround = t => {
    decorate(t);
    for (const [dx, dz] of DIRS) { const n = tiles[t.x + dx]?.[t.z + dz]; if (n?.road) decorate(n); }
  };

  const setRoad = (x, z, type) => {
    const t = tiles[x][z]; t.road = type; clearSdeco(t); t.age = 0; t.worn = false; if (!type) t.rb = t.bike = t.zebra = false;
    setKind(t, type || baseKind(t)); refreshAround(t);
  };
  const setMod = (x, z, k, v) => { const t = tiles[x][z]; t[k] = v; decorate(t); };
  const setZone = (x, z, zone) => {
    const t = tiles[x][z]; t.zone = zone; if (zone) clearSdeco(t);
    setKind(t, zone === 'res' ? 'zoneR' : zone === 'com' ? 'zoneC' : zone === 'ind' ? 'zoneI' : baseKind(t));
  };
  const setLot = (x, z, lot) => {
    const t = tiles[x][z]; t.lot = lot; if (lot) clearSdeco(t);
    setKind(t, lot || baseKind(t));
  };


  // ----- fiação: postes no canto do tile, fios entre postes a até 2 casas de distância -----
  const POLE_OFF = [];
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx || dz) POLE_OFF.push([dx, dz]);
  const key = t => t.x * SIZE + t.z;
  const top = t => t.pylon ? [t.x + 0.5, 1.25 + yOf(t.x, t.z), t.z + 0.5] : [t.x + 0.84, 0.62 + yOf(t.x, t.z), t.z + 0.84];
  // Ligações organizadas: um poste liga aos postes em linha reta (mesma fileira/coluna) a 1 ou 2 casas — no máximo 4 fios por poste.
  // Se um poste não tem nenhum vizinho em linha, liga ao mais próximo (até 2 casas, em diagonal) para não ficar isolado.
  const orthLinked = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z;
    if ((dx && dz) || !(dx || dz)) return false;
    const d = Math.abs(dx) + Math.abs(dz);
    if (d === 1) return true;
    return d === 2 && !tiles[a.x + dx / 2][a.z + dz / 2].pole;       // com um poste no meio, ligam-se através dele
  };
  // Torres de transmissão: ligam-se à torre mais próxima em cada uma das 8 direções (até 10 casas) e a postes colados nelas.
  const DIRS8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const pylonLinks = t => {
    const out = [];
    for (const [dx, dz] of DIRS8) for (let k = 1; k <= 10; k++) { const n = tiles[t.x + dx * k]?.[t.z + dz * k]; if (!n) break; if (n.pylon) { out.push(n); break; } }
    return out;
  };
  const calcPole = t => {
    t.lonely = false; t.near = null;
    if (!t.pole || t.pylon) return;
    let any = false, best = null, bd = 99;
    for (const [dx, dz] of POLE_OFF) {
      const n = tiles[t.x + dx]?.[t.z + dz]; if (!n || !n.pole) continue;
      if (n.pylon) { if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) { any = true; break; } }
      else if (orthLinked(t, n)) { any = true; break; }
      const d = dx * dx + dz * dz;
      if (d < bd || (d === bd && key(n) < key(best))) { bd = d; best = n; }
    }
    if (!any) { t.lonely = true; t.near = best; }
  };
  const linked = (a, b) => {
    if (a.pylon && b.pylon) return pylonLinks(a).includes(b);
    if (a.pylon || b.pylon) return Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) <= 1 || (a.lonely && a.near === b) || (b.lonely && b.near === a);
    return orthLinked(a, b) || (a.lonely && a.near === b) || (b.lonely && b.near === a);
  };
  const poleNeighbors = t => {
    const out = [];
    for (const [dx, dz] of POLE_OFF) { const n = tiles[t.x + dx]?.[t.z + dz]; if (n && n.pole && linked(t, n)) out.push(n); }
    if (t.pylon) for (const n of pylonLinks(t)) if (!out.includes(n)) out.push(n);
    return out;
  };
  const rebuildWires = t => {
    const mine = t.pole ? poleNeighbors(t).filter(n => key(n) > key(t)) : [], sig = mine.map(key).join(',');
    if (sig === (t.wsig || '') && (t.wires.length === mine.length)) return;      // nada mudou: não refaz os fios
    t.wsig = sig; t.wires.forEach(w => w.dispose()); t.wires.length = 0;
    if (!t.pole) return;
    for (const n of mine) {
      const a = top(t), b = top(n), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), big = t.pylon && n.pylon;
      const m = box(null, '#202020', big ? 0.03 : 0.016, big ? 0.03 : 0.016, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.01, (a[2] + b[2]) / 2);
      m.lookAt(new B.Vector3(b[0], b[1] - 0.01, b[2]));
      t.wires.push(m);
    }
  };
  const setPole = (x, z, on, pylon = false) => {
    const t = tiles[x][z], was = t.pylon; t.pole = on; t.pylon = on && !!pylon;
    t.poleMesh.forEach(m => m.dispose()); t.poleMesh.length = 0;
    if (t.pylon) {     // torre de aço: 4 pernas inclinadas, travessas e isoladores
      const cx = x + 0.5, cz = z + 0.5, yb = yOf(x, z), S = '#8a9199';
      t.poleMesh.push(box(null, '#9a9a94', 0.5, 0.06, 0.5, cx, yb, cz));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) t.poleMesh.push(box(null, S, 0.04, 1.2, 0.04, cx + sx * 0.12, yb + 0.06, cz + sz * 0.12, { rz: sx * 0.09, rx: -sz * 0.09 }));
      for (const [y, k] of [[0.4, 1], [0.8, 0.8]]) t.poleMesh.push(box(null, S, 0.3 * k, 0.025, 0.025, cx, yb + y, cz - 0.1 * k), box(null, S, 0.3 * k, 0.025, 0.025, cx, yb + y, cz + 0.1 * k), box(null, S, 0.025, 0.025, 0.3 * k, cx - 0.1 * k, yb + y, cz), box(null, S, 0.025, 0.025, 0.3 * k, cx + 0.1 * k, yb + y, cz));
      for (const [y, len] of [[1.2, 0.8], [1.0, 0.6]]) { t.poleMesh.push(box(null, S, len, 0.04, 0.05, cx, yb + y, cz)); for (const sx of [-1, 1]) t.poleMesh.push(box(null, '#e8e8e0', 0.04, 0.1, 0.04, cx + sx * len * 0.46, yb + y - 0.08, cz)); }
      t.poleMesh.push(box(null, S, 0.05, 0.22, 0.05, cx, yb + 1.2, cz), box(null, '#ff4a3a', 0.05, 0.05, 0.05, cx, yb + 1.42, cz, { emi: 0.6 }));
    } else if (on) {
      const [px, , pz] = top(t), yb = yOf(x, z);
      t.poleMesh.push(cyl(null, '#6b4a2b', 0.06, 0.64, 0.06, px, yb, pz),
        box(null, '#6b4a2b', 0.26, 0.03, 0.04, px, 0.56 + yb, pz),
        box(null, '#d9d9d9', 0.04, 0.05, 0.04, px - 0.1, 0.6 + yb, pz), box(null, '#d9d9d9', 0.04, 0.05, 0.04, px + 0.1, 0.6 + yb, pz),
        box(null, '#3b3d46', 0.14, 0.03, 0.05, px, 0.5 + yb, pz - 0.06), box(null, '#fff3c0', 0.07, 0.03, 0.05, px, 0.47 + yb, pz - 0.1, { emi: 0.25 }));
      t.poleMesh.push(...lampPool(px, pz - 0.1, 1.5, t, 0.5));
    }
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { const n = tiles[x + dx]?.[z + dz]; if (n) calcPole(n); }
    const rr = t.pylon || was ? 10 : 4;
    for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) { const n = tiles[x + dx]?.[z + dz]; if (n) rebuildWires(n); }
  };

  // ----- encanamento (subterrâneo: só aparece quando relevante) -----
  const pipeRoot = new B.TransformNode('pipes', scene); pipeRoot.setEnabled(false);
  const decoratePipe = t => {
    t.pdeco.forEach(d => d.dispose()); t.pdeco.length = 0;
    if (!t.pipe) return;
    const cx = t.x + 0.5, cz = t.z + 0.5, yb = yOf(t.x, t.z);
    DIRS.forEach(([dx, dz], i) => {
      if (!tiles[t.x + dx]?.[t.z + dz]?.pipe) return;
      const h = i % 2 === 0;
      t.pdeco.push(box(pipeRoot, '#3da5e0', h ? 0.5 : 0.1, 0.03, h ? 0.1 : 0.5, cx + dx * 0.25, 0.05 + yb, cz + dz * 0.25, { emi: 0.5 }));
    });
    t.pdeco.push(box(pipeRoot, '#3da5e0', 0.14, 0.04, 0.14, cx, 0.05 + yb, cz, { emi: 0.5 }));
  };
  const setPipe = (x, z, on) => {
    const t = tiles[x][z]; t.pipe = on; decoratePipe(t);
    for (const [dx, dz] of DIRS) { const n = tiles[x + dx]?.[z + dz]; if (n?.pipe) decoratePipe(n); }
  };
  const sewerRoot = new B.TransformNode('sewers', scene); sewerRoot.setEnabled(false);
  const decorateSewer = t => {   // esgoto: marrom, mais baixo que a água, no mesmo grupo dos canos
    t.qdeco.forEach(d => d.dispose()); t.qdeco.length = 0;
    if (!t.sewer) return;
    const cx = t.x + 0.5, cz = t.z + 0.5, yb = yOf(t.x, t.z);
    DIRS.forEach(([dx, dz], i) => {
      if (!tiles[t.x + dx]?.[t.z + dz]?.sewer) return;
      const h = i % 2 === 0;
      t.qdeco.push(box(sewerRoot, '#c27a2e', h ? 0.5 : 0.16, 0.05, h ? 0.16 : 0.5, cx + dx * 0.25, 0.06 + yb, cz + dz * 0.25, { emi: 0.75 }));
    });
    t.qdeco.push(box(sewerRoot, '#c27a2e', 0.2, 0.06, 0.2, cx, 0.06 + yb, cz, { emi: 0.75 }));
  };
  const setSewer = (x, z, on) => {
    const t = tiles[x][z]; t.sewer = on; decorateSewer(t);
    for (const [dx, dz] of DIRS) { const n = tiles[x + dx]?.[z + dz]; if (n?.sewer) decorateSewer(n); }
  };
  const setPipesVisible = (v, s = false) => { pipeRoot.setEnabled(!!v); sewerRoot.setEnabled(!!s); };
  // a água rasa/gelo tem brilho próprio: sem apagar à noite eles ficam fosforescentes ao lado do mar escuro
  const GLOW = ['shallow', 'shallow2', 'lake', 'ice'];
  let nightK = -1;
  const setNight = n => {
    n = Math.round(n * 20) / 20; if (n === nightK) return; nightK = n;
    for (const k of GLOW) { const [hex, , , , emi] = KINDS[k]; const m = mat(hex, emi); const c0 = B.Color3.FromHexString(hex); m.emissiveColor = c0.scale(emi * (1 - 0.97 * n)); m.diffuseColor = c0.scale(1 - 0.5 * n); }
  };

  // aplaina um degrau do morro (o tile precisa estar vazio)
  const setHeight = (x, z, h) => {
    const t = tiles[x][z]; t.h = h;
    if (t.g) { t.g.dispose(); t.g = null; t.kind = ''; setKind(t, baseKind(t)); }
    if (t.pipe) setPipe(x, z, true); if (t.sewer) setSewer(x, z, true);
  };

  // plano invisível para o mouse
  const pick = BABYLON.MeshBuilder.CreateGround('pick', { width: SIZE + 40, height: SIZE + 40 }, scene);
  pick.position.set(SIZE / 2, 0, SIZE / 2); pick.visibility = 0;

  // mostra o chão de uma área recém-comprada
  const reveal = (ax, az) => {
    shown.add(ax * 10 + az);
    for (let x = ax * AREA; x < (ax + 1) * AREA; x++) for (let z = az * AREA; z < (az + 1) * AREA; z++) { if (!tiles[x][z].g) setKind(tiles[x][z], baseKind(tiles[x][z])); decorRes(tiles[x][z]); }   // (as pedras/árvores já desenhadas continuam)
  };


  // luzes: acende só à noite e se a rede do poste/avenida tiver energia (lit(tile) decide)
  const refreshLamps = (night, lit) => {
    for (let i = lamps.length - 1; i >= 0; i--) {
      const L = lamps[i];
      if (L.ms[0].isDisposed()) { lamps.splice(i, 1); continue; }
      const on = night && lit(L.t);
      if (L.on !== on) { L.on = on; L.ms.forEach(m => m.setEnabled(on)); }
    }
  };
  const setFrozen = f => {
    if (f === frozen) return; frozen = f;
    for (const t of lakeTiles) setKind(t, baseKind(t));
  };
  // recolore o chão pela estação (os materiais são compartilhados: muda tudo de uma vez)
  const setGround = (c1, c2) => { mat(KINDS.sand[0]).diffuseColor.copyFrom(c1); mat(KINDS.sand2[0]).diffuseColor.copyFrom(c2); mat(KINDS.hill1[0]).diffuseColor.copyFrom(c1.scale(0.86)); mat(KINDS.hill2[0]).diffuseColor.copyFrom(c2.scale(0.74)); };
  const update = dt => {
    tt += dt;
    for (const f of foam) { const k = (Math.sin(tt * 1.1 + f.ph) + 1) / 2; f.m.position.x = f.x0 - 0.35 + k * 0.3; f.m.scaling.x = 0.12 + k * 0.1; }
  };

  return { tiles, inB, yOf, setHeight, clearRes, reveal, refreshLamps, setFrozen, setGround, update, setRoad, setMod, setZone, setLot, setPole, poleNeighbors, setPipe, setSewer, setPipesVisible, setNight };
}
