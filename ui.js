import { Tr, LOC } from './i18n.js';
import { settings } from './settings.js';
import { TIER_POP_KIND, TOOLS, TOOL, CATS, NEEDS, ASSET_MIN, POLICIES, WEATHER } from './config.js';
import { MARCOS, marcosDone } from './progress.js';

const $ = s => document.querySelector(s);
export const sel = { tool: null, nav: false };
export const opts = { overlay: null };
export const pin = { tile: null };
// camada mostrada no mapa: botão manual ou, automaticamente, conforme a ferramenta
export function currentOverlay() {
  if (opts.overlay) return opts.overlay;
  const t = sel.tool;
  if (['dirt', 'paved', 'avenue'].includes(t)) return 'traffic';
  if (['pole', 'diesel', 'coal', 'wind', 'solar', 'gas', 'hydro', 'nuclear', 'burner', 'erase_pole'].includes(t)) return 'pole';
  if (['pipe', 'well', 'intake', 'tower', 'desal', 'erase_pipe'].includes(t)) return 'pipe';
  if (['sewer', 'stp', 'outfall', 'erase_sewer'].includes(t)) return 'sewer';
  return null;
}
const cache = new Map();
const setText = (el, v) => { if (cache.get(el) !== v) { cache.set(el, v); el.textContent = v; } };
const setHTML = (el, v) => { if (cache.get(el) !== v) { cache.set(el, v); el.innerHTML = v; } };
const KEYS = '123456789';
export const ui = { cat: 'roads' };
import { NCH } from './config.js';
import { sfx } from './audio.js';
import { SIZE as SIZE_C } from './config.js';

export function say(msg, kind = '') {
  const box = $('#toasts');
  if ([...box.children].some(c => c.textContent === msg)) return;
  if (kind === 'good') sfx('good', 0.4); else if (kind === 'bad') sfx('bad', 0.4);
  const mode = settings.toasts;   // 'all' | 'important' | 'off'
  if (mode === 'off' || (mode === 'important' && kind !== 'bad' && kind !== 'warn')) return;
  const d = document.createElement('div'); d.className = Tr("toast ") + kind; d.textContent = msg;
  box.appendChild(d);
  while (box.children.length > 2) box.firstChild.remove();
  const life = kind === 'bad' ? 6000 : 4000;
  setTimeout(() => d.classList.add('fade'), life - 600); setTimeout(() => d.remove(), life);
}

export function setTool(id) {
  sel.tool = sel.tool === id ? null : id;
  if (sel.tool) { ui.cat = TOOL[sel.tool].cat; renderItems(); }
  document.querySelectorAll('.tool').forEach(b => b.classList.toggle('on', b.dataset.id === sel.tool));
}

