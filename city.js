// Simulação da cidade: redes de energia e água, necessidades dos moradores, crescimento, economia e relógio.
import { SIZE, STEP, MONTH_STEPS, START_MONEY, DIRS, TOOLS, TOOL, HOUSE, SHOP, FACTORY, NEEDS, NEED_ORDER, KIND_NAME,
  roadMult, RANKS, DAY_SECONDS, nightLevel } from './config.js';
import { createView } from './buildings.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const COVER = ['park', 'shop', 'clinic', 'school', 'police', 'smog', 'noise'];
const NB8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const OFF_POLE = [];
for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (dx || dz) OFF_POLE.push([dx, dz]);
const KIND_OF = { res: 'house', com: 'shop', ind: 'factory' };

export class City {
  constructor(world, icons, say) {
    this.w = world; this.icons = icons; this.say = say;
    this.money = START_MONEY; this.month = 1; this.stepN = 0; this.acc = 0; this.time = 0;
    this.hour = 9; this.night = false;
    this.speed = 1; this.tax = 9;
    this.buildings = []; this.nextId = 1;
    this.ec = new Int16Array(SIZE * SIZE); this.wc = new Int16Array(SIZE * SIZE); this.ne = 0; this.nw = 0;
    this.remE = new Float32Array(1); this.remW = new Float32Array(1); this.prodE = new Float32Array(1); this.prodW = new Float32Array(1);
    this.satHist = []; this.voiceIdx = 0;
    this.cover = Object.fromEntries(COVER.map(k => [k, new Uint8Array(SIZE * SIZE)]));
    this.pop = 0; this.happy = 75; this.jobs = 0; this.shopCap = 0;
    this.powerMade = 0; this.powerUsed = 0; this.waterMade = 0; this.waterUsed = 0;
    this.resDemand = 1; this.comDemand = 0; this.indDemand = 0;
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
    if (d.type === 'erase') { const any = d.only ? t[d.only] : (t.b || t.pole || t.pipe || t.zone || t.road); return { ok: !!any, silent: !any, reason: '' }; }
    if (this.pop < d.unlock) return { ok: false, reason: `Bloqueado: precisa de ${d.unlock} habitantes.` };
    const cost = this.cost(id, t);
    if (d.type === 'road') {
      if (t.zone || t.b || t.lot) return { ok: false, reason: 'Tile ocupado. Demolir primeiro.' };
      if (t.road === d.road || (t.road === 'paved' && d.road === 'dirt')) return { ok: false, silent: true, reason: '' };
    } else if (d.type === 'line') {
      if (t.b) return { ok: false, reason: 'Há um prédio aqui. Passe a ' + (d.layer === 'pole' ? 'fiação' : 'tubulação') + ' ao lado.' };
      if (t[d.layer]) return { ok: false, silent: true, reason: '' };
    } else if (d.type === 'zone') {
      if (t.road || t.b || t.lot) return { ok: false, reason: 'Tile ocupado.' };
      if (t.zone === d.zone) return { ok: false, silent: true, reason: '' };
      if (t.zone && t.b) return { ok: false, reason: 'Já tem prédio: demolir primeiro.' };
    } else if (d.type === 'bld') {
      if (t.road || t.zone || t.b || t.lot || t.pole) return { ok: false, reason: 'Precisa de um terreno livre.' };
      if (!d.noRoad && !this.adjRoad(x, z)) return { ok: false, reason: 'Precisa ficar ao lado de uma estrada.' };
    }
    if (this.money < cost) return { ok: false, reason: `Falta dinheiro ($${cost}).`, cost };
    return { ok: true, cost };
  }

