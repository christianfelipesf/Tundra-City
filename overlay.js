// Mapa de cobertura: pinta no chão onde a fiação / os canos chegam e quais prédios ficaram sem serviço.
import { SIZE } from './config.js';
import { box } from './shapes.js';

const COLORS = {
  pole: { 1: '#ffe14a', 2: '#9aa0a8', 3: '#ff3b30' },
  pipe: { 1: '#38b6ff', 2: '#9aa0a8', 3: '#ff3b30' },
  sewer: { 1: '#b07a3a', 2: '#9aa0a8', 3: '#ff3b30' },
  traffic: { 1: '#46d36b', 2: '#ffd23d', 3: '#ff3b30' },
};

export function createOverlay() {
  const cur = new Array(SIZE * SIZE).fill(null);
  let layer = null;
  const clear = () => { for (let i = 0; i < cur.length; i++) if (cur[i]) { cur[i].m.dispose(); cur[i] = null; } };
  return {
    update(city, want) {
      if (want !== layer) { clear(); layer = want; }
      if (!layer) return;
      const st = city.coverage(layer);
      for (let i = 0; i < st.length; i++) {
        const s = st[i];
        if ((cur[i]?.s || 0) === s) continue;
        cur[i]?.m.dispose(); cur[i] = null;
        if (!s) continue;
        const x = Math.floor(i / SIZE), z = i % SIZE;
        const m = box(null, COLORS[layer][s], 0.94, 0.02, 0.94, x + 0.5, 0.045 + city.w.yOf(x, z), z + 0.5, { alpha: s === 3 ? 0.62 : 0.4, emi: 0.8 });
        cur[i] = { s, m };
      }
    },
  };
}
