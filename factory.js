import { DIRS, COST, TICK, DRILL_TIME } from './config.js';

const V = BABYLON.Vector3;
const ctr = (x, z) => new V(x + 0.5, 0.3, z + 0.5);

export class Factory {
  constructor(scene, world) {
    this.scene = scene; this.t = world.tiles;
    this.iron = 20; this.delivered = 0; this.list = []; this.dying = []; this.acc = 0;
    const m = (r, g, b, e) => {
      const x = new BABYLON.StandardMaterial('m', scene);
      x.diffuseColor = new BABYLON.Color3(r, g, b);
      x.specularColor = BABYLON.Color3.Black();
      if (e) x.emissiveColor = new BABYLON.Color3(...e);
      return x;
    };
    this.mDrill = m(0.9, 0.5, 0.1); this.mBelt = m(0.25, 0.25, 0.3); this.mArrow = m(0.9, 0.8, 0.2);
    this.itemSrc = BABYLON.MeshBuilder.CreateSphere('item', { diameter: 0.3 }, scene);
    this.itemSrc.material = m(0.7, 0.8, 1, [0.4, 0.5, 0.7]);
    this.itemSrc.isVisible = false; this.itemSrc.isPickable = false;
    this.add('drill', 3, 7, 0, true); // broca inicial grátis
  }

  add(type, x, z, dir, free = false) {
    const tile = this.t[x]?.[z];
    if (!tile || tile.b) return false;
    if (type === 'drill' && !tile.ore) return false;
    if (!free && this.iron < COST[type]) return false;
    let mesh, rotor = null;
    if (type === 'drill') {
      mesh = BABYLON.MeshBuilder.CreateBox('d', { width: 0.8, depth: 0.8, height: 0.5 }, this.scene);
      mesh.material = this.mDrill; mesh.position.set(x + 0.5, 0.25, z + 0.5);
      rotor = BABYLON.MeshBuilder.CreateBox('r', { width: 0.6, depth: 0.12, height: 0.1 }, this.scene);
      rotor.parent = mesh; rotor.position.y = 0.32; rotor.material = this.mArrow; rotor.isPickable = false;
    } else {
      mesh = BABYLON.MeshBuilder.CreateBox('c', { width: 0.9, depth: 0.9, height: 0.1 }, this.scene);
      mesh.material = this.mBelt; mesh.position.set(x + 0.5, 0.05, z + 0.5);
      mesh.rotation.y = -dir * Math.PI / 2;
      const a = BABYLON.MeshBuilder.CreateCylinder('a', { diameterTop: 0, diameterBottom: 0.4, height: 0.3, tessellation: 3 }, this.scene);
      a.material = this.mArrow; a.parent = mesh; a.position.y = 0.1; a.rotation.z = -Math.PI / 2; a.isPickable = false;
    }
    mesh.isPickable = false;
    if (!free) this.iron -= COST[type];
    const b = { type, x, z, dir, mesh, rotor, item: null, timer: 0, moved: false };
    tile.b = b; this.list.push(b);
    return true;
  }

  remove(x, z) {
    const b = this.t[x]?.[z]?.b;
    if (!b || b.type === 'core') return;
    this.iron += COST[b.type];
    b.item?.m.dispose(); b.mesh.dispose();
    this.t[x][z].b = null;
    this.list.splice(this.list.indexOf(b), 1);
  }

  spawnItem(n, src) {
    const m = this.itemSrc.createInstance('i');
    n.item = { m, from: ctr(src.x, src.z), to: ctr(n.x, n.z) };
    m.position.copyFrom(n.item.from); n.moved = true;
  }

  update(dt) {
    this.acc += dt;
    while (this.acc >= TICK) { this.acc -= TICK; this.step(); }
    const a = this.acc / TICK; // itens deslizam de forma contínua entre tiles
    const lerp = i => V.LerpToRef(i.from, i.to, a, i.m.position);
    for (const b of this.list) {
      if (b.item) lerp(b.item);
      if (b.rotor) b.rotor.rotation.y += dt * 4;
    }
    this.dying.forEach(lerp);
  }

  step() {
    this.dying.forEach(i => i.m.dispose()); this.dying.length = 0;
    for (const b of this.list) { b.moved = false; if (b.item) b.item.from.copyFrom(b.item.to); }
    for (const b of this.list) {
      if (b.type === 'conveyor' && b.item && !b.moved) {
        const nx = b.x + DIRS[b.dir][0], nz = b.z + DIRS[b.dir][1], n = this.t[nx]?.[nz]?.b;
        if (!n) continue;
        if (n.type === 'core') {
          b.item.to = ctr(nx, nz); this.dying.push(b.item); b.item = null;
          this.iron++; this.delivered++;
        } else if (n.type === 'conveyor' && !n.item && n.dir !== (b.dir + 2) % 4) {
          n.item = b.item; b.item = null; n.moved = true; n.item.to = ctr(n.x, n.z);
        }
      } else if (b.type === 'drill') {
        b.timer = Math.min(b.timer + TICK, DRILL_TIME);
        if (b.timer < DRILL_TIME) continue;
        for (let i = 0; i < 4; i++) {
          const n = this.t[b.x + DIRS[i][0]]?.[b.z + DIRS[i][1]]?.b;
          if (!n) continue;
          if (n.type === 'core') { this.iron++; this.delivered++; b.timer = 0; break; }
          if (n.type === 'conveyor' && !n.item && n.dir !== (i + 2) % 4) { this.spawnItem(n, b); b.timer = 0; break; }
        }
      }
    }
  }
}