  place(id, x, z) {
    const r = this.canPlace(id, x, z);
    if (!r.ok) return r;
    const d = TOOL[id];
    if (d.type === 'erase') return this.erase(x, z, d.only);
    this.money -= r.cost;
    if (d.type === 'road') this.w.setRoad(x, z, d.road);
    else if (d.type === 'line') (d.layer === 'pole' ? this.w.setPole : this.w.setPipe)(x, z, true);
    else if (d.type === 'zone') this.w.setZone(x, z, d.zone);
    else {
      this.w.setLot(x, z, d.kind === 'park' ? 'grass' : 'lot');
      this.addBuilding(d.kind, x, z, 1, true);
    }
    return r;
  }

  // Remove uma "camada" por clique: prédio → poste → cano → zona → estrada
  erase(x, z, only) {
    const t = this.w.tiles[x][z];
    if (only) {            // demolir só uma camada (fiação ou canos)
      if (!t[only]) return { ok: false, silent: true };
      (only === 'pole' ? this.w.setPole : this.w.setPipe)(x, z, false);
      return { ok: true };
    }
    if (t.b) {
      const d = TOOLS.find(q => q.kind === t.b.kind);
      if (d) this.money += Math.round(d.cost * 0.3);
      this.removeBuilding(t.b);
      if (t.lot) this.w.setLot(x, z, null);
    } else if (t.pole) this.w.setPole(x, z, false);
    else if (t.pipe) this.w.setPipe(x, z, false);
    else if (t.zone) this.w.setZone(x, z, null);
    else if (t.road) this.w.setRoad(x, z, null);
    else return { ok: false, silent: true };
    return { ok: true };
  }

