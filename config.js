// ===== Tundra City — configuração e dados do jogo =====
import { Tr } from './i18n.js';
export const AREA = 36;            // cada área à venda é um quadrado AREA x AREA
export const NCH = 3;              // áreas por lado (3x3 = 9 áreas)
export const SIZE = AREA * NCH;    // mundo SIZE x SIZE (108 x 108)
export const STEP = 0.5;           // segundos por passo da simulação (a 1x)
export const MONTH_STEPS = 30;     // passos por mês (15 s a 1x)
export const START_MONEY = 5000;
// costa a oeste: x < shoreAt(z) é mar
export const shoreAt = z => 5 + 2.2 * Math.sin(z * 0.28 + 1) + 1.4 * Math.sin(z * 0.67 + 2);

// ---------- Estações do ano (3 meses cada; o jogo começa na primavera) ----------
export const SEASONS = [
  { id: 'spring', name: Tr("Primavera"), icon: '🌸' }, { id: 'summer', name: Tr("Verão"), icon: '☀️' },
  { id: 'autumn', name: Tr("Outono"), icon: '🍂' }, { id: 'winter', name: Tr("Inverno"), icon: '❄️' },
];
export const seasonOf = month => SEASONS[Math.floor(((month - 1) % 12) / 3)];
// look = cores do chão, tom do mar e do céu · mods = efeitos no jogo (energia: aquecimento; água: calor)
export const SEASON_LOOK = {
  spring: { g1: '#9acb6a', g2: '#92c363', sea: [1, 1, 1], clear: [0.58, 0.8, 0.96], hi: 0.62, si: 0.9 },
  summer: { g1: '#8fb465', g2: '#88ad5f', sea: [1, 1, 1], clear: [0.5, 0.78, 0.98], hi: 0.66, si: 1.0 },
  autumn: { g1: '#c2a65a', g2: '#b99b50', sea: [0.9, 0.95, 1], clear: [0.72, 0.76, 0.84], hi: 0.58, si: 0.8 },
  winter: { g1: '#e6eef4', g2: '#d8e4ed', sea: [0.78, 0.9, 1], clear: [0.7, 0.79, 0.9], hi: 0.52, si: 0.62 },
};
export const SEASON_MODS = { spring: { power: 1, water: 1 }, summer: { power: 1, water: 1.15 }, autumn: { power: 1.05, water: 1 }, winter: { power: 1.25, water: 1 } };
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const BANKRUPT = -2500;     // abaixo disso a cidade quebra (fim de jogo)

// Preços em degraus: cada nível de estrada/usina custa várias vezes o anterior (terra $20 → asfalto $350 → avenida $4.000 por casa).
export const roadMult = pop => 1;   // preços fixos: cada melhoria de rua custa muito mais que a anterior

export const DAY_SECONDS = 160;   // segundos reais por dia a 1x
// 0 = dia, 1 = noite (h = hora 0-24)
export const nightLevel = h => (h < 5 || h >= 20.5 ? 1 : h < 6.5 ? 1 - (h - 5) / 1.5 : h < 18 ? 0 : (h - 18) / 2.5);

// ---------- Biomas ----------
// mods: road = custo de estrada · power = consumo de energia · wind = produção eólica · upkeep = manutenção
export const BIOMES = {
  coast: {
    id: 'coast', start: [0, 1], icon: '🏖️', name: Tr("Costeira"), blurb: Tr("Cidade litorânea com o mar a oeste. É o cenário equilibrado."),
    mods: { road: 1, power: 1, wind: 1.3, upkeep: 1 }, fog: 0.0065,
    c: { g1: '#8fb465', g2: '#88ad5f', beach: '#e6d8a6', water: '#2f7bc0', ice: '#b5d8ea', rock: '#8c877b', outer: '#86a95c', border: '#d8c89a',
      zoneR: '#c9df86', zoneC: '#8ccae8', zoneI: '#c9ab82', lot: '#c3b8a0', grass: '#6fae4a' },
    sky: { clear: [0.56, 0.79, 0.96], hemi: [1, 0.98, 0.92], ground: [0.52, 0.6, 0.48], hi: 0.62, sun: [1, 0.96, 0.86], si: 0.92 },
  },
};

// Dados dos prédios que nascem sozinhos nas zonas (índice = nível)
export const HOUSE = { cap: [0, 4, 10, 24, 60, 130], use: [0, 1, 2, 4, 8, 15], water: [0, 1, 2, 4, 7, 12] };
export const SHOP = { cap: [0, 10, 26, 55, 110, 200], jobs: [0, 5, 13, 30, 60, 110], use: [0, 2, 4, 8, 14, 24], water: [0, 1, 2, 3, 5, 8], income: [0, 32, 95, 230, 450, 800] };
export const FACTORY = { jobs: [0, 8, 20, 40], use: [0, 3, 6, 10], water: [0, 2, 4, 6], income: [0, 52, 150, 340] };
export const INCOME_PER_PERSON = 3.0;
// Economia: a arrecadação rende menos por pessoa conforme a cidade cresce (burocracia) e há um custo de serviços públicos por habitante.
// Resultado aproximado do saldo mensal: 100 hab. ≈ +$400 · 1.000 ≈ +$4,5 mil · 10 mil ≈ +$17 mil · 60 mil ≈ +$25 mil (estimativa por conta, não por partida).
export const incomeMult = pop => 1 / Math.sqrt(1 + pop / 1500);
export const ADMIN_PER_PERSON = 0.6;
// Imposto de conservação: toda obra a partir de ASSET_MIN paga imposto todo mês, além da manutenção (descontado continuamente, a cada passo).
// Quanto mais cara a obra em relação ao tamanho da cidade, maior o imposto mensal: capacidade = 4000 + 150/hab.; taxa = 0,3% + 3% × (preço ÷ capacidade, no máx. 4).
// Cidade pequena com obra enorme paga até ~12%/mês do preço (falência rápida); numa cidade grande a mesma obra pesa pouco.
export const ASSET_MIN = 400;
export const assetTaxRate = (cost, pop) => 0.003 + 0.03 * Math.min(4, cost / (4000 + pop * 150));
export const MAX_LEVEL = { house: 5, shop: 5, factory: 3 };

