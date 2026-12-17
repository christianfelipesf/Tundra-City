import { Tr, LOC, LANG, translateDOM } from './i18n.js';
import { createScenery } from './scenery.js';
import { createWeather } from './weather.js';
import { initShapes, setShadows } from './shapes.js';
import { createWorld } from './world.js';
import { createIcons } from './icons.js';
import { createCars } from './cars.js';
import { createPeople } from './people.js';
import { createVehicles } from './vehicles.js';
import { City } from './city.js';
import { setupCamera } from './camera.js';
import { setupInput } from './input.js';
import { createOverlay } from './overlay.js';
import { BIOMES, AREA, NCH, SIZE, nightLevel } from './config.js';
import { createPlots } from './plots.js';
import { createPollution } from './pollution.js';
import { serialize, migrate, apply, AUTO_KEY } from './save.js';
import { sfx, isMuted, setMuted, ambient, applyAudioSettings } from './audio.js';
import { settings, onSettings } from './settings.js';
import { setupMenu } from './menu.js';
import { initUI, updateUI, say, currentOverlay, sel } from './ui.js';

const $ = s => document.querySelector(s);
const canvas = document.getElementById('c');
let started = false;
const chosen = 'coast';

// ----- tela inicial: só existe o cenário costeiro (os outros estão arquivados em archive/) -----
$('#again').onclick = () => location.reload();
const launch = (biomeId, save) => {
  started = true; $('#intro').style.display = 'none'; $('#savewrap').style.display = 'none';
  $('#go').textContent = Tr("Continuar"); start(biomeId, save);
};
$('#go').onclick = () => {
  $('#intro').style.display = 'none';
  if (!started) launch(chosen);
};
// ----- menu de saves -----
const AUTO_ON = Tr("tundra.autosave");
const autoOn = () => localStorage.getItem(AUTO_ON) !== '0';
let cur = null, allowSave = true;           // cur = { city, biomeId } enquanto o jogo roda
const readAuto = () => { try { return migrate(JSON.parse(localStorage.getItem(AUTO_KEY))); } catch { return null; } };
const fmt = d => Tr`${BIOMES[d.biome].name} · mês ${d.month} · ${(d.claimed || []).length} marcos` + (d.savedAt ? ` · ${new Date(d.savedAt).toLocaleString(LOC)}` : '');
const saveToBrowser = () => {
  if (!cur || !allowSave || cur.city.over || !cur.city.buildings.length) return false;
  try { localStorage.setItem(AUTO_KEY, JSON.stringify(serialize(cur.city, cur.biomeId))); return true; } catch { return false; }
};
let applyCur = () => {};
onSettings(() => applyCur());
let prevSpeed = 0;
translateDOM(); document.documentElement.lang = LANG;
setupMenu({
  onLang: () => { saveToBrowser(); if (cur && allowSave && cur.city.buildings.length) sessionStorage.setItem('tundra.load', localStorage.getItem(AUTO_KEY) || ''); location.reload(); },
  canOpen: () => !!cur && !cur.city.over,
  pause: () => { prevSpeed = cur.city.speed; document.querySelector('[data-sp="0"]')?.click(); },
  resume: () => { if (prevSpeed) document.querySelector(`[data-sp="${prevSpeed}"]`)?.click(); },
  openSaves: () => $('#save').click(),
  openHelp: () => $('#help').click(),
});
const sm = $('#savemenu');
function refreshMenu() {
  const a = readAuto();
  $('#sm-cur').textContent = cur ? Tr`Jogo atual: ${BIOMES[cur.biomeId].name} · mês ${cur.city.month} · ${cur.city.claimed.size} marcos · ${cur.city.pop} hab.` : Tr("Nenhum jogo em andamento.");
  $('#sm-auto').textContent = a ? Tr("Save no navegador: ") + fmt(a) : Tr("Nenhum save no navegador.");
  $('#sm-store').disabled = $('#sm-dl').disabled = !cur;
  $('#sm-cont').disabled = $('#sm-del').disabled = !a;
  $('#sm-autoon').checked = autoOn();
}
const openMenu = () => { refreshMenu(); sm.style.display = 'flex'; };
$('#sm-close').onclick = () => { sm.style.display = 'none'; };
$('#opensaves').onclick = openMenu; $('#save').onclick = openMenu;
$('#sm-autoon').onchange = e => localStorage.setItem(AUTO_ON, e.target.checked ? '1' : '0');
$('#sm-store').onclick = () => { say(saveToBrowser() ? Tr("💾 Salvo no navegador.") : Tr("⚠️ Ainda não há nada para salvar."), 'good'); refreshMenu(); };
$('#sm-dl').onclick = () => {
  const blob = new Blob([JSON.stringify(serialize(cur.city, cur.biomeId), null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = Tr`tundra-city-mes${cur.city.month}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  say(Tr("💾 Arquivo baixado."), 'good');
};
// carregar: guarda o save e recarrega a página já com ele (vale para o save do navegador e para arquivos)
const loadData = d => { allowSave = false; sessionStorage.setItem('tundra.load', JSON.stringify(d)); location.reload(); };
$('#sm-cont').onclick = () => { const a = readAuto(); if (!a) return; if (cur) loadData(a); else { sm.style.display = 'none'; launch(a.biome, a); } };
$('#sm-file').onclick = () => $('#file').click();
$('#file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = migrate(JSON.parse(await f.text()));
    if (!d) throw new Error(Tr("arquivo inválido"));
    if (cur) loadData(d); else { sm.style.display = 'none'; launch(d.biome, d); }
  } catch { say(Tr("⚠️ Esse arquivo não é um save válido do Tundra City."), 'bad'); }
  e.target.value = '';
};
$('#sm-del').onclick = () => {
  if (!confirm(Tr("Apagar o save do navegador? Isso não pode ser desfeito (arquivos .json baixados não são afetados)."))) return;
  localStorage.removeItem(AUTO_KEY); refreshMenu(); say(Tr("🗑️ Save do navegador apagado."), 'good');
};
$('#sm-new').onclick = () => {
  if (!confirm(Tr("Recomeçar do zero? O jogo atual será perdido, a menos que você tenha salvo."))) return;
  allowSave = false; location.reload();     // volta à tela inicial (sem gravar por cima do save)
};
$('#sm-wipe').onclick = () => {
  if (!confirm(Tr("Apagar TODOS os dados do jogo neste navegador (save e preferências) e recomeçar?"))) return;
  allowSave = false; for (const k of Object.keys(localStorage)) if (k.startsWith('tundra.')) localStorage.removeItem(k);
  sessionStorage.clear(); location.reload();
};
window.addEventListener('beforeunload', () => { if (autoOn()) saveToBrowser(); });
const autoInfo = readAuto();
if (autoInfo) {
  $('#savewrap').style.display = 'block';
  $('#continfo').textContent = fmt(autoInfo);
  $('#cont').onclick = () => launch(autoInfo.biome, autoInfo);
}
const pending = sessionStorage.getItem('tundra.load');
if (pending) { sessionStorage.removeItem('tundra.load'); try { const d = migrate(JSON.parse(pending)); if (d) setTimeout(() => launch(d.biome, d), 0); } catch (e) { console.warn('save inválido', e); } }

function start(biomeId, save) {
  const biome = BIOMES[biomeId];
  const engine = new BABYLON.Engine(canvas, true);
  const scene = new BABYLON.Scene(engine);
  initShapes(scene);

  applyCur = () => { engine.setHardwareScalingLevel({ high: 1, mid: 1.35, low: 1.9 }[settings.quality] || 1); setShadows(settings.shadows); applyAudioSettings(settings); window.dispatchEvent(new Event('tc-edge')); };
  applyCur();
  const scenery = createScenery(scene, biome);
  const weather = createWeather(scene);
  const revealed = [biome.start];
  if (save) save.owned.forEach((v, i) => { if (v && !(Math.floor(i / NCH) === biome.start[0] && i % NCH === biome.start[1])) revealed.push([Math.floor(i / NCH), i % NCH]); });
  const cam = setupCamera(scene, canvas, [(biome.start[0] + 0.5) * AREA, (biome.start[1] + 0.5) * AREA]);
  const world = createWorld(scene, biome, revealed);
  const icons = createIcons(scene);
  const vehicles = createVehicles(world);
  const city = new City(world, icons, say, vehicles, biomeId);
  const cars = createCars(world);
  const people = createPeople(world);
  let pTime = 0;
  if (save) apply(city, save);
  const plots = createPlots(scene, city);
  const pollution = createPollution(scene, city);
  setupInput(scene, canvas, city, cam);
  initUI(city, cam);
  window.game = { city, cam, scene, world, vehicles, plots, serialize: () => serialize(city, biomeId) };
  cur = { city, biomeId };
  let lastMonth = city.month, lastSeason = '', firstFrame = true;
  const autosave = () => { if (autoOn()) saveToBrowser(); };

  const overlay = createOverlay();
  let ui = 0, ov = 0;
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
    cam.update(dt);
    const sid = city.season.id;
    if (sid !== lastSeason) { lastSeason = sid; scenery.setSeason(sid, firstFrame); world.setFrozen(sid === 'winter'); }
    firstFrame = false;
    scenery.setSmog(city.smogK, !!city.weather && ['rain', 'snowstorm'].includes(city.weather.kind));
    weather.update(settings.weather ? city.weather?.kind : null, cam.target);
    scenery.update(cam.target, city.hour, dt);
    world.setGround(...scenery.ground); world.update(dt);
    ambient(dt, { night: city.night, season: sid });
    const ovl = currentOverlay();
    world.setPipesVisible(ovl === 'pipe' || ['erase', 'erase_pipe'].includes(sel.tool), ovl === 'pipe' || ovl === 'sewer' || ['erase', 'erase_sewer'].includes(sel.tool));
    world.setNight(nightLevel(city.hour));
    city.update(dt);
    const sdt = city.speed ? dt * city.speed : 0;
    cars.update(sdt, settings.cars ? Math.min(40, Math.floor(city.pop / 10)) : 0);
    vehicles.update(sdt);
    pTime += sdt; people.update(sdt, settings.people ? Math.min(30, Math.floor(city.pop / 12)) : 0, city.hour, pTime);
    if (city.month !== lastMonth) { lastMonth = city.month; autosave(); }
    plots.update(sel.tool === 'buy' ? 'buy' : null); plots.spots(sel.tool); pollution.update(dt, SIZE);
    if ((ui += dt) > 0.1) { ui = 0; updateUI(city); }
    if ((ov += dt) > 0.25) { ov = 0; overlay.update(city, ovl); }
  });
  $('#winok').onclick = () => { $('#win').style.display = 'none'; };
  const snd = $('#snd'); const showSnd = () => { snd.textContent = isMuted() ? '🔇' : '🔊'; };
  showSnd(); snd.onclick = () => { setMuted(!isMuted()); showSnd(); sfx('click'); };
  engine.runRenderLoop(() => scene.render());
  window.addEventListener('resize', () => engine.resize());
}
