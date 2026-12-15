// Câmera orbital: girar (Q/E, botão direito ou botões), inclinar, zoom (roda) e mover (WASD/setas).
import { SIZE } from './config.js';

const B = BABYLON;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function setupCamera(scene, canvas) {
  const cam = new B.ArcRotateCamera('cam', 0, 1, 30, new B.Vector3(SIZE / 2, 0, SIZE / 2), scene);
  cam.inputs.clear(); cam.minZ = 0.1; cam.maxZ = 500; cam.fov = 0.75;
  const s = { yaw: -Math.PI / 4, pitch: 0.95, dist: 32, tx: SIZE / 2, tz: SIZE / 2 };
  if (canvas.clientHeight > canvas.clientWidth) s.dist = 62;   // celular em pé: afasta para caber o mapa
  const t = { ...s }; // alvos suavizados
  const keys = {};
  window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  canvas.addEventListener('wheel', e => { t.dist = clamp(t.dist * (1 + Math.sign(e.deltaY) * 0.1), 9, 70); e.preventDefault(); }, { passive: false });

  const api = {
    target: cam.target,
    rotate(a) { t.yaw += a; },
    tilt(a) { t.pitch = clamp(t.pitch + a, 0.35, 1.3); },
    zoom(f) { t.dist = clamp(t.dist * f, 9, 70); },
    drag(dx, dy) { t.yaw -= dx * 0.008; t.pitch = clamp(t.pitch - dy * 0.006, 0.35, 1.3); s.yaw = t.yaw; s.pitch = t.pitch; },
    panDrag(dx, dy) {
      const k = s.dist * 0.0016, fx = -Math.cos(s.yaw), fz = -Math.sin(s.yaw), rx = fz, rz = -fx;
      t.tx = clamp(t.tx - rx * dx * k + fx * dy * k, 0, SIZE); t.tz = clamp(t.tz - rz * dx * k + fz * dy * k, 0, SIZE);
      s.tx = t.tx; s.tz = t.tz;
    },
    update(dt) {
      const rot = (keys.e ? 1 : 0) - (keys.q ? 1 : 0);
      t.yaw += rot * 1.6 * dt;
      t.pitch = clamp(t.pitch + ((keys.r ? 1 : 0) - (keys.f ? 1 : 0)) * dt, 0.35, 1.3);
      if (keys['+'] || keys['=']) t.dist = clamp(t.dist * (1 - dt), 9, 70);
      if (keys['-']) t.dist = clamp(t.dist * (1 + dt), 9, 70);
      // movimento relativo ao ângulo da câmera
      const mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      const mz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
      if (mx || mz) {
        const fx = -Math.cos(s.yaw), fz = -Math.sin(s.yaw);   // frente (câmera → alvo)
        const rx = fz, rz = -fx, sp = (keys.shift ? 2 : 1) * s.dist * 0.9 * dt;
        t.tx = clamp(t.tx + (fx * mz + rx * mx) * sp, 0, SIZE); t.tz = clamp(t.tz + (fz * mz + rz * mx) * sp, 0, SIZE);
      }
      const k = Math.min(1, dt * 9);
      for (const key of ['yaw', 'pitch', 'dist', 'tx', 'tz']) s[key] += (t[key] - s[key]) * k;
      cam.alpha = s.yaw; cam.beta = s.pitch; cam.radius = s.dist;
      cam.target.set(s.tx, 0, s.tz);
    },
  };
  return api;
}
