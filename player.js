import { SIZE } from './config.js';

const SPEED = 6, ALT = 1.4;
const keys = {};
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

export function createPlayer(scene) {
  const m = (r, g, b, e) => {
    const x = new BABYLON.StandardMaterial('pm', scene);
    x.diffuseColor = new BABYLON.Color3(r, g, b); x.specularColor = BABYLON.Color3.Black();
    if (e) x.emissiveColor = new BABYLON.Color3(...e);
    return x;
  };
  const root = new BABYLON.TransformNode('ship', scene);   // posição + rumo
  const tilt = new BABYLON.TransformNode('tilt', scene);   // inclinação ao curvar
  tilt.parent = root;
  const part = (mesh, mat, x = 0, y = 0, z = 0) => {
    mesh.parent = tilt; mesh.material = mat; mesh.position.set(x, y, z); mesh.isPickable = false; return mesh;
  };
  const B = BABYLON.MeshBuilder;
  const hull = part(B.CreateCylinder('hull', { diameterTop: 0, diameterBottom: 0.5, height: 1.1, tessellation: 8 }, scene), m(0.8, 0.85, 0.9));
  hull.rotation.x = Math.PI / 2;                             // ponta para +z
  part(B.CreateBox('wing', { width: 1.1, height: 0.05, depth: 0.35 }, scene), m(0.3, 0.45, 0.8), 0, 0, -0.2);
  part(B.CreateSphere('cockpit', { diameter: 0.28 }, scene), m(0.2, 0.7, 1, [0.1, 0.35, 0.5]), 0, 0.15, 0.1);
  part(B.CreateSphere('engine', { diameter: 0.22 }, scene), m(1, 0.5, 0.1, [1, 0.5, 0.1]), 0, 0, -0.55);
  const shadow = B.CreateDisc('shadow', { radius: 0.45 }, scene);
  const sm = m(0, 0, 0); sm.alpha = 0.3; sm.backFaceCulling = false;
  shadow.material = sm; shadow.rotation.x = Math.PI / 2; shadow.isPickable = false;

  root.position.set(9, ALT, 8);
  let vx = 0, vz = 0, t = 0;

  return {
    pos: root.position,
    update(dt) {
      t += dt;
      const dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
      const dz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
      const l = Math.hypot(dx, dz) || 1;
      const k = Math.min(1, dt * 5);                         // inércia suave
      vx += (dx / l * SPEED - vx) * k; vz += (dz / l * SPEED - vz) * k;
      const p = root.position, lim = SIZE + 6;
      p.x = Math.min(lim, Math.max(-6, p.x + vx * dt));
      p.z = Math.min(lim, Math.max(-6, p.z + vz * dt));
      p.y = ALT + Math.sin(t * 2.5) * 0.08;                  // flutuação

      const sp = Math.hypot(vx, vz);
      let turn = 0;
      if (sp > 0.4) {
        const target = Math.atan2(vx, vz);
        turn = ((target - root.rotation.y + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        root.rotation.y += turn * Math.min(1, dt * 8);
      }
      const kb = Math.min(1, dt * 6);
      tilt.rotation.z += (-turn * 0.5 - tilt.rotation.z) * kb;       // inclina na curva
      tilt.rotation.x += (sp / SPEED * 0.25 - tilt.rotation.x) * kb; // inclina para frente
      shadow.position.set(p.x, 0.03, p.z);
    }
  };
}