// ---------- Ruas: 3 níveis ----------
export const ROAD_WEAR = { dirt: 8, paved: 24, avenue: 48 };   // meses até a rua ficar gasta
export const WEATHER = {
  rain: { icon: '🌧️', name: Tr("Chuva"), water: 1.3, text: Tr("🌧️ Chuva forte: poços e captações rendem 30% mais água de graça.") },
  drought: { icon: '🏜️', name: Tr("Seca"), water: 0.6, text: Tr("🏜️ Seca: os poços rendem só 60% da água. Guarde água ou construa captações maiores.") },
  snowstorm: { icon: '🌨️', name: Tr("Nevasca"), cap: 0.7, power: 1.15, text: Tr("🌨️ Nevasca: as ruas travam (−30% de capacidade) e o aquecimento gasta +15% de energia.") },
  heat: { icon: '🥵', name: Tr("Onda de calor"), power: 1.15, wuse: 1.1, happy: 3, text: Tr("🥵 Onda de calor: mais energia (+15%) e água (+10%) e moradores incomodados.") },
};
export const FESTS = {
  2: { id: 'carnaval', icon: '🎭', name: Tr("Carnaval"), shop: 1.25, trips: 1.3, trash: 1.5, text: Tr("🎭 É Carnaval! Lojas faturam mais, mas o trânsito e o lixo aumentam.") },
  7: { id: 'verao', icon: '🎡', name: Tr("Festival de verão"), shop: 1.15, trips: 1.15, trash: 1.2, minPop: 300, text: Tr("🎡 Festival de verão na cidade: as lojas vendem mais.") },
  12: { id: 'natal', icon: '🎄', name: Tr("Feira de Natal"), inc: 1.1, power: 1.1, text: Tr("🎄 Feira de Natal: renda +10%, mas as luzes gastam +10% de energia.") },
};
export const NAMES = [Tr("Dona Marta"), Tr("Seu Zé"), Tr("Dona Cida"), Tr("Seu Antônio"), Tr("Joana"), Tr("Carlinhos"), Tr("Dona Lurdes"), Tr("Seu Raimundo"), Tr("Beatriz"), Tr("Tião"), Tr("Dona Neide"), Tr("Seu Chico"), Tr("Luana"), Tr("Seu Nelson")];
export const ROAD_TIER = { dirt: 1, paved: 2, avenue: 3 };
export const ROAD_NAME = { dirt: Tr("Estrada de terra"), paved: Tr("Asfalto"), avenue: Tr("Avenida") };
export const ROAD_CAP = { dirt: 7, paved: 18, avenue: 46 };   // viagens que a rua aguenta antes de congestionar

// ---------- Áreas à venda: grandes regiões, cada uma do tamanho do mapa inicial ----------
export const CHUNK = AREA;
export const plotPrice = n => Math.round((4000 + 3000 * (n - 1) + 800 * (n - 1) ** 2) / 100) * 100;   // preço da próxima área, tendo n


// ---------- Categorias do menu de construção ----------
export const CATS = [
  { id: 'land', icon: '🗺️', name: Tr("Áreas") },
  { id: 'roads', icon: '🛣️', name: Tr("Ruas") },
  { id: 'zones', icon: '🏘️', name: Tr("Zonas") },
  { id: 'econ', icon: '⛏️', name: Tr("Recursos") },
  { id: 'power', icon: '⚡', name: Tr("Energia") },
  { id: 'water', icon: '💧', name: Tr("Água") },
  { id: 'services', icon: '🏛️', name: Tr("Serviços") },
  { id: 'trash', icon: '🗑️', name: Tr("Lixo") },
  { id: 'demolish', icon: '🧨', name: Tr("Demolir") },
];

