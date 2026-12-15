// ARQUIVO: cenários que saíram do jogo (tundra, montanha e neve).
// Nada daqui é importado pelo jogo. Para reativar um cenário: copie a entrada para BIOMES em config.js,
// adapte a função blockOf em world.js (veja `blockOfArquivado` abaixo) e reponha o seletor de cenário na tela inicial.
export const BIOMES_ARQUIVADOS = {
  tundra: {
    id: 'tundra', start: [1, 1], icon: '🌾', name: 'Tundra', blurb: 'Planície fria e ventosa, com lagos congelados. Aquecer custa mais energia.',
    mods: { road: 1, power: 1.2, wind: 1.3, upkeep: 1.1 }, fog: 0.008,
    c: { g1: '#a5a78b', g2: '#9d9f84', beach: '#b8b79c', water: '#4f86b8', ice: '#b5d8ea', rock: '#8a877f', outer: '#9a9c80', border: '#c7c2a8',
      zoneR: '#bfd882', zoneC: '#8dbddb', zoneI: '#c6a67f', lot: '#bdb7a0', grass: '#76a44f' },
    sky: { clear: [0.74, 0.8, 0.85], hemi: [0.92, 0.95, 1], ground: [0.5, 0.5, 0.45], hi: 0.6, sun: [1, 0.97, 0.9], si: 0.8 },
  },
  mountain: {
    id: 'mountain', start: [1, 1], icon: '⛰️', name: 'Montanha', blurb: 'Vale entre montanhas: pouco espaço e estradas 30% mais caras, mas muito vento.',
    mods: { road: 1.3, power: 1, wind: 1.6, upkeep: 1.05 }, fog: 0.007,
    c: { g1: '#97a176', g2: '#909a70', beach: '#b4b293', water: '#3f86c8', ice: '#b5d8ea', rock: '#86817a', outer: '#8a946b', border: '#b8b296',
      zoneR: '#c0d97f', zoneC: '#8ec3e0', zoneI: '#c8a880', lot: '#bab39b', grass: '#6aa148' },
    sky: { clear: [0.6, 0.78, 0.93], hemi: [1, 0.97, 0.9], ground: [0.5, 0.55, 0.45], hi: 0.62, sun: [1, 0.95, 0.85], si: 0.88 },
  },
  snow: {
    id: 'snow', start: [1, 1], icon: '❄️', name: 'Neve', blurb: 'Inverno rigoroso: aquecimento gasta 50% mais energia e a manutenção é mais cara. Nevasca constante.',
    mods: { road: 1.15, power: 1.5, wind: 1.2, upkeep: 1.25 }, fog: 0.009,
    c: { g1: '#dde6ee', g2: '#cfdbe6', beach: '#c7d5e1', water: '#4a85c0', ice: '#a9d2ea', rock: '#8e8a86', outer: '#dfe8f0', border: '#aebccb',
      zoneR: '#a6d58a', zoneC: '#8bb9e3', zoneI: '#d3b48c', lot: '#cfcfd0', grass: '#7fb85c' },
    sky: { clear: [0.72, 0.8, 0.9], hemi: [0.92, 0.96, 1], ground: [0.55, 0.62, 0.75], hi: 0.55, sun: [1, 0.97, 0.92], si: 0.62 },
  },
};

// Terreno bloqueado de cada bioma: 'water' | 'ice' | 'rock' | 'tree' | null
// O mundo tem 3x3 áreas; cada área repete o desenho do mapa inicial, espelhado para variar.
export function blockOfArquivado(id, x, z) {
  const ax = Math.floor(x / AREA), az = Math.floor(z / AREA);
  let lx = x - ax * AREA, lz = z - az * AREA;
  if ((ax + az) % 2 === 1) lx = AREA - 1 - lx;
  if (ax === 2) lz = AREA - 1 - lz;
  const near = Math.abs(lx - 18) < 5 && Math.abs(lz - 18) < 5;   // centro de cada área sempre livre
  if (id === 'coast') return x < shoreAt(z) ? 'water' : null;
  if (id === 'tundra') {
    if (Math.hypot(lx - 25, lz - 9) < 3.3 || Math.hypot(lx - 9, lz - 26) < 2.8) return 'ice';
    return !near && hash(x, z, 3) > 0.975 ? 'rock' : null;
  }
  if (id === 'mountain') {
    if (z > SIZE - 7 + 2.5 * Math.sin(x * 0.4) || x > SIZE - 5 + 2 * Math.sin(z * 0.5 + 1) || z < 2 + 1.5 * Math.sin(x * 0.5) || x < 1.5 + 1.5 * Math.sin(z * 0.45)) return 'rock';
    if (Math.hypot(lx - 9, lz - 10) < 2.6) return 'water';
    const ridge = Math.sin(x * 0.31) + Math.sin(z * 0.27 + 2) + Math.sin((x + z) * 0.17);
    if (!near && (ax !== 1 || az !== 1) && ridge > 2.05) return 'rock';
    return !near && hash(x, z, 5) > 0.985 ? 'rock' : null;
  }
  if (id === 'snow') {
    if (Math.hypot(lx - 27, lz - 25) < 3 || Math.hypot(lx - 8, lz - 8) < 2.4) return 'ice';
    const v = Math.sin(x * 0.5) + Math.sin(z * 0.45 + 1) + Math.sin((x + z) * 0.3);
    return !near && v > 1.55 ? 'tree' : null;
  }
  return null;
}


