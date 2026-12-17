// Marcos: objetivos opcionais ("construa X") que dão um prêmio em dinheiro. Não há níveis nem bloqueios:
// o limite do jogador é o que ele consegue pagar (ruas, prédios, áreas — o preço das áreas sobe a cada compra).
import { Tr, LOC } from './i18n.js';
const m = (id, text, test, prog, reward) => ({ id, text, test, prog, reward: Math.max(30, Math.round(60 * Math.pow(reward / 100, 0.62) / 10) * 10) });   // prêmios pequenos, crescendo devagar: ~$60 no começo, ~$250 em 1.000, ~$4 mil no valor 100.000 (a economia vem dos impostos, não dos marcos)
const cnt = (id, text, key, n, reward) => m(id, text, c => (c.cnt[key] || 0) >= n, c => [Math.min(n, c.cnt[key] || 0), n], reward);
const pop = (n, reward) => m('pop' + n, Tr`Chegar a ${n.toLocaleString(LOC)} habitantes`, c => c.pop >= n, c => [Math.min(n, c.pop), n], reward);
const happy = (n, reward) => m('happy' + n, Tr`Satisfação média de ${n}% (com 10+ moradores)`, c => c.pop >= 10 && c.happy >= n, c => [Math.min(n, Math.round(c.happy)), n], reward);
const areas = (n, reward) => m('areas' + n, Tr`Ter ${n} áreas`, c => c.ownedCount() >= n, c => [Math.min(n, c.ownedCount()), n], reward);

// ordem aproximada em que um jogador costuma cumprir
export const MARCOS = [
  cnt('roads', Tr("Construir 10 trechos de rua"), 'roads', 10, 100),
  cnt('base', Tr("Ter uma usina e um poço funcionando"), 'base', 2, 200),
  cnt('shop1', Tr("Ter 1 loja funcionando"), 'shop', 1, 150),
  pop(30, 300),
  cnt('cityhall1', Tr("Construir a Prefeitura"), 'cityhall', 1, 400),
  pop(100, 600),
  cnt('paved', Tr("Asfaltar 10 trechos de rua"), 'paved', 10, 400),
  happy(60, 500),
  cnt('dump', Tr("Ter um aterro ou incinerador"), 'trashplant', 1, 400),
  cnt('fire1', Tr("Ter bombeiros"), 'fire', 1, 500),
  cnt('factory1', Tr("Ter 1 fábrica"), 'factory', 1, 500),
  pop(250, 900),
  cnt('police1', Tr("Ter polícia"), 'police', 1, 700), cnt('clinic1', Tr("Ter uma clínica"), 'clinic', 1, 700),
  cnt('park2', Tr("Ter 2 parques"), 'park', 2, 500),
  cnt('farm1', Tr("Ter uma fazenda"), 'farm', 1, 300), cnt('sawmill1', Tr("Ter uma serraria"), 'sawmill', 1, 400),
  cnt('plaza1', Tr("Ter uma praça"), 'plaza', 1, 250), cnt('fair1', Tr("Ter uma feira livre"), 'fair', 1, 350),
  cnt('quarry1', Tr("Ter uma pedreira"), 'quarry', 1, 600), cnt('fishport1', Tr("Ter um porto pesqueiro"), 'fishport', 1, 600),
  cnt('kiosk1', Tr("Ter um quiosque de praia"), 'kiosk', 1, 300), cnt('lookout1', Tr("Ter um mirante num morro"), 'lookout', 1, 500),
  cnt('mine1', Tr("Ter uma mina (jazida fora da área inicial)"), 'mine', 1, 1200),
  pop(500, 1500), happy(65, 1000),
  cnt('school1', Tr("Ter uma escola"), 'school', 1, 1000), cnt('radio1', Tr("Ter uma rádio"), 'radio', 1, 1000),
  areas(2, 1500),
  cnt('avenue8', Tr("Ter 8 trechos de avenida"), 'avenue', 8, 1500),
  pop(900, 2500),
  cnt('wind1', Tr("Ter uma usina eólica ou solar"), 'clean', 1, 1500),
  m('house4', Tr("Ter um prédio residencial de nível 4"), c => c.cnt.maxHouse >= 4, c => [Math.min(4, c.cnt.maxHouse), 4], 3000),
  m('shop4', Tr("Ter uma loja de nível 4"), c => c.cnt.maxShop >= 4, c => [Math.min(4, c.cnt.maxShop), 4], 3000),
  pop(1500, 4000), areas(3, 3000), happy(70, 3000),
  m('house5', Tr("Ter um arranha-céu residencial (nível 5)"), c => c.cnt.maxHouse >= 5, c => [Math.min(5, c.cnt.maxHouse), 5], 6000),
  m('shop5', Tr("Ter um arranha-céu comercial (nível 5)"), c => c.cnt.maxShop >= 5, c => [Math.min(5, c.cnt.maxShop), 5], 6000),
  pop(2500, 8000), areas(4, 6000),
  cnt('factory3', Tr("Ter 3 fábricas"), 'factory', 3, 4000),
  pop(4000, 12000), cnt('school4', Tr("Ter 4 escolas"), 'school', 4, 6000), cnt('clinic3', Tr("Ter 3 clínicas"), 'clinic', 3, 6000),
  areas(5, 10000),
  cnt('stp1', Tr("Ter uma estação de tratamento de esgoto"), 'stp', 1, 3000),
  cnt('stadium1', Tr("Construir o estádio de futebol"), 'stadium', 1, 20000),
  cnt('tower1', Tr("Ter uma estação de tratamento de água"), 'tower', 1, 8000),
  cnt('nuclear1', Tr("Ter uma usina nuclear"), 'nuclear', 1, 15000),
  pop(6500, 20000), areas(6, 15000),
  cnt('park12', Tr("Ter 12 parques"), 'park', 12, 10000), cnt('avenue60', Tr("Ter 60 trechos de avenida"), 'avenue', 60, 12000),
  pop(10000, 35000), happy(75, 20000),
  areas(7, 25000), cnt('burner2', Tr("Ter 2 usinas de incineração"), 'burner', 2, 15000),
  pop(15000, 60000), cnt('nuclear4', Tr("Ter 4 usinas nucleares"), 'nuclear', 4, 40000),
  areas(8, 40000), pop(22000, 90000),
  pop(32000, 130000), areas(9, 70000),
  pop(45000, 200000), pop(60000, 300000),
  cnt('airport', Tr("✈️ Construir o aeroporto (objetivo final: zera o jogo)"), 'airport', 1, 200000),
];

export const marcosDone = (c, n = 4) => MARCOS.filter(q => !c.claimed.has(q.id)).slice(0, n).map(q => ({ text: q.text, reward: q.reward, ok: q.test(c), prog: q.prog(c) }));

// nome da cidade conforme o tamanho
export const RANKS = [[0, Tr("Acampamento")], [30, Tr("Vilarejo")], [100, Tr("Vila")], [300, Tr("Cidade pequena")], [900, Tr("Cidade")], [2500, Tr("Metrópole")], [10000, Tr("Megacidade")], [30000, Tr("Megalópole")], [60000, Tr("Capital do mundo")]];
export const rankOf = pop => { let r = RANKS[0][1]; for (const [p, n] of RANKS) if (pop >= p) r = n; return r; };
