// Fundo animado do menu principal: a câmera passeia devagar pela cidade de demonstração, em vários cortes.
const rnd = (a, b) => a + Math.random() * (b - a);
const HOURS = [9, 11.5, 14, 16.5, 18.5, 21];

export function createShowcase(cam, city) {
  const fade = document.getElementById('cutfade');
  const LEN = 18;
  const cen = (() => { const bs = city.buildings; if (!bs.length) return [28, 50]; return [bs.reduce((a, b) => a + b.x, 0) / bs.length, bs.reduce((a, b) => a + b.z, 0) / bs.length]; })();                               // segundos por plano
  let t = LEN, cut = null, lastKind = '', phase = 'run', timer = 0;
  const pick = () => {
    const bs = city.buildings.filter(b => b.kind !== lastKind);
    const b = bs.length ? bs[Math.floor(Math.random() * bs.length)] : null;
    if (b) { lastKind = b.kind; return { x: b.x + 0.5, z: b.z + 0.5 }; }
    return { x: 28, z: 50 };
  };
  const newCut = () => {
    const p = pick(), wide = Math.random() < 0.3;
    cut = { x: p.x, z: p.z, yaw: Math.atan2(p.z - cen[1], p.x - cen[0]) + rnd(-0.8, 0.8),   // câmera por fora, olhando para dentro da cidade
       pitch: wide ? rnd(0.55, 0.75) : rnd(0.42, 0.7), dist: wide ? rnd(19, 25) : rnd(11, 19),
      vx: rnd(-0.14, 0.14), vz: rnd(-0.14, 0.14), dyaw: (Math.random() < 0.5 ? -1 : 1) * rnd(0.012, 0.03), ddist: rnd(-0.18, 0.12) };
    cut.t0 = performance.now(); city.hour = HOURS[Math.floor(Math.random() * HOURS.length)];
  };
  return {
    update(dt) {
      t += dt;
      if (phase === 'run' && t >= LEN - 1.2) { phase = 'out'; fade.style.opacity = 1; timer = 1.3; }
      else if (phase === 'out') { timer -= dt; if (timer <= 0) { newCut(); t = 0; phase = 'in'; fade.style.opacity = 0; timer = 1.2; } }
      else if (phase === 'in') { timer -= dt; if (timer <= 0) phase = 'run'; }
      if (!cut) { newCut(); t = 0; phase = 'run'; fade.style.opacity = 0; }
      // movimento calculado pelo relógio (e não somando dt): se um quadro atrasar, a câmera continua no lugar certo, sem soluços
      const e = (performance.now() - cut.t0) / 1000;
      cam.setView({ x: cut.x + cut.vx * e, z: cut.z + cut.vz * e, yaw: cut.yaw + cut.dyaw * e, pitch: cut.pitch, dist: Math.max(9, cut.dist + cut.ddist * e) });
    },
  };
}
