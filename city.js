// Simulação da cidade: energia, necessidades dos moradores, crescimento, economia.
import { SIZE, STEP, MONTH_STEPS, START_MONEY, DIRS, TOOLS, TOOL, HOUSE, SHOP, NEEDS, NEED_ORDER, roadMult, RANKS } from './config.js';
import { createView } from './buildings.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const COVER = ['park', 'shop', 'clinic', 'school', 'police', 'smog'];

export class City {
  constructor(world, icons, say) {
    this.w = world; this.icons = icons; this.say = say;
    this.money = START_MONEY; this.month = 1; this.stepN = 0; this.acc = 0; this.time = 0;
    this.speed = 1; this.tax = 9;
    this.buildings = []; this.nextId = 1;
    this.roadsDirty = true; this.comp = new Int16Array(SIZE * SIZE).fill(-1); this.nComps = 0;
    this.rem = new Float32Array(1);
    this.cover = Object.fromEntries(COVER.map(k => [k, new Uint8Array(SIZE * SIZE)]));
    this.pop = 0; this.happy = 75; this.jobs = 0; this.shopCap = 0;
    this.powerMade = 0; this.powerUsed = 0; this.resDemand = 1; this.comDemand = 0;
    this.income = 0; this.expense = 0; this.requests = []; this.jobShort = false;
    this.left = 0; this.unlocked = new Set(TOOLS.filter(t => t.unlock <= 0).map(t => t.id));
    this.rank = RANKS[0][1]; this.lastGrant = -99;
  }

  // ---------- custos / validação ----------
  cost(id, t) {
    const d = TOOL[id];
    if (d.type === 'road') {
      const m = roadMult(this.pop);
      if (d.road === 'paved' && t?.road === 'dirt') return Math.round((TOOL.paved.cost - TOOL.dirt.cost) * m);
      return Math.round(d.cost * m);
    }
    return d.cost;
  }
  adjRoad(x, z) { return DIRS.some(([dx, dz]) => this.w.tiles[x + dx]?.[z + dz]?.road); }
  adjPaved(x, z) { return DIRS.some(([dx, dz]) => this.w.tiles[x + dx]?.[z + dz]?.road === 'paved'); }

  canPlace(id, x, z) {
    const t = this.w.tiles[x]?.[z], d = TOOL[id];
    if (!t || !d) return { ok: false, reason: '' };
    if (d.type === 'erase') return { ok: !!(t.b || t.zone || t.road), reason: 'Nada para demolir.', silent: !(t.b || t.zone || t.road) };
    if (this.pop < d.unlock) return { ok: false, reason: `Bloqueado: precisa de ${d.unlock} habitantes.` };
    const cost = this.cost(id, t);
    if (d.type === 'road') {
      if (t.zone || t.b || t.lot) return { ok: false, reason: 'Tile ocupado. Demolir primeiro.' };
      if (t.road === d.road || (t.road === 'paved' && d.road === 'dirt')) return { ok: false, silent: true, reason: '' };
    } else if (d.type === 'zone') {
      if (t.road || t.b || t.lot) return { ok: false, reason: 'Tile ocupado.' };
      if (t.zone === d.zone) return { ok: false, silent: true, reason: '' };
      if (t.zone && t.b) return { ok: false, reason: 'Já tem prédio: demolir primeiro.' };
    } else if (d.type === 'bld') {
      if (t.road || t.zone || t.b || t.lot) return { ok: false, reason: 'Precisa de um terreno livre.' };
      if (!d.noRoad && !this.adjRoad(x, z)) return { ok: false, reason: 'Precisa ficar ao lado de uma estrada.' };
    }
    if (this.money < cost) return { ok: false, reason: `Falta dinheiro ($${cost}).`, cost };
    return { ok: true, cost };
  }

  place(id, x, z) {
    const r = this.canPlace(id, x, z);
    if (!r.ok) return r;
    const t = this.w.tiles[x][z], d = TOOL[id];
    if (d.type === 'erase') return this.erase(x, z);
    this.money -= r.cost;
    if (d.type === 'road') { this.w.setRoad(x, z, d.road); this.roadsDirty = true; }
    else if (d.type === 'zone') this.w.setZone(x, z, d.zone);
    else {
      this.w.setLot(x, z, d.kind === 'park' ? 'grass' : 'lot');
      this.addBuilding(d.kind, x, z, 1, true);
    }
    return r;
  }

