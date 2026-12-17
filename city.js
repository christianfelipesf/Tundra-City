// Simulação da cidade: redes de energia e água, necessidades dos moradores, crescimento, economia e relógio.
import { Tr, LOC } from './i18n.js';
import { SIZE, STEP, MONTH_STEPS, START_MONEY, DIRS, TOOLS, TOOL, HOUSE, SHOP, FACTORY, NEEDS, NEED_ORDER, KIND_NAME, BLOCK_NAME, RES_NAME, BIOMES, POLICIES, EVENTS, seasonOf, SEASON_MODS, TIER_POP, TIER_POP_KIND, TIER_BASE, TIER_MULT, TIER_NAMES,
  INCOME_PER_PERSON, BANKRUPT, roadMult, DAY_SECONDS, nightLevel, ROAD_TIER, ROAD_NAME, ROAD_CAP, CHUNK, NCH, 
  plotPrice, MAX_LEVEL, incomeMult, ADMIN_PER_PERSON, ASSET_MIN, assetTaxRate, WEATHER, FESTS, NAMES, ROAD_WEAR } from './config.js';
import { sfx } from './audio.js';
import { MARCOS, marcosDone, rankOf } from './progress.js';
import { createView } from './buildings.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const COVER = ['bus', 'park', 'shop', 'clinic', 'school', 'police', 'fire', 'radio', 'stadium', 'smog', 'noise'];
const LAYER_ARR = { pole: 'ec', pipe: 'wc', sewer: 'sc' };
const FIRE_RISK = { factory: 4, coal: 3, burner: 2.5, shop: 1.5, house: 1, dump: 1.5 };
const NB8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const OFF_POLE = [];
for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx || dz) OFF_POLE.push([dx, dz]);
const KIND_OF = { res: 'house', com: 'shop', ind: 'factory' };
const tierOf = r => ROAD_TIER[r] || 0;
const OPT_NEEDS = ['fire', 'police', 'park', 'shop', 'paved', 'traffic', 'clinic', 'school', 'radio'], WISH_COOL = 90;   // 90 passos ≈ 3 meses de descanso
const CORE_NEEDS = new Set(['noroad', 'power', 'water', 'sewer', 'smog', 'noise', 'trash']);
const chunkOf = (x, z) => Math.floor(x / CHUNK) * NCH + Math.floor(z / CHUNK);

export class City {
  constructor(world, icons, say, vehicles, biomeId = 'coast') {
    this.w = world; this.icons = icons; this.say = say; this.vehicles = vehicles;
    this.biome = BIOMES[biomeId]; this.mods = this.biome.mods; this.over = false; this.grants = 0; this.burned = 0;
    this.money = START_MONEY; this.month = 1; this.stepN = 0; this.acc = 0; this.wish = null; this.wishCool = 0; this.thieves = []; this.time = 0;
    this.hour = 9; this.night = false;
    this.speed = 1; this.tax = 9;
    this.buildings = []; this.nextId = 1;
    this.ec = new Int16Array(SIZE * SIZE); this.wc = new Int16Array(SIZE * SIZE); this.sc = new Int16Array(SIZE * SIZE); this.won = false; this.remS = new Float32Array(1); this.ne = 0; this.nw = 0;
    this.remE = new Float32Array(1); this.remW = new Float32Array(1); this.prodE = new Float32Array(1); this.prodW = new Float32Array(1);
    this.satHist = []; this.voiceIdx = 0; this.crimeMsg = 0;
    this.cover = Object.fromEntries(COVER.map(k => [k, new Uint8Array(SIZE * SIZE)]));
    this.pop = 0; this.happy = 75; this.jobs = 0; this.shopCap = 0;
    this.powerMade = 0; this.powerUsed = 0; this.waterMade = 0; this.waterUsed = 0;
    this.resDemand = 1; this.comDemand = 0; this.indDemand = 0;
    this.income = 0; this.expense = 0; this.requests = []; this.jobShort = false;
    this.policies = new Set(); this.fx = null; this.fest = null; this.tipList = []; this.tipUrgent = false; this.pendMood = []; this.tipShort = []; this.weather = null; this.smogK = 0; this.named = null; this.namedCool = 0; this.worn = 0; this.hist = []; this.left = 0; this.claimed = new Set(); this.won = false; this.debt = 0; this.ledger = []; this.rank = rankOf(0); this.lastGrant = -99;
    this.owned = new Uint8Array(NCH * NCH); this.owned[this.biome.start[0] * NCH + this.biome.start[1]] = 1;
    this.plotsVer = 0; this.cnt = {}; this.pollu = new Float32Array(SIZE * SIZE); this.pollList = []; this.traf = new Float32Array(SIZE * SIZE); this.cong = new Float32Array(SIZE * SIZE);
    this.land = new Float32Array(SIZE * SIZE);
  }

