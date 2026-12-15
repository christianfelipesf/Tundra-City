import { createScenery } from './scenery.js';
import { initShapes } from './shapes.js';
import { createWorld } from './world.js';
import { createIcons } from './icons.js';
import { createCars } from './cars.js';
import { createVehicles } from './vehicles.js';
import { City } from './city.js';
import { setupCamera } from './camera.js';
import { setupInput } from './input.js';
import { createOverlay } from './overlay.js';
import { BIOMES } from './config.js';
import { createPlots } from './plots.js';
import { serialize, migrate, apply, AUTO_KEY } from './save.js';
import { initUI, updateUI, say, currentOverlay, sel } from './ui.js';

const $ = s => document.querySelector(s);
const canvas = document.getElementById('c');
let started = false, chosen = localStorage.getItem('tundra.biome');
if (!BIOMES[chosen]) chosen = 'coast';

// ----- tela inicial: escolha do local -----
const pick = $('#pick');
function showBio(id) {
  chosen = id; localStorage.setItem('tundra.biome', id);
  pick.querySelectorAll('.bio').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  const b = BIOMES[id]; $('#bioinfo').textContent = b.blurb;
}
Object.values(BIOMES).forEach(b => {
  const d = document.createElement('div'); d.className = 'bio'; d.dataset.id = b.id;
  d.innerHTML = `<span class="ic">${b.icon}</span><b>${b.name}</b>`; d.onclick = () => showBio(b.id); pick.appendChild(d);
});
showBio(chosen);
$('#again').onclick = () => location.reload();
const launch = (biomeId, save) => {
  started = true; $('#intro').style.display = 'none'; $('#pickwrap').style.display = 'none'; $('#savewrap').style.display = 'none';
  $('#go').textContent = 'Continuar'; start(biomeId, save);
};
$('#go').onclick = () => {
  $('#intro').style.display = 'none';
  if (!started) launch(chosen);
};
// ----- jogo salvo -----
const readAuto = () => { try { return migrate(JSON.parse(localStorage.getItem(AUTO_KEY))); } catch { return null; } };
const auto = readAuto();
if (auto) {
  $('#savewrap').style.display = 'block';
  $('#continfo').textContent = `${BIOMES[auto.biome].name} · mês ${auto.month} · nível ${auto.lvl}`;
  $('#cont').onclick = () => launch(auto.biome, auto);
}
// carregar um arquivo (da tela inicial ou durante o jogo): guarda e recarrega a página já com o save
const pending = sessionStorage.getItem('tundra.load');
if (pending) { sessionStorage.removeItem('tundra.load'); try { const d = migrate(JSON.parse(pending)); if (d) setTimeout(() => launch(d.biome, d), 0); } catch (e) { console.warn('save inválido', e); } }
const loadBtn = () => $('#file').click();
$('#load').onclick = loadBtn;
$('#file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = migrate(JSON.parse(await f.text()));
    if (!d) throw new Error('arquivo inválido');
    sessionStorage.setItem('tundra.load', JSON.stringify(d)); location.reload();
  } catch { say('⚠️ Esse arquivo não é um save válido do Tundra City.', 'bad'); }
  e.target.value = '';
};

function start(biomeId, save) {
  const biome = BIOMES[biomeId];
  const engine = new BABYLON.Engine(canvas, true);
  const scene = new BABYLON.Scene(engine);
  initShapes(scene);

  const scenery = createScenery(scene, biome);
  const cam = setupCamera(scene, canvas);
  const world = createWorld(scene, biome);
  const icons = createIcons(scene);
  const vehicles = createVehicles(world);
  const city = new City(world, icons, say, vehicles, biomeId);
  const cars = createCars(world);
  if (save) apply(city, save);
  const plots = createPlots(scene, city);
  setupInput(scene, canvas, city, cam);
  initUI(city, cam);
  window.game = { city, cam, scene, world, vehicles, plots, serialize: () => serialize(city, biomeId) };
  $('#save').onclick = () => {
    const blob = new Blob([JSON.stringify(serialize(city, biomeId), null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `tundra-city-mes${city.month}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    say('💾 Progresso baixado.', 'good');
  };
  let lastMonth = city.month;
  const autosave = () => { try { if (city.buildings.length && !city.over) localStorage.setItem(AUTO_KEY, JSON.stringify(serialize(city, biomeId))); } catch {} };
  window.addEventListener('beforeunload', autosave); // facilita depuração no console

  const overlay = createOverlay();
  let ui = 0, ov = 0;
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
    cam.update(dt);
    scenery.update(cam.target, city.hour, dt);
    const ovl = currentOverlay();
    world.setPipesVisible(ovl === 'pipe' || ['erase', 'erase_pipe'].includes(sel.tool));
    city.update(dt);
    const sdt = city.speed ? dt * city.speed : 0;
    cars.update(sdt, Math.min(40, Math.floor(city.pop / 10)));
    vehicles.update(sdt);
    if (city.month !== lastMonth) { lastMonth = city.month; autosave(); }
    plots.update(sel.tool === 'buy');
    if ((ui += dt) > 0.1) { ui = 0; updateUI(city); }
    if ((ov += dt) > 0.25) { ov = 0; overlay.update(city, ovl); }
  });
  engine.runRenderLoop(() => scene.render());
  window.addEventListener('resize', () => engine.resize());
}