// unlock = população necessária · power = MW produzidos · use = MW consumidos · wsupply/wuse = água
// radius = alcance · fleet = veículos do prédio (bombeiro/polícia/lixo)
export const TOOLS = [
  { id: 'buy', cat: 'land', type: 'buy', icon: '🗺️', name: Tr("Comprar área"), cost: 0, unlock: 0,
    desc: Tr("Compra uma área enorme (36×36 casas, do tamanho do mapa inicial) ao lado da região que você já tem. O preço sobe a cada compra: o limite é o seu dinheiro.") },
  { id: 'dirt', cat: 'roads', type: 'road', road: 'dirt', icon: '🟫', name: Tr("Estrada de terra"), cost: 20, unlock: 0, upkeep: 1.0,
    desc: Tr("Barata, mas levanta poeira e limita os prédios ao nível 1.") },
  { id: 'paved', cat: 'roads', type: 'road', road: 'paved', icon: '🛣️', name: Tr("Asfalto"), cost: 350, unlock: 30, upkeep: 9,
    desc: Tr("Cara. Libera prédios de nível 2 e 3 (a avenida libera 4 e 5), deixa o povo feliz e os veículos andam mais rápido. Pode ser colocado sobre a terra.") },
  { id: 'avenue', cat: 'roads', type: 'road', road: 'avenue', icon: '🛤️', name: Tr("Avenida"), cost: 4000, unlock: 450, upkeep: 45,
    desc: Tr("Rua larga com canteiro central e postes de luz: aguenta 2,5× mais trânsito que o asfalto. Libera prédios de nível 4 e 5 (arranha-céus). Pode ser colocada sobre terra ou asfalto.") },

  { id: 'rb', cat: 'roads', type: 'roadmod', mod: 'rb', icon: '🔄', name: Tr("Rotatória"), cost: 250, unlock: 120, upkeep: 2,
    desc: Tr("Rotatória no cruzamento: o tile aguenta 35% mais trânsito. Só vale a pena onde as ruas se cruzam e engarrafam.") },
  { id: 'bike', cat: 'roads', type: 'roadmod', mod: 'bike', icon: '🚲', name: Tr("Ciclovia"), cost: 60, unlock: 60, upkeep: 0.6,
    desc: Tr("Faixa para bicicletas: tira carros da rua (+10% de capacidade) e deixa as casas ao lado mais felizes.") },
  { id: 'zebra', cat: 'roads', type: 'roadmod', mod: 'zebra', icon: '🚸', name: Tr("Faixa de pedestres"), cost: 40, unlock: 60, upkeep: 0.3,
    desc: Tr("Faixa de pedestres: as casas ao lado ficam mais felizes e as crianças andam seguras até a escola.") },
  { id: 'repair', cat: 'roads', type: 'roadmod', mod: 'repair', icon: '🧰', name: Tr("Reparar rua"), cost: 50, unlock: 0, upkeep: 0,
    desc: Tr("Conserta rua gasta (buracos): custa 25% do preço da rua. Basta clicar em UMA rua gasta: todas as ruas gastas ligadas a ela são consertadas juntas. Terra gasta em ~8 meses, asfalto em ~2 anos, avenida em ~4.") },
  { id: 'filter', cat: 'trash', type: 'filter', icon: '🌿', name: Tr("Filtro de chaminé"), cost: 150, unlock: 150, upkeep: 0,
    desc: Tr("Melhoria para usinas, fábricas, lixões e incineradores: custa 15% do prédio, reduz o raio e a nuvem de poluição em 60%. Clique no prédio.") },
  { id: 'busstop', cat: 'services', type: 'bld', kind: 'busstop', icon: '🚌', name: Tr("Ponto de ônibus"), cost: 300, unlock: 80, radius: 8, cov: 'bus', upkeep: 6,
    desc: Tr("Quem mora e trabalha por perto vai de ônibus: −25% de viagens de carro num raio de 8 casas.") },

  { id: 'res', cat: 'zones', type: 'zone', zone: 'res', icon: '🏠', name: Tr("Zona residencial"), cost: 25, unlock: 0,
    desc: Tr("Casas nascem devagar ao lado de uma estrada, com fiação e canos por perto.") },
  { id: 'com', cat: 'zones', type: 'zone', zone: 'com', icon: '🏪', name: Tr("Zona comercial"), cost: 45, unlock: 0,
    desc: Tr("Lojas dão empregos e atendem os moradores próximos.") },
  { id: 'ind', cat: 'zones', type: 'zone', zone: 'ind', icon: '🏗️', name: Tr("Zona industrial"), cost: 70, unlock: 20, radius: 6,
    desc: Tr("Fábricas: muitos empregos e dinheiro, mas barulho e cheiro num raio de 6 casas. Mantenha longe de casas e lojas! Pegam fogo mais fácil.") },

  { id: 'pole', cat: 'power', type: 'line', layer: 'pole', icon: '🔌', name: Tr("Fiação elétrica"), cost: 35, unlock: 0, upkeep: 0.8,
    desc: Tr("Poste + fio. Liga usinas aos prédios: um prédio recebe energia se houver poste colado nele. Os postes se ligam a até 2 casas de distância.") },

  { id: 'pylon', cat: 'power', type: 'line', layer: 'pole', pylon: true, step: 6, icon: '🗼', name: Tr("Torre de transmissão"), cost: 600, unlock: 0, upkeep: 8,
    desc: Tr("Torre alta de aço: liga-se à torre mais próxima em linha (reta ou diagonal) até 10 casas de distância e a postes encostados nela. Atravessa cidades, rios e morros onde fiação comum não chega. Ao arrastar, põe uma torre a cada 6 casas.") },
  { id: 'diesel', cat: 'power', type: 'bld', kind: 'diesel', icon: '🛢️', name: Tr("Gerador a diesel"), cost: 600, unlock: 0, power: 16, jobs: 2, upkeep: 45, smog: 3, noRoad: true,
    desc: Tr("+16 MW. Barato de comprar, mas o diesel é caro: serve para dar a partida. Faz barulho e fumaça num raio de 3. Ligue-o com fiação.") },
  { id: 'coal', cat: 'power', type: 'bld', kind: 'coal', fp: [2, 2], icon: '🏭', name: Tr("Usina a carvão"), cost: 9000, unlock: 0, power: 40, jobs: 6, upkeep: 110, smog: 7, radius: 7, noRoad: true,
    desc: Tr("+40 MW. Combustível barato, mas solta fumaça num raio de 7 casas. Ligue-a com fiação.") },
  { id: 'wind', cat: 'power', type: 'bld', kind: 'wind', icon: '🌬️', name: Tr("Usina eólica"), cost: 3500, unlock: 0, power: 14, jobs: 2, upkeep: 14, noRoad: true,
    desc: Tr("+14 MW limpos (rende mais em locais ventosos, como a costa). Sem combustível, mas pouca potência. Ligue-a com fiação.") },
  { id: 'solar', cat: 'power', type: 'bld', kind: 'solar', fp: [2, 2], icon: '☀️', name: Tr("Usina solar"), cost: 14000, unlock: 0, power: 24, jobs: 2, upkeep: 20, noRoad: true,
    desc: Tr("+24 MW limpos, mas só de dia: à noite não gera nada. Ligue-a com fiação.") },
  { id: 'gas', cat: 'power', type: 'bld', kind: 'gas', fp: [2, 2], icon: '🔥', name: Tr("Termelétrica a gás"), cost: 38000, unlock: 0, power: 110, jobs: 14, upkeep: 520, smog: 3, noRoad: true,
    desc: Tr("+110 MW (ciclo combinado). Mais limpa que o carvão (fumaça num raio de 3), mas o gás natural é caro. Ligue-a com fiação.") },
  { id: 'hydro', cat: 'power', type: 'bld', kind: 'hydro', fp: [3, 2], icon: '🌊', name: Tr("Hidrelétrica"), cost: 110000, unlock: 0, power: 180, jobs: 20, upkeep: 300, needsWater: true, noRoad: true,
    desc: Tr("+180 MW limpos e baratos de operar, mas só podem ser construídas junto à água (mar ou lago, até 2 casas). Muito caras para construir.") },
  { id: 'nuclear', cat: 'power', type: 'bld', kind: 'nuclear', fp: [3, 3], icon: '☢️', name: Tr("Usina nuclear"), cost: 420000, unlock: 0, power: 480, jobs: 45, upkeep: 1700, noRoad: true,
    desc: Tr("+480 MW limpos e constantes. Caríssima de construir e de operar: só compensa em cidade grande.") },


  { id: 'sawmill', cat: 'econ', type: 'bld', kind: 'sawmill', fp: [2, 1], icon: '🪵', name: Tr("Serraria"), cost: 900, unlock: 0, use: 2, jobs: 8, upkeep: 12, earn: 85, needsRes: 'forest', noiseR: 3, noRoad: false,
    desc: Tr("Transforma árvores em madeira: rende $85/mês e dá 8 empregos. Precisa de FLORESTA por perto (2+ casas com árvores num raio de 3) e energia. Faz barulho num raio de 3.") },
  { id: 'quarry', cat: 'econ', type: 'bld', kind: 'quarry', fp: [2, 2], uneven: true, icon: '⛰️', name: Tr("Pedreira"), cost: 1400, unlock: 0, use: 3, jobs: 10, upkeep: 20, earn: 130, needsRes: 'stone', noiseR: 4,
    desc: Tr("Extrai pedra: rende $130/mês e dá 10 empregos. Precisa de ROCHAS por perto (nas encostas dos morros). Faz barulho num raio de 4.") },
  { id: 'mine', cat: 'econ', type: 'bld', kind: 'mine', fp: [2, 2], uneven: true, icon: '💎', name: Tr("Mina"), cost: 3500, unlock: 0, use: 5, wuse: 1, jobs: 15, upkeep: 45, earn: 260, needsRes: 'ore', smog: 3,
    desc: Tr("Minério dá muito dinheiro: $260/mês e 15 empregos. Precisa de uma JAZIDA (cristais escuros) — só existem fora da área inicial. Solta poeira num raio de 3.") },
  { id: 'fishport', cat: 'econ', type: 'bld', kind: 'fishport', fp: [2, 2], icon: '🎣', name: Tr("Porto pesqueiro"), cost: 1500, unlock: 0, use: 2, jobs: 10, upkeep: 20, earn: 110, needsRes: 'fish', resR: 4, needsWater: true, noRoad: false,
    desc: Tr("Barcos pescam nos cardumes do mar: $110/mês e 10 empregos. Precisa ficar junto à água e perto de CARDUMES (ondinhas brancas). No inverno o mar congela e a pesca cai pela metade.") },
  { id: 'farm', cat: 'econ', type: 'bld', kind: 'farm', fp: [3, 2], icon: '🌾', name: Tr("Fazenda"), cost: 600, unlock: 0, wuse: 1, jobs: 6, upkeep: 8, earn: 50, farm: 1,
    desc: Tr("Planta e cria: $50/mês, 6 empregos e deixa o mercado local mais barato (cada fazenda reduz 3% do custo de serviços por habitante, até 12%). Rende +40% perto de água (rio/mar). Precisa de água encanada.") },
  { id: 'greenhouse', cat: 'econ', type: 'bld', kind: 'greenhouse', fp: [2, 2], icon: '🥬', name: Tr("Estufa"), cost: 2500, unlock: 0, use: 3, wuse: 3, jobs: 8, upkeep: 28, earn: 150, farm: 1,
    desc: Tr("Cultivo protegido: $150/mês o ano todo (até no inverno), 8 empregos e também barateia o mercado local. Rende +40% perto de água. Precisa de energia e água encanada.") },

  { id: 'pipe', cat: 'water', type: 'line', layer: 'pipe', icon: '🚰', name: Tr("Encanamento"), cost: 45, unlock: 0, upkeep: 0.5,
    desc: Tr("Encanamento completo: assenta ao mesmo tempo o cano de água (azul) e o de esgoto (marrom). Um prédio recebe água e despeja o esgoto se houver cano colado nele.") },
  { id: 'sewer', hide: true, cat: 'water', type: 'line', layer: 'sewer', icon: '🟤', name: Tr("Rede de esgoto"), cost: 30, unlock: 0, upkeep: 0.6,
    desc: Tr("Cano de esgoto subterrâneo (marrom). Leva o esgoto dos prédios até a estação de tratamento: prédio ligado à rede e à estação não reclama de esgoto.") },
  { id: 'stp', cat: 'water', type: 'bld', kind: 'stp', fp: [2, 2], icon: '♻️', name: Tr("Estação de tratamento de esgoto"), cost: 7000, unlock: 0, sewcap: 100, use: 6, jobs: 5, upkeep: 150, smog: 3,
    desc: Tr("Trata o esgoto da rede ligada a ela (100 de água usada). Cheira mal num raio de 3. Cresce com a cidade, mas fica mais cara de manter. Precisa de estrada e energia.") },
  { id: 'outfall', cat: 'water', type: 'bld', kind: 'outfall', icon: '🌊', name: Tr("Emissário de esgoto"), cost: 1800, unlock: 0, sewcap: 40, noPower: true, needsShore: true, smog: 4, upkeep: 12, noRoad: true,
    desc: Tr("Joga o esgoto direto na água, sem tratar: precisa ficar na TERRA, encostado na beirada do mar, de um lago ou do rio (os pontos válidos ficam marcados em verde). Não precisa de Prefeitura nem de energia e dá conta de 40 de água usada. Cheira mal num raio de 4. Solução barata para o começo: depois troque por uma estação de tratamento.") },
  { id: 'well', cat: 'water', type: 'bld', kind: 'well', icon: '⛲', name: Tr("Poço artesiano"), cost: 900, unlock: 0, wsupply: 40, use: 3, jobs: 2, upkeep: 16, noRoad: true,
    desc: Tr("+40 de água. A bomba usa 3 MW: ligue-a na fiação. Leve a água com canos. Bom para começar.") },
  { id: 'intake', cat: 'water', type: 'bld', kind: 'intake', fp: [2, 1], icon: '🚰', name: Tr("Captação de água"), cost: 5500, unlock: 0, wsupply: 140, use: 8, jobs: 5, upkeep: 110, needsWater: true, noRoad: true,
    desc: Tr("+140 de água captada do mar ou de um lago (precisa ficar junto à água, até 2 casas). A bomba usa 8 MW.") },
  { id: 'tower', cat: 'water', type: 'bld', kind: 'tower', fp: [2, 2], icon: '🗼', name: Tr("Estação de tratamento de água"), cost: 24000, unlock: 0, wsupply: 360, use: 25, jobs: 14, upkeep: 400, noRoad: true,
    desc: Tr("+360 de água tratada. Usa 25 MW: ligue-a na fiação e leve a água com canos.") },
  { id: 'desal', cat: 'water', type: 'bld', kind: 'desal', fp: [2, 2], icon: '🧂', name: Tr("Dessalinizadora"), cost: 70000, unlock: 0, wsupply: 800, use: 50, jobs: 20, upkeep: 900, needsWater: true, noRoad: true,
    desc: Tr("+700 de água do mar. Caríssima e gasta muita energia (50 MW), mas resolve uma metrópole. Precisa ficar junto ao mar.") },


  { id: 'cityhall', cat: 'services', type: 'bld', kind: 'cityhall', fp: [2, 2], icon: '🏛️', name: Tr("Prefeitura"), cost: 800, unlock: 0, use: 3, wuse: 1, jobs: 8, upkeep: 30, unique: true,
    desc: Tr("O governo da cidade (só uma). Sem ela você não compra áreas, nem constrói serviços (polícia, bombeiros, saúde, escola...) nem usinas maiores. Começa barata e melhora a arrecadação de impostos; cresce sozinha com a cidade (Prefeitura → Secretarias a 400 hab. → Centro administrativo a 2.500 hab.), liberando empréstimos maiores e obras maiores. Precisa de estrada, energia e água.") },
  { id: 'park', cat: 'services', type: 'bld', kind: 'park', icon: '🌳', name: Tr("Parque"), cost: 250, unlock: 60, radius: 6, upkeep: 10, noRoad: true,
    desc: Tr("Atende moradores num raio de 6 casas.") },
  { id: 'fire', cat: 'services', type: 'bld', kind: 'fire', fp: [2, 1], icon: '🚒', name: Tr("Posto de bombeiros"), cost: 1600, unlock: 100, radius: 10, use: 4, wuse: 2, jobs: 6, upkeep: 55, fleet: 2,
    desc: Tr("Quando um prédio pega fogo, o caminhão sai daqui e vai apagar. Sem bombeiro, o prédio queima até desabar e o fogo se espalha. Precisa de estrada, energia e água. Evolui sozinha conforme a cidade cresce (mais alcance e empregos, mas a manutenção sobe).") },
  { id: 'police', cat: 'services', type: 'bld', kind: 'police', icon: '👮', name: Tr("Delegacia"), cost: 1800, unlock: 150, radius: 9, use: 4, wuse: 1, jobs: 5, upkeep: 55, fleet: 2,
    desc: Tr("Reduz crimes e manda viaturas ao local de assaltos. Sem polícia, assaltos duram mais e dão prejuízo. Precisa de estrada, energia e água. Evolui sozinha conforme a cidade cresce (mais alcance e empregos, mas a manutenção sobe).") },
  { id: 'bank', cat: 'services', type: 'bld', kind: 'bank', icon: '🏦', name: Tr("Banco"), cost: 2200, unlock: 120, use: 3, wuse: 1, jobs: 6, upkeep: 40, earn: 120,
    desc: Tr("Rende juros dos depósitos dos moradores e funciona como seguro: perdas com assaltos e incêndios caem pela metade. Mas atrai ladrões: o cofre é o alvo preferido, então coloque uma delegacia por perto. Precisa de estrada, energia e água.") },
  { id: 'clinic', cat: 'services', type: 'bld', kind: 'clinic', icon: '🏥', name: Tr("Posto de saúde"), cost: 1500, unlock: 200, radius: 9, use: 5, wuse: 2, jobs: 5, upkeep: 55,
    desc: Tr("Saúde num raio de 9 casas. Precisa de estrada, energia e água. Evolui sozinha conforme a cidade cresce (mais alcance e empregos, mas a manutenção sobe).") },
  { id: 'school', cat: 'services', type: 'bld', kind: 'school', fp: [2, 2], icon: '🎓', name: Tr("Escola"), cost: 2000, unlock: 300, radius: 9, use: 5, wuse: 2, jobs: 6, upkeep: 60,
    desc: Tr("Educação num raio de 9 casas. Precisa de estrada, energia e água. Evolui sozinha conforme a cidade cresce (mais alcance e empregos, mas a manutenção sobe).") },
  { id: 'radio', cat: 'services', type: 'bld', kind: 'radio', icon: '📻', name: Tr("Rádio comunitária"), cost: 1200, unlock: 350, radius: 12, use: 4, jobs: 4, upkeep: 35,
    desc: Tr("Entretenimento e informação num raio de 12 casas: moradores mais felizes e menos risco de incêndio e crime na região. Evolui sozinha conforme a cidade cresce (mais alcance e empregos, mas a manutenção sobe).") },

  { id: 'stadium', cat: 'services', type: 'bld', kind: 'stadium', fp: [4, 3], icon: '🏟️', name: Tr("Estádio de futebol"), cost: 120000, unlock: 0, radius: 16, use: 25, wuse: 15, jobs: 60, upkeep: 1100, minPop: 1500,
    desc: Tr("Entretenimento num raio de 16 casas e renda de bilheteria (cresce com a população). Caríssimo: só compensa em cidade grande (a partir de 1.500 habitantes). Precisa de estrada, energia e água.") },
  { id: 'airport', cat: 'services', type: 'bld', kind: 'airport', fp: [6, 4], icon: '✈️', name: Tr("Aeroporto"), cost: 900000, unlock: 0, use: 150, wuse: 80, jobs: 400, upkeep: 6000, minPop: 8000, noiseR: 9,
    desc: Tr("O GRANDE OBJETIVO: uma cidade com aeroporto funcionando vira capital do país. Exige 8.000 habitantes, 150 MW, muita água e estrada; gera turismo, mas custa uma fortuna e faz barulho num raio de 9.") },

  { id: 'plaza', cat: 'services', type: 'bld', kind: 'plaza', icon: '⛲', name: Tr("Praça"), cost: 200, unlock: 0, radius: 5, cov: 'park', upkeep: 4, noRoad: true,
    desc: Tr("Pequena praça com chafariz: deixa o povo feliz num raio de 5 (como um parque menor). Barata.") },
  { id: 'fair', cat: 'services', type: 'bld', kind: 'fair', fp: [2, 1], icon: '🧺', name: Tr("Feira livre"), cost: 450, unlock: 0, radius: 6, cov: 'shop', jobs: 4, upkeep: 8,
    desc: Tr("Barracas de frutas e artesanato: atendem como comércio num raio de 6 (os moradores deixam de reclamar da falta de lojas) e dão 4 empregos. Precisa de estrada.") },
  { id: 'kiosk', cat: 'services', type: 'bld', kind: 'kiosk', icon: '🍹', name: Tr("Quiosque de praia"), cost: 350, unlock: 0, radius: 4, cov: 'shop', jobs: 2, upkeep: 5, earn: 35, needsBeach: true, noRoad: true,
    desc: Tr("Coco gelado na areia: $35/mês (mais no verão, menos no inverno) e atende como comércio num raio de 4. Só pode ser construído na PRAIA.") },
  { id: 'lookout', cat: 'services', type: 'bld', kind: 'lookout', icon: '🔭', name: Tr("Mirante"), cost: 700, unlock: 0, radius: 7, cov: 'park', jobs: 1, upkeep: 8, earn: 30, needsHill: true, noRoad: true,
    desc: Tr("Plataforma com luneta no alto do morro: vista linda, felicidade num raio de 7 e $30/mês de turismo. Só pode ser construído em MORRO (2 degraus ou mais).") },
  { id: 'empty', cat: 'trash', type: 'empty', icon: '🚛', name: Tr("Esvaziar aterro"), cost: 0, unlock: 30, upkeep: 0,
    desc: Tr("Clique num aterro cheio para esvaziá-lo: caminhões levam o lixo embora por $0,06 a cada unidade armazenada (um aterro lotado custa uns $240). É bem mais barato que construir outro.") },
  { id: 'dump', cat: 'trash', type: 'bld', kind: 'dump', fp: [2, 2], icon: '🗑️', name: Tr("Aterro sanitário"), cost: 900, unlock: 30, radius: 5, use: 1, jobs: 3, upkeep: 18, fleet: 2, cap: 4000,
    desc: Tr("Recolhe o lixo de toda a cidade ligada a ele por estrada, não importa a distância: pode ficar longe das casas! Enche com o tempo. Cheira mal num raio de 5 (o círculo mostrado), então mantenha longe de moradias.") },
  { id: 'burner', cat: 'trash', type: 'bld', kind: 'burner', fp: [2, 2], icon: '♨️', name: Tr("Usina de incineração"), cost: 3500, unlock: 250, radius: 4, power: 10, jobs: 8, upkeep: 60, fleet: 3, cap: 400, burn: 5,
    desc: Tr("Recolhe e queima o lixo de toda a cidade ligada a ela por estrada, não importa a distância, e gera +10 MW enquanto houver lixo. Solta fumaça num raio de 4 (o círculo mostrado): fique longe das casas. Ligue-a com fiação.") },

  { id: 'erase', cat: 'demolish', type: 'erase', icon: '🧨', name: Tr("Demolir tudo"), cost: 0, unlock: 0,
    desc: Tr("Remove, por clique: prédio → poste → cano → zona → estrada. (Clique direito rápido também demole.)") },
  { id: 'erase_pole', cat: 'demolish', type: 'erase', only: 'pole', icon: '✂️', name: Tr("Remover fiação"), cost: 0, unlock: 0,
    desc: Tr("Remove SÓ os postes/fios, sem mexer em mais nada.") },
  { id: 'flatten', cat: 'demolish', type: 'terrain', icon: '⛏️', name: Tr("Aplainar morro"), cost: 220, unlock: 0,
    desc: Tr("Remove um degrau do morro (terraplanagem é cara: $220 por degrau, cada tile). O tile precisa estar vazio. Prédios grandes só cabem em terreno plano.") },
  { id: 'erase_pipe', cat: 'demolish', type: 'erase', only: 'pipe', icon: '🪠', name: Tr("Remover canos"), cost: 0, unlock: 0,
    desc: Tr("Remove SÓ os canos, sem mexer em mais nada.") },
  { id: 'erase_sewer', cat: 'demolish', type: 'erase', only: 'sewer', icon: '🧹', name: Tr("Remover esgoto"), cost: 0, unlock: 0,
    desc: Tr("Remove SÓ os canos de esgoto, sem mexer em mais nada.") },
];
// ---------- Pré-requisitos: para comprar certas coisas é preciso já ter outras (tipo de prédio, porte mínimo) ----------
// Porte: 1 = básico, 2 = evoluído (cidade com 2.500 hab.), 3 = máximo (15.000 hab.). O prédio evolui sozinho quando a cidade cresce e há caixa.
const REQS = {
  buy: [['cityhall', 1]], avenue: [['cityhall', 1]],
  fire: [['cityhall', 1]], police: [['cityhall', 1]], bank: [['cityhall', 1]], clinic: [['cityhall', 1]], school: [['cityhall', 1]], radio: [['cityhall', 1]],
  coal: [['cityhall', 1]], wind: [['cityhall', 1]], solar: [['cityhall', 1]], intake: [['cityhall', 1]], stp: [['cityhall', 1]],
  gas: [['cityhall', 2]], hydro: [['cityhall', 2]], tower: [['cityhall', 2]], burner: [['cityhall', 1], ['dump', 1]],
  desal: [['cityhall', 3]], nuclear: [['cityhall', 3], ['police', 1], ['fire', 1]],
  stadium: [['cityhall', 2], ['police', 1], ['fire', 1]],
  airport: [['cityhall', 3], ['police', 2], ['fire', 2], ['clinic', 2]],
};
TOOLS.forEach(t => { if (REQS[t.id]) t.req = REQS[t.id]; });
export const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t]));
export const RES_NAME = { forest: Tr("floresta (árvores)"), stone: 'rochas', ore: Tr("uma jazida de minério"), fish: 'cardumes' };
export const KIND_NAME = { outfall: Tr("Emissário de esgoto"), busstop: Tr("Ponto de ônibus"), sawmill: Tr("Serraria"), quarry: Tr("Pedreira"), mine: Tr("Mina"), fishport: Tr("Porto pesqueiro"), farm: Tr("Fazenda"), greenhouse: Tr("Estufa"), plaza: Tr("Praça"), fair: Tr("Feira livre"), kiosk: Tr("Quiosque de praia"), lookout: Tr("Mirante"), house: Tr("Casa"), shop: Tr("Loja"), factory: Tr("Fábrica"), coal: Tr("Usina a carvão"), wind: Tr("Usina eólica"), solar: Tr("Usina solar"),
  well: Tr("Poço artesiano"), park: Tr("Parque"), clinic: Tr("Clínica"), school: Tr("Escola"), police: Tr("Delegacia"), bank: Tr("Banco"), fire: Tr("Bombeiros"), radio: Tr("Estação de rádio"),
  cityhall: Tr("Prefeitura"), dump: Tr("Aterro sanitário"), burner: Tr("Usina de incineração"), nuclear: Tr("Usina nuclear"), tower: Tr("Estação de tratamento de água"),
  diesel: Tr("Gerador a diesel"), gas: Tr("Termelétrica a gás"), hydro: Tr("Hidrelétrica"), intake: Tr("Captação de água"), desal: Tr("Dessalinizadora"), stp: Tr("Estação de esgoto"), stadium: Tr("Estádio"), airport: Tr("Aeroporto") };
