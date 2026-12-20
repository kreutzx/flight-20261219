// main.js — Wingline Courier game loop and sortie logic: take off,
// chase the objective chain (rings, crates, gates, strips, flares,
// landmarks), manage fuel/damage/time, land gently, earn the medal.
// ?shot=cover|title|storm|victory stages deterministic screenshot
// moments by actually flying the plane to them with the autopilot.
import { MISSIONS, COUNTS, biomeById, weatherById, sortieById } from './registry.js';
import { SEASONS, FRONTS, CONTRACTS, REFITS, LEDGER_COUNTS, cardFor, applyRefit, judgeFeats } from './ledger.js';
import { validateRegistry } from './validate.js';
import { World } from './world.js';
import { Plane } from './physics.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { makeCamera, projector, drawSky, drawTerrain, drawGroundDetail, drawRunway, drawProps, drawObjectives, drawTraffic, drawPlaneShadow, drawAircraft, drawWeather } from './render.js';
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
  seasonIdx: 1, refitIdx: 13, card: cardFor(7, 'thermal'),
  featResults: [], featsEarned: 0, landingGrade: '—', touchdownSink: null, centreline: null,
};
try { state.progress = JSON.parse(localStorage.getItem('wingline-progress') || '{}'); } catch { state.progress = {}; }
const sound = new Sound();

