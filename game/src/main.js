// main.js — Wingline Courier game loop and sortie logic: take off,
// chase the objective chain (rings, crates, gates, strips, flares,
// landmarks), manage fuel/damage/time, land gently, earn the medal.
// ?shot=cover|title|storm|victory stages deterministic screenshot
// moments by actually flying the plane to them with the autopilot.
import { MISSIONS, COUNTS, biomeById, weatherById, sortieById } from './registry.js';
import { validateRegistry } from './validate.js';
import { World } from './world.js';
import { Plane } from './physics.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { makeCamera, projector, drawSky, drawTerrain, drawRunway, drawProps, drawObjectives, drawAircraft, drawWeather } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawHelp, drawPause, drawEnd } from './screens.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title', selected: 7, progress: {}, problems: validateRegistry(),
  mission: MISSIONS[7], world: null, plane: null, targets: [], nextIdx: 0,
  score: 0, elapsed: 0, crates: [], camera: 'chase', flash: '', flashT: 0,
  medal: '', landingNote: '—', landingGood: false, objectiveText: '',
  biomeName: '', weatherName: '', weather: null, t: 0, helpFrom: 'title',
};
try { state.progress = JSON.parse(localStorage.getItem('wingline-progress') || '{}'); } catch { state.progress = {}; }
const sound = new Sound();

function startMission(idx) {
  state.selected = idx; state.mission = MISSIONS[idx];
  state.world = new World(state.mission);
  state.plane = new Plane(state.mission, state.world);
  state.weather = weatherById(state.mission.weather);
  state.biomeName = biomeById(state.mission.biome).name;
  state.weatherName = state.weather.name;
  const kind = state.mission.sortie;
  state.targets = kind === 'landing'
    ? Array.from({ length: state.mission.targets }, (_, i) => ({ x: 0, z: 110 + i * 2600, y: state.world.heightAt(0, 110) + 6, done: false, r: 60 }))
    : state.world.course(state.mission.targets, kind);
  state.nextIdx = 0; state.score = 0; state.elapsed = 0; state.crates = [];
  state.flash = ''; state.landingNote = '—'; state.landingGood = false;
  state.objectiveText = sortieById(kind).verb;
  state.screen = 'fly';
}
function saveProgress() { try { localStorage.setItem('wingline-progress', JSON.stringify(state.progress)); } catch {} }
function flash(msg) { state.flash = msg; state.flashT = 2.2; }
function completeTarget(tg, points, msg) {
  tg.done = true; state.score += points; flash(msg); sound.objective();
  state.nextIdx = state.targets.findIndex(t => !t.done);
  if (state.nextIdx === -1) finishSortie(true);
}
function finishSortie(win) {
  const p = state.plane;
  const timeBonus = Math.max(0, Math.round((state.mission.par - state.elapsed) * 6));
  const fuelBonus = Math.round(p.fuel * 2), cleanBonus = p.damage === 0 ? 300 : 0;
  if (win) state.score += timeBonus + fuelBonus + cleanBonus;
  state.medal = !win ? 'No medal — the field wins today'
    : state.score > 1600 ? '★ GOLD MEDAL' : state.score > 950 ? '★ SILVER MEDAL' : '★ BRONZE MEDAL';
  if (win) { state.progress[state.mission.id] = state.medal.replace('★ ', ''); saveProgress(); sound.medal(); }
  state.screen = win ? 'victory' : 'crash';
}
function dropOrPhoto() {
  const p = state.plane, tg = state.targets[state.nextIdx];
  if (!tg || state.screen !== 'fly') return;
  if (state.mission.sortie === 'cargo') {
    if (state.crates.length) return;
    state.crates.push({ x: p.x, y: p.y - 3, z: p.z, vx: Math.sin(p.heading * Math.PI / 180) * p.speed * 0.55,
      vz: Math.cos(p.heading * Math.PI / 180) * p.speed * 0.55, vy: 0 });
    flash('📦 CRATE AWAY'); sound.blip(520, 0.12);
  } else if (state.mission.sortie === 'photo') {
    const d = Math.hypot(p.x - tg.x, p.z - tg.z), altOk = Math.abs(p.y - tg.y) < 130;
    if (d < 340 && altOk) completeTarget(tg, 260, '📸 LANDMARK FRAMED +260');
    else flash(`📸 TOO FAR — ${Math.round(d)}m TO SUBJECT`);
  }
}
function updateObjectives(dt) {
  const p = state.plane, tg = state.targets[state.nextIdx];
  for (const c of state.crates) {
    c.vy -= 9.8 * dt * 0.55; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt;
    const g = state.world.heightAt(c.x, c.z);
    if (c.y <= g + 1) {
      c.dead = true;
      const t2 = state.targets[state.nextIdx];
      if (t2 && Math.hypot(c.x - t2.x, c.z - t2.z) < t2.r) completeTarget(t2, 300, '🎯 CRATE ON THE PAD +300');
      else { flash('📦 CRATE MISSED THE PAD'); sound.thud(); }
    }
  }
  state.crates = state.crates.filter(c => !c.dead);
  if (!tg || state.screen !== 'fly') return;
  const d3 = Math.hypot(p.x - tg.x, p.y - tg.y, p.z - tg.z);
  const kind = state.mission.sortie;
  if ((kind === 'rings' || kind === 'canyon') && d3 < tg.r + 14) {
    const bonus = kind === 'canyon' ? 240 : 200;
    completeTarget(tg, bonus, `◎ RING ${state.nextIdx + 1} CLEAN +${bonus}`);
  } else if (kind === 'rescue' && Math.hypot(p.x - tg.x, p.z - tg.z) < 150 && p.agl < 130 && p.airborne) {
    tg.circle = (tg.circle || 0) + dt;
    if (tg.circle > 1.6) completeTarget(tg, 280, '✚ FLARE MARKED +280');
    else flash(`✚ CIRCLING FLARE… ${Math.round(tg.circle / 1.6 * 100)}%`);
  } else if (kind === 'landing' && p.landed && p.knots < 34) {
    state.landingNote = 'Gentle touchdown on the strip'; state.landingGood = true;
    completeTarget(tg, 420, '▬ TOUCHDOWN! +420');
  }
  if (p.crashed) { state.landingNote = 'Airframe written off'; finishSortie(false); }
  else if (p.fuel <= 0 && !p.airborne && p.knots < 6 && state.elapsed > 20) {
    state.landingNote = 'Out of fuel in the field'; finishSortie(false);
  }
}