export const BLOCK_NAME = { water: Tr("água"), ice: Tr('lago congelado'), rock: 'rocha', tree: 'floresta' };

// Necessidades dos moradores. pen = queda de felicidade; from = população a partir da qual passam a exigir.
export const NEEDS = {
  noroad: { icon: '🚧', pen: 50, from: 0, text: Tr("sem acesso por estrada"), quotes: [Tr("Nossa rua sumiu! Como a gente sai de casa?")] },
  power:  { icon: '⚡', pen: 40, from: 0, text: Tr("sem energia (falta fiação)"), quotes: [Tr("Estamos sem energia elétrica! Passem a fiação até aqui!"), Tr("Apagão! Falta fio ou falta usina!")] },
  water:  { icon: '💧', pen: 40, from: 0, text: Tr("sem água (faltam canos)"), quotes: [Tr("A torneira secou! Queremos água encanada!"), Tr("Sem água não dá. Passem os canos do poço até aqui!")] },
  sewer:  { icon: '🚽', pen: 16, from: 60, text: Tr("sem rede de esgoto"), quotes: [Tr("Esgoto a céu aberto na rua! Queremos rede de esgoto e tratamento."), Tr("O cheiro de esgoto é insuportável. Cadê a rede?")] },
  smog:   { icon: '😷', pen: 24, from: 0, text: Tr("fumaça e cheiro"), quotes: [Tr("Essa fumaça e esse cheiro estão nos matando! Afastem a indústria, a usina e o lixão."), Tr("Não aguentamos mais o ar poluído!")] },
  noise:  { icon: '🔊', pen: 18, from: 0, text: Tr("barulho da indústria"), quotes: [Tr("Esse barulho de fábrica não deixa ninguém dormir!"), Tr("Quem foi o gênio que pôs uma fábrica do lado das casas?")] },
  trash:  { icon: '🗑️', pen: 18, from: 8, text: Tr('lixo acumulado'), quotes: [Tr("O lixo está se acumulando na porta! Cadê o caminhão?"), Tr("Cheiro de lixo por toda parte! Precisamos de coleta!")] },
  fire:   { icon: '🚒', pen: 12, from: 45, text: Tr("sem bombeiros por perto"), quotes: [Tr("Se pegar fogo aqui, quem vai apagar? Queremos bombeiros!"), Tr("Precisamos de um quartel de bombeiros!")] },
  police: { icon: '👮', pen: 14, from: 70, text: Tr('sem policiamento'), quotes: [Tr("Está perigoso! Queremos uma delegacia."), Tr("Roubaram minha loja... cadê a polícia?")] },
  traffic:{ icon: '🚦', pen: 14, from: 70, text: Tr("trânsito congestionado"), quotes: [Tr("Essa rua está parada! Precisamos de uma via maior."), Tr("Trânsito o dia inteiro! Alarguem a rua.")] },
  job:    { icon: '💼', pen: 16, from: 30, text: 'desempregados', quotes: [Tr("Não tem emprego pra ninguém! Construam comércio ou indústria."), Tr("Estamos desempregados!")] },
  shop:   { icon: '🏪', pen: 14, from: 15, text: Tr("sem comércio por perto"), quotes: [Tr("Queremos um comércio perto de casa!"), Tr("Onde faço compras? Zona comercial já!")] },
  park:   { icon: '🌳', pen: 16, from: 20, text: Tr("sem parque por perto"), quotes: [Tr("Queremos um parque para as crianças!"), Tr("Cadê o parque? Precisamos de área verde!")] },
  paved:  { icon: '🛣️', pen: 14, from: 30, text: Tr("rua de terra"), quotes: [Tr("Essa poeira é um horror, asfaltem a rua!"), Tr("Rua de terra é coisa de vilarejo. Queremos asfalto!")] },
  clinic: { icon: '🏥', pen: 12, from: 110, text: Tr("sem clínica por perto"), quotes: [Tr("Precisamos de uma clínica!"), Tr("Ninguém atende a gente aqui, queremos um hospital!")] },
  school: { icon: '🎓', pen: 12, from: 160, text: Tr("sem escola por perto"), quotes: [Tr("Nossos filhos precisam de uma escola!")] },
  radio:  { icon: '📻', pen: 8, from: 200, text: Tr("sem rádio na região"), quotes: [Tr("Aqui não pega nem rádio! Queremos uma estação!"), Tr("Que tédio... falta uma estação de rádio pra animar a cidade.")] },
};
export const NEED_ORDER = ['noroad', 'power', 'water', 'sewer', 'smog', 'noise', 'trash', 'traffic', 'fire', 'police', 'park', 'shop', 'job', 'paved', 'clinic', 'school', 'radio'];
export const EXTRA_ICONS = { fear: '😨', cust: '🛒', fire_now: '🔥', crime: '🚨', full: '🈵', joy: '😊', sad: '🤢' };


