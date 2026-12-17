// Salvar / carregar. O arquivo é um JSON com número de versão: ao carregar, `migrate` adapta saves antigos
// (campos novos ganham valores padrão, coisas que não existem mais são descartadas), então atualizações do jogo
// não quebram o progresso de ninguém.
import { Tr } from './i18n.js';
import { SIZE, TOOLS, BIOMES, ROAD_TIER, HOUSE, MAX_LEVEL, NCH, CHUNK, ROAD_WEAR } from './config.js';

export const SAVE_VERSION = 6;
export const AUTO_KEY = Tr("tundra.auto");
const GAME = 'tundra-city';
const num = (v, d, a = -Infinity, b = Infinity) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, +v)) : d);
const AUTO_KINDS = new Set(['house', 'shop', 'factory']);
const BLD_KINDS = new Set(TOOLS.filter(t => t.type === 'bld').map(t => t.kind));

export function serialize(city, biomeId) {
  const roads = [], zones = [], poles = [], pipes = [], sewers = [];
  for (const col of city.w.tiles) for (const t of col) {
    if (t.road) roads.push([t.x, t.z, t.road, t.age || 0, (t.rb ? 1 : 0) | (t.bike ? 2 : 0) | (t.zebra ? 4 : 0)]);
    if (t.zone) zones.push([t.x, t.z, t.zone]);
    if (t.pole) poles.push(t.pylon ? [t.x, t.z, 1] : [t.x, t.z]);
    if (t.pipe) pipes.push([t.x, t.z]);
    if (t.sewer) sewers.push([t.x, t.z]);
  }
  return {
    game: GAME, v: SAVE_VERSION, savedAt: new Date().toISOString(), biome: biomeId,
    money: Math.round(city.money), month: city.month, stepN: city.stepN, hour: +city.hour.toFixed(2), tax: city.tax,
    claimed: [...city.claimed], policies: [...city.policies], hist: city.hist.slice(-120),
    grants: city.grants, burned: city.burned, owned: [...city.owned], roads, zones, poles, pipes, sewers, won: city.won, debt: Math.round(city.debt),
    buildings: city.buildings.map(b => ({ k: b.kind, x: b.x, z: b.z, l: b.level, p: b.pop, h: Math.round(b.happy), t: Math.round(b.trash), s: Math.round(b.stock), f: b.filter ? 1 : 0, ...(b.sc ? { sc: [Math.round(b.sc[0] * 10) / 10, Math.round(b.sc[1] * 10) / 10] } : {}) })),
  };
}

// valida e atualiza qualquer save (de qualquer versão) para o formato atual; devolve null se não for um save do jogo
export function migrate(raw) {
  if (!raw || typeof raw !== 'object' || (raw.game && raw.game !== GAME)) return null;
  const d = { ...raw };
  const v = num(d.v, 1);
  d.biome = BIOMES[d.biome] ? d.biome : 'coast';
  d.money = num(d.money, 3000); d.month = Math.max(1, Math.floor(num(d.month, 1))); d.stepN = Math.max(0, Math.floor(num(d.stepN, 0)));
  d.hour = num(d.hour, 9, 0, 24) % 24; d.tax = Math.round(num(d.tax, 9, 3, 20)); d.grants = num(d.grants, 0); d.burned = num(d.burned, 0);
  for (const k of ['roads', 'zones', 'poles', 'pipes', 'sewers', 'buildings']) d[k] = Array.isArray(d[k]) ? d[k] : [];
  // v1 (antes dos terrenos): não existia "owned" → compra todos os terrenos que têm algo construído
  // v1–v3 (mapa único 36×36): o mapa antigo vira a área inicial do mundo novo, então desloca tudo para lá
  const [sa, sb] = BIOMES[d.biome].start;
  if (v < 4) {
    const ox = sa * CHUNK, oz = sb * CHUNK;
    for (const k of ['roads', 'zones', 'poles', 'pipes', 'sewers']) d[k] = d[k].map(e => (Array.isArray(e) ? [e[0] + ox, e[1] + oz, ...e.slice(2)] : e));
    d.buildings = d.buildings.map(b => (b ? { ...b, x: b.x + ox, z: b.z + oz } : b));
    d.owned = null;
  }
  if (!Array.isArray(d.owned) || d.owned.length !== NCH * NCH) {
    const own = new Uint8Array(NCH * NCH); own[sa * NCH + sb] = 1;
    const mark = (x, z) => { if (x >= 0 && z >= 0 && x < SIZE && z < SIZE) own[Math.floor(x / CHUNK) * NCH + Math.floor(z / CHUNK)] = 1; };
    for (const a of [d.roads, d.zones, d.poles, d.pipes, d.buildings]) for (const e of a) Array.isArray(e) ? mark(e[0], e[1]) : mark(e?.x, e?.z);
    d.owned = [...own];
  }
  d.owned = d.owned.map(x => (x ? 1 : 0));
  let pop = 0; for (const b of d.buildings) if (b?.k === 'house') pop += num(b.p, 0);
  d.claimed = Array.isArray(d.claimed) ? d.claimed.filter(x => typeof x === 'string') : null;   // saves antigos (com níveis): os marcos já cumpridos entram sem prêmio
  d.v = SAVE_VERSION;
  return d;
}

