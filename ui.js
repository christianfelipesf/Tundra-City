import { GOAL } from './config.js';

const ARROWS = ['→', '↑', '←', '↓'];
export const sel = { tool: 'conveyor', dir: 0 };
const $ = s => document.querySelector(s);

const showDir = () => { $('#dir').textContent = 'Dir: ' + ARROWS[sel.dir]; };

export function setTool(t) {
  sel.tool = t;
  document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t));
}
export function rotate() { sel.dir = (sel.dir + 1) % 4; showDir(); }

export function initUI() {
  document.querySelectorAll('[data-t]').forEach(b => (b.onclick = () => setTool(b.dataset.t)));
  $('#rot').onclick = rotate;
  setTool('conveyor'); showDir();
}

export function updateUI(f) {
  $('#iron').textContent = f.iron;
  $('#msg').textContent =
    f.delivered >= GOAL ? `🎉 Meta de ${GOAL} ferro entregue! Expanda à vontade.` :
    f.delivered > 0 ? `Entregue: ${f.delivered}/${GOAL}. Ponha mais brocas no minério (cinza-azulado).` :
    'Ligue a broca laranja ao núcleo azul com esteiras. Esq: construir | Dir: apagar | WASD: pilotar a nave | R: girar | 1/2/3: ferramentas | Roda: zoom | alcance de construção limitado';
}
