// Cenário da cidade costeira: mar animado, navios, farol, gaivotas, estações do ano e ciclo de dia e noite.
// (Os cenários arquivados — tundra, montanha e neve — estão em archive/cenarios_arquivados.js.)
import { SIZE, nightLevel, shoreAt, SEASON_LOOK } from './config.js';
import { box, cyl, cone, pyr, sph, softTexture, mat } from './shapes.js';

const B = BABYLON, V = B.Vector3;
const C3 = h => B.Color3.FromHexString(h);

// folhagem: cor por estação (os materiais são compartilhados, então muda tudo de uma vez)
const LEAVES = {
  '#3f9a4a': { spring: '#4caa55', summer: '#3f9a4a', autumn: '#b7852f', winter: '#6f8f7c' },
  '#5fa94c': { spring: '#78bd5c', summer: '#5fa94c', autumn: '#c0912e', winter: '#cfdce0' },
  '#4f9a45': { spring: '#62ad52', summer: '#4f9a45', autumn: '#a8742a', winter: '#c0d0d4' },
};

export function createScenery(scene, biome) {
  const std = (hex, emi = 0) => {
    const m = new B.StandardMaterial('s', scene);
    m.diffuseColor = C3(hex); m.specularColor = B.Color3.Black();
    if (emi) m.emissiveColor = m.diffuseColor.scale(emi); return m;
  };
  scene.clearColor = new B.Color4(...biome.sky.clear, 1);
  scene.fogMode = B.Scene.FOGMODE_EXP2;
  scene.fogColor = new B.Color3(...biome.sky.clear); scene.fogDensity = biome.fog * 0.55;
  const hemi = new B.HemisphericLight('h', new V(0, 1, 0), scene);
  const sun = new B.DirectionalLight('sun', new V(-0.5, -1, 0.35), scene);

  // chão fora do mapa (começa em x=9, depois da praia; na mesma altura do topo dos tiles)
  const g = B.MeshBuilder.CreateGround('outer', { width: 500, height: 500 }, scene);
  g.position.set(9 + 250, -0.012, SIZE / 2);
  const gm = std('#8fb465'); g.material = gm; g.isPickable = false;

  // mar: um plano só, com textura de ondas que corre
  const sea = B.MeshBuilder.CreateGround('sea', { width: 400, height: 900 }, scene);
  sea.position.set(9.5 - 200, -0.07, SIZE / 2); sea.isPickable = false;
  const wt = new B.DynamicTexture('waves', 256, scene, true), cx = wt.getContext();
  cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, l = 8 + Math.random() * 22;
    cx.strokeStyle = `rgba(150,200,235,${0.25 + Math.random() * 0.25})`; cx.lineWidth = 1.5;
    cx.beginPath(); cx.moveTo(x, y); cx.quadraticCurveTo(x + l / 2, y - 3, x + l, y); cx.stroke();
    cx.strokeStyle = 'rgba(255,255,255,0.35)'; cx.beginPath(); cx.moveTo(x + 2, y + 2); cx.quadraticCurveTo(x + l / 2, y - 1, x + l - 2, y + 2); cx.stroke();
  }
  wt.update(); wt.wrapU = wt.wrapV = B.Texture.WRAP_ADDRESSMODE; wt.uScale = 50; wt.vScale = 112;
  const sm = new B.StandardMaterial('sea', scene);
  sm.diffuseTexture = wt; sm.diffuseColor = C3('#2f86c8'); sm.emissiveColor = C3('#2f86c8').scale(0.16);
  sm.specularColor = new B.Color3(0.9, 0.95, 1); sm.specularPower = 48; sea.material = sm;

  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const outside = (m, R = 60) => {
    for (let n = 0; n < 200; n++) {
      const x = -R + rnd() * (SIZE + 2 * R), z = -R + rnd() * (SIZE + 2 * R);
      if ((x < -m || x > SIZE + m || z < -m || z > SIZE + m) && x > 11) return [x, z];
    }
    return [SIZE + 30, SIZE + 30];
  };
  const palm = (x, z, k) => {
    cyl(null, '#8a6a46', 0.14 * k, 1.5 * k, 0.14 * k, x, 0, z);
    for (let i = 0; i < 6; i++) box(null, '#3f9a4a', 0.12 * k, 0.04 * k, 0.8 * k, x + Math.cos(i * 1.05) * 0.3 * k, 1.5 * k, z + Math.sin(i * 1.05) * 0.3 * k, { ry: -i * 1.05 + Math.PI / 2, rx: 0.4 });
  };
  const bush = (x, z, k, hex) => sph(null, hex, 0.8 * k, 0.5 * k, 0.8 * k, x, 0, z);
  for (let i = 0; i < 210; i++) { const [x, z] = outside(2, 40); if (x > SIZE * 0.45) palm(x, z, 0.8 + rnd() * 0.6); else if (rnd() < 0.1) bush(x, z, 1, '#4f9a45'); }
  for (let i = 0; i < 120; i++) { const [x, z] = outside(2, 45); bush(x, z, 0.8 + rnd() * 1.2, '#5fa94c'); }

  // ----- barcos e navios -----
  const movers = [];
  const sailboat = () => {
    const n = new B.TransformNode('sail');
    box(n, '#f3f3f0', 0.5, 0.25, 1.4, 0, 0, 0); box(n, '#c9402f', 0.52, 0.06, 1.42, 0, 0.2, 0);
    cyl(n, '#8a6a46', 0.05, 1.5, 0.05, 0, 0.25, 0.1); pyr(n, '#ffffff', 0.9, 1.3, 0.1, 0, 0.4, 0.1); return n;
  };
  const cargo = () => {
    const n = new B.TransformNode('cargo');
    box(n, '#2e3a4a', 1.5, 0.55, 5.2, 0, 0, 0); box(n, '#b83a2c', 1.52, 0.1, 5.22, 0, 0.5, 0);
    box(n, '#e8e4d8', 1.1, 0.7, 1.1, 0, 0.6, -1.7); box(n, '#e8e4d8', 0.4, 0.5, 0.4, 0, 1.3, -1.7); box(n, '#222', 0.42, 0.14, 0.42, 0, 1.7, -1.7);
    ['#d9822b', '#2f7fb8', '#4aa86b', '#c9402f', '#d9822b', '#2f7fb8'].forEach((c, i) => box(n, c, 1.0, 0.45, 0.62, 0, 0.6 + (i % 2) * 0.46, 0.2 + Math.floor(i / 2) * 0.7 - 0.2));
    return n;
  };
  const ferry = () => {
    const n = new B.TransformNode('ferry');
    box(n, '#f3f3f0', 1.1, 0.4, 3.2, 0, 0, 0); box(n, '#2f6fb5', 1.12, 0.07, 3.22, 0, 0.3, 0);
    box(n, '#e8eef2', 0.9, 0.4, 2.0, 0, 0.45, 0.1); box(n, '#6fb6e0', 0.92, 0.12, 1.9, 0, 0.6, 0.1, { emi: 0.4 }); box(n, '#d9d9d9', 0.7, 0.14, 1.0, 0, 0.88, 0.1);
    return n;
  };
  for (let i = 0; i < 12; i++) movers.push({ node: sailboat(), x: -4 - rnd() * 22, z: 4 + rnd() * (SIZE - 8), sp: 0.35 + rnd() * 0.3, dir: 1, ph: rnd() * 6, big: false, min: -30, max: 3 });
  movers.push({ node: cargo(), x: -45, z: -60, sp: 1.3, dir: 1, ph: 0, big: true, along: 'z', min: -60, max: SIZE + 60, fixed: -42 });
  movers.push({ node: cargo(), x: -58, z: SIZE + 60, sp: 1.0, dir: -1, ph: 2, big: true, along: 'z', min: -60, max: SIZE + 60, fixed: -58 });
  movers.push({ node: ferry(), x: -28, z: 10, sp: 1.7, dir: 1, ph: 1, big: true, along: 'z', min: 0, max: SIZE, fixed: -26 });

  // farol numa ilhota com facho giratório
  const lh = new B.TransformNode('lighthouse'); lh.position.set(-22, 0, 28);
  sph(lh, '#8f8a7e', 4, 0.9, 4, 0, -0.5, 0); sph(lh, '#e6d8a6', 3.2, 0.3, 3.2, 0, -0.05, 0);
  cone(lh, '#f4f1e6', 1.0, 4.0, 1.0, 0, 0.1, 0); cyl(lh, '#c9402f', 0.82, 0.5, 0.82, 0, 1.2, 0); cyl(lh, '#c9402f', 0.65, 0.5, 0.65, 0, 2.4, 0);
  cyl(lh, '#333b44', 0.9, 0.12, 0.9, 0, 4.0, 0); box(lh, '#fff3b0', 0.5, 0.5, 0.5, 0, 4.12, 0, { emi: 1 }); cone(lh, '#c9402f', 0.9, 0.5, 0.9, 0, 4.62, 0);
  const beam = new B.TransformNode('beam', scene); beam.parent = lh; beam.position.y = 4.4;
  const beamM = box(beam, '#fff3b0', 0.2, 0.12, 14, 0, 0, 7, { emi: 1, alpha: 0.28 });
  beam.setEnabled(false);
  // boias com luz piscante
  const buoys = [[-12, 14], [-14, 46], [-13, 78], [-11, 96]].map(([x, z]) => {
    const n = new B.TransformNode('buoy'); n.position.set(x, -0.05, z);
    cyl(n, '#d9402f', 0.3, 0.3, 0.3, 0, 0, 0); cyl(n, '#f4f1e6', 0.3, 0.12, 0.3, 0, 0.3, 0); const l = box(n, '#ffb347', 0.1, 0.1, 0.1, 0, 0.5, 0, { emi: 1 }); return { n, l };
  });

  // gaivotas
  const gulls = Array.from({ length: 9 }, (_, i) => {
    const n = new B.TransformNode('gull');
    box(n, '#f6f6f2', 0.12, 0.07, 0.3, 0, 0, 0);
    const wl = new B.TransformNode('wl', scene), wr = new B.TransformNode('wr', scene); wl.parent = wr.parent = n;
    box(wl, '#ececea', 0.45, 0.02, 0.14, -0.22, 0, 0); box(wr, '#ececea', 0.45, 0.02, 0.14, 0.22, 0, 0);
    return { n, wl, wr, cx: 4 + rnd() * 6, cz: 8 + rnd() * (SIZE - 16), r: 3 + rnd() * 5, sp: 0.25 + rnd() * 0.3, ph: rnd() * 6.28, h: 2 + rnd() * 2.5 };
  });

  // ----- estações -----
  const cur = { g1: C3('#9acb6a'), g2: C3('#92c363'), sea: [1, 1, 1], hi: 0.62, si: 0.9, clear: [0.58, 0.8, 0.96], leaf: {} };
  Object.keys(LEAVES).forEach(h => { cur.leaf[h] = C3(LEAVES[h].spring); });
  let season = 'spring', fresh = true, smogK = 0, wetK = 0;
  const tgtLeaf = h => C3(LEAVES[h][season]);

  // partículas ambientais: neve (inverno), folhas (outono), pétalas (primavera), brisa leve (verão)
  const ps = new B.ParticleSystem('amb', 2600, scene);
  ps.particleTexture = softTexture(); ps.emitter = new V(0, 16, 0);
  ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
  const tuneParticles = () => {
    const falling = season !== 'summer';
    ps.minEmitBox = falling ? new V(-34, 0, -34) : new V(0, 0, -30); ps.maxEmitBox = falling ? new V(34, 0, 34) : new V(0, 3, 30);
    if (season === 'winter') {
      ps.direction1 = new V(-0.6, -1, 0.2); ps.direction2 = new V(-0.2, -1, -0.2); ps.minEmitPower = 1.6; ps.maxEmitPower = 2.6; ps.emitRate = 300;
      ps.minLifeTime = 6; ps.maxLifeTime = 8; ps.minSize = 0.07; ps.maxSize = 0.17;
      ps.color1 = new B.Color4(1, 1, 1, 0.9); ps.color2 = new B.Color4(0.9, 0.95, 1, 0.8);
    } else if (season === 'autumn') {
      ps.direction1 = new V(-1.2, -0.7, 0.8); ps.direction2 = new V(-0.2, -0.4, -0.8); ps.minEmitPower = 0.8; ps.maxEmitPower = 1.6; ps.emitRate = 40;
      ps.minLifeTime = 8; ps.maxLifeTime = 12; ps.minSize = 0.1; ps.maxSize = 0.2;
      ps.color1 = new B.Color4(0.85, 0.45, 0.1, 0.95); ps.color2 = new B.Color4(0.7, 0.3, 0.08, 0.9);
    } else if (season === 'spring') {
      ps.direction1 = new V(-0.8, -0.5, 0.5); ps.direction2 = new V(-0.2, -0.3, -0.5); ps.minEmitPower = 0.5; ps.maxEmitPower = 1.1; ps.emitRate = 20;
      ps.minLifeTime = 8; ps.maxLifeTime = 12; ps.minSize = 0.07; ps.maxSize = 0.14;
      ps.color1 = new B.Color4(1, 0.78, 0.86, 0.9); ps.color2 = new B.Color4(1, 0.9, 0.95, 0.8);
    } else {
      ps.direction1 = new V(1, 0.05, 0.2); ps.direction2 = new V(1, 0.1, -0.2); ps.minEmitPower = 1.5; ps.maxEmitPower = 2.5; ps.emitRate = 8;
      ps.minLifeTime = 10; ps.maxLifeTime = 12; ps.minSize = 0.5; ps.maxSize = 1.2;
      ps.color1 = new B.Color4(1, 1, 1, 0.08); ps.color2 = new B.Color4(1, 1, 1, 0.05);
    }
    ps.colorDead = new B.Color4(1, 1, 1, 0);
  };
  tuneParticles(); ps.preWarmCycles = 80; ps.preWarmStepOffset = 5; ps.start();

  // ----- ciclo de dia e noite -----
  const day = { clear: [0.58, 0.8, 0.96], hemi: [1, 0.98, 0.92], ground: [0.52, 0.6, 0.48], hi: 0.62, sun: [1, 0.96, 0.86], si: 0.92 };
  const P = {
    night: { clear: [0.05, 0.08, 0.2], hemi: [0.55, 0.65, 1], ground: [0.16, 0.18, 0.3], hi: 0.8, sun: [0.55, 0.65, 1], si: 0.32 },
    dawn:  { clear: [0.95, 0.6, 0.5], hemi: [1, 0.78, 0.68], ground: [0.55, 0.45, 0.4], hi: 0.58, sun: [1, 0.68, 0.45], si: 0.55 },
    day,
    dusk:  { clear: [0.9, 0.48, 0.36], hemi: [1, 0.7, 0.58], ground: [0.5, 0.4, 0.36], hi: 0.52, sun: [1, 0.58, 0.34], si: 0.5 },
  };
  const KF = [[0, 'night'], [5, 'night'], [6.5, 'dawn'], [8.5, 'day'], [17, 'day'], [18.5, 'dusk'], [20.5, 'night'], [24, 'night']];
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const sunDir = new V(-0.5, -1, 0.35);
  const ground = [cur.g1, cur.g2];
  const col = new B.Color3();
  let t = 0;

  return {
    ground,     // [cor1, cor2] atuais do chão (o index passa ao mundo)
    setSmog(k, wet) { smogK += (k - smogK) * 0.05; wetK += ((wet ? 1 : 0) - wetK) * 0.05; },
    setSeason(id, snap = false) { if (id !== season) { season = id; tuneParticles(); } if (snap) fresh = true; },
    update(p, hour = 9, dt = 0.016, adt = dt) {   // dt: tempo real (cores); adt: tempo do jogo (animações)
      t += adt;
      const L = SEASON_LOOK[season], k = fresh ? 1 : Math.min(1, dt * 0.9); fresh = false;
      B.Color3.LerpToRef(cur.g1, C3(L.g1), k, cur.g1); B.Color3.LerpToRef(cur.g2, C3(L.g2), k, cur.g2);
      col.set((cur.g1.r + cur.g2.r) / 2, (cur.g1.g + cur.g2.g) / 2, (cur.g1.b + cur.g2.b) / 2); gm.diffuseColor.copyFrom(col);
      for (const h of Object.keys(LEAVES)) { B.Color3.LerpToRef(cur.leaf[h], tgtLeaf(h), k, cur.leaf[h]); mat(h).diffuseColor.copyFrom(cur.leaf[h]); }
      for (let i = 0; i < 3; i++) cur.sea[i] += (L.sea[i] - cur.sea[i]) * k;
      cur.hi += (L.hi - cur.hi) * k; cur.si += (L.si - cur.si) * k;
      for (let i = 0; i < 3; i++) cur.clear[i] += (L.clear[i] - cur.clear[i]) * k;
      day.clear = cur.clear.slice(); day.hi = cur.hi; day.si = cur.si;

      const night = nightLevel(hour);
      const dk = 1 - 0.7 * night;
      sm.diffuseColor.set(0.18 * cur.sea[0] * dk, 0.52 * cur.sea[1] * dk, 0.78 * cur.sea[2] * dk); sm.emissiveColor.set(0.03 * dk, 0.08 * dk, 0.12 * dk);
      wt.uOffset = (t * 0.012) % 1; wt.vOffset = (t * 0.007) % 1;

      ps.emitter.set(season === 'summer' ? p.x - 30 : p.x, season === 'summer' ? 0.4 : 16, p.z);
      let i = 0; while (i < KF.length - 2 && hour >= KF[i + 1][0]) i++;
      const [h0, n0] = KF[i], [h1, n1] = KF[i + 1], kk = (hour - h0) / (h1 - h0), A = P[n0], Bp = P[n1];
      const clear = mix(A.clear, Bp.clear, kk);
      scene.clearColor.set(clear[0], clear[1], clear[2], 1); scene.fogColor.set(clear[0], clear[1], clear[2]);
      if (smogK > 0.01) {   // poluição: céu e neblina ficam marrom-acinzentados
        const g = [0.46 * (1 - 0.6 * night), 0.42 * (1 - 0.6 * night), 0.36 * (1 - 0.6 * night)], m = smogK * 0.8;
        for (let i = 0; i < 3; i++) clear[i] += (g[i] - clear[i]) * m;
        scene.clearColor.set(clear[0], clear[1], clear[2], 1); scene.fogColor.set(clear[0], clear[1], clear[2]);
      }
      scene.fogDensity = biome.fog * 0.55 * (1 + smogK * 2.2 + wetK * 1.2);
      hemi.diffuse.set(...mix(A.hemi, Bp.hemi, kk)); hemi.groundColor.set(...mix(A.ground, Bp.ground, kk));
      hemi.intensity = (A.hi + (Bp.hi - A.hi) * kk) * (1 - 0.3 * smogK - 0.15 * wetK);
      sun.diffuse.set(...mix(A.sun, Bp.sun, kk)); sun.intensity = A.si + (Bp.si - A.si) * kk;
      const a = Math.min(1, Math.max(0, (hour - 6) / 12)) * Math.PI;
      sunDir.set(-Math.cos(a), -Math.max(0.3, Math.sin(a)), 0.35); sun.direction.copyFrom(sunDir);
      const lum = 0.25 + 0.75 * (1 - night);
      if (season !== 'summer') { ps.color2.a = 0.8; if (season === 'winter') { ps.color1.set(lum, lum, lum, 0.9); ps.color2.set(lum * 0.92, lum * 0.96, lum, 0.8); } }

      for (const b of movers) {
        const w = Math.sin(t * 1.5 + b.ph);
        if (b.along === 'z') {
          b.z += b.sp * adt * b.dir; if (b.z > b.max) b.z = b.min; else if (b.z < b.min) b.z = b.max;
          b.node.position.set(b.fixed, -0.04 + w * 0.015, b.z); b.node.rotation.y = b.dir > 0 ? 0 : Math.PI; b.node.rotation.z = w * 0.015;
        } else {
          b.x += b.sp * adt * 0.6; if (b.x > b.max) b.x = b.min;
          b.node.position.set(b.x, -0.05 + w * 0.04, b.z); b.node.rotation.y = Math.PI / 2; b.node.rotation.z = Math.sin(t * 1.2 + b.ph) * 0.05;
        }
      }
      // farol e boias: só à noite; no inverno o mar fica mais agitado
      const nt = night > 0.5;
      beam.setEnabled(nt); if (nt) beam.rotation.y = t * 0.9;
      for (const b of buoys) { b.l.setEnabled(!nt || Math.sin(t * 3 + b.n.position.z) > 0); b.n.position.y = -0.05 + Math.sin(t * 1.4 + b.n.position.z) * 0.04; }
      for (const gl of gulls) {
        const ang = t * gl.sp + gl.ph;
        gl.n.position.set(gl.cx + Math.cos(ang) * gl.r, gl.h + Math.sin(t * 0.8 + gl.ph) * 0.3, gl.cz + Math.sin(ang) * gl.r);
        gl.n.rotation.y = -ang; const f = Math.sin(t * 7 + gl.ph) * 0.5; gl.wl.rotation.z = f; gl.wr.rotation.z = -f;
        gl.n.setEnabled(night < 0.5 && season !== 'winter');
      }
    },
  };
}