  // ---------- prédios ----------
  addBuilding(kind, x, z, level = 1, animate = true) {
    const seed = x * 131 + z * 17 + this.nextId;
    const b = { id: this.nextId++, kind, x, z, level, pop: 0, happy: 70, powered: false, watered: false, working: false,
      needs: [], seed, cust: 0, icon: null, iconKey: null, ea: [], wa: [] };
    b.view = createView(kind, level, seed, x, z, animate);
    b.view.setLights(false);
    this.w.tiles[x][z].b = b; this.buildings.push(b);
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
    b.view.setLights(this.night && b.working);
    b.view.setActive(b.kind === 'factory' ? b.working : true);
  }
  def(b) { return TOOLS.find(t => t.kind === b.kind); }
  useOf(b) {
    if (b.kind === 'house') return HOUSE.use[b.level];
    if (b.kind === 'shop') return SHOP.use[b.level];
    if (b.kind === 'factory') return FACTORY.use[b.level];
    return this.def(b)?.use || 0;
  }
  waterOf(b) {
    if (b.kind === 'house') return HOUSE.water[b.level];
    if (b.kind === 'shop') return SHOP.water[b.level];
    if (b.kind === 'factory') return FACTORY.water[b.level];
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
      if (n !== this.night) { this.night = n; this.refreshLights(); if (n) this.say('🌙 Anoiteceu. As luzes acendem nos prédios com energia.', ''); else this.say('🌅 Amanheceu!', ''); }
      this.acc += dt * this.speed;
      let guard = 0;
      while (this.acc >= STEP && guard++ < 8) { this.acc -= STEP; this.step(); }
    }
    for (const b of this.buildings) b.view.tick(dt);
    this.icons.tick(this.time);
  }
  refreshLights() {
    for (const b of this.buildings) { b.view.setLights(this.night && b.working); }
  }

  // ---------- simulação ----------
  step() {
    this.stepN++;
    this.computePower();
    this.computeWater();
    this.computeCover();
    this.evalHouses();
    this.evalShops();
    this.evalFactories();
    this.evalServices();
    this.computeStats();
    this.grow();
    this.computeFinance();
    this.refreshLights();
    if (this.stepN % 10 === 0) this.satHist.push(this.happy);
    if (this.stepN % 16 === 0) this.voice();
    if (this.stepN % MONTH_STEPS === 0) this.endMonth();
    this.checkUnlocks();
  }

  // Rotula componentes conectados de uma camada (poste ou cano). offs = vizinhança de conexão.
  label(layer, offs) {
    const c = layer === 'pole' ? this.ec : this.wc; c.fill(-1); let n = 0;
    const T = this.w.tiles;
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      if (!T[x][z][layer] || c[x * SIZE + z] >= 0) continue;
      const st = [[x, z]]; c[x * SIZE + z] = n;
      while (st.length) {
        const [cx, cz] = st.pop();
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
    const c = layer === 'pole' ? this.ec : this.wc, out = [];
    for (const [dx, dz] of NB8) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= SIZE || nz >= SIZE || !this.w.tiles[nx][nz][layer]) continue;
      const k = c[nx * SIZE + nz]; if (k >= 0 && !out.includes(k)) out.push(k);
    }
    return out;
  }
  prio(b) { return b.kind === 'house' ? 2 : b.kind === 'shop' || b.kind === 'factory' ? 1 : 0; }

  computePower() {
    this.ne = this.label('pole', OFF_POLE);
    const sup = new Float32Array(this.ne + 1), cons = [];
    let made = 0, used = 0;
    for (const b of this.buildings) {
      b.ea = this.attach(b.x, b.z, 'pole');
      const d = this.def(b), u = this.useOf(b);
      if (d?.power) { if (b.ea.length) { sup[b.ea[0]] += d.power; made += d.power; } b.powered = b.ea.length > 0; }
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
    this.remE = sup; this.powerMade = made; this.powerUsed = used;
  }

  computeWater() {
    this.nw = this.label('pipe', DIRS);
    const sup = new Float32Array(this.nw + 1), cons = [];
    let made = 0, used = 0;
    for (const b of this.buildings) {
      b.wa = this.attach(b.x, b.z, 'pipe');
      const d = this.def(b), u = this.waterOf(b);
      if (d?.wsupply) { if (b.powered && b.wa.length) { sup[b.wa[0]] += d.wsupply; made += d.wsupply; } b.watered = true; }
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
    this.remW = sup; this.waterMade = made; this.waterUsed = used;
    for (const b of this.buildings) {
      b.working = b.powered && b.watered;
      if (b.kind === 'factory' || b.kind === 'coal') b.view.setActive(b.kind === 'coal' ? b.powered : b.working);
    }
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
      if (b.kind === 'shop') { if (b.working) stamp(this.cover.shop, b.x, b.z, 7); continue; }
      if (b.kind === 'coal') { stamp(this.cover.smog, b.x, b.z, 7); continue; }
      if (b.kind === 'factory') { stamp(this.cover.noise, b.x, b.z, 6); stamp(this.cover.smog, b.x, b.z, 5); continue; }
      if (this.cover[b.kind] && b.working) stamp(this.cover[b.kind], b.x, b.z, this.def(b).radius);
    }
  }

  evalHouses() {
    const pop = this.pop, base = 90 - Math.min(25, pop / 60), taxPen = (this.tax - 9) * 1.3;
    let left = 0;
    for (const b of this.buildings) {
      if (b.kind !== 'house') continue;
      const i = b.x * SIZE + b.z, c = this.cover, n = [], want = k => NEEDS[k].from <= pop;
      const road = this.adjRoad(b.x, b.z);
      if (!road) n.push('noroad');
      if (!b.powered) n.push('power');
      if (!b.watered) n.push('water');
      if (c.smog[i]) n.push('smog');
      if (c.noise[i]) n.push('noise');
      if (want('police') && !c.police[i]) n.push('police');
      if (want('park') && !c.park[i]) n.push('park');
      if (want('shop') && !c.shop[i]) n.push('shop');
      if (want('job') && this.jobShort) n.push('job');
      const paved = this.adjPaved(b.x, b.z);
      if (want('paved') && !paved && road) n.push('paved');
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
      else if (b.happy >= 50 && b.pop < cap && b.working && Math.random() < 0.7) b.pop++;
      if (b.level < 3 && b.pop >= cap && Math.random() < 0.1 && paved) {
        if (b.level === 1 && b.happy >= 65 && pop >= 60) this.setLevel(b, 2);
        else if (b.level === 2 && b.happy >= 75 && pop >= 250 && c.park[i] && c.shop[i]) this.setLevel(b, 3);
      }
    }
    this.left += left;
  }

  statusIcon(b) {
    if (!this.adjRoad(b.x, b.z)) return 'noroad';
    return !b.powered ? 'power' : !b.watered ? 'water' : null;
  }

  evalShops() {
    const houses = this.buildings.filter(b => b.kind === 'house' && b.pop > 0);
    for (const b of this.buildings) {
      if (b.kind !== 'shop') continue;
      let near = 0;
      for (const h of houses) if ((h.x - b.x) ** 2 + (h.z - b.z) ** 2 <= 64) near += h.pop;
      const noisy = this.cover.noise[b.x * SIZE + b.z] || this.cover.smog[b.x * SIZE + b.z];
      b.cust = clamp(near / (SHOP.cap[b.level] * 0.7), 0, 1) * (noisy ? 0.5 : 1);   // fábrica perto espanta clientes
      const paved = this.adjPaved(b.x, b.z);
      this.icons.set(b, this.statusIcon(b) || (noisy ? 'noise' : b.cust < 0.15 && this.stepN > 20 ? 'cust' : null));
      if (b.working && b.level < 3 && paved && b.cust > 0.85 && Math.random() < 0.06) {
        if (b.level === 1 && this.pop >= 80) this.setLevel(b, 2);
        else if (b.level === 2 && this.pop >= 300) this.setLevel(b, 3);
      }
    }
  }

  evalFactories() {
    for (const b of this.buildings) {
      if (b.kind !== 'factory') continue;
      this.icons.set(b, this.statusIcon(b));
      if (b.working && b.level < 3 && this.adjPaved(b.x, b.z) && Math.random() < 0.05) {
        if (b.level === 1 && this.pop >= 100) this.setLevel(b, 2);
        else if (b.level === 2 && this.pop >= 300) this.setLevel(b, 3);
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
      else key = this.statusIcon(b);
      this.icons.set(b, key);
    }
  }

  computeStats() {
    let pop = 0, hs = 0, jobs = 0, shopCap = 0;
    for (const b of this.buildings) {
      if (b.kind === 'house') { pop += b.pop; hs += b.happy * b.pop; }
      else if (b.kind === 'shop') { if (b.working) { jobs += SHOP.jobs[b.level]; shopCap += SHOP.cap[b.level]; } }
      else if (b.kind === 'factory') { if (b.working) jobs += FACTORY.jobs[b.level]; }
      else if (b.working || b.kind === 'park') jobs += this.def(b)?.jobs || 0;
    }
    this.pop = pop; this.jobs = jobs; this.shopCap = shopCap;
    this.happy = pop ? hs / pop : 75;
    const workers = pop * 0.55;
    this.jobShort = jobs < workers * 0.85;
    const jd = clamp((workers + 2 - jobs) / 15, -1, 1);
    let rd = pop < 12 ? 1 : clamp((jobs + 8 - workers) / 20, -1, 1);
    if (this.happy < 45) rd = Math.min(rd, 0.05);
    this.resDemand = rd;
    this.comDemand = this.unlocked.has('com') ? clamp(Math.max((pop + 6 - shopCap * 0.9) / 25, jd * 0.6), -1, 1) : 0;
    this.indDemand = this.unlocked.has('ind') ? jd : 0;
    const cnt = {};
    for (const b of this.buildings) if (b.kind === 'house') for (const k of b.needs) cnt[k] = (cnt[k] || 0) + 1;
    this.requests = NEED_ORDER.filter(k => cnt[k]).map(k => ({ key: k, n: cnt[k] })).sort((a, b) => b.n - a.n);
    this.rank = [...RANKS].reverse().find(q => pop >= q[0])[1];
  }

  grow() {
    const cands = [];
    for (let x = 0; x < SIZE; x++) for (let z = 0; z < SIZE; z++) {
      const t = this.w.tiles[x][z];
      if (t.zone && !t.b && !t.pole) cands.push(t);
    }
    if (!cands.length) return;
    for (let a = 0; a < 3; a++) {
      const t = cands[Math.floor(Math.random() * cands.length)];
      if (t.b) continue;
      const demand = { res: this.resDemand, com: this.comDemand, ind: this.indDemand }[t.zone];
      if (demand < 0.05 || Math.random() > 0.2 + 0.6 * demand || !this.adjRoad(t.x, t.z)) continue;
      const tbl = { res: [HOUSE.use, HOUSE.water], com: [SHOP.use, SHOP.water], ind: [FACTORY.use, FACTORY.water] }[t.zone];
      let be = -1, bw = -1;
      for (const k of this.attach(t.x, t.z, 'pole')) if (be < 0 || this.remE[k] > this.remE[be]) be = k;
      for (const k of this.attach(t.x, t.z, 'pipe')) if (bw < 0 || this.remW[k] > this.remW[bw]) bw = k;
      if (be < 0 || bw < 0 || this.remE[be] < tbl[0][1] || this.remW[bw] < tbl[1][1]) continue;
      this.remE[be] -= tbl[0][1]; this.remW[bw] -= tbl[1][1];
      this.addBuilding(KIND_OF[t.zone], t.x, t.z, 1, true);
    }
  }

  computeFinance() {
    let inc = 0, exp = 0;
    const k = this.tax / 9;
    for (const b of this.buildings) {
      if (b.kind === 'house') inc += b.pop * 3.8 * k * clamp(b.happy / 70, 0.3, 1.1);
      else if (b.kind === 'shop') { if (b.working) inc += SHOP.income[b.level] * k * b.cust; }
      else if (b.kind === 'factory') { if (b.working) inc += FACTORY.income[b.level] * k; }
      else exp += this.def(b).upkeep || 0;
    }
    for (const col of this.w.tiles) for (const t of col) {
      if (t.road) exp += t.road === 'paved' ? TOOL.paved.upkeep : TOOL.dirt.upkeep;
      if (t.pole) exp += TOOL.pole.upkeep;
      if (t.pipe) exp += TOOL.pipe.upkeep;
    }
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
    // alertas de rede: nada novo nasce sem energia/água sobrando
    if (this.powerMade && this.powerUsed >= this.powerMade) this.say(`⚡ Rede elétrica no limite (${this.powerUsed}/${this.powerMade} MW): nada novo nasce. Construa outra usina!`, 'bad');
    else if (this.waterMade && this.waterUsed >= this.waterMade) this.say(`💧 Água no limite (${this.waterUsed}/${this.waterMade}): nada novo nasce. Construa outro poço!`, 'bad');
    const n = Math.min(3, this.requests.length);
    if (n) {
      const top = this.requests[this.voiceIdx++ % n];
      const q = NEEDS[top.key].quotes, line = q[Math.floor(Math.random() * q.length)];
      this.say(`${NEEDS[top.key].icon} “${line}” — ${top.n} ${top.n > 1 ? 'casas reclamam' : 'casa reclama'}.`, 'warn');
    } else if (this.pop >= 20 && this.stepN % 64 === 0) {
      this.say('😊 Os moradores estão satisfeitos... por enquanto. Eles sempre querem mais!', 'good');
    }
  }

  // variação da satisfação nos últimos ~30 s
  trend() {
    const h = this.satHist; if (h.length < 3) return 0;
    return this.happy - h[Math.max(0, h.length - 7)];
  }

  checkUnlocks() {
    for (const t of TOOLS) {
      if (!this.unlocked.has(t.id) && this.pop >= t.unlock) {
        this.unlocked.add(t.id);
        this.say(`🔓 Desbloqueado: ${t.icon} ${t.name} (${t.unlock} habitantes).`, 'good');
      }
    }
  }


  // ---------- mapa de cobertura (onde a fiação/água chega) ----------
  // 0 = nada · 1 = chega e há produção · 2 = rede sem fonte · 3 = prédio sem serviço
  coverage(layer) {
    const out = new Uint8Array(SIZE * SIZE), c = layer === 'pole' ? this.ec : this.wc, prod = layer === 'pole' ? this.prodE : this.prodW;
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
      const needs = layer === 'pole' ? (this.useOf(b) > 0 || d?.power) : (this.waterOf(b) > 0 || d?.wsupply);
      if (!needs) continue;
      const ok = layer === 'pole' ? b.powered : (d?.wsupply ? b.powered : b.watered);
      out[b.x * SIZE + b.z] = ok ? 1 : 3;
    }
    return out;
  }

  // ---------- por que a zona não cresce? ----------
  diagnose(t) {
    const L = [], ok = (v, y, n) => L.push(v ? '✅ ' + y : '❌ ' + n);
    const z = t.zone, tbl = { res: [HOUSE.use, HOUSE.water], com: [SHOP.use, SHOP.water], ind: [FACTORY.use, FACTORY.water] }[z];
    const needE = tbl[0][1], needW = tbl[1][1];
    ok(!t.pole, 'Terreno livre', 'Há um poste neste tile e ele bloqueia a construção. Remova o poste.');
    ok(this.adjRoad(t.x, t.z), 'Estrada ao lado', 'Sem estrada ao lado. A zona precisa encostar numa estrada.');
    const ea = this.attach(t.x, t.z, 'pole');
    if (!ea.length) ok(false, '', 'Sem fiação: precisa de um poste colado (nos 8 tiles em volta).');
    else if (!ea.some(k => this.prodE[k] > 0)) ok(false, '', 'A fiação daqui não está ligada a nenhuma usina. Veja onde ela se perde (botão ⚡).');
    else if (!ea.some(k => this.remE[k] >= needE)) ok(false, '', `Rede elétrica sem sobra: precisa de ${needE} MW livres. Construa outra usina.`);
    else ok(true, 'Energia disponível', '');
    const wa = this.attach(t.x, t.z, 'pipe');
    if (!wa.length) ok(false, '', 'Sem água: precisa de um cano colado (nos 8 tiles em volta). Canos só conectam em linha reta, não na diagonal.');
    else if (!wa.some(k => this.prodW[k] > 0)) ok(false, '', 'O cano daqui não está ligado a nenhum poço com energia. Veja onde se perde (botão 💧).');
    else if (!wa.some(k => this.remW[k] >= needW)) ok(false, '', `Rede de água sem sobra: precisa de ${needW} de água livre. Construa outro poço.`);
    else ok(true, 'Água disponível', '');
    const dem = { res: this.resDemand, com: this.comDemand, ind: this.indDemand }[z];
    const why = { res: this.happy < 45 ? 'os moradores estão muito infelizes' : 'faltam empregos (construa lojas e fábricas)',
      com: 'as lojas atuais já atendem os moradores (a população precisa crescer)', ind: 'já há empregos suficientes para a população' }[z];
    ok(dem >= 0.05, 'Há demanda', `Sem demanda agora: ${why}.`);
    if (!L.some(l => l.startsWith('❌'))) L.push('⏳ Tudo certo: deve crescer em instantes.');
    return L;
  }

  // ---------- texto de ajuda / info ----------
  hint() {
    const bs = this.buildings, has = k => bs.some(b => b.kind === k);
    let roads = 0, zr = 0, zc = 0, poles = 0, pipes = 0;
    for (const col of this.w.tiles) for (const t of col) {
      if (t.road) roads++; if (t.zone === 'res') zr++; if (t.zone === 'com') zc++; if (t.pole) poles++; if (t.pipe) pipes++;
    }
    if (!roads) return '1) Escolha 🟫 Estrada de terra e arraste para desenhar uma rua. Estrada é cara no começo!';
    if (!has('coal')) return '2) Construa uma 🏭 Usina a carvão longe de onde ficarão as casas (ela solta fumaça).';
    if (!has('well')) return '3) Construa um ⛲ Poço artesiano. A bomba precisa de energia.';
    if (!poles) return '4) Passe 🔌 Fiação da usina até o poço e até onde ficarão as casas.';
    if (!pipes) return '5) Passe 🚰 Canos do poço até onde ficarão as casas.';
    if (!zr) return '6) Pinte 🏠 Zona residencial ao lado da estrada, com fiação e canos colados.';
    if (this.pop >= 10 && this.powerMade && this.powerUsed >= this.powerMade) return `⚠️ Energia no limite (${this.powerUsed}/${this.powerMade} MW): nenhuma zona nova cresce. Construa outra usina!`;
    if (this.pop >= 10 && this.waterMade && this.waterUsed >= this.waterMade) return `⚠️ Água no limite (${this.waterUsed}/${this.waterMade}): nenhuma zona nova cresce. Construa outro poço!`;
    if (this.pop < 15) return 'Aguarde os primeiros moradores. Prédio sem fiação ou sem cano não funciona!';
    if (!zc && this.unlocked.has('com')) return '7) Pinte uma 🏪 Zona comercial: os moradores precisam de lojas e empregos.';
    const next = TOOLS.filter(t => t.unlock > this.pop).sort((a, b) => a.unlock - b.unlock)[0];
    return next ? `Próximo desbloqueio: ${next.icon} ${next.name} com ${next.unlock} habitantes.` : 'Tudo desbloqueado! Mantenha o povo exigente feliz. 😉';
  }

  describe(x, z) {
    const t = this.w.tiles[x]?.[z]; if (!t) return null;
    const b = t.b, ps = (t.pole ? '<br>🔌 Poste' : '') + (t.pipe ? '<br>🚰 Cano' : '');
    if (b) {
      const L = [`<b>${KIND_NAME[b.kind]}${b.level > 1 ? ' · nível ' + b.level : ''}</b>`];
      const d = this.def(b);
      if (b.kind === 'house') {
        L.push(`Moradores: ${b.pop}/${HOUSE.cap[b.level]}`, `Felicidade: ${Math.round(b.happy)}%`);
        if (b.needs.length) L.push(...b.needs.map(k => `${NEEDS[k].icon} ${NEEDS[k].text}`)); else L.push('✅ Sem reclamações');
      } else {
        if (b.kind === 'shop') L.push(`Clientes: ${Math.round(b.cust * 100)}%`, `Empregos: ${SHOP.jobs[b.level]}`);
        if (b.kind === 'factory') L.push(`Empregos: ${FACTORY.jobs[b.level]}`, '🔊 Barulho e cheiro num raio de 6');
        if (d?.power) L.push(`Produz ${d.power} MW`, b.powered ? '✅ Ligada à fiação' : '🔌 Sem fiação');
        if (d?.wsupply) L.push(`Produz ${d.wsupply} de água`, b.powered ? '✅ Bomba ligada' : '🔌 Bomba sem energia');
        if (!d?.power && !d?.wsupply && this.useOf(b)) L.push(b.powered ? `⚡ Usa ${this.useOf(b)} MW` : '🔌 Sem energia');
        if (this.waterOf(b) && !d?.wsupply) L.push(b.watered ? `💧 Usa ${this.waterOf(b)} de água` : '🚱 Sem água');
        if (b.kind !== 'park' && !d?.noRoad && !this.adjRoad(b.x, b.z)) L.push('🚧 Sem estrada');
      }
      return L.join('<br>');
    }
    if (t.road) return `<b>${t.road === 'paved' ? 'Asfalto' : 'Estrada de terra'}</b>${ps}`;
    if (t.zone) return `<b>Zona ${{ res: 'residencial', com: 'comercial', ind: 'industrial' }[t.zone]}</b><br>${this.diagnose(t).join('<br>')}${ps}`;
    return ps ? ps.slice(4) : null;
  }
}
