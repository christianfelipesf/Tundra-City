// Metas e níveis da cidade (como os marcos do Cities: Skylines): cumprir as metas sobe o nível,
// dá um prêmio em dinheiro e libera construções, terrenos e tipos de rua.
import { LEVEL_POP, MAX_PLOTS, TOOLS, levelNeeded } from './config.js';

const g = (text, test, prog) => ({ text, test, prog });
const has = k => g(`Construir: ${k.name}`, c => (c.cnt[k.kind] || 0) >= 1, c => [Math.min(1, c.cnt[k.kind] || 0), 1]);
const cnt = (text, key, n) => g(text, c => (c.cnt[key] || 0) >= n, c => [Math.min(n, c.cnt[key] || 0), n]);
const pop = n => g(`Chegar a ${n} habitantes`, c => c.pop >= n, c => [Math.min(n, c.pop), n]);
const happy = n => g(`Satisfação média de ${n}%`, c => c.pop >= 10 && c.happy >= n, c => [Math.min(n, Math.round(c.happy)), n]);

// goals[i] = o que falta para sair do nível i+1 e chegar ao nível i+2
export const MILESTONES = [
  { name: 'Acampamento', reward: 0, goals: [
    pop(30), cnt('Ter uma usina e um poço', 'base', 2), cnt('Ter 1 loja funcionando', 'shop', 1)] },
  { name: 'Vilarejo', reward: 1200, goals: [
    pop(100), happy(60), cnt('Asfaltar 10 trechos de rua', 'paved', 10)] },
  { name: 'Vila', reward: 2500, goals: [
    pop(250), cnt('Ter bombeiros', 'fire', 1), cnt('Ter um aterro ou incinerador', 'trashplant', 1), cnt('Ter 1 fábrica', 'factory', 1)] },
  { name: 'Cidade pequena', reward: 4500, goals: [
    pop(500), happy(65), cnt('Ter polícia', 'police', 1), cnt('Ter uma clínica', 'clinic', 1), cnt('Ter 2 parques', 'park', 2)] },
  { name: 'Cidade', reward: 8000, goals: [
    pop(900), happy(65), cnt('Ter uma escola', 'school', 1), cnt('Ter uma rádio', 'radio', 1), cnt('Ter 8 trechos de avenida', 'avenue', 8)] },
  { name: 'Grande cidade', reward: 14000, goals: [
    pop(1500), happy(68), g('Ter um prédio residencial de nível 4', c => c.cnt.maxHouse >= 4, c => [Math.min(4, c.cnt.maxHouse), 4]),
    g('Ter uma loja de nível 4', c => c.cnt.maxShop >= 4, c => [Math.min(4, c.cnt.maxShop), 4])] },
  { name: 'Metrópole', reward: 25000, goals: [
    pop(2500), happy(70), g('Ter um arranha-céu residencial (nível 5)', c => c.cnt.maxHouse >= 5, c => [Math.min(5, c.cnt.maxHouse), 5]),
    g('Ter um arranha-céu comercial (nível 5)', c => c.cnt.maxShop >= 5, c => [Math.min(5, c.cnt.maxShop), 5])] },
  { name: 'Megalópole', reward: 40000, goals: [] },
];
export const MAX_LVL = MILESTONES.length;

export const goalsOf = c => (MILESTONES[c.lvl - 1]?.goals || []).map(q => ({ text: q.text, ok: q.test(c), prog: q.prog(c) }));

// o que o próximo nível libera (para mostrar no painel)
export function unlocksOf(lvl) {
  const L = TOOLS.filter(t => levelNeeded(t.unlock) === lvl && t.unlock > 0).map(t => `${t.icon} ${t.name}`);
  L.push(`🗺️ Até ${MAX_PLOTS[lvl - 1]} terrenos`);
  if (lvl === 3) L.push('🏘️ Prédios de nível 3');
  if (lvl === 6) L.push('🏙️ Prédios de nível 4');
  if (lvl === 7) L.push('🌆 Arranha-céus (nível 5)');
  return L;
}

// dá o nível mais alto cuja meta de população já foi superada (usado ao carregar jogos antigos)
export const levelForPop = p => { let l = 1; LEVEL_POP.forEach((q, i) => { if (p >= q) l = i + 1; }); return Math.min(l, MAX_LVL); };
