import { SIZE, TOOL, CHUNK } from './config.js';
import { sel, pin, say, showInfo, showPin } from './ui.js';

const B = BABYLON;

export function setupInput(scene, canvas, city, cam) {
  const ghostMat = new B.StandardMaterial('gh', scene);
  ghostMat.diffuseColor = B.Color3.Green(); ghostMat.emissiveColor = new B.Color3(0.1, 0.4, 0.1); ghostMat.alpha = 0.45;
  const ghost = B.MeshBuilder.CreateBox('ghost', { width: 0.98, depth: 0.98, height: 0.06 }, scene);
  ghost.material = ghostMat; ghost.isPickable = false; ghost.isVisible = false;
  const ringMat = new B.StandardMaterial('ring', scene);
  ringMat.diffuseColor = new B.Color3(1, 1, 1); ringMat.emissiveColor = new B.Color3(0.9, 0.9, 0.9); ringMat.alpha = 0.16; ringMat.backFaceCulling = false;
  const ring = B.MeshBuilder.CreateDisc('ringd', { radius: 1, tessellation: 48 }, scene);
  ring.rotation.x = Math.PI / 2; ring.material = ringMat; ring.isPickable = false; ring.isVisible = false;

  let hover = null, down = false, last = null, rdown = null, mdown = null;
  const tileAt = (px, py) => {
    const p = scene.pick(px, py, m => m.name === 'pick');
    if (!p.hit) return null;
    const x = Math.floor(p.pickedPoint.x), z = Math.floor(p.pickedPoint.z);
    return x >= 0 && z >= 0 && x < SIZE && z < SIZE ? [x, z] : null;
  };
  // com fiação/cano selecionados, o clique direito demole só aquela camada
  const quickLayer = () => ({ pole: 'pole', erase_pole: 'pole', pipe: 'pipe', erase_pipe: 'pipe' })[sel.tool];
  let lastMsg = '', lastAt = 0;
  const feedback = r => {
    if (r.ok || r.silent || !r.reason) return;
    const now = performance.now();
    if (r.reason === lastMsg && now - lastAt < 2500) return;
    lastMsg = r.reason; lastAt = now; say('⚠️ ' + r.reason, 'warn');
  };
  const act = t => {
    if (!sel.tool || !t) return;
    if (last && last[0] === t[0] && last[1] === t[1]) return;
    last = t; feedback(city.place(sel.tool, t[0], t[1]));
  };

  // ----- toque (celular/tablet): 1 dedo constrói ou inspeciona/arrasta o mapa · 2 dedos: pinça = zoom, giro = girar, arrastar = mover -----
  const touches = new Map();
  let pend = null, g = null, tapMoved = 0;
  const gdata = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, ang: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
  const touchDown = e => {
    canvas.setPointerCapture?.(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.offsetX, oy: e.offsetY });
    if (touches.size === 1) {
      tapMoved = 0; hover = null;
      if (sel.tool) pend = setTimeout(() => { pend = null; if (touches.size === 1) { const t = touches.values().next().value; hover = tileAt(t.ox, t.oy); down = true; last = null; act(hover); } }, 90);
    } else {      // segundo dedo: cancela qualquer construção e começa o gesto
      clearTimeout(pend); pend = null; down = false; last = null; hover = null; g = gdata();
    }
  };
  const touchMove = e => {
    const t = touches.get(e.pointerId); if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY; t.ox = e.offsetX; t.oy = e.offsetY;
    if (touches.size >= 2) {
      const n = gdata();
      if (g) { cam.zoom(g.d / n.d); let da = n.ang - g.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; cam.rotate(-da); cam.panDrag(n.mx - g.mx, n.my - g.my); }
      g = n; return;
    }
    tapMoved += Math.abs(dx) + Math.abs(dy);
    if (sel.tool) { if (down) { hover = tileAt(t.ox, t.oy); act(hover); } else if (pend && tapMoved > 14) { clearTimeout(pend); pend = null; cam.panDrag(dx, dy); } else if (!pend) cam.panDrag(dx, dy); }
    else if (tapMoved > 10) cam.panDrag(dx, dy);
  };
  const touchUp = e => {
    if (!touches.has(e.pointerId)) return;
    const t = touches.get(e.pointerId), single = touches.size === 1;
    touches.delete(e.pointerId);
    if (single && e.type === 'pointerup') {
      if (pend) { clearTimeout(pend); pend = null; if (tapMoved < 14) act(tileAt(t.ox, t.oy)); }
      else if (!sel.tool && tapMoved <= 10) { const tl = tileAt(t.ox, t.oy); pin.tile = tl && pin.tile && pin.tile[0] === tl[0] && pin.tile[1] === tl[1] ? null : tl; }
    }
    if (!touches.size) { clearTimeout(pend); pend = null; down = false; last = null; g = null; hover = null; } else g = touches.size >= 2 ? gdata() : null;
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.focus();
    if (e.pointerType === 'touch') { e.preventDefault(); return touchDown(e); }
    if (e.button === 0) {
      if (!sel.tool) { const t = tileAt(e.offsetX, e.offsetY); pin.tile = t && pin.tile && pin.tile[0] === t[0] && pin.tile[1] === t[1] ? null : t; return; }
      down = true; last = null; act(tileAt(e.offsetX, e.offsetY));
    }
    else if (e.button === 2) rdown = { x: e.clientX, y: e.clientY, moved: 0, ox: e.offsetX, oy: e.offsetY };
    else if (e.button === 1) { mdown = true; e.preventDefault(); }
  });
  window.addEventListener('pointerup', e => {
    if (e.pointerType === 'touch') return touchUp(e);
    if (e.button === 0) { down = false; last = null; }
    else if (e.button === 2 && rdown) {
      if (rdown.moved < 6) { const t = tileAt(rdown.ox, rdown.oy); if (t) feedback(city.erase(t[0], t[1], quickLayer())); }
      rdown = null;
    } else if (e.button === 1) mdown = false;
  });
  window.addEventListener('pointercancel', e => { if (e.pointerType === 'touch') touchUp(e); });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return touchMove(e);
    if (rdown) { const dx = e.clientX - rdown.x, dy = e.clientY - rdown.y; rdown.x = e.clientX; rdown.y = e.clientY; rdown.moved += Math.abs(dx) + Math.abs(dy); cam.drag(dx, dy); return; }
    if (mdown) { cam.panDrag(e.movementX, e.movementY); return; }
    hover = tileAt(e.offsetX, e.offsetY);
    if (down) act(hover);
  });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // pré-visualização atualizada todo quadro
  scene.onBeforeRenderObservable.add(() => {
    const d = sel.tool && TOOL[sel.tool];
    if (!d || d.type !== 'buy') ghost.scaling.set(1, 1, 1);
    if (pin.tile && !sel.tool) {
      showPin(city.describe(pin.tile[0], pin.tile[1]) || '<i>Terreno vazio</i>');
      ghost.isVisible = true; ghost.position.set(pin.tile[0] + 0.5, 0.06, pin.tile[1] + 0.5); ghostMat.diffuseColor = new B.Color3(0.3, 0.6, 1);
    } else { showPin(null); if (!sel.tool) ghost.isVisible = false; }
    if (!hover) { if (!(pin.tile && !sel.tool)) ghost.isVisible = false; ring.isVisible = false; showInfo(null); return; }
    const [x, z] = hover;
    showInfo(city.describe(x, z));
    if (!d) { ring.isVisible = false; return; }
    const r = city.canPlace(sel.tool, x, z), big = d.type === 'buy';
    ghost.isVisible = true; ghost.scaling.set(big ? CHUNK : 1, 1, big ? CHUNK : 1);
    if (big) ghost.position.set(Math.floor(x / CHUNK) * CHUNK + CHUNK / 2, 0.14, Math.floor(z / CHUNK) * CHUNK + CHUNK / 2);
    else ghost.position.set(x + 0.5, 0.06, z + 0.5);
    ghostMat.diffuseColor = r.ok || r.silent ? new B.Color3(0.3, 0.9, 0.3) : new B.Color3(0.95, 0.25, 0.2);
    if (d.radius && !big) {
      ring.isVisible = true; ring.position.set(x + 0.5, 0.07, z + 0.5); ring.scaling.set(d.radius, d.radius, 1);
      ringMat.diffuseColor = ringMat.emissiveColor = (d.kind === 'coal' || d.zone === 'ind') ? new B.Color3(0.8, 0.3, 0.2) : new B.Color3(0.4, 0.9, 0.5);
    } else ring.isVisible = false;
  });
}