let cityRef = null;
function renderTabs() {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.cat === ui.cat));
}
// mostra só os itens da categoria aberta (menu em seções, ocupa pouca tela)
function renderItems() {
  const box = $('#items'); box.innerHTML = '';
  box.style.display = ui.cat ? 'flex' : 'none';
  renderTabs();
  if (!ui.cat) return;
  const city = cityRef;
  TOOLS.filter(t => t.cat === ui.cat && !t.hide).forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'tool' + (sel.tool === t.id ? ' on' : ''); b.dataset.id = t.id; b.dataset.tip = '1';
    b.innerHTML = `<span class="k">${KEYS[i] || ''}</span><span class="ic">${t.icon}</span><span class="nm">${t.name}</span><span class="ct"></span>`;
    b.onmouseenter = () => showToolTip(b, t); b.onmouseleave = hideToolTip;
    b.onclick = () => { const lr = city.lockReason(t); if (lr) say(Tr`🔒 ${t.name} exige: ${lr}. Construa antes.`, 'warn'); else setTool(t.id); };
    box.appendChild(b);
  });
}
// ---------- janelinha com os benefícios da obra ao passar o mouse na paleta ----------
function hideToolTip() { const el = $('#tip'); if (el) el.style.display = 'none'; }
function toolStats(t, city) {
  const R = [], m = n => Math.round(n * 10) / 10;
  const lvl = v => v >= 6 ? Tr("forte") : v >= 4 ? Tr("média") : Tr("leve");
  if (t.power) R.push(['⚡', Tr`Produz ${m(t.power)} MW de energia`, 'good']);
  if (t.wsupply) R.push(['💧', Tr`Produz ${t.wsupply} de água`, 'good']);
  if (t.sewcap) R.push(['🚽', Tr`Trata ${t.sewcap} de esgoto`, 'good']);
  if (t.earn) R.push(['💰', Tr`Rende $${t.earn}/mês`, 'good']);
  if (t.cap && t.kind === 'dump') R.push(['🗑️', Tr`Guarda ${t.cap.toLocaleString(LOC)} de lixo`, 'good']);
  if (t.burn) R.push(['♨️', Tr`Queima ${t.burn} de lixo por vez e gera energia`, 'good']);
  if (t.radius && t.kind && !t.power) R.push(['📡', Tr`Alcance de ${t.radius} casas`, 'good']);
  if (t.jobs) R.push(['👷', Tr`${t.jobs} empregos`, 'good']);
  if (t.use && !t.power) R.push(['🔌', Tr`Consome ${m(t.use)} MW`, 'bad']);
  if (t.wuse) R.push(['🚰', Tr`Consome ${t.wuse} de água`, 'bad']);
  if (t.smog) R.push(['😷', Tr`Poluição ${lvl(t.smog)} (desvaloriza o entorno)`, 'bad']);
  if (t.upkeep) R.push(['🔧', Tr`Manutenção $${t.upkeep}/mês`, 'bad']);
  if (t.cost >= ASSET_MIN) R.push(['🏛️', Tr`Imposto de conservação ~$${Math.round(city.assetTaxOf(t.cost)).toLocaleString(LOC)}/mês`, 'bad']);
  if (t.noPower) R.push(['✅', Tr("Não precisa de energia"), 'good']);
  return R;
}
function showToolTip(btn, t) {
  const el = $('#tip'), city = cityRef; if (!el) return;
  const lr = city.lockReason(t);
  el.innerHTML = `<div class="th"><span>${t.icon}</span><b>${t.name}</b><i>$${(t.cost || 0).toLocaleString(LOC)}</i></div>
    <div class="td">${t.desc}</div>
    ${toolStats(t, city).map(([i, x, k]) => `<div class="tr ${k}"><span>${i}</span>${x}</div>`).join('')}
    ${lr ? `<div class="tr bad">🔒 ${Tr`Exige: ${lr}`}</div>` : ''}`;
  el.style.display = 'block';
  const r = btn.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
  el.style.top = Math.max(6, r.top - h - 8) + 'px';
}
function openCat(id) {
  hideToolTip();
  ui.cat = ui.cat === id ? null : id; renderItems();
  sel.tool = null; document.querySelectorAll('.tool').forEach(b => b.classList.remove('on'));   // trocar de aba solta a ferramenta (e some o mapa de energia/água)
}

