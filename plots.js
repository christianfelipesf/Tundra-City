// Terrenos: não há bordas nem marcações na paisagem. Só com a ferramenta "Comprar terreno" os terrenos à venda são destacados.
import { NCH, CHUNK } from './config.js';

const B = BABYLON;

export function createPlots(scene, city) {
  const mat = (r, g, b, a) => { const m = new B.StandardMaterial('plot', scene); m.diffuseColor = new B.Color3(r, g, b); m.emissiveColor = new B.Color3(r, g, b).scale(0.7); m.alpha = a; m.specularColor = B.Color3.Black(); return m; };
  const M = { buy: mat(0.95, 0.72, 0.25, 0.2), other: mat(0.15, 0.17, 0.22, 0.28) };
  let meshes = [], ver = '';
  const add = (m, mt, x, y, z) => { m.position.set(x, y, z); m.material = mt; m.isPickable = false; meshes.push(m); };
  return {
    update(mode) {   // mode: null | 'build' | 'buy'
      const active = mode === 'buy';
      const key = `${city.plotsVer}.${city.lvl}.${mode}`;
      if (key === ver) return; ver = key;
      meshes.forEach(m => m.dispose()); meshes = [];
      const own = (a, b) => a >= 0 && b >= 0 && a < NCH && b < NCH && city.owned[a * NCH + b];
      for (let a = 0; a < NCH; a++) for (let b = 0; b < NCH; b++) {
        const cx = a * CHUNK + CHUNK / 2, cz = b * CHUNK + CHUNK / 2;
        if (own(a, b)) continue;   // sem bordas: o que é seu não tem marcação nenhuma
        if (active) {   // só ao comprar: destaca os à venda e escurece de leve os demais
          const st = city.plotState(a * NCH + b);
          add(B.MeshBuilder.CreateBox('plotm', { width: CHUNK - 0.1, depth: CHUNK - 0.1, height: 0.03 }, scene), st === 'buy' ? M.buy : M.other, cx, 0.1, cz);
        }
      }
    },
  };
}
