// Terrenos à venda: o que ainda não é seu fica escurecido; os que dá para comprar agora ficam dourados.
import { NCH, CHUNK } from './config.js';

const B = BABYLON;

export function createPlots(scene, city) {
  const mat = (r, g, b, a) => { const m = new B.StandardMaterial('plot', scene); m.diffuseColor = new B.Color3(r, g, b); m.emissiveColor = new B.Color3(r, g, b).scale(0.6); m.alpha = a; m.specularColor = B.Color3.Black(); return m; };
  const M = { far: mat(0.12, 0.14, 0.2, 0.62), empty: mat(0.12, 0.14, 0.2, 0.62), cap: mat(0.35, 0.2, 0.15, 0.55), buy: mat(0.95, 0.7, 0.2, 0.34) };
  const meshes = new Array(NCH * NCH).fill(null), state = new Array(NCH * NCH).fill('');
  let ver = -1;
  return {
    update() {
      const key = city.plotsVer * 1000 + city.lvl;
      if (key === ver) return; ver = key;
      for (let ci = 0; ci < NCH * NCH; ci++) {
        const st = city.plotState(ci);
        if (st === state[ci]) continue;
        state[ci] = st; meshes[ci]?.dispose(); meshes[ci] = null;
        if (st === 'own') continue;
        const m = B.MeshBuilder.CreateBox('plotm', { width: CHUNK - 0.05, depth: CHUNK - 0.05, height: 0.04 }, scene);
        m.position.set(Math.floor(ci / NCH) * CHUNK + CHUNK / 2, 0.1, (ci % NCH) * CHUNK + CHUNK / 2);
        m.material = M[st]; m.isPickable = false; meshes[ci] = m;
      }
    },
    refresh() { ver = -1; },
  };
}
