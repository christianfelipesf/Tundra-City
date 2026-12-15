import { TOOLS, NEEDS, RANKS } from './config.js';

const $ = s => document.querySelector(s);
export const sel = { tool: null };
export const opts = { overlay: null };
export const pin = { tile: null };
// camada mostrada no mapa: botão manual ou, automaticamente, conforme a ferramenta
export function currentOverlay() {
  if (opts.overlay) return opts.overlay;
  const t = sel.tool;
  if (['pole', 'coal', 'wind', 'solar', 'erase_pole'].includes(t)) return 'pole';
  if (['pipe', 'well', 'erase_pipe'].includes(t)) return 'pipe';
  return null;
}
const cache = new Map();
const setText = (el, v) => { if (cache.get(el) !== v) { cache.set(el, v); el.textContent = v; } };
const setHTML = (el, v) => { if (cache.get(el) !== v) { cache.set(el, v); el.innerHTML = v; } };
const KEYS = '1234567890-=';

export function say(msg, kind = '') {
  const box = $('#toasts');
  if ([...box.children].some(c => c.textContent === msg)) return;
  const d = document.createElement('div'); d.className = 'toast ' + kind; d.textContent = msg;
  box.appendChild(d);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => d.remove(), 7000);
}

export function setTool(id) {
  sel.tool = sel.tool === id ? null : id;
  document.querySelectorAll('.tool').forEach(b => b.classList.toggle('on', b.dataset.id === sel.tool));
}

export function initUI(city, cam) {
  const bar = $('#bar');
  const byId = Object.fromEntries(TOOLS.map(t => [t.id, t]));
  const layout = [['dirt', 'paved'], ['pole', 'pipe'], ['res', 'com', 'ind'], ['coal', 'wind', 'solar', 'well'], ['park', 'clinic', 'school', 'police'], ['erase', 'erase_pole', 'erase_pipe']];
  layout.forEach(g => {
    const wrap = document.createElement('div'); wrap.className = 'grp2'; bar.appendChild(wrap);
    g.forEach(id => {
      const t = byId[id], b = document.createElement('button');
      b.className = 'tool'; b.dataset.id = id; b.title = `${t.name}\n${t.desc}`;
      b.innerHTML = `<span class="k">${KEYS[TOOLS.indexOf(t)] || ''}</span><span class="ic">${t.icon}</span><span class="nm">${t.name}</span><span class="ct"></span>`;
      b.onclick = () => { if (city.pop >= t.unlock) setTool(id); else say(`🔒 ${t.name} libera com ${t.unlock} habitantes.`, 'warn'); };
      wrap.appendChild(b);
    });
  });
  document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => {
    city.speed = +b.dataset.sp;
    document.querySelectorAll('[data-sp]').forEach(x => x.classList.toggle('on', x === b));
  });
  $('#taxm').onclick = () => { city.tax = Math.max(3, city.tax - 1); };
  $('#taxp').onclick = () => { city.tax = Math.min(20, city.tax + 1); };
  $('#rl').onclick = () => cam.rotate(-Math.PI / 4); $('#rr').onclick = () => cam.rotate(Math.PI / 4);
  $('#tu').onclick = () => cam.tilt(0.15); $('#td').onclick = () => cam.tilt(-0.15);
  $('#zi').onclick = () => cam.zoom(0.8); $('#zo').onclick = () => cam.zoom(1.25);
  const ov = (id, layer) => { $(id).onclick = () => { opts.overlay = opts.overlay === layer ? null : layer;
    $('#ovp').classList.toggle('on', opts.overlay === 'pole'); $('#ovw').classList.toggle('on', opts.overlay === 'pipe'); }; };
  ov('#ovp', 'pole'); ov('#ovw', 'pipe');
  $('#pinx').onclick = () => { pin.tile = null; };
  $('#help').onclick = () => { $('#intro').style.display = 'flex'; };
  $('#go').onclick = () => { $('#intro').style.display = 'none'; };

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    const i = KEYS.indexOf(k);
    if (i >= 0 && TOOLS[i] && city.pop >= TOOLS[i].unlock) setTool(TOOLS[i].id);
    else if (k === 'x' || k === 'delete') setTool('erase');
    else if (k === 'g') $('#ovp').click();
    else if (k === 'h') $('#ovw').click();
    else if (k === 'escape') { pin.tile = null; sel.tool = null; document.querySelectorAll('.tool').forEach(b => b.classList.remove('on')); $('#intro').style.display = 'none'; }
    else if (k === ' ') { e.preventDefault(); const sp = city.speed ? 0 : 1; document.querySelector(`[data-sp="${sp}"]`).click(); }
  });
}

