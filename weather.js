// Clima visível: chuva e nevasca (partículas que seguem a câmera). Seca e onda de calor não têm partículas.
import { softTexture } from './shapes.js';
const B = BABYLON, V = B.Vector3;

// fio de chuva: traço fino que some na ponta de cima (textura própria, em vez da bolinha macia esticada)
function rainTexture(scene) {
  const t = new B.DynamicTexture('rain', { width: 16, height: 128 }, scene, true), g = t.getContext();
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = gr; g.fillRect(7.2, 0, 1.6, 128); t.hasAlpha = true; t.update(); return t;
}

export function createWeather(scene) {
  const ps = new B.ParticleSystem('weather', 2200, scene);
  ps.particleTexture = softTexture(); ps.emitter = new V(0, 18, 0);
  ps.minEmitBox = new V(-30, 0, -30); ps.maxEmitBox = new V(30, 0, 30);
  ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD; ps.updateSpeed = 0.02;
  const soft = ps.particleTexture, rainTex = rainTexture(scene);
  let kind = null;
  const tune = k => {
    if (k === 'rain') {
      ps.particleTexture = rainTex; ps.billboardMode = B.ParticleSystem.BILLBOARDMODE_STRETCHED;   // o fio acompanha a direção real da queda no mundo, não a vertical da tela
      ps.direction1 = new V(-0.12, -1, 0.03); ps.direction2 = new V(-0.06, -1, -0.03); ps.minEmitPower = 24; ps.maxEmitPower = 30; ps.emitRate = 2300;
      ps.minLifeTime = 0.7; ps.maxLifeTime = 0.9; ps.minSize = 1.1; ps.maxSize = 1.5; ps.minScaleY = 1; ps.maxScaleY = 1;
      ps.color1 = new B.Color4(0.9, 0.95, 1, 1); ps.color2 = new B.Color4(0.8, 0.9, 1, 0.85); ps.colorDead = new B.Color4(0.7, 0.8, 0.95, 0);
    } else {   // snowstorm
      ps.particleTexture = soft; ps.billboardMode = B.ParticleSystem.BILLBOARDMODE_ALL;
      ps.direction1 = new V(-2.2, -1, 0.6); ps.direction2 = new V(-1.2, -1, -0.6); ps.minEmitPower = 3; ps.maxEmitPower = 5; ps.emitRate = 1400;
      ps.minLifeTime = 5; ps.maxLifeTime = 7; ps.minSize = 0.1; ps.maxSize = 0.22; ps.minScaleY = 1; ps.maxScaleY = 1;
      ps.color1 = new B.Color4(1, 1, 1, 0.95); ps.color2 = new B.Color4(0.9, 0.95, 1, 0.9); ps.colorDead = new B.Color4(1, 1, 1, 0);
    }
  };
  return {
    // k: 'rain' | 'snowstorm' | outro (nada); p: alvo da câmera
    update(k, p, off = 30, alpha = 0) {      // off = distância horizontal da câmera ao alvo: a chuva fica só na frente dela (nada de fio gigante colado na lente)
      const on = k === 'rain' || k === 'snowstorm';
      if (on) { const h = Math.max(5, Math.min(28, off * 0.6)), sh = h * 0.8; ps.minEmitBox.set(-h, 0, -h); ps.maxEmitBox.set(h, 0, h); ps.emitter.set(p.x - Math.cos(alpha) * sh, 18, p.z - Math.sin(alpha) * sh);   /* volume deslocado para longe da câmera */ if (k !== kind) tune(k); if (!ps.isStarted()) ps.start(); }
      else if (ps.isStarted()) ps.stop();
      kind = on ? k : null;
    },
    get kind() { return kind; },
  };
}
