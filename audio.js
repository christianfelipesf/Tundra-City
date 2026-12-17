// Efeitos sonoros e ambiente sintetizados com WebAudio (sem arquivos de áudio).
let ctx = null, master = null, amb = null, muted = localStorage.getItem('tundra.sound') === '0';
const last = {};
const VOLMAX = 0.18;
let vol = 1, ambOn = true, sfxOn = true;
const VOL = () => VOLMAX * vol;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try {
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : VOL(); master.connect(ctx.destination);
    // ruído do mar (ondas) em loop
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = (b + (Math.random() * 2 - 1) * 0.04) * 0.985; d[i] = b * 6; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(lp); lp.connect(g); g.connect(master); src.start();
    // vento (ruído mais agudo)
    const w = ctx.createBufferSource(); w.buffer = buf; w.loop = true; w.playbackRate.value = 1.7;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    const wg = ctx.createGain(); wg.gain.value = 0; w.connect(bp); bp.connect(wg); wg.connect(master); w.start();
    amb = { g, wg, lp, t: 0, nextBird: 3, nextCricket: 1 };
  } catch { ctx = null; }
  return ctx;
}
const tone = (f, t0, dur, type = 'sine', vol = 0.5, f2 = null) => {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
};
const noise = (t0, dur, f, vol = 0.3) => {
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(); s.buffer = buf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol; s.connect(bp); bp.connect(g); g.connect(master); s.start(t0);
};
const SFX = {
  place: t => { tone(180, t, 0.12, 'triangle', 0.5, 90); noise(t, 0.08, 1800, 0.25); },
  erase: t => { noise(t, 0.22, 700, 0.5); tone(120, t, 0.18, 'sawtooth', 0.15, 50); },
  error: t => { tone(160, t, 0.16, 'square', 0.18); tone(120, t + 0.12, 0.2, 'square', 0.18); },
  click: t => tone(900, t, 0.04, 'square', 0.08),
  coin: t => { tone(880, t, 0.08, 'square', 0.14); tone(1320, t + 0.07, 0.16, 'square', 0.14); },
  good: t => { tone(660, t, 0.1, 'triangle', 0.3); tone(880, t + 0.09, 0.16, 'triangle', 0.3); },
  bad: t => { tone(330, t, 0.14, 'triangle', 0.3); tone(220, t + 0.12, 0.22, 'triangle', 0.3); },
  levelup: t => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.12, 0.3, 'triangle', 0.35)),
  fire: t => { noise(t, 0.5, 400, 0.5); tone(90, t, 0.4, 'sawtooth', 0.15, 60); },
  siren: t => { for (let i = 0; i < 3; i++) { tone(700, t + i * 0.5, 0.25, 'sine', 0.22, 950); tone(950, t + i * 0.5 + 0.25, 0.25, 'sine', 0.22, 700); } },
  season: t => [392, 494, 587].forEach((f, i) => tone(f, t + i * 0.18, 0.5, 'sine', 0.25)),
};
export function sfx(name, gap = 0.12) {
  if (muted || !sfxOn || !ensure()) return;
  const now = ctx.currentTime; if (now - (last[name] || -9) < gap) return; last[name] = now;
  try { SFX[name]?.(now + 0.01); } catch { /* sem áudio */ }
}
export const isMuted = () => muted;
export function applyAudioSettings(s) { vol = s.vol; ambOn = s.amb; sfxOn = s.sfx; if (ctx && !muted) master.gain.setTargetAtTime(VOL(), ctx.currentTime, 0.05); }
export function setMuted(m) {
  muted = m; localStorage.setItem('tundra.sound', m ? '0' : '1');
  if (ctx) master.gain.setTargetAtTime(m ? 0 : VOL(), ctx.currentTime, 0.05);
  else if (!m) ensure();
}
// ambiente: ondas do mar, pássaros de dia, grilos à noite, vento no inverno
export function ambient(dt, { night, season }) {
  if (!ctx || muted || !amb) return;
  if (!ambOn) { amb.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); amb.wg.gain.setTargetAtTime(0, ctx.currentTime, 0.3); return; }
  const now = ctx.currentTime; amb.t += dt;
  const wave = 0.35 + 0.25 * Math.sin(amb.t * 0.45);
  amb.g.gain.setTargetAtTime(wave * 0.22, now, 0.3); amb.lp.frequency.setTargetAtTime(350 + wave * 500, now, 0.3);
  amb.wg.gain.setTargetAtTime(season === 'winter' ? 0.2 : season === 'autumn' ? 0.07 : 0.015, now, 0.8);
  if (!night && amb.t > amb.nextBird) {
    amb.nextBird = amb.t + 3 + Math.random() * 7;
    const f = 2200 + Math.random() * 1500; tone(f, now, 0.07, 'sine', 0.08, f * 1.25); tone(f * 1.1, now + 0.1, 0.09, 'sine', 0.08, f * 1.4);
    if (Math.random() < 0.5) tone(f * 1.2, now + 0.22, 0.07, 'sine', 0.07, f);
  }
  if (night && amb.t > amb.nextCricket) {
    amb.nextCricket = amb.t + 0.35;
    for (let i = 0; i < 3; i++) tone(4300, now + i * 0.06, 0.03, 'square', 0.012);
  }
}
// o navegador só libera o áudio após um gesto do jogador
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { if (!muted) ensure(); }, { once: false, passive: true });