export function showPin(html) {
  const el = $('#pin');
  el.style.display = html ? 'block' : 'none';
  if (html) setHTML($('#pinbody'), html);
}

export function showInfo(html) {
  const el = $('#info');
  el.style.display = html ? 'block' : 'none';
  if (html) setHTML(el, html);
}

export function updateUI(city) {
  const topPx = ($('#top').offsetHeight + 16) + 'px';
  if ($('#left').style.top !== topPx) { $('#left').style.top = topPx; $('#side').style.top = topPx; }
  setText($('#money'), '$' + Math.floor(city.money).toLocaleString('pt-BR'));
  const net = Math.round(city.income - city.expense);
  const n = $('#net'); setText(n, `(${net >= 0 ? '+' : ''}${net}/mês)`); n.style.color = net >= 0 ? '#8fdc8f' : '#ff8a7a';
  setText($('#pop'), city.pop.toLocaleString('pt-BR')); setText($('#rank'), city.rank);
  setText($('#happy'), Math.round(city.happy) + '%'); $('#hbar').style.width = city.happy + '%';
  $('#hbar').style.background = city.happy > 65 ? '#6c6' : city.happy > 40 ? '#ec5' : '#e55';
  setText($('#power'), `${city.powerUsed}/${city.powerMade} MW`);
  const pr = city.powerMade ? Math.min(100, city.powerUsed / city.powerMade * 100) : (city.powerUsed ? 100 : 0);
  $('#pbar').style.width = pr + '%'; $('#pbar').style.background = pr > 100 || (city.powerUsed > city.powerMade) ? '#e55' : pr > 85 ? '#ec5' : '#6c6';
  setText($('#water'), `${city.waterUsed}/${city.waterMade}`);
  const wr = city.waterMade ? Math.min(100, city.waterUsed / city.waterMade * 100) : (city.waterUsed ? 100 : 0);
  $('#wbar').style.width = wr + '%'; $('#wbar').style.background = city.waterUsed > city.waterMade ? '#e55' : wr > 85 ? '#ec5' : '#5bd';
  setText($('#clock'), city.clock()); setText($('#sky'), city.night ? '🌙' : '☀️');
  setText($('#month'), city.month); setText($('#tax'), city.tax + '%');
  setText($('#hint'), city.hint());
  const hp = city.happy, tr = city.trend();
  setText($('#satface'), hp > 80 ? '😄' : hp > 65 ? '🙂' : hp > 50 ? '😐' : hp > 35 ? '😠' : '😡');
  setText($('#satpct'), Math.round(hp) + '%');
  const te = $('#sattrend'); setText(te, tr > 1.5 ? '▲ subindo' : tr < -1.5 ? '▼ caindo' : '■ estável');
  te.style.color = tr > 1.5 ? '#8fdc8f' : tr < -1.5 ? '#ff8a7a' : '#ccc';
  const worst = city.requests[0];
  setText($('#satwhy'), !city.pop ? 'Sem moradores ainda.' : worst ? `Maior queixa: ${NEEDS[worst.key].icon} ${NEEDS[worst.key].text} (${worst.n} casas)` : 'Nenhuma queixa no momento.');

  const dr = $('#dres'), dc = $('#dcom'), di = $('#dind');
  di.style.width = Math.max(4, (city.indDemand + 1) * 50) + '%'; di.style.background = city.indDemand > 0.05 ? '#d9a35c' : '#e55';
  dr.style.width = Math.max(4, (city.resDemand + 1) * 50) + '%'; dr.style.background = city.resDemand > 0.05 ? '#6c6' : '#e55';
  dc.style.width = Math.max(4, (city.comDemand + 1) * 50) + '%'; dc.style.background = city.comDemand > 0.05 ? '#6cc3e8' : '#e55';

  setHTML($('#reqlist'), city.requests.length
    ? city.requests.slice(0, 6).map(r => `<div class="it"><span>${NEEDS[r.key].icon} ${NEEDS[r.key].text}</span><b>${r.n}</b></div>`).join('')
    : '<div style="font-size:13px;opacity:.7">Nenhum… por enquanto 😌</div>');

  document.querySelectorAll('.tool').forEach(b => {
    const t = TOOLS.find(x => x.id === b.dataset.id), locked = city.pop < t.unlock;
    b.classList.toggle('lock', locked);
    const cost = t.type === 'erase' ? '' : city.cost(t.id);
    b.classList.toggle('poor', !locked && cost > city.money);
    setText(b.querySelector('.ct'), locked ? `🔒 ${t.unlock} hab.` : (cost === '' ? '' : '$' + cost));
  });
}
