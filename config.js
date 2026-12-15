// ===== Tundra City — configuração e dados do jogo =====
export const SIZE = 36;            // mapa SIZE x SIZE
export const STEP = 0.5;           // segundos por passo da simulação (a 1x)
export const MONTH_STEPS = 30;     // passos por mês (15 s a 1x)
export const START_MONEY = 4500;
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Estradas são MUITO caras no começo e ficam mais baratas conforme a cidade cresce.
export const roadMult = pop => Math.max(1, 3 - pop / 150);

// Dados dos prédios que nascem sozinhos nas zonas (índice = nível)
export const HOUSE = { cap: [0, 4, 10, 24], use: [0, 1, 2, 4] };
export const SHOP = { cap: [0, 10, 26, 55], jobs: [0, 5, 13, 30], use: [0, 2, 4, 8], income: [0, 38, 110, 260] };

// unlock = população necessária para liberar a ferramenta
export const TOOLS = [
  { id: 'dirt', type: 'road', road: 'dirt', icon: '🟫', name: 'Estrada de terra', cost: 10, unlock: 0, upkeep: 0.4,
    desc: 'Barata, mas levanta poeira e limita os prédios ao nível 1.' },
  { id: 'paved', type: 'road', road: 'paved', icon: '🛣️', name: 'Asfalto', cost: 30, unlock: 40, upkeep: 1.2,
    desc: 'Cara. Libera prédios de nível 2 e 3 e deixa o povo feliz. Pode ser colocado sobre a terra.' },
  { id: 'res', type: 'zone', zone: 'res', icon: '🏠', name: 'Zona residencial', cost: 15, unlock: 0,
    desc: 'Casas nascem sozinhas ao lado de uma estrada com energia.' },
  { id: 'com', type: 'zone', zone: 'com', icon: '🏪', name: 'Zona comercial', cost: 25, unlock: 15,
    desc: 'Lojas dão empregos e atendem os moradores próximos.' },
  { id: 'coal', type: 'bld', kind: 'coal', icon: '🏭', name: 'Usina a carvão', cost: 600, unlock: 0, power: 30, jobs: 6, upkeep: 25, radius: 6,
    desc: '+30 MW. Barata, mas solta fumaça: moradores num raio de 6 casas reclamam. Precisa de estrada.' },
  { id: 'park', type: 'bld', kind: 'park', icon: '🌳', name: 'Parque', cost: 120, unlock: 60, radius: 6, upkeep: 5, noRoad: true,
    desc: 'Atende moradores num raio de 6 casas.' },
  { id: 'wind', type: 'bld', kind: 'wind', icon: '🌬️', name: 'Usina eólica', cost: 450, unlock: 120, power: 12, jobs: 2, upkeep: 6,
    desc: '+12 MW limpos. Precisa de estrada.' },
  { id: 'clinic', type: 'bld', kind: 'clinic', icon: '🏥', name: 'Clínica', cost: 700, unlock: 200, radius: 9, use: 5, jobs: 5, upkeep: 35,
    desc: 'Saúde num raio de 9 casas. Usa 5 MW.' },
  { id: 'school', type: 'bld', kind: 'school', icon: '🎓', name: 'Escola', cost: 900, unlock: 300, radius: 9, use: 5, jobs: 6, upkeep: 40,
    desc: 'Educação num raio de 9 casas. Usa 5 MW.' },
  { id: 'solar', type: 'bld', kind: 'solar', icon: '☀️', name: 'Usina solar', cost: 1300, unlock: 450, power: 22, jobs: 2, upkeep: 8,
    desc: '+22 MW limpos e baratos de manter. Precisa de estrada.' },
  { id: 'police', type: 'bld', kind: 'police', icon: '👮', name: 'Delegacia', cost: 1000, unlock: 500, radius: 9, use: 4, jobs: 5, upkeep: 40,
    desc: 'Segurança num raio de 9 casas. Usa 4 MW.' },
  { id: 'erase', type: 'erase', icon: '🧨', name: 'Demolir', cost: 0, unlock: 0, desc: 'Remove prédio, zona ou estrada. (Clique direito rápido também demole.)' },
];
export const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t]));
export const KIND_NAME = { house: 'Casa', shop: 'Loja', coal: 'Usina a carvão', wind: 'Usina eólica', solar: 'Usina solar',
  park: 'Parque', clinic: 'Clínica', school: 'Escola', police: 'Delegacia' };

// Necessidades dos moradores. pen = queda de felicidade; from = população a partir da qual passam a exigir.
export const NEEDS = {
  noroad: { icon: '🚧', pen: 50, from: 0, text: 'sem acesso por estrada', quotes: ['Nossa rua sumiu! Como a gente sai de casa?'] },
  power:  { icon: '⚡', pen: 35, from: 0, text: 'sem energia', quotes: ['Estamos sem energia elétrica!', 'Apagão! Construam mais usinas e liguem por estrada!'] },
  smog:   { icon: '😷', pen: 20, from: 0, text: 'fumaça da usina', quotes: ['Essa fumaça está nos matando! Afastem a usina de carvão.', 'Não aguentamos mais o ar poluído!'] },
  job:    { icon: '💼', pen: 14, from: 30, text: 'desempregados', quotes: ['Não tem emprego pra ninguém! Construam comércio.', 'Estamos desempregados, queremos lojas!'] },
  shop:   { icon: '🏪', pen: 12, from: 25, text: 'sem comércio por perto', quotes: ['Queremos um comércio perto de casa!', 'Onde faço compras? Zona comercial já!'] },
  park:   { icon: '🌳', pen: 14, from: 60, text: 'sem parque por perto', quotes: ['Queremos um parque para as crianças!', 'Cadê o parque? Precisamos de área verde!'] },
  paved:  { icon: '🛣️', pen: 12, from: 100, text: 'rua de terra', quotes: ['Essa poeira é um horror, asfaltem a rua!', 'Rua de terra é coisa de vilarejo. Queremos asfalto!'] },
  clinic: { icon: '🏥', pen: 10, from: 200, text: 'sem clínica por perto', quotes: ['Precisamos de uma clínica!', 'Ninguém atende a gente aqui, queremos um hospital!'] },
  school: { icon: '🎓', pen: 10, from: 300, text: 'sem escola por perto', quotes: ['Nossos filhos precisam de uma escola!'] },
  police: { icon: '👮', pen: 12, from: 500, text: 'sem policiamento', quotes: ['Está perigoso! Queremos uma delegacia.', 'Roubaram minha loja... cadê a polícia?'] },
};
export const NEED_ORDER = ['noroad', 'power', 'smog', 'police', 'park', 'shop', 'job', 'paved', 'clinic', 'school'];
export const EXTRA_ICONS = { cust: '🛒' };

export const RANKS = [[0, 'Acampamento'], [30, 'Vilarejo'], [100, 'Vila'], [300, 'Cidade pequena'], [600, 'Cidade'], [1000, 'Metrópole']];
