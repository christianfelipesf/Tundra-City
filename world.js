import { SIZE } from './config.js';

const mat = (scene, n, r, g, b) => {
  const m = new BABYLON.StandardMaterial(n, scene);
  m.diffuseColor = new BABYLON.Color3(r, g, b);
  m.specularColor = BABYLON.Color3.Black();
  return m;
};

const isOre = (x, z) =>
  x >= 2 && x <= 4 && z >= 6 && z <= 9 && !(x === 2 && z === 9) && !(x === 4 && z === 6);

export function createWorld(scene) {
  const src = (n, m) => {
    const b = BABYLON.MeshBuilder.CreateBox(n, { width: 0.96, depth: 0.96, height: 0.1 }, scene);
    b.material = m; b.isVisible = false; return b;
  };
  const grass = src('g', mat(scene, 'g', 0.86, 0.7, 0.43));
  const grass2 = src('g2', mat(scene, 'g2', 0.82, 0.66, 0.4));
  const ore = src('o', mat(scene, 'o', 0.3, 0.32, 0.4));

  const tiles = [];
  for (let x = 0; x < SIZE; x++) {
    tiles[x] = [];
    for (let z = 0; z < SIZE; z++) {
      const o = isOre(x, z);
      const inst = (o ? ore : (x + z) % 2 ? grass : grass2).createInstance(`t${x}_${z}`);
      inst.position.set(x + 0.5, -0.05, z + 0.5);
      tiles[x][z] = { ore: o, b: null };
    }
  }

  // núcleo 2x2
  const core = { type: 'core' };
  const cm = BABYLON.MeshBuilder.CreateBox('core', { width: 1.9, depth: 1.9, height: 0.5 }, scene);
  cm.material = mat(scene, 'core', 0.1, 0.5, 0.8);
  cm.position.set(13, 0.25, 8);
  for (const x of [12, 13]) for (const z of [7, 8]) tiles[x][z].b = core;

  // plano invisível para picking do mouse
  const pick = BABYLON.MeshBuilder.CreateGround('pick', { width: SIZE, height: SIZE }, scene);
  pick.position.set(SIZE / 2, 0.02, SIZE / 2);
  pick.visibility = 0;

  return { tiles };
}
