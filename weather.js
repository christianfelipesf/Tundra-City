// Clima visível: chuva e nevasca (partículas que seguem a câmera). Seca e onda de calor não têm partículas.
import { softTexture } from './shapes.js';
const B = BABYLON, V = B.Vector3;

export function createWeather(scene) {
  const ps = new B.ParticleSystem('weather', 2200, scene);
  ps.particleTexture = softTexture(); ps.emitter = new V(0, 18, 0);
  ps.minEmitBox = new V(-30, 0, -30); ps.maxEmitBox = new V(30, 0, 30);
  ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD; ps.updateSpeed = 0.02;
  let kind = null;
  const tune = k => {
    if (k === 'rain') {
      ps.direction1 = new V(-0.15, -1, 0.05); ps.direction2 = new V(-0.05, -1, -0.05); ps.minEmitPower = 14; ps.maxEmitPower = 20; ps.emitRate = 2000;
      ps.minLifeTime = 0.9; ps.maxLifeTime = 1.2; ps.minSize = 0.1; ps.maxSize = 0.16; ps.minScaleY = 6; ps.maxScaleY = 9;
      ps.color1 = new B.Color4(0.75, 0.85, 1, 0.9); ps.color2 = new B.Color4(0.65, 0.78, 1, 0.8); ps.colorDead = new B.Color4(0.6, 0.7, 0.9, 0);
    } else {   // snowstorm
      ps.direction1 = new V(-2.2, -1, 0.6); ps.direction2 = new V(-1.2, -1, -0.6); ps.minEmitPower = 3; ps.maxEmitPower = 5; ps.emitRate = 1400;
      ps.minLifeTime = 5; ps.maxLifeTime = 7; ps.minSize = 0.1; ps.maxSize = 0.22; ps.minScaleY = 1; ps.maxScaleY = 1;
      ps.color1 = new B.Color4(1, 1, 1, 0.95); ps.color2 = new B.Color4(0.9, 0.95, 1, 0.9); ps.colorDead = new B.Color4(1, 1, 1, 0);
    }
  };
  return {
    // k: 'rain' | 'snowstorm' | outro (nada); p: alvo da câmera
    update(k, p) {
      const on = k === 'rain' || k === 'snowstorm';
      if (on) { ps.emitter.set(p.x, 18, p.z); if (k !== kind) tune(k); if (!ps.isStarted()) ps.start(); }
      else if (ps.isStarted()) ps.stop();
      kind = on ? k : null;
    },
    get kind() { return kind; },
  };
}
