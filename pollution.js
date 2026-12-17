// Poluição da água: manchas marrom-esverdeadas sobre a água, que a correnteza arrasta.
const B = BABYLON;

export function createPollution(scene, city) {
  const LV = [[0.05, 0.28], [0.15, 0.46], [0.3, 0.66]];   // limiar, opacidade
  const srcs = LV.map(([, a], i) => {
    const m = B.MeshBuilder.CreateGround('pollu' + i, { width: 1, height: 1 }, scene);
    const mt = new B.StandardMaterial('pollum' + i, scene);
    mt.diffuseColor = B.Color3.Black(); mt.specularColor = B.Color3.Black(); mt.emissiveColor = new B.Color3(0.36, 0.3, 0.08);
    mt.disableLighting = true; mt.alpha = a; mt.zOffset = -3; m.material = mt; m.isVisible = false; m.isPickable = false; return m;
  });
  let inst = [], acc = 99;
  return {
    update(dt, size) {
      acc += dt; if (acc < 0.5) return; acc = 0;
      inst.forEach(i => i.dispose()); inst = [];
      for (const k of city.pollList) {
        const x = Math.floor(k / size), z = k % size, p = city.pollu[k];
        let lv = 0; for (let i = 0; i < LV.length; i++) if (p >= LV[i][0]) lv = i;
        const i = srcs[lv].createInstance('p'); i.position.set(x + 0.5, -0.02, z + 0.5); i.isPickable = false; inst.push(i);
      }
    },
  };
}
