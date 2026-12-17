// Câmera orbital: girar (Q/E, botão direito ou botões), inclinar, zoom (roda) e mover (WASD/setas).
import { SIZE } from './config.js';

const B = BABYLON;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function setupCamera(scene, canvas, center = [SIZE / 2, SIZE / 2]) {
  const cam = new B.ArcRotateCamera('cam', 0, 1, 30, new B.Vector3(center[0], 0, center[1]), scene);
  cam.inputs.clear(); cam.minZ = 0.1; cam.maxZ = 500; cam.fov = 0.75;
  const s = { yaw: -Math.PI / 4, pitch: 0.95, dist: 32, tx: center[0], tz: center[1] };
  if (canvas.clientHeight > canvas.clientWidth) s.dist = 62;   // celular em pé: afasta para caber o mapa
  const t = { ...s }; // alvos suavizados
  const keys = {}, edge = { x: 0, z: 0 };
  window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  canvas.addEventListener('wheel', e => { t.dist = clamp(t.dist * (1 + Math.sign(e.deltaY) * 0.1), 9, 170); e.preventDefault(); }, { passive: false });

  const api = {
    target: cam.target,
    rotate(a) { t.yaw += a; },
    setEdge(x, z) { edge.x = x; edge.z = z; },   // rolagem pelas bordas da tela (mouse)
    setView(v) { for (const [k, key] of [['x', 'tx'], ['z', 'tz'], ['yaw', 'yaw'], ['pitch', 'pitch'], ['dist', 'dist']]) if (v[k] != null) { t[key] = s[key] = v[k]; } },   // corte seco (sem suavizar)
    focus(x, z) { t.tx = s.tx = x; t.tz = s.tz = z; },
    tilt(a) { t.pitch = clamp(t.pitch + a, 0.35, 1.3); },
    zoom(f) { t.dist = clamp(t.dist * f, 9, 170); },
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
      if (keys['+'] || keys['=']) t.dist = clamp(t.dist * (1 - dt), 9, 170);
      if (keys['-']) t.dist = clamp(t.dist * (1 + dt), 9, 170);
      // movimento relativo ao ângulo da câmera
      const mx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + edge.x;
      const mz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) + edge.z;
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