const input = new Input(canvas, {
  key(k) {
    sound.ensure();
    if (k === 'm') { flash(sound.toggle() ? '🔇 SOUND OFF' : '🔊 SOUND ON'); return; }
    if (state.screen === 'title') {
      if (k === 'enter') startMission(state.selected);
      else if (k === 'h') { state.helpFrom = 'title'; state.screen = 'help'; }
      else if (k === 'arrowright') state.selected = Math.min(35, state.selected + 6);
      else if (k === 'arrowleft') state.selected = Math.max(0, state.selected - 6);
      else if (k === 'arrowdown') state.selected = Math.min(35, state.selected + 1);
      else if (k === 'arrowup') state.selected = Math.max(0, state.selected - 1);
      else if (/^[1-6]$/.test(k)) state.selected = (Number(k) - 1) * 6 + (state.selected % 6);
    } else if (state.screen === 'help') {
      if (k === 'h' || k === 'escape') state.screen = state.helpFrom;
    } else if (state.screen === 'fly') {
      if (k === 'p') state.screen = 'pause';
      else if (k === 'h') { state.helpFrom = 'fly'; state.screen = 'help'; }
      else if (k === 'escape') state.screen = 'title';
      else if (k === 'r') startMission(state.selected);
      else if (k === 'c') { state.camera = state.camera === 'chase' ? 'cockpit' : state.camera === 'cockpit' ? 'tower' : 'chase'; flash('🎥 CAMERA: ' + state.camera.toUpperCase()); }
      else if (k === 'g') { state.plane.gear = !state.plane.gear; flash(state.plane.gear ? '● GEAR DOWN' : '○ GEAR UP'); }
      else if (k === 'f') { state.plane.flaps = (state.plane.flaps + 1) % 3; flash('FLAPS ' + state.plane.flaps); }
      else if (k === ' ') dropOrPhoto();
    } else if (state.screen === 'pause') {
      if (k === 'p' || k === 'enter') state.screen = 'fly';
      else if (k === 'r') startMission(state.selected);
      else if (k === 'escape') state.screen = 'title';
    } else if (state.screen === 'victory' || state.screen === 'crash') {
      if (k === 'enter' && state.screen === 'victory') startMission(Math.min(35, state.selected + 1));
      else if (k === 'r') startMission(state.selected);
      else if (k === 'escape') state.screen = 'title';
    }
  },
  click(e) {
    sound.ensure();
    if (state.screen !== 'title') return;
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * W / r.width, my = (e.clientY - r.top) * H / r.height;
    const gx = 46, gy = 186, gw = (W - 92 - 330) / 6, gh = 62;
    MISSIONS.forEach((m, i) => {
      const x = gx + Math.floor(i / 6) * gw + 3, y = gy + (i % 6) * gh + 3;
      if (mx >= x && mx <= x + gw - 6 && my >= y && my <= y + gh - 6) {
        if (state.selected === i) startMission(i); else state.selected = i;
      }
    });
  },
});

