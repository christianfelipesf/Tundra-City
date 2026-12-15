// Cenário ao redor da cidade (muda conforme o bioma) + ciclo de dia e noite.
import { SIZE, nightLevel } from './config.js';
import { box, cyl, cone, pyr, sph, softTexture } from './shapes.js';

const B = BABYLON, V = B.Vector3;
const C = (r, g, b) => new B.Color3(r, g, b);
const shoreAt = z => 5 + 2.2 * Math.sin(z * 0.28 + 1) + 1.4 * Math.sin(z * 0.67 + 2);

export function createScenery(scene, biome) {
  const std = (hex, emi = 0) => {
    const m = new B.StandardMaterial('s', scene);
    m.diffuseColor = B.Color3.FromHexString(hex); m.specularColor = B.Color3.Black();
    if (emi) m.emissiveColor = m.diffuseColor.scale(emi); return m;
  };
  scene.clearColor = new B.Color4(...biome.sky.clear, 1);
  scene.fogMode = B.Scene.FOGMODE_EXP2;
  scene.fogColor = C(...biome.sky.clear); scene.fogDensity = biome.fog * 0.55;
  const hemi = new B.HemisphericLight('h', new V(0, 1, 0), scene);
  const sun = new B.DirectionalLight('sun', new V(-0.5, -1, 0.35), scene);

  // chão infinito
  const g = B.MeshBuilder.CreateGround('outer', { width: 500, height: 500 }, scene);
  g.position.set(biome.id === 'coast' ? 250 : SIZE / 2, -0.012, SIZE / 2);   // na costa o chão começa em x=0 (a oeste é mar)
    // na mesma altura do topo dos tiles, sem degrau na divisa do mapa
  const avg = (a, b) => '#' + [1, 3, 5].map(i => Math.round((parseInt(a.slice(i, i + 2), 16) + parseInt(b.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('');
  g.material = std(avg(biome.c.g1, biome.c.g2));   // mesma cor do chão da cidade
  g.isPickable = false;

  // mar (costa): plano grande a oeste, com brilho do sol
  let sea = null;
  if (biome.id === 'coast') {
    sea = B.MeshBuilder.CreateGround('sea', { width: 400, height: 900 }, scene);
    sea.position.set(-200 + 2, -0.1, SIZE / 2); sea.isPickable = false;
    const m = new B.StandardMaterial('sea', scene);
    m.diffuseColor = B.Color3.FromHexString(biome.c.water); m.emissiveColor = m.diffuseColor.scale(0.1);
    m.specularColor = C(0.9, 0.95, 1); m.specularPower = 48; sea.material = m;
  }

  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const outside = (m, R = 60) => {
    for (let n = 0; n < 200; n++) {
      const x = -R + rnd() * (SIZE + 2 * R), z = -R + rnd() * (SIZE + 2 * R);
      if (x < -m || x > SIZE + m || z < -m || z > SIZE + m) {
        if (biome.id === 'coast' && x < SIZE / 2 && x < 0) continue;      // mar
        return [x, z];
      }
    }
    return [SIZE + 30, SIZE + 30];
  };
  const tree = (x, z, k, snowy) => {
    cyl(null, '#5a3d28', 0.18 * k, 0.5 * k, 0.18 * k, x, 0, z);
    cone(null, '#2f6b45', 1.3 * k, 1.0 * k, 1.3 * k, x, 0.4 * k, z);
    cone(null, '#3a7d50', 0.95 * k, 0.9 * k, 0.95 * k, x, 1.0 * k, z);
    if (snowy) cone(null, '#f2f7f7', 0.55 * k, 0.55 * k, 0.55 * k, x, 1.65 * k, z);
  };
  const palm = (x, z, k) => {
    cyl(null, '#8a6a46', 0.14 * k, 1.5 * k, 0.14 * k, x, 0, z);
    for (let i = 0; i < 6; i++) box(null, '#3f9a4a', 0.12 * k, 0.04 * k, 0.8 * k, x + Math.cos(i * 1.05) * 0.3 * k, 1.5 * k, z + Math.sin(i * 1.05) * 0.3 * k, { ry: -i * 1.05 + Math.PI / 2, rx: 0.4 });
  };
  const bush = (x, z, k, hex) => sph(null, hex, 0.8 * k, 0.5 * k, 0.8 * k, x, 0, z);
  const rock = (x, z, k) => sph(null, '#8b867c', 1.1 * k, 0.6 * k, 0.9 * k, x, 0, z, { ry: rnd() * 6 });
  const peak = (x, z, k) => {
    cone(null, '#8b867c', 9 * k, 7 * k, 9 * k, x, -0.2, z);
    cone(null, '#f4f6f8', 4.2 * k, 2.8 * k, 4.2 * k, x, 4.2 * k, z);
  };

  const boats = [];
  if (biome.id === 'coast') {
    for (let i = 0; i < 70 * 3; i++) { const [x, z] = outside(2, 40); if (x > SIZE * 0.45) palm(x, z, 0.8 + rnd() * 0.6); else if (rnd() < 0.1) bush(x, z, 1, '#4f9a45'); }
    for (let i = 0; i < 40 * 3; i++) { const [x, z] = outside(2, 45); if (x > 3) bush(x, z, 0.8 + rnd() * 1.2, '#5fa94c'); }
    for (let i = 0; i < 10; i++) {
      const node = new B.TransformNode('boat');
      box(node, '#f3f3f0', 0.5, 0.25, 1.4, 0, 0, 0); box(node, '#c9402f', 0.52, 0.06, 1.42, 0, 0.2, 0);
      cyl(node, '#8a6a46', 0.05, 1.5, 0.05, 0, 0.25, 0.1); pyr(node, '#ffffff', 0.9, 1.3, 0.1, 0, 0.4, 0.1);
      boats.push({ node, x: -4 - rnd() * 14, z: 4 + rnd() * (SIZE - 8), sp: 0.35 + rnd() * 0.3, ph: rnd() * 6 });
    }
  } else if (biome.id === 'tundra') {
    for (let i = 0; i < 90; i++) { const [x, z] = outside(2.5); bush(x, z, 0.8 + rnd() * 1.2, rnd() < 0.5 ? '#8a8f5f' : '#6f7a52'); }
    for (let i = 0; i < 40; i++) { const [x, z] = outside(2); rock(x, z, 0.8 + rnd() * 1.4); }
    for (let i = 0; i < 25; i++) { const [x, z] = outside(3); sph(null, '#eef3f5', 2 + rnd() * 3, 0.5, 1.6 + rnd() * 2, x, -0.2, z); }
    for (let i = 0; i < 12; i++) { const [x, z] = outside(8); tree(x, z, 1 + rnd() * 0.5, true); }
  } else if (biome.id === 'mountain') {
    for (let i = 0; i < 26; i++) { const [x, z] = outside(9, 90); peak(x, z, 0.9 + rnd() * 1.6); }
    for (let i = 0; i < 70; i++) { const [x, z] = outside(3.5); tree(x, z, 0.9 + rnd() * 0.6, false); }
    for (let i = 0; i < 30; i++) { const [x, z] = outside(2); rock(x, z, 0.8 + rnd() * 1.2); }
  } else {  // neve
    for (let i = 0; i < 90; i++) { const [x, z] = outside(3.5); tree(x, z, 0.9 + rnd() * 0.7, true); }
    for (let i = 0; i < 30; i++) { const [x, z] = outside(3); sph(null, '#ffffff', 3 + rnd() * 4, 0.9, 2 + rnd() * 3, x, -0.4, z); }
    for (let i = 0; i < 16; i++) { const [x, z] = outside(14, 90); peak(x, z, 0.8 + rnd() * 1.2); }
    for (let i = 0; i < 20; i++) { const [x, z] = outside(2); rock(x, z, 0.8 + rnd() * 1.0); }
  }

  // partículas ambientais: nevasca (neve/tundra), brisa de poeira leve (demais)
  const snowy = biome.id === 'snow' || biome.id === 'tundra';
  const ps = new B.ParticleSystem('amb', snowy ? 2600 : 200, scene);
  ps.particleTexture = softTexture(); ps.emitter = new V(0, 16, 0);
  if (snowy) {
    ps.minEmitBox = new V(-34, 0, -34); ps.maxEmitBox = new V(34, 0, 34);
    ps.direction1 = new V(-0.6, -1, 0.2); ps.direction2 = new V(-0.2, -1, -0.2);
    ps.minEmitPower = 1.6; ps.maxEmitPower = 2.6; ps.emitRate = biome.id === 'snow' ? 380 : 120;
    ps.minLifeTime = 6; ps.maxLifeTime = 8; ps.minSize = 0.07; ps.maxSize = 0.17;
    ps.color1 = new B.Color4(1, 1, 1, 0.9); ps.color2 = new B.Color4(0.9, 0.95, 1, 0.8); ps.colorDead = new B.Color4(1, 1, 1, 0);
    ps.preWarmCycles = 120; ps.preWarmStepOffset = 5;
  } else {
    ps.minEmitBox = new V(0, 0, -30); ps.maxEmitBox = new V(0, 3, 30);
    ps.direction1 = new V(1, 0.05, 0.2); ps.direction2 = new V(1, 0.1, -0.2);
    ps.minEmitPower = 1.5; ps.maxEmitPower = 2.5; ps.emitRate = 8; ps.minLifeTime = 10; ps.maxLifeTime = 12;
    ps.minSize = 0.5; ps.maxSize = 1.2;
    ps.color1 = new B.Color4(1, 1, 1, 0.08); ps.color2 = new B.Color4(1, 1, 1, 0.05); ps.colorDead = new B.Color4(1, 1, 1, 0);
    ps.preWarmCycles = 100; ps.preWarmStepOffset = 5;
  }
  ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD; ps.start();

  // ----- ciclo de dia e noite -----
  const P = {
    night: { clear: [0.05, 0.08, 0.2], hemi: [0.55, 0.65, 1], ground: [0.16, 0.18, 0.3], hi: 0.8, sun: [0.55, 0.65, 1], si: 0.32 },
    dawn:  { clear: [0.95, 0.6, 0.5], hemi: [1, 0.78, 0.68], ground: [0.55, 0.45, 0.4], hi: 0.58, sun: [1, 0.68, 0.45], si: 0.55 },
    day:   biome.sky,
    dusk:  { clear: [0.9, 0.48, 0.36], hemi: [1, 0.7, 0.58], ground: [0.5, 0.4, 0.36], hi: 0.52, sun: [1, 0.58, 0.34], si: 0.5 },
  };
  const KF = [[0, 'night'], [5, 'night'], [6.5, 'dawn'], [8.5, 'day'], [17, 'day'], [18.5, 'dusk'], [20.5, 'night'], [24, 'night']];
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const sunDir = new V(-0.5, -1, 0.35);
  let t = 0;

  return {
    update(p, hour = 9, dt = 0.016) {
      t += dt;
      ps.emitter.set(snowy ? p.x : p.x - 30, snowy ? 16 : 0.4, p.z);
      let i = 0; while (i < KF.length - 2 && hour >= KF[i + 1][0]) i++;
      const [h0, n0] = KF[i], [h1, n1] = KF[i + 1], k = (hour - h0) / (h1 - h0), A = P[n0], Bp = P[n1];
      const clear = mix(A.clear, Bp.clear, k);
      scene.clearColor.set(clear[0], clear[1], clear[2], 1); scene.fogColor.set(clear[0], clear[1], clear[2]);
      hemi.diffuse.set(...mix(A.hemi, Bp.hemi, k)); hemi.groundColor.set(...mix(A.ground, Bp.ground, k));
      hemi.intensity = A.hi + (Bp.hi - A.hi) * k;
      sun.diffuse.set(...mix(A.sun, Bp.sun, k)); sun.intensity = A.si + (Bp.si - A.si) * k;
      const a = Math.min(1, Math.max(0, (hour - 6) / 12)) * Math.PI;
      sunDir.set(-Math.cos(a), -Math.max(0.3, Math.sin(a)), 0.35); sun.direction.copyFrom(sunDir);
      const lum = 0.25 + 0.75 * (1 - nightLevel(hour));
      if (snowy) { ps.color1.set(lum, lum, lum, 0.9); ps.color2.set(lum * 0.92, lum * 0.96, lum, 0.8); }
      for (const b of boats) {
        b.x += b.sp * dt * 0.6; if (b.x > 3) b.x = -30;
        b.node.position.set(b.x, -0.05 + Math.sin(t * 1.5 + b.ph) * 0.04, b.z); b.node.rotation.y = Math.PI / 2; b.node.rotation.z = Math.sin(t * 1.2 + b.ph) * 0.05;
      }
    },
  };
}