export function initUI(city, cam) {
  cityRef = city;
  // banco
  const bank = $('#bank'), bkShow = () => {
    $('#bk-log').innerHTML = city.ledger.length ? city.ledger.map(e => Tr`<div><span style="opacity:.7">mês ${e.month}</span> · ${e.text} <b style="color:${e.amount >= 0 ? '#8fdc8f' : '#ff8a7a'}">${e.amount >= 0 ? '+' : '−'}$${Math.abs(e.amount).toLocaleString(LOC)}</b></div>`).join('') : Tr("<i style=\"opacity:.6\">Nada de especial ainda.</i>");
    $('#bk-info').innerHTML = Tr`Dívida: <b>$${Math.round(city.debt).toLocaleString(LOC)}</b> · Limite de crédito: <b>$${city.creditLimit().toLocaleString(LOC)}</b><br>Juros: <b>${(city.interestRate() * 100).toFixed(1)}% ao mês</b> = $${Math.round(city.debt * city.interestRate()).toLocaleString(LOC)}/mês (descontado continuamente)<br><small>O limite cresce com a população e a Prefeitura. Os juros sobem com o endividamento. Se o caixa passar de −$2.500 a cidade quebra!</small>`;
  };
  // leis municipais
  const laws = $('#laws'), lwShow = () => {
    const gov = city.buildings.some(b => b.kind === 'cityhall');
    $('#lw-info').textContent = gov ? Tr("Cada lei custa por mês enquanto estiver valendo. Escolha com cuidado.") : Tr("🔒 Construa a Prefeitura (aba Serviços) para decretar leis.");
    $('#lw-list').innerHTML = POLICIES.map(p => Tr`<div class="bk-row"><button data-law="${p.id}" style="min-width:150px;${city.pol(p.id) ? 'background:#3f7a3b' : ''}">${p.icon} ${p.name}: ${city.pol(p.id) ? Tr("LIGADA") : 'desligada'}</button><span style="font-size:12px;flex:1">${p.desc} <b>$${Math.round(p.cost(city.pop)).toLocaleString(LOC)}/mês</b></span></div>`).join('');
    laws.querySelectorAll('[data-law]').forEach(b => { b.onclick = () => { const r = city.togglePolicy(b.dataset.law); if (!r.ok) say('⚠️ ' + r.reason, 'warn'); else sfx('place'); lwShow(); }; });
  };
  $('#lawsbtn').onclick = () => { lwShow(); laws.style.display = 'flex'; };
  $('#lw-close').onclick = () => { laws.style.display = 'none'; };
  // estatísticas
  const stats = $('#stats'), chart = (id, arr, color, label) => {
    const cv = $(id), g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
    g.fillStyle = '#fff9'; g.font = Tr("12px sans-serif"); g.fillText(label, 8, 14);
    if (arr.length < 2) { g.fillText(Tr("(aguarde alguns meses…)"), 8, H / 2); return; }
    const mn = Math.min(0, ...arr), mx = Math.max(1, ...arr), X = i => 8 + (W - 16) * i / (arr.length - 1), Y = v => H - 8 - (H - 30) * (v - mn) / (mx - mn || 1);
    g.strokeStyle = '#fff3'; g.beginPath(); g.moveTo(8, Y(0)); g.lineTo(W - 8, Y(0)); g.stroke();
    g.strokeStyle = color; g.lineWidth = 2; g.beginPath(); arr.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.stroke();
    g.fillStyle = color; g.fillText(Math.round(arr[arr.length - 1]).toLocaleString(LOC), W - 90, 14);
  };
  const stShow = () => {
    const h = city.hist, n = v => '$' + Math.round(v).toLocaleString(LOC);
    $('#st-info').innerHTML = Tr`Habitantes: <b>${city.pop.toLocaleString(LOC)}</b> · Caixa: <b>${n(city.money)}</b> · Saldo mensal: <b>${n(city.income - city.expense)}</b>${city.fx ? Tr`<br>${city.fx.text} (${city.fx.months} meses)` : ''}${city.won ? Tr("<br>🏆 Jogo zerado!") : ''}`;
    chart(Tr("#st-pop"), h.map(e => e.pop), '#7fd1ff', Tr("População por mês")); chart(Tr("#st-money"), h.map(e => e.money), '#8fdc8f', Tr("Dinheiro em caixa por mês"));
  };
  $('#statsbtn').onclick = () => { stShow(); stats.style.display = 'flex'; };
  $('#st-close').onclick = () => { stats.style.display = 'none'; };
  setInterval(() => { if (stats.style.display === 'flex') stShow(); if (laws.style.display === 'flex') lwShow(); }, 1500);
  $('#bankbtn').onclick = () => { bkShow(); bank.style.display = 'flex'; };
  $('#bk-close').onclick = () => { bank.style.display = 'none'; };
  bank.querySelectorAll('[data-borrow]').forEach(b => { b.onclick = () => { const r = city.borrow(+b.dataset.borrow); if (!r.ok) say('⚠️ ' + r.reason, 'warn'); bkShow(); }; });
  bank.querySelectorAll('[data-repay]').forEach(b => { b.onclick = () => { const r = city.repay(b.dataset.repay === 'all' ? Infinity : +b.dataset.repay); if (!r.ok) say('⚠️ ' + r.reason, 'warn'); bkShow(); }; });
  setInterval(() => { if (bank.style.display === 'flex') bkShow(); }, 500);
  const tabs = $('#tabs'); tabs.innerHTML = '';
  CATS.forEach(c => {
    const b = document.createElement('button'); b.className = 'tab'; b.dataset.cat = c.id;
    b.innerHTML = `<span class="ic">${c.icon}</span><span>${c.name}</span>`;
    b.onclick = () => openCat(c.id); tabs.appendChild(b);
  });
  renderItems();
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
  ov(Tr("#ovp"), 'pole'); ov(Tr("#ovw"), 'pipe'); ov(Tr("#ovt"), 'traffic');
  const ovBtns = () => { $('#ovt').classList.toggle('on', opts.overlay === 'traffic'); };
  $('#ovt').addEventListener('click', ovBtns); $('#ovp').addEventListener('click', ovBtns); $('#ovw').addEventListener('click', ovBtns);
  // botões flutuantes do celular (segurar repete)
  const hold = (id, fn) => { const el = $(id); let iv; const stop = () => clearInterval(iv);
    el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); stop(); iv = setInterval(fn, 90); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, stop)); };
  hold('#fl', () => cam.rotate(-0.07)); hold('#fr', () => cam.rotate(0.07)); hold('#fi', () => cam.zoom(0.94)); hold('#fo', () => cam.zoom(1.06));
  $('#fnav').onclick = () => { sel.nav = !sel.nav; $('#fnav').classList.toggle('on', sel.nav); };
  $('#fdel').onclick = () => setTool('erase');
  $('#fx').onclick = () => { sel.tool = null; pin.tile = null; document.querySelectorAll('.tool').forEach(b => b.classList.remove('on')); };
  $('#tgltools').onclick = () => document.body.classList.toggle('tb');
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => $(b.dataset.open).click());
  const cm = $('#cmenu'), cmOpen = () => { cm.style.display = 'flex'; sfx('place'); };
  $('#moneychip').onclick = cmOpen; $('#cm-close').onclick = () => { cm.style.display = 'none'; };
  cm.addEventListener('click', e => { if (e.target === cm || e.target.closest('#bankbtn,#lawsbtn,#statsbtn')) cm.style.display = 'none'; });
  document.addEventListener('click', e => { if (e.target.closest('#tiplist .chip')) cmOpen(); });
  $('#tglleft').onclick = () => document.body.classList.toggle('left');
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#ctx')) hideCtx(); }, true);
  $('#pinx').onclick = () => { pin.tile = null; };
  $('#help').onclick = () => { $('#howto').style.display = 'flex'; };
  $('#howto-close').onclick = () => { $('#howto').style.display = 'none'; };

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    const i = KEYS.indexOf(k), items = TOOLS.filter(t => t.cat === ui.cat && !t.hide);
    if (i >= 0 && items[i]) { const lr = city.lockReason(items[i]); if (lr) say(Tr`🔒 ${items[i].name} exige: ${lr}. Construa antes.`, 'warn'); else setTool(items[i].id); }
    else if (k === 'tab') { e.preventDefault(); const n = CATS.findIndex(c => c.id === ui.cat); openCat(CATS[(n + 1) % CATS.length].id); }
    else if (k === 'x' || k === 'delete') setTool('erase');
    else if (k === 'g') $('#ovp').click();
    else if (k === 'h') $('#ovw').click();
    else if (k === 't') $('#ovt').click();
    else if (k === 'escape') { hideCtx(); pin.tile = null; sel.tool = null; document.querySelectorAll('.tool').forEach(b => b.classList.remove('on')); $('#howto').style.display = 'none'; }
    else if (k === ' ') { e.preventDefault(); const sp = city.speed ? 0 : 1; document.querySelector(`[data-sp="${sp}"]`).click(); }
  });
}

