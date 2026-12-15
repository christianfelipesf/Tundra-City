// Metas e níveis da cidade (como os marcos do Cities: Skylines): cumprir as metas sobe o nível,
// dá um prêmio em dinheiro e libera construções, áreas e tipos de rua.
import { LEVEL_POP, MAX_PLOTS, TOOLS, levelNeeded } from './config.js';

const g = (text, test, prog) => ({ text, test, prog });
const has = k => g(`Construir: ${k.name}`, c => (c.cnt[k.kind] || 0) >= 1, c => [Math.min(1, c.cnt[k.kind] || 0), 1]);
const cnt = (text, key, n) => g(text, c => (c.cnt[key] || 0) >= n, c => [Math.min(n, c.cnt[key] || 0), n]);
const pop = n => g(`Chegar a ${n} habitantes`, c => c.pop >= n, c => [Math.min(n, c.pop), n]);
const happy = n => g(`Satisfação média de ${n}%`, c => c.pop >= 10 && c.happy >= n, c => [Math.min(n, Math.round(c.happy)), n]);

// ----- tempo de jogo -----
// A campanha inteira foi desenhada para ~24 h de jogo a 2× (1 mês = 7,5 s reais; 1 ano = 12 meses = 90 s).
// Cada nível exige também uma "idade mínima" da cidade, somando as horas abaixo (a 4× o tempo cai pela metade; a 1× dobra).
export const SECONDS_PER_MONTH_2X = 7.5;
export const LEVEL_HOURS = [0.15, 0.3, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.7, 1.9, 2.1, 2.3, 2.5, 2.8, 4.25];   // horas (a 2×) para sair de cada nível
export const AGE_MONTHS = LEVEL_HOURS.reduce((a, h) => (a.push(Math.round((a.at(-1) || 0) + h * 3600 / SECONDS_PER_MONTH_2X)), a), []);
const age = i => g(`Cidade com ${Math.round(AGE_MONTHS[i] / 12)} anos de existência`, c => c.month >= AGE_MONTHS[i], c => [Math.min(Math.round(AGE_MONTHS[i] / 12), Math.floor(c.month / 12)), Math.round(AGE_MONTHS[i] / 12)]);
const areas = n => g(`Ter ${n} áreas compradas`, c => c.ownedCount() >= n, c => [Math.min(n, c.ownedCount()), n]);

// goals[i] = o que falta para sair do nível i+1 e chegar ao nível i+2
export const MILESTONES = [
  { name: 'Acampamento', reward: 0, goals: [
    pop(30), cnt('Ter uma usina e um poço', 'base', 2), cnt('Ter 1 loja funcionando', 'shop', 1), age(0)] },
  { name: 'Vilarejo', reward: 1200, goals: [
    pop(100), happy(60), cnt('Asfaltar 10 trechos de rua', 'paved', 10), age(1)] },
  { name: 'Vila', reward: 2500, goals: [
    pop(250), cnt('Ter bombeiros', 'fire', 1), cnt('Ter um aterro ou incinerador', 'trashplant', 1), cnt('Ter 1 fábrica', 'factory', 1), age(2)] },
  { name: 'Cidade pequena', reward: 4500, goals: [
    pop(500), happy(65), cnt('Ter polícia', 'police', 1), cnt('Ter uma clínica', 'clinic', 1), cnt('Ter 2 parques', 'park', 2), age(3)] },
  { name: 'Cidade', reward: 8000, goals: [
    pop(900), happy(65), cnt('Ter uma escola', 'school', 1), cnt('Ter uma rádio', 'radio', 1), cnt('Ter 8 trechos de avenida', 'avenue', 8), age(4)] },
  { name: 'Grande cidade', reward: 14000, goals: [
    pop(1500), happy(68), g('Ter um prédio residencial de nível 4', c => c.cnt.maxHouse >= 4, c => [Math.min(4, c.cnt.maxHouse), 4]),
    g('Ter uma loja de nível 4', c => c.cnt.maxShop >= 4, c => [Math.min(4, c.cnt.maxShop), 4]), age(5)] },
  { name: 'Metrópole', reward: 25000, goals: [
    pop(2500), happy(70), g('Ter um arranha-céu residencial (nível 5)', c => c.cnt.maxHouse >= 5, c => [Math.min(5, c.cnt.maxHouse), 5]),
    g('Ter um arranha-céu comercial (nível 5)', c => c.cnt.maxShop >= 5, c => [Math.min(5, c.cnt.maxShop), 5]), age(6)] },
  { name: 'Metrópole regional', reward: 40000, goals: [
    pop(4000), happy(70), areas(4), cnt('Ter 3 fábricas', 'factory', 3), age(7)] },
  { name: 'Polo econômico', reward: 60000, goals: [
    pop(6500), happy(72), areas(5), cnt('Ter 4 escolas', 'school', 4), cnt('Ter 3 clínicas', 'clinic', 3), age(8)] },
  { name: 'Capital estadual', reward: 90000, goals: [
    pop(10000), happy(72), areas(6), cnt('Ter 2 usinas nucleares', 'nuclear', 2), cnt('Ter 3 torres de água', 'tower', 3), age(9)] },
  { name: 'Capital nacional', reward: 130000, goals: [
    pop(15000), happy(74), cnt('Ter 12 parques', 'park', 12), cnt('Ter 4 delegacias', 'police', 4), cnt('Ter 4 bombeiros', 'fire', 4), age(10)] },
  { name: 'Cidade global', reward: 190000, goals: [
    pop(22000), happy(74), areas(7), cnt('Ter 4 rádios', 'radio', 4), cnt('Ter 60 trechos de avenida', 'avenue', 60), age(11)] },
  { name: 'Megacidade', reward: 270000, goals: [
    pop(32000), happy(75), areas(8), cnt('Ter 5 usinas nucleares', 'nuclear', 5), cnt('Ter 6 torres de água', 'tower', 6), age(12)] },
  { name: 'Megalópole', reward: 380000, goals: [
    pop(45000), happy(76), cnt('Ter 2 usinas de incineração', 'burner', 2), cnt('Ter 8 escolas', 'school', 8), cnt('Ter 6 clínicas', 'clinic', 6), age(13)] },
  { name: 'Hipercidade', reward: 520000, goals: [
    pop(60000), happy(78), areas(9), cnt('Ter 10 usinas nucleares', 'nuclear', 10), cnt('Ter 12 torres de água', 'tower', 12), age(14)] },
  { name: 'Capital do mundo', reward: 800000, goals: [] },
];
export const MAX_LVL = MILESTONES.length;

export const goalsOf = c => (MILESTONES[c.lvl - 1]?.goals || []).map(q => ({ text: q.text, ok: q.test(c), prog: q.prog(c) }));

// o que o próximo nível libera (para mostrar no painel)
export function unlocksOf(lvl) {
  const L = TOOLS.filter(t => levelNeeded(t.unlock) === lvl && t.unlock > 0).map(t => `${t.icon} ${t.name}`);
  L.push(`🗺️ Até ${MAX_PLOTS[lvl - 1]} áreas`);
  if (lvl === 3) L.push('🏘️ Prédios de nível 3');
  if (lvl === 6) L.push('🏙️ Prédios de nível 4');
  if (lvl === 7) L.push('🌆 Arranha-céus (nível 5)');
  return L;
}

// dá o nível mais alto cuja meta de população já foi superada (usado ao carregar jogos antigos)
export const levelForPop = p => { let l = 1; LEVEL_POP.forEach((q, i) => { if (p >= q) l = i + 1; }); return Math.min(l, MAX_LVL); };
