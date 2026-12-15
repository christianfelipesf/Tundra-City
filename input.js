import { SIZE } from './config.js';
import { sel, setTool, rotate } from './ui.js';

export function setupInput(scene, canvas, factory, player) {
  const ghostMat = new BABYLON.StandardMaterial('gh', scene);
  ghostMat.diffuseColor = BABYLON.Color3.Green(); ghostMat.alpha = 0.4;
  const ghost = BABYLON.MeshBuilder.CreateBox('ghost', { width: 0.95, depth: 0.95, height: 0.05 }, scene);
  ghost.material = ghostMat; ghost.isPickable = false; ghost.position.y = 0.6;

  const tileAt = () => {
    const p = scene.pick(scene.pointerX, scene.pointerY, m => m.name === 'pick');
    if (!p.hit) return null;
    const x = Math.floor(p.pickedPoint.x), z = Math.floor(p.pickedPoint.z);
    return x >= 0 && z >= 0 && x < SIZE && z < SIZE ? [x, z] : null;
  };

  const RANGE = 7;
  const inRange = t => Math.hypot(t[0] + 0.5 - player.pos.x, t[1] + 0.5 - player.pos.z) <= RANGE;
  let btn = -1;
  const act = () => {
    const t = tileAt(); if (!t || !inRange(t)) return;
    if (btn === 2 || sel.tool === 'erase') factory.remove(t[0], t[1]);
    else factory.add(sel.tool, t[0], t[1], sel.dir);
  };

  scene.onPointerObservable.add(e => {
    if (e.type === BABYLON.PointerEventTypes.POINTERDOWN) { btn = e.event.button; act(); }
    else if (e.type === BABYLON.PointerEventTypes.POINTERUP) btn = -1;
    else if (e.type === BABYLON.PointerEventTypes.POINTERMOVE) {
      const t = tileAt();
      ghost.isVisible = !!t;
      if (t) { ghostMat.diffuseColor = inRange(t) ? BABYLON.Color3.Green() : BABYLON.Color3.Red(); ghost.position.x = t[0] + 0.5; ghost.position.z = t[1] + 0.5; if (btn >= 0) act(); }
    }
  });

  canvas.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (k === '1') setTool('drill');
    else if (k === '2') setTool('conveyor');
    else if (k === '3') setTool('erase');
    else if (k === 'r') rotate();
  });
}
