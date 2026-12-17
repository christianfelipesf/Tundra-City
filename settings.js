// Opções do jogador (guardadas no navegador).
const KEY = 'tc_settings';
const DEF = { quality: 'high', shadows: true, people: true, cars: true, weather: true, edge: true, vol: 0.8, amb: true, sfx: true, lang: 'pt', toasts: 'all' };
let data = { ...DEF };
try { Object.assign(data, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* usa o padrão */ }
if (localStorage.getItem('tc_edge') === '0') data.edge = false;
const subs = [];
export const settings = data;
export const onSettings = fn => subs.push(fn);
export function setSetting(k, v) {
  data[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(data)); if (k === 'edge') localStorage.setItem('tc_edge', v ? '1' : '0'); } catch { /* sem armazenamento */ }
  subs.forEach(f => f(k, v));
}