// ---------- Serviços que evoluem com a cidade ----------
// Quando a população passa de TIER_POP, o prédio é modernizado (paga-se uma parte do preço): alcance, empregos e veículos crescem — e a manutenção também.
export const TIER_POP = [0, 2500, 15000];
export const TIER_POP_KIND = { cityhall: [0, 400, 2500] };   // a Prefeitura evolui mais cedo
export const TIER_BASE = { cityhall: 2400 };               // preço-base da modernização da Prefeitura (a inicial é barata)
export const TIER_MULT = { radius: [1, 1.35, 1.8], jobs: [1, 2, 4], upkeep: [1, 1.8, 3.2], fleet: [1, 2, 3], cap: [1, 2.5, 5], cost: [0, 0.8, 2.0] };
export const TIER_NAMES = {
  cityhall: [Tr("Prefeitura"), Tr("Prefeitura e secretarias"), Tr("Centro administrativo")],
  fire: [Tr("Posto de bombeiros"), Tr("Quartel de bombeiros"), Tr("Central de bombeiros")],
  police: [Tr("Delegacia"), Tr("Distrito policial"), Tr("Batalhão de polícia")],
  clinic: [Tr("Posto de saúde"), Tr("Clínica"), Tr("Hospital regional")],
  school: [Tr("Escola"), Tr("Colégio"), Tr("Universidade")],
  radio: [Tr("Rádio comunitária"), Tr("Emissora de rádio"), Tr("Rede de rádio e TV")],
  stp: [Tr("ETE primária"), Tr("ETE secundária"), Tr("ETE terciária (reuso)")],
};

