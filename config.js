// ===== Tundra City — configuração e dados do jogo =====
export const SIZE = 36;            // mapa SIZE x SIZE
export const STEP = 0.5;           // segundos por passo da simulação (a 1x)
export const MONTH_STEPS = 30;     // passos por mês (15 s a 1x)
export const START_MONEY = 6000;
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Estradas são MUITO caras no começo e ficam mais baratas conforme a cidade cresce.
export const roadMult = pop => Math.max(1, 3 - pop / 150);

export const DAY_SECONDS = 160;   // segundos reais por dia a 1x
// 0 = dia, 1 = noite (h = hora 0-24)
export const nightLevel = h => (h < 5 || h >= 20.5 ? 1 : h < 6.5 ? 1 - (h - 5) / 1.5 : h < 18 ? 0 : (h - 18) / 2.5);

// Dados dos prédios que nascem sozinhos nas zonas (índice = nível)
export const HOUSE = { cap: [0, 4, 10, 24], use: [0, 1, 2, 4], water: [0, 1, 2, 4] };
export const SHOP = { cap: [0, 10, 26, 55], jobs: [0, 5, 13, 30], use: [0, 2, 4, 8], water: [0, 1, 2, 3], income: [0, 38, 110, 260] };
export const FACTORY = { jobs: [0, 8, 20, 40], use: [0, 3, 6, 10], water: [0, 2, 4, 6], income: [0, 60, 170, 380] };

// unlock = população necessária para liberar a ferramenta
// power = MW produzidos · use = MW consumidos · wsupply = água produzida · wuse = água consumida
export const TOOLS = [
  { id: 'dirt', type: 'road', road: 'dirt', icon: '🟫', name: 'Estrada de terra', cost: 10, unlock: 0, upkeep: 0.4,
    desc: 'Barata, mas levanta poeira e limita os prédios ao nível 1.' },
  { id: 'paved', type: 'road', road: 'paved', icon: '🛣️', name: 'Asfalto', cost: 30, unlock: 40, upkeep: 1.2,
    desc: 'Cara. Libera prédios de nível 2 e 3 e deixa o povo feliz. Pode ser colocado sobre a terra.' },
  { id: 'pole', type: 'line', layer: 'pole', icon: '🔌', name: 'Fiação elétrica', cost: 25, unlock: 0, upkeep: 0.5,
    desc: 'Poste + fio. Liga usinas aos prédios: um prédio recebe energia se houver poste colado nele. Os postes se ligam a até 2 casas de distância.' },
  { id: 'pipe', type: 'line', layer: 'pipe', icon: '🚰', name: 'Encanamento', cost: 15, unlock: 0, upkeep: 0.3,
    desc: 'Cano subterrâneo. Leva água do poço aos prédios: um prédio recebe água se houver cano colado nele.' },
  { id: 'res', type: 'zone', zone: 'res', icon: '🏠', name: 'Zona residencial', cost: 15, unlock: 0,
    desc: 'Casas nascem sozinhas ao lado de uma estrada, com fiação e canos por perto.' },
  { id: 'com', type: 'zone', zone: 'com', icon: '🏪', name: 'Zona comercial', cost: 25, unlock: 15,
    desc: 'Lojas dão empregos e atendem os moradores próximos.' },
  { id: 'ind', type: 'zone', zone: 'ind', icon: '🏗️', name: 'Zona industrial', cost: 30, unlock: 20, radius: 6,
    desc: 'Fábricas: muitos empregos e dinheiro, mas barulho e cheiro num raio de 6 casas. Mantenha longe de casas e lojas!' },
  { id: 'coal', type: 'bld', kind: 'coal', icon: '🏭', name: 'Usina a carvão', cost: 600, unlock: 0, power: 30, jobs: 6, upkeep: 25, radius: 7, noRoad: true,
    desc: '+30 MW. Barata, mas solta fumaça num raio de 7 casas. Ligue-a com fiação.' },
  { id: 'well', type: 'bld', kind: 'well', icon: '⛲', name: 'Poço artesiano', cost: 500, unlock: 0, wsupply: 40, use: 3, jobs: 2, upkeep: 10, noRoad: true,
    desc: '+40 de água. A bomba usa 3 MW: ligue-a na fiação. Leve a água com canos.' },
  { id: 'park', type: 'bld', kind: 'park', icon: '🌳', name: 'Parque', cost: 120, unlock: 60, radius: 6, upkeep: 5, noRoad: true,
    desc: 'Atende moradores num raio de 6 casas.' },
  { id: 'wind', type: 'bld', kind: 'wind', icon: '🌬️', name: 'Usina eólica', cost: 450, unlock: 120, power: 12, jobs: 2, upkeep: 6, noRoad: true,
    desc: '+12 MW limpos. Ligue-a com fiação.' },
  { id: 'solar', type: 'bld', kind: 'solar', icon: '☀️', name: 'Usina solar', cost: 1300, unlock: 450, power: 22, jobs: 2, upkeep: 8, noRoad: true,
    desc: '+22 MW limpos e baratos de manter. Ligue-a com fiação.' },
  { id: 'clinic', type: 'bld', kind: 'clinic', icon: '🏥', name: 'Clínica', cost: 700, unlock: 200, radius: 9, use: 5, wuse: 2, jobs: 5, upkeep: 35,
    desc: 'Saúde num raio de 9 casas. Precisa de estrada, energia e água.' },
  { id: 'school', type: 'bld', kind: 'school', icon: '🎓', name: 'Escola', cost: 900, unlock: 300, radius: 9, use: 5, wuse: 2, jobs: 6, upkeep: 40,
    desc: 'Educação num raio de 9 casas. Precisa de estrada, energia e água.' },
  { id: 'police', type: 'bld', kind: 'police', icon: '👮', name: 'Delegacia', cost: 1000, unlock: 500, radius: 9, use: 4, wuse: 1, jobs: 5, upkeep: 40,
    desc: 'Segurança num raio de 9 casas. Precisa de estrada, energia e água.' },
  { id: 'erase', type: 'erase', icon: '🧨', name: 'Demolir tudo', cost: 0, unlock: 0,
    desc: 'Remove, por clique: prédio → poste → cano → zona → estrada. (Clique direito rápido também demole.)' },
  { id: 'erase_pole', type: 'erase', only: 'pole', icon: '✂️', name: 'Remover fiação', cost: 0, unlock: 0,
    desc: 'Remove SÓ os postes/fios, sem mexer em mais nada.' },
  { id: 'erase_pipe', type: 'erase', only: 'pipe', icon: '🪠', name: 'Remover canos', cost: 0, unlock: 0,
    desc: 'Remove SÓ os canos, sem mexer em mais nada.' },
];
export const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t]));
export const KIND_NAME = { house: 'Casa', shop: 'Loja', factory: 'Fábrica', coal: 'Usina a carvão', wind: 'Usina eólica', solar: 'Usina solar',
  well: 'Poço artesiano', park: 'Parque', clinic: 'Clínica', school: 'Escola', police: 'Delegacia' };