  // ---------- custos / validação ----------
  cost(id, t) {
    const d = TOOL[id];
    if (d.type === 'road') {
      const m = roadMult(this.pop) * this.mods.road;
      const have = t?.road ? TOOL[t.road].cost : 0;        // melhorar uma rua só paga a diferença
      return Math.round(Math.max(0, d.cost - have) * m * (t?.river ? 4 : 1));      // ponte: 4× o preço
    }
    if (d.type === 'filter') return t?.b ? Math.max(150, Math.round((this.def(t.b)?.cost || 800) * 0.15)) : d.cost;
    if (d.type === 'roadmod') {
      if (d.mod === 'repair') return t?.road ? this.wornCluster(t.x, t.z).reduce((s, q) => s + Math.round(TOOL[q.road].cost * 0.25 * this.mods.road * (q.river ? 2 : 1)), 0) : d.cost;
      return d.cost;
    }
    if (d.type === 'empty') return t?.b?.kind === 'dump' ? Math.round(t.b.stock * 0.06) : 0;
    if (d.type === 'buy') return this.plotCost(t ? chunkOf(t.x, t.z) : 0);
    if (d.type === 'terrain') return d.cost * (t?.h || 1);
    return d.cost;
  }
  // ---------- terrenos ----------
  ownedCount() { let n = 0; for (const v of this.owned) n += v; return n; }
  own(x, z) { return !!this.owned[chunkOf(x, z)]; }
  freeTiles(ci) {
    const cx = Math.floor(ci / NCH) * CHUNK, cz = (ci % NCH) * CHUNK; let n = 0;
    for (let x = cx; x < cx + CHUNK; x++) for (let z = cz; z < cz + CHUNK; z++) if (!this.w.tiles[x][z].block) n++;
    return n;
  }
  plotCost(ci) { return Math.round(plotPrice(this.ownedCount()) * (0.4 + 0.6 * this.freeTiles(ci) / (CHUNK * CHUNK)) / 10) * 10; }
  plotAdjacent(ci) {
    const a = Math.floor(ci / NCH), b = ci % NCH;
    return DIRS.some(([dx, dz]) => this.owned[(a + dx) * NCH + (b + dz)] && a + dx >= 0 && b + dz >= 0 && a + dx < NCH && b + dz < NCH);
  }
  plotState(ci) {   // 'own' | 'buy' (à venda agora) | 'far' (longe) | 'cap' (limite do nível) | 'empty'
    if (this.owned[ci]) return 'own';
    if (!this.plotAdjacent(ci)) return 'far';
    if (!this.freeTiles(ci)) return 'empty';
    return 'buy';
  }
  // pré-requisitos de uma ferramenta: devolve o que falta (texto) ou null
  lockReason(d) {
    if (!d.req) return null;
    const miss = [];
    for (const [kind, tier] of d.req) {
      if (this.buildings.some(b => b.kind === kind && b.level >= tier)) continue;
      miss.push(tier > 1 && TIER_NAMES[kind] ? TIER_NAMES[kind][tier - 1] : KIND_NAME[kind]);
    }
    return miss.length ? miss.join(' + ') : null;
  }
  // ruas gastas ligadas entre si (a partir de um tile): o reparo conserta todas de uma vez
  wornCluster(x, z) {
    const T = this.w.tiles, start = T[x]?.[z]; if (!start?.road || !start.worn) return [];
    const seen = new Set([x * SIZE + z]), out = [], q = [start];
    for (let i = 0; i < q.length; i++) {
      const t = q[i]; out.push(t);
      for (const [dx, dz] of DIRS) { const n = T[t.x + dx]?.[t.z + dz], k = (t.x + dx) * SIZE + t.z + dz; if (n?.road && n.worn && !seen.has(k)) { seen.add(k); q.push(n); } }
    }
    return out;
  }
  faceWater(x, z) {   // direção (dx,dz) da água encostada (prefere o mar a oeste)
    for (const [dx, dz] of [[-1, 0], [0, 1], [0, -1], [1, 0]]) if (this.w.tiles[x + dx]?.[z + dz]?.block === 'water') return [dx, dz];
    return null;
  }
  // ---------- poluição da água: o emissário despeja, a correnteza arrasta (mar: para o sul; rio: para o mar) ----------
  stepPollution() {
    const T = this.w.tiles, P = this.pollu, N = new Float32Array(SIZE * SIZE);
    for (const b of this.buildings) {
      const d = this.def(b); if (!d?.sewcap || !d.noPower || !b.face || !b.sa?.length) continue;
      const comp = b.sa[0], total = this.prodS?.[comp] || 0; if (total <= 0) continue;
      const used = Math.max(0, total - (this.remS?.[comp] ?? total));
      const e = Math.min(1, (used * (d.sewcap / total)) / d.sewcap);
      const k = (b.x + b.face[0]) * SIZE + b.z + b.face[1]; N[k] += 0.35 * e;
    }
    const list = [];
    for (let k = 0; k < P.length; k++) {
      const p = P[k]; if (p <= 0.002) continue;
      const x = Math.floor(k / SIZE), z = k % SIZE, t = T[x][z];
      const [cx, cz] = t.river ? [-1, 0] : [0, 1];
      const dn = T[x + cx]?.[z + cz], sideA = T[x + cz]?.[z + cx], sideB = T[x - cz]?.[z - cx];
      let keep = p * (1 - 0.03);
      if (dn?.block === 'water') { N[(x + cx) * SIZE + z + cz] += 0.5 * p; keep -= 0.5 * p; }
      if (sideA?.block === 'water') { N[(x + cz) * SIZE + z + cx] += 0.04 * p; keep -= 0.04 * p; }
      if (sideB?.block === 'water') { N[(x - cz) * SIZE + z - cx] += 0.04 * p; keep -= 0.04 * p; }
      N[k] += Math.max(0, keep);
    }
    for (let k = 0; k < N.length; k++) { P[k] = Math.min(1, N[k]); if (P[k] >= 0.05) list.push(k); }
    this.pollList = list;
  }
  // pior poluição da água num raio (para pesca, praia e captação)
  pollNear(x, z, r) {
    let m = 0;
    for (const k of this.pollList) { const px = Math.floor(k / SIZE), pz = k % SIZE; if ((px - x) ** 2 + (pz - z) ** 2 <= r * r) m = Math.max(m, this.pollu[k]); }
    return m;
  }
  nearShore(x, z) { return [...DIRS, [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dz]) => this.w.tiles[x + dx]?.[z + dz]?.block === 'water'); }
  nearWater(x, z) { for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (this.w.tiles[x + dx]?.[z + dz]?.block === 'water') return true; return false; }
  adjTier(x, z) { let m = 0; for (const [dx, dz] of DIRS) m = Math.max(m, tierOf(this.w.tiles[x + dx]?.[z + dz]?.road)); return m; }
  adjRoad(x, z) { return DIRS.some(([dx, dz]) => this.w.tiles[x + dx]?.[z + dz]?.road); }
  adjPaved(x, z) { return this.adjTier(x, z) >= 2; }
  // ---- prédios grandes: ocupam vários tiles (b.cells); o x,z do prédio é o canto de menor coordenada ----
  fpOf(kind) { return TOOLS.find(q => q.kind === kind)?.fp || [1, 1]; }
  originOf(d, x, z) { const [w, h] = d.fp || [1, 1]; return [x - ((w - 1) >> 1), z - ((h - 1) >> 1)]; }
  cellsAt(kind, x, z) { const [w, h] = this.fpOf(kind), out = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) out.push([x + i, z + j]); return out; }
  ringOf(b) {      // tiles que encostam no prédio (4 direções), fora dele
    const out = [], seen = new Set(b.cells.map(([x, z]) => x * SIZE + z));
    for (const [x, z] of b.cells) for (const [dx, dz] of DIRS) { const nx = x + dx, nz = z + dz, k = nx * SIZE + nz; if (nx >= 0 && nz >= 0 && nx < SIZE && nz < SIZE && !seen.has(k)) { seen.add(k); out.push([nx, nz]); } }
    return out;
  }
  adjRoadB(b) { return this.ringOf(b).some(([x, z]) => this.w.tiles[x][z].road); }
  adjTierB(b) { let m = 0; for (const [x, z] of this.ringOf(b)) m = Math.max(m, tierOf(this.w.tiles[x][z].road)); return m; }
  adjPavedB(b) { return this.adjTierB(b) >= 2; }
  attachB(b, layer) { const out = []; for (const [x, z] of b.cells) for (const k of this.attach(x, z, layer)) if (!out.includes(k)) out.push(k); return out; }

  canPlace(id, x, z) {
    const t = this.w.tiles[x]?.[z], d = TOOL[id];
    if (!t || !d) return { ok: false, reason: '' };
    if (d.type === 'erase') { const any = d.only ? t[d.only] : (t.b || t.pole || t.pipe || t.sewer || t.zone || t.road); return { ok: !!any, silent: !any, reason: '' }; }
    const lr = this.lockReason(d);
    if (lr) return { ok: false, reason: Tr`🔒 ${d.name} exige: ${lr}. Construa antes.` };
    if (d.unique && this.buildings.some(b => b.kind === d.kind)) return { ok: false, reason: Tr`${d.name}: a cidade só pode ter uma.` };
    if (d.type === 'buy') {
      const ci = chunkOf(x, z), st = this.plotState(ci);
      if (st === 'own') return { ok: false, silent: true, reason: '' };
      if (st === 'far') return { ok: false, reason: Tr("Só dá para comprar áreas coladas na sua região.") };
      if (st === 'empty') return { ok: false, reason: Tr("Essa área é só água/pedra: não dá para construir.") };
      const cost = this.plotCost(ci);
      return this.money < cost ? { ok: false, reason: Tr`Falta dinheiro ($${cost}).`, cost } : { ok: true, cost };
    }
    if (!this.own(x, z)) return { ok: false, reason: Tr("Essa área ainda não é sua. Use 🗺️ Comprar área (aba Áreas).") };
    if (t.block && !(d.type === 'road' && t.river) && !(d.type === 'line' && d.layer !== 'pole' && t.river && t.road)) return { ok: false, reason: d.type === 'road' ? Tr("Só dá para fazer ponte sobre o rio.") : Tr`Terreno bloqueado (${BLOCK_NAME[t.block]}).` };
    if (d.minPop && this.pop < d.minPop) return { ok: false, reason: Tr`${d.name} só pode ser construído com ${d.minPop.toLocaleString(LOC)} habitantes (a cidade tem ${this.pop.toLocaleString(LOC)}).` };
    if (d.needsShore && !this.nearShore(x, z)) return { ok: false, reason: Tr`${d.name} precisa ficar colado na água: na beirada do mar, de um lago ou do rio (na terra, encostado na água).` };
    if (d.needsWater && !this.nearWater(x, z)) return { ok: false, reason: Tr`${d.name} precisa ficar junto à água (mar ou lago, até 2 casas).` };
    if (this.over) return { ok: false, reason: Tr("A cidade faliu.") };
    const cost = this.cost(id, t);
    if (d.type === 'road') {
      if (t.zone || t.b || t.lot) return { ok: false, reason: Tr("Tile ocupado. Demolir primeiro.") };
      if (tierOf(t.road) >= tierOf(d.road)) return { ok: false, silent: true, reason: '' };
    } else if (d.type === 'empty') {
      if (t.b?.kind !== 'dump') return { ok: false, reason: Tr("Clique em cima de um aterro sanitário para esvaziá-lo.") };
      if (t.b.stock < 60) return { ok: false, reason: Tr("Esse aterro está quase vazio."), silent: false };
    } else if (d.type === 'filter') {
      if (!t.b || !this.smokes(t.b)) return { ok: false, reason: Tr("O filtro vai em usina, fábrica, lixão ou incinerador (clique no prédio).") };
      if (t.b.filter) return { ok: false, silent: true, reason: '' };
    } else if (d.type === 'roadmod') {
      if (!t.road) return { ok: false, reason: Tr`${d.name}: só dá para colocar sobre uma rua.` };
      if (d.mod === 'repair') { if (!t.worn) return { ok: false, silent: true, reason: '' }; }
      else {
        if (t[d.mod]) return { ok: false, silent: true, reason: '' };
        if (d.mod === 'rb' && DIRS.filter(([dx, dz]) => this.w.tiles[x + dx]?.[z + dz]?.road).length < 3) return { ok: false, reason: Tr("Rotatória só em cruzamento (3 ou mais ruas se encontrando).") };
        if (d.mod === 'rb' && t.river) return { ok: false, reason: Tr("Não dá para fazer rotatória em ponte.") };
      }
    } else if (d.type === 'line') {
      if (t.b) return { ok: false, reason: Tr("Há um prédio aqui. Passe a ") + (d.layer === 'pole' ? Tr("fiação") : d.layer === 'sewer' ? Tr("rede de esgoto") : Tr("tubulação")) + Tr(" ao lado.") };
      if (t[d.layer] && !(d.layer === 'pipe' && !t.sewer)) return { ok: false, silent: true, reason: '' };
    } else if (d.type === 'terrain') {
      if (!t.h) return { ok: false, silent: true, reason: '' };
      if (t.road || t.zone || t.b || t.lot || t.pole) return { ok: false, reason: Tr("Limpe o terreno (demolir) antes de aplainar.") };
    } else if (d.type === 'zone') {
      if (t.road || t.b || t.lot) return { ok: false, reason: Tr("Tile ocupado.") };
      if (!this.adjRoad(x, z) && t.zone !== d.zone) return { ok: false, reason: Tr("Zonas precisam encostar numa estrada. Faça a rua primeiro!") };
      if (t.zone === d.zone) return { ok: false, silent: true, reason: '' };
      if (t.zone && t.b) return { ok: false, reason: Tr("Já tem prédio: demolir primeiro.") };
    } else if (d.type === 'bld') {
      const [ox, oz] = this.originOf(d, x, z), cells = this.cellsAt(d.kind, ox, oz), big = cells.length > 1;
      for (const [cx, cz] of cells) {
        const q = this.w.tiles[cx]?.[cz];
        if (q && !d.uneven && q.h !== this.w.tiles[ox][oz].h && !q.block) return { ok: false, reason: Tr`${d.name} precisa de terreno plano: aplaine o morro (aba Demolir → ⛏️ Aplainar).` };
        if (!q || q.block) return { ok: false, reason: big ? Tr`${d.name} ocupa ${d.fp[0]}×${d.fp[1]} casas: não cabe aqui (água ou fora do mapa).` : Tr("Terreno bloqueado.") };
        if (!this.own(cx, cz)) return { ok: false, reason: Tr("Essa área ainda não é sua. Use 🗺️ Comprar área (aba Áreas).") };
        if (q.road || q.zone || q.b || q.lot || q.pole) return { ok: false, reason: big ? Tr`${d.name} ocupa ${d.fp[0]}×${d.fp[1]} casas livres.` : Tr("Precisa de um terreno livre.") };
      }
      if (d.needsRes && this.resNear(d.needsRes, cells, d.resR || 3) < 2) return { ok: false, reason: Tr`${d.name} precisa de ${RES_NAME[d.needsRes]} por perto (2+ casas num raio de ${d.resR || 3}). Explore o mapa: ${d.needsRes === 'ore' ? Tr("as jazidas ficam fora da área inicial") : Tr("procure o recurso no terreno")}.` };
      if (d.needsBeach && !this.nearBeach(cells)) return { ok: false, reason: Tr`${d.name} só pode ser construído na praia.` };
      if (d.needsHill && !cells.some(([cx, cz]) => this.w.tiles[cx][cz].h >= 2)) return { ok: false, reason: Tr`${d.name} só pode ser construído em cima de um morro (2 degraus ou mais).` };
      if (!d.noRoad && !cells.some(([cx, cz]) => this.adjRoad(cx, cz))) return { ok: false, reason: Tr("Precisa ficar ao lado de uma estrada.") };
    }
    if (this.money < cost) return { ok: false, reason: Tr`Falta dinheiro ($${cost}).`, cost };
    return { ok: true, cost };
  }

  place(id, x, z) {
    const r = this.canPlace(id, x, z);
    if (!r.ok) return r;
    const d = TOOL[id], t = this.w.tiles[x][z];
    if (d.type === 'erase') return this.erase(x, z, d.only);
    this.money -= r.cost; if (r.cost >= 1000) this.log(Tr`Obra: ${d.name}`, -r.cost);
    if (d.type === 'buy') {
      const ci = chunkOf(x, z); this.owned[ci] = 1; this.plotsVer++; this.w.reveal(Math.floor(ci / NCH), ci % NCH);
      this.say(Tr`🗺️ Área comprada por $${r.cost}. A cidade agora tem ${this.ownedCount()} áreas.`, 'good');
      return r;
    }
    if (d.type === 'terrain') { this.w.setHeight(x, z, this.w.tiles[x][z].h - 1); if (r.cost >= 400) this.log(Tr("Terraplanagem"), -r.cost); }
    else if (d.type === 'empty') { t.b.stock = 0; t.b.full = false; t.b.view.setFill(0); this.log(Tr("Esvaziar aterro"), -r.cost); this.say(Tr`🚛 Aterro esvaziado por $${r.cost}.`, 'good'); }
    else if (d.type === 'filter') { t.b.filter = true; this.computeCover(); this.say(Tr("🌿 Filtro instalado: a chaminé solta bem menos fumaça."), 'good'); }
    else if (d.type === 'roadmod') { if (d.mod === 'repair') { const n = this.wornCluster(x, z); for (const q of n) { q.age = 0; this.w.setMod(q.x, q.z, 'worn', false); } if (n.length > 1) this.say(Tr`🧰 ${n.length} trechos de rua consertados de uma vez.`, 'good'); } else this.w.setMod(x, z, d.mod, true); }
    else if (d.type === 'road') this.w.setRoad(x, z, d.road);
    else if (d.type === 'line') { if (!t[d.layer]) this.setLine(d.layer, x, z, true, d.pylon); if (d.layer === 'pipe' && !t.sewer) this.setLine('sewer', x, z, true); }
    else if (d.type === 'zone') this.w.setZone(x, z, d.zone);
    else {
      const [ox, oz] = this.originOf(d, x, z);
      this.addBuilding(d.kind, ox, oz, 1, true);
      this.moodFor(d, ox, oz);
    }
    if (d.type === 'road' && ['paved', 'avenue'].includes(d.road)) { const n = this.mood(x, z, 3, 'joy'); if (n) this.say(Tr`🛣️ Rua melhor: ${n} imóveis ao redor valorizaram.`, 'good'); }
    return r;
  }

  // reação da vizinhança a uma obra nova: valorização ou poluição
  moodFor(d, ox, oz) { this.pendMood.push({ d, ox, oz, at: this.stepN + 3 }); }   // espera a obra ligar (rede/cobertura) antes de mostrar as carinhas
  runMood({ d, ox, oz }) {
    this.computeCover(); this.computeLand();
    if (d.radius && ['park', 'clinic', 'school', 'police', 'fire', 'radio', 'stadium'].includes(d.kind)) {
      const n = this.mood(ox, oz, this.radiusOf({ kind: d.kind, level: 1 }) || d.radius, 'joy', this.cover[d.kind === 'stadium' ? 'stadium' : d.kind]);
      if (n) this.say(Tr`😊 ${d.name}: ${n} imóveis ao redor ficaram mais felizes e o terreno valorizou.`, 'good');
    } else if ((d.smog || 0) >= 2 && !d.filter) {
      const n = this.mood(ox, oz, Math.max(4, d.smog + 2), 'sad', this.cover.smog);
      if (n) this.say(Tr`🤢 ${d.name}: ${n} imóveis ao redor sofrem com a poluição e o terreno desvaloriza.`, 'warn');
    }
  }

  // Remove uma "camada" por clique: prédio → poste → cano → zona → estrada
  erase(x, z, only) {
    const t = this.w.tiles[x][z];
    if (only) {            // demolir só uma camada (fiação ou canos)
      if (!t[only] && !(only === 'pipe' && t.sewer)) return { ok: false, silent: true };
      if (t[only]) this.setLine(only, x, z, false);
      if (only === 'pipe' && t.sewer) this.setLine('sewer', x, z, false);
      return { ok: true };
    }
    if (t.b) {
      const d = TOOLS.find(q => q.kind === t.b.kind);
      if (d) { const rf = Math.round(d.cost * 0.3); this.money += rf; if (rf >= 300) this.log(Tr`Reembolso ao demolir: ${d.name} (30%)`, rf); }
      this.removeBuilding(t.b);
    } else if (t.pole) this.w.setPole(x, z, false);
    else if (t.pipe) this.w.setPipe(x, z, false);
    else if (t.sewer) this.w.setSewer(x, z, false);
    else if (t.zone) this.w.setZone(x, z, null);
    else if (t.road) this.w.setRoad(x, z, null);
    else return { ok: false, silent: true };
    return { ok: true };
  }

  setLine(layer, x, z, on, variant) { (layer === 'pole' ? this.w.setPole : layer === 'sewer' ? this.w.setSewer : this.w.setPipe)(x, z, on, variant); }

  // ---------- prédios ----------
  addBuilding(kind, x, z, level = 1, animate = true) {
    const seed = x * 131 + z * 17 + this.nextId;
    const b = { id: this.nextId++, kind, x, z, level, pop: 0, happy: 70, powered: false, watered: false, working: false,
      needs: [], seed, cust: 0, icon: null, iconKey: null, ea: [], wa: [], trash: 0, stock: 0, busy: 0, fire: null, crime: 0, dead: false, hauler: false, full: false };
    const auto = kind === 'house' || kind === 'shop' || kind === 'factory', T = this.w.tiles;
    b.cells = this.cellsAt(kind, x, z).filter(([cx, cz], i) => i === 0 || (T[cx]?.[cz] && !T[cx][cz].b && !T[cx][cz].block && !T[cx][cz].road && !T[cx][cz].zone));
    b.fp = this.fpOf(kind);
    b.face = kind === 'outfall' ? this.faceWater(x, z) : null;   // lado da água: o cano do emissário aponta para lá
    b.view = createView(kind, level, seed, x, z, animate, b.fp, this.w.yOf(x, z), b.face ? { '-1,0': 0, '0,1': 1, '1,0': 2, '0,-1': 3 }[b.face.join(',')] : -1);
    b.view.setLights(false);
    if (kind === 'dump') b.view.setFill(0);
    for (const [cx, cz] of b.cells) { this.w.clearRes(T[cx][cz]); T[cx][cz].b = b; if (!auto) this.w.setLot(cx, cz, kind === 'park' ? 'grass' : 'lot'); }
    this.buildings.push(b);
    return b;
  }
  removeBuilding(b) {
    b.dead = true; this.icons.drop(b); b.view.dispose();
    for (const [cx, cz] of b.cells) { const q = this.w.tiles[cx][cz]; q.b = null; if (q.lot) this.w.setLot(cx, cz, null); }
    this.buildings.splice(this.buildings.indexOf(b), 1);
  }
  setLevel(b, level) {
    b.view.dispose(); b.level = level;
    b.view = createView(b.kind, level, b.seed, b.x, b.z, true, b.fp, this.w.yOf(b.x, b.z), b.face ? { '-1,0': 0, '0,1': 1, '1,0': 2, '0,-1': 3 }[b.face.join(',')] : -1);
    b.view.setLights(this.night && b.working);
    b.view.setActive(b.kind === 'factory' ? b.working : true);
    if (b.fire) b.view.setFire(true);
  }
  get season() { return seasonOf(this.month); }
  // extrato: registra as movimentações grandes ou fora do comum (aparece na tela do banco)
  log(text, amount) { this.ledger.unshift({ month: this.month, text, amount: Math.round(amount) }); if (this.ledger.length > 12) this.ledger.pop(); }

  // ---------- banco: empréstimos ----------
  // recursos naturais por perto (quantos tiles do tipo há num raio em volta das casas do prédio)
  resNear(kind, cells, r) {
    const seen = new Set(); let n = 0;
    for (const [cx, cz] of cells) for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) {
      const k = x * SIZE + z; if (seen.has(k)) continue; seen.add(k);
      if (this.w.tiles[x]?.[z]?.res === kind) n++;
    }
    return n;
  }
  nearBeach(cells) { return cells.some(([cx, cz]) => [[0, 0], ...DIRS].some(([dx, dz]) => this.w.tiles[cx + dx]?.[cz + dz]?.beach)); }
  // fator de produção (estação, água por perto)
  earnMod(b) {
    const d = this.def(b), s = this.season.id; let m = 1;
    if (d.farm && this.nearWater(b.x, b.z)) m *= 1.4;
    if (b.kind === 'fishport' && s === 'winter') m *= 0.5;
    if (b.kind === 'fishport') m *= 1 - 0.9 * Math.min(1, this.pollNear(b.x, b.z, 6) * 2);
    if (b.kind === 'kiosk') m *= 1 - 0.7 * Math.min(1, this.pollNear(b.x, b.z, 4) * 2);
    if (b.kind === 'farm') m *= { summer: 1.2, winter: 0.6 }[s] || 1;
    if (b.kind === 'kiosk') m *= { summer: 1.6, winter: 0.4 }[s] || 1;
    return m;
  }
  // ---------- leis municipais ----------
  pol(id) { return this.policies.has(id); }
  togglePolicy(id) {
    if (!POLICIES.some(p => p.id === id)) return { ok: false, reason: Tr("Lei desconhecida.") };
    if (this.policies.has(id)) { this.policies.delete(id); return { ok: true }; }
    if (!this.buildings.some(b => b.kind === 'cityhall')) return { ok: false, reason: Tr("As leis exigem a Prefeitura.") };
    this.policies.add(id); return { ok: true };
  }
  // ---------- eventos aleatórios ----------
  rollEvent() {
    if (this.fx && --this.fx.months <= 0) { this.say(Tr("📆 O efeito do evento passou."), ''); this.fx = null; }
    if (this.pop < 100 || this.stepN < 240 || Math.random() > 0.2) return;
    const smog = this.buildings.filter(b => this.def(b)?.smog || b.kind === 'factory').length > 6;
    const pool = EVENTS.filter(e => (!e.minPop || this.pop >= e.minPop) && (!e.season || this.season.id === e.season) && (!e.smog || smog) && !(e.mult && this.fx));
    const tot = pool.reduce((a, e) => a + e.w, 0); if (!tot) return;
    let r = Math.random() * tot, ev = pool[0]; for (const e of pool) { r -= e.w; if (r <= 0) { ev = e; break; } }
    if (ev.mult) { this.fx = { mult: ev.mult, months: ev.months, text: ev.text }; this.say(ev.text, ev.mult > 1 ? 'good' : 'bad'); this.log(Tr("Evento: ") + ev.id, 0); }
    else { const v = Math.round(ev.money(this.pop)); this.money += v; this.log(Tr("Evento: ") + ev.id, v); this.say(`${ev.text} (${v >= 0 ? '+' : '−'}$${Math.abs(v).toLocaleString(LOC)})`, v >= 0 ? 'good' : 'bad'); }
  }
  creditLimit() { const gov = this.buildings.find(b => b.kind === 'cityhall'); return Math.round((4000 + this.pop * 40 + (gov ? gov.level * 8000 : 0)) / 500) * 500; }
  interestRate() { return 0.01 + 0.015 * Math.min(1, this.debt / Math.max(1, this.creditLimit())); }   // juros por mês: 1% a 2,5%, sobem com o endividamento
  borrow(n) {
    const room = this.creditLimit() - this.debt;
    if (n > room) return { ok: false, reason: room > 0 ? Tr`O banco só libera mais $${room.toLocaleString(LOC)} (limite de crédito $${this.creditLimit().toLocaleString(LOC)}).` : Tr("Limite de crédito esgotado: pague parte da dívida ou cresça a cidade.") };
    this.money += n; this.debt += n; this.log(Tr("Empréstimo do banco"), n); this.say(Tr`🏦 Empréstimo de $${n.toLocaleString(LOC)} liberado. Juros de ${(this.interestRate() * 100).toFixed(1)}% ao mês sobre a dívida.`, ''); sfx('coin'); return { ok: true };
  }
  repay(n) {
    n = Math.min(n, this.debt);
    if (n <= 0) return { ok: false, reason: Tr("Você não tem dívida.") };
    if (this.money < n) return { ok: false, reason: Tr`Falta dinheiro em caixa ($${Math.floor(this.money).toLocaleString(LOC)}).` };
    this.money -= n; this.debt -= n; this.log(Tr("Pagamento de dívida"), -n); this.say(Tr`🏦 Você pagou $${n.toLocaleString(LOC)} da dívida.${this.debt ? '' : Tr(" Dívida quitada! 🎉")}`, 'good'); sfx('coin'); return { ok: true };
  }
  tierOf(kind) { let t = 0; (TIER_POP_KIND[kind] || TIER_POP).forEach((p, i) => { if (this.pop >= p) t = i; }); return t; }
  tm(b, key) { return TIER_MULT[key]?.[(b.level || 1) - 1] ?? 1; }
  radiusOf(b) { return (this.def(b).radius || 0) * (TIER_NAMES[b.kind] ? this.tm(b, 'radius') : 1); }
  jobsOf(b) { return (this.def(b)?.jobs || 0) * (TIER_NAMES[b.kind] ? this.tm(b, 'jobs') : 1); }
  fleetOf(b) { return (this.def(b).fleet || 1) * (TIER_NAMES[b.kind] ? this.tm(b, 'fleet') : 1); }
  smokes(b) { return !this.def(b)?.sewcap && !!(this.def(b)?.smog || b.kind === 'factory' || b.kind === 'dump' || b.kind === 'burner'); }
  upkeepOf(b) { return (b.filter ? 4 : 0) + (this.def(b).upkeep || 0) * (TIER_NAMES[b.kind] ? this.tm(b, 'upkeep') : 1); }
  nameOf(b) { return TIER_NAMES[b.kind]?.[(b.level || 1) - 1] || KIND_NAME[b.kind]; }
  def(b) { return TOOLS.find(t => t.kind === b.kind); }
  useOf(b) {   // consumo de energia (aquecimento pesa mais em biomas frios)
    const sp = SEASON_MODS[this.season.id].power * (this.policies.has('saving') ? 0.9 : 1) * (this.fest?.power || 1) * (this.weather ? WEATHER[this.weather.kind].power || 1 : 1);   // inverno: aquecimento
    if (b.kind === 'house') return HOUSE.use[b.level] * this.mods.power * sp;
    if (b.kind === 'shop') return SHOP.use[b.level] * this.mods.power * sp;
    if (b.kind === 'factory') return FACTORY.use[b.level] * this.mods.power * sp;
    return this.def(b)?.use || 0;
  }
  plantOut(b) {
    const d = this.def(b);
    if (b.kind === 'wind') return d.power * this.mods.wind;
    if (b.kind === 'burner') return b.stock > 0 ? d.power : 0;     // só gera enquanto houver lixo para queimar
    if (b.kind === 'solar') return d.power * (1 - nightLevel(this.hour));   // sem sol, sem energia
    return d.power;
  }
  waterOf(b) {
    const sw = SEASON_MODS[this.season.id].water * (this.weather ? WEATHER[this.weather.kind].wuse || 1 : 1);   // verão: mais consumo de água
    if (b.kind === 'house') return HOUSE.water[b.level] * sw;
    if (b.kind === 'shop') return SHOP.water[b.level] * sw;
    if (b.kind === 'factory') return FACTORY.water[b.level] * sw;
    return this.def(b)?.wuse || 0;
  }

  // ---------- tempo ----------
  clock() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60 / 10) * 10;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  update(dt) {
    this.time += dt;
    if (this.speed > 0) {
      this.hour = (this.hour + dt * this.speed * 24 / DAY_SECONDS) % 24;
      const n = nightLevel(this.hour) > 0.5;
      if (n !== this.night) { this.night = n; this.refreshLights(); if (n) this.say(Tr("🌙 Anoiteceu. As luzes acendem nos prédios com energia."), ''); else this.say(Tr("🌅 Amanheceu!"), ''); }
      this.acc += dt * this.speed;
      let guard = 0;
      while (this.acc >= STEP && guard++ < 8) { this.acc -= STEP; this.step(); }
    }
    const adt = dt * this.speed;   // animações dos prédios seguem o relógio do jogo
    for (const b of this.buildings) b.view.tick(adt, dt);
    this.icons.tick(this.time);
  }
  refreshLights() {
    for (const b of this.buildings) { b.view.setLights(this.night && b.working); }
    const S = SIZE, T = this.w.tiles;   // postes e avenidas acendem à noite se a rede tiver usina
    const lit = t => {
      if (t.pole) return this.prodE[this.ec[t.x * S + t.z]] > 0;
      for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) { const n = T[t.x + dx]?.[t.z + dz]; if (n?.pole && this.prodE[this.ec[n.x * S + n.z]] > 0) return true; }
      return false;
    };
    this.w.refreshLamps(this.night, lit);
  }

  // ---------- simulação ----------
  step() {
    this.stepN++;
    this.computePower();
    this.computeWater();
    this.computeSewage();
    if (this.stepN % 6 === 0) this.tipList = this.buildTips();
    if (this.stepN % 2 === 0) this.expireMoods();
    if (this.pendMood.length) { const due = this.pendMood.filter(m => this.stepN >= m.at); if (due.length) { this.pendMood = this.pendMood.filter(m => this.stepN < m.at); due.forEach(m => this.runMood(m)); } }
    this.stepPollution();
    this.computeCover();
    if (this.stepN % 2 === 0) this.computeTraffic();
    this.computeLand();
    this.evalHouses();
    this.evalShops();
    this.evalFactories();
    this.evalServices();
    this.stepFires();
    this.stepCrime();
    this.stepGarbage();
    this.computeStats();
    if (this.stepN % 4 === 0) this.checkLevel();
    if (this.stepN % 20 === 0) this.upgradeServices();
    this.grow();
    this.computeFinance();
    this.money += (this.income - this.expense) / MONTH_STEPS;   // receita e gastos entram/saem continuamente (sem saltos no fim do mês)
    this.refreshLights();
    if (this.stepN % 10 === 0) this.satHist.push(this.happy);
    if (this.stepN % 4 === 0) this.checkNamed();
    if (this.stepN % 16 === 0) this.voice();
    if (this.stepN % MONTH_STEPS === 0) this.endMonth();
  }

  // Rotula componentes conectados de uma camada (poste ou cano). offs = vizinhança de conexão.
  label(layer, offs) {
    const c = this[LAYER_ARR[layer]]; c.fill(-1); let n = 0;
    const T = this.w.tiles;
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      if (!T[x][z][layer] || c[x * SIZE + z] >= 0) continue;
      const st = [[x, z]]; c[x * SIZE + z] = n; const n2 = n;
      while (st.length) {
        const [cx, cz] = st.pop();
        if (layer === 'pole') {          // fiação: ligações organizadas (ver world.js)
          for (const n of this.w.poleNeighbors(T[cx][cz])) { const k = n.x * SIZE + n.z; if (c[k] < 0) { c[k] = n2; st.push([n.x, n.z]); } }
          continue;
        }
        for (const [dx, dz] of offs) {
          const nx = cx + dx, nz = cz + dz;
          if (nx >= 0 && nz >= 0 && nx < SIZE && nz < SIZE && T[nx][nz][layer] && c[nx * SIZE + nz] < 0) { c[nx * SIZE + nz] = n; st.push([nx, nz]); }
        }
      }
      n++;
    }
    return n;
  }
  // redes às quais um prédio (em x,z) está ligado: precisa de poste/cano colado nele (8 vizinhos)
  attach(x, z, layer) {
    const c = this[LAYER_ARR[layer]], out = [];
    for (const [dx, dz] of NB8) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= SIZE || nz >= SIZE || !this.w.tiles[nx][nz][layer]) continue;
      const k = c[nx * SIZE + nz]; if (k >= 0 && !out.includes(k)) out.push(k);
    }
    return out;
  }
  assetTaxOf(cost) { return cost >= ASSET_MIN ? cost * assetTaxRate(cost, this.pop) : 0; }
  prio(b) { return b.kind === 'house' ? 2 : b.kind === 'shop' || b.kind === 'factory' ? 1 : 0; }

  computePower() {
    this.ne = this.label('pole', OFF_POLE);
    const sup = new Float32Array(this.ne + 1), cons = [];
    let made = 0, used = 0;
    for (const b of this.buildings) {
      b.ea = this.attachB(b, 'pole');
      const d = this.def(b), u = this.useOf(b);
      if (d?.power) { const out = this.plantOut(b); if (b.ea.length) { sup[b.ea[0]] += out; made += out; } b.powered = b.ea.length > 0; }
      else if (u > 0) { cons.push(b); used += u; }
      else b.powered = true;
    }
    this.prodE = sup.slice();
    cons.sort((a, b) => this.prio(a) - this.prio(b) || a.id - b.id);
    for (const b of cons) {
      const u = this.useOf(b); let best = -1;
      for (const k of b.ea) if (best < 0 || sup[k] > sup[best]) best = k;
      b.powered = best >= 0 && sup[best] >= u;
      if (b.powered) sup[best] -= u;
    }
    this.remE = sup; this.powerMade = Math.round(made * 10) / 10; this.powerUsed = Math.round(used * 10) / 10;
  }

  computeWater() {
    this.nw = this.label('pipe', DIRS);
    const sup = new Float32Array(this.nw + 1), cons = [];
    let made = 0, used = 0;
    for (const b of this.buildings) {
      b.wa = this.attachB(b, 'pipe');
      const d = this.def(b), u = this.waterOf(b);
      if (d?.wsupply) { if (b.powered && b.wa.length) { const ws = d.wsupply * (this.weather ? WEATHER[this.weather.kind].water || 1 : 1) * (b.kind === 'intake' ? 1 - 0.6 * Math.min(1, this.pollNear(b.x, b.z, 4) * 2) : 1); sup[b.wa[0]] += ws; made += ws; } b.watered = true; }
      else if (u > 0) { cons.push(b); used += u; }
      else b.watered = true;
    }
    this.prodW = sup.slice();
    cons.sort((a, b) => this.prio(a) - this.prio(b) || a.id - b.id);
    for (const b of cons) {
      const u = this.waterOf(b); let best = -1;
      for (const k of b.wa) if (best < 0 || sup[k] > sup[best]) best = k;
      b.watered = best >= 0 && sup[best] >= u;
      if (b.watered) sup[best] -= u;
    }
    this.remW = sup; this.waterMade = Math.round(made * 10) / 10; this.waterUsed = Math.round(used * 10) / 10;
    for (const b of this.buildings) {
      b.working = b.powered && b.watered;
      if (b.kind === 'factory' || b.kind === 'coal' || b.kind === 'diesel' || b.kind === 'gas' || b.kind === 'burner') b.view.setActive(b.kind === 'coal' || b.kind === 'diesel' || b.kind === 'gas' ? b.powered : b.kind === 'burner' ? b.stock > 0 : b.working);
    }
  }

  // esgoto: cada prédio ligado à rede lança o que consome de água; as estações tratam até a sua capacidade
  computeSewage() {
    this.ns = this.label('sewer', DIRS);
    const sup = new Float32Array(this.ns + 1), cons = [];
    this.prodS = null;
    for (const b of this.buildings) {
      const d = this.def(b), at = this.attachB(b, 'sewer');
      b.sa = at;
      if (d?.sewcap) { if ((b.powered || d.noPower) && at.length) sup[at[0]] += d.sewcap * this.tm(b, 'cap'); b.sewered = true; }
      else if (this.waterOf(b) > 0 && !d?.wsupply) cons.push(b);
      else b.sewered = true;
    }
    this.prodS = sup.slice();
    cons.sort((a, b) => this.prio(a) - this.prio(b) || a.id - b.id);
    for (const b of cons) {
      const u = this.waterOf(b); let best = -1;
      for (const k of b.sa) if (best < 0 || sup[k] > sup[best]) best = k;
      b.sewered = best >= 0 && sup[best] >= u;
      if (b.sewered) sup[best] -= u;
    }
    this.remS = sup;
  }

  computeCover() {
    for (const k of COVER) this.cover[k].fill(0);
    const stamp = (g, cx, cz, r) => {
      const r2 = r * r;
      for (let x = Math.max(0, cx - r); x <= Math.min(SIZE - 1, cx + r); x++)
        for (let z = Math.max(0, cz - r); z <= Math.min(SIZE - 1, cz + r); z++)
          if ((x - cx) ** 2 + (z - cz) ** 2 <= r2) g[x * SIZE + z] = 1;
    };
    let sm = 0;
    const smogAt = (b, r) => { const f = b.filter ? 0.4 : 1; sm += (r / 4) * (b.filter ? 0.3 : 1); stamp(this.cover.smog, b.x, b.z, Math.max(1, Math.round(r * f))); };
    for (const b of this.buildings) {
      if (b.kind === 'shop') { if (b.working) stamp(this.cover.shop, b.x, b.z, 7); continue; }
      const dd = this.def(b);
      if (dd?.smog) { smogAt(b, dd.smog); continue; }
      if (dd?.noiseR) { stamp(this.cover.noise, b.x, b.z, dd.noiseR); }
      if (b.kind === 'dump') { smogAt(b, 5); continue; }
      if (b.kind === 'burner') { smogAt(b, 4); continue; }
      if (b.kind === 'factory') { stamp(this.cover.noise, b.x, b.z, 6); smogAt(b, 5); continue; }
      const ck = dd?.cov || b.kind;
      if (this.cover[ck] && b.working) stamp(this.cover[ck], b.x, b.z, this.radiusOf(b));
    }
    for (const k of this.pollList) if (this.pollu[k] >= 0.3) stamp(this.cover.smog, Math.floor(k / SIZE), k % SIZE, 2);   // água podre cheira mal
    this.smogK = Math.min(1, sm / 16);
  }

  // ícone sobre o prédio: eventos (fogo/crime) têm prioridade sobre as necessidades
  // ---------- trânsito: cada prédio gera viagens que sobrecarregam as ruas próximas ----------
  tripsOf(b) {
    if (b.kind === 'house') return b.pop * 0.2;
    if (!b.working && b.kind !== 'park') return 0;
    if (b.kind === 'shop') return SHOP.jobs[b.level] * 0.4 + SHOP.cap[b.level] * b.cust * 0.1;
    if (b.kind === 'factory') return FACTORY.jobs[b.level] * 0.5;
    return (this.def(b)?.jobs || 0) * 0.3;
  }
  weatherCap() { return this.weather ? WEATHER[this.weather.kind].cap || 1 : 1; }
  hourTraffic() { const h = this.hour; return (h >= 7 && h < 9) || (h >= 17 && h < 19) ? 1.5 : (h < 5 || h >= 22) ? 0.4 : 1; }
  hourShop() { const h = this.hour; return h >= 18 && h < 22 ? 1.15 : h < 9 ? 0.85 : 1; }
  computeTraffic() {
    const T = this.w.tiles, load = new Float32Array(SIZE * SIZE), hf = this.hourTraffic(), ff = this.fest?.trips || 1;
    for (const b of this.buildings) {
      let tr = this.tripsOf(b) * hf * ff; if (tr <= 0) continue;
      if (this.cover.bus[b.x * SIZE + b.z]) tr *= 0.75;
      const near = [];
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (T[b.x + dx]?.[b.z + dz]?.road) near.push((b.x + dx) * SIZE + b.z + dz);
      for (const i of near) load[i] += tr / near.length;
    }
    const out = this.traf, cong = this.cong;
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      const i = x * SIZE + z, road = T[x][z].road;
      if (!road) { out[i] = 0; cong[i] = 0; continue; }
      let s = 0, n = 0;
      for (const [dx, dz] of DIRS) if (T[x + dx]?.[z + dz]?.road) { s += load[(x + dx) * SIZE + z + dz]; n++; }
      out[i] = load[i] * 0.6 + (n ? s / n : 0) * 0.4 * 1.2;
      const t = T[x][z];
      cong[i] = out[i] / (ROAD_CAP[road] * (t.rb ? 1.35 : 1) * (t.bike ? 1.1 : 1) * (t.worn ? 0.7 : 1) * (this.weatherCap ? this.weatherCap() : 1));
    }
  }
  congNear(x, z) { let m = 0; for (const [dx, dz] of DIRS) { const i = (x + dx) * SIZE + z + dz; if (this.w.tiles[x + dx]?.[z + dz]?.road) m = Math.max(m, this.cong[i]); } return m; }

  // ---------- valor do terreno: serviços, ruas boas e vizinhança rica valorizam; poluição e trânsito desvalorizam ----------
  computeLand() {
    const c = this.cover, L = this.land, rich = new Float32Array(SIZE * SIZE);
    if (this.pop >= 800) {   // só numa cidade enorme os prédios altos valorizam a vizinhança
      for (const b of this.buildings) {
        if (b.level < 4 || (b.kind !== 'house' && b.kind !== 'shop')) continue;
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
          const x = b.x + dx, z = b.z + dz; if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) continue;
          rich[x * SIZE + z] += (b.level - 3) * 4;
        }
      }
    }
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      const i = x * SIZE + z, tier = this.adjTier(x, z);
      L[i] = clamp(40 + (c.park[i] ? 8 : 0) + (c.shop[i] ? 4 : 0) + (c.clinic[i] ? 5 : 0) + (c.school[i] ? 5 : 0) + (c.police[i] ? 4 : 0)
        + (c.fire[i] ? 3 : 0) + (c.radio[i] ? 3 : 0) + (tier === 2 ? 4 : tier === 3 ? 9 : 0) + (this.w.tiles[x][z].h || 0) * 3 - (c.smog[i] ? 18 : 0) - (c.noise[i] ? 12 : 0)
        - (this.congNear(x, z) > 1 ? 8 : 0) + Math.min(15, rich[i]), 0, 100);
    }
  }

  setIcon(b, key) { b.iconBase = key; this.icons.set(b, b.fire ? 'fire_now' : b.crime ? 'crime' : (b.mood && this.stepN < b.mood.until) ? b.mood.key : key); }
  // carinhas sobre as casas/lojas ao redor de uma obra: 😊 valorização (parque, serviço, rua boa) ou 🤢 poluição; somem após ~6 s
  mood(cx, cz, r, key, covered) {
    let n = 0;
    for (const b of this.buildings) {
      if (b.kind !== 'house' && b.kind !== 'shop') continue;
      if ((b.x - cx) ** 2 + (b.z - cz) ** 2 > r * r) continue;
      if (covered && !covered[b.x * SIZE + b.z]) continue;
      b.mood = { key, until: this.stepN + 12 }; this.setIcon(b, b.iconBase ?? null); n++;
    }
    return n;
  }
  expireMoods() {
    for (const b of this.buildings) if (b.mood && this.stepN >= b.mood.until) { b.mood = null; this.setIcon(b, b.iconBase ?? null); }
  }

  lacks(b, i, road, paved, cg) {
    const c = this.cover;
    return { fire: !c.fire[i], police: !c.police[i], park: !c.park[i], shop: !c.shop[i], paved: !!road && !paved, traffic: cg > 1, clinic: !c.clinic[i], school: !c.school[i], radio: !c.radio[i] };
  }
  evalHouses() {
    const pop = this.pop, base = 84 - Math.min(28, pop / 45), taxPen = (this.tax - 9) * 1.4 + (this.weather ? WEATHER[this.weather.kind].happy || 0 : 0) + (this.policies.has('industry') ? 2 : 0);
    let left = 0;
    // desejo da cidade: um serviço de cada vez; depois de atendido, os moradores descansam alguns meses
    {
      const cnt = {}; for (const k of OPT_NEEDS) cnt[k] = 0;
      const tol = Math.floor(this.buildings.filter(b => b.kind === 'house' && b.pop > 0).length * 0.15);   // 85% atendidos já conta como resolvido
      for (const b of this.buildings) if (b.kind === 'house' && b.pop > 0) { const i = b.x * SIZE + b.z, rd = this.adjRoadB(b), lk = this.lacks(b, i, rd, this.adjPavedB(b), this.congNear(b.x, b.z)); for (const k of OPT_NEEDS) if (lk[k]) cnt[k]++; }
      if (this.wish && (cnt[this.wish] <= tol || NEEDS[this.wish].from > pop)) {
        if (cnt[this.wish] <= tol && NEEDS[this.wish].from <= pop) { this.say(Tr`😊 Os moradores aprovaram: ${NEEDS[this.wish].icon} ${NEEDS[this.wish].text} resolvido. Por um tempo estão contentes!`, 'good'); this.wishCool = WISH_COOL; }
        this.wish = null;
      }
      if (!this.wish) {
        if (this.wishCool > 0) this.wishCool--;
        else { this.wish = NEED_ORDER.find(k => OPT_NEEDS.includes(k) && NEEDS[k].from <= pop && cnt[k] > tol) || null; }
      }
    }
    const wish = this.wish;
    for (const b of this.buildings) {
      if (b.kind !== 'house') continue;
      const i = b.x * SIZE + b.z, c = this.cover, n = [], want = k => NEEDS[k].from <= pop;
      const road = this.adjRoadB(b);
      if (!road) n.push('noroad');
      if (!b.powered) n.push('power');
      if (!b.watered) n.push('water');
      if (want('sewer') && !b.sewered) n.push('sewer');
      if (c.smog[i]) n.push('smog');
      if (c.noise[i]) n.push('noise');
      if (want('trash') && b.trash > 14) n.push('trash');
      // pedidos opcionais: cada morador tem personalidade (contente / segue o desejo da cidade / tem um desejo só seu)
      const paved = this.adjPavedB(b), cg = this.congNear(b.x, b.z);
      const lk = this.lacks(b, i, road, paved, cg);
      const hs = ((b.x * 73856093) ^ (b.z * 19349663)) >>> 0, r1 = (hs % 1000) / 1000, r2 = ((hs >>> 10) % 1000) / 1000;
      if (want('job') && this.jobShort) n.push('job');
      if (r1 >= 0.15) {   // 15% não pedem nada além do básico
        if (wish && lk[wish]) n.push(wish);
        if (r1 >= 0.7) {   // 30% têm também um desejo próprio
          const pool = OPT_NEEDS.filter(k => want(k) && lk[k] && k !== wish);
          if (pool.length) n.push(pool[Math.floor(r2 * pool.length)]);
        }
      }
      if (b.sc) {   // memória: quem passou por assalto/incêndio pede o serviço mesmo sendo 'contente'
        const cov = [c.police[i], c.fire[i]];
        for (let k = 0; k < 2; k++) b.sc[k] = Math.max(0, b.sc[k] - (cov[k] ? 0.25 : 0.08));
        if (b.sc[0] > 4 && lk.police && !n.includes('police')) n.push('police');
        if (b.sc[1] > 4 && lk.fire && !n.includes('fire')) n.push('fire');
        if (b.sc[0] + b.sc[1] < 0.05) b.sc = null;
      }
      n.sort((a, z) => NEED_ORDER.indexOf(a) - NEED_ORDER.indexOf(z));
      b.needs = n;
      let adjB = 0, adjZ = 0, adjW = 0; for (const [rx, rz] of this.ringOf(b)) { const q = this.w.tiles[rx]?.[rz]; if (q?.road) { if (q.bike) adjB = 1; if (q.zebra) adjZ = 1; if (q.worn) adjW = 1; } }
      let h = base - taxPen + adjB * 2 + adjZ * 2 - adjW * 4 + (paved ? 3 : -4) + (c.park[i] ? 5 : 0) + (c.radio[i] ? 3 : 0) + (c.stadium[i] ? 5 : 0) - (b.trash > 35 ? 8 : 0) - (b.sc ? Math.min(18, (b.sc[0] + b.sc[1]) * 0.5) : 0) - (b.fire ? 25 : 0) - (cg > 1 ? 4 : 0);
      for (const k of n) h -= NEEDS[k].pen * (CORE_NEEDS.has(k) ? 1 : clamp(0.4 + (pop - NEEDS[k].from) / 60, 0.4, 1));
      b.happy += (clamp(h, 0, 100) - b.happy) * 0.3;
      this.setIcon(b, n[0] || null);
      b.view.setHaze(!!c.smog[i]);

      const cap = HOUSE.cap[b.level];
      if (b.pop > cap) b.pop = cap;
      if (b.happy < 40 && b.pop > 0 && Math.random() < 0.7) { b.pop--; left++; }
      else if (b.happy >= 55 && b.pop < cap && b.working && Math.random() < 0.22) b.pop++;   // enchem devagar
      if (b.level < MAX_LEVEL.house && b.pop >= cap && Math.random() < 0.04 && paved) {
        const tier = this.adjTierB(b), lv = this.land[i];
        if (b.level === 1 && b.happy >= 70 && pop >= 80) this.setLevel(b, 2);
        else if (b.level === 2 && b.happy >= 80 && pop >= 300 && c.park[i] && c.shop[i] && c.fire[i] && lv >= 55) this.setLevel(b, 3);
        else if (b.level === 3 && tier >= 3 && b.happy >= 76 && pop >= 700 && lv >= 66) this.setLevel(b, 4);
        else if (b.level === 4 && tier >= 3 && b.happy >= 78 && pop >= 1400 && lv >= 76) this.setLevel(b, 5);
      }
    }
    this.left += left;
  }

  statusIcon(b) {
    if (!this.def(b)?.noRoad && !this.adjRoadB(b)) return 'noroad';
    return !b.powered ? 'power' : !b.watered ? 'water' : null;
  }

  evalShops() {
    const houses = this.buildings.filter(b => b.kind === 'house' && b.pop > 0);
    for (const b of this.buildings) {
      if (b.kind !== 'shop') continue;
      let near = 0;
      for (const h of houses) if ((h.x - b.x) ** 2 + (h.z - b.z) ** 2 <= 64) near += h.pop;
      const noisy = this.cover.noise[b.x * SIZE + b.z] || this.cover.smog[b.x * SIZE + b.z];
      const jam = clamp(this.congNear(b.x, b.z) - 1, 0, 1);
      b.cust = clamp(near / (SHOP.cap[b.level] * 0.7), 0, 1) * (noisy ? 0.5 : 1) * (b.trash > 35 ? 0.7 : 1) * (1 - 0.35 * jam);
      const paved = this.adjPavedB(b);
      this.setIcon(b, this.statusIcon(b) || (noisy ? 'noise' : b.cust < 0.15 && this.stepN > 20 ? 'cust' : null));
      if (b.working && b.level < MAX_LEVEL.shop && paved && b.cust > 0.85 && Math.random() < 0.03) {
        const tier = this.adjTierB(b), lv = this.land[b.x * SIZE + b.z];
        if (b.level === 1 && this.pop >= 100) this.setLevel(b, 2);
        else if (b.level === 2 && this.pop >= 350) this.setLevel(b, 3);
        else if (b.level === 3 && tier >= 3 && this.pop >= 800 && lv >= 62) this.setLevel(b, 4);
        else if (b.level === 4 && tier >= 3 && this.pop >= 1500 && lv >= 72) this.setLevel(b, 5);
      }
    }
  }

  evalFactories() {
    for (const b of this.buildings) {
      if (b.kind !== 'factory') continue;
      this.setIcon(b, this.statusIcon(b));
      if (b.working && b.level < 3 && this.adjPavedB(b) && Math.random() < 0.025) {
        if (b.level === 1 && this.pop >= 120) this.setLevel(b, 2);
        else if (b.level === 2 && this.pop >= 350) this.setLevel(b, 3);
      }
    }
  }

  evalServices() {
    for (const b of this.buildings) {
      if (['house', 'shop', 'factory'].includes(b.kind)) continue;
      const d = this.def(b);
      let key = null;
      if (b.kind === 'park') key = null;
      else if (d.power) key = b.powered ? null : 'power';              // usina sem fiação
      else if (d.wsupply) key = b.powered ? null : 'power';            // poço sem energia
      else if (d.noPower) key = b.sa?.length ? null : 'sewer';         // emissário: sem energia; só precisa da rede de esgoto
      else key = this.statusIcon(b);
      if (!key && b.full) key = 'full';
      this.setIcon(b, key);
    }
  }

  // ---------- rotas e veículos ----------
  // caminho pelas ruas entre dois prédios (BFS). Retorna [[x,z],...] começando no prédio de origem, ou null.
  route(from, to) {
    const T = this.w.tiles, key = (x, z) => x * SIZE + z;
    const goals = new Set();
    for (const [dx, dz] of DIRS) if (T[to.x + dx]?.[to.z + dz]?.road) goals.add(key(to.x + dx, to.z + dz));
    const par = new Map(), q = [];
    for (const [dx, dz] of DIRS) {
      const x = from.x + dx, z = from.z + dz;
      if (T[x]?.[z]?.road && !par.has(key(x, z))) { par.set(key(x, z), -1); q.push([x, z]); }
    }
    for (let h = 0; h < q.length; h++) {
      const [x, z] = q[h];
      if (goals.has(key(x, z))) {
        const path = []; let k = key(x, z);
        while (k !== -1) { path.push([Math.floor(k / SIZE), k % SIZE]); k = par.get(k); }
        return [[from.x, from.z], ...path.reverse()];
      }
      for (const [dx, dz] of DIRS) {
        const nx = x + dx, nz = z + dz;
        if (T[nx]?.[nz]?.road && !par.has(key(nx, nz))) { par.set(key(nx, nz), key(x, z)); q.push([nx, nz]); }
      }
    }
    return null;
  }
  // estação com veículo livre mais próxima do alvo e com caminho
  pickStation(kind, target) {
    const list = this.buildings.filter(s => s.kind === kind && s.working && s.busy < this.fleetOf(s))
      .sort((a, b) => ((a.x - target.x) ** 2 + (a.z - target.z) ** 2) - ((b.x - target.x) ** 2 + (b.z - target.z) ** 2));
    for (const st of list) { const path = this.route(st, target); if (path) return { st, path }; }
    return null;
  }

  // ---------- incêndios ----------
  stepFires() {
    if (this.stepN < 240 || this.pop < 100) return;   // só pega fogo depois que dá para ter bombeiros
    for (const b of this.buildings) {
      if (b.fire || b.kind === 'park' || b.kind === 'wind' || b.kind === 'solar') continue;
      const i = b.x * SIZE + b.z;
      const p = 2.5e-5 * (FIRE_RISK[b.kind] || 0.6) * (this.cover.radio[i] ? 0.7 : 1);
      if (Math.random() < p) this.ignite(b);
    }
    for (const b of [...this.buildings]) {
      if (!b.fire) continue;
      if (!b.fire.fought) b.fire.hp -= 3.2;
      if (!b.fire.truck && this.stepN % 4 === 0) this.dispatchFire(b);       // tenta de novo se não havia caminhão livre
      if (!b.fire.fought) for (const [dx, dz] of NB8) {                      // espalha
        const n = this.w.tiles[b.x + dx]?.[b.z + dz]?.b;
        if (n && !n.fire && n.kind !== 'park' && Math.random() < 0.025) this.ignite(n);
      }
      if (b.fire.hp <= 0) this.burnDown(b);
    }
  }
  ignite(b) {
    b.fire = { hp: 100, truck: false, fought: false }; sfx('fire', 2); if (this.buildings.some(s => s.kind === 'fire' && s.working)) setTimeout(() => sfx('siren', 3), 600);
    b.view.setFire(true);
    const causes = b.kind === 'house' ? [Tr("curto-circuito"), Tr("fogão esquecido aceso"), Tr("vela caída")] : b.kind === 'shop' ? [Tr("curto-circuito"), Tr("depósito pegou fogo")] : [Tr("faísca na produção"), Tr("curto-circuito")];
    this.say(Tr`🔥 Incêndio em ${KIND_NAME[b.kind].toLowerCase()} (${causes[Math.floor(Math.random() * causes.length)]})! ${this.buildings.some(s => s.kind === 'fire' && s.working) ? Tr("Os bombeiros foram acionados.") : Tr("Não há bombeiros funcionando!")}`, 'bad');
    this.scare(b, 1, 14, 3);
    this.dispatchFire(b);
  }
  dispatchFire(b) {
    const r = this.pickStation('fire', b); if (!r) return;
    const { st, path } = r; st.busy++; b.fire.truck = true;
    this.vehicles.spawn({ kind: 'fire', path, work: 3,
      onArrive: () => { if (!b.dead && b.fire) b.fire.fought = true; },
      onWorkDone: () => { if (!b.dead && b.fire) { b.fire = null; b.view.setFire(false); this.say(Tr("🚒 Incêndio controlado."), 'good'); for (const h of this.buildings) if (h.sc && (h.x - b.x) ** 2 + (h.z - b.z) ** 2 <= 25) h.sc[1] *= 0.6; this.mood(b.x, b.z, 3, 'joy'); } },
      onReturn: () => { st.busy = Math.max(0, st.busy - 1); } });
  }
  burnDown(b) {
    const lost = b.pop || 0;
    this.removeBuilding(b);
    this.burned++;
    this.scare(b, 1, 10, 4);
    if (this.hasBank()) { this.money += 200; this.say(Tr("🏦 O seguro do banco pagou $200 pelo prédio perdido."), 'good'); }
    this.say(Tr`💥 O prédio desabou no incêndio${lost ? Tr` (${lost} moradores desabrigados)` : ''}. Construa bombeiros mais perto!`, 'bad');
  }

  // ---------- crime ----------
  hasBank() { return this.buildings.some(b => b.kind === 'bank' && b.working); }
  // memória dos moradores: sc[0] = medo de crime, sc[1] = medo de incêndio; some devagar (mais rápido com serviço por perto)
  scare(b, idx, amt, r) {
    for (const h of this.buildings) {
      if (h.kind !== 'house') continue;
      const d2 = (h.x - b.x) ** 2 + (h.z - b.z) ** 2; if (d2 > r * r) continue;
      h.sc = h.sc || [0, 0]; h.sc[idx] = Math.min(40, h.sc[idx] + (h === b ? amt : amt * 0.4));
    }
    this.mood(b.x, b.z, r, 'fear');
  }
  stepCrime() {
    if (this.pop < 60 || this.stepN < 200) return;
    this.thieves = (this.thieves || []).filter(t => !t.gone);
    if (this.thieves.length >= 1 + Math.floor(this.pop / 250)) return;
    for (const b of this.buildings) {
      if (b.kind !== 'house' && b.kind !== 'shop' && b.kind !== 'bank') continue;
      if (b.crime || b.fire || (b.kind === 'house' && !b.pop)) continue;
      const i = b.x * SIZE + b.z, w = b.kind === 'bank' ? 12 : b.kind === 'shop' ? 1.6 : 1;
      const p = 8e-5 * w * (this.night ? 1.8 : 0.6) * (this.cover.police[i] ? 0.35 : 1) * (this.cover.radio[i] ? 0.8 : 1);
      if (Math.random() < p) { this.spawnThief(b); break; }
    }
  }
  spawnThief(b) {
    const T = this.w.tiles, spots = [];
    for (let dx = -22; dx <= 22; dx++) for (let dz = -22; dz <= 22; dz++) {
      const x = b.x + dx, z = b.z + dz, t = T[x]?.[z];
      if (t?.road && !t.river && dx * dx + dz * dz >= 49) spots.push([x, z]);
    }
    if (!spots.length) return;
    const s = spots[Math.floor(Math.random() * spots.length)], path = this.route({ x: s[0], z: s[1] }, b);
    if (!path || path.length < 2) return;
    const mug = b.kind === 'house' && Math.random() < 0.5, th = { b, mug, gone: false };
    this.thieves.push(th);
    th.v = this.vehicles.spawn({ kind: 'thief', path, work: mug ? 4 : 8,
      onArrive: () => { if (b.dead) { th.gone = true; return; } b.crime = 1; this.setIcon(b, b.iconBase ?? null); this.alarm(b, th); },
      onWorkDone: () => { if (!b.dead && b.crime) this.loot(b, th); th.fled = true; },
      onReturn: () => { th.gone = true; } });
  }
  alarm(b, th) {
    const name = KIND_NAME[b.kind].toLowerCase();
    this.say(th.mug ? Tr("🎒 Um morador está sendo assaltado na rua!") : b.kind === 'bank' ? Tr("🚨 Assalto ao banco em andamento!") : Tr`🚨 ${name} sendo assaltado(a)!`, 'bad');
    sfx('siren', 2);
    const r = this.pickStation('police', b);
    if (!r) { this.say(Tr("🚨 Não há viatura livre para atender!"), 'bad'); return; }
    r.st.busy++;
    this.vehicles.spawn({ kind: 'police', path: r.path, work: 1.5,
      onArrive: () => {
        if (b.dead) return;
        if (!th.gone && !th.fled && th.v?.state === 'work') {      // pegou o ladrão em flagrante
          this.vehicles.kill(th.v); th.gone = true; b.crime = 0; this.setIcon(b, b.iconBase ?? null);
          this.say(Tr("👮 A polícia prendeu o ladrão em flagrante!"), 'good');
          for (const h of this.buildings) if (h.sc && (h.x - b.x) ** 2 + (h.z - b.z) ** 2 <= 25) h.sc[0] *= 0.5;   // vizinhos se tranquilizam
          this.mood(b.x, b.z, 4, 'joy');
        } else this.say(Tr("👮 A polícia chegou tarde: o ladrão já fugiu."), 'warn');
      },
      onReturn: () => { r.st.busy = Math.max(0, r.st.busy - 1); } });
  }
  loot(b, th) {
    const ins = b.kind !== 'bank' && this.hasBank() ? 0.5 : 1;
    const lost = Math.round((b.kind === 'bank' ? 700 : b.kind === 'shop' ? 150 : th.mug ? 30 : 70) * ins);
    this.money -= lost; this.log(Tr("Assalto"), -lost);
    if (b.kind === 'house') { b.happy = Math.max(0, b.happy - (th.mug ? 5 : 10)); if (!th.mug && b.pop > 1) b.pop--; }
    b.crime = 0; this.setIcon(b, b.iconBase ?? null);
    this.scare(b, 0, b.kind === 'bank' ? 8 : 14, 3);
    this.say(Tr`💸 Os ladrões fugiram com $${lost}${ins < 1 ? Tr(" (o seguro do banco cobriu metade)") : ''}. Os vizinhos ficaram com medo.`, 'bad');
  }

  // ---------- lixo ----------
  stepGarbage() {
    for (const b of this.buildings) {                       // geração
      let g = 0;
      if (b.kind === 'house') g = b.pop * 0.011;
      else if (b.kind === 'shop') g = 0.05 * b.level * (0.4 + b.cust);
      else if (b.kind === 'factory') g = 0.12 * b.level;
      if (g) b.trash = Math.min(60, b.trash + g * (this.policies.has('recycle') ? 0.6 : 1) * (this.fest?.trash || 1));
    }
    if (this.stepN % 4 === 1) this.labelRoads();
    for (const f of this.buildings) {                       // incineração e coleta
      if (f.kind === 'burner') { f.stock = Math.max(0, f.stock - this.def(f).burn); }
      if (f.kind !== 'dump' && f.kind !== 'burner') continue;
      const d = this.def(f);
      f.full = f.stock >= d.cap;
      if (f.kind === 'dump') { const fl = f.stock / d.cap, lv = fl >= 0.85 ? 2 : fl >= 0.6 ? 1 : 0;
        if (lv > (f.warnLv || 0)) this.say(lv === 2 ? Tr("🗑️ Aterro quase lotado (85%)! Esvazie com 🚛 (aba Lixo) ou construa outro agora.") : Tr("🗑️ O aterro já está 60% cheio. Planeje esvaziar (🚛) ou construir outro."), lv === 2 ? 'bad' : 'warn');
        f.warnLv = lv; }
      if (f.kind === 'dump') f.view.setFill(f.stock / d.cap);
      if (f.full && f.kind === 'dump' && this.stepN % 60 === 0) this.say(Tr("🗑️ O aterro está cheio! Esvazie-o com 🚛 (aba Lixo) ou construa outro aterro / uma usina de incineração."), 'bad');
      if (!f.working || f.full) continue;
      // Coleta sem rota real e sem limite de distância: basta o aterro/usina estar ligado por estrada ao prédio.
      const fc = this.roadsAround(f); if (!fc.size) continue;
      const cands = [];
      for (const b of this.buildings) {
        if (b.trash < 6 || !['house', 'shop', 'factory'].includes(b.kind)) continue;
        if (![...this.roadsAround(b)].some(c => fc.has(c))) continue;
        cands.push(b);
      }
      cands.sort((p, q) => q.trash - p.trash);
      let n = 0;
      for (const b of cands) {
        if (n >= d.fleet * 3 || f.stock >= d.cap) break;
        const load = Math.min(b.trash, 45, d.cap - f.stock);
        b.trash -= load; f.stock += load; n++;
        if (n === 1 && f.busy < d.fleet && this.stepN % 6 === 0) {      // caminhão só de enfeite
          const path = this.route(f, b);
          if (path) { f.busy++; this.vehicles.spawn({ kind: 'trash', path, work: 0.8, onReturn: () => { f.busy = Math.max(0, f.busy - 1); } }); }
        }
      }
    }
  }

  // componentes conectados de estrada (para saber se dois lugares estão ligados por rua)
  labelRoads() {
    const T = this.w.tiles, comp = this.roadComp || (this.roadComp = new Int32Array(SIZE * SIZE)); comp.fill(0);
    let id = 0;
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      if (!T[x][z].road || comp[x * SIZE + z]) continue;
      id++; const st = [[x, z]]; comp[x * SIZE + z] = id;
      while (st.length) {
        const [cx, cz] = st.pop();
        for (const [dx, dz] of DIRS) { const nx = cx + dx, nz = cz + dz; if (T[nx]?.[nz]?.road && !comp[nx * SIZE + nz]) { comp[nx * SIZE + nz] = id; st.push([nx, nz]); } }
      }
    }
  }
  roadsAround(b) {
    const out = new Set(), comp = this.roadComp; if (!comp) return out;
    for (const [x, z] of this.ringOf(b)) if (comp[x * SIZE + z]) out.add(comp[x * SIZE + z]);
    return out;
  }

  computeStats() {
    let pop = 0, hs = 0, jobs = 0, shopCap = 0;
    for (const b of this.buildings) {
      if (b.kind === 'house') { pop += b.pop; hs += b.happy * b.pop; }
      else if (b.kind === 'shop') { if (b.working) { jobs += SHOP.jobs[b.level]; shopCap += SHOP.cap[b.level]; } }
      else if (b.kind === 'factory') { if (b.working) jobs += FACTORY.jobs[b.level]; }
      else if (b.working || b.kind === 'park') jobs += this.jobsOf(b);
    }
    this.pop = pop; this.jobs = jobs; this.shopCap = shopCap;
    const cn = { maxHouse: 0, maxShop: 0, paved: 0, avenue: 0, roads: 0 };
    for (const b of this.buildings) {
      cn[b.kind] = (cn[b.kind] || 0) + 1;
      if (b.kind === 'house') cn.maxHouse = Math.max(cn.maxHouse, b.level);
      if (b.kind === 'shop' && b.working) cn.maxShop = Math.max(cn.maxShop, b.level);
    }
    cn.shop = this.buildings.filter(b => b.kind === 'shop' && b.working).length;
    cn.trashplant = (cn.dump || 0) + (cn.burner || 0); cn.clean = (cn.wind || 0) + (cn.solar || 0) + (cn.hydro || 0);
    cn.base = (this.buildings.some(b => this.def(b)?.power && b.kind !== 'burner') ? 1 : 0) + (this.buildings.some(b => this.def(b)?.wsupply) ? 1 : 0);
    for (const col of this.w.tiles) for (const t of col) if (t.road) { cn.roads++; if (tierOf(t.road) >= 2) cn.paved++; if (t.road === 'avenue') cn.avenue++; }
    this.cnt = cn;
    this.happy = pop ? hs / pop : 75;
    const workers = pop * 0.55;
    this.jobShort = jobs < workers * 0.85;
    // a demanda olha também para a capacidade das casas (moradores que ainda vão chegar), não só quem já mora
    let houseCap = 0, factories = 0, shops = 0;
    for (const b of this.buildings) { if (b.kind === 'house') houseCap += HOUSE.cap[b.level]; else if (b.kind === 'factory') factories++; else if (b.kind === 'shop') shops++; }
    const popEff = pop + 0.5 * Math.max(0, houseCap - pop), workersEff = popEff * 0.6;
    const jd = clamp((workersEff + 2 - jobs) / 12, -1, 1);
    let rd = pop < 12 ? 1 : clamp((jobs + 8 - workers) / 20, -1, 1);
    if (this.happy < 45) rd = Math.min(rd, 0.05);
    this.resDemand = rd;
    let cd = clamp(Math.max((popEff + 6 - shopCap * 0.7) / 20, jd * 0.6), -1, 1);
    let id = jd;
    if (pop >= 20 && !shops) cd = Math.max(cd, 0.5);
    if (pop >= 30 && !factories) id = Math.max(id, 0.4);
    if (pop >= 40) { cd = Math.max(cd, shops < houseCap / 6 ? 0.2 : -1); id = Math.max(id, factories < houseCap / 16 ? 0.2 : -1); }   // sempre cabe mais um pouco
    this.comDemand = clamp(cd, -1, 1);
    this.indDemand = this.pop >= 20 ? clamp(id, -1, 1) : 0;
    const cnt = {};
    for (const b of this.buildings) if (b.kind === 'house') for (const k of b.needs) cnt[k] = (cnt[k] || 0) + 1;
    this.requests = NEED_ORDER.filter(k => cnt[k]).map(k => ({ key: k, n: cnt[k] })).sort((a, b) => b.n - a.n);
    this.rank = rankOf(this.pop);
  }

  grow() {
    const by = { res: [], com: [], ind: [] };
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      const t = this.w.tiles[x][z];
      if (t.zone && !t.b && !t.pole) by[t.zone].push(t);
    }
    for (const zone of ['res', 'com', 'ind']) {       // uma tentativa por tipo de zona: o comercial e o industrial não ficam atrás do residencial
      const cands = by[zone]; if (!cands.length) continue;
      const t = cands[Math.floor(Math.random() * cands.length)];
      const demand = { res: this.resDemand, com: this.comDemand, ind: this.indDemand }[zone];
      if (demand < 0.08 || Math.random() > 0.05 + 0.2 * demand || !this.adjRoad(t.x, t.z)) continue;
      const tbl = { res: [HOUSE.use, HOUSE.water], com: [SHOP.use, SHOP.water], ind: [FACTORY.use, FACTORY.water] }[zone];
      let be = -1, bw = -1;
      for (const k of this.attach(t.x, t.z, 'pole')) if (be < 0 || this.remE[k] > this.remE[be]) be = k;
      for (const k of this.attach(t.x, t.z, 'pipe')) if (bw < 0 || this.remW[k] > this.remW[bw]) bw = k;
      const eNeed = tbl[0][1] * this.mods.power;
      if (be < 0 || bw < 0 || this.remE[be] < eNeed || this.remW[bw] < tbl[1][1]) continue;
      this.remE[be] -= eNeed; this.remW[bw] -= tbl[1][1];
      this.addBuilding(KIND_OF[zone], t.x, t.z, 1, true);
    }
  }

  computeFinance() {
    let inc = 0, exp = 0, bld = 0, assets = 0, roads = 0, lines = 0, ern = 0, farms = 0;
    const k = this.tax / 9;
    for (const b of this.buildings) {
      if (b.kind === 'house') inc += b.pop * INCOME_PER_PERSON * k * clamp(b.happy / 70, 0.3, 1.1);
      else if (b.kind === 'shop') { if (b.working) inc += SHOP.income[b.level] * k * b.cust * (this.policies.has('tourism') ? 1.15 : 1) * this.hourShop() * (this.fest?.shop || 1); }
      else if (b.kind === 'factory') { if (b.working) inc += FACTORY.income[b.level] * k * (this.policies.has('industry') ? 1.3 : 1); }
      else { const dd0 = this.def(b); if (b.working && dd0?.earn) ern += dd0.earn * this.earnMod(b); if (b.working && dd0?.farm) farms++; const up = this.upkeepOf(b) * this.mods.upkeep; exp += up; bld += up; const cst = this.def(b).cost; if (cst >= ASSET_MIN) { const at = cst * assetTaxRate(cst, this.pop); exp += at; assets += at; } if (b.working && b.kind === 'stadium') inc += Math.min(this.pop, 40000) * 0.35 / Math.max(0.01, incomeMult(this.pop)); else if (b.working && b.kind === 'airport') inc += (3000 + Math.min(this.pop, 80000) * 0.5) / Math.max(0.01, incomeMult(this.pop)); }
    }
    for (const col of this.w.tiles) for (const t of col) {
      if (t.road) { const v = (TOOL[t.road].upkeep + (t.rb ? 2 : 0) + (t.bike ? 0.6 : 0) + (t.zebra ? 0.3 : 0)) * this.mods.upkeep * (t.river ? 3 : 1); exp += v; roads += v; }
      if (t.pole) { const v = (t.pylon ? TOOL.pylon : TOOL.pole).upkeep * this.mods.upkeep; exp += v; lines += v; }
      if (t.pipe) { const v = TOOL.pipe.upkeep * this.mods.upkeep; exp += v; lines += v; }
      if (t.sewer) { const v = TOOL.sewer.upkeep * this.mods.upkeep; exp += v; lines += v; }
    }
    const gov = this.buildings.find(b => b.kind === 'cityhall' && b.working);
    const interest = this.debt * this.interestRate(); exp += interest;
    let laws = 0; for (const p of POLICIES) if (this.policies.has(p.id)) laws += p.cost(this.pop);
    const admin = this.pop * ADMIN_PER_PERSON * (1 - Math.min(0.12, 0.03 * farms));      // fazendas barateiam o mercado local
    this.income = inc * incomeMult(this.pop) * (gov ? 1 + 0.07 * gov.level : 1) * (this.fx ? this.fx.mult : 1) * (this.fest?.inc || 1) + ern; this.expense = exp + admin + laws;
    this.fin = { inc: this.income, interest, roads, lines, bld, assets, admin, laws, ern };
  }

  // ---------- clima ----------
  rollWeather() {
    if (this.weather && --this.weather.months <= 0) { this.say(Tr("⛅ O tempo firmou."), ''); this.weather = null; }
    if (this.weather || Math.random() > 0.22) return;
    const s = this.season.id;
    const kinds = s === 'winter' ? ['snowstorm'] : s === 'summer' ? ['heat', 'drought', 'rain'] : ['rain'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.weather = { kind, months: kind === 'rain' ? 1 : 2 };
    this.say(WEATHER[kind].text, kind === 'rain' ? 'good' : 'bad');
  }
  // ---------- datas e festas ----------
  rollFest() {
    const f = FESTS[((this.month - 1) % 12) + 1];
    this.fest = f && (!f.minPop || this.pop >= f.minPop) ? f : null;
    if (this.fest) this.say(this.fest.text, 'good');
  }
  // ---------- desgaste das ruas ----------
  ageRoads() {
    let n = 0, fresh = 0;
    for (const col of this.w.tiles) for (const t of col) {
      if (!t.road) continue;
      t.age = (t.age || 0) + 1;
      if (!t.worn && t.age >= ROAD_WEAR[t.road]) { this.w.setMod(t.x, t.z, 'worn', true); fresh++; }
      if (t.worn) n++;
    }
    this.worn = n;
    if (fresh) this.say(Tr`🚧 ${fresh} trecho${fresh > 1 ? 's' : ''} de rua ficou gasto: buracos, menos capacidade e moradores irritados. Use 🧰 Reparar rua.`, 'bad');
  }
  // ---------- moradores com pedidos nomeados ----------
  rollNamed() {
    if (this.named) return;
    if (this.namedCool > 0) { this.namedCool--; return; }
    if (this.pop < 30) return;
    const asks = this.buildings.filter(b => b.kind === 'house' && b.pop > 0 && b.needs?.some(k => !['noroad', 'job'].includes(k)));
    if (!asks.length) return;
    const h = asks[Math.floor(Math.random() * asks.length)], key = h.needs.find(k => !['noroad', 'job'].includes(k));
    this.named = { name: NAMES[Math.floor(Math.random() * NAMES.length)], key, id: h.id, until: this.stepN + MONTH_STEPS * 3, reward: 60 + Math.round(Math.min(150, this.pop / 6)) };
    this.say(Tr`🗣️ ${this.named.name} pede: ${NEEDS[key].icon} ${NEEDS[key].text} (recompensa $${this.named.reward}, 3 meses)`, '');
  }
  checkNamed() {
    const n = this.named; if (!n) return;
    const h = this.buildings.find(b => b.id === n.id);
    if (!h) { this.named = null; this.namedCool = 1; return; }
    if (!h.needs.includes(n.key)) {
      this.money += n.reward; this.log(Tr`Agradecimento de ${n.name}`, n.reward);
      this.say(Tr`💐 ${n.name} agradece! Pedido atendido: +$${n.reward}.`, 'good'); this.named = null; this.namedCool = 2;
    } else if (this.stepN > n.until) {
      this.say(Tr`😞 ${n.name} desistiu de esperar: ${NEEDS[n.key].text}`, 'bad'); h.happy = Math.max(0, h.happy - 6); this.named = null; this.namedCool = 2;
    }
  }
  endMonth() {
    this.month++;
    const se = this.season; if (seasonOf(this.month - 1) !== se) { this.say(Tr`${se.icon} Chegou ${se.id === 'winter' ? 'o' : 'a'} ${se.name}! ${({ spring: Tr("Os dias ficam amenos."), summer: Tr("Calor: as casas gastam mais água."), autumn: Tr("Esfria um pouco: o consumo de energia sobe."), winter: Tr("Frio: o aquecimento pesa na energia e a beira do mar congela.") })[se.id]}`, ''); sfx('season', 3); }
    if (this.left >= 3) this.say(Tr`👋 ${this.left} moradores se mudaram, insatisfeitos com a cidade.`, 'bad');
    this.left = 0;
    if (this.pop < 30 && this.money < 100 && this.grants < 1) {     // uma única ajuda do governo
      this.grants++; this.money += 600; this.log(Tr("Ajuda única do governo"), 600);
      this.say(Tr("🏛️ O governo enviou uma ajuda única de $600 para a cidade nova."), 'good');
    }
    this.hist.push({ m: this.month, pop: this.pop, money: Math.round(this.money), net: Math.round(this.income - this.expense) }); if (this.hist.length > 240) this.hist.shift();
    if (!this.buildings.some(b => b.kind === 'cityhall') && this.policies.size) this.policies.clear();
    this.rollEvent();
    if (this.pollList.length >= 8 && this.month % 3 === 0) this.say(Tr("🐟 A água da costa está poluída pelo esgoto sem tratamento: some a pesca, caem o turismo e a captação de água. Troque o emissário por uma estação de tratamento!"), 'bad');
    this.moneyAlert(); this.rollWeather(); this.rollFest(); this.ageRoads(); this.rollNamed();
    if (this.money <= BANKRUPT) { this.over = true; this.speed = 0; return; }
    if (this.money < 0) this.say(Tr`📉 Cidade no vermelho! Se chegar a −$${-BANKRUPT} ela quebra. Reduza gastos ou aumente os impostos.`, 'bad');
  }

  voice() {
    if (this.pop < 8) return;
    // alertas de rede: nada novo nasce sem energia/água sobrando
    if (this.powerMade && this.powerUsed >= this.powerMade) this.say(Tr`⚡ Rede elétrica no limite (${this.powerUsed}/${this.powerMade} MW): nada novo nasce. Construa outra usina!`, 'bad');
    else if (this.waterMade && this.waterUsed >= this.waterMade) this.say(Tr`💧 Água no limite (${this.waterUsed}/${this.waterMade}): nada novo nasce. Construa outro poço!`, 'bad');
    const n = Math.min(3, this.requests.length);
    if (n) {
      const top = this.requests[this.voiceIdx++ % n];
      const q = NEEDS[top.key].quotes, line = q[Math.floor(Math.random() * q.length)];
      this.say(`${NEEDS[top.key].icon} “${line}” — ${top.n} ${top.n > 1 ? Tr('casas reclamam') : Tr('casa reclama')}.`, 'warn');
    } else if (this.pop >= 20 && this.stepN % 64 === 0) {
      this.say(Tr("😊 Os moradores estão satisfeitos... por enquanto. Eles sempre querem mais!"), 'good');
    }
  }

  // variação da satisfação nos últimos ~30 s
  trend() {
    const h = this.satHist; if (h.length < 3) return 0;
    return this.happy - h[Math.max(0, h.length - 7)];
  }

  // sobe de nível quando todas as metas do nível atual forem cumpridas
  // serviços evoluem quando a cidade cresce: pagam uma parte do preço e ganham alcance, empregos e veículos
  upgradeServices() {
    for (const b of this.buildings) {
      const tier = this.tierOf(b.kind) + 1;
      if (!TIER_NAMES[b.kind] || b.level >= tier || b.level >= 3) continue;
      const cost = Math.round((TIER_BASE[b.kind] || this.def(b).cost) * TIER_MULT.cost[b.level]);
      if (this.money < cost + 1500) continue;            // só moderniza se sobrar caixa
      this.money -= cost; this.log(Tr`Modernização: ${this.nameOf(b)}`, -cost); b.level++; this.setLevel(b, b.level);
      this.say(Tr`🏗️ ${KIND_NAME[b.kind]} modernizado(a): agora é ${this.nameOf(b)} (custou $${cost.toLocaleString(LOC)}; a manutenção sobe).`, 'good'); sfx('good', 0.5);
    }
  }

  // marcos: cada objetivo cumprido paga o prêmio uma única vez
  checkLevel() {
    for (const q of MARCOS) {
      if (this.claimed.has(q.id) || !q.test(this)) continue;
      if (this.legacy) { this.claimed.add(q.id); continue; }   // save antigo: marcos que já valiam entram sem pagar de novo
      this.claimed.add(q.id); this.money += q.reward; this.log(Tr`Marco: ${q.text}`, q.reward);
      this.say(Tr`🏁 Marco cumprido: ${q.text}! Prêmio de $${q.reward.toLocaleString(LOC)}.`, 'good'); sfx('levelup', 1);
    }
    this.legacy = false;
    if (!this.won && this.buildings.some(b => b.kind === 'airport' && b.working)) {
      this.won = true; sfx('levelup', 1);
      this.say(Tr("✈️ O aeroporto está funcionando! Sua cidade virou a capital do país — você zerou o jogo! 🏆"), 'good');
      const w = document.getElementById('win'); if (w) w.style.display = 'flex';
    }
  }

  // ---------- mapa de cobertura (onde a fiação/água chega) ----------
  // 0 = nada · 1 = chega e há produção · 2 = rede sem fonte · 3 = prédio sem serviço
  coverage(layer) {
    if (layer === 'traffic') {
      const o = new Uint8Array(SIZE * SIZE);
      for (let i = 0; i < o.length; i++) if (this.w.tiles[Math.floor(i / SIZE)][i % SIZE].road) o[i] = this.cong[i] > 1 ? 3 : this.cong[i] > 0.6 ? 2 : 1;
      return o;
    }
    const out = new Uint8Array(SIZE * SIZE), c = this[LAYER_ARR[layer]], prod = layer === 'pole' ? this.prodE : layer === 'sewer' ? (this.prodS || []) : this.prodW;
    const mark = (x, z, s) => {
      if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) return;
      const i = x * SIZE + z; if (out[i] === 0 || s === 1) out[i] = s;
    };
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      if (!this.w.tiles[x][z][layer]) continue;
      const s = prod[c[x * SIZE + z]] > 0 ? 1 : 2;
      mark(x, z, s); for (const [dx, dz] of NB8) mark(x + dx, z + dz, s);
    }
    for (const b of this.buildings) {
      const d = this.def(b);
      const needs = layer === 'pole' ? (this.useOf(b) > 0 || d?.power) : layer === 'sewer' ? (this.waterOf(b) > 0 && !d?.wsupply || d?.sewcap) : (this.waterOf(b) > 0 || d?.wsupply);
      if (!needs) continue;
      const ok = layer === 'pole' ? b.powered : layer === 'sewer' ? (d?.sewcap ? (b.powered || d.noPower) : b.sewered) : (d?.wsupply ? b.powered : b.watered);
      out[b.x * SIZE + b.z] = ok ? 1 : 3;
    }
    return out;
  }

  // ---------- por que a zona não cresce? ----------
  diagnose(t) {
    const L = [], ok = (v, y, n) => L.push(v ? '✅ ' + y : '❌ ' + n);
    const z = t.zone, tbl = { res: [HOUSE.use, HOUSE.water], com: [SHOP.use, SHOP.water], ind: [FACTORY.use, FACTORY.water] }[z];
    const needE = Math.round(tbl[0][1] * this.mods.power * 10) / 10, needW = tbl[1][1];
    ok(!t.pole, Tr("Terreno livre"), Tr("Há um poste neste tile e ele bloqueia a construção. Remova o poste."));
    ok(this.adjRoad(t.x, t.z), Tr("Estrada ao lado"), Tr("Sem estrada ao lado. A zona precisa encostar numa estrada."));
    const ea = this.attach(t.x, t.z, 'pole');
    if (!ea.length) ok(false, '', Tr("Sem fiação: precisa de um poste colado (nos 8 tiles em volta)."));
    else if (!ea.some(k => this.prodE[k] > 0)) ok(false, '', Tr("A fiação daqui não está ligada a nenhuma usina. Veja onde ela se perde (botão ⚡)."));
    else if (!ea.some(k => this.remE[k] >= needE)) ok(false, '', Tr`Rede elétrica sem sobra: precisa de ${needE} MW livres. Construa outra usina.`);
    else ok(true, Tr("Energia disponível"), '');
    const wa = this.attach(t.x, t.z, 'pipe');
    if (!wa.length) ok(false, '', Tr("Sem água: precisa de um cano colado (nos 8 tiles em volta). Canos só conectam em linha reta, não na diagonal."));
    else if (!wa.some(k => this.prodW[k] > 0)) ok(false, '', Tr("O cano daqui não está ligado a nenhum poço com energia. Veja onde se perde (botão 💧)."));
    else if (!wa.some(k => this.remW[k] >= needW)) ok(false, '', Tr`Rede de água sem sobra: precisa de ${needW} de água livre. Construa outro poço.`);
    else ok(true, Tr("Água disponível"), '');
    const dem = { res: this.resDemand, com: this.comDemand, ind: this.indDemand }[z];
    const why = { res: this.happy < 45 ? Tr("os moradores estão muito infelizes") : Tr("faltam empregos (construa lojas e fábricas)"),
      com: Tr("as lojas atuais já atendem os moradores (a população precisa crescer)"), ind: Tr("já há empregos suficientes para a população") }[z];
    ok(dem >= 0.05, Tr("Há demanda"), Tr`Sem demanda agora: ${why}.`);
    if (!L.some(l => l.startsWith('❌'))) L.push(Tr("⏳ Tudo certo: deve crescer em instantes."));
    return L;
  }

  // ---------- texto de ajuda / info ----------
  // ---------- dicas de recuperação: sempre existem, mas ganham destaque quando a cidade está no vermelho ----------
  buildTips() {
    const f = this.fin || {}, net = this.income - this.expense, red = this.money < 0, tips = [];
    const add = (text, prio, short) => tips.push({ text, prio, short });
    let urgent = false;
    const dumps = this.buildings.filter(b => b.kind === 'dump'), plants = this.buildings.filter(b => b.kind === 'burner');
    const dirty = this.buildings.filter(b => b.kind === 'house' && b.trash > 6).length;
    if (!dumps.length && !plants.length && this.pop >= 8 && dirty) { add(Tr("🗑️ O lixo já está acumulando e a cidade não tem aterro! Construa um 🗑️ Aterro sanitário (aba Lixo) antes que as casas comecem a reclamar."), -2, Tr("🗑️ Sem aterro!")); urgent = true; }
    const fillMax = dumps.reduce((m, b) => Math.max(m, b.stock / (this.def(b).cap || 1)), 0);
    if (fillMax >= 0.6 && fillMax < 1) { add(Tr`🗑️ Aterro ${Math.round(fillMax * 100)}% cheio: esvazie com 🚛 ou construa outro antes que lote.`, -1, Tr`🗑️ Aterro ${Math.round(fillMax * 100)}% → 🚛`); urgent = true; }
    if (this.income - this.expense < -1 && this.pop >= 5) { const te = this.topExpense(); add(Tr`📉 Você perde $${Math.round(this.expense - this.income)}/mês (ganha $${Math.round(this.income)}, gasta $${Math.round(this.expense)}).` + (te ? ' ' + Tr`Maior gasto: ${te.name} ($${te.v}/mês).` : ''), -1, Tr`📉 -$${Math.round(this.expense - this.income)}/mês` + (te ? ' · ' + te.name : '')); urgent = true; }
    this.tipUrgent = urgent;
    const dump = this.buildings.find(b => b.kind === 'dump' && b.full);
    if (dump) add(Tr("🗑️ Aterro cheio: use 🚛 Esvaziar aterro (aba Lixo). Custa bem menos que um novo."), 0, Tr("🗑️ Aterro cheio → 🚛"));
    if (red || net < 0) {
      if (this.tax < 14) add(Tr`🏛️ Imposto em ${this.tax}%: subir 1 ou 2 pontos (💰 Gestão da cidade) aumenta a receita. Não passe de ~14%, senão o povo fica infeliz.`, 1, Tr`🏛️ Imposto ${this.tax}% → subir`);
      if (this.debt < this.creditLimit() - 500) add(Tr`🏦 O banco ainda empresta até $${Math.round(this.creditLimit() - this.debt).toLocaleString(LOC)}: pegue um empréstimo curto para respirar e pague quando melhorar.`, 2, Tr`🏦 Crédito até $${Math.round(this.creditLimit() - this.debt).toLocaleString(LOC)}`);
      if (f.laws > 20) add(Tr`📜 As leis custam $${Math.round(f.laws)}/mês: desligue as que não são essenciais (botão 📜).`, 1, Tr`📜 Leis: $${Math.round(f.laws)}/mês`);
      const idle = this.buildings.filter(b => !['house', 'shop', 'factory'].includes(b.kind) && !b.working && (this.def(b)?.upkeep || 0) >= 10 && b.kind !== 'park').length;
      if (idle) add(Tr`🔌 ${idle} obra(s) paradas (sem energia/água/estrada) estão gastando manutenção à toa: ligue-as ou demolir (devolve 30%).`, 1, Tr`🔌 ${idle} obra(s) parada(s)`);
      const worst = this.buildings.filter(b => !['house', 'shop', 'factory'].includes(b.kind)).sort((a, b) => this.upkeepOf(b) - this.upkeepOf(a))[0];
      if (worst && this.upkeepOf(worst) >= 80) add(Tr`🏗️ ${this.nameOf(worst)} custa $${Math.round(this.upkeepOf(worst))}/mês de manutenção. Se não for essencial, demolir devolve 30%.`, 2, Tr`🏗️ ${this.nameOf(worst)}: $${Math.round(this.upkeepOf(worst))}/mês`);
      if ((f.roads || 0) > 0.35 * this.expense && (f.roads || 0) > 60) add(Tr`🛣️ As ruas gastam $${Math.round(f.roads)}/mês: evite avenidas e asfalto onde pouca gente passa.`, 2, Tr`🛣️ Ruas: $${Math.round(f.roads)}/mês`);
      if (this.worn > 3) add(Tr`🧰 ${this.worn} trechos de rua gastos reduzem a felicidade e o trânsito: um clique em 🧰 Reparar rua conserta a cadeia inteira.`, 3, Tr`🧰 ${this.worn} ruas gastas`);
      if (f.interest > 0.2 * this.expense && this.debt > 0) add(Tr`💸 Os juros da dívida já comem $${Math.round(f.interest)}/mês: pague parte da dívida quando puder.`, 2, Tr`💸 Juros: $${Math.round(f.interest)}/mês`);
      if (this.pop < 150 && !this.buildings.some(b => b.kind === 'shop')) add(Tr("🏪 Sem lojas e população pequena: pinte zonas residencial e comercial para a cidade render imposto."), 1, Tr("🏪 Faça zonas Res/Com"));
      add(Tr("📊 Abra 📊 Estatísticas para ver para onde o dinheiro está indo."), 4, Tr("📊 Ver estatísticas"));
    } else {
      if (this.stepN > 300 && this.pop >= 60 && !this.buildings.some(b => b.kind === 'cityhall')) add(Tr("🏛️ Construa a Prefeitura para liberar obras maiores e melhorar a arrecadação."), 5, Tr("🏛️ Construa a Prefeitura"));
    }
    tips.sort((a, b) => a.prio - b.prio); this.tipShort = tips.map(t => t.short || t.text);
    return tips.map(t => t.text);
  }
  // por que o caixa está caindo: maior categoria de gasto
  topExpense() {
    const f = this.fin || {}, L = { bld: Tr("manutenção dos prédios"), roads: Tr("ruas"), lines: Tr("fiação e canos"), admin: Tr("administração (cresce com a população)"), laws: Tr("leis"), interest: Tr("juros da dívida") };
    let k = null, v = 0; for (const key in L) if ((f[key] || 0) > v) { k = key; v = f[key]; }
    return k ? { name: L[k], v: Math.round(v) } : null;
  }
  moneyAlert() {
    if (this.pop < 5) return;
    const net = this.income - this.expense;
    if (net < -1) { const te = this.topExpense(); this.say(Tr`📉 A cidade gasta mais do que ganha: -$${Math.round(-net)}/mês. ${te ? Tr`Maior gasto: ${te.name} ($${te.v}/mês).` : ''} Veja 💰 Gestão da cidade.`, 'bad'); }
  }
  hint() {
    const bs = this.buildings, has = k => bs.some(b => b.kind === k);
    let roads = 0, zr = 0, zc = 0, poles = 0, pipes = 0;
    for (const col of this.w.tiles) for (const t of col) {
      if (t.road) roads++; if (t.zone === 'res') zr++; if (t.zone === 'com') zc++; if (t.pole) poles++; if (t.pipe) pipes++;
    }
    if (!roads) return Tr("1) Escolha 🟫 Estrada de terra e arraste para desenhar uma rua. Estrada é cara no começo!");
    if (!bs.some(b => this.def(b)?.power && b.kind !== 'burner')) return Tr("2) Construa um 🛢️ Gerador a diesel (barato), longe de onde ficarão as casas (solta fumaça). Usinas maiores exigem a Prefeitura.");
    if (!bs.some(b => this.def(b)?.wsupply)) return Tr("3) Construa um ⛲ Poço artesiano. A bomba precisa de energia.");
    if (!poles) return Tr("4) Passe 🔌 Fiação da usina até o poço e até onde ficarão as casas.");
    if (!pipes) return Tr("5) Passe 🚰 Canos do poço até onde ficarão as casas.");
    if (!zr) return Tr("6) Pinte 🏠 Zona residencial ao lado da estrada, com fiação e canos colados.");
    if (this.pop >= 10 && this.powerMade && this.powerUsed >= this.powerMade) return Tr`⚠️ Energia no limite (${this.powerUsed}/${this.powerMade} MW): nenhuma zona nova cresce. Construa outra usina!`;
    if (this.pop >= 10 && this.waterMade && this.waterUsed >= this.waterMade) return Tr`⚠️ Água no limite (${this.waterUsed}/${this.waterMade}): nenhuma zona nova cresce. Construa outro poço!`;
    if (this.pop < 15) return Tr("Aguarde os primeiros moradores. Prédio sem fiação ou sem cano não funciona!");
    if (this.pop >= 30 && !has('cityhall')) return Tr("🏛️ Construa a Prefeitura (aba Serviços): sem ela não dá para comprar áreas, polícia, bombeiros, escola... Ela também melhora a arrecadação.");
    if (!zc) return Tr("7) Pinte uma 🏪 Zona comercial: os moradores precisam de lojas e empregos.");
    if (this.stepN > 200 && this.pop >= 30 && !bs.some(b => b.kind === 'dump' || b.kind === 'burner')) return Tr("🗑️ O lixo está acumulando! Construa um 🗑️ Aterro sanitário (aba Lixo) ao lado de uma estrada.");
    const open = marcosDone(this, 1)[0];
    return open ? Tr`🎯 Marco: ${open.text} (${open.prog[0]}/${open.prog[1]}) — prêmio $${open.reward.toLocaleString(LOC)}. Veja o painel de Marcos.` : Tr("Todos os marcos cumpridos! Mantenha o povo exigente feliz. 😉");
  }

  describe(x, z) {
    const t = this.w.tiles[x]?.[z]; if (!t) return null;
    const b = t.b, ps = (t.pole ? Tr("<br>🔌 Poste") : '') + (t.pipe ? Tr("<br>🚰 Cano") : '') + (t.sewer ? Tr("<br>🟤 Esgoto") : '');
    if (b) {
      const L = [`<b>${this.nameOf(b)}${b.level > 1 && !TIER_NAMES[b.kind] ? Tr(" · nível ") + b.level : ''}</b>`];
      if (b.fire) L.push(Tr("🔥 EM CHAMAS!")); if (b.crime) L.push(Tr("🚨 Assalto em andamento"));
      if (b.sc?.[0] > 2) L.push(Tr("😨 Moradores lembram do assalto")); if (b.sc?.[1] > 2) L.push(Tr("😨 Moradores lembram do incêndio"));
      if (['house', 'shop', 'factory'].includes(b.kind)) L.push(Tr`🗑️ Lixo: ${Math.round(b.trash)}`);
      const d = this.def(b);
      if (b.kind === 'house') {
        L.push(Tr`Moradores: ${b.pop}/${HOUSE.cap[b.level]}`, Tr`Felicidade: ${Math.round(b.happy)}%`, Tr`💲 Valor do terreno: ${Math.round(this.land[b.x * SIZE + b.z])}`);
        if (b.needs.length) L.push(...b.needs.map(k => `${NEEDS[k].icon} ${NEEDS[k].text}`)); else L.push(Tr("✅ Sem reclamações"));
      } else {
        if (b.kind === 'shop') L.push(Tr`Clientes: ${Math.round(b.cust * 100)}%`, Tr`Empregos: ${SHOP.jobs[b.level]}`);
        if (b.kind === 'factory') L.push(Tr`Empregos: ${FACTORY.jobs[b.level]}`, Tr("🔊 Barulho e cheiro num raio de 6"));
        if (d?.earn) L.push(b.working ? Tr`⛏️ Produção: $${Math.round(d.earn * this.earnMod(b))}/mês` : Tr("⚠️ Parado: falta energia/água"));
        if (d?.cost >= ASSET_MIN) L.push(Tr`🏛️ Imposto de conservação: $${Math.round(this.assetTaxOf(d.cost)).toLocaleString(LOC)}/mês (cresce quanto mais cara a obra for para o tamanho da cidade)`);
        if (d?.fleet) L.push(Tr`Veículos: ${this.fleetOf(b) - b.busy}/${this.fleetOf(b)} disponíveis`);
        if (this.smokes(b)) L.push(b.filter ? Tr("🌿 Filtro de chaminé instalado (−60% de poluição)") : Tr("🏭 Solta fumaça — dá para instalar 🌿 Filtro (aba Lixo)"));
        if (TIER_NAMES[b.kind]) L.push(Tr`🏗️ Porte ${b.level}/3 — evolui com a cidade (alcance ${Math.round(this.radiusOf(b))}, manutenção $${Math.round(this.upkeepOf(b))}/mês)`);
        if (d?.sewcap) L.push(Tr`Trata ${Math.round(d.sewcap * this.tm(b, 'cap'))} de esgoto`, (b.powered || d.noPower) ? Tr("✅ Funcionando") : Tr("🔌 Sem energia"));
        if (b.kind === 'airport') L.push(b.working ? Tr("✈️ Funcionando: a cidade é a capital do país!") : Tr("⚠️ Precisa de energia e água para operar"));
        if (b.kind === 'dump' || b.kind === 'burner') L.push(Tr`🗑️ Armazenado: ${Math.round(b.stock)}/${d.cap}${b.full ? Tr(" (CHEIO)") : ''}`);
        if (b.kind === 'burner') L.push(b.stock > 0 ? Tr("♨️ Queimando lixo: gera energia") : Tr("⚠️ Sem lixo para queimar: não gera energia"));
        if (d?.power) L.push(Tr`Produz ${Math.round(this.plantOut(b) * 10) / 10} MW`, b.powered ? Tr("✅ Ligada à fiação") : Tr("🔌 Sem fiação"));
        if (d?.wsupply) L.push(Tr`Produz ${d.wsupply} de água`, b.powered ? Tr("✅ Bomba ligada") : Tr("🔌 Bomba sem energia"));
        if (!d?.power && !d?.wsupply && this.useOf(b)) L.push(b.powered ? Tr`⚡ Usa ${Math.round(this.useOf(b) * 10) / 10} MW` : Tr("🔌 Sem energia"));
        if (this.waterOf(b) && !d?.wsupply) L.push(b.watered ? Tr`💧 Usa ${Math.round(this.waterOf(b) * 10) / 10} de água` : Tr("🚱 Sem água"));
        if (this.waterOf(b) && !d?.wsupply && this.pop >= 60 && !d?.sewcap) L.push(b.sewered ? Tr("🚽 Esgoto tratado") : Tr("🚽 Sem esgoto"));
        if (b.kind !== 'park' && !d?.noRoad && !this.adjRoadB(b)) L.push(Tr("🚧 Sem estrada"));
      }
      return L.join('<br>');
    }
    if (t.road) {
      const cg = this.cong[x * SIZE + z], nx = { dirt: 'asfalto', paved: 'avenida' }[t.road];
      return Tr`<b>${ROAD_NAME[t.road]}</b><br>🚗 Trânsito: ${Math.round(cg * 100)}% da capacidade${cg > 1 ? Tr(" — <b style=\"color:#ff8a7a\">congestionada!</b>") : ''}${cg > 0.8 && nx ? Tr`<br>💡 Melhore para ${nx}.` : ''}${ps}`;
    }
    if (t.zone) return Tr`<b>Zona ${{ res: 'residencial', com: 'comercial', ind: 'industrial' }[t.zone]}</b><br>${this.diagnose(t).join('<br>')}${ps}`;
    const own = this.own(x, z), pl = !own && this.plotState(chunkOf(x, z));
    const lot = own ? Tr`<br>💲 Valor do terreno: ${Math.round(this.land[x * SIZE + z])}` : '';
    if (!own) return Tr`🔒 <b>Área à venda</b><br>${{ buy: Tr("Pode comprar por $") + this.plotCost(chunkOf(x, z)) + Tr(" (aba Áreas)."), far: Tr("Longe da sua região: compre as áreas vizinhas primeiro."), cap: Tr("Limite de áreas do nível atual."), empty: Tr("Só água/pedra.") }[pl]}`;
    return ps ? ps.slice(4) + lot : lot.slice(4);
  }
}
