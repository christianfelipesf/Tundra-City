import { createWorld } from './world.js';
import { createDesert } from './scenery.js';
import { Factory } from './factory.js';
import { setupCamera } from './camera.js';
import { createPlayer } from './player.js';
import { setupInput } from './input.js';
import { initUI, updateUI } from './ui.js';

const canvas = document.getElementById('c');
const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);

const desert = createDesert(scene);
const cam = setupCamera(scene, canvas);
const world = createWorld(scene);
const factory = new Factory(scene, world);
const player = createPlayer(scene);
setupInput(scene, canvas, factory, player);
initUI();

scene.onBeforeRenderObservable.add(() => {
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
  player.update(dt);
  cam.follow(player.pos, dt);
  desert.update(player.pos);
  factory.update(dt);
  updateUI(factory);
});
engine.runRenderLoop(() => scene.render());
window.addEventListener('resize', () => engine.resize());
