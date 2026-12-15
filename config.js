// ===== Tundra City — configuração e dados do jogo =====
export const AREA = 36;            // cada área à venda é um quadrado AREA x AREA
export const NCH = 3;              // áreas por lado (3x3 = 9 áreas)
export const SIZE = AREA * NCH;    // mundo SIZE x SIZE (108 x 108)
export const STEP = 0.5;           // segundos por passo da simulação (a 1x)
export const MONTH_STEPS = 30;     // passos por mês (15 s a 1x)
export const START_MONEY = 5000;
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const BANKRUPT = -2500;     // abaixo disso a cidade quebra (fim de jogo)

// Estradas são MUITO caras no começo e ficam mais baratas conforme a cidade cresce.
export const roadMult = pop => Math.max(1, 3 - pop / 150);

export const DAY_SECONDS = 160;   // segundos reais por dia a 1x
// 0 = dia, 1 = noite (h = hora 0-24)
export const nightLevel = h => (h < 5 || h >= 20.5 ? 1 : h < 6.5 ? 1 - (h - 5) / 1.5 : h < 18 ? 0 : (h - 18) / 2.5);

// ---------- Biomas ----------
// mods: road = custo de estrada · power = consumo de energia · wind = produção eólica · upkeep = manutenção
export const BIOMES = {
  coast: {
    id: 'coast', start: [0, 1], icon: '🏖️', name: 'Costeira', blurb: 'Cidade litorânea com o mar a oeste. É o cenário equilibrado.',
    mods: { road: 1, power: 1, wind: 1.3, upkeep: 1 }, fog: 0.0065,
    c: { g1: '#8fb465', g2: '#88ad5f', beach: '#e6d8a6', water: '#2f7bc0', ice: '#b5d8ea', rock: '#8c877b', outer: '#86a95c', border: '#d8c89a',
      zoneR: '#c9df86', zoneC: '#8ccae8', zoneI: '#c9ab82', lot: '#c3b8a0', grass: '#6fae4a' },
    sky: { clear: [0.56, 0.79, 0.96], hemi: [1, 0.98, 0.92], ground: [0.52, 0.6, 0.48], hi: 0.62, sun: [1, 0.96, 0.86], si: 0.92 },
  },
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

// Dados dos prédios que nascem sozinhos nas zonas (índice = nível)
export const HOUSE = { cap: [0, 4, 10, 24, 60, 130], use: [0, 1, 2, 4, 8, 15], water: [0, 1, 2, 4, 7, 12] };
export const SHOP = { cap: [0, 10, 26, 55, 110, 200], jobs: [0, 5, 13, 30, 60, 110], use: [0, 2, 4, 8, 14, 24], water: [0, 1, 2, 3, 5, 8], income: [0, 32, 95, 230, 450, 800] };
export const FACTORY = { jobs: [0, 8, 20, 40], use: [0, 3, 6, 10], water: [0, 2, 4, 6], income: [0, 52, 150, 340] };
export const INCOME_PER_PERSON = 3.0;
export const MAX_LEVEL = { house: 5, shop: 5, factory: 3 };

// ---------- Ruas: 3 níveis ----------
export const ROAD_TIER = { dirt: 1, paved: 2, avenue: 3 };
export const ROAD_NAME = { dirt: 'Estrada de terra', paved: 'Asfalto', avenue: 'Avenida' };
export const ROAD_CAP = { dirt: 7, paved: 18, avenue: 46 };   // viagens que a rua aguenta antes de congestionar

// ---------- Áreas à venda: grandes regiões, cada uma do tamanho do mapa inicial ----------
export const CHUNK = AREA;
export const MAX_PLOTS = [1, 2, 3, 4, 5, 6, 8, 9];   // áreas permitidas em cada nível da cidade
export const plotPrice = n => Math.round((4000 + 3000 * (n - 1) + 800 * (n - 1) ** 2) / 100) * 100;   // preço da próxima área, tendo n

// População mínima de cada nível da cidade (metas em progress.js). Níveis 1..8
export const LEVEL_POP = [0, 30, 100, 250, 500, 900, 1500, 2500];
// nível da cidade necessário para uma ferramenta (pela população antiga de desbloqueio)
export const levelNeeded = unlock => { const i = LEVEL_POP.findIndex(p => p >= unlock); return i < 0 ? LEVEL_POP.length : i + 1; };

// ---------- Categorias do menu de construção ----------
export const CATS = [
  { id: 'land', icon: '🗺️', name: 'Áreas' },
  { id: 'roads', icon: '🛣️', name: 'Ruas' },
  { id: 'zones', icon: '🏘️', name: 'Zonas' },
  { id: 'power', icon: '⚡', name: 'Energia' },
  { id: 'water', icon: '💧', name: 'Água' },
  { id: 'services', icon: '🏛️', name: 'Serviços' },
  { id: 'trash', icon: '🗑️', name: 'Lixo' },
  { id: 'demolish', icon: '🧨', name: 'Demolir' },
];

// unlock = população necessária · power = MW produzidos · use = MW consumidos · wsupply/wuse = água
// radius = alcance · fleet = veículos do prédio (bombeiro/polícia/lixo)
export const TOOLS = [
  { id: 'buy', cat: 'land', type: 'buy', icon: '🗺️', name: 'Comprar área', cost: 0, unlock: 0,
    desc: 'Compra uma área enorme (36×36 casas, do tamanho do mapa inicial) ao lado da região que você já tem. O preço sobe a cada compra e o limite aumenta com o nível da cidade.' },
  { id: 'dirt', cat: 'roads', type: 'road', road: 'dirt', icon: '🟫', name: 'Estrada de terra', cost: 10, unlock: 0, upkeep: 0.5,
    desc: 'Barata, mas levanta poeira e limita os prédios ao nível 1.' },
  { id: 'paved', cat: 'roads', type: 'road', road: 'paved', icon: '🛣️', name: 'Asfalto', cost: 30, unlock: 30, upkeep: 1.5,
    desc: 'Cara. Libera prédios de nível 2 e 3 (a avenida libera 4 e 5), deixa o povo feliz e os veículos andam mais rápido. Pode ser colocado sobre a terra.' },
  { id: 'avenue', cat: 'roads', type: 'road', road: 'avenue', icon: '🛤️', name: 'Avenida', cost: 90, unlock: 450, upkeep: 4,
    desc: 'Rua larga com canteiro central e postes de luz: aguenta 2,5× mais trânsito que o asfalto. Libera prédios de nível 4 e 5 (arranha-céus). Pode ser colocada sobre terra ou asfalto.' },

  { id: 'res', cat: 'zones', type: 'zone', zone: 'res', icon: '🏠', name: 'Zona residencial', cost: 20, unlock: 0,
    desc: 'Casas nascem devagar ao lado de uma estrada, com fiação e canos por perto.' },
  { id: 'com', cat: 'zones', type: 'zone', zone: 'com', icon: '🏪', name: 'Zona comercial', cost: 35, unlock: 0,
    desc: 'Lojas dão empregos e atendem os moradores próximos.' },
  { id: 'ind', cat: 'zones', type: 'zone', zone: 'ind', icon: '🏗️', name: 'Zona industrial', cost: 45, unlock: 20, radius: 6,
    desc: 'Fábricas: muitos empregos e dinheiro, mas barulho e cheiro num raio de 6 casas. Mantenha longe de casas e lojas! Pegam fogo mais fácil.' },

  { id: 'pole', cat: 'power', type: 'line', layer: 'pole', icon: '🔌', name: 'Fiação elétrica', cost: 30, unlock: 0, upkeep: 0.7,
    desc: 'Poste + fio. Liga usinas aos prédios: um prédio recebe energia se houver poste colado nele. Os postes se ligam a até 2 casas de distância.' },
  { id: 'coal', cat: 'power', type: 'bld', kind: 'coal', icon: '🏭', name: 'Usina a carvão', cost: 800, unlock: 0, power: 30, jobs: 6, upkeep: 35, radius: 7, noRoad: true,
    desc: '+30 MW. Barata, mas solta fumaça num raio de 7 casas. Ligue-a com fiação.' },
  { id: 'wind', cat: 'power', type: 'bld', kind: 'wind', icon: '🌬️', name: 'Usina eólica', cost: 600, unlock: 120, power: 12, jobs: 2, upkeep: 8, noRoad: true,
    desc: '+12 MW limpos (rende mais em locais ventosos). Ligue-a com fiação.' },
  { id: 'solar', cat: 'power', type: 'bld', kind: 'solar', icon: '☀️', name: 'Usina solar', cost: 1600, unlock: 450, power: 22, jobs: 2, upkeep: 10, noRoad: true,
    desc: '+22 MW limpos e baratos de manter. Ligue-a com fiação.' },

  { id: 'pipe', cat: 'water', type: 'line', layer: 'pipe', icon: '🚰', name: 'Encanamento', cost: 20, unlock: 0, upkeep: 0.4,
    desc: 'Cano subterrâneo. Leva água do poço aos prédios: um prédio recebe água se houver cano colado nele.' },
  { id: 'well', cat: 'water', type: 'bld', kind: 'well', icon: '⛲', name: 'Poço artesiano', cost: 650, unlock: 0, wsupply: 40, use: 3, jobs: 2, upkeep: 14, noRoad: true,
    desc: '+40 de água. A bomba usa 3 MW: ligue-a na fiação. Leve a água com canos.' },

  { id: 'park', cat: 'services', type: 'bld', kind: 'park', icon: '🌳', name: 'Parque', cost: 150, unlock: 60, radius: 6, upkeep: 8, noRoad: true,
    desc: 'Atende moradores num raio de 6 casas.' },
  { id: 'fire', cat: 'services', type: 'bld', kind: 'fire', icon: '🚒', name: 'Bombeiros', cost: 1000, unlock: 100, radius: 10, use: 4, wuse: 2, jobs: 6, upkeep: 45, fleet: 2,
    desc: 'Quando um prédio pega fogo, o caminhão sai daqui e vai apagar. Sem bombeiro, o prédio queima até desabar e o fogo se espalha. Precisa de estrada, energia e água.' },
  { id: 'police', cat: 'services', type: 'bld', kind: 'police', icon: '👮', name: 'Delegacia', cost: 1100, unlock: 150, radius: 9, use: 4, wuse: 1, jobs: 5, upkeep: 45, fleet: 2,
    desc: 'Reduz crimes e manda viaturas ao local de assaltos. Sem polícia, assaltos duram mais e dão prejuízo. Precisa de estrada, energia e água.' },
  { id: 'clinic', cat: 'services', type: 'bld', kind: 'clinic', icon: '🏥', name: 'Clínica', cost: 900, unlock: 200, radius: 9, use: 5, wuse: 2, jobs: 5, upkeep: 45,
    desc: 'Saúde num raio de 9 casas. Precisa de estrada, energia e água.' },
  { id: 'school', cat: 'services', type: 'bld', kind: 'school', icon: '🎓', name: 'Escola', cost: 1100, unlock: 300, radius: 9, use: 5, wuse: 2, jobs: 6, upkeep: 50,
    desc: 'Educação num raio de 9 casas. Precisa de estrada, energia e água.' },
  { id: 'radio', cat: 'services', type: 'bld', kind: 'radio', icon: '📻', name: 'Estação de rádio', cost: 900, unlock: 350, radius: 12, use: 4, jobs: 4, upkeep: 30,
    desc: 'Entretenimento e informação num raio de 12 casas: moradores mais felizes e menos risco de incêndio e crime na região.' },

  { id: 'dump', cat: 'trash', type: 'bld', kind: 'dump', icon: '🗑️', name: 'Aterro sanitário', cost: 500, unlock: 30, radius: 5, use: 1, jobs: 3, upkeep: 15, fleet: 2, cap: 4000,
    desc: 'Recolhe o lixo de toda a cidade ligada a ele por estrada, não importa a distância: pode ficar longe das casas! Enche com o tempo. Cheira mal num raio de 5 (o círculo mostrado), então mantenha longe de moradias.' },
  { id: 'burner', cat: 'trash', type: 'bld', kind: 'burner', icon: '♨️', name: 'Usina de incineração', cost: 1800, unlock: 250, radius: 4, power: 10, jobs: 8, upkeep: 50, fleet: 3, cap: 400, burn: 5,
    desc: 'Recolhe e queima o lixo de toda a cidade ligada a ela por estrada, não importa a distância, e gera +10 MW enquanto houver lixo. Solta fumaça num raio de 4 (o círculo mostrado): fique longe das casas. Ligue-a com fiação.' },

  { id: 'erase', cat: 'demolish', type: 'erase', icon: '🧨', name: 'Demolir tudo', cost: 0, unlock: 0,
    desc: 'Remove, por clique: prédio → poste → cano → zona → estrada. (Clique direito rápido também demole.)' },
  { id: 'erase_pole', cat: 'demolish', type: 'erase', only: 'pole', icon: '✂️', name: 'Remover fiação', cost: 0, unlock: 0,
    desc: 'Remove SÓ os postes/fios, sem mexer em mais nada.' },
  { id: 'erase_pipe', cat: 'demolish', type: 'erase', only: 'pipe', icon: '🪠', name: 'Remover canos', cost: 0, unlock: 0,
    desc: 'Remove SÓ os canos, sem mexer em mais nada.' },
];
export const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t]));
export const KIND_NAME = { house: 'Casa', shop: 'Loja', factory: 'Fábrica', coal: 'Usina a carvão', wind: 'Usina eólica', solar: 'Usina solar',
  well: 'Poço artesiano', park: 'Parque', clinic: 'Clínica', school: 'Escola', police: 'Delegacia', fire: 'Bombeiros', radio: 'Estação de rádio',
  dump: 'Aterro sanitário', burner: 'Usina de incineração' };
