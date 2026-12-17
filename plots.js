// Terrenos: não há bordas nem marcações na paisagem. Só com a ferramenta "Comprar terreno" os terrenos à venda são destacados.
import { NCH, CHUNK, SIZE, TOOL } from './config.js';

const B = BABYLON;

export function createPlots(scene, city) {
  const mat = (r, g, b, a) => { const m = new B.StandardMaterial('plot', scene); m.diffuseColor = new B.Color3(r, g, b); m.emissiveColor = new B.Color3(r, g, b).scale(0.7); m.alpha = a; m.specularColor = B.Color3.Black(); return m; };
  const M = { buy: mat(0.95, 0.72, 0.25, 0.2), other: mat(0.15, 0.17, 0.22, 0.28) };
  let meshes = [], ver = '';
  const add = (m, mt, x, y, z) => { m.position.set(x, y, z); m.material = mt; m.isPickable = false; meshes.push(m); };
  // pontos onde a ferramenta atual pode ser construída (só para obras que dependem do terreno: água, recurso, praia, morro)
  let spots = [], spotKey = '', spotSrc = null, spotMat = null;
  const needsTerrain = d => d && d.type === 'bld' && (d.needsWater || d.needsShore || d.needsRes || d.needsBeach || d.needsHill);
  return {
    spots(toolId) {
      const d = toolId ? TOOL[toolId] : null, on = needsTerrain(d);
      const key = on ? `${toolId}|${city.plotsVer}|${city.buildings.length}` : '';
      if (key === spotKey) return; spotKey = key;
      spots.forEach(m => m.dispose()); spots = [];
      if (!on) return;
      if (!spotSrc) {
        spotSrc = B.MeshBuilder.CreateGround('spot', { width: 0.86, height: 0.86 }, scene); spotSrc.isVisible = false; spotSrc.isPickable = false;
        spotMat = new B.StandardMaterial('spotm', scene); spotMat.diffuseColor = new B.Color3(0.2, 0.9, 0.35); spotMat.emissiveColor = new B.Color3(0.2, 0.9, 0.35); spotMat.alpha = 0.45; spotMat.disableLighting = true; spotMat.zOffset = -3; spotSrc.material = spotMat;
      }
      let n = 0;
      for (let x = 0; x < SIZE && n < 900; x++) for (let z = 0; z < SIZE && n < 900; z++) {
        const r = city.canPlace(toolId, x, z);
        if (r.ok || (r.cost !== undefined && !r.silent)) { const i = spotSrc.createInstance('s'); i.position.set(x + 0.5, city.w.yOf(x, z) + 0.08, z + 0.5); i.isPickable = false; spots.push(i); n++; }
      }
    },
    update(mode) {   // mode: null | 'build' | 'buy'
      const active = mode === 'buy';
      const key = `${city.plotsVer}.${mode}`;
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
