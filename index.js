import { createDesert } from './scenery.js';
import { initShapes } from './shapes.js';
import { createWorld } from './world.js';
import { createIcons } from './icons.js';
import { createCars } from './cars.js';
import { City } from './city.js';
import { setupCamera } from './camera.js';
import { setupInput } from './input.js';
import { createOverlay } from './overlay.js';
import { initUI, updateUI, say, currentOverlay, sel } from './ui.js';

const canvas = document.getElementById('c');
const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);
initShapes(scene);

const desert = createDesert(scene);
const cam = setupCamera(scene, canvas);
const world = createWorld(scene);
const icons = createIcons(scene);
const city = new City(world, icons, say);
const cars = createCars(world);
setupInput(scene, canvas, city, cam);
initUI(city, cam);
window.game = { city, cam, scene, world }; // facilita depuração no console

const overlay = createOverlay();
let ui = 0, ov = 0;
scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
  cam.update(dt);
  desert.update(cam.target, city.hour);
  const ovl = currentOverlay();
  world.setPipesVisible(ovl === 'pipe' || ['erase', 'erase_pipe'].includes(sel.tool));
  city.update(dt);
  cars.update(city.speed ? dt * city.speed : 0, Math.min(40, Math.floor(city.pop / 10)));
  if ((ui += dt) > 0.1) { ui = 0; updateUI(city); }
  if ((ov += dt) > 0.25) { ov = 0; overlay.update(city, ovl); }
});
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