// Leis municipais (exigem a Prefeitura): cada uma tem um custo mensal e muda a cidade.
export const POLICIES = [
  { id: 'recycle', icon: '♻️', name: Tr("Coleta seletiva"), cost: pop => 60 + pop * 0.12, desc: Tr("Gera 40% menos lixo: aterro e incinerador duram muito mais.") },
  { id: 'saving', icon: '💡', name: Tr("Economia de energia"), cost: pop => 80 + pop * 0.15, desc: Tr("Campanha de consumo consciente: casas, lojas e fábricas gastam 10% menos energia.") },
  { id: 'industry', icon: '🏭', name: Tr("Incentivo à indústria"), cost: pop => 0, desc: Tr("Isenções para fábricas: elas rendem +30%, mas o povo reclama do barulho (−2 de felicidade).") },
  { id: 'tourism', icon: '🏖️', name: Tr("Turismo costeiro"), cost: pop => 100 + pop * 0.1, desc: Tr("Campanha de marketing: lojas rendem +15%.") },
];
// Eventos aleatórios (rolam no fim de alguns meses): bons e ruins, para a cidade nunca ficar parada.
export const EVENTS = [
  { id: 'boom', w: 3, text: Tr("📈 Boom econômico! A arrecadação sobe 25% pelos próximos 3 meses."), mult: 1.25, months: 3 },
  { id: 'tourists', w: 2, text: Tr("🏖️ Temporada de turistas: o comércio rende mais (+20%) por 2 meses."), mult: 1.2, months: 2, season: 'summer' },
  { id: 'strike', w: 2, text: Tr("🚧 Greve geral: a arrecadação cai 25% por 2 meses."), mult: 0.75, months: 2, minPop: 300 },
  { id: 'grant', w: 3, text: Tr("🏛️ Verba federal liberada para a cidade!"), money: pop => 300 + pop * 1.5 },
  { id: 'storm', w: 2, text: Tr("⛈️ Tempestade! Os reparos custaram caro."), money: pop => -(200 + pop * 1.2), minPop: 150 },
  { id: 'fine', w: 1, text: Tr("🌫️ Multa ambiental: a poluição da cidade chegou aos jornais."), money: pop => -(150 + pop * 0.8), minPop: 500, smog: true },
];

export const VERSION = '1.4';
export const VERSION_DATE = Tr("dezembro de 2026");
export const DEV_URL = 'https://sobrechr.web.app/';