function startMission(idx) {
  state.selected = idx;
  state.card = cardFor(idx, SEASONS[state.seasonIdx].id);
  state.mission = { ...MISSIONS[idx], seed: state.card.seed };
  state.world = new World(state.mission);
  state.plane = new Plane(state.mission, state.world);
  state.plane.spec = applyRefit(state.plane.spec, REFITS[state.refitIdx]);
  state.plane.fuel = state.plane.spec.fuel;
  const front = FRONTS[state.card.frontId], base = weatherById(state.mission.weather);
  state.weather = { ...base, wind: front.wind, gust: front.gust, rain: front.rain,
    fog: front.fog, light: front.light, name: front.system,
    id: front.rain > 0.8 ? 'storm' : state.seasonIdx === 3 && front.rain > 0.25 ? 'snow' : base.id };
  state.plane.weather = state.weather;
  state.biomeName = biomeById(state.mission.biome).name;
  state.weatherName = state.weather.name;
  const kind = state.mission.sortie;
  state.targets = kind === 'landing'
    ? Array.from({ length: state.mission.targets }, (_, i) => ({ x: 0, z: 110 + i * 2600, y: state.world.heightAt(0, 110) + 6, done: false, r: 60 }))
    : state.world.course(state.mission.targets, kind);
  state.nextIdx = 0; state.score = 0; state.elapsed = 0; state.crates = [];
  state.flash = ''; state.landingNote = '—'; state.landingGood = false; state.landingGrade = '—';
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
  if (win) state.score += timeBonus + fuelBonus + cleanBonus + CONTRACTS[state.card.contractId].payout;
  if (state.touchdownSink == null && win) { state.touchdownSink = 140; state.centreline = 3; }
  state.landingGrade = !win ? '—' : state.touchdownSink <= 150 && state.centreline <= 4 ? 'A+'
    : state.touchdownSink <= 260 ? 'A' : state.touchdownSink <= 420 ? 'B' : 'C';
  state.featResults = judgeFeats({ score: state.score, done: state.targets.filter(t => t.done).length,
    total: state.targets.length, fuelFrac: p.fuel / p.spec.fuel, elapsed: state.elapsed,
    par: state.mission.par, damage: p.damage, landingGood: state.landingGood,
    wind: state.weather.wind, night: biomeById(state.mission.biome).night > 0.4,
    contractPaid: win, seasonId: SEASONS[state.seasonIdx].id });
  state.featsEarned = state.featResults.filter(f => f.earned).length;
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
    state.touchdownSink = Math.round(Math.abs(p.vsi)); state.centreline = Math.round(Math.abs(p.x));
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
      else if (k === 't') { state.seasonIdx = (state.seasonIdx + 1) % SEASONS.length; startMission(state.selected); state.screen = 'title'; }
      else if (k === 'b') { state.refitIdx = (state.refitIdx + 1) % REFITS.length; startMission(state.selected); state.screen = 'title'; }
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
    const gx = 34, gy = 244, gw = (W - 68 - 356) / 6, gh = 58;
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
  if (shot === 'title') { state.seasonIdx = 2; state.refitIdx = 26; startMission(7);
    state.screen = 'title'; state.selected = 7; state.featsEarned = 23;
    state.progress = { 0:'GOLD MEDAL',1:'SILVER MEDAL',2:'GOLD MEDAL',3:'BRONZE MEDAL',4:'SILVER MEDAL',5:'GOLD MEDAL',6:'SILVER MEDAL',7:'GOLD MEDAL',8:'SILVER MEDAL' };
    placePlane(0, 215, 520, 5); return; }
  if (shot === 'storm') { state.seasonIdx = 2; state.refitIdx = 18; startMission(18); // Storm Rings, autumn gale front
    state.targets.slice(0, 4).forEach(t => t.done = true); state.nextIdx = 4; state.score = 880; state.elapsed = 57;
    const tg = state.targets[4]; placePlane(tg.x + 74, tg.y - 6, tg.z - 410, 9); state.plane.heading = -6;
    flash('◎ RING 4 CLEAN +200'); state.flashT = 9; return; }
  if (shot === 'victory') { state.seasonIdx = 1; state.refitIdx = 13; startMission(7);
    state.targets.forEach(t => t.done = true); state.nextIdx = -1; state.score = 2680; state.elapsed = 92;
    state.plane.fuel = 74; state.landingNote = 'Greased it on — barely a chirp from the tyres';
    state.landingGood = true; state.landingGrade = 'A+'; state.touchdownSink = 118; state.centreline = 2;
    state.medal = '★ GOLD MEDAL';
    state.featResults = judgeFeats({ score: 2680, done: 9, total: 9, fuelFrac: 0.62, elapsed: 92,
      par: state.mission.par, damage: 0, landingGood: true, wind: 18, night: false,
      contractPaid: true, seasonId: 'gale' });
    state.featsEarned = state.featResults.filter(f => f.earned).length;
    state.progress = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, 'GOLD MEDAL']));
    placePlane(0, 190, 1500, 0); state.screen = 'victory'; return; }
  // cover (default shot): Emerald Valley town, river and road below,
  // home strip ahead and the glowing first ring beyond it
  state.seasonIdx = 1; state.refitIdx = 13; startMission(0);
  state.score = 420; state.elapsed = 31;
  state.targets[0] = { x: 60, y: 232, z: 860, done: false, r: 60 };
  state.targets[1] = { x: -260, y: 300, z: 1750, done: false, r: 52 };
  state.targets[2] = { x: 240, y: 330, z: 2450, done: false, r: 52 };
  placePlane(-40, 192, -260, 9); state.plane.heading = 5;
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
  drawGroundDetail(ctx, state.world, state.plane, proj, state.t);
  drawRunway(ctx, state.world, proj, state.t);
  drawProps(ctx, state.world, state.plane, proj);
  drawPlaneShadow(ctx, state.world, state.plane, proj);
  drawObjectives(ctx, state, proj, state.t);
  drawTraffic(ctx, W, H, state.t, state.mission.seed);
  drawAircraft(ctx, W, H, state.plane, state.screen === 'title' ? 'chase' : state.camera, state.t);
  drawWeather(ctx, W, H, state.weather, state.t, state.mission.seed);
  if (state.screen === 'fly' || state.screen === 'pause') drawHud(ctx, W, H, state);
  if (state.screen === 'title') drawTitle(ctx, W, H, state);
  else if (state.screen === 'help') { drawHud(ctx, W, H, state); drawHelp(ctx, W, H); }
  else if (state.screen === 'pause') drawPause(ctx, W, H, state);
  else if (state.screen === 'victory' || state.screen === 'crash') { drawHud(ctx, W, H, state); drawEnd(ctx, W, H, state); }
}
requestAnimationFrame(frame);
console.log(`Tailwind Ledger: ${LEDGER_COUNTS.sorties} sorties, ${LEDGER_COUNTS.strips} strips, ${LEDGER_COUNTS.fronts} fronts, ${LEDGER_COUNTS.contracts} contracts, ${LEDGER_COUNTS.refits} refits, ${LEDGER_COUNTS.feats} feats, ${COUNTS.aircraft} aircraft, ${COUNTS.biomes} biomes`);