// ---------- menu de contexto de um prédio (clique no prédio / botão direito) ----------
const bar = (pct, col) => `<div class="bar2"><i style="width:${Math.max(0, Math.min(100, pct))}%;background:${col}"></i></div>`;
function buildingCard(city, b, x, z) {
  const lines = city.describe(x, z).split('<br>'), title = lines.shift().replace(/<\/?b>/g, '');
  const icon = TOOLS.find(t => t.kind === b.kind)?.icon || '🏠';
  let h = `<div class="ch"><span>${b.kind === 'house' ? '🏠' : b.kind === 'shop' ? '🏪' : b.kind === 'factory' ? '🏭' : icon}</span><b>${title}</b></div>`;
  if (b.kind === 'house') {
    const col = b.happy >= 70 ? '#6cc36a' : b.happy >= 45 ? '#e6b84a' : '#e0644f';
    h += `<div class="cr"><span>👥</span>${Tr`${b.pop} moradores`}</div><div class="cr"><span>${b.happy >= 70 ? '😊' : b.happy >= 45 ? '😐' : '😠'}</span>${bar(b.happy, col)}<b>${Math.round(b.happy)}%</b></div>`;
    h += `<div class="cr"><span>💲</span>${Tr`Terreno: ${Math.round(city.land[b.x * SIZE_C + b.z])}`}</div>`;
    h += b.needs.length ? `<div class="chips">${b.needs.map(k => `<span class="chip2" title="${NEEDS[k].text}">${NEEDS[k].icon} ${NEEDS[k].text}</span>`).join('')}</div>` : `<div class="cr good">✅ ${Tr("Sem reclamações")}</div>`;
    if (b.sc?.[0] > 2) h += `<div class="cr bad"><span>😨</span>${Tr("Lembra do assalto na vizinhança")}</div>`;
    if (b.sc?.[1] > 2) h += `<div class="cr bad"><span>😨</span>${Tr("Lembra do incêndio na vizinhança")}</div>`;
    if (b.trash > 14) h += `<div class="cr bad"><span>🗑️</span>${Tr`Lixo: ${Math.round(b.trash)}`}</div>`;
    return h;
  }
  return h + lines.filter(l => !/Imposto de conserva/.test(l)).map(l => { const m = l.match(/^(\S+)\s+(.*)$/); const bad = /Sem |Parado|⚠️|🔌|🚱|🚧|CHEIO|CHAMAS/.test(l); return `<div class="cr ${bad ? 'bad' : ''}">${m && !/^[A-Za-zÀ-ú<]/.test(l) ? `<span>${m[1]}</span>${m[2]}` : l}</div>`; }).join('');
}
export function hideCtx() { const el = $('#ctx'); if (el) el.style.display = 'none'; }
export function showCtx(px, py, x, z) {
  const city = cityRef, t = city.w.tiles[x]?.[z], b = t?.b, el = $('#ctx'); if (!b) return false;
  const btn = (id, label) => `<button data-c="${id}">${label}</button>`;
  const acts = [];
  if (b.kind === 'cityhall') {
    acts.push(btn('mgmt', Tr("🏛️ Gestão (banco, estatísticas, leis)")));
  }
  if (b.kind === 'dump') acts.push(btn('empty', Tr`🚛 Esvaziar ($${Math.round(b.stock * 0.06)})`));
  acts.push(`<button data-c="del" class="danger">${Tr("🧨 Demolir")}</button>`);
  let lv = '';
  if (b.kind === 'cityhall') {
    const nx = TIER_POP_KIND.cityhall[b.level];
    lv = `<div class="lv">${[1, 2, 3].map(i => `<i class="${i <= b.level ? 'on' : ''}"></i>`).join('')}<span>${Tr`Nível ${b.level}/3`}${nx ? ' · ' + Tr`próximo com ${nx.toLocaleString(LOC)} hab.` : ' · ' + Tr("máximo")}</span></div>
      <div class="cinfo">${Tr`🏦 Crédito: $${city.creditLimit().toLocaleString(LOC)} (dívida $${Math.round(city.debt).toLocaleString(LOC)})`}</div>`;
  }
  el.innerHTML = `${buildingCard(city, b, x, z)}${lv}<div class="cact">${acts.join('')}</div>`;
  el.style.display = 'block';
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.max(6, Math.min(innerWidth - w - 6, px + 14)) + 'px';
  el.style.top = Math.max(6, Math.min(innerHeight - h - 6, py - h - 10 < 6 ? py + 14 : py - h - 10)) + 'px';
  let armed = false;
  el.onclick = e => {
    const c = e.target.closest('[data-c]')?.dataset.c; if (!c) return;
    if (c === 'del') {
      if (!armed) { armed = true; e.target.textContent = b.kind === 'cityhall' ? Tr("⚠️ Apagar a Prefeitura? Clique de novo") : Tr("Confirmar demolição?"); return; }
      const r = city.erase(x, z); if (r.ok) sfx('erase'); hideCtx(); return;
    }
    hideCtx();
    if (c === 'empty') { const r = city.place('empty', x, z); if (!r.ok && r.reason) say('⚠️ ' + r.reason, 'warn'); else sfx('place'); }
    else $({ bank: '#bankbtn', stats: '#statsbtn', laws: '#lawsbtn', mgmt: '#moneychip' }[c]).click();
  };
  return true;
}

