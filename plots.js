// Terrenos: a divisa da sua área aparece como uma linha discreta. Os terrenos à venda só são destacados
// enquanto a ferramenta "Comprar terreno" está selecionada; no resto do tempo a paisagem fica limpa.
import { NCH, CHUNK, DIRS } from './config.js';

const B = BABYLON;

export function createPlots(scene, city) {
  const mat = (r, g, b, a) => { const m = new B.StandardMaterial('plot', scene); m.diffuseColor = new B.Color3(r, g, b); m.emissiveColor = new B.Color3(r, g, b).scale(0.7); m.alpha = a; m.specularColor = B.Color3.Black(); return m; };
  const M = { line: mat(0.96, 0.9, 0.7, 0.45), buy: mat(0.95, 0.72, 0.25, 0.2), other: mat(0.15, 0.17, 0.22, 0.28) };
  let meshes = [], ver = '';
  const add = (m, mt, x, y, z) => { m.position.set(x, y, z); m.material = mt; m.isPickable = false; meshes.push(m); };
  return {
    update(active) {
      const key = `${city.plotsVer}.${city.lvl}.${active ? 1 : 0}`;
      if (key === ver) return; ver = key;
      meshes.forEach(m => m.dispose()); meshes = [];
      const own = (a, b) => a >= 0 && b >= 0 && a < NCH && b < NCH && city.owned[a * NCH + b];
      for (let a = 0; a < NCH; a++) for (let b = 0; b < NCH; b++) {
        const cx = a * CHUNK + CHUNK / 2, cz = b * CHUNK + CHUNK / 2;
        if (own(a, b)) {   // divisa fina nas bordas da área comprada
          for (const [dx, dz] of DIRS) {
            if (own(a + dx, b + dz)) continue;
            const w = dx ? 0.08 : CHUNK, d = dx ? CHUNK : 0.08;
            add(B.MeshBuilder.CreateBox('plotl', { width: w, depth: d, height: 0.03 }, scene), M.line, cx + dx * (CHUNK / 2 - 0.04), 0.04, cz + dz * (CHUNK / 2 - 0.04));
          }
        } else if (active) {   // só ao comprar: destaca os à venda e escurece de leve os demais
          const st = city.plotState(a * NCH + b);
          add(B.MeshBuilder.CreateBox('plotm', { width: CHUNK - 0.1, depth: CHUNK - 0.1, height: 0.03 }, scene), st === 'buy' ? M.buy : M.other, cx, 0.1, cz);
        }
      }
    },
  };
}
