// Menu de pausa (tecla Esc ou botão ☰): continuar, saves, gráficos, som, idioma, versão e desenvolvedor.
import { settings, setSetting } from './settings.js';
import { VERSION, VERSION_DATE, DEV_URL } from './config.js';

const T = {
  pt: { title: 'Jogo pausado', cfg: 'Configurações', resume: '▶ Continuar', saves: '💾 Saves', help: '❓ Como jogar', gfx: 'Gráficos', quality: 'Qualidade', hi: 'Alta', mid: 'Média', low: 'Baixa (celular fraco)',
    shadows: 'Sombras dos prédios', people: 'Pedestres', cars: 'Carros', weather: 'Chuva e neve', edge: 'Rolar a tela pelas bordas (PC)', snd: 'Som', vol: 'Volume', amb: 'Som ambiente (mar, pássaros)', sfx: 'Efeitos sonoros',
    toasts: 'Avisos na tela', tAll: 'Todos', tImp: 'Só importantes', tOff: 'Nenhum',
    lang: 'Idioma', langNote: 'Ao trocar de idioma o jogo é salvo e a página recarrega.', about: 'Sobre', ver: 'Versão', dev: 'Desenvolvedor', site: 'Abrir site do desenvolvedor', hint: 'Esc fecha o menu · o jogo fica pausado enquanto ele está aberto' },
  en: { title: 'Game paused', cfg: 'Settings', resume: '▶ Resume', saves: '💾 Saves', help: '❓ How to play', gfx: 'Graphics', quality: 'Quality', hi: 'High', mid: 'Medium', low: 'Low (weak phones)',
    shadows: 'Building shadows', people: 'Pedestrians', cars: 'Cars', weather: 'Rain and snow', edge: 'Edge scrolling (desktop)', snd: 'Sound', vol: 'Volume', amb: 'Ambient sound (sea, birds)', sfx: 'Sound effects',
    toasts: 'On-screen alerts', tAll: 'All', tImp: 'Important only', tOff: 'None',
    lang: 'Language', langNote: 'Changing the language saves the game and reloads the page.', about: 'About', ver: 'Version', dev: 'Developer', site: 'Open developer website', hint: 'Esc closes the menu · the game stays paused while it is open' },
  es: { title: 'Juego en pausa', cfg: 'Ajustes', resume: '▶ Continuar', saves: '💾 Guardados', help: '❓ Cómo jugar', gfx: 'Gráficos', quality: 'Calidad', hi: 'Alta', mid: 'Media', low: 'Baja (móvil lento)',
    shadows: 'Sombras de edificios', people: 'Peatones', cars: 'Coches', weather: 'Lluvia y nieve', edge: 'Desplazar por los bordes (PC)', snd: 'Sonido', vol: 'Volumen', amb: 'Sonido ambiente (mar, pájaros)', sfx: 'Efectos de sonido',
    toasts: 'Avisos en pantalla', tAll: 'Todos', tImp: 'Solo importantes', tOff: 'Ninguno',
    lang: 'Idioma', langNote: 'Al cambiar de idioma la partida se guarda y la página se recarga.', about: 'Acerca de', ver: 'Versión', dev: 'Desarrollador', site: 'Abrir sitio del desarrollador', hint: 'Esc cierra el menú · el juego queda en pausa mientras está abierto' },
};

const CSS = `#pausemenu{display:none;position:fixed;inset:0;background:#000b;z-index:30;align-items:center;justify-content:center}
#pausemenu .box{width:min(440px,94vw);max-height:92vh;overflow:auto;background:#241d15;border:1px solid var(--acc);border-radius:14px;padding:16px 20px;line-height:1.45}
#pausemenu h1{margin:0 0 8px;color:var(--acc);font-size:22px}#pausemenu h3{margin:12px 0 4px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--acc);opacity:.9}
#pausemenu .row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:5px 0;font-size:14px}#pausemenu .btns{display:flex;gap:6px;flex-wrap:wrap}
#pausemenu select,#pausemenu input[type=range]{font:inherit;background:#3b3226;color:inherit;border:1px solid #ffffff2a;border-radius:6px;padding:3px}
#pausemenu small{opacity:.7;display:block;margin-top:4px}#pausemenu a{color:var(--acc)}#pausemenu .big{font-size:16px;padding:7px 16px;background:#b9812b}`;