export const BLOCK_NAME = { water: 'água', ice: 'lago congelado', rock: 'rocha', tree: 'floresta' };

// Necessidades dos moradores. pen = queda de felicidade; from = população a partir da qual passam a exigir.
export const NEEDS = {
  noroad: { icon: '🚧', pen: 50, from: 0, text: 'sem acesso por estrada', quotes: ['Nossa rua sumiu! Como a gente sai de casa?'] },
  power:  { icon: '⚡', pen: 40, from: 0, text: 'sem energia (falta fiação)', quotes: ['Estamos sem energia elétrica! Passem a fiação até aqui!', 'Apagão! Falta fio ou falta usina!'] },
  water:  { icon: '💧', pen: 40, from: 0, text: 'sem água (faltam canos)', quotes: ['A torneira secou! Queremos água encanada!', 'Sem água não dá. Passem os canos do poço até aqui!'] },
  smog:   { icon: '😷', pen: 24, from: 0, text: 'fumaça e cheiro', quotes: ['Essa fumaça e esse cheiro estão nos matando! Afastem a indústria, a usina e o lixão.', 'Não aguentamos mais o ar poluído!'] },
  noise:  { icon: '🔊', pen: 18, from: 0, text: 'barulho da indústria', quotes: ['Esse barulho de fábrica não deixa ninguém dormir!', 'Quem foi o gênio que pôs uma fábrica do lado das casas?'] },
  trash:  { icon: '🗑️', pen: 18, from: 30, text: 'lixo acumulado', quotes: ['O lixo está se acumulando na porta! Cadê o caminhão?', 'Cheiro de lixo por toda parte! Precisamos de coleta!'] },
  fire:   { icon: '🚒', pen: 12, from: 100, text: 'sem bombeiros por perto', quotes: ['Se pegar fogo aqui, quem vai apagar? Queremos bombeiros!', 'Precisamos de um quartel de bombeiros!'] },
  police: { icon: '👮', pen: 14, from: 150, text: 'sem policiamento', quotes: ['Está perigoso! Queremos uma delegacia.', 'Roubaram minha loja... cadê a polícia?'] },
  traffic:{ icon: '🚦', pen: 14, from: 120, text: 'trânsito congestionado', quotes: ['Essa rua está parada! Precisamos de uma via maior.', 'Trânsito o dia inteiro! Alarguem a rua.'] },
  job:    { icon: '💼', pen: 16, from: 30, text: 'desempregados', quotes: ['Não tem emprego pra ninguém! Construam comércio ou indústria.', 'Estamos desempregados!'] },
  shop:   { icon: '🏪', pen: 14, from: 25, text: 'sem comércio por perto', quotes: ['Queremos um comércio perto de casa!', 'Onde faço compras? Zona comercial já!'] },
  park:   { icon: '🌳', pen: 16, from: 60, text: 'sem parque por perto', quotes: ['Queremos um parque para as crianças!', 'Cadê o parque? Precisamos de área verde!'] },
  paved:  { icon: '🛣️', pen: 14, from: 100, text: 'rua de terra', quotes: ['Essa poeira é um horror, asfaltem a rua!', 'Rua de terra é coisa de vilarejo. Queremos asfalto!'] },
  clinic: { icon: '🏥', pen: 12, from: 200, text: 'sem clínica por perto', quotes: ['Precisamos de uma clínica!', 'Ninguém atende a gente aqui, queremos um hospital!'] },
  school: { icon: '🎓', pen: 12, from: 300, text: 'sem escola por perto', quotes: ['Nossos filhos precisam de uma escola!'] },
  radio:  { icon: '📻', pen: 8, from: 350, text: 'sem rádio na região', quotes: ['Aqui não pega nem rádio! Queremos uma estação!', 'Que tédio... falta uma estação de rádio pra animar a cidade.'] },
};
export const NEED_ORDER = ['noroad', 'power', 'water', 'smog', 'noise', 'trash', 'traffic', 'fire', 'police', 'park', 'shop', 'job', 'paved', 'clinic', 'school', 'radio'];
export const EXTRA_ICONS = { cust: '🛒', fire_now: '🔥', crime: '🚨', full: '🈵' };

export const RANKS = [[0, 'Acampamento'], [30, 'Vilarejo'], [100, 'Vila'], [300, 'Cidade pequena'], [600, 'Cidade'], [1000, 'Metrópole']];
