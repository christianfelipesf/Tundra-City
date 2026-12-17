// Balões de pedido (emoji) que flutuam sobre os prédios com problemas.
import { Tr } from './i18n.js';
import { NEEDS, EXTRA_ICONS } from './config.js';

const B = BABYLON;

export function createIcons(scene) {
  const srcs = {};
  const defs = { ...Object.fromEntries(Object.entries(NEEDS).map(([k, v]) => [k, v.icon])), ...EXTRA_ICONS };
  for (const [key, emoji] of Object.entries(defs)) {
    const tex = new B.DynamicTexture('ic' + key, 128, scene, true), ctx = tex.getContext();
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(255,252,240,0.96)'; ctx.strokeStyle = 'rgba(60,40,20,0.85)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(64, 58, 48, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(48, 100); ctx.lineTo(64, 124); ctx.lineTo(80, 100); ctx.closePath(); ctx.fill();
    ctx.font = Tr("60px \"Apple Color Emoji\",\"Segoe UI Emoji\",\"Noto Color Emoji\",sans-serif");
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
    ctx.fillText(emoji, 64, 62); tex.update(); tex.hasAlpha = true;
    const m = new B.StandardMaterial('icm' + key, scene);
    m.diffuseTexture = tex; m.emissiveColor = B.Color3.White(); m.disableLighting = true;
    m.useAlphaFromDiffuseTexture = true; m.backFaceCulling = false; m.fogEnabled = false;
    const p = B.MeshBuilder.CreatePlane('ic', { size: 0.62 }, scene);
    p.material = m; p.isVisible = false; p.isPickable = false; srcs[key] = p;
  }
  const live = new Set();
  return {
    // key = null remove o balão
    set(b, key) {
      if (b.iconKey === key) { if (b.icon) b.icon.baseY = b.view.height + 0.5 + b.view.y0; return; }
      b.icon?.dispose(); live.delete(b.icon); b.icon = null; b.iconKey = key;
      if (!key) return;
      const m = srcs[key].createInstance('i');
      m.billboardMode = B.Mesh.BILLBOARDMODE_ALL; m.isPickable = false;
      m.position.set(b.x + b.fp[0] / 2, 0, b.z + b.fp[1] / 2); m.baseY = b.view.height + 0.5 + b.view.y0; m.ph = Math.random() * 6;
      b.icon = m; live.add(m);
    },
    drop(b) { b.icon?.dispose(); live.delete(b.icon); b.icon = null; b.iconKey = null; },
    tick(t) { for (const m of live) m.position.y = m.baseY + Math.sin(t * 3 + m.ph) * 0.06; },
  };
}