  erase(x, z) {
    const t = this.w.tiles[x][z];
    if (t.b) {
      const d = TOOLS.find(q => q.kind === t.b.kind);
      if (d) this.money += Math.round(d.cost * 0.3);
      this.removeBuilding(t.b);
      if (t.lot) this.w.setLot(x, z, null);
    } else if (t.zone) this.w.setZone(x, z, null);
    else if (t.road) { this.w.setRoad(x, z, null); this.roadsDirty = true; }
    else return { ok: false, silent: true };
    return { ok: true };
  }

  // ---------- prédios ----------
  addBuilding(kind, x, z, level = 1, animate = true) {
    const seed = x * 131 + z * 17 + this.nextId;
    const b = { id: this.nextId++, kind, x, z, level, pop: 0, happy: 70, powered: false, comp: -1, needs: [], seed, cust: 0, icon: null, iconKey: null };
    b.view = createView(kind, level, seed, x, z, animate);
    this.w.tiles[x][z].b = b; this.buildings.push(b);
    this.roadsDirty = true;
    return b;
  }
  removeBuilding(b) {
    this.icons.drop(b); b.view.dispose();
    this.w.tiles[b.x][b.z].b = null;
    this.buildings.splice(this.buildings.indexOf(b), 1);
  }
  setLevel(b, level) {
    b.view.dispose(); b.level = level;
    b.view = createView(b.kind, level, b.seed, b.x, b.z, true);
    b.view.setPowered(b.powered);
  }
  def(b) { return TOOLS.find(t => t.kind === b.kind); }
  useOf(b) {
    if (b.kind === 'house') return HOUSE.use[b.level];
    if (b.kind === 'shop') return SHOP.use[b.level];
    return this.def(b)?.use || 0;
  }

  // ---------- simulação ----------
  update(dt) {
    this.time += dt;
    if (this.speed > 0) {
      this.acc += dt * this.speed;
      let guard = 0;
      while (this.acc >= STEP && guard++ < 8) { this.acc -= STEP; this.step(); }
    }
    for (const b of this.buildings) b.view.tick(dt);
    this.icons.tick(this.time);
  }

  step() {
    this.stepN++;
    if (this.roadsDirty) this.computeComps();
    this.computePower();
    this.computeCover();
    this.evalHouses();
    this.evalShops();
    this.evalServices();
    this.computeStats();
    this.grow();
    this.computeFinance();
    if (this.stepN % 36 === 0) this.voice();
    if (this.stepN % MONTH_STEPS === 0) this.endMonth();
    this.checkUnlocks();
  }