// --- deterministic screenshot staging: fly to the moment, then hold ---
function stageShot() {
  if (shot === 'title') { startMission(7); state.screen = 'title'; state.selected = 7;
    state.progress = { 0:'GOLD MEDAL',1:'SILVER MEDAL',2:'GOLD MEDAL',3:'BRONZE MEDAL',4:'SILVER MEDAL',5:'GOLD MEDAL',6:'SILVER MEDAL' };
    placePlane(0, 210, 640, 0); return; }
  if (shot === 'storm') { startMission(18); // Storm Rings, thunderstorm
    state.targets.slice(0, 4).forEach(t => t.done = true); state.nextIdx = 4; state.score = 880; state.elapsed = 57;
    const tg = state.targets[4]; placePlane(tg.x + 74, tg.y - 6, tg.z - 410, 9); state.plane.heading = -6;
    flash('◎ RING 4 CLEAN +200'); state.flashT = 9; return; }
  if (shot === 'victory') { startMission(7);
    state.targets.forEach(t => t.done = true); state.nextIdx = -1; state.score = 2140; state.elapsed = 96;
    state.plane.fuel = 61; state.landingNote = 'Gentle touchdown on the strip'; state.landingGood = true;
    state.medal = '★ GOLD MEDAL';
    state.progress = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, 'GOLD MEDAL']));
    placePlane(0, 190, 1500, 0); state.screen = 'victory'; return; }
  // cover (default shot): Emerald Valley, runway below, ring 1 ahead
  startMission(0); state.score = 0; state.elapsed = 19;
  const tg = state.targets[0]; placePlane(tg.x + 86, tg.y - 14, tg.z - 400, 6); state.plane.heading = -7;
  flash('◎ RING 1 AHEAD — THREAD IT'); state.flashT = 9;
}
function placePlane(x, y, z, roll) {
  const p = state.plane;
  p.x = x; p.y = y; p.z = z; p.heading = 2; p.pitch = 3; p.roll = roll;
  p.speed = 58; p.throttle = 0.78; p.gear = false; p.flaps = 0; p.airborne = true;
  p.propAngle = 0.7;
}
if (shot) stageShot(); else startMission(7), state.screen = 'title';

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.t += dt;
  if (state.screen === 'fly' && !shot) {
    state.elapsed += dt;
    state.plane.step(dt, input.frame());
    updateObjectives(dt);
    sound.update(state.plane);
    if (state.plane.stalled && Math.random() < dt * 2) sound.horn();
  }
  if (state.flashT > 0) state.flashT -= dt;
  const biome = biomeById(state.mission.biome);
  drawSky(ctx, W, H, biome, state.weather, state.t, state.mission.seed);
  const cam = makeCamera(state.plane, state.screen === 'title' ? 'chase' : state.camera, state.t);
  const proj = projector(cam, W, H);
  drawTerrain(ctx, W, H, state.world, state.plane, proj, state.weather);
  drawRunway(ctx, state.world, proj, state.t);
  drawProps(ctx, state.world, state.plane, proj);
  drawObjectives(ctx, state, proj, state.t);
  drawAircraft(ctx, W, H, state.plane, state.screen === 'title' ? 'chase' : state.camera, state.t);
  drawWeather(ctx, W, H, state.weather, state.t, state.mission.seed);
  if (state.screen === 'fly' || state.screen === 'pause') drawHud(ctx, W, H, state);
  if (state.screen === 'title') drawTitle(ctx, W, H, state);
  else if (state.screen === 'help') { drawHud(ctx, W, H, state); drawHelp(ctx, W, H); }
  else if (state.screen === 'pause') drawPause(ctx, W, H, state);
  else if (state.screen === 'victory' || state.screen === 'crash') { drawHud(ctx, W, H, state); drawEnd(ctx, W, H, state); }
}
requestAnimationFrame(frame);
console.log(`Wingline Courier: ${COUNTS.missions} missions, ${COUNTS.biomes} biomes, ${COUNTS.aircraft} aircraft, ${COUNTS.targets} targets`);