// Necessidades dos moradores. pen = queda de felicidade; from = população a partir da qual passam a exigir.
export const NEEDS = {
  noroad: { icon: '🚧', pen: 50, from: 0, text: 'sem acesso por estrada', quotes: ['Nossa rua sumiu! Como a gente sai de casa?'] },
  power:  { icon: '⚡', pen: 35, from: 0, text: 'sem energia (falta fiação)', quotes: ['Estamos sem energia elétrica! Passem a fiação até aqui!', 'Apagão! Falta fio ou falta usina!'] },
  water:  { icon: '💧', pen: 35, from: 0, text: 'sem água (faltam canos)', quotes: ['A torneira secou! Queremos água encanada!', 'Sem água não dá. Passem os canos do poço até aqui!'] },
  smog:   { icon: '😷', pen: 20, from: 0, text: 'fumaça e cheiro', quotes: ['Essa fumaça e esse cheiro estão nos matando! Afastem a indústria.', 'Não aguentamos mais o ar poluído!'] },
  noise:  { icon: '🔊', pen: 16, from: 0, text: 'barulho da indústria', quotes: ['Esse barulho de fábrica não deixa ninguém dormir!', 'Quem foi o gênio que pôs uma fábrica do lado das casas?'] },
  job:    { icon: '💼', pen: 14, from: 30, text: 'desempregados', quotes: ['Não tem emprego pra ninguém! Construam comércio ou indústria.', 'Estamos desempregados!'] },
  shop:   { icon: '🏪', pen: 12, from: 25, text: 'sem comércio por perto', quotes: ['Queremos um comércio perto de casa!', 'Onde faço compras? Zona comercial já!'] },
  park:   { icon: '🌳', pen: 14, from: 60, text: 'sem parque por perto', quotes: ['Queremos um parque para as crianças!', 'Cadê o parque? Precisamos de área verde!'] },
  paved:  { icon: '🛣️', pen: 12, from: 100, text: 'rua de terra', quotes: ['Essa poeira é um horror, asfaltem a rua!', 'Rua de terra é coisa de vilarejo. Queremos asfalto!'] },
  clinic: { icon: '🏥', pen: 10, from: 200, text: 'sem clínica por perto', quotes: ['Precisamos de uma clínica!', 'Ninguém atende a gente aqui, queremos um hospital!'] },
  school: { icon: '🎓', pen: 10, from: 300, text: 'sem escola por perto', quotes: ['Nossos filhos precisam de uma escola!'] },
  police: { icon: '👮', pen: 12, from: 500, text: 'sem policiamento', quotes: ['Está perigoso! Queremos uma delegacia.', 'Roubaram minha loja... cadê a polícia?'] },
};
export const NEED_ORDER = ['noroad', 'power', 'water', 'smog', 'noise', 'police', 'park', 'shop', 'job', 'paved', 'clinic', 'school'];
export const EXTRA_ICONS = { cust: '🛒' };

export const RANKS = [[0, 'Acampamento'], [30, 'Vilarejo'], [100, 'Vila'], [300, 'Cidade pequena'], [600, 'Cidade'], [1000, 'Metrópole']];