  computeComps() {
    this.roadsDirty = false;
    const c = this.comp; c.fill(-1); let n = 0;
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      if (!this.w.tiles[x][z].road || c[x * SIZE + z] >= 0) continue;
      const st = [[x, z]]; c[x * SIZE + z] = n;
      while (st.length) {
        const [cx, cz] = st.pop();
        for (const [dx, dz] of DIRS) {
          const nx = cx + dx, nz = cz + dz;
          if (this.w.tiles[nx]?.[nz]?.road && c[nx * SIZE + nz] < 0) { c[nx * SIZE + nz] = n; st.push([nx, nz]); }
        }
      }
      n++;
    }
    this.nComps = n;
  }
  adjComps(x, z) {
    const out = [];
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= SIZE || nz >= SIZE) continue;
      const k = this.comp[nx * SIZE + nz]; if (k >= 0 && !out.includes(k)) out.push(k);
    }
    return out;
  }

  computePower() {
    const supply = new Float32Array(this.nComps + 1);
    let made = 0, used = 0;
    const consumers = [];
    for (const b of this.buildings) {
      const d = this.def(b), cs = this.adjComps(b.x, b.z);
      b.comp = cs.length ? cs[0] : -1;
      if (d?.power) { if (b.comp >= 0) { supply[b.comp] += d.power; made += d.power; } b.powered = b.comp >= 0; }
      else if (b.kind === 'park') b.powered = true;
      else { consumers.push(b); used += this.useOf(b); }
    }
    const pri = b => (b.kind === 'house' ? 2 : b.kind === 'shop' ? 1 : 0);
    consumers.sort((a, b) => pri(a) - pri(b) || a.id - b.id);
    for (const b of consumers) {
      const cs = this.adjComps(b.x, b.z), u = this.useOf(b);
      let best = -1;
      for (const k of cs) if (best < 0 || supply[k] > supply[best]) best = k;
      b.comp = best;
      b.powered = best >= 0 && supply[best] >= u;
      if (b.powered) supply[best] -= u;
    }
    this.rem = supply; this.powerMade = made; this.powerUsed = used;
    for (const b of this.buildings) b.view.setPowered(b.powered);
  }

  computeCover() {
    for (const k of COVER) this.cover[k].fill(0);
    const stamp = (g, cx, cz, r) => {
      const r2 = r * r;
      for (let x = Math.max(0, cx - r); x <= Math.min(SIZE - 1, cx + r); x++)
        for (let z = Math.max(0, cz - r); z <= Math.min(SIZE - 1, cz + r); z++)
          if ((x - cx) ** 2 + (z - cz) ** 2 <= r2) g[x * SIZE + z] = 1;
    };
    for (const b of this.buildings) {
      if (b.kind === 'shop') { if (b.powered) stamp(this.cover.shop, b.x, b.z, 7); continue; }
      if (b.kind === 'coal') { stamp(this.cover.smog, b.x, b.z, 6); continue; }
      if (this.cover[b.kind] && b.powered) stamp(this.cover[b.kind], b.x, b.z, this.def(b).radius);
    }
  }

  evalHouses() {
    const pop = this.pop, base = 90 - Math.min(25, pop / 60), taxPen = (this.tax - 9) * 1.3;
    let left = 0;
    for (const b of this.buildings) {
      if (b.kind !== 'house') continue;
      const i = b.x * SIZE + b.z, c = this.cover, n = [], want = k => NEEDS[k].from <= pop;
      if (b.comp < 0) n.push('noroad'); else if (!b.powered) n.push('power');
      if (c.smog[i]) n.push('smog');
      if (want('police') && !c.police[i]) n.push('police');
      if (want('park') && !c.park[i]) n.push('park');
      if (want('shop') && !c.shop[i]) n.push('shop');
      if (want('job') && this.jobShort) n.push('job');
      const paved = this.adjPaved(b.x, b.z);
      if (want('paved') && !paved && b.comp >= 0) n.push('paved');
      if (want('clinic') && !c.clinic[i]) n.push('clinic');
      if (want('school') && !c.school[i]) n.push('school');
      n.sort((a, z) => NEED_ORDER.indexOf(a) - NEED_ORDER.indexOf(z));
      b.needs = n;
      let h = base - taxPen + (paved ? 3 : -4) + (c.park[i] ? 6 : 0);
      for (const k of n) h -= NEEDS[k].pen;
      b.happy += (clamp(h, 0, 100) - b.happy) * 0.35;
      this.icons.set(b, n[0] || null);

      const cap = HOUSE.cap[b.level];
      if (b.pop > cap) b.pop = cap;
      if (b.happy < 35 && b.pop > 0 && Math.random() < 0.6) { b.pop--; left++; }
      else if (b.happy >= 50 && b.pop < cap && b.powered && Math.random() < 0.7) b.pop++;
      // evolução
      if (b.level < 3 && b.pop >= cap && Math.random() < 0.1 && paved) {
        if (b.level === 1 && b.happy >= 65 && pop >= 60) this.setLevel(b, 2);
        else if (b.level === 2 && b.happy >= 75 && pop >= 250 && c.park[i] && c.shop[i]) this.setLevel(b, 3);
      }
    }
    this.left += left;
  }

  evalShops() {
    const houses = this.buildings.filter(b => b.kind === 'house' && b.pop > 0);
    for (const b of this.buildings) {
      if (b.kind !== 'shop') continue;
      let near = 0;
      for (const h of houses) if ((h.x - b.x) ** 2 + (h.z - b.z) ** 2 <= 64) near += h.pop;
      b.cust = clamp(near / (SHOP.cap[b.level] * 0.7), 0, 1);
      const paved = this.adjPaved(b.x, b.z);
      this.icons.set(b, b.comp < 0 ? 'noroad' : !b.powered ? 'power' : b.cust < 0.15 && this.stepN > 20 ? 'cust' : null);
      if (b.powered && b.level < 3 && paved && b.cust > 0.85 && Math.random() < 0.06) {
        if (b.level === 1 && this.pop >= 80) this.setLevel(b, 2);
        else if (b.level === 2 && this.pop >= 300) this.setLevel(b, 3);
      }
    }
  }

  evalServices() {
    for (const b of this.buildings) {
      if (b.kind === 'house' || b.kind === 'shop') continue;
      this.icons.set(b, b.kind === 'park' ? null : b.comp < 0 ? 'noroad' : !b.powered ? 'power' : null);
    }
  }

  computeStats() {
    let pop = 0, hs = 0, jobs = 0, shopCap = 0;
    for (const b of this.buildings) {
      if (b.kind === 'house') { pop += b.pop; hs += b.happy * b.pop; }
      else if (b.powered || b.kind === 'park') {
        if (b.kind === 'shop') { jobs += SHOP.jobs[b.level]; shopCap += SHOP.cap[b.level]; }
        else jobs += this.def(b)?.jobs || 0;
      }
    }
    this.pop = pop; this.jobs = jobs; this.shopCap = shopCap;
    this.happy = pop ? hs / pop : 75;
    const workers = pop * 0.55;
    this.jobShort = jobs < workers * 0.85;
    let rd = pop < 12 ? 1 : clamp((jobs + 8 - workers) / 20, -1, 1);
    if (this.happy < 45) rd = Math.min(rd, 0.05);
    this.resDemand = rd;
    this.comDemand = this.unlocked.has('com')
      ? clamp(Math.max((pop + 6 - shopCap * 0.9) / 25, (workers + 2 - jobs) / 15), -1, 1) : 0;
    // pedidos agregados
    const cnt = {};
    for (const b of this.buildings) if (b.kind === 'house') for (const k of b.needs) cnt[k] = (cnt[k] || 0) + 1;
    this.requests = NEED_ORDER.filter(k => cnt[k]).map(k => ({ key: k, n: cnt[k] })).sort((a, b) => b.n - a.n);
    const r = [...RANKS].reverse().find(q => pop >= q[0]); this.rank = r[1];
  }

  grow() {
    const cands = [];
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      const t = this.w.tiles[x][z];
      if (t.zone && !t.b) cands.push(t);
    }
    if (!cands.length) return;
    for (let a = 0; a < 3; a++) {
      const t = cands[Math.floor(Math.random() * cands.length)];
      if (t.b) continue;
      const res = t.zone === 'res', demand = res ? this.resDemand : this.comDemand;
      if (demand < 0.05 || Math.random() > 0.2 + 0.6 * demand) continue;
      const need = res ? HOUSE.use[1] : SHOP.use[1];
      let best = -1;
      for (const k of this.adjComps(t.x, t.z)) if (best < 0 || this.rem[k] > this.rem[best]) best = k;
      if (best < 0 || this.rem[best] < need) continue;
      this.rem[best] -= need;
      this.addBuilding(res ? 'house' : 'shop', t.x, t.z, 1, true);
    }
  }

  computeFinance() {
    let inc = 0, exp = 0;
    const k = this.tax / 9;
    for (const b of this.buildings) {
      if (b.kind === 'house') inc += b.pop * 3.8 * k * clamp(b.happy / 70, 0.3, 1.1);
      else if (b.kind === 'shop') { if (b.powered) inc += SHOP.income[b.level] * k * b.cust; }
      else exp += this.def(b).upkeep || 0;
    }
    for (const col of this.w.tiles) for (const t of col) if (t.road) exp += t.road === 'paved' ? TOOL.paved.upkeep : TOOL.dirt.upkeep;
    this.income = inc; this.expense = exp;
  }

  endMonth() {
    this.money += Math.round(this.income - this.expense);
    this.month++;
    if (this.left >= 3) this.say(`👋 ${this.left} moradores se mudaram, insatisfeitos com a cidade.`, 'bad');
    this.left = 0;
    if (this.pop < 30 && this.money < 100 && this.month - this.lastGrant > 3) {
      this.money += 600; this.lastGrant = this.month;
      this.say('🏛️ O governo enviou uma ajuda de $600 para a cidade nova.', 'good');
    }
    if (this.money < 0) this.say('📉 Cidade no vermelho! Reduza gastos ou aumente os impostos.', 'bad');
  }

  voice() {
    if (this.pop < 8) return;
    const top = this.requests[0];
    if (top) {
      const q = NEEDS[top.key].quotes, line = q[Math.floor(Math.random() * q.length)];
      this.say(`${NEEDS[top.key].icon} “${line}” — ${top.n} ${top.n > 1 ? 'casas reclamam' : 'casa reclama'}.`, 'warn');
    } else if (this.pop >= 20) {
      this.say('😊 Os moradores estão satisfeitos... por enquanto. Eles sempre querem mais!', 'good');
    }
  }

  checkUnlocks() {
    for (const t of TOOLS) {
      if (!this.unlocked.has(t.id) && this.pop >= t.unlock) {
        this.unlocked.add(t.id);
        this.say(`🔓 Desbloqueado: ${t.icon} ${t.name} (${t.unlock} habitantes).`, 'good');
      }
    }
  }

  // ---------- texto de ajuda / info ----------
  hint() {
    const bs = this.buildings, has = k => bs.some(b => b.kind === k);
    let roads = 0, zr = 0, zc = 0;
    for (const col of this.w.tiles) for (const t of col) { if (t.road) roads++; if (t.zone === 'res') zr++; if (t.zone === 'com') zc++; }
    if (!roads) return '1) Escolha 🟫 Estrada de terra e arraste para desenhar uma rua. Estrada é cara no começo!';
    if (!has('coal')) return '2) Construa uma 🏭 Usina a carvão ao lado da estrada: sem energia nada cresce.';
    if (!zr) return '3) Pinte 🏠 Zona residencial ao lado da estrada.';
    if (this.pop < 15) return 'Aguarde os primeiros moradores chegarem… e ligue mais ruas e casas.';
    if (!zc && this.unlocked.has('com')) return '4) Pinte uma 🏪 Zona comercial: os moradores precisam de lojas e empregos.';
    const next = TOOLS.filter(t => t.unlock > this.pop).sort((a, b) => a.unlock - b.unlock)[0];
    return next ? `Próximo desbloqueio: ${next.icon} ${next.name} com ${next.unlock} habitantes.` : 'Tudo desbloqueado! Mantenha o povo exigente feliz. 😉';
  }

  describe(x, z) {
    const t = this.w.tiles[x]?.[z]; if (!t) return null;
    const b = t.b;
    if (b) {
      const names = { house: 'Casa', shop: 'Loja', coal: 'Usina a carvão', wind: 'Usina eólica', solar: 'Usina solar', park: 'Parque', clinic: 'Clínica', school: 'Escola', police: 'Delegacia' };
      const L = [`<b>${names[b.kind]}${b.level > 1 ? ' · nível ' + b.level : ''}</b>`];
      if (b.kind === 'house') {
        L.push(`Moradores: ${b.pop}/${HOUSE.cap[b.level]}`, `Felicidade: ${Math.round(b.happy)}%`);
        if (b.needs.length) L.push(...b.needs.map(k => `${NEEDS[k].icon} ${NEEDS[k].text}`));
        else L.push('✅ Sem reclamações');
      } else if (b.kind === 'shop') {
        L.push(`Clientes: ${Math.round(b.cust * 100)}%`, `Empregos: ${SHOP.jobs[b.level]}`, b.powered ? '⚡ Com energia' : '🔌 Sem energia');
      } else {
        const d = this.def(b);
        if (d.power) L.push(`Produz ${d.power} MW`);
        if (d.use) L.push(b.powered ? `⚡ Usa ${d.use} MW` : '🔌 Sem energia');
        if (b.comp < 0 && b.kind !== 'park') L.push('🚧 Sem estrada');
      }
      return L.join('<br>');
    }
    if (t.road) return `<b>${t.road === 'paved' ? 'Asfalto' : 'Estrada de terra'}</b>`;
    if (t.zone) return `<b>Zona ${t.zone === 'res' ? 'residencial' : 'comercial'}</b><br>${this.adjRoad(x, z) ? 'Aguardando moradores/lojas…' : '🚧 Precisa de estrada ao lado'}`;
    return null;
  }
}
