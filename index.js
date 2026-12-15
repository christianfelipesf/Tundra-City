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
$('#go').onclick = () => {
  $('#intro').style.display = 'none';
  if (!started) { started = true; $('#pickwrap').style.display = 'none'; $('#go').textContent = 'Continuar'; start(chosen); }
};

function start(biomeId) {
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
  setupInput(scene, canvas, city, cam);
  initUI(city, cam);
  window.game = { city, cam, scene, world, vehicles }; // facilita depuração no console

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
    if ((ui += dt) > 0.1) { ui = 0; updateUI(city); }
    if ((ov += dt) > 0.25) { ov = 0; overlay.update(city, ovl); }
  });
  engine.runRenderLoop(() => scene.render());
  window.addEventListener('resize', () => engine.resize());
}
