import { Tr } from './i18n.js';
import { SIZE, TOOL, CHUNK } from './config.js';
import { sfx } from './audio.js';
import { sel, pin, say, showInfo, showPin, showCtx, hideCtx } from './ui.js';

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
  // ruas, fiação e canos: arrastar desenha um trajeto com UMA dobra automática (primeiro no eixo mais longo); Shift inverte a ordem.
  // O trajeto aparece em pré-visualização e só é construído ao soltar.
  let drag = null, flip = false;
  window.addEventListener('keydown', e => { if (e.key === 'Shift') flip = true; });
  window.addEventListener('keyup', e => { if (e.key === 'Shift') flip = false; });
  const lineTool = () => ['road', 'line'].includes(TOOL[sel.tool]?.type);
  const route = (a, b) => {
    const out = [], [ax, az] = a, [bx, bz] = b, xFirst = (Math.abs(bx - ax) >= Math.abs(bz - az)) !== flip;
    const leg = (x0, z0, x1, z1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)); for (let i = 0; i <= n; i++) out.push([x0 + Math.sign(x1 - x0) * Math.min(i, Math.abs(x1 - x0)), z0 + Math.sign(z1 - z0) * Math.min(i, Math.abs(z1 - z0))]); };
    if (xFirst) { leg(ax, az, bx, az); leg(bx, az, bx, bz); } else { leg(ax, az, ax, bz); leg(ax, bz, bx, bz); }
    return out.filter((p, i) => i === 0 || p[0] !== out[i - 1][0] || p[1] !== out[i - 1][1]);
  };
  const thin = path => {        // torres de transmissão: uma a cada `step` casas, mais as pontas e as dobras
    const st = TOOL[sel.tool]?.step; if (!st) return path;
    return path.filter((p, i) => { const a = path[i - 1], b = path[i + 1]; return i % st === 0 || i === path.length - 1 || (a && b && (p[0] - a[0] !== b[0] - p[0] || p[1] - a[1] !== b[1] - p[1])); });
  };
  const pathMeshes = [];
  const showPath = path => {
    while (pathMeshes.length < path.length) { const m = B.MeshBuilder.CreateBox('pp', { width: 0.9, depth: 0.9, height: 0.05 }, scene); m.isPickable = false; m.material = ghostMat.clone('ppm'); pathMeshes.push(m); }
    pathMeshes.forEach((m, i) => {
      const p = path[i]; m.setEnabled(!!p); if (!p) return;
      const r = city.canPlace(sel.tool, p[0], p[1]);
      m.position.set(p[0] + 0.5, 0.07 + city.w.yOf(p[0], p[1]), p[1] + 0.5);
      m.material.diffuseColor = r.ok || r.silent ? new B.Color3(0.3, 0.9, 0.3) : new B.Color3(0.95, 0.25, 0.2);
    });
  };
  const endPath = () => { pathMeshes.forEach(m => m.setEnabled(false)); };
  const commitPath = () => {
    const path = drag?.path || []; drag = null; endPath(); last = null;
    let placed = 0, fail = null;
    for (const p of path) { const r = city.place(sel.tool, p[0], p[1]); if (r.ok && !r.silent) placed++; else if (!r.ok && !r.silent && !fail) fail = r; if (!r.ok && !r.silent && /Falta dinheiro/.test(r.reason || '')) break; }
    if (placed) sfx('place'); if (fail) feedback(fail);
  };
  const tileAt = (px, py) => {
    const p = scene.pick(px, py, m => m.name === 'pick');
    if (!p.hit) return null;
    const x = Math.floor(p.pickedPoint.x), z = Math.floor(p.pickedPoint.z);
    return x >= 0 && z >= 0 && x < SIZE && z < SIZE ? [x, z] : null;
  };
  // com fiação/cano selecionados, o clique direito demole só aquela camada
  const quickLayer = () => ({ pole: 'pole', erase_pole: 'pole', pipe: 'pipe', erase_pipe: 'pipe', sewer: 'sewer', erase_sewer: 'sewer' })[sel.tool];
  let lastMsg = '', lastAt = 0;
  const feedback = r => {
    if (r.ok && !r.silent) { sfx(sel.tool === 'buy' ? 'coin' : String(sel.tool).startsWith('erase') || !sel.tool ? 'erase' : 'place'); return; }
    if (r.ok || r.silent || !r.reason) return;
    sfx('error', 0.5);
    const now = performance.now();
    if (r.reason === lastMsg && now - lastAt < 2500) return;
    lastMsg = r.reason; lastAt = now; say('⚠️ ' + r.reason, 'warn');
  };
  const act = t => {
    if (!sel.tool || !t) return;
    if (last && last[0] === t[0] && last[1] === t[1]) return;
    last = t; feedback(city.place(sel.tool, t[0], t[1]));
  };

  // ----- toque (celular/tablet) -----
  // • 2 dedos sempre navegam: pinça = zoom, girar os dedos = girar a câmera, arrastar = mover o mapa.
  // • Com ferramenta: ruas/zonas/fios/canos/demolir pintam ao arrastar (toque simples põe 1); prédios e compras mostram o
  //   fantasma ACIMA do dedo, você ajusta arrastando e solta para confirmar. No modo ✋ (navegar) 1 dedo só move o mapa.
  // • Sem ferramenta: 1 dedo move o mapa; toque simples inspeciona.
  const touches = new Map();
  let arm = null, g = null, tapMoved = 0;
  const point = () => ['bld', 'buy'].includes(TOOL[sel.tool]?.type);
  const LIFT = 56;     // o fantasma de prédio fica acima do dedo
  const at = t => tileAt(t.ox, t.oy - (point() ? LIFT : 0));
  const gdata = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, ang: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
  const touchDown = e => {
    canvas.setPointerCapture?.(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.offsetX, oy: e.offsetY });
    if (touches.size === 1) {
      tapMoved = 0; hover = null; arm = null;
      if (sel.tool && !sel.nav) { arm = { painting: false, start: null }; arm.start = hover = at(touches.values().next().value); }
    } else {      // segundo dedo: cancela construção e inicia o gesto de câmera
      arm = null; down = false; last = null; hover = null; drag = null; endPath(); g = { ...gdata(), tw: 0, zm: 0, rot: false, zoom: false };
    }
  };
  const touchMove = e => {
    const t = touches.get(e.pointerId); if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY; t.ox = e.offsetX; t.oy = e.offsetY;
    if (touches.size >= 2) {
      const n = gdata();
      if (g) {
        let da = n.ang - g.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        g.tw += da; g.zm += Math.log(g.d / n.d);
        if (!g.rot && Math.abs(g.tw) > 0.12) g.rot = true;          // só gira depois de torcer de verdade
        if (!g.zoom && Math.abs(g.zm) > 0.07) g.zoom = true;        // só dá zoom depois de abrir/fechar de verdade
        if (g.rot) cam.rotate(da);
        if (g.zoom) cam.zoom(g.d / n.d);
        cam.panDrag(n.mx - g.mx, n.my - g.my);
        Object.assign(g, { d: n.d, ang: n.ang, mx: n.mx, my: n.my });
      } else g = { ...n, tw: 0, zm: 0, rot: false, zoom: false };
      return;
    }
    tapMoved += Math.abs(dx) + Math.abs(dy);
    if (arm) {
      hover = at(t);
      if (lineTool()) {
        if (!arm.painting && tapMoved > 10) { arm.painting = true; drag = { a: arm.start, path: [arm.start] }; }
        if (arm.painting && drag && hover) { drag.path = thin(route(drag.a, hover)); showPath(drag.path); }
        return;
      }
      if (!point() && !arm.painting && tapMoved > 10) { arm.painting = true; down = true; last = null; act(arm.start); }
      if (arm.painting) act(hover);
    } else if (tapMoved > 8) cam.panDrag(dx, dy);
  };
  const touchUp = e => {
    if (!touches.has(e.pointerId)) return;
    const t = touches.get(e.pointerId), single = touches.size === 1;
    touches.delete(e.pointerId);
    if (single && e.type === 'pointerup') {
      if (arm && arm.painting && drag) commitPath();
      else if (arm && !arm.painting && (point() || tapMoved <= 10)) { last = null; act(point() ? (hover || arm.start) : arm.start); }
      else if (!arm && !sel.tool && tapMoved <= 8) { const tl = tileAt(t.ox, t.oy); if (tl && city.w.tiles[tl[0]][tl[1]].b) { pin.tile = null; showCtx(t.ox, t.oy, tl[0], tl[1]); return; } pin.tile = tl && pin.tile && pin.tile[0] === tl[0] && pin.tile[1] === tl[1] ? null : tl; }
    }
    if (!touches.size) { arm = null; down = false; last = null; g = null; hover = null; drag = null; endPath(); } else { arm = null; down = false; hover = null; g = touches.size >= 2 ? { ...gdata(), tw: 0, zm: 0, rot: false, zoom: false } : null; }
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.focus();
    if (e.pointerType === 'touch') { e.preventDefault(); return touchDown(e); }
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}   // soltar o botão fora da janela também é percebido
    if (e.button === 0) {
      if (!sel.tool) { const t = tileAt(e.offsetX, e.offsetY); if (t && city.w.tiles[t[0]][t[1]].b) { pin.tile = null; showCtx(e.clientX, e.clientY, t[0], t[1]); return; } pin.tile = t && pin.tile && pin.tile[0] === t[0] && pin.tile[1] === t[1] ? null : t; return; }
      if (lineTool()) { const t0 = tileAt(e.offsetX, e.offsetY); if (t0) { drag = { a: t0, path: [t0] }; showPath(drag.path); } return; }
      down = true; last = null; act(tileAt(e.offsetX, e.offsetY));
    }
    else if (e.button === 2) rdown = { x: e.clientX, y: e.clientY, moved: 0, ox: e.offsetX, oy: e.offsetY };
    else if (e.button === 1) { mdown = true; e.preventDefault(); }
  });
  window.addEventListener('pointerup', e => {
    if (e.pointerType === 'touch') return touchUp(e);
    if (e.button === 0) { if (drag) commitPath(); down = false; last = null; }
    else if (e.button === 2 && rdown) {
      if (rdown.moved < 6) { const t = tileAt(rdown.ox, rdown.oy); if (t) { if (city.w.tiles[t[0]][t[1]].b && !quickLayer()) showCtx(e.clientX, e.clientY, t[0], t[1]); else feedback(city.erase(t[0], t[1], quickLayer())); } }
      rdown = null;
    } else if (e.button === 1) mdown = false;
  });
  window.addEventListener('pointercancel', e => { if (e.pointerType === 'touch') touchUp(e); });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return touchMove(e);
    if (rdown && !(e.buttons & 2)) rdown = null;       // botão solto fora da tela: não deixa a câmera "grudada" no mouse
    if (mdown && !(e.buttons & 4)) mdown = false;
    if (down && !(e.buttons & 1)) { down = false; last = null; if (drag) commitPath(); }
    if (rdown) { const dx = e.clientX - rdown.x, dy = e.clientY - rdown.y; rdown.x = e.clientX; rdown.y = e.clientY; rdown.moved += Math.abs(dx) + Math.abs(dy); cam.drag(dx, dy); return; }
    if (mdown) { cam.panDrag(e.movementX, e.movementY); return; }
    hover = tileAt(e.offsetX, e.offsetY);
    if (drag && hover) { drag.path = thin(route(drag.a, hover)); showPath(drag.path); }
    if (down) act(hover);
  });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  // rolagem pelas bordas (como no Cities: Skylines): encostar o mouse na borda da janela move a câmera. Tecla G liga/desliga.
  let edgeOn = localStorage.getItem('tc_edge') !== '0';
  window.addEventListener('tc-edge', () => { edgeOn = localStorage.getItem('tc_edge') !== '0'; setEdge(0, 0); });
  const EDGE = 12, setEdge = (x, z) => cam.setEdge(x, z);
  const modalOpen = () => ['howto', 'bank', 'laws', 'stats', 'savemenu', 'cmenu', 'win', 'over'].some(id => { const el = document.getElementById(id); return el && getComputedStyle(el).display !== 'none'; });
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (!edgeOn || rdown || mdown || modalOpen() || document.body.classList.contains('menumode')) return setEdge(0, 0);
    const W = innerWidth, H = innerHeight;
    setEdge(e.clientX <= EDGE ? -1 : e.clientX >= W - EDGE ? 1 : 0, e.clientY <= EDGE ? 1 : e.clientY >= H - EDGE ? -1 : 0);
  });
  document.addEventListener('mouseleave', () => setEdge(0, 0));
  window.addEventListener('blur', () => setEdge(0, 0));
  window.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) { edgeOn = !edgeOn; localStorage.setItem('tc_edge', edgeOn ? '1' : '0'); setEdge(0, 0); say(edgeOn ? Tr("🖱️ Rolagem pelas bordas: ligada (G desliga)") : Tr("🖱️ Rolagem pelas bordas: desligada (G liga)"), ''); } });
  window.addEventListener('blur', () => { rdown = null; mdown = false; down = false; last = null; if (drag) { drag = null; endPath(); } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // pré-visualização atualizada todo quadro
  scene.onBeforeRenderObservable.add(() => {
    const d = sel.tool && TOOL[sel.tool];
    if (!d || d.type !== 'buy') ghost.scaling.set(1, 1, 1);
    if (pin.tile && !sel.tool) {
      showPin(city.describe(pin.tile[0], pin.tile[1]) || Tr("<i>Terreno vazio</i>"));
      ghost.isVisible = true; ghost.position.set(pin.tile[0] + 0.5, 0.06, pin.tile[1] + 0.5); ghostMat.diffuseColor = new B.Color3(0.3, 0.6, 1);
    } else { showPin(null); if (!sel.tool) ghost.isVisible = false; }
    if (!hover) { if (!(pin.tile && !sel.tool)) ghost.isVisible = false; ring.isVisible = false; showInfo(null); return; }
    const [x, z] = hover;
    { const hb = city.w.tiles[x]?.[z]?.b; showInfo(hb ? `<b>${city.nameOf(hb)}</b><br><small style="opacity:.7">${Tr("clique para ver detalhes")}</small>` : city.describe(x, z)); }
    if (!d) { ring.isVisible = false; return; }
    const r = city.canPlace(sel.tool, x, z), big = d.type === 'buy';
    ghost.isVisible = true; ghost.scaling.set(big ? CHUNK : 1, 1, big ? CHUNK : 1);
    if (big) ghost.position.set(Math.floor(x / CHUNK) * CHUNK + CHUNK / 2, 0.14, Math.floor(z / CHUNK) * CHUNK + CHUNK / 2);
    else if (d.fp) { const [ox, oz] = city.originOf(d, x, z); ghost.scaling.set(d.fp[0], 1, d.fp[1]); ghost.position.set(ox + d.fp[0] / 2, 0.06, oz + d.fp[1] / 2); }   // prédio grande: mostra a área inteira
    else ghost.position.set(x + 0.5, 0.06, z + 0.5);
    ghostMat.diffuseColor = r.ok || r.silent ? new B.Color3(0.3, 0.9, 0.3) : new B.Color3(0.95, 0.25, 0.2);
    if (d.radius && !big) {
      ring.isVisible = true; ring.position.set(x + 0.5, 0.07, z + 0.5); ring.scaling.set(d.radius, d.radius, 1);
      ringMat.diffuseColor = ringMat.emissiveColor = (d.kind === 'coal' || d.zone === 'ind' || d.kind === 'dump' || d.kind === 'burner') ? new B.Color3(0.8, 0.3, 0.2) : new B.Color3(0.4, 0.9, 0.5);
    } else ring.isVisible = false;
  });
}