export function showPin(html) {
  const el = $('#pin');
  el.style.display = html ? 'block' : 'none';
  if (html) setHTML($('#pinbody'), html);
}

export function showInfo(html) {
  const el = $('#info');
  if (html && $('#ctx').style.display === 'block') html = null;   // menu do prédio aberto: some a dica de passar o mouse
  el.style.display = html ? 'block' : 'none';
  if (html) setHTML(el, html);
}

export function updateUI(city) {
  const topPx = ($('#top').offsetHeight + 16) + 'px';
  if ($('#left').style.top !== topPx) { $('#left').style.top = topPx; $('#side').style.top = topPx; }
  setText($('#money'), '$' + Math.floor(city.money).toLocaleString(LOC));
  const net = Math.round(city.income - city.expense);
  if (city.fin) { const f = city.fin, n = v => '$' + Math.round(v).toLocaleString(LOC), tip = Tr`Receita: ${n(f.inc)}/mês (entra continuamente)\nDescontado continuamente:\n • Ruas: ${n(f.roads)}/mês\n • Fiação, canos e esgoto: ${n(f.lines)}/mês\n • Manutenção dos prédios: ${n(f.bld)}/mês\n • Imposto de conservação das obras caras: ${n(f.assets)}/mês\n • Serviços públicos (por habitante): ${n(f.admin)}/mês${f.interest ? Tr`\n • Juros do empréstimo: ${n(f.interest)}/mês` : ''}${f.laws ? Tr`\n • Leis municipais: ${n(f.laws)}/mês` : ''}${f.ern ? Tr`\n • (já incluída na receita) Produção de recursos: ${n(f.ern)}/mês` : ''}`; const p = $('#money').parentElement; if (p.title !== tip) p.title = tip; }
  const n = $('#net'); setText(n, Tr`(${net >= 0 ? '+' : ''}${net}/mês)${city.debt ? Tr(" · dívida $") + Math.round(city.debt).toLocaleString(LOC) : ''}`); n.style.color = net >= 0 ? '#8fdc8f' : '#ff8a7a';
  setText($('#pop'), city.pop.toLocaleString(LOC)); setText($('#rank'), city.rank);
  setText($('#happy'), Math.round(city.happy) + '%'); $('#hbar').style.width = city.happy + '%';
  $('#hbar').style.background = city.happy > 65 ? '#6c6' : city.happy > 40 ? '#ec5' : '#e55';
  setText($('#power'), `${city.powerUsed}/${city.powerMade} MW`);
  const pr = city.powerMade ? Math.min(100, city.powerUsed / city.powerMade * 100) : (city.powerUsed ? 100 : 0);
  $('#pbar').style.width = pr + '%'; $('#pbar').style.background = pr > 100 || (city.powerUsed > city.powerMade) ? '#e55' : pr > 85 ? '#ec5' : '#6c6';
  setText($('#water'), `${city.waterUsed}/${city.waterMade}`);
  const wr = city.waterMade ? Math.min(100, city.waterUsed / city.waterMade * 100) : (city.waterUsed ? 100 : 0);
  $('#wbar').style.width = wr + '%'; $('#wbar').style.background = city.waterUsed > city.waterMade ? '#e55' : wr > 85 ? '#ec5' : '#5bd';
  setText($('#clock'), city.clock()); setText($('#sky'), city.night ? '🌙' : '☀️');
  setText($('#month'), city.month); setText($('#season'), city.season.icon); $('#season').title = city.season.name + (city.fest ? ' · ' + city.fest.icon + ' ' + city.fest.name : '') + (city.weather ? ' · ' + WEATHER[city.weather.kind].icon + ' ' + WEATHER[city.weather.kind].name : ''); if (city.weather && !city.fest) setText($('#season'), city.season.icon + WEATHER[city.weather.kind].icon); if (city.fest) setText($('#season'), city.season.icon + city.fest.icon); setText($('#tax'), city.tax + '%');
  setText($('#hint'), city.hint());
  const tp = $('#tips'), red = city.money < 0, list = city.tipList || [];
  tp.className = 'panel' + (red ? ' alert' : city.tipUrgent ? ' warn' : '');
  setHTML($('#tiplist'), (city.tipShort || []).slice(0, red ? 5 : 3).map(t => { const m = t.match(/^(\S+)\s+(.*)$/); return `<div class="chip" id="moretips" title="${Tr("Clique para ver detalhes")}"><b>${m ? m[1] : ''}</b><span>${m ? m[2] : t}</span></div>`; }).join(''));
  setHTML($('#mtiplist'), (list.length ? list.slice(0, red ? 7 : 4) : [Tr("Tudo tranquilo por enquanto. 👍")]).map(t => `<div>${t}</div>`).join(''));
  $('#moneychip').classList.toggle('neg', red);
  setText($('#cm-money'), $('#money').textContent); setText($('#cm-net'), $('#net').textContent);
  const hp = city.happy, tr = city.trend();
  setText($('#satface'), hp > 80 ? '😄' : hp > 65 ? '🙂' : hp > 50 ? '😐' : hp > 35 ? '😠' : '😡');
  setText($('#satpct'), Math.round(hp) + '%');
  const te = $('#sattrend'); setText(te, tr > 1.5 ? Tr("▲ subindo") : tr < -1.5 ? Tr("▼ caindo") : Tr("■ estável"));
  te.style.color = tr > 1.5 ? '#8fdc8f' : tr < -1.5 ? '#ff8a7a' : '#ccc';
  const worst = city.requests[0];
  setText($('#satwhy'), !city.pop ? Tr("Sem moradores ainda.") : worst ? Tr`Maior queixa: ${NEEDS[worst.key].icon} ${NEEDS[worst.key].text} (${worst.n} casas)` : Tr("Nenhuma queixa no momento."));

  const dr = $('#dres'), dc = $('#dcom'), di = $('#dind');
  di.style.width = Math.max(4, (city.indDemand + 1) * 50) + '%'; di.style.background = city.indDemand > 0.05 ? '#d9a35c' : '#e55';
  dr.style.width = Math.max(4, (city.resDemand + 1) * 50) + '%'; dr.style.background = city.resDemand > 0.05 ? '#6c6' : '#e55';
  dc.style.width = Math.max(4, (city.comDemand + 1) * 50) + '%'; dc.style.background = city.comDemand > 0.05 ? '#6cc3e8' : '#e55';

  const nm = city.named, nmHTML = nm ? `<div class="it" style="background:#fff3c4;color:#4a3d1a;border-radius:6px;padding:2px 6px"><span>🗣️ <b>${nm.name}</b>: ${NEEDS[nm.key].icon} ${NEEDS[nm.key].text}</span><b>+$${nm.reward}</b></div>` : '';
  setHTML($('#reqlist'), nmHTML + (city.requests.length
    ? city.requests.slice(0, 6).map(r => `<div class="it"><span>${NEEDS[r.key].icon} ${NEEDS[r.key].text}</span><b>${r.n}</b></div>`).join('')
    : Tr("<div style=\"font-size:13px;opacity:.7\">Nenhum… por enquanto 😌</div>")));

  document.querySelectorAll('.tool').forEach(b => {
    const t = TOOL[b.dataset.id], locked = !!city.lockReason(t);
    b.classList.toggle('lock', locked); b.title = locked ? Tr`Exige: ${city.lockReason(t)}` : '';
    const cost = t.type === 'erase' ? '' : t.type === 'buy' ? Tr("a partir de ") + city.cost(t.id, { x: 12, z: 12 }) : city.cost(t.id);
    b.classList.toggle('poor', !locked && cost > city.money);
    setText(b.querySelector('.ct'), locked ? (lr => '🔒 ' + (lr.length > 18 ? lr.slice(0, 17) + '…' : lr))(city.lockReason(t)) : (cost === '' ? '' : (t.type === 'buy' ? (p => p.length ? Tr("a partir de $") + Math.min(...p) : Tr("sem áreas à venda"))([...Array(NCH * NCH).keys()].filter(ci => city.plotState(ci) === 'buy').map(ci => city.plotCost(ci))) : '$' + cost)));
  });
  document.querySelectorAll('.tab').forEach(t => {
    const items = TOOLS.filter(x => x.cat === t.dataset.cat && !x.hide);
    
  });
  $('#fdel').classList.toggle('on', sel.tool === 'erase');
  // painel de metas
  const goals = marcosDone(city, 4);
  setText($('#lvname'), Tr`Marcos · ${city.claimed.size}/${MARCOS.length}`);
  setHTML($('#goalbody'), goals.length ? goals.map(q => `<div class="goal ${q.ok ? 'ok' : ''}"><span>${q.ok ? '✅' : '⬜'} ${q.text} <i style="opacity:.7">(+$${q.reward.toLocaleString(LOC)})</i></span><small>${q.prog[0].toLocaleString(LOC)}/${q.prog[1].toLocaleString(LOC)}</small></div>`).join('')
    : Tr("<div style=\"font-size:13px\">🏆 Todos os marcos cumpridos! Continue expandindo e deixando o povo feliz.</div>"));
  setText($('#plots'), `🗺️ ${city.ownedCount()}/${NCH * NCH}`);
  if (city.over && $('#over').style.display !== 'flex') $('#over').style.display = 'flex';
}