// aplica um save (já migrado) numa cidade recém-criada com o mesmo bioma
export function apply(city, d) {
  const w = city.w, T = w.tiles, ok = (x, z) => Number.isInteger(x) && Number.isInteger(z) && x >= 0 && z >= 0 && x < SIZE && z < SIZE && !T[x][z].block;
  city.money = d.money; city.month = d.month; city.stepN = d.stepN; city.hour = d.hour; city.tax = d.tax; city.claimed = new Set(d.claimed || []); city.legacy = !d.claimed;
  city.grants = d.grants; city.burned = d.burned; city.owned = Uint8Array.from(d.owned);
  for (const [x, z, r, age, fl] of d.roads) if (ok(x, z) && ROAD_TIER[r]) {
    w.setRoad(x, z, r); const t = T[x][z]; t.age = Number.isFinite(age) ? age : 0; t.rb = !!(fl & 1); t.bike = !!(fl & 2); t.zebra = !!(fl & 4); t.worn = t.age >= ROAD_WEAR[r];
    if (t.worn || fl) w.setMod(x, z, 'worn', t.worn);
  }
  for (const [x, z, k] of d.zones) if (ok(x, z) && ['res', 'com', 'ind'].includes(k) && !T[x][z].road) w.setZone(x, z, k);
  for (const [x, z, p] of d.poles) if (ok(x, z)) w.setPole(x, z, true, p === 1);
  for (const [x, z] of d.pipes) if (ok(x, z)) w.setPipe(x, z, true);
  for (const [x, z] of d.sewers) if (ok(x, z)) w.setSewer(x, z, true);
  city.policies = new Set(Array.isArray(d.policies) ? d.policies.filter(x => typeof x === 'string') : []);
  city.hist = Array.isArray(d.hist) ? d.hist.filter(h => h && Number.isFinite(h.pop) && Number.isFinite(h.money)).slice(-240) : [];
  city.won = !!d.won; city.debt = Math.max(0, num(d.debt, 0));
  for (const e of d.buildings) {
    if (!e || !ok(e.x, e.z) || T[e.x][e.z].b) continue;
    const auto = AUTO_KINDS.has(e.k);
    if (!auto && !BLD_KINDS.has(e.k)) continue;       // prédio que não existe mais nesta versão
    const max = auto ? MAX_LEVEL[e.k] : 1;
    const b = city.addBuilding(e.k, e.x, e.z, Math.min(max, Math.max(1, Math.floor(num(e.l, 1)))), false);
    b.pop = auto && e.k === 'house' ? Math.min(HOUSE.cap[b.level], num(e.p, 0, 0)) : 0;
    b.happy = num(e.h, 70, 0, 100); b.trash = num(e.t, 0, 0, 60); b.stock = num(e.s, 0, 0); b.filter = e.f === 1; if (Array.isArray(e.sc)) b.sc = [num(e.sc[0], 0, 0, 40), num(e.sc[1], 0, 0, 40)];
  }
  for (let i = 0; i < d.owned.length; i++) if (d.owned[i]) city.w.reveal(Math.floor(i / NCH), i % NCH);
  city.plotsVer++;
}

// Miniatura da cidade desenhada na hora a partir dos dados do save (nada de imagem dentro do JSON).
const FP = Object.fromEntries(TOOLS.filter(t => t.type === 'bld').map(t => [t.kind, t.fp ? t.fp[0] : 1]));
const BCOL = { house: '#e8704a', shop: '#4aa3e8', factory: '#9a9a9a', park: '#3fae4f', cityhall: '#ffffff', dump: '#8a6a40', burner: '#8a6a40',
  diesel: '#f5d142', coal: '#f5d142', wind: '#f5d142', solar: '#f5d142', gas: '#f5d142', hydro: '#f5d142', nuclear: '#f5d142',
  well: '#42d4e8', intake: '#42d4e8', tower: '#42d4e8', desal: '#42d4e8', stp: '#a0723c', outfall: '#a0723c' };
export function drawMini(cv, d) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.fillStyle = '#26331f'; g.fillRect(0, 0, W, H);
  if (!d) return;
  const pts = [...d.roads.map(r => [r[0], r[1]]), ...d.zones.map(z => [z[0], z[1]]), ...d.buildings.filter(Boolean).map(b => [b.x, b.z])];
  if (!pts.length) return;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  x0 -= 2; z0 -= 2; x1 += 3; z1 += 3;
  const sc = Math.max(1, Math.min(8, Math.floor(Math.min(W / (x1 - x0), H / (z1 - z0))))), ox = Math.floor((W - (x1 - x0) * sc) / 2), oz = Math.floor((H - (z1 - z0) * sc) / 2);
  const rect = (x, z, w, col) => { g.fillStyle = col; g.fillRect(ox + (x - x0) * sc, oz + (z - z0) * sc, w * sc, w * sc); };
  for (const [x, z, k] of d.zones) rect(x, z, 1, k === 'res' ? '#4f7a3a' : k === 'com' ? '#3a6a8c' : '#7a6440');
  for (const [x, z, k] of d.roads) rect(x, z, 1, k === 'avenue' ? '#ffd966' : k === 'paved' ? '#d4d4d4' : '#a98760');
  for (const b of d.buildings) if (b) rect(b.x, b.z, FP[b.k] || 1, BCOL[b.k] || '#d8b4ff');
}