export function setupMenu({ pause, resume, openSaves, openHelp, canOpen, isMain = () => false, onLang = () => location.reload() }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'pausemenu'; document.body.appendChild(el);
  let open = false;
  const L = () => T[settings.lang] || T.pt;
  const chk = (k, label) => `<label class="row"><span>${label}</span><input type="checkbox" data-k="${k}" ${settings[k] ? 'checked' : ''}></label>`;
  const render = () => {
    const t = L(); settings.edge = localStorage.getItem('tc_edge') !== '0';
    const main = isMain();
    el.innerHTML = `<div class="box"><h1>${main ? '⚙️ ' + t.cfg : '⏸ ' + t.title}</h1>
      <div class="btns"><button class="big" data-a="resume">${main ? '✔ OK' : t.resume}</button>${main ? '' : `<button data-a="saves">${t.saves}</button><button data-a="help">${t.help}</button>`}</div>
      <h3>${t.gfx}</h3>
      <div class="row"><span>${t.quality}</span><select data-k="quality"><option value="high">${t.hi}</option><option value="mid">${t.mid}</option><option value="low">${t.low}</option></select></div>
      ${chk('shadows', t.shadows)}${chk('people', t.people)}${chk('cars', t.cars)}${chk('weather', t.weather)}${chk('edge', t.edge)}
      <h3>${t.snd}</h3>
      <div class="row"><span>${t.vol}</span><input type="range" min="0" max="1" step="0.05" value="${settings.vol}" data-k="vol"></div>
      ${chk('amb', t.amb)}${chk('sfx', t.sfx)}
      <div class="row"><span>${t.toasts}</span><select data-k="toasts"><option value="all">${t.tAll}</option><option value="important">${t.tImp}</option><option value="off">${t.tOff}</option></select></div>
      <h3>${t.lang}</h3>
      <div class="row"><span>🌐</span><select data-k="lang"><option value="pt">Português (Brasil)</option><option value="en">English</option><option value="es">Español</option></select></div><small>${t.langNote}</small>
      <h3>${t.about}</h3>
      <div class="row"><span>${t.ver}</span><b>Tundra City ${VERSION}</b></div><div class="row"><span></span><small style="margin:0">${VERSION_DATE}</small></div>
      <div class="row"><span>${t.dev}</span><a href="${DEV_URL}" target="_blank" rel="noopener noreferrer">${DEV_URL.replace('https://', '')}</a></div>
      <small>${t.hint}</small></div>`;
    el.querySelector('[data-k=quality]').value = settings.quality; el.querySelector('[data-k=lang]').value = settings.lang; el.querySelector('[data-k=toasts]').value = settings.toasts;
  };
  const show = () => { if (open || !canOpen()) return; open = true; pause(); render(); el.style.display = 'flex'; };
  const hide = () => { if (!open) return; open = false; el.style.display = 'none'; resume(); };
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (e.target === el || a === 'resume') hide();
    else if (a === 'saves') { hide(); openSaves(); }
    else if (a === 'help') { hide(); openHelp(); }
  });
  el.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value;
    setSetting(k, v); if (k === 'lang') onLang();
  });
  const anyModal = () => ['howto', 'bank', 'laws', 'stats', 'savemenu', 'cmenu'].find(id => { const m = document.getElementById(id); return m && getComputedStyle(m).display !== 'none'; });
  window.addEventListener('keydown', e => {   // captura: roda antes do Esc que limpa a ferramenta
    if (e.key !== 'Escape') return;
    if (open) return hide();
    const m = anyModal(); if (m) { document.getElementById(m).style.display = 'none'; return; }
    show();
  }, true);
  const btn = document.getElementById('menubtn'); if (btn) btn.onclick = () => (open ? hide() : show());
  return { show, hide, get open() { return open; } };
}
