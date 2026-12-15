// Deserto ao redor da cidade: areia, dunas, cactos, pedras, névoa quente e poeira ao vento.
import { SIZE, nightLevel } from './config.js';

const V = BABYLON.Vector3;
const C = (r, g, b) => new BABYLON.Color3(r, g, b);

export function createDesert(scene) {
  const std = (r, g, b) => {
    const m = new BABYLON.StandardMaterial('s', scene);
    m.diffuseColor = C(r, g, b); m.specularColor = BABYLON.Color3.Black(); return m;
  };
  scene.clearColor = new BABYLON.Color4(0.98, 0.8, 0.5, 1);
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogColor = C(0.95, 0.78, 0.5); scene.fogDensity = 0.0085;
  const hemi = new BABYLON.HemisphericLight('h', new V(0, 1, 0), scene);
  hemi.diffuse = C(1, 0.93, 0.75); hemi.groundColor = C(0.75, 0.55, 0.3); hemi.intensity = 0.55;
  const sun = new BABYLON.DirectionalLight('sun', new V(-0.5, -1, 0.35), scene);
  sun.diffuse = C(1, 0.88, 0.6); sun.intensity = 0.85;

  const g = BABYLON.MeshBuilder.CreateGround('sand', { width: 400, height: 400 }, scene);
  g.position.set(SIZE / 2, -0.12, SIZE / 2); g.material = std(0.82, 0.66, 0.4); g.isPickable = false;

  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const outside = (m, R = 55) => {
    for (;;) {
      const x = -R + rnd() * (SIZE + 2 * R), z = -R + rnd() * (SIZE + 2 * R);
      if (x < -m || x > SIZE + m || z < -m || z > SIZE + m) return [x, z];
    }
  };
  const hide = mesh => { mesh.isVisible = false; mesh.isPickable = false; return mesh; };

  const dune = hide(BABYLON.MeshBuilder.CreateSphere('dune', { diameter: 1 }, scene));
  dune.material = std(0.88, 0.72, 0.45);
  for (let i = 0; i < 26; i++) {
    const [x, z] = outside(14, 70), d = dune.createInstance('d' + i);
    d.position.set(x, -0.4, z); d.scaling.set(8 + rnd() * 12, 1.5 + rnd() * 2, 6 + rnd() * 9);
  }
  const gm = std(0.25, 0.5, 0.25), mk = (d, h, x, y) => {
    const c = BABYLON.MeshBuilder.CreateCylinder('c', { diameter: d, height: h }, scene);
    c.position.set(x, y, 0); c.material = gm; return c;
  };
  const cactus = hide(BABYLON.Mesh.MergeMeshes([mk(0.35, 1.4, 0, 0.7), mk(0.2, 0.5, 0.3, 0.8), mk(0.2, 0.5, -0.3, 0.6)], true));
  for (let i = 0; i < 45; i++) {
    const [x, z] = outside(3), c = cactus.createInstance('k' + i);
    c.position.set(x, 0, z); c.rotation.y = rnd() * 6; c.scaling.setAll(0.8 + rnd() * 0.6);
  }
  const rock = hide(BABYLON.MeshBuilder.CreateSphere('rock', { diameter: 1, segments: 4 }, scene));
  rock.material = std(0.55, 0.42, 0.3);
  for (let i = 0; i < 50; i++) {
    const [x, z] = outside(1.5), r = rock.createInstance('r' + i), k = 0.6 + rnd() * 0.9;
    r.position.set(x, 0.05, z); r.scaling.set(k, k * 0.55, k * 0.8); r.rotation.y = rnd() * 6;
  }

  // poeira soprada pelo vento
  const tex = new BABYLON.DynamicTexture('dust', 64, scene, false);
  const ctx = tex.getContext(), gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 64); tex.hasAlpha = true; tex.update();
  const ps = new BABYLON.ParticleSystem('dust', 300, scene);
  ps.particleTexture = tex; ps.emitter = new V(0, 0.2, 0);
  ps.minEmitBox = new V(0, 0, -26); ps.maxEmitBox = new V(0, 3, 26);
  ps.direction1 = new V(1, 0.05, 0.2); ps.direction2 = new V(1, 0.15, -0.2);
  ps.minEmitPower = 3; ps.maxEmitPower = 5; ps.emitRate = 30;
  ps.minLifeTime = 10; ps.maxLifeTime = 12; ps.minSize = 0.6; ps.maxSize = 1.6;
  ps.color1 = new BABYLON.Color4(0.95, 0.82, 0.6, 0.3); ps.color2 = new BABYLON.Color4(0.9, 0.75, 0.5, 0.2);
  ps.colorDead = new BABYLON.Color4(0.9, 0.8, 0.6, 0);
  ps.preWarmCycles = 200; ps.preWarmStepOffset = 5;
  ps.blendMode = BABYLON.ParticleSystem.BLENDMODE_STANDARD;
  ps.start();

  // ----- ciclo de dia e noite: interpolação entre "paletas" ao longo das horas -----
  const P = {
    night: { clear: [0.05, 0.08, 0.2], hemi: [0.55, 0.65, 1], ground: [0.16, 0.18, 0.3], hi: 0.8, sun: [0.55, 0.65, 1], si: 0.32 },
    dawn:  { clear: [0.95, 0.6, 0.45], hemi: [1, 0.78, 0.65], ground: [0.6, 0.45, 0.35], hi: 0.55, sun: [1, 0.65, 0.4], si: 0.55 },
    day:   { clear: [0.98, 0.8, 0.5], hemi: [1, 0.93, 0.75], ground: [0.75, 0.55, 0.3], hi: 0.55, sun: [1, 0.88, 0.6], si: 0.85 },
    dusk:  { clear: [0.9, 0.45, 0.3], hemi: [1, 0.7, 0.55], ground: [0.55, 0.38, 0.3], hi: 0.5, sun: [1, 0.55, 0.3], si: 0.5 },
  };
  const KF = [[0, 'night'], [5, 'night'], [6.5, 'dawn'], [8.5, 'day'], [17, 'day'], [18.5, 'dusk'], [20.5, 'night'], [24, 'night']];
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const sunDir = new V(-0.5, -1, 0.35);
  const dustBase = [[0.95, 0.82, 0.6, 0.3], [0.9, 0.75, 0.5, 0.2]];

  return {
    update(p, hour = 9) {
      ps.emitter.set(p.x - 28, 0.2, p.z);
      let i = 0; while (i < KF.length - 2 && hour >= KF[i + 1][0]) i++;
      const [h0, n0] = KF[i], [h1, n1] = KF[i + 1], k = (hour - h0) / (h1 - h0), A = P[n0], Bp = P[n1];
      const clear = mix(A.clear, Bp.clear, k);
      scene.clearColor.set(clear[0], clear[1], clear[2], 1); scene.fogColor.set(clear[0] * 0.97, clear[1] * 0.97, clear[2] * 0.97);
      hemi.diffuse.set(...mix(A.hemi, Bp.hemi, k)); hemi.groundColor.set(...mix(A.ground, Bp.ground, k));
      hemi.intensity = A.hi + (Bp.hi - A.hi) * k;
      sun.diffuse.set(...mix(A.sun, Bp.sun, k)); sun.intensity = A.si + (Bp.si - A.si) * k;
      const a = Math.min(1, Math.max(0, (hour - 6) / 12)) * Math.PI;   // sol nasce a leste e se põe a oeste
      sunDir.set(-Math.cos(a), -Math.max(0.3, Math.sin(a)), 0.35); sun.direction.copyFrom(sunDir);
      const lum = 0.2 + 0.8 * (1 - nightLevel(hour));
      ps.color1.set(dustBase[0][0] * lum, dustBase[0][1] * lum, dustBase[0][2] * lum, dustBase[0][3] * lum * lum);
      ps.color2.set(dustBase[1][0] * lum, dustBase[1][1] * lum, dustBase[1][2] * lum, dustBase[1][3] * lum * lum);
    },
  };
}
